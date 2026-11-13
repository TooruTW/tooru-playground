#!/usr/bin/env python3
"""不建立外網連線的 Quick Tunnel 生命週期測試。"""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
import shutil
import threading
import http.client

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts' / 'tunnel.py'


class TunnelLifecycleTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.base = Path(self.temp.name)
        fake = '''#!/usr/bin/env python3
import signal
import time
import sys
print('Tunnel ready: https://unit-test-example.trycloudflare.com', flush=True)
while True:
    time.sleep(0.2)
'''
        # 用直接的 Python 子程序模擬 cloudflared，避免 Windows cmd 留下孫程序。
        (self.base / 'cloudflared.py').write_text(fake, encoding='utf-8')
        driver = self.base / 'driver.py'
        driver.write_text(f'''
import sys
sys.path.insert(0, {str(SCRIPT.parent)!r})
import tunnel
tunnel.__file__ = __file__
fake = {str(self.base / 'cloudflared.py')!r}
tunnel.find_cloudflared = lambda: fake
original = tunnel.subprocess.Popen
def launch(cmd, **kwargs):
    if cmd[0] == fake:
        cmd = [sys._base_executable, fake, *cmd[1:]]
    return original(cmd, **kwargs)
tunnel.subprocess.Popen = launch
tunnel.main()
''', encoding='utf-8')
        self.script = driver
        self.env = {**os.environ, 'PATH': str(self.base) + os.pathsep + os.environ['PATH'],
                    'QUICK_TUNNEL_STATE_DIR': str(self.base / 'state')}
        self.session = self.base / 'state' / 'session.json'

    def tearDown(self):
        if self.session.exists():
            self.run_cli('stop')
        self.temp.cleanup()

    def run_cli(self, *args, timeout=17):
        return subprocess.run([sys.executable, str(self.script), *args], env=self.env,
                              capture_output=True, text=True, timeout=timeout)

    def read_state(self):
        return json.loads(self.session.read_text(encoding='utf-8'))

    def test_requires_explicit_scope(self):
        result = self.run_cli('start')
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(self.session.exists())

    def test_start_without_port_only_detects(self):
        tools = ['netstat'] if os.name == 'nt' else ['lsof', 'ss']
        if not any(shutil.which(tool) for tool in tools):
            self.skipTest('平台缺少 netstat、lsof 或 ss')
        result = self.run_cli('start', '--public')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('未指定 --port', result.stderr)
        self.assertFalse(self.session.exists())

    def test_detect_lists_local_http_port(self):
        tools = ['netstat'] if os.name == 'nt' else ['lsof', 'ss']
        if not any(shutil.which(tool) for tool in tools):
            self.skipTest('平台缺少 netstat、lsof 或 ss')

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(200)
                self.end_headers()
                self.wfile.write(b'<title>quick-tunnel-test</title>')

            def log_message(self, *_args):
                pass

        server = HTTPServer(('127.0.0.1', 0), Handler)
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            result = self.run_cli('detect')
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn(str(server.server_port), result.stdout)
        finally:
            server.shutdown()
            server.server_close()
            worker.join(timeout=2)

    def test_public_reuse_extend_stop(self):
        result = self.run_cli('start', '--port', '59099', '--public')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('https://unit-test-example.trycloudflare.com', result.stdout)
        state = self.read_state()
        self.assertTrue(3550 < state['expires_at']-time.time() < 3605)
        reuse = self.run_cli('start', '--port', '59099', '--public')
        self.assertEqual(reuse.returncode, 0, reuse.stderr)
        self.assertIn('重用', reuse.stdout)
        self.assertEqual(state['supervisor_pid'], self.read_state()['supervisor_pid'])
        self.assertNotEqual(self.run_cli('start', '--port', '59099', '--allowed-mail', 'other@example.com').returncode, 0)
        before = self.read_state()['expires_at']
        ex = self.run_cli('extend', '--minutes', '30')
        self.assertEqual(ex.returncode, 0, ex.stderr)
        self.assertAlmostEqual(self.read_state()['expires_at'] - before, 1800, delta=0.001)
        status = self.run_cli('status')
        self.assertIn('89:', status.stdout)
        stopped = self.run_cli('stop')
        self.assertEqual(stopped.returncode, 0, stopped.stderr)
        self.assertIn('已停止', stopped.stdout)
        self.assertFalse(self.session.exists())

    def test_automatic_expiration(self):
        result = self.run_cli('start', '--port', '59099', '--allowed-mail', 'alice@example.com')
        self.assertEqual(result.returncode, 0, result.stderr)
        state = self.read_state()
        self.assertEqual(state['access'], 'restricted')
        state['expires_at'] = time.time() + 0.8
        self.session.write_text(json.dumps(state), encoding='utf-8')
        for _ in range(60):
            if not self.session.exists():
                break
            time.sleep(0.1)
        self.assertFalse(self.session.exists(), '未在預期時間停止 cloudflared')
        self.assertIn('目前沒有', self.run_cli('status').stdout)

    def test_preview_lifecycle_extension_and_cleanup(self):
        result = self.run_cli('start', '--port', '59099', '--public', '--preview', '--watch-dir', str(self.base))
        self.assertEqual(result.returncode, 0, result.stderr)
        state = self.read_state()
        def snapshot():
            conn = http.client.HTTPConnection('127.0.0.1', state['preview_port'], timeout=3)
            try:
                conn.request('GET', '/__quick_tunnel_' + state['session'] + '/state')
                reply = conn.getresponse()
                self.assertEqual(reply.status, 200)
                return json.loads(reply.read())
            finally:
                conn.close()
        before = snapshot()
        result = self.run_cli('extend', '--minutes', '30')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(snapshot()['expires_at'] - before['expires_at'], 1800)
        self.assertNotEqual(self.run_cli('start', '--port', '59099', '--public').returncode, 0)
        result = self.run_cli('stop')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(self.session.exists())
        with self.assertRaises(OSError):
            snapshot()
        result = self.run_cli('start', '--port', '59099', '--public', '--preview')
        self.assertEqual(result.returncode, 0, result.stderr)
        state = self.read_state()
        state['expires_at'] = time.time() + 0.8
        self.session.write_text(json.dumps(state), encoding='utf-8')
        for _ in range(60):
            if not self.session.exists():
                break
            time.sleep(0.1)
        self.assertFalse(self.session.exists(), '到期後代理未關閉')
        with self.assertRaises(OSError):
            snapshot()


if __name__ == '__main__':
    unittest.main()

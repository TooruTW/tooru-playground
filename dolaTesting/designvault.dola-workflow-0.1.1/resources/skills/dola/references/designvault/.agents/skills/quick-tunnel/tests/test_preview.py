"""單一 loopback 來源的代理與瀏覽器驗收；不建立 Tunnel。"""
import gzip
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from preview import PreviewServer, fingerprint


class PreviewTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.page_file = self.root / 'index.html'
        self.page_file.write_text('<html><body><h1>version one</h1></body></html>')
        self.state = dict(expires_at=time.time() + 3600, stop=False)
        self.received = None
        owner = self

        class Source(BaseHTTPRequestHandler):
            def log_message(self, *_args):
                pass

            def do_GET(self):
                owner.received = (self.path, dict(self.headers))
                code = 401 if self.path == '/auth' and self.headers.get('Authorization') != 'Bearer test' else 200
                self.send_response(code)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Set-Cookie', 'session=test; HttpOnly; SameSite=Strict')
                self.send_header('ETag', 'source-tag')
                body = owner.page_file.read_bytes()
                if self.path == '/csp':
                    self.send_header('Content-Security-Policy', "script-src 'none'; frame-ancestors 'none'")
                if self.path == '/report-only':
                    self.send_header('Content-Security-Policy-Report-Only', "script-src 'none'")
                if self.path == '/meta':
                    body = b'<html><head><meta http-equiv="Content-Security-Policy" content="script-src none"></head><body>safe</body></html>'
                if self.path == '/gzip':
                    body = gzip.compress(body)
                    self.send_header('Content-Encoding', 'gzip')
                if self.path == '/large':
                    body = b'<body>' + b'a' * (2 * 1024 * 1024) + b'</body>'
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def do_POST(self):
                self.rfile.read(int(self.headers.get('Content-Length', '0')))
                if self.path == '/__test/extend':
                    owner.state['expires_at'] += 1800
                elif self.path == '/__test/change':
                    owner.page_file.write_text('<html><body><h1>version two</h1></body></html>')
                elif self.path == '/__test/offline':
                    owner.state = None
                self.send_response(204)
                self.end_headers()

        self.source = ThreadingHTTPServer(('127.0.0.1', 0), Source)
        self.source.daemon_threads = True
        self.worker = threading.Thread(target=self.source.serve_forever, daemon=True)
        self.worker.start()
        self.proxy = PreviewServer(self.source.server_port, 'test-token', lambda: self.state, str(self.root))

    def tearDown(self):
        self.proxy.close()
        self.source.shutdown()
        self.source.server_close()
        self.worker.join(timeout=2)
        self.temp.cleanup()

    def request(self, path='/', headers=None, method='GET'):
        conn = http.client.HTTPConnection('127.0.0.1', self.proxy.server_port, timeout=5)
        try:
            conn.request(method, path, headers=headers or {})
            reply = conn.getresponse()
            return reply.status, dict(reply.getheaders()), reply.read()
        finally:
            conn.close()

    def test_injection_preserves_source_and_auth_headers(self):
        original = self.page_file.read_bytes()
        code, headers, body = self.request(headers={'Host': 'example.trycloudflare.com', 'Cookie': 'secret=test', 'Authorization': 'Bearer test'})
        self.assertEqual(code, 200)
        self.assertIn((self.proxy.prefix + 'client.js').encode(), body)
        self.assertEqual(headers['Cache-Control'], 'no-store')
        self.assertNotIn('ETag', headers)
        self.assertEqual(self.received[1]['Host'], 'example.trycloudflare.com')
        self.assertEqual(self.received[1]['Authorization'], 'Bearer test')
        self.assertEqual(self.received[1]['Cookie'], 'secret=test')
        self.assertIn('HttpOnly', headers['Set-Cookie'])
        self.assertEqual(original, self.page_file.read_bytes())

    def test_csp_compression_large_and_auth_are_unchanged(self):
        for path in ['/csp', '/report-only', '/meta', '/gzip', '/large', '/auth']:
            with self.subTest(path=path):
                code, headers, body = self.request(path)
                self.assertNotIn((self.proxy.prefix + 'client.js').encode(), body)
                self.assertEqual(headers['ETag'], 'source-tag')
                if path == '/csp':
                    self.assertIn("script-src 'none'", headers['Content-Security-Policy'])
                if path == '/auth':
                    self.assertEqual(code, 401)
                if path == '/gzip':
                    self.assertEqual(gzip.decompress(body), self.page_file.read_bytes())

    def test_state_extension_change_delete_and_expiration(self):
        path = self.proxy.prefix + 'state'
        before = json.loads(self.request(path)[2])
        self.assertEqual(set(before), {'now', 'expires_at', 'revision', 'watch_error'})
        self.state['expires_at'] += 1800
        self.assertEqual(json.loads(self.request(path)[2])['expires_at'] - before['expires_at'], 1800)
        self.page_file.write_text('changed content')
        self.proxy.scan()
        self.assertNotEqual(before['revision'], json.loads(self.request(path)[2])['revision'])
        revision = self.proxy.revision
        self.page_file.unlink()
        self.proxy.scan()
        self.assertNotEqual(revision, self.proxy.revision)
        self.state['expires_at'] = time.time() - 1
        self.assertEqual(self.request(path)[0], 410)
        self.assertEqual(self.request('/')[0], 410)

    def test_watch_ignores_dependency_trees_and_reports_failure(self):
        before = fingerprint(self.root)
        (self.root / 'node_modules').mkdir()
        (self.root / 'node_modules/ignored').write_text('ignore')
        self.assertEqual(before, fingerprint(self.root))
        self.proxy.root = self.root / 'missing'
        self.proxy.scan()
        self.assertIsNotNone(json.loads(self.request(self.proxy.prefix + 'state')[2])['watch_error'])

    def test_rejects_upgrade_absolute_url_and_unknown_control(self):
        self.assertEqual(self.request('/ws', {'Upgrade': 'websocket'})[0], 501)
        self.assertEqual(self.request('http://example.com/')[0], 400)
        self.assertEqual(self.request(self.proxy.prefix + 'missing')[0], 404)
        self.assertEqual(self.request(self.proxy.prefix + 'state', method='POST')[0], 405)
        self.assertIsNone(self.received)

    def test_missing_source_returns_502_and_no_watch_is_explicit(self):
        self.source.shutdown()
        self.source.server_close()
        self.assertEqual(self.request('/')[0], 502)
        plain = PreviewServer(self.source.server_port, 'plain-token', lambda: self.state)
        try:
            conn = http.client.HTTPConnection('127.0.0.1', plain.server_port, timeout=3)
            conn.request('GET', plain.prefix + 'state')
            self.assertIsNone(json.loads(conn.getresponse().read())['revision'])
            conn.close()
        finally:
            plain.close()

    @unittest.skipUnless(os.environ.get('QT_BROWSER_TEST') == '1', 'QT_BROWSER_TEST=1 啟用既有 Playwright Chromium 實測')
    def test_browser_countdown_extension_reload_csp_and_offline(self):
        # 使用 repo 既有 Playwright，不安裝依賴；node 在 repo root 載入。
        script = r'''
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true, ...(process.env.QT_BROWSER_CHANNEL ? {channel:process.env.QT_BROWSER_CHANNEL} : {})});
try {
 const page = await browser.newPage();
 await page.goto(process.env.QT_TEST_URL);
 const box = page.locator('#quick-tunnel-countdown');
 await box.waitFor();
 await page.waitForFunction(() => document.querySelector('#quick-tunnel-countdown').textContent.includes('自動刷新'));
 assert.match(await box.textContent(), /Tunnel (59|60):/);
 const first = await box.textContent();
 await page.waitForTimeout(1200);
 assert.notEqual(await box.textContent(), first);
 await page.request.post(process.env.QT_TEST_URL + '/__test/extend');
 await page.waitForFunction(() => /Tunnel (89|90):/.test(document.querySelector('#quick-tunnel-countdown').textContent));
 await page.request.post(process.env.QT_TEST_URL + '/__test/change');
 await page.waitForFunction(() => document.querySelector('h1').textContent === 'version two');
 await page.goto(process.env.QT_TEST_URL + '/csp');
 await page.waitForTimeout(100);
 assert.equal(await box.count(), 0);
 await page.goto(process.env.QT_TEST_URL);
 await box.waitFor();
 await page.route('**/__quick_tunnel_*/state', route => route.abort());
 await page.waitForFunction(() => document.querySelector('#quick-tunnel-countdown').textContent.includes('未同步'));
 await page.unroute('**/__quick_tunnel_*/state');
 await page.request.post(process.env.QT_TEST_URL + '/__test/offline');
 await page.waitForFunction(() => document.querySelector('#quick-tunnel-countdown').textContent.includes('已到期或停止'));
 console.log('browser: countdown, extension, file reload, CSP, offline passed');
} finally { await browser.close(); }
'''
        env = {**os.environ, 'QT_TEST_URL': f'http://127.0.0.1:{self.proxy.server_port}'}
        result = subprocess.run([shutil.which('node') or 'node', '--input-type=module', '-e', script],
                                env=env, capture_output=True, text=True, timeout=45)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == '__main__':
    unittest.main()

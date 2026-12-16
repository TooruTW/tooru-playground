"""限於單一 HTTP 來源的可選預覽代理；不改寫 CSP、不代理 WebSocket。"""
import hashlib
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import stat
import threading
import time

LIMIT = 2 * 1024 * 1024
HOP = {'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
       'te', 'trailer', 'transfer-encoding', 'upgrade'}
SKIP = {'.git', 'node_modules', '__pycache__', '.cache', '.venv'}


def linked(path):
    return path.is_symlink() or bool(getattr(path.lstat(), 'st_file_attributes', 0) &
                                     getattr(stat, 'FILE_ATTRIBUTE_REPARSE_POINT', 0))


def fingerprint(root):
    digest = hashlib.sha256()
    count = 0
    def fail(error):
        raise error
    for folder, dirs, files in os.walk(root, followlinks=False, onerror=fail):
        dirs[:] = sorted(d for d in dirs if d not in SKIP and not linked(Path(folder, d)))
        for name in sorted(files):
            path = Path(folder, name)
            if linked(path) or not path.is_file():
                continue
            stat = path.stat()
            count += 1
            if count > 10000:
                raise ValueError('監看超過 10000 檔，請縮小 --watch-dir')
            digest.update(str((str(path.relative_to(root)), stat.st_mtime_ns, stat.st_size)).encode())
    return digest.hexdigest()


CLIENT = r"""(() => {
const base = new URL(document.currentScript.src).pathname.replace(/client\.js$/, '');
const box = document.createElement('div');
box.id = 'quick-tunnel-countdown';
box.setAttribute('role', 'timer');
box.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:2147483647;background:#17212b;color:#fff;padding:8px 12px;border-radius:8px;font:12px/1.5 sans-serif;max-width:300px';
box.textContent = 'Tunnel 到期時間同步中'; document.body.append(box);
let deadline = null, revision = null, synced = false, ended = false, message = '';
function render() {
 if (ended) { box.textContent = 'Tunnel 已到期或停止'; return; }
 if (!synced) { box.textContent = 'Tunnel 狀態未同步；倒數與自動刷新暫停'; return; }
 const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
 box.textContent = 'Tunnel ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') + '｜到期 ' + message;
}
async function poll() {
 try {
  const response = await fetch(base + 'state', {cache:'no-store', credentials:'same-origin', signal:AbortSignal.timeout(5000)});
  if (response.status === 410) { ended = true; render(); return; }
  if (!response.ok) throw Error('unavailable');
  const state = await response.json();
  ended = false;
  deadline = performance.now() + Math.max(0, state.expires_at - state.now) * 1000;
  synced = true;
  message = new Date(state.expires_at * 1000).toLocaleTimeString() + (state.watch_error ? '｜刷新停用：' + state.watch_error : state.revision ? '｜自動刷新' : '｜未啟用檔案監看');
  if (!state.watch_error && revision !== null && state.revision !== revision && state.revision !== null) location.reload();
  revision = state.revision; render();
 } catch (_) { synced = false; render(); }
}
setInterval(render, 1000); setInterval(poll, 2000); poll();
})();"""


class PreviewServer:
    def __init__(self, port, token, snapshot, watch_dir=None):
        self.snapshot = snapshot
        self.root = Path(watch_dir) if watch_dir else None
        self.revision = None
        self.watch_error = None
        self.closed = threading.Event()
        self.prefix = '/__quick_tunnel_' + token + '/'
        owner = self

        class Handler(BaseHTTPRequestHandler):
            protocol_version = 'HTTP/1.0'

            def log_message(self, *_args):
                pass  # 不記錄來源 URL、Cookie、Authorization 或 query secrets。

            def send_data(self, code, content_type, data):
                self.send_response(code)
                self.send_header('Content-Type', content_type)
                self.send_header('Content-Length', str(len(data)))
                self.send_header('Cache-Control', 'no-store')
                self.send_header('X-Content-Type-Options', 'nosniff')
                self.end_headers()
                if self.command != 'HEAD':
                    self.wfile.write(data)

            def forward(self):
                self.connection.settimeout(10)
                state = snapshot()
                if not state or state.get('stop') or state['expires_at'] <= time.time():
                    self.send_error(410, 'Tunnel expired')
                    return
                if not self.path.startswith('/') or self.path.startswith('//'):
                    self.send_error(400)
                    return
                if not self.headers.get('Host'):
                    self.send_error(400, 'Host required')
                    return
                if self.path.startswith(owner.prefix):
                    if self.command not in ('GET', 'HEAD'):
                        self.send_error(405)
                    elif self.path == owner.prefix + 'state':
                        data = dict(now=time.time(), expires_at=state['expires_at'],
                                    revision=owner.revision, watch_error=owner.watch_error)
                        self.send_data(200, 'application/json', json.dumps(data).encode())
                    elif self.path == owner.prefix + 'client.js':
                        self.send_data(200, 'application/javascript; charset=utf-8', CLIENT.encode())
                    else:
                        self.send_error(404)
                    return
                if self.headers.get('Upgrade') or self.headers.get('Transfer-Encoding'):
                    print('預覽降級：WebSocket／串流請求不支援；使用 --watch-dir 整頁刷新或停用 --preview。', flush=True)
                    self.send_error(501, 'Preview does not support upgrades or chunked requests')
                    return
                sent = False
                try:
                    if len(self.headers.get_all('Content-Length', [])) > 1:
                        self.send_error(400)
                        return
                    length = int(self.headers.get('Content-Length', '0'))
                    if not 0 <= length <= LIMIT:
                        self.send_error(413)
                        return
                    connection_headers = {part.strip().lower() for part in self.headers.get('Connection', '').split(',')}
                    headers = {k: v for k, v in self.headers.items() if k.lower() not in HOP | connection_headers}
                    # 保留原 Host、Cookie、Authorization，維持來源的認證及 host 檢查。
                    headers['Accept-Encoding'] = 'identity'
                    headers['Host'] = self.headers['Host']
                    conn = http.client.HTTPConnection('127.0.0.1', port, timeout=10)
                    try:
                        conn.request(self.command, self.path, body=self.rfile.read(length), headers=headers)
                        reply = conn.getresponse()
                        content_type = reply.getheader('Content-Type', '')
                        if 'text/event-stream' in content_type.lower():
                            print('預覽降級：不支援 SSE；請停用 --preview 並檢查 Tunnel 本身限制。', flush=True)
                            self.send_error(501, 'Preview does not support SSE')
                            return
                        html = self.command == 'GET' and reply.status == 200 and 'text/html' in content_type.lower()
                        body = reply.read(LIMIT + 1) if html else b''
                        reason = None
                        modified = False
                        if html:
                            if any(k.lower().startswith('content-security-policy') for k, _ in reply.getheaders()) or re.search(br'<meta\b[^>]*content-security-policy', body, re.I):
                                reason = '來源含 CSP，保留原樣；倒數與刷新未注入'
                            elif reply.getheader('Content-Encoding') or reply.getheader('Content-Disposition') or len(body) > LIMIT or ('charset=' in content_type.lower() and not re.search(r'charset=[\s\"\x27]*(utf-8|us-ascii)\b', content_type, re.I)):
                                reason = '壓縮、非 UTF-8 或 HTML 過大；倒數與刷新未注入'
                            elif not re.search(br'</body\s*>', body, re.I):
                                reason = '缺少完整 body；倒數與刷新未注入'
                            else:
                                script = ('<script src="' + owner.prefix + 'client.js"></script>').encode()
                                body = re.sub(br'</body\s*>', lambda m: script + m.group(0), body, count=1, flags=re.I)
                                modified = True
                            if reason:
                                print('預覽降級：' + reason, flush=True)
                        self.send_response(reply.status, reply.reason)
                        sent = True
                        excluded = HOP | {p.strip().lower() for p in reply.getheader('Connection', '').split(',')}
                        excluded -= {'content-security-policy', 'content-security-policy-report-only'}
                        if modified:
                            excluded |= {'content-length', 'etag', 'last-modified', 'cache-control', 'content-md5', 'digest'}
                        for key, value in reply.getheaders():
                            if key.lower() not in excluded:
                                self.send_header(key, value)
                        if modified:
                            self.send_header('Content-Length', str(len(body)))
                            self.send_header('Cache-Control', 'no-store')
                        self.end_headers()
                        if self.command != 'HEAD':
                            self.wfile.write(body)
                            while chunk := reply.read(65536):
                                self.wfile.write(chunk)
                    finally:
                        conn.close()
                except (OSError, ValueError, http.client.HTTPException):
                    if not sent:
                        self.send_error(502, 'Preview source unavailable')
                    self.close_connection = True
                    # 不向用戶傳出內部連線詳情。

            do_GET = do_HEAD = do_POST = do_PUT = do_PATCH = do_DELETE = do_OPTIONS = forward

        self.server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        self.server.daemon_threads = True
        self.server_port = self.server.server_port
        self.worker = threading.Thread(target=self.server.serve_forever, daemon=True)
        if self.root:
            self.scan()
        self.watcher = threading.Thread(target=self.watch, daemon=True)
        self.watcher.start()
        self.worker.start()
        print('預覽代理：僅限 HTTP；CSP／壓縮／大頁面可能停用倒數與刷新，WebSocket 不支援。' +
              ('監看目錄已啟用（只讀取檔案屬性、不提供檔案下載）。' if self.root else '未指定 --watch-dir，檔案變更不會自動刷新。'), flush=True)

    def scan(self):
        try:
            if not self.root.is_dir() or linked(self.root):
                raise ValueError('監看目錄已不存在')
            self.revision = fingerprint(self.root)
            self.watch_error = None
        except (OSError, ValueError):
            first_error = not self.watch_error
            self.watch_error = '監看失敗，請檢查目錄權限或縮小範圍'
            if first_error:
                print('預覽降級：' + self.watch_error, flush=True)

    def watch(self):
        while not self.closed.wait(1):
            if self.root:
                self.scan()

    def close(self):
        self.closed.set()
        self.server.shutdown()
        self.server.server_close()
        self.worker.join(timeout=2)
        self.watcher.join(timeout=2)

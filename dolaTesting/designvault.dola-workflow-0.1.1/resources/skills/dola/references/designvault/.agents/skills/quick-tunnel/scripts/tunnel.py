#!/usr/bin/env python3
"""Quick Tunnel 生命週期：60 分鐘到期、重用、狀態、延長與停止（Python 標準函式庫）。"""

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
import csv
import http.client
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import threading
import time
import uuid
from preview import PreviewServer, linked

HOME = Path(os.environ.get('QUICK_TUNNEL_STATE_DIR', Path.home() / '.cache' / 'quick-tunnel'))
STATE = HOME / 'session.json'
LOG = HOME / 'session.log'
LOCK = HOME / 'session.lock'
URL_PATTERN = re.compile(r'https://[a-z0-9-]+\.trycloudflare\.com\b', re.I)
LOCAL_BINDS = {'127.0.0.1', '0.0.0.0', '::1', '::'}
# 系統服務沒有分享價值；cloudflared 自己的 metrics 埠也會回應 HTTP，須排除。
SKIP_PROCS = ('system', 'svchost', 'cloudflared')


@contextmanager
def locked():
    HOME.mkdir(parents=True, exist_ok=True, mode=0o700)
    with LOCK.open('a+b') as lock_file:
        if os.fstat(lock_file.fileno()).st_size == 0:
            lock_file.write(b'0')
            lock_file.flush()
        lock_file.seek(0)
        if os.name == 'nt':
            import msvcrt
            msvcrt.locking(lock_file.fileno(), msvcrt.LK_LOCK, 1)
        else:
            import fcntl
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX)
        try:
            yield
        finally:
            lock_file.seek(0)
            if os.name == 'nt':
                msvcrt.locking(lock_file.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)


def read_state():
    try:
        return json.loads(STATE.read_text(encoding='utf-8'))
    except FileNotFoundError:
        return None


def write_state(data):
    temp = HOME / ('session.' + uuid.uuid4().hex + '.tmp')
    try:
        fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, 'w', encoding='utf-8') as file:
            json.dump(data, file, ensure_ascii=False)
        os.replace(temp, STATE)
    finally:
        temp.unlink(missing_ok=True)


def pid_alive(pid):
    if not isinstance(pid, int) or pid <= 0:
        return False
    if os.name == 'nt':
        # Windows os.kill(pid, 0) 會呼叫 TerminateProcess，不可用來探測 PID。
        import ctypes
        from ctypes import wintypes
        kernel = ctypes.WinDLL('kernel32', use_last_error=True)
        kernel.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        kernel.OpenProcess.restype = wintypes.HANDLE
        kernel.GetExitCodeProcess.argtypes = [wintypes.HANDLE, ctypes.POINTER(wintypes.DWORD)]
        kernel.GetExitCodeProcess.restype = wintypes.BOOL
        kernel.CloseHandle.argtypes = [wintypes.HANDLE]
        kernel.CloseHandle.restype = wintypes.BOOL
        handle = kernel.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
        if not handle:
            return ctypes.get_last_error() == 5  # 無權限查詢時保守視為仍存活
        try:
            exit_code = wintypes.DWORD()
            if not kernel.GetExitCodeProcess(handle, ctypes.byref(exit_code)):
                return True
            return exit_code.value == 259  # STILL_ACTIVE
        finally:
            kernel.CloseHandle(handle)
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except OSError:
        return False
    return True


def current():
    """只清除無程序的過期狀態；不誤殺來源不明的程序。呼叫端須持有 lock。"""
    state = read_state()
    if state and not pid_alive(state.get('supervisor_pid')):
        if pid_alive(state.get('cloudflared_pid')):
            raise RuntimeError(
                f"監督程序已退出，但 cloudflared 可能仍在執行（PID {state['cloudflared_pid']}）。"
                '請先人工核對並停止該程序；不會直接沿用或覆蓋此連線。'
            )
        STATE.unlink(missing_ok=True)
        return None
    return state


def format_state(state):
    if not state:
        return '目前沒有受管理的 Quick Tunnel。'
    left = max(0, int(state['expires_at'] - time.time()))
    minutes, seconds = divmod(left, 60)
    url = state.get('url') or '網址產生中'
    access = 'public' if state['access'] == 'public' else '指定 Email 保護'
    flag = '（正在關閉）' if state.get('stop') else ''
    return f"{url} | localhost:{state['port']} | {access} | 剩餘 {minutes:02d}:{seconds:02d}{flag}"


def mode_and_emails(args):
    emails = sorted({mail.strip().lower() for mail in (args.allowed_mail or [])})
    if any('@' not in mail or any(c.isspace() for c in mail) for mail in emails):
        raise ValueError('Email 格式不正確。')
    if args.public == bool(emails):
        raise ValueError('請明確指定 --public，或至少一個 --allowed-mail；不得同時指定。')
    return ('public' if args.public else 'restricted'), emails


def listeners_windows():
    # 不加 -p tcp：該參數只列 IPv4，會漏掉綁在 ::1 的開發伺服器。
    out = subprocess.run(['netstat', '-ano'], capture_output=True, text=True,
                         errors='replace', timeout=15).stdout
    rows = []
    for line in out.splitlines():
        cols = line.split()
        # 不比對 LISTENING 字樣（隨系統語言變動），以遠端位址 :0 判斷監聽中。
        if len(cols) == 5 and cols[0] == 'TCP' and cols[2].endswith(':0'):
            host, _, port = cols[1].rpartition(':')
            rows.append((int(port), host.strip('[]'), cols[4]))
    tasks = subprocess.run(['tasklist', '/FO', 'CSV', '/NH'], capture_output=True, text=True,
                           errors='replace', timeout=15).stdout
    names = {row[1]: row[0] for row in csv.reader(tasks.splitlines()) if len(row) >= 2}
    return [(port, host, names.get(pid, '?')) for port, host, pid in rows]


def listeners_posix():
    if shutil.which('lsof'):
        out = subprocess.run(['lsof', '-nP', '-iTCP', '-sTCP:LISTEN', '-Fcn'], capture_output=True,
                             text=True, errors='replace', timeout=15).stdout
        rows, proc = [], '?'
        for line in out.splitlines():
            if line[:1] == 'c':
                proc = line[1:]
            elif line[:1] == 'n':
                host, _, port = line[1:].rpartition(':')
                rows.append((int(port), host.strip('[]').replace('*', '0.0.0.0'), proc))
        return rows
    if shutil.which('ss'):
        out = subprocess.run(['ss', '-ltnpH'], capture_output=True, text=True,
                             errors='replace', timeout=15).stdout
        rows = []
        for line in out.splitlines():
            cols = line.split()
            host, _, port = cols[3].rpartition(':')
            name = re.search(r'\("([^"]+)"', line)
            rows.append((int(port), host.strip('[]').replace('*', '0.0.0.0'),
                         name.group(1) if name else '?'))
        return rows
    raise RuntimeError('找不到 lsof 或 ss，無法偵測；請用 --port 指定。')


def probe(host, port):
    """GET / 取得 (狀態碼, 網頁標題)；連不上或不是 HTTP 回傳 None。"""
    try:
        conn = http.client.HTTPConnection(host, port, timeout=1.5)
        conn.request('GET', '/', headers={'Accept': 'text/html'})
        reply = conn.getresponse()
        body = reply.read(4096).decode('utf-8', 'replace')
        conn.close()
    except (OSError, http.client.HTTPException):
        return None
    title = re.search(r'<title[^>]*>(.*?)</title>', body, re.I | re.S)
    return reply.status, (' '.join(title.group(1).split())[:60] if title else '')


def local_services():
    """回傳 (127.0.0.1 可連的 HTTP 服務, 只有 ::1 可連的 HTTP 服務)，元素為 (埠, 程序, 狀態碼, 標題)。"""
    found = {}
    for port, host, proc in (listeners_windows() if os.name == 'nt' else listeners_posix()):
        if host in LOCAL_BINDS and not proc.lower().startswith(SKIP_PROCS):
            found.setdefault(port, (proc, set()))[1].add(host)

    def check(port):
        proc, hosts = found[port]
        reply = probe('127.0.0.1', port) if hosts & {'127.0.0.1', '0.0.0.0'} else None
        if reply:
            return 'reachable', (port, proc, *reply)
        reply = probe('::1', port) if hosts & {'::1', '::'} else None
        return ('ipv6_only', (port, proc, *reply)) if reply else (None, None)

    # 接受連線卻不回應的服務每個要等滿逾時；逐個探測在監聽埠多的機器上會耗掉二十秒以上。
    with ThreadPoolExecutor(max_workers=16) as pool:
        results = list(pool.map(check, sorted(found)))
    reachable = [row for kind, row in results if kind == 'reachable']
    ipv6_only = [row for kind, row in results if kind == 'ipv6_only']
    reachable.sort(key=lambda row: (row[2] >= 400, row[0]))
    return reachable, ipv6_only


def detect(_args):
    sys.stdout.reconfigure(errors='replace')  # 網頁標題可能含主控台編碼無法顯示的字元
    reachable, ipv6_only = local_services()
    if not reachable and not ipv6_only:
        print('沒有偵測到可分享的本機 HTTP 服務；請先啟動網站，並確認它綁定在 127.0.0.1。')
        return
    if reachable:
        print('偵測到本機 HTTP 服務（連 127.0.0.1 可通）：')
        for port, proc, status, title in reachable:
            print(f'  {port:<6} {proc:<20} HTTP {status}  {title}')
    if ipv6_only:
        print('以下服務只監聽 IPv6 ::1，Tunnel 連 127.0.0.1 會失敗；請以 --host 127.0.0.1 重啟該服務：')
        for port, proc, status, title in ipv6_only:
            print(f'  {port:<6} {proc:<20} HTTP {status}  {title}')
    print('Tunnel 會把該服務公開到網際網路；確認是要分享的那一個，再用 start --port <埠> 啟動。')


def find_cloudflared():
    found = shutil.which('cloudflared')
    if found or os.name != 'nt':
        return found
    # winget 剛裝完時，目前行程的 PATH 還沒更新。
    for base in (os.environ.get('ProgramFiles(x86)'), os.environ.get('ProgramFiles')):
        path = Path(base) / 'cloudflared' / 'cloudflared.exe' if base else None
        if path and path.is_file():
            return str(path)
    return None


def start(args):
    access, emails = mode_and_emails(args)
    if args.port is None:
        detect(args)
        raise RuntimeError('未指定 --port；以上服務僅供參考。確認要分享的服務後，請指定 --port <埠> 重新執行。')
    binary = find_cloudflared()
    if not binary:
        raise RuntimeError('找不到 cloudflared；請先安裝（Windows：winget install --id Cloudflare.cloudflared -e；macOS：brew install cloudflared），且不要改用無保護的替代服務。')
    with locked():
        old = current()
        if old:
            if (old['port'], old['access'], old['emails'], old.get('preview', False), old.get('watch_dir')) != (args.port, access, emails, args.preview, args.watch_dir):
                raise RuntimeError('已有不同埠或存取範圍的 Tunnel，請先 stop；不能直接重用。')
            if old['expires_at'] <= time.time() or old.get('stop'):
                raise RuntimeError('既有 Tunnel 正在到期／停止；請確認關閉後再啟動。')
            print('重用既有連線：' + format_state(old), flush=True)
            return
        session = uuid.uuid4().hex
        state = dict(session=session, supervisor_pid=None, cloudflared_pid=None,
                     port=args.port, access=access, emails=emails,
                     expires_at=time.time() + args.minutes * 60,
                     stop=False, url=None, preview=args.preview, watch_dir=args.watch_dir)
        # 監督程序與終端機解耦，即使關閉終端機仍繼續計時。
        cmd = [sys.executable, str(Path(__file__).resolve()), '_supervise',
               '--session', session, '--binary', binary]
        creationflags = subprocess.DETACHED_PROCESS if os.name == 'nt' else 0
        with LOG.open('w', encoding='utf-8') as log:
            proc = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=log,
                                    stderr=subprocess.STDOUT, start_new_session=os.name != 'nt',
                                    creationflags=creationflags)
        state['supervisor_pid'] = proc.pid
        write_state(state)
    # 最長等待 12 秒取得網址；Tunnel 繼續在背景受監督，不需要終端機保持開啟。
    deadline = time.monotonic() + 12
    while time.monotonic() < deadline:
        time.sleep(0.25)
        with locked():
            live = current()
            if not live or live['session'] != session:
                hint = LOG.read_text(encoding='utf-8', errors='replace')[-600:] if LOG.exists() else ''
                if '429' in hint:
                    raise RuntimeError('Cloudflare 限制短時間內重複建立 Quick Tunnel（429）；請等幾分鐘再試。')
                raise RuntimeError('Tunnel 啟動失敗。' + (' 日誌：' + hint if hint else ''))
            if live.get('url'):
                print('已啟動：' + format_state(live), flush=True)
                if live.get('preview'):
                    print('預覽代理已啟用：CSP、壓縮、大頁面會停用注入；WebSocket 不支援。請檢查 session.log 的降級訊息並實測。')
                    if not live.get('watch_dir'):
                        print('未指定 --watch-dir：不提供檔案變更自動刷新。')
                host = live['url'].split('://', 1)[1]
                print(f'若對方看到 Vite 的 "This host is not allowed"：以 __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS={host} 重啟 dev server（見 README）。', flush=True)
                return
    with locked():
        live = current()
    print('Tunnel 仍在建立連線：' + format_state(live), flush=True)
    print('稍後用 status 查詢；如需持續倒數，使用 watch。')


def supervise(session, binary):
    with locked():
        state = read_state()
        allowed_pids = {os.getpid(), os.getppid()} if os.name == 'nt' else {os.getpid()}
        if not state or state['session'] != session or state['supervisor_pid'] not in allowed_pids:
            return
        # Windows venv redirector 的 Popen PID 與真正 Python PID 不同。
        state['supervisor_pid'] = os.getpid()
        write_state(state)
        port = state['port']
        preview = None
        if state.get('preview'):
            def snapshot():
                with locked():
                    live = read_state()
                    return live if live and live['session'] == session else None
            preview = PreviewServer(port, session, snapshot, state.get('watch_dir'))
            port = preview.server_port
            state['preview_port'] = port
            write_state(state)
        cmd = [binary, 'tunnel', '--url', f"http://127.0.0.1:{port}"]
        for email in state['emails']:
            cmd.extend(['--allowed-mail', email])
    proc = thread = None
    try:
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                text=True, encoding='utf-8', errors='replace', bufsize=1)
        with locked():
            state = read_state()
            if not state or state['session'] != session:
                return
            state['cloudflared_pid'] = proc.pid
            write_state(state)

        def consume_output():
            for line in proc.stdout:
                print(line.rstrip(), flush=True)
                match = URL_PATTERN.search(line)
                if match:
                    with locked():
                        state = read_state()
                        if state and state['session'] == session and not state.get('url'):
                            state['url'] = match.group(0)
                            write_state(state)
        thread = threading.Thread(target=consume_output, daemon=True)
        thread.start()
        while proc.poll() is None:
            with locked():
                state = read_state()
                if not state or state['session'] != session:
                    break
                expired = time.time() >= state['expires_at']
                if state.get('stop') or expired:
                    print('Tunnel 到期或收到關閉要求，正在停止。', flush=True)
                    break
            time.sleep(0.5)
    finally:
        if proc and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)
        if thread:
            thread.join(timeout=2)
        if preview:
            preview.close()
        with locked():
            state = read_state()
            if state and state['session'] == session:
                STATE.unlink(missing_ok=True)


def status(_args):
    with locked():
        state = current()
    print(format_state(state))
    if state and state.get('preview'):
        print('預覽代理：CSP／壓縮／大頁面可能停用注入；WebSocket 不支援。')
        if not state.get('watch_dir'):
            print('未啟用檔案監看；不提供自動刷新。')
        if LOG.exists():
            with LOG.open('rb') as log:
                log.seek(max(0, LOG.stat().st_size - 4096))
                warnings = [line for line in log.read().decode('utf-8', 'replace').splitlines()
                            if line.startswith('預覽降級：')]
            for warning in dict.fromkeys(warnings[-3:]):
                print(warning)


def extend(args):
    with locked():
        state = current()
        if not state or state.get('stop') or state['expires_at'] <= time.time():
            raise RuntimeError('沒有可延長的有效 Tunnel。')
        state['expires_at'] += args.minutes * 60
        write_state(state)
    print('已延長：' + format_state(state))


def stop(_args):
    with locked():
        state = current()
        if not state:
            print('沒有需要關閉的受管理 Tunnel。')
            return
        state['stop'] = True
        write_state(state)
        session = state['session']
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        time.sleep(0.25)
        with locked():
            state = current()
            if not state or state['session'] != session:
                print('Tunnel 已停止。')
                return
    raise RuntimeError('關閉未在 10 秒內完成；請使用 status 確認，必要時人工檢查程序。')


def watch(_args):
    while True:
        with locked():
            state = current()
        print(format_state(state), flush=True)
        if not state:
            break
        time.sleep(10)


def positive_minutes(raw):
    value = int(raw)
    if not 1 <= value <= 1440:
        raise argparse.ArgumentTypeError('分鐘數須介於 1 與 1440。')
    return value


def main():
    parser = argparse.ArgumentParser(description='管理具自動到期功能的 Cloudflare Quick Tunnel')
    subs = parser.add_subparsers(dest='action', required=True)
    start_parser = subs.add_parser('start', help='新建或重用；60 分鐘後自動關閉')
    start_parser.add_argument('--port', type=int, help='要分享的本機埠；省略時只列出候選服務，不會啟動')
    start_parser.add_argument('--minutes', type=positive_minutes, default=60)
    start_parser.add_argument('--public', action='store_true', help='明確允許持有網址者存取')
    start_parser.add_argument('--allowed-mail', action='append', default=[], help='限定 Email，可重複')
    start_parser.add_argument('--preview', action='store_true', help='啟用本機代理，加入倒數；不支援 WebSocket')
    start_parser.add_argument('--watch-dir', help='配合 --preview，監看明確指定的來源目錄並整頁刷新')
    internal = subs.add_parser('_supervise', help=argparse.SUPPRESS)
    internal.add_argument('--session', required=True)
    internal.add_argument('--binary', required=True)
    subs.add_parser('status')
    ex = subs.add_parser('extend')
    ex.add_argument('--minutes', type=positive_minutes, default=30)
    subs.add_parser('stop')
    subs.add_parser('watch')
    subs.add_parser('detect', help='列出本機正在跑的 HTTP 服務與埠（唯讀，不建立連線）')
    args = parser.parse_args()
    if args.action == 'start' and args.port is not None and not 1 <= args.port <= 65535:
        parser.error('--port 必須介於 1 與 65535。')
    if args.action == 'start' and args.watch_dir:
        if not args.preview or not Path(args.watch_dir).is_dir() or linked(Path(args.watch_dir)):
            parser.error('--watch-dir 需要 --preview 與存在且非符號連結的目錄。')
        args.watch_dir = str(Path(args.watch_dir).resolve())
    try:
        {'start': start, '_supervise': lambda x: supervise(x.session, x.binary), 'detect': detect,
         'status': status, 'extend': extend, 'stop': stop, 'watch': watch}[args.action](args)
    except (RuntimeError, ValueError, OSError, subprocess.SubprocessError) as error:
        print('錯誤：' + str(error), file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()

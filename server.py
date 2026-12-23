"""Local-only hand control bridge. No video is received or stored."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json, math, os, time

ROOT = Path(__file__).resolve().parent
STATE = ROOT / 'gesture_state.json'
PORT = 8765

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        if self.path == '/health':
            self.send_response(200); self.end_headers(); self.wfile.write(b'gesture-energy'); return
        return super().do_GET()

    def do_POST(self):
        if self.path != '/gesture':
            self.send_error(404); return
        if self.headers.get('Origin') not in (f'http://localhost:{PORT}', f'http://127.0.0.1:{PORT}'):
            self.send_error(403); return
        try:
            size = int(self.headers.get('Content-Length', 0))
            if not 0 < size < 2048: raise ValueError('Invalid size')
            data = json.loads(self.rfile.read(size))
            state = {'time': time.time(), 'tracked': bool(data.get('tracked')), 'mode': str(data.get('mode', 'camera'))[:20]}
            for key, default in [('x', .5), ('y', .5), ('pinch', 0), ('open', .5)]:
                value = float(data.get(key, default))
                if not math.isfinite(value): raise ValueError('Non-finite input')
                state[key] = max(0, min(1, value))
            # One replace per update: TD never sees a partly written JSON file.
            import tempfile
            with tempfile.NamedTemporaryFile(mode='w', dir=ROOT, delete=False) as f:
                json.dump(state, f); temporary = f.name
            os.replace(temporary, STATE)
            self.send_response(204); self.end_headers()
        except (ValueError, TypeError, OSError): self.send_error(400)

    def log_message(self, format, *args):
        if self.command != 'POST': super().log_message(format, *args)

if __name__ == '__main__':
    print(f'Gesture Energy: http://localhost:{PORT} — keep this window open', flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()

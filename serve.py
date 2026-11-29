#!/usr/bin/env python3
"""Tiny local server that behaves like a static host with a custom 404.
Existing files are served normally. Anything else gets 404.html with HTTP 404.
Standard library only. Usage: python3 serve.py [port]
"""
import http.server, os, sys, urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
         '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
         '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8'}

class Handler(http.server.BaseHTTPRequestHandler):
    def _resolve(self):
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path, errors='replace')
        rel = os.path.normpath(path.lstrip('/'))
        if rel.startswith('..'):
            return None
        full = os.path.join(ROOT, rel)
        if os.path.isdir(full):
            full = os.path.join(full, 'index.html')
        return full if os.path.isfile(full) and os.path.basename(full) not in ('serve.py',) else None

    def _send(self, head_only):
        full = self._resolve()
        if full:
            status, target = 200, full
        else:
            status, target = 404, os.path.join(ROOT, '404.html')
        with open(target, 'rb') as f:
            body = f.read()
        self.send_response(status)
        self.send_header('Content-Type', TYPES.get(os.path.splitext(target)[1], 'application/octet-stream'))
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if not head_only:
            self.wfile.write(body)

    def do_GET(self): self._send(False)
    def do_HEAD(self): self._send(True)
    def log_message(self, fmt, *args): pass

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    print('Serving on http://localhost:%d' % port)
    http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()

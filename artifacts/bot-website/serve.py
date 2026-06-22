import http.server
import socketserver
import os
import subprocess
import sys
import threading
from pathlib import Path

PORT = int(os.environ.get("PORT", "5173"))
BASE_PATH = os.environ.get("BASE_PATH", "/")
SCRIPT_DIR = Path(__file__).parent.resolve()
DIST = SCRIPT_DIR / "dist" / "public"
WORKSPACE = SCRIPT_DIR.parent.parent

MIME = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".mjs": "application/javascript",
    ".css": "text/css",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".json": "application/json",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".webp": "image/webp",
}

is_ready = False
build_error = None


def run_build():
    global is_ready, build_error
    print("[serve] Building application...", flush=True)
    try:
        result = subprocess.run(
            ["pnpm", "--filter", "@workspace/bot-website", "run", "build"],
            cwd=str(WORKSPACE),
            env={**os.environ, "PORT": str(PORT), "BASE_PATH": BASE_PATH},
            capture_output=False,
        )
        if result.returncode == 0:
            print("[serve] Build complete. Ready.", flush=True)
            is_ready = True
        else:
            build_error = f"Build failed with code {result.returncode}"
            print(f"[serve] {build_error}", flush=True)
    except Exception as e:
        build_error = str(e)
        print(f"[serve] Build error: {e}", flush=True)


class SPAHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        url = self.path.split("?")[0]

        if not is_ready:
            if build_error:
                self.send_response(500)
                self.send_header("Content-Type", "text/plain")
                self.end_headers()
                self.wfile.write(f"Build failed: {build_error}".encode())
            else:
                body = b"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
body{font-family:sans-serif;text-align:center;padding:80px;background:#0a0a0f;color:#fff}
h2{color:#ff00a0}p{color:#aaa}
</style></head><body>
<h2>\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u062d\u0645\u064a\u0644...</h2>
<p>Building application, please wait a moment.</p>
<script>setTimeout(()=>location.reload(),3000)</script>
</body></html>"""
                self.send_response(503)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Retry-After", "3")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            return

        if BASE_PATH != "/" and url.startswith(BASE_PATH):
            url = url[len(BASE_PATH):] or "/"

        file_path = DIST / (url.lstrip("/") or "index.html")
        ext = file_path.suffix.lower()

        if file_path.is_file():
            data = file_path.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", MIME.get(ext, "application/octet-stream"))
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            index = DIST / "index.html"
            if index.is_file():
                data = index.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
            else:
                self.send_response(404)
                self.end_headers()
                self.wfile.write(b"Not found")

    def log_message(self, format, *args):
        pass


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("0.0.0.0", PORT), SPAHandler) as httpd:
    print(f"[serve] Server listening on http://0.0.0.0:{PORT}/", flush=True)
    build_thread = threading.Thread(target=run_build, daemon=True)
    build_thread.start()
    httpd.serve_forever()

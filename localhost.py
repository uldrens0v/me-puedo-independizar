"""Uso opcional con Python 3. También puedes abrir el HTML directamente."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

page = Path(__file__).with_name("MePuedoIndependizar.html").read_bytes()


class App(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ("/", "/MePuedoIndependizar.html"):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(page)))
        self.end_headers()
        self.wfile.write(page)


if __name__ == "__main__":
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 3000), App)
    except OSError:
        server = ThreadingHTTPServer(("127.0.0.1", 0), App)
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"¿Me puedo independizar?   {url}   Ctrl+C para cerrar.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

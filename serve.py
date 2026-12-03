#!/usr/bin/env python3
"""Optional local server for Murdoku.

Opening index.html directly works fine — this is only here if you would rather
play over http://. Threaded because the stdlib's one-request-at-a-time server
stalls when a browser holds a connection open, and no-cache so edits show up.

    python3 serve.py        then open http://localhost:8777
"""
import functools, http.server, os, socketserver

PORT = 8777
HERE = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=HERE)
    with Server(("127.0.0.1", PORT), handler) as httpd:
        print("Murdoku on http://localhost:%d  (ctrl-c to stop)" % PORT)
        httpd.serve_forever()

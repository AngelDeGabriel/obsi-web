#!/usr/bin/env python3
"""Servidor local para revisar el sitio: igual que `python3 -m http.server`,
pero manda Cache-Control: no-store para que el navegador nunca mezcle
HTML nuevo con CSS o JS viejos. Solo para revisión; Netlify no lo publica.

Uso:  python3 servidor.py            (127.0.0.1:8765)
      python3 servidor.py 8000 0.0.0.0
"""
import functools
import http.server
import os
import sys


class SinCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def main():
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    host = sys.argv[2] if len(sys.argv) > 2 else '127.0.0.1'
    raiz = os.path.dirname(os.path.abspath(__file__))
    manejador = functools.partial(SinCache, directory=raiz)
    with http.server.ThreadingHTTPServer((host, puerto), manejador) as srv:
        print(f'Sirviendo {raiz} en http://{host}:{puerto}/ (sin caché)')
        srv.serve_forever()


if __name__ == '__main__':
    main()

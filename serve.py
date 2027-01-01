"""手元で開くための小さなサーバー。

  python3 serve.py          このパソコンだけで開く（http）
  python3 serve.py --phone  同じWi-Fiのスマホからも開く（https・自己署名の証明書）

スマホの「振る」操作は https でないと動かないため、--phone では証明書を out/ に作る。
"""
import argparse, functools, http.server, pathlib, socket, ssl, subprocess

ROOT = pathlib.Path(__file__).resolve().parent


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def lan_address():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(("192.0.2.1", 9))  # 実際には何も送らない。自分の住所を知るためだけ
        return s.getsockname()[0]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--phone", action="store_true")
    ap.add_argument("--port", type=int, default=8123)
    args = ap.parse_args()
    handler = functools.partial(Handler, directory=str(ROOT / "site"))
    host = "0.0.0.0" if args.phone else "127.0.0.1"
    server = http.server.ThreadingHTTPServer((host, args.port), handler)
    url = f"http://localhost:{args.port}/"
    if args.phone:
        ip, out = lan_address(), ROOT / "out"
        out.mkdir(exist_ok=True)
        cert, key = out / "cert.pem", out / "key.pem"
        subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "30",
                        "-subj", "/CN=purupuru-purin", "-addext", f"subjectAltName=IP:{ip}",
                        "-keyout", str(key), "-out", str(cert)], check=True, stderr=subprocess.DEVNULL)
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(cert, key)
        server.socket = ctx.wrap_socket(server.socket, server_side=True, do_handshake_on_connect=False)
        url = f"https://{ip}:{args.port}/"
    print(f"{url}  (Ctrl+C で終了)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

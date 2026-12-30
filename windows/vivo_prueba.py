# Servidor de mentira para comprobar que la app pide el pase y manda la partida cuando alguien mira. Apunta en vivo.log lo que recibe.
import base64, hashlib, http.server, struct
L = open("vivo.log", "a", buffering=1); N = 0
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path == "/":   # la página, que late cada segundo mientras no duerme
            L.write("pagina\n"); b = b"<title>x</title><script>new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000)']))).onmessage=()=>fetch('/late')</script>"
            self.send_response(200); self.send_header("Content-Type", "text/html"); self.send_header("Content-Length", str(len(b))); self.end_headers(); return self.wfile.write(b)
        if self.path == "/late": L.write("late\n")
        if self.path == "/api/vivo/pase":
            L.write("pase %s\n" % ("si" if self.headers.get("X-Llave") == "123." + "a" * 40 else "no")); b = b'{"t":"' + b"b" * 48 + b'"}'
            self.send_response(200); self.send_header("Content-Length", str(len(b))); self.end_headers(); return self.wfile.write(b)
        if (self.path == "/api/vivo?t=" + "b" * 48 or self.path == "/api/aviso") and self.headers.get("Sec-WebSocket-Key"):
            k = base64.b64encode(hashlib.sha1((self.headers["Sec-WebSocket-Key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
            self.send_response(101); self.send_header("Upgrade", "websocket"); self.send_header("Connection", "Upgrade"); self.send_header("Sec-WebSocket-Accept", k); self.end_headers(); av = self.path == "/api/aviso"; m = b"1" if av else b'{"k":"manda"}'; self.wfile.write(bytes([0x81, len(m)]) + m); L.write("aviso\n" if av else "conectada\n"); self.close_connection = True
            while True:
                c = self.rfile.read(2)
                if len(c) < 2 or c[0] & 15 == 8: return
                n = c[1] & 127; n = struct.unpack(">H", self.rfile.read(2))[0] if n == 126 else struct.unpack(">Q", self.rfile.read(8))[0] if n == 127 else n; q = self.rfile.read(4); d = self.rfile.read(n)
                if c[0] & 15 > 8: continue   # los latidos de la conexión
                L.write(("puente " if av else "texto ") + bytes(x ^ q[i % 4] for i, x in enumerate(d)).decode() + "\n" if c[0] & 15 == 1 else "video %d %d\n" % (d[0] ^ q[0], n))
        if self.path == "/retratos.json" or self.path.startswith("/api/app/heroe"):
            if self.path != "/retratos.json": L.write("heroe %s\n" % self.path)
            b = open("retratos.json", "rb").read() if self.path == "/retratos.json" else '{"ab":1,"l":[["2","Contra Invoker y Axe"],["0","1. Skywrath Mage: gana el 54%. Tú, 12 de 20"],["0","2. Jakiro: gana el 53%. Tú, 9 de 14"],["0","3. Lion: gana el 52%"]]}'.encode()
            self.send_response(200); self.send_header("Content-Length", str(len(b))); self.end_headers(); return self.wfile.write(b)
        if self.path == "/api/app" or self.path.startswith("/api/app?"):   # datos que cambian y una versión nueva
            global N; N += 1; b = ('{"ver":99,"nombre":"Prueba","juega":0,"cada":10,"ult":%d,"av":[["Aviso %d","Prueba",""]],"l":[["1","Dato %d"]]}' % (N, N, N)).encode()
            self.send_response(200); self.send_header("Content-Length", str(len(b))); self.end_headers(); return self.wfile.write(b)
        self.send_response(404); self.send_header("Content-Length", "0"); self.end_headers()
http.server.ThreadingHTTPServer(("127.0.0.1", 9926), H).serve_forever()

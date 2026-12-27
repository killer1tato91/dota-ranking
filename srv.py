import http.server
H='''<script>const W=chrome.webview;W.addEventListener("message",async e=>{const m=String(e.data);if(!m.startsWith("clips:{"))return;const l=JSON.parse(m.slice(6)).l;let r;try{const b=await(await fetch("https://clips.escuadra.local/"+l[0][0])).blob();r="bien "+b.size}catch(x){r="mal "+x.message}fetch("/dice?"+encodeURIComponent(r))});setInterval(()=>W.postMessage("clips"),2000)</script>'''
class S(http.server.BaseHTTPRequestHandler):
    def do_GET(s):
        if s.path.startswith("/dice"): open("dice.log","a").write(s.path+"\n")
        b=H.encode() if s.path=="/" else b"{}"; s.send_response(200); s.send_header("Content-Type","text/html"); s.send_header("Content-Length",str(len(b))); s.end_headers(); s.wfile.write(b)
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(("127.0.0.1",9927),S).serve_forever()

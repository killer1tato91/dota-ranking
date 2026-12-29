# Prueba: de las últimas partidas de un jugador saca sus mejores momentos y el peor, con el punto exacto de la repetición, para que una PC con Dota los grabe.
import bz2, gzip, json, os, subprocess, sys, time, urllib.request
AQUI = os.path.dirname(os.path.abspath(__file__)); H = json.load(open(AQUI + "/heroes.json", encoding="utf-8"))["h"]; DOTA = "https://api.opendota.com/api/"
def pide(u, seg=150): return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "miescuadra.com"}), timeout=seg).read()
def grupos(l, hueco=15):
    g = []
    for x in l:
        if g and x["s"] - g[-1][-1]["s"] <= hueco: g[-1].append(x)
        else: g.append([x])
    return g
def momentos(d, yo):
    """Las jugadas de un jugador: bajas, asistencias y Roshan juntos en el tiempo valen más. La peor: sus muertes seguidas sin nada a cambio."""
    c = d["cero"]; nom = lambda i: "hero_" + H.get(str(d["heroes"][i]), "?"); mio = nom(yo); bando = {nom(i): i // 5 for i in range(10)}; ev = []; mu = []
    for tick, t, a, b, asi in d["jug"]:
        x = {"tick": tick, "s": t - c}
        if b == mio: mu.append(x)
        elif a == mio and b in bando and bando[b] != yo // 5: ev.append({**x, "q": "baja", "v": 3})
        elif b == "roshan" and a == mio: ev.append({**x, "q": "roshan", "v": 4})
        elif yo in asi and b in bando and bando[b] != yo // 5: ev.append({**x, "q": "asis", "v": 2})
    o = []
    for g in grupos(ev):
        k = sum(x["q"] == "baja" for x in g); z = sum(x["q"] == "asis" for x in g); m = [x for x in mu if g[0]["s"] - 3 <= x["s"] <= g[-1]["s"] + 6]
        v = sum(x["v"] for x in g) + max(0, k - 1) * 3 + max(0, k + z - 2) * 1.5 - (2 if m else 1 if 0 else 0)
        o.append({"v": v, "k": k, "a": z, "ro": sum(x["q"] == "roshan" for x in g), "mu": len(m), "t0": g[0]["tick"], "t1": g[-1]["tick"], "s": round(g[0]["s"])})
    o.sort(key=lambda x: -x["v"]); b = o[:3]; p = None
    for g in grupos(mu, 60):
        gana = [x for x in ev if g[0]["s"] - 12 <= x["s"] <= g[-1]["s"] + 6]; v = len(g) * 4 - len(gana) * 2
        if p is None or v > p["v"]: p = {"v": v, "peor": 1, "k": 0, "a": 0, "ro": 0, "mu": len(g), "t0": g[-1]["tick"], "t1": g[-1]["tick"], "s": round(g[-1]["s"])}
    return sorted(b, key=lambda x: x["t0"]) + ([p] if p else [])
def main(id, n):
    sale = []
    for x in json.loads(pide(DOTA + f"players/{id}/recentMatches", 40)):
        if len(sale) >= n: break
        m = x["match_id"]; time.sleep(1.2)
        try:
            u = (json.loads(pide(DOTA + f"matches/{m}", 40)) or {}).get("replay_url")
            if not u: print(m, "sin enlace"); continue
            b = pide(u)
            if b[:4] == b"\x28\xb5\x2f\xfd": open("r.z", "wb").write(b); subprocess.run(["zstd", "-q", "-d", "-f", "r.z", "-o", "r.dem"], check=True)
            else: open("r.dem", "wb").write(bz2.decompress(b) if b[:3] == b"BZh" else b)
            T = time.time(); r = subprocess.run([AQUI + "/build/install/repe/bin/repe", os.path.abspath("r.dem"), os.path.abspath("sale")], capture_output=True, text=True, timeout=300)
            if r.returncode: print(m, r.stderr[-600:]); continue
            d = json.load(gzip.open("sale.json.gz")); cu = d["cuentas"]
            if id not in cu: print(m, "no está"); continue
            i = cu.index(id); l = momentos(d, i); print(m, "MB", len(b) >> 20, "lee", round(time.time() - T), "s, héroe", H.get(str(d["heroes"][i])), "puesto", i, "asist", d["jug"][:3]); print("  ", l)
            sale.append({"m": m, "u": u, "yo": i, "h": H.get(str(d["heroes"][i])), "tipo": b[:3].hex(), "l": l})
        except Exception as e: print(m, type(e).__name__, str(e)[:200])
    print("PLAN " + json.dumps(sale, separators=(",", ":")))
if __name__ == "__main__": main(int(sys.argv[1]), int(sys.argv[2]))

import json, os, subprocess, sys, time, urllib.request, bz2
U = "https://api.opendota.com/api/"
def j(p):
    for i in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(U + p, headers={"User-Agent": "miescuadra.com"}), timeout=30))
        except Exception as e: print(p, e); time.sleep(5 * (i + 1))
os.makedirs("repe/sale", exist_ok=True); l = [9172023528] + [m["match_id"] for m in (j("players/1103884583/recentMatches") or []) if m["match_id"] != 9172023528][:6]; van = 0
for m in l:
    d = j("matches/%d" % m) or {}; u = d.get("replay_url"); print(m, u, d.get("duration"), flush=True)
    if not u: continue
    t = time.time()
    try: b = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=120).read()
    except Exception as e: print("no baja", e); continue
    t1 = time.time(); print("cabeza", b[:16], len(b), flush=True)
    open("r.x", "wb").write(b)
    if b[:3] == b"BZh": open("r.dem", "wb").write(bz2.decompress(b))
    elif b[:4] == b"\x28\xb5\x2f\xfd": subprocess.run(["zstd", "-q", "-d", "-f", "r.x", "-o", "r.dem"])
    elif b[:8] == b"PBDEMS2\0": open("r.dem", "wb").write(b)
    else: print(b[:300]); continue
    t2 = time.time(); print("MB", len(b) >> 20, "baja", round(t1 - t), "abre", round(t2 - t1), flush=True)
    r = subprocess.run(["repe/build/install/repe/bin/repe", os.path.abspath("r.dem"), os.path.abspath("repe/sale/%d" % m), "3299" if m == 9172023528 else "600", "0"], capture_output=True, text=True); print(r.stdout[-600:], r.stderr[-1800:], "lee", round(time.time() - t2), flush=True); van += r.returncode == 0
    if van >= 5: break

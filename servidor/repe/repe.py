# Lee repeticiones para miescuadra.com: pregunta qué partidas hacen falta, las baja de Valve, las lee (Repe.java) y entrega las peleas y las lecciones.
# Lo corre GitHub (.github/workflows/repeticiones.yml). La firma es la de recolector.mjs: no viaja ninguna clave.
import base64, bz2, collections, gzip, json, os, subprocess, sys, time, urllib.parse, urllib.request
WEB = os.environ.get("WEB", "https://miescuadra.com"); DOTA = "https://api.opendota.com/api/"; AQUI = os.path.dirname(os.path.abspath(__file__)); C = json.load(open(AQUI + "/heroes.json", encoding="utf-8")); T0 = time.time()
# Lo que va primero y lo que gana con eso. Son las que lo dicen en su propia descripción del juego.
ANTES = {"skywrath_mage": ("skywrath_mage_ancient_seal", ["skywrath_mage_mystic_flare", "skywrath_mage_arcane_bolt"], "magia", 5), "pugna": ("pugna_decrepify", ["pugna_nether_blast", "pugna_life_drain"], "magia", 3.5), "ancient_apparition": ("ancient_apparition_ice_vortex", ["ancient_apparition_ice_blast", "ancient_apparition_cold_feet"], "magia", 10),
         "grimstroke": ("grimstroke_soul_chain", ["grimstroke_ink_creature"], "doble", 6), "warlock": ("warlock_fatal_bonds", ["warlock_rain_of_chaos", "warlock_shadow_word"], "reparte", 15), "disruptor": ("disruptor_kinetic_field", ["disruptor_static_storm"], "encierra", 4), "jakiro": ("jakiro_ice_path", ["jakiro_macropyre"], "aturde", 3)}
SALVAN = {"blackkingbar": "black_king_bar", "glimmercape": "glimmer_cape", "forcestaff": "force_staff", "ghostscepter": "ghost", "ghost": "ghost", "aeondisk": "aeon_disk", "lotusorb": "lotus_orb", "cyclone": "cyclone", "windwaker": "wind_waker", "hurricanepike": "hurricane_pike", "satanic": "satanic", "blink": "blink", "blinkdagger": "blink", "manta": "manta", "mantastyle": "manta", "etherealblade": "ethereal_blade"}
llano = lambda x: x.lower().replace("_", "")

def pide(u, cuerpo=None, cab=None, seg=40):
    r = urllib.request.Request(u, data=cuerpo, headers={"User-Agent": "miescuadra.com", **(cab or {})}); return urllib.request.urlopen(r, timeout=seg).read()

def firma():
    if os.environ.get("FIRMA"): return os.environ["FIRMA"]
    return json.loads(pide(os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"] + "&audience=" + urllib.parse.quote("https://miescuadra.com", safe=""), cab={"Authorization": "Bearer " + os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]}))["value"]

def escena(d, k, yo, de, a):
    """Un momento en el formato de escena.js: cada décima, dónde está cada uno y cuánta vida tiene."""
    c = d["cero"]; m = d["momentos"][k]; sl = [C["h"].get(str(h), "") for h in d["heroes"]]; num = {"hero_" + s: i for i, s in enumerate(sl)}; S = collections.defaultdict(list); P = []; n = int(round((a - de) * 10)) + 1
    for t, i, x, y, hp, mx, ls in m["s"]: S[i].append((t / 100, x, y, hp, mx, 1 if ls else 0))
    for i in range(10):
        l = S[i]; k2 = 0; o = []
        if not l: return None
        for q in range(n):
            t = de + q / 10
            while k2 < len(l) - 1 and l[k2 + 1][0] <= t: k2 += 1
            o += l[k2][1:]
        P.append(o)
    E = []
    for e in m["e"]:
        t = round(e[1] - c - de, 2)
        if t < 0 or t > a - de: continue
        q, z = num.get(e[2], -1), num.get(e[3], -1)
        if e[0] == "d": E.append([t, "d", q, z, e[4]])
        elif e[0] == "m": E.append([t, "m", q, z])
        elif e[0] in "ho" and q >= 0 and len(e[4]) < 60: E.append([t, e[0], q, z, e[4].replace("item_", "")])
    return {"de": round(de, 1), "dura": round(a - de, 1), "yo": yo, "h": [[s, h, 0 if i < 5 else 1] for i, (s, h) in enumerate(zip(sl, d["heroes"]))], "p": P, "e": E}

AREA = {"mekansm", "guardian_greaves"}; SALVA = AREA | {"glimmer_cape", "force_staff", "hurricane_pike", "lotus_orb", "pavise", "solar_crest", "wind_waker", "ethereal_blade", "disperser", "holy_locket"}
def salvadas(e):
    """Cuántas veces salvó a un compañero de verdad: estaba a la mitad de vida o menos, le estaban pegando, lo ayudó con un objeto o una habilidad y seis segundos después seguía vivo."""
    yo = e["yo"]; mia = e["h"][yo][2]; n = len(e["p"][0]) // 5; r = 0; ult = {}
    def at(i, q): q = max(0, min(n - 1, q)); return e["p"][i][q * 5:q * 5 + 5]
    for v in e["e"]:
        if v[1] not in ("h", "o") or v[2] != yo: continue
        k = v[4]; q = int(v[0] * 10 + .5); y = at(yo, q)
        for a in [v[3]] if v[3] >= 0 else range(10) if k in AREA else []:
            if a == yo or e["h"][a][2] != mia or v[1] == "o" and k not in SALVA or v[0] - ult.get(a, -99) < 8: continue
            x = at(a, q)
            if not x[3] or v[3] < 0 and (x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 > 1300 ** 2: continue
            cae = max(at(a, q - z)[2] for z in range(0, 31, 5)) - x[2]
            if x[2] <= x[3] * .5 and cae >= x[3] * .1 and not x[4] and not any(at(a, q + z)[4] for z in (5, 15, 25, 35, 45, 55, 60)): r += 1; ult[a] = v[0]
    return r

def leccion(d, i):
    """Lo que se puede enseñar de esa partida a ese jugador, con sus segundos."""
    c = d["cero"]; s = C["h"].get(str(d["heroes"][i]), ""); tiros = [x for x in d["tiros"] if x[1] == s]; caidas = [x for x in d["caidas"] if x[1] == s]; r = {"h": d["heroes"][i], "v": 2}
    lista = lambda x: {a[0].lower(): a for a in x}; quedan = lambda a, t: a[2] + t
    q = ANTES.get(s)
    if q:
        pri, luego, por, ven = q; se = [x[0] for x in tiros if x[3] == pri]; o = []
        for h in luego:
            n = bien = 0; mal = []; tarde = 0
            for x in tiros:
                if x[3] != h or x[2] not in ("dota_unknown", "") and not x[2].startswith("hero_"): continue   # contra criaturas no cuenta
                L = lista(x[5]); a = L.get(pri)
                if not a: continue
                if any(0 <= x[0] - t <= ven for t in se): n += 1; bien += 1
                elif quedan(a, x[0]) <= .05 and L["mana"][3] >= a[3]: n += 1; mal.append(round(x[0] - c)); tarde += any(0 < t - x[0] < 2.5 for t in se)
            if n >= 3: o.append([h, n, bien, tarde, mal[:6]])
        if o: r["a"] = [pri, por, o]
    # Caer con la definitiva o con algo que salva sin usar. Solo cuenta si tuvo al menos 1,2 segundos libres: ni aturdido, ni hechizado, ni callado, ni muerto de un golpe.
    ul = C["u"].get(s); n = 0; T = []; obj = collections.defaultdict(list); preso = []
    for x in caidas:
        L = lista(x[2]); a = L.get(ul) if ul else None; n += 1; pel, lh, lo = x[3] if len(x) > 3 else (9, 9, 9)   # segundos de golpes, y de esos, los que pudo tirar habilidades y usar objetos
        if len(x) > 3 and pel >= 1.2 and lh < 1 and lh < pel * .5: preso.append(round(x[0] - c))
        if a and lh >= 1.2 and quedan(a, x[0]) <= .05 and L["mana"][3] >= a[3]: T.append(round(x[0] - c))
        for k, a in L.items():
            y = SALVAN.get(llano(k[2:])) if k.startswith("i:") else None
            if y and lo >= 1.2 and quedan(a, x[0]) <= .05 and L["mana"][3] >= a[3]: obj[y].append(round(x[0] - c))
    if ul and len(T) >= 2: r["u"] = [ul, len(T), n, T[:6]]
    o = sorted(((k, len(t), t[:5]) for k, t in obj.items() if len(t) >= 2), key=lambda x: -x[1])[:3]
    if o: r["o"] = o
    if len(preso) >= 2: r["p"] = [len(preso), n, preso[:6]]
    r["c"] = n; r["nom"] = {k: C["n"].get(k, k) for k in {pri for pri in ([q[0]] + q[1] if q else [])} | ({ul} if ul else set())}; return r

def lee(m, pel, gente):
    u = (json.loads(pide(DOTA + "matches/%d" % m)) or {}).get("replay_url")
    if not u: print(m, "sin enlace"); return None
    b = pide(u, seg=150)
    if b[:4] == b"\x28\xb5\x2f\xfd": open("r.z", "wb").write(b); subprocess.run(["zstd", "-q", "-d", "-f", "r.z", "-o", "r.dem"], check=True)
    else: open("r.dem", "wb").write(bz2.decompress(b) if b[:3] == b"BZh" else b)
    v = [(max(-60, t0 - 7), min(t0 + 38, t1 + 5) if t1 - t0 <= 33 else t1 + 5) for _, _, t0, t1 in pel]; v = [(max(a, b - 45), b) for a, b in v]
    x = subprocess.run([os.environ.get("REPE", AQUI + "/build/install/repe/bin/repe"), os.path.abspath("r.dem"), os.path.abspath("sale"), *["%.1f:%.1f" % (a - 1, b + 1) for a, b in v]], capture_output=True, text=True, timeout=240)
    if x.returncode: print(m, "no se pudo leer", x.stderr[-500:]); return None
    d = json.load(gzip.open("sale.json.gz")); cu = d["cuentas"]; o = {"m": m, "esc": [], "lec": []}; print(m, "MB", len(b) >> 20, "muertes", len(d["muertes"]))
    for k, (_, i, t0, t1) in enumerate(pel):
        if i in cu:
            e = escena(d, k, cu.index(i), *v[k])
            if e: o["esc"].append([i, t0, base64.b64encode(gzip.compress(json.dumps(e, separators=(",", ":")).encode(), 9)).decode(), salvadas(e)])
    for i in gente:
        if i in cu: o["lec"].append([i, leccion(d, cu.index(i))])
    return o

if __name__ == "__main__":
    cab = {"Authorization": "Bearer " + firma(), "Content-Type": "application/json"}; R = json.loads(pide(WEB + "/api/recoge?r=1", cab=cab)); l = R.get("repes") or []; print("Partidas por leer:", len(l)); rev = []
    for m, i, t in R.get("rev") or []:   # jugadas de support con la pelea ya leída: solo falta contar bien
        try: rev.append([m, i, t, salvadas(json.loads(pide(WEB + "/api/escena?j=%d.%d.%d" % (m, i, t), seg=30)))])
        except Exception as e: print("salvadas", m, str(e)[:100])
    if rev: print("Salvadas revisadas:", rev, pide(WEB + "/api/recoge", json.dumps({"repe": {"rev": rev}}).encode(), cab).decode()[:120])
    for x in l:
        if time.time() - T0 > 1000: break
        o = None
        try: o = lee(x["m"], x["pel"], x["gente"])
        except Exception as e: print(x["m"], type(e).__name__, str(e)[:200])
        try: print(pide(WEB + "/api/recoge", json.dumps({"repe": o or {"m": x["m"], "no": 1}}).encode(), {**cab, "Authorization": "Bearer " + firma()}).decode()[:120])
        except Exception as e: print("entrega", e)
        time.sleep(1.2)

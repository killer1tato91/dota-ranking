# -*- coding: utf-8 -*-
"""Las voces de los narradores, hechas en esta PC, sin internet de pago. Lee las jugadas grabadas (crudos/*.json) y deja voces/<jugada>.mp3 (inglés),
voces/<jugada>.es.mp3 (español) y voces/<jugada>.json. Uso: python voces.py [parte de] | python voces.py prueba"""
import difflib, glob, json, os, re, subprocess, sys, time, traceback, random
AQUI = os.path.dirname(os.path.abspath(__file__)); BASE = os.environ.get("VOZ_BASE", os.path.dirname(AQUI)); sys.path.insert(0, AQUI)
import numpy as np, soundfile as sf, torch
import casters, casters_es, relato
SR = 48000; HE = {int(k): v for k, v in json.load(open(os.path.join(AQUI, "he.json"), encoding="utf-8")).items()}; REF = json.load(open(os.path.join(AQUI, "refs.json"), encoding="utf-8")); IDI = {"en": "English", "es": "Spanish"}
NUC = int(os.environ.get("VOZ_NUCLEOS") or max(2, (os.cpu_count() or 4) * 2 // 3)); torch.set_num_threads(NUC); TMP = os.path.join(BASE, "tmp"); os.makedirs(TMP, exist_ok=True)
def ff():
    try: import imageio_ffmpeg; return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError: return "ffmpeg"
def di(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)
def tarde():
    """El bot opera de 4:00 a 16:05: a esas horas esta PC es suya."""
    t = time.localtime(); return not os.environ.get("VOZ_NUBE") and t.tm_wday < 5 and (3, 40) <= (t.tm_hour, t.tm_min) < (16, 5)
try: os.environ.setdefault("VOZ_BF", json.load(open(os.path.join(BASE, "voz.json")))["bf"])
except (OSError, ValueError, KeyError): pass
class Boca:
    m = None; P = {}
    @classmethod
    def abre(c):
        if c.m: return
        from qwen_tts import Qwen3TTSModel
        t = time.time(); c.m = Qwen3TTSModel.from_pretrained(os.environ.get("VOZ_MODELO", "Qwen/Qwen3-TTS-12Hz-1.7B-Base"), device_map="cpu", dtype=torch.bfloat16 if os.environ.get("VOZ_BF", "1") == "1" else torch.float32)
        for l in REF: c.P[l] = {k: c.m.create_voice_clone_prompt(ref_audio=os.path.join(AQUI, "refs", l, k + ".wav"), ref_text=t2) for k, t2 in REF[l].items()}
        di("voces listas en", round(time.time() - t), "s con", NUC, "núcleos")
    @classmethod
    def dice(c, l, animo, txt, semilla):
        c.abre(); torch.manual_seed(semilla); w, sr = c.m.generate_voice_clone(text=txt, language=IDI[l], voice_clone_prompt=c.P[l][animo], max_new_tokens=int(12.5 * (len(txt.split()) / 1.6 + 4))); return np.asarray(w[0], "f4"), sr
class Oido:
    """Escucha lo que salió y lo compara con lo escrito, para no publicar una frase mal dicha."""
    r = {}
    @classmethod
    def oye(c, l, x16):
        d = os.path.join(BASE, "oido"); f = lambda p: next(iter(glob.glob(os.path.join(d, p))), "")
        if not f("*encoder.int8.onnx"): return None
        if l not in c.r:
            import sherpa_onnx; c.r[l] = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f("*encoder.int8.onnx"), decoder=f("*decoder.int8.onnx"), tokens=f("*tokens.txt"), language=l, num_threads=NUC)
        s = c.r[l].create_stream(); s.accept_waveform(16000, x16[:16000 * 29]); c.r[l].decode_stream(s); return s.result.text
def pasa(w, sr, af, sal):
    p = subprocess.run([ff(), "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", af, "-ac", "1", "-ar", str(sal), "-f", "f32le", "-"], input=w.astype("<f4").tobytes(), capture_output=True)
    if p.returncode: raise RuntimeError(p.stderr.decode("utf-8", "replace")[-300:])
    return np.frombuffer(p.stdout, "<f4").copy()
PULE = "silenceremove=start_periods=1:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse"
import unicodedata
lim = lambda t: re.sub(r"[^a-z0-9 ]", "", unicodedata.normalize("NFD", t.lower())).split()
def nota(l, w, sr, y):
    x = pasa(w, sr, PULE, 16000); d = len(x) / 16000
    if d < .3: return -1, 0, d, ""
    o = Oido.oye(l, x); t = lim(y["txt"]); p = difflib.SequenceMatcher(None, " ".join(t), " ".join(lim(o))).ratio() if o is not None else .8; v = len(t) / d
    return p - .25 * max(0, d / (y["end"] - y["t"]) - 1.12) - .12 * max(0, 1.9 - v) - .2 * max(0, v - 5), p, d, o or ""
def guion():
    """Lo que se dice en cada jugada, en orden: así ninguna repite las frases de las anteriores."""
    G = {}; M = {"en": {}, "es": {}}; J = []
    for f in glob.glob(os.path.join(BASE, "crudos", "*.pelea")):
        try: J.append((json.load(open(f[:-6] + ".json", encoding="utf-8")), json.load(open(f, encoding="utf-8")), os.path.basename(f)[:-6]))
        except (OSError, ValueError): pass
    for x, e, b in sorted(J, key=lambda q: (q[0]["at"], q[2])):
        for l in M:
            try: G[b, l] = relato.lines(l, x, e, HE, M[l])
            except Exception as er: di("guion", b, l, repr(er))
    return G
def pista(b, x, l, inf, e=None, GU={}):
    L = GU.get((b, l)) or e and relato.lines(l, x, e, HE) or (casters if l == "en" else casters_es).lines(x, HE); dura = x["dura"]; tot = max([dura] + [y["end"] + 6 for y in L if "rep" in y]); pis = np.zeros(int(tot * SR)); G = []; libre = 0; rep = None
    for i, y in enumerate(L):
        mejor = None; dura = tot if "rep" in y else x["dura"]
        for toma in range(3):
            w, sr = Boca.dice(l, y["mood"], y["txt"], 1000 * toma + i + int(x["t"])); n = nota(l, w, sr, y)
            if mejor is None or n[0] > mejor[0][0]: mejor = (n, w, sr)
            if mejor[0][0] > .86: break
        (pt, p, d, oy), w, sr = mejor; hu = y["end"] - y["t"]; vel = float(np.clip(d / hu, 1.04, 1.24)); q = dura - .05 - max(y["t"], libre); vel = min(1.36, d / q) if d / vel > q else vel
        a = pasa(w, sr, PULE + f",highpass=f=95,acompressor=threshold=-20dB:ratio=3.5:attack=4:release=110:makeup=2,equalizer=f=3000:t=q:w=1.3:g=2.5,atempo={vel:.3f},aecho=0.92:0.4:43|71:0.10|0.06,afade=t=in:d=0.02,areverse,afade=t=in:d=0.05,areverse", SR)
        a *= (.135 if y["mood"] == "top" else .12 if y["who"] == "A" else .105) / max(np.sqrt((a ** 2).mean()), 1e-4); t = max(y["t"], libre); n0 = int(t * SR); a = a[:max(0, len(pis) - n0)]; pis[n0:n0 + len(a)] += a; libre = t + len(a) / SR + (.3 if "rep" in y else .04)
        if "rep" in y: rep = {"en": y["rep"], "dur": round(libre + .5 - x["dura"], 2)}
        if y["mood"] == "top": G.append([round(t, 2), .42 if x["c"] in "45" else .32])
        elif y["mood"] == "hi" and x["c"] != "mb": G.append([round(t, 2), .14])
        inf.append(f"{l} {i} bien={p:.2f} dura={d:.1f}/{hu:.1f} vel={vel:.2f} tarde={t - y['t']:.2f} | {y['txt']}" + (f" || OÍ: {oy}" if p < .8 else ""))
    pis = pis[:int((x["dura"] + (rep["dur"] if rep else 0)) * SR)]; pis = np.tanh(pis * 1.15) / 1.05; w = os.path.join(TMP, f"voz_{os.getpid()}.wav"); sf.write(w, pis.astype("f4"), SR); sale = os.path.join(BASE, "voces", b + (".es" if l == "es" else "") + ".mp3")
    subprocess.run([ff(), "-v", "error", "-y", "-i", w, "-b:a", "160k", sale], check=True); os.remove(w); return G, rep
TIT = {"5": "RAMPAGE", "4": "ULTRA KILL", "3": "TRIPLE KILL", "su": "GUARDIAN ANGEL", "mb": "BUYBACK", "mf": "DEAD AGAIN"}; TITES = {"5": "RAMPAGE", "4": "ULTRA KILL", "3": "TRIPLE BAJA", "su": "ÁNGEL GUARDIÁN", "mb": "VIDA MAL GASTADA", "mf": "OTRA VEZ MUERTO"}
def todo(parte=0, de=1):
    os.makedirs(os.path.join(BASE, "voces"), exist_ok=True); n = 0
    l = [f for f in sorted(glob.glob(os.path.join(BASE, "crudos", "*.json"))) if not os.path.exists(os.path.join(BASE, "voces", os.path.basename(f)))]
    GU = guion() if l else {}
    for i, f in enumerate(l):
        if i % de != parte: continue
        if tarde(): di("ya es hora del bot: paro"); return
        b = os.path.basename(f)[:-5]; x = json.load(open(f, encoding="utf-8")); t = time.time(); inf = []
        try:
            p = f[:-5] + ".pelea"; e = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None
            if e is None and time.time() - os.path.getmtime(f) < 86400: continue   # espera un día a que se lea la pelea; si no llega, narra con lo que hay
            (g, rp) = pista(b, x, "en", inf, e, GU); (ges, rs) = pista(b, x, "es", inf, e, GU); N = casters.name(x["n"]); H = HE.get(x["h"], "")
            with open(os.path.join(BASE, "voces", b + ".txt"), "w", encoding="utf-8") as o: o.write("\n".join(inf))
            with open(os.path.join(BASE, "voces", b + ".json"), "w", encoding="utf-8") as o: json.dump({"t1": TIT[x["c"]], "t2": f"{N} on {H}", "g": g, "rep": rp, "es": {"t1": TITES[x["c"]], "t2": f"{N} con {H}", "g": ges, "rep": rs}}, o, ensure_ascii=False)
            n += 1; di("narrada", b, f"{x['dura']:.0f} s de jugada en {time.time() - t:.0f} s")
        except Exception: di("falló", b, traceback.format_exc()[-600:])
    di("FIN voces:", n)
if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["prueba"]:
        import tarfile, urllib.request
        O = os.path.join(BASE, "oido"); os.makedirs(O, exist_ok=True)
        if len(os.listdir(O)) < 3:
            t = os.path.join(TMP, "oido.tar.bz2"); urllib.request.urlretrieve("https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.tar.bz2", t)
            with tarfile.open(t) as z:
                for q in z:
                    if q.name.endswith(("int8.onnx", "tokens.txt")): open(os.path.join(O, os.path.basename(q.name)), "wb").write(z.extractfile(q).read())
            os.remove(t)
        R = {}
        for bf in "10":   # con qué formato va más rápido esta PC
            os.environ["VOZ_BF"] = bf; Boca.m = None; Boca.P = {}
            try: Boca.abre(); t = time.time(); w, sr = Boca.dice("es", "top", "¡Triple baja! ¡Pero qué jugada, no lo puedo creer!", 1); R[bf] = (time.time() - t) / (len(w) / sr); di("formato", bf, f"{R[bf]:.1f} segundos de trabajo por segundo de voz")
            except Exception as e: di("formato", bf, repr(e)[:300])
        if not R: sys.exit(1)
        json.dump({"bf": min(R, key=R.get), "vel": R}, open(os.path.join(BASE, "voz.json"), "w"))
    else: todo(*(int(q) for q in a))

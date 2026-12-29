# -*- coding: utf-8 -*-
"""Lo que dicen los narradores, sacado de la repetición: cada hechizo, a quién, con cuánta vida queda y quién cae. Nada se inventa.
Entra la jugada (x) y su pelea (e, la de /api/escena); sale la lista de frases con su segundo, para «en» y «es»."""
import json, os, random, re
AQUI = os.path.dirname(os.path.abspath(__file__)); NOM = json.load(open(os.path.join(AQUI, "nombres.json"), encoding="utf-8")); WPS = 2.75
words = lambda t: len(t.split())
def name(n): return re.sub(r"\s+", " ", re.sub(r"[^\w .'-]", " ", n)).strip()[:22] or "our player"
HNOM = {f[0] for f in NOM["a"].values()}
CALLA = re.compile(r"_stop$|_end$|_release$|_return$|cancel|special_bonus|^ability_|generic|invoker_(quas|wex|exort)|morph_(agi|str)|toss_up|lamp_use|_eject|_detonate|_land$|invoker_invoke|empty")
# Los objetos que de verdad cambian una pelea. {A} quien lo usa, {T} a quién.
OBJ = {
 "black_king_bar": (8, ["{A} pops BKB, they can't touch him!", "BKB from {A}!"], ["¡{A} prende la BKB, no lo pueden tocar!", "¡BKB de {A}!"]),
 "blink": (6, ["{A} blinks in!", "Blink from {A}!"], ["¡{A} entra con la blink!", "¡Blink de {A}!"]), "overwhelming_blink": (6, ["{A} blinks right on top of them!"], ["¡{A} les cae encima con la blink!"]), "swift_blink": (6, ["{A} blinks in!"], ["¡{A} entra con la blink!"]), "arcane_blink": (6, ["{A} blinks in!"], ["¡{A} entra con la blink!"]),
 "sheepstick": (7, ["{T} gets hexed!", "Hex on {T}!"], ["¡Hex a {T}!", "¡Convierten a {T} en animalito!"]), "abyssal_blade": (7, ["Abyssal onto {T}, he can't move!"], ["¡Abyssal a {T}, no se puede mover!"]), "orchid": (5, ["{T} is silenced!"], ["¡Silencian a {T}!"]), "bloodthorn": (6, ["Bloodthorn on {T}!"], ["¡Bloodthorn a {T}!"]),
 "rod_of_atos": (5, ["Rod of Atos, {T} is rooted!"], ["¡Rod of Atos, {T} queda clavado!"]), "gungir": (5, ["Gleipnir from {A}!"], ["¡Gleipnir de {A}!"]), "cyclone": (5, ["{T} gets sent up into the air!"], ["¡Mandan a {T} por los aires!"]), "wind_waker": (5, ["Wind Waker from {A}!"], ["¡Wind Waker de {A}!"]),
 "force_staff": (5, ["Force Staff from {A}!"], ["¡Force Staff de {A}!"]), "hurricane_pike": (5, ["Hurricane Pike from {A}!"], ["¡Hurricane Pike de {A}!"]), "glimmer_cape": (6, ["{A} hides {T} with the Glimmer Cape!"], ["¡{A} esconde a {T} con la Glimmer!"]), "lotus_orb": (6, ["Lotus Orb from {A}!"], ["¡Lotus de {A}!"]), "aeon_disk": (7, ["Aeon Disk saves {A}!"], ["¡El Aeon Disk salva a {A}!"]),
 "satanic": (8, ["Satanic from {A}, he's healing it all back!"], ["¡Satanic de {A}, se está curando entero!"]), "refresher": (8, ["REFRESHER! {A} has it all again!"], ["¡REFRESHER! ¡{A} lo tiene todo otra vez!"]), "mekansm": (5, ["Mekansm from {A}!"], ["¡Mekansm de {A}!"]), "guardian_greaves": (6, ["Guardian Greaves from {A}!"], ["¡Guardian Greaves de {A}!"]), "pipe": (5, ["Pipe is up from {A}!"], ["¡Pipe de {A}!"]), "crimson_guard": (5, ["Crimson Guard is up!"], ["¡Crimson Guard activada!"]),
 "blade_mail": (6, ["{A} turns on Blade Mail!"], ["¡{A} activa la Blade Mail!"]), "ethereal_blade": (6, ["Ethereal Blade onto {T}!"], ["¡Ethereal a {T}!"]), "dagon_5": (6, ["Dagon onto {T}!"], ["¡Dagon a {T}!"]), "shivas_guard": (5, ["Shiva's from {A}!"], ["¡Shiva de {A}!"]), "manta": (5, ["Manta from {A}!"], ["¡Manta de {A}!"]), "heavens_halberd": (6, ["{T} is disarmed!"], ["¡Desarman a {T}!"]), "nullifier": (6, ["Nullifier on {T}!"], ["¡Nullifier a {T}!"]), "mask_of_madness": (4, ["Mask of Madness on {A}!"], ["¡{A} prende la Mask of Madness!"]),
 "smoke_of_deceit": (5, ["Smoke is broken!"], ["¡Se rompe el smoke!"]), "silver_edge": (5, ["{A} goes invisible!"], ["¡{A} se hace invisible!"]), "invis_sword": (5, ["{A} goes invisible!"], ["¡{A} se hace invisible!"]), "ghost": (5, ["{A} goes ghost form!"], ["¡{A} se vuelve fantasma!"]), "magic_wand": (2, ["{A} pops the wand!"], ["¡{A} usa la varita!"]), "disperser": (5, ["Disperser from {A}!"], ["¡Disperser de {A}!"])}
# Lo que se grita con nombre propio.
HEC = {"enigma_black_hole": ("BLACK HOLE! {A} has the BLACK HOLE!", "¡BLACK HOLE! ¡{A} mete el BLACK HOLE!"), "tidehunter_ravage": ("RAVAGE! {A} hits the RAVAGE!", "¡RAVAGE! ¡{A} mete el RAVAGE!"), "magnataur_reverse_polarity": ("REVERSE POLARITY from {A}!", "¡REVERSE POLARITY de {A}!"), "faceless_void_chronosphere": ("CHRONOSPHERE! {A} drops the Chrono!", "¡CHRONOSPHERE! ¡{A} tira la Chrono!"),
 "earthshaker_echo_slam": ("ECHO SLAM! {A} with the ECHO!", "¡ECHO SLAM! ¡{A} con el ECHO!"), "juggernaut_omni_slash": ("OMNISLASH onto {T}!", "¡OMNISLASH sobre {T}!"), "lina_laguna_blade": ("LAGUNA BLADE onto {T}!", "¡LAGUNA a {T}!"), "lion_finger_of_death": ("FINGER OF DEATH onto {T}!", "¡FINGER a {T}!"), "pudge_dismember": ("{A} is chewing on {T}!", "¡{A} se está comiendo a {T}!"), "axe_culling_blade": ("{A} goes for the DUNK on {T}!", "¡{A} busca el hachazo sobre {T}!"),
 "legion_commander_duel": ("DUEL! {A} against {T}!", "¡DUELO! ¡{A} contra {T}!"), "bloodseeker_rupture": ("Rupture on {T}, he cannot move or he dies!", "¡Rupture a {T}, si se mueve se muere!"), "skywrath_mage_mystic_flare": ("MYSTIC FLARE from {A}!", "¡MYSTIC FLARE de {A}!"), "nevermore_requiem": ("REQUIEM! {A} with the REQUIEM!", "¡REQUIEM! ¡{A} con el REQUIEM!"), "zuus_thundergods_wrath": ("THUNDERGOD'S WRATH! The whole map feels it!", "¡THUNDERGOD'S WRATH! ¡Lo siente el mapa entero!"),
 "silencer_global_silence": ("GLOBAL SILENCE! Nobody can cast a thing!", "¡GLOBAL SILENCE! ¡Nadie puede tirar nada!"), "dazzle_shallow_grave": ("SHALLOW GRAVE on {T}! He will NOT die!", "¡SHALLOW GRAVE a {T}! ¡No se muere!"), "oracle_false_promise": ("FALSE PROMISE on {T}!", "¡FALSE PROMISE a {T}!"), "omniknight_guardian_angel": ("GUARDIAN ANGEL from {A}!", "¡GUARDIAN ANGEL de {A}!"), "abaddon_borrowed_time": ("BORROWED TIME! {A} heals off everything!", "¡BORROWED TIME! ¡{A} se cura con cada golpe!"), "phoenix_supernova": ("SUPERNOVA! {A} is in the egg!", "¡SUPERNOVA! ¡{A} está en el huevo!"),
 "winter_wyvern_winters_curse": ("WINTER'S CURSE on {T}!", "¡WINTER'S CURSE a {T}!"), "terrorblade_sunder": ("SUNDER! {A} swaps his life with {T}!", "¡SUNDER! ¡{A} cambia su vida con la de {T}!"), "sven_gods_strength": ("{A} is RED, God's Strength is on!", "¡{A} está ROJO, God's Strength activado!"), "ursa_enrage": ("{A} is ENRAGED!", "¡{A} con el ENRAGE!"), "doom_bringer_doom": ("DOOM on {T}! He can't do anything!", "¡DOOM a {T}! ¡No puede hacer nada!"), "necrolyte_reapers_scythe": ("REAPER'S SCYTHE on {T}!", "¡REAPER'S SCYTHE a {T}!"),
 "sniper_assassinate": ("{A} takes aim at {T}!", "¡{A} le apunta a {T}!"), "phantom_assassin_phantom_strike": ("{A} jumps onto {T}!", "¡{A} salta sobre {T}!"), "slark_pounce": ("Pounce from {A}!", "¡Pounce de {A}!"), "slark_shadow_dance": ("SHADOW DANCE! They can't even see {A}!", "¡SHADOW DANCE! ¡Ni siquiera ven a {A}!"), "vengefulspirit_nether_swap": ("SWAP! {A} swaps with {T}!", "¡SWAP! ¡{A} se cambia con {T}!"), "furion_teleportation": ("{A} is teleporting!", "¡{A} se teletransporta!"),
 "muerta_pierce_the_veil": ("PIERCE THE VEIL! {A} is in the ult!", "¡PIERCE THE VEIL! ¡{A} prende la definitiva!"), "wisp_tether": ("Tether onto {T}!", "¡Tether con {T}!"), "wisp_relocate": ("RELOCATE from {A}!", "¡RELOCATE de {A}!"), "spirit_breaker_charge_of_darkness": ("{A} is charging {T}!", "¡{A} carga contra {T}!"), "pudge_meat_hook": ("{A} throws the HOOK!", "¡{A} tira el HOOK!"), "mirana_arrow": ("{A} lets the arrow fly!", "¡{A} suelta la flecha!"), "kunkka_ghostship": ("GHOSTSHIP is coming in!", "¡Ahí viene el GHOSTSHIP!")}
class Azar(random.Random):
    """Entre varias frases escoge la que hace más tiempo que no se dice, contando también las otras jugadas (M: frase -> turno)."""
    M = None; fuera = ()
    def clave(s, w):
        w = str(w).lower()
        for n in s.fuera: w = w.replace(n, "#")
        return re.sub(r"[\d.,]+", "#", w)
    def usa(s, w): s.M[s.clave(w)] = len(s.M) and max(s.M.values()) + 1
    def choice(s, l):
        l = list(l); s.shuffle(l); w = min(l, key=lambda w: s.M.get(s.clave(w), -1)); s.usa(w); return w
class Par(str):
    """Un título en inglés con su pareja en español."""
    def __new__(c, a, b): o = str.__new__(c, a); o.es = b; return o
def lines(l, x, e, he, M=None):
    EN = l == "en"; R = Azar(f"{l}{x['m']}.{x['id']}.{x['t']}"); R.M = {} if M is None else M; N = name(x["n"]); va, dura = x["va"], x["dura"]; yo = e["yo"]; mio = e["h"][yo][2]; TRD = {}
    def T_(a, b):
        """La frase en el idioma que toca. En inglés se guarda también la pareja en español, para los subtítulos."""
        if EN:
            for u, w in zip(a, b) if isinstance(a, list) else [(a, b)]:
                if not (u and w): continue
                u, w = u.strip(), w.strip(); TRD[u] = w; p, q = ([z.strip() for z in re.findall(r"[^!?.]+(?:\.{3}|[!?.])+", k)] for k in (u, w))
                if len(p) == len(q): [TRD.setdefault(a_, b_) for a_, b_ in zip(p, q)]
                for k, z in list({u: w, **(dict(zip(p, q)) if len(p) == len(q) else {})}.items()):
                    if k.startswith("And ") and z.startswith("Y "): TRD.setdefault(k[4:], z[2].upper() + z[3:])
        return a if EN else b
    def tr(t):
        """De lo dicho en inglés a su pareja en español, trozo a trozo."""
        o = []; t = t.strip(); K = sorted((k for k in TRD if len(k) > 3), key=len, reverse=True)
        while t:
            k = next((k for k in K if t.lower().startswith(k.lower())), None)
            if k is None: q = re.match(r"[^!?.]*[!?.,]*\s*", t)[0] or t; o.append("<" + q.strip() + ">"); t = t[len(q):]; continue
            o.append(TRD[k]); t = t[len(k):].strip()
        t = " ".join(o)
        for a, b in (("one", "uno"), ("two", "dos"), ("three", "tres"), ("four", "cuatro"), ("five", "cinco"), ("the enemy", "el enemigo")): t = re.sub(rf"\b{a}\b", b, t); t = re.sub(rf"\b{a.capitalize()}\b", b.capitalize(), t); t = re.sub(rf"\b{a.upper()}\b", b.upper(), t)
        t = re.sub(r"^((?:Bueno|Mira|A ver|Fíjate|Y ojo con esto), )(?:Y )?(\w)", lambda q: q[1] + (q[2].lower() if not any(t[q.start(2):].startswith(n) for n in [N, *(hn(i) for i in range(10)), *HNOM]) else q[2]), t)
        for i in range(10): n = hn(i); t = t.replace(n, n.replace(" and ", " y "))
        return re.sub(r"(, )(¡?)([A-ZÁÉÍÓÚ])(?=[a-záéíóú]+ )", lambda q: q[1] + q[2] + (q[3] if any(n.startswith(q[3]) and t[q.start(3):].startswith(n) for n in [N, *(hn(i).replace(" and ", " y ") for i in range(10)), *HNOM]) else q[3].lower()), t)
    hn = lambda i: (he.get(e["h"][i][1], e["h"][i][0].replace("_", " ").title())).replace(" and ", " and " if EN else " y "); quien = lambda i: N if i == yo else hn(i); H = hn(yo); R.fuera = sorted({N.lower(), *(hn(i).lower() for i in range(10))}, key=len, reverse=True); off = e["de"] - va; ev = sorted([[q[0] + off, *q[1:]] for q in e["e"]], key=lambda q: q[0]); ev = [q for q in ev if -.5 <= q[0] < dura]
    def hp(i, t):
        k = max(0, min(len(e["p"][i]) // 5 - 1, int((t - off) * 10))) * 5; p = e["p"][i]; return p[k + 2], p[k + 3], p[k + 4]
    c = x["c"]; muertes = [(q[0], q[2], q[3]) for q in ev if q[1] == "m" and q[3] >= 0]; own = lambda q: q[2] == yo
    # ---- los momentos que mandan ----
    if c in "345": A = [q for q in muertes if q[1] == yo and e["h"][q[2]][2] != mio]
    elif c == "su": A = [q for q in muertes if e["h"][q[2]][2] != mio]
    else: A = [q for q in muertes if own(q)][-1:]
    if not A: return []
    G = []
    for q in A:
        if G and q[0] - G[-1][0][0] < 1.35: G[-1].append(q)
        else: G.append([q])
    prev = max(0, len(x["k"]) - len(A)) if c in "345" else 0
    # ---- lo demás que pasa, con su peso ----
    B = []; visto = {}
    def beat(t, p, frase, dura_=1.6, vale=None): B.append([t, p, frase, dura_, vale])
    for q in ev:
        t, k = q[0], q[1]
        if k == "h":
            s, d, a = q[2], q[3], q[4]; f = NOM["a"].get(a)
            if CALLA.search(a) or not f or (a, s) in visto and t - visto[a, s] < 6: continue
            visto[a, s] = t; obj = d >= 0 and d != s; pas = f[2] == "Passive"
            if pas or "Toggle" in str(f[2]): continue
            p = (7.5 if f[1] else 3) + (2 if s == yo else 0) + (1.5 if d == yo and s != yo else 0) + (.7 if obj else 0) + (.5 if e["h"][s][2] == mio else 0)
            es_ = ""
            if a in HEC and ("{T}" not in HEC[a][0] or obj): tx = HEC[a][0 if EN else 1]; es_ = HEC[a][1]; p += 2
            elif obj and e["h"][s][2] == e["h"][d][2]: tx = R.choice(T_(["{A} puts {S} on {T}!", "{A} uses {S} on {T}!", "{T} gets {S} from {A}!"], ["¡{A} le pone {S} a {T}!", "¡{A} usa {S} en {T}!", "¡{T} recibe {S} de {A}!"]))
            elif obj: tx = R.choice(T_(["{A} hits {T} with {S}!", "{A} goes for {T} with {S}!", "{A} puts {S} on {T}!", "{S} lands on {T}!"], ["¡{A} le mete {S} a {T}!", "¡{A} busca a {T} con {S}!", "¡{A} le tira {S} a {T}!", "¡{T} se come el {S}!"]))
            else: tx = R.choice(T_(["{A} uses {S}!", "There's {S} from {A}!", "{A} throws out {S}!", "{A} answers with {S}!"], ["¡{A} tira {S}!", "¡Ahí está {S} de {A}!", "¡{A} usa {S}!", "¡{A} responde con {S}!"]))
            S = f[0].upper() if f[1] else f[0]; es_ = (es_ or TRD.get(tx, "")).format(S=S, A=quien(s), T=quien(d) if obj else ""); tx = tx.format(S=S, A=quien(s), T=quien(d) if obj else ""); t0_ = tx
            if f[1]:   # a cuántos agarró: los que reciben daño suyo justo después y no antes
                antes = {z[3] for z in ev if z[1] == "d" and z[2] == s and t - 1.2 < z[0] < t}; da = {z[3] for z in ev if z[1] == "d" and z[2] == s and t <= z[0] < t + 1.3 and z[3] >= 0 and e["h"][z[3]][2] != e["h"][s][2]} - antes
                if len(da) >= 2: n = len(da); tx += T_(f" It hits {['', '', 'two', 'three', 'four', 'all five'][n]} of them!", f" ¡Agarra a {['', '', 'dos', 'tres', 'cuatro', 'los cinco'][n]}!")
            if EN: TRD[tx] = (es_ + " " + TRD.get(tx[len(t0_):].strip(), "")).strip()
            beat(t, p, tx, vale=lambda c, s=s: not hp(s, c)[2])
        elif k == "o":
            o = OBJ.get(q[4]); s, d = q[2], q[3]
            if not o or (q[4], s) in visto and t - visto[q[4], s] < 6: continue
            visto[q[4], s] = t; op = [w for w in o[1 if EN else 2] if "{T}" not in w or d >= 0 and d != s]
            if op: w_ = R.choice(op); fm = dict(A=quien(s), T=quien(d) if d >= 0 else ""); TRD.update({w_.format(**fm): o[2][min(len(o[2]) - 1, o[1].index(w_))].format(**fm)} if EN else {}); beat(t, o[0] + (2 if s == yo else 0) + (1 if d == yo else 0), w_.format(**fm), vale=lambda c, s=s: not hp(s, c)[2])
        elif k == "m" and not any(q[0] == z[0] and q[3] == z[2] for z in A) and q[3] >= 0:
            v = q[3]
            if v == yo: beat(t, 9, R.choice(T_([f"{N} is down!", f"They get {N}!", f"And {N} falls!"], [f"¡Cae {N}!", f"¡Agarran a {N}!", f"¡Tumban a {N}!"])))
            elif e["h"][v][2] == mio: beat(t, 7, R.choice(T_([f"They lose {hn(v)}!", f"{hn(v)} is dead on his side!", f"{hn(v)} doesn't make it!", f"One of his own falls, it's {hn(v)}!"], [f"¡Pierden a {hn(v)}!", f"¡Cae {hn(v)}, de los suyos!", f"¡{hn(v)} no aguanta!", f"¡Les matan a {hn(v)}!"])))
            else: beat(t, 7, R.choice(T_([f"{hn(v)} goes down too!", f"His team picks up {hn(v)}!", f"{hn(v)} drops as well!", f"And that's {hn(v)} gone!"], [f"¡Cae también {hn(v)}!", f"¡Su equipo se lleva a {hn(v)}!", f"¡{hn(v)} tampoco se salva!", f"¡Y {hn(v)} se va con él!"])))
    # la vida: la suya cuando peligra y la de quien está a punto de caer
    bajo = 0; minimo = (1, 0, 0); ult = -9
    for d10 in range(0, int(dura * 10), 2):
        t = d10 / 10; h, m, muerto = hp(yo, t)
        if t < off or t > off + e["dura"]: continue
        if not muerto and m and h / m < minimo[0]: minimo = (h / m, h, t)
        f = h / m if m else 1; bajo = bajo and not muerto; r = int(round(h, -1)) or h
        if not muerto and f < .33 and t - ult > 5: ult = t; bajo = 1; beat(t, 8.5 if f < .2 else 7, R.choice(T_([f"{N} is down to {r} health!", f"He's got {r} HP left, he's in trouble!", f"{r} HP! He is hanging by a thread!", f"Only {r} health on {N}!", f"One more hit and {N} is dead, {r} health!"], [f"¡A {N} le quedan {r} de vida!", f"¡Tiene {r} de vida, está en problemas!", f"¡{r} de vida! ¡Está pendiendo de un hilo!", f"¡Solo {r} de vida para {N}!", f"¡Un golpe más y se muere {N}, {r} de vida!"])), 3.2, lambda c, r=r: (lambda q: not q[2] and q[1] and q[0] / q[1] < .36)(hp(yo, c)))
        elif bajo and f > .62 and not muerto: bajo = 0; beat(t, 6.5, R.choice(T_([f"And he's healed back up, he is still in this!", f"{N} is back up to {r}!"], ["¡Y se recuperó, sigue vivo!", f"¡{N} vuelve a tener {r} de vida!"])), 2, lambda c: not hp(yo, c)[2])
    for i in range(10):
        if i == yo: continue
        u = -9
        for d10 in range(0, int(dura * 10), 3):
            t = d10 / 10; h, m, mu = hp(i, t)
            if t < off or t > off + e["dura"] or mu or not m or h / m > .16 or t - u < 6 or t - ult < 0: continue
            if any(z[2] == i and 0 < z[0] - t < 1.6 for z in muertes): u = t; continue
            u = t; ene = e["h"][i][2] != mio; beat(t, 5 if ene else 5.5, R.choice(T_([f"{hn(i)} is almost dead!", f"{hn(i)} is one hit away!", f"{hn(i)} is barely standing!", f"{hn(i)} has nothing left!"], [f"¡A {hn(i)} no le queda nada!", f"¡{hn(i)} está a un golpe!", f"¡{hn(i)} apenas se sostiene!", f"¡{hn(i)} está en las últimas!"])) if ene else T_(f"{hn(i)} is about to die, he needs help!", f"¡{hn(i)} se muere, necesita ayuda!"), 1.4, lambda c, i=i: not hp(i, c)[2])
    # ---- se arma: un tramo corrido entre muerte y muerte ----
    L = []; usado = set(); dicho = set()
    pos = lambda i, t: (lambda k: e["p"][i][k:k + 2])(max(0, min(len(e["p"][i]) // 5 - 1, int((t - off) * 10))) * 5)
    def cerca(q):
        """Lo que pasa donde está la cámara: junto a él, o en cualquier lado si está muerto."""
        if hp(yo, q[0])[2] or yo in q[2:4]: return True
        a = pos(yo, q[0]); return any(0 <= i < 10 and (lambda b: abs(a[0] - b[0]) + abs(a[1] - b[1]) < 3200)(pos(i, q[0])) for i in q[2:4])
    dif = lambda a, b: 0 <= a < 10 and 0 <= b < 10 and e["h"][a][2] != e["h"][b][2]
    AC = [0.0] + [q[0] for q in ev if q[0] > 0 and (q[1] == "d" and dif(q[2], q[3]) or q[1] == "m") and cerca(q)] + [dura]; PAUSAS = [(a, b) for a, b in zip(AC, AC[1:]) if b - a > 2.6]; charla = set(); ultimo = [-9]
    # lo que pasa lejos de la cámara no se cuenta, y en una pausa solo lo importante
    LEJ = {q[0] for q in ev if q[1] in "ho" and not cerca(q)}; B = [b for b in B if b[0] not in LEJ and (b[1] >= 6.4 or not any(p[0] + .7 < b[0] < p[1] - .5 for p in PAUSAS))]
    def calma(t, hay):
        """Lo que se comenta en una pausa: cómo está la cosa de verdad, y en voz tranquila."""
        a, b = vivos(t); h, m, mu = hp(yo, t); r = int(round(h, -1)); O = []; hubo = any(0 < z < t - .5 for z in AC[1:-1])
        if hubo and a and b and (a < 5 or b < 5): O += T_([f"They back off for a second. {a} against {b}.", f"A little pause here, {a} alive against {b}.", f"Everybody takes a breath. It's {a} against {b}."], [f"Se separan un momento. Quedan {a} contra {b}.", f"Una pausa aquí. {a} vivos contra {b}.", f"Todos toman aire. Son {a} contra {b}."])
        if hubo and not mu and m and h / m < .5: O += T_([f"{N} has {r} health left, he has to be careful.", f"With {r} health, does {N} go back in?"], [f"A {N} le quedan {r} de vida, tiene que cuidarse.", f"Con {r} de vida, ¿vuelve a entrar {N}?"])
        elif hubo and not mu and m and h / m > .8: O += T_([f"{N} is still healthy, he can go again.", f"{N} has plenty of health for another round."], [f"{N} sigue entero, puede volver a entrar.", f"{N} tiene vida de sobra para otra vuelta."])
        en = [i for i in range(10) if e["h"][i][2] != mio and not hp(i, t)[2] and hp(i, t)[1] and hp(i, t)[0] / hp(i, t)[1] < .35 and cerca((t, "", i, i))]
        if hubo and en: O += T_([f"{hn(en[0])} is hurt, keep an eye on that.", f"{hn(en[0])} is the one in danger now."], [f"{hn(en[0])} está herido, ojo con eso.", f"El que peligra ahora es {hn(en[0])}."])
        if not hubo: O += T_(["Nothing yet. Everybody is waiting.", "It is quiet for now.", "Nobody wants to go first."], ["Todavía nada. Todos esperan.", "Por ahora está tranquilo.", "Nadie quiere entrar primero."])
        return [w for w in O if w not in dicho and words(w) / 2.3 <= hay - .5]
    NOMS = sorted({N, *(hn(i) for i in range(10))}, key=len, reverse=True); de = lambda w: next((n for n in NOMS if w.startswith(n + " ")), "")
    def pela(w):
        """La frase sin gritos, lista para ir dentro de una más larga; None si lleva varias o pregunta."""
        w = w.strip(); q = re.sub(r"[¡!.]+", "", w).strip(); return None if w in GEN or "?" in w or "..." in w or len(re.findall(r"[^!?.]+[!?.]+", w)) != 1 else q
    HEN = {f_[0] for f_ in NOM["a"].values()}; baja = lambda q: q if de(q) or any(q.startswith(h_) for h_ in HEN) or q.split()[0].isupper() and len(q.split()[0]) > 1 or not EN and q.startswith(H) or EN and q.startswith(("I ", H)) else q[0].lower() + q[1:]
    def une_(l, fin, grito):
        """Varias cosas seguidas dichas de corrido, como habla la gente, y no una lista de gritos."""
        o = []; cu = ""; su = ""; nx = 0
        def cierra():
            nonlocal cu, nx
            if cu: cu = cu[0].upper() + cu[1:]; o.append((("" if EN else "¡") + cu + "!") if grito else cu + "."); cu = ""; nx = 0
        for w in l:
            q = pela(w)
            if q is None: cierra(); o.append(w if grito else w.replace('¡', '').replace('!', '.')); su = ""; continue
            n = de(q)
            if cu and nx < 2:
                if n and n == su: cu += (" and " if EN else " y ") + q[len(n) + 1:]
                else: cu += R.choice(T_([", and {}", ", now {}", ", and then {}", ", while {}" if n else ", then {}"], [", y {}", ", ahora {}", ", y ahí mismo {}", ", y enseguida {}"])).format(baja(q)).replace("y ahí mismo ahí está", "y ahí está").replace("ahora ahí está", "y ahí está").replace("now there's", "and there's").replace("y enseguida ahí está", "y ahí está")
                nx += 1
            else: cierra(); cu = q
            su = n
        cierra(); t = " ".join(o)
        return re.sub(r"[.!]$", "...", t).replace("¡", "", 1 if t.startswith("¡") else 0) if fin else t
    def tramo(t0, t1, ini, color, mood="hi"):
        """Desde t0 hasta t1: lo más importante de cada instante, pegado a su segundo. Lo de menos va en voz baja y, cuando pasa algo grande, se emociona de golpe."""
        cur = t0; TX = []; b0 = t0
        largo = lambda: sum(words(w) + 1 for w, _ in TX) / WPS
        def suelta():
            nonlocal TX
            if TX:
                a = [w for w, g in TX if not g]; b = [w for w, g in TX if g]; tx = " ".join(q for q in (une_(a, bool(b), False) if a else "", une_(b, False, True) if b else "") if q); m = "gi" if a and b else "hi" if b else "lo"
                es = " ".join(tr(w) for w, _ in TX) if EN else None
                if es and m == "lo": es = re.sub(r"!", ".", es.replace("¡", ""))
                if words(tx) > 1: put(b0, min(t1, b0 + words(tx) / (2.2 if m == "lo" else 2.4) + .2), tx, mood=m, es=es)
            TX = []
        def habla(w, g):
            nonlocal cur, b0
            if TX and (cur - (b0 + largo()) > .8 or TX[-1][1] and not g or largo() > 7): suelta()
            if not TX: b0 = cur
            TX.append((w, g)); cur += (words(w) + 1) / (2.35 if not g else WPS) + .1
        if ini: habla(ini, mood != "lo")
        while t1 - cur > .95:
            op = [b for b in B if id(b) not in usado and b[2] not in dicho and cur - b[3] <= b[0] <= cur + .35 and (not b[4] or b[4](cur)) and words(b[2]) / WPS <= t1 - cur + .25]
            if op: b = max(op, key=lambda b: b[1] - .5 * abs(b[0] - cur) - (3 if R.clave(b[2]) in dicho else 0)); usado.add(id(b)); dicho.update((b[2], R.clave(b[2]))); habla(b[2], b[1] >= 6.9); continue
            sig = min((b[0] for b in B if id(b) not in usado and b[0] > cur), default=99); pa = next((p for p in PAUSAS if p[0] + .5 <= cur < p[1] - .3), None)
            if pa:
                fin = min(pa[1], sig, t1); co = calma(cur, fin - cur) if pa not in charla and not charla else []
                if co: suelta(); charla.add(pa); w = R.choice(co); dicho.add(w); put(cur + .3, cur + .4 + words(w) / 2.2, w, "C", "cs"); cur += .8 + words(w) / 2.3
                else: cur = max(cur + .3, min(fin, cur + 1))
                continue
            muerto = hp(yo, cur)[2] and c != "mb"; col = T_(["The fight goes on without him!", "His team has to finish this!", f"{N} can only watch now!", "It keeps going, they're not done!"], ["¡La pelea sigue sin él!", "¡Su equipo tiene que terminarla!", f"¡{N} ya solo puede mirar!", "¡Esto sigue, no han terminado!"]) if muerto else color
            hueco = min(sig, t1) - cur; co = [w for w in col if w not in dicho and words(w) / WPS <= hueco + .3]
            if co and hueco > 1.4 and cur - ultimo[0] > 5: w = R.choice(co); dicho.add(w); habla(w, bool(TX and TX[-1][1])); ultimo[0] = cur
            else: cur += .3
        suelta()
    vivos = lambda t: [sum(1 for i in range(10) if e["h"][i][2] == eq and not hp(i, t)[2]) for eq in (mio, 1 - mio)]
    def cuenta(t):
        a, b = vivos(t); return R.choice(T_([f"It is {a} against {b} now!", f"{a} left against {b}!", f"The numbers say {a} to {b}!"], [f"¡Son {a} contra {b}!", f"¡Quedan {a} contra {b}!", f"¡Ahora es {a} contra {b}!"])) if a != b and a and b else None
    GEN = T_(["He keeps hitting!", "They're all on top of each other!", "Look at this fight!", "He is not backing down!", "Where does he go from here?", "Nobody is letting go!", "They're trading blows here!", "It's getting messy!", "Who blinks first?", "Everything is on the table!", "He stays in!", "This is a real brawl!"],
        ["¡No deja de pegar!", "¡Están todos encima!", "¡Miren esta pelea!", "¡No se echa para atrás!", "¿Y ahora qué hace?", "¡Nadie retrocede!", "¡Se están dando con todo!", "¡Esto se puso feo!", "¿Quién afloja primero?", "¡Golpe por golpe!", "¡Se queda ahí, no se va!", "¡Qué intercambio!"])
    INI = {"345": T_([f"Here we go! {N} on {H}!", f"Watch {N} here on {H}!", f"{N} is in on {H}!", f"Eyes on {N}, he's got {H}!", f"{H} is on the hunt, and that's {N}!", f"This is {N}, playing {H}!", f"{N} has seen something with {H}!"], [f"¡Aquí vamos! ¡{N} con {H}!", f"¡Ojo con {N}, que trae a {H}!", f"¡Entra {N} con {H}!", f"¡Miren a {N} con {H}!", f"¡{H} sale de cacería, y lo lleva {N}!", f"¡Este es {N}, jugando {H}!", f"¡{N} vio algo con {H}!"]),
        "su": T_([f"Here comes the fight, {N} on {H}!", f"Big fight! {N} is there with {H}!", f"They're going in, {N} right behind on {H}!", f"{N} is keeping his team together with {H}!", f"Watch the support here, {N} on {H}!"], [f"¡Se viene la pelea, {N} con {H}!", f"¡Pelea grande! ¡Ahí está {N} con {H}!", f"¡Entran, y {N} va detrás con {H}!", f"¡{N} cuida a los suyos con {H}!", f"¡Fíjense en el support, {N} con {H}!"]),
        "mb": T_([f"{N} is dead, but he has buyback!", f"{N} is watching this from the grave!", f"{N} is out, and his team is fighting without him!"], [f"¡{N} está muerto, pero tiene para volver!", f"¡{N} mira la pelea desde la tumba!", f"¡{N} está fuera y los suyos pelean sin él!"]), "mf": T_([f"{N} is back out on the map with {H}.", f"Here's {N} on {H}, and he needs a quiet moment.", f"{N} is alive again, {H} back in action.", f"Let's follow {N} on {H} for a bit."], [f"Ahí va {N} otra vez con {H}.", f"Aquí está {N} con {H}, necesita un respiro.", f"{N} revivió, {H} vuelve a la acción.", f"Vamos a seguir un rato a {N} con {H}."])}["345" if c in "345" else c]
    if c == "mf": GEN = T_(["Careful, careful!", "I don't like where this is going!", "Where is he going?", "Somebody tell him to turn around!", "This smells like trouble!", "They know where he is!"], ["¡Cuidado, cuidado!", "¡No me gusta nada esto!", "¿Pero a dónde va?", "¡Que alguien le diga que se devuelva!", "¡Esto huele a problema!", "¡Ya saben dónde está!"])
    put = lambda t, end, txt, who="A", mood="hi", es=None: L.append({**({"es": es or tr(txt)} if EN else {}), "t": round(max(.15, t), 2), "end": round(min(end, dura - .2), 2), "txt": re.sub(r"\s+", " ", txt), "who": who, "mood": mood})
    t1 = G[0][0][0]
    if c == "mb":
        tb = x["t"] - va; tramo(.2, tb, R.choice(INI if hp(yo, .3)[2] else T_([f"{N} is in trouble here on {H}!", f"Watch {N} here on {H}!"], [f"¡{N} está en problemas con {H}!", f"¡Ojo con {N}, que trae a {H}!"])), GEN[1:5], "lo"); tramo(tb + .2, t1 - .1, R.choice(T_([f"BUYBACK! {N} buys back in!", f"HE BUYS BACK! {N} is in again!", f"{N} PAYS UP! He's back!", f"THERE IT IS, THE BUYBACK! {N} returns!"], [f"¡BUYBACK! ¡{N} compra la vida!", f"¡COMPRA LA VIDA! ¡{N} vuelve!", f"¡{N} PAGA Y VUELVE A LA PELEA!", f"¡AHÍ ESTÁ EL BUYBACK! ¡Regresa {N}!"])), T_(["It's all or nothing!", "Can he turn this around?", "He runs straight back in!", "That gold has to pay off!"], ["¡Es todo o nada!", "¿Podrá darle la vuelta?", "¡Va directo otra vez!", "¡Ese oro tiene que rendir!"]))
    else: tramo(.2, t1 - .05, R.choice(INI), GEN, "lo")
    n = prev; tot = len(A) + prev; vida = 0
    for g, q in enumerate(G):
        t = q[0][0]; ult_ = g == len(G) - 1; nx = dura if ult_ else G[g + 1][0][0]; V = [hn(z[2]) for z in q]; n += len(q); k0 = q[-1][1]
        if c in ("mb", "mf"):
            K = hn(k0) if k0 >= 0 else T_("the enemy", "el enemigo"); put(t, dura - 3, R.choice(T_([f"OH NO! {K} KILLS HIM! {N} IS DEAD AGAIN!", f"{K} GETS HIM! {N} GOES DOWN AGAIN!", f"AND HE'S GONE! {K} TAKES HIM DOWN AGAIN!", f"{N} FALLS TO {K}! NOT AGAIN!", f"{K} WAS WAITING FOR HIM! {N} IS DEAD!"], [f"¡AY, NO! ¡{K} LO MATA! ¡{N} MUERE OTRA VEZ!", f"¡LO AGARRA {K}! ¡CAE {N} DE NUEVO!", f"¡SE ACABÓ! ¡{K} LO TUMBA OTRA VEZ!", f"¡{N} CAE ANTE {K}! ¡OTRA VEZ NO!", f"¡{K} LO ESTABA ESPERANDO! ¡MUERTO {N}!"])), mood="top"); break
        if len(V) == 1:
            if c == "su" and k0 >= 0 and k0 != yo: s = R.choice(T_([f"{hn(k0)} kills {V[0]}!", f"{V[0]} falls to {hn(k0)}!", f"{hn(k0)} finishes {V[0]}!", f"{hn(k0)} gets {V[0]}!"], [f"¡{hn(k0)} mata a {V[0]}!", f"¡Cae {V[0]}, se lo lleva {hn(k0)}!", f"¡{hn(k0)} remata a {V[0]}!", f"¡{V[0]} cae ante {hn(k0)}!"]))
            else: s = R.choice(T_([f"{V[0]} goes down!", f"He KILLS {V[0]}!", f"Down goes {V[0]}!", f"{V[0]} is dead!", f"He finds {V[0]}!", f"{V[0]} can't get away!", f"{V[0]} is off the map!"], [f"¡Cae {V[0]}!", f"¡MATA a {V[0]}!", f"¡Se lleva a {V[0]}!", f"¡Fuera {V[0]}!", f"¡Encuentra a {V[0]}!", f"¡{V[0]} no se escapa!", f"¡Liquida a {V[0]}!"]))
        elif len(V) == 2: s = R.choice(T_([f"{V[0]} goes down, {V[1]} goes down!", f"{V[0]} and {V[1]}, both dead!", f"{V[0]} falls, and {V[1]} right after!"], [f"¡Cae {V[0]}, cae {V[1]}!", f"¡{V[0]} y {V[1]}, los dos fuera!", f"¡Cae {V[0]}, y enseguida {V[1]}!"]))
        else: s = T_(", ".join(V[:-1]) + f" and {V[-1]}, all dead!", "¡" + ", ".join(V[:-1]) + f" y {V[-1]}, todos fuera!")
        if c in "345" and ult_ and n >= 5: s = R.choice(T_(["HE GETS THE LAST ONE!", "AND THE LAST ONE FALLS!", "ALL OF THEM, HE KILLS THEM ALL!"], ["¡Y CAE EL ÚLTIMO!", "¡LOS MATA A TODOS!", "¡SE LLEVA AL ÚLTIMO!"]))
        if c in "345":
            s += " " + {1: "", 2: R.choice(T_(["That's two!", "Double kill!", "Two down!", ""], ["¡Van dos!", "¡Doble baja!", "¡Ya son dos!", ""])) if n == 2 and nx - t > 3 else "", 3: R.choice(T_(["TRIPLE KILL!"], ["¡TRIPLE KILL!"])) if n == 3 else "", 4: R.choice(T_(["ULTRA KILL!"], ["¡ULTRA KILL!"])) if n == 4 else ""}.get(n, T_("RAMPAGE!", "¡RAMPAGE!")); h, m, mu = hp(yo, q[-1][0] + .1)
            if not mu and m and h / m < .3 and not ult_ and not vida and (words(s) + 5) / 2 < nx - t: vida = 1; s += " " + T_(f"And he has {int(round(h, -1))} health!", f"¡Y le quedan {int(round(h, -1))} de vida!")
        elif not ult_ and len(G) > 2 and g % 2 and cuenta(t + .3): s += " " + cuenta(t + .3)
        if not ult_: tramo(t, nx - .05, s, T_(["He wants more!", "And he's not done!", "Who's next?!", "He's looking for another one!"], ["¡Quiere más!", "¡Y no ha terminado!", "¿Quién sigue?", "¡Ya busca al otro!"]) + GEN if c in "345" else GEN); continue
        if c in "345" and minimo[0] < .3 and tot >= 3 and minimo[2] < t: h = int(round(minimo[1], -1)); s += " " + {3: T_(f"HE HAD {h} HEALTH LEFT!", f"¡CON {h} DE VIDA!"), 4: T_(f"WITH {h} HEALTH! {N.upper()} IS UNBELIEVABLE!", f"¡CON {h} DE VIDA! ¡{N.upper()} ES INCREÍBLE!")}.get(min(5, tot), T_(f"{N.upper()} KILLS THE ENTIRE TEAM!", f"¡{N.upper()} MATÓ AL EQUIPO ENTERO!"))
        elif c in "345": s += " " + R.choice({3: T_([f"What a play by {N}!", f"{N}, are you kidding me?!", f"{N} takes three of them!", f"That is all {N}!", f"Beautifully done, {N}!"], [f"¡Qué jugada de {N}!", f"¡{N}, por favor, qué es esto!", f"¡{N} se llevó a tres!", f"¡Todo eso lo hizo {N}!", f"¡Qué bien jugado, {N}!"]), 4: T_([f"{N.upper()} IS UNBELIEVABLE!", f"OH MY GOODNESS, {N.upper()}!", f"FOUR OF THEM! {N.upper()}!"], [f"¡{N.upper()} ES INCREÍBLE!", f"¡NO LO PUEDO CREER, {N.upper()}!", f"¡SE LLEVÓ A CUATRO {N.upper()}!"]), 5: T_([f"{N.upper()} KILLS THE ENTIRE TEAM!", f"{N.upper()} TOOK ALL FIVE!"], [f"¡{N.upper()} MATÓ AL EQUIPO ENTERO!", f"¡{N.upper()} SE LLEVÓ A LOS CINCO!"])}[min(5, max(3, tot))])
        else: a, b = vivos(min(t + .4, off + e["dura"])); s += " " + (T_(f"THEY WIPE THEM OUT! THE WHOLE TEAM IS DEAD!", "¡BORRARON AL EQUIPO ENTERO!") if not b else T_("AND THE FIGHT IS WON!", "¡Y LA PELEA ES SUYA!") if hp(yo, t)[2] else R.choice(T_([f"THEY WIN THE FIGHT! {N.upper()} HOLDS IT TOGETHER!", "AND THE FIGHT IS WON!", "THAT'S THE FIGHT, THEY TAKE IT!", f"{N.upper()} AND HIS TEAM WIN IT!"], [f"¡GANAN LA PELEA! ¡{N.upper()} LO SOSTUVO TODO!", "¡Y LA PELEA ES SUYA!", "¡SE QUEDAN CON LA PELEA!", f"¡{N.upper()} Y LOS SUYOS LA GANAN!"])))
        # A gritos se tarda más: si no cabe entero, se queda lo principal.
        while (tot < 5 or c not in "345") and words(s) / 2.3 > dura - .3 - t and len(re.findall(r"[^!?]+[!?]+", s)) > 2: q = re.findall(r"[^!?]+[!?]+", s); q.pop(-2 if len(q) > 3 else -1); s = "".join(q).strip()
        put(t, dura - 2.8, s, mood="top")
        L[-1]["kt"] = round(q[-1][0], 2) if isinstance(q[-1], tuple) else round(G[g][-1][0], 2)
    # ---- el analista: datos de verdad de esa pelea, cada vez uno distinto; si no hay nada que contar, se calla ----
    f, h, _ = minimo; h = int(round(h, -1)); z = x.get("z") or 0; O = []; ini = G[0][0][0]; fin_ = G[-1][-1][0]; red = lambda n: int(round(n, -2)); D = [q for q in ev if q[1] == "d" and dif(q[2], q[3])]
    hizo = {}; [hizo.__setitem__(q[2], hizo.get(q[2], 0) + q[4]) for q in D]; dan = hizo.get(yo, 0); eqd = sum(v for i, v in hizo.items() if e["h"][i][2] == mio); reci = sum(q[4] for q in D if q[3] == yo); aqui = {}; [aqui.__setitem__(q[3], aqui.get(q[3], 0) + q[4]) for q in D if q[2] == yo]
    solo = lambda t, lejos: not any(e["h"][i][2] == mio and i != yo and not hp(i, t)[2] and abs(pos(i, t)[0] - pos(yo, t)[0]) + abs(pos(i, t)[1] - pos(yo, t)[1]) < lejos for i in range(10)); cayo = any(own(q) for q in muertes); suyos = sum(e["h"][q[2]][2] == mio for q in muertes); otros = sum(e["h"][q[2]][2] != mio for q in muertes); hz = sum(1 for q in ev if q[1] == "h" and q[2] == yo and NOM["a"].get(q[4]) and NOM["a"][q[4]][2] != "Passive")
    def dato(k, en, es): O.append((k, T_(en, es)))
    if c in "345":
        if f < .3 and not cayo: dato("vida", [f"He was down to {h} health, and he still killed {tot}!", f"{h} health! That's how close he was to dying!"], [f"¡Llegó a tener {h} de vida, y aun así mató a {tot}!", f"¡{h} de vida! ¡Así de cerca estuvo de morirse!"])
        if dan > 2500: dato("dano", [f"{red(dan)} damage in one fight, that is ridiculous!", f"He dealt {red(dan)} damage all by himself!"], [f"¡{red(dan)} de daño en una sola pelea, qué barbaridad!", f"¡Él solo metió {red(dan)} de daño!"])
        if eqd and .55 < dan / eqd: p = int(round(100 * dan / eqd)); dato("parte", [f"{p} percent of his team's damage was his!", f"His team did the rest, but {p} percent of that damage is {N}!"], [f"¡El {p} por ciento del daño de su equipo fue suyo!", f"¡De todo el daño de su equipo, el {p} por ciento lo puso {N}!"])
        if not prev and 1 < fin_ - ini < 9: s_ = int(round(fin_ - ini)); dato("rapido", [f"{tot} kills in {s_} seconds, just like that!", f"From the first kill to the last, {s_} seconds!"], [f"¡{tot} muertes en {s_} segundos, así de rápido!", f"¡De la primera muerte a la última pasaron {s_} segundos!"])
        if all(solo(q[0], 2600) for q in A): dato("solo", ["And nobody was there to help him, he did that alone!", "Look around him, there is no teammate anywhere near!"], ["¡Y no tenía a nadie al lado, lo hizo solo!", "¡Miren alrededor, no había ni un compañero cerca!"])
        if aqui and max(aqui.values()) > 1500: k_ = max(aqui, key=aqui.get); dato("quien", [f"{hn(k_)} took {red(aqui[k_])} damage from him alone!", f"The one who suffered the most was {hn(k_)}!"], [f"¡A {hn(k_)} le metió {red(aqui[k_])} de daño él solo!", f"¡El que más sufrió fue {hn(k_)}!"])
        if reci > 2500 and not cayo: dato("aguanto", [f"They hit him for {red(reci)} damage, and he walks away!", f"He took {red(reci)} damage and he's still standing!"], [f"¡Le metieron {red(reci)} de daño y salió caminando!", f"¡Aguantó {red(reci)} de daño y sigue de pie!"])
        if cayo: dato("cayo", [f"They got him in the end, but he took {tot} with him!", "He died, and it was still worth it!"], [f"¡Al final lo mataron, pero se llevó a {tot}!", "¡Murió, y aun así valió la pena!"])
        if not x["g"]: dato("perdio", ["And they still lost this game, can you believe it?", "All of that, and the game still slipped away!"], ["¡Y pensar que esa partida la perdieron!", "¡Todo eso, y la partida se les fue igual!"])
    elif c == "su":
        if z > 1: dato("salvo", [f"He saved {z} lives in that fight, that's how supports win games!", f"{z} teammates are alive because of him!"], [f"¡Salvó {z} vidas, así es como un support gana partidas!", f"¡{z} compañeros siguen vivos gracias a él!"])
        if not suyos: dato("cero", ["Not a single death on his side, beautiful!", "They lost nobody, a perfect fight!"], ["¡Ni una sola baja de su lado, qué belleza!", "¡No perdieron a nadie, pelea perfecta!"])
        elif otros > suyos: dato("cambio", [f"{otros} for {suyos}, you take that trade every time!", f"They lose {suyos} and they kill {otros}!"], [f"¡{otros} por {suyos}, ese cambio se acepta siempre!", f"¡Pierden {suyos} y matan a {otros}!"])
        if hz > 5: dato("hechizos", [f"{hz} spells from {N} in that fight, he never stopped!", f"I counted {hz} spells from {N}!"], [f"¡{N} tiró {hz} hechizos en esa pelea, no paró!", f"¡Le conté {hz} hechizos a {N}!"])
        am = {i: v for i, v in hizo.items() if e["h"][i][2] == mio and i != yo}
        if am: k_ = max(am, key=am.get); dato("carga", [f"{hn(k_)} did the damage, and {N} kept it going!", f"{hn(k_)} dealt {red(am[k_])} damage with {N} behind!"], [f"¡{hn(k_)} puso el daño y {N} puso el resto!", f"¡{hn(k_)} metió {red(am[k_])} de daño con {N} detrás!"])
        if f < .3 and not cayo: dato("vida", [f"And {N} himself was down to {h} health!"], [f"¡Y el mismo {N} llegó a tener {h} de vida!"])
    else:
        tm = A[-1][0]; ult5 = [q for q in D if q[3] == yo and tm - 6 < q[0] <= tm + .1]; cu = len({q[2] for q in ult5}); g5 = red(sum(q[4] for q in ult5)); tb_ = x["t"] - va; tras = red(sum(q[4] for q in D if q[2] == yo and q[0] > (tb_ if c == "mb" else 0)))
        if c == "mb" and 1 < z < 40: dato("segundos", [f"{z} seconds! He bought back for {z} seconds!", f"All that gold, for {z} seconds of life!"], [f"¡{z} segundos! ¡Compró la vida para durar {z} segundos!", f"¡Todo ese oro por {z} segundos de vida!"])
        if c == "mf" and len(x["k"]) > 1: n_ = len(x["k"]); dato("seguidas", [f"That's {n_} deaths in a row, somebody help this man!", f"{n_} deaths, one after the other!"], [f"¡Van {n_} muertes seguidas, que alguien ayude a este hombre!", f"¡{n_} muertes, una detrás de la otra!"])
        if cu > 1: dato("cuantos", [f"{cu} of them were on him, there was no way out!", f"It took {cu} of them to bring him down!"], [f"¡Tenía a {cu} encima, no había salida!", f"¡Hicieron falta {cu} para tumbarlo!"])
        elif cu == 1 and ult5: dato("uno", [f"{hn(ult5[-1][2])} did it all alone!", f"He lost that one on one against {hn(ult5[-1][2])}!"], [f"¡{hn(ult5[-1][2])} lo hizo solito!", f"¡Perdió mano a mano contra {hn(ult5[-1][2])}!"])
        if g5 > 800: dato("golpe", [f"{g5} damage in a few seconds, he melted!", f"They hit him for {g5}, nobody survives that!"], [f"¡{g5} de daño en unos segundos, se derritió!", f"¡Le metieron {g5} de daño, eso no lo aguanta nadie!"])
        if tras > 600: dato("algo", [f"At least he dealt {tras} damage before he went!", f"He leaves {tras} damage behind, it's something!"], [f"¡Por lo menos metió {tras} de daño antes de caer!", f"¡Dejó {tras} de daño, algo es algo!"])
        elif not tras: dato("nada", ["He didn't land a single hit!", "Not one hit back, nothing!"], ["¡No alcanzó a dar ni un golpe!", "¡Ni un golpe devolvió, nada!"])
        if solo(tm, 3000): dato("lejos", ["His team was nowhere near him!", "What was he doing there all alone?"], ["¡Su equipo estaba lejísimos!", "¿Qué hacía ahí tan solo?"])
    L[-1]["end"] = round(dura - .15, 2)
    L = [y for y in L if y["txt"] and y["end"] - y["t"] > .6]
    for y, w in zip(L, L[1:]): y["end"] = round(min(max(y["end"], y["t"] + words(y["txt"]) / 2.3), w["t"] - .04), 2) if y["mood"] != "top" else y["end"]
    # ---- la repetición: al terminar, el momento clave en cámara lenta y el analista explica por qué salió así ----
    di_ = lambda en, es: R.choice(T_(en, es)); P1 = []; P2 = []; P3 = []; V0 = hn(G[0][0][2]); ESP = lambda q: (lambda f: f and f[2] != "Passive" and not CALLA.search(q[4]) and f[0])(NOM["a"].get(q[4]))
    def pega(en, es, P, k): P.append((k, T_(en, es)))
    if c in "345" or c == "su":
        ab = [q for q in ev if ini - 4.5 < q[0] < ini + .1 and e["h"][q[2]][2] == mio and cerca(q)] if ini > 0 else []; ent = next((q for q in ab if q[1] == "o" and "blink" in q[4]), None); ag = next((q for q in reversed(ab) if q[1] == "h" and q[3] == G[0][0][2] and ESP(q)), None) or next((q for q in reversed(ab) if q[1] == "h" and ESP(q) and NOM["a"][q[4]][1]), None)
        if ent: A_ = quien(ent[2]); P1.append(di_([f"Look how it starts. {A_} blinks in, and {V0} is the first one to fall.", f"It all begins with {A_}'s blink, and {V0} pays for it."], [f"Miren cómo empieza. {A_} entra con la blink, y {V0} es el primero en caer.", f"Todo arranca con la blink de {A_}, y el que lo paga es {V0}."]))
        elif ag: A_, S_ = quien(ag[2]), ESP(ag); P1.append(di_([f"Look at the start. {A_} lands {S_}, and {V0} goes down first.", f"This is where it opens up. {S_} from {A_}, and they lose {V0}.", f"The key is right here, {S_} from {A_}, and then {V0} falls."], [f"Fíjense en el principio. {A_} mete {S_}, y {V0} cae primero.", f"Aquí se abre la pelea. {S_} de {A_}, y pierden a {V0}.", f"La clave está aquí, {S_} de {A_}, y después cae {V0}."]))
        else: P1.append(di_([f"Let's see it again. {V0} is the first one they lose.", f"Watch the order here. First {V0}, and then it falls apart."], [f"Vamos a verla otra vez. El primero que pierden es {V0}.", f"Fíjense en el orden. Primero {V0}, y ahí se les cae todo."]))
        bk = next((q for q in ev if q[1] == "o" and q[2] == yo and q[4] == "black_king_bar"), None); kb = sum(bk[0] <= q[0] < bk[0] + 7 for q in A) if bk else 0; gr = (0, "")
        for q in ev:
            if q[1] == "h" and q[2] == yo and ESP(q): da = {z_[3] for z_ in D if z_[2] == yo and q[0] <= z_[0] < q[0] + 1.3}; gr = max(gr, (len(da), ESP(q)))
        num = lambda n: T_(["", "one", "two", "three", "four", "five"], ["", "uno", "dos", "tres", "cuatro", "cinco"])[min(5, n)]
        if kb and c in "345": pega([f"He turns on BKB at the right time, and {num(kb)} of them fall while it's up.", f"That BKB is the difference. With it on, he takes {num(kb)}."], [f"Prende la BKB en el momento justo, y con ella puesta {'cae uno' if kb == 1 else 'caen ' + num(kb)}.", f"Esa BKB es la diferencia. Con ella puesta se lleva a {num(kb)}."], P2, "bkb")
        if gr[0] > 1: pega([f"{gr[1]} hits {num(gr[0])} of them at once, and that changes the fight.", f"See how {gr[1]} catches {num(gr[0])}? They were standing too close together."], [f"{gr[1]} les pega a {num(gr[0])} a la vez, y eso cambia la pelea.", f"¿Vieron cómo {gr[1]} agarra a {num(gr[0])}? Estaban demasiado juntos."], P2, "grupo")
        if f < .4 and not cayo and minimo[2] < fin_: pega([f"Here he drops to {h} health, and instead of running, he stays in the fight.", f"With {h} health most players leave. He doesn't."], [f"Aquí baja a {h} de vida, y en vez de irse, se queda en la pelea.", f"Con {h} de vida casi todos se van. Él no."], P2, "vida")
        if aqui and c in "345": k_ = max(aqui, key=aqui.get); pega([f"He knows who to hit, too. {hn(k_)} takes {red(aqui[k_])} damage from him.", f"Most of his damage goes into {hn(k_)}, {red(aqui[k_])} in total."], [f"Y sabe a quién pegarle. {hn(k_)} se lleva {red(aqui[k_])} de daño suyo.", f"Casi todo su daño va para {hn(k_)}, {red(aqui[k_])} en total."], P2, "foco") if aqui[k_] > 700 else 0
        if c == "su" and z: pega([f"{N} is not there to kill, he is there to save, and he keeps {num(min(z, 5))} alive." if z < 6 else f"{N} keeps saving people, {z} times in this fight.", f"The kills go to others, but {N} makes {z} saves here." if z > 1 else f"The kills go to others, but {N} makes the save they needed."], [f"{N} no está ahí para matar, está para salvar, y mantiene vivos a {z}." if z > 1 else f"{N} no está ahí para matar, está para salvar, y mantiene vivo a uno.", f"Las bajas son de otros, pero {N} hace {z} salvadas aquí." if z > 1 else f"Las bajas son de otros, pero {N} hace la salvada que hacía falta."], P2, "salva")
        if c == "su" and hz > 3: pega([f"{N} casts {hz} spells, and he never stops helping from the back.", f"Count the spells from {N}, {hz} in one fight."], [f"{N} tira {hz} hechizos, y nunca deja de ayudar desde atrás.", f"Cuenten los hechizos de {N}, {hz} en una sola pelea."], P2, "hechizos")
        if c == "su" and hizo: am = {i: v for i, v in hizo.items() if e["h"][i][2] == mio and i != yo}; k_ = max(am, key=am.get) if am else -1; pega([f"That lets {hn(k_)} hit freely, {red(am[k_])} damage.", f"With that cover, {hn(k_)} deals {red(am[k_])} damage."], [f"Eso deja a {hn(k_)} pegar tranquilo, {red(am[k_])} de daño.", f"Con esa ayuda, {hn(k_)} mete {red(am[k_])} de daño."], P2, "carga") if k_ >= 0 and am[k_] > 1500 else 0
        if len(G) > 2 and fin_ - ini > 7: pega(["They fall one by one. They never fought him together.", "Notice they come in one at a time, and that is how you lose a fight."], ["Van cayendo uno por uno. Nunca pelearon juntos.", "Entran de a uno, y así se pierde una pelea."], P3, "uno")
        elif 1 < fin_ - ini < 7 and len(A) > 1: s_ = int(round(fin_ - ini)); pega([f"From the first kill to the last, only {s_} seconds. There was no time to answer.", f"All of it in {s_} seconds, and nobody could react."], [f"De la primera muerte a la última, solo {s_} segundos. No hubo tiempo de responder.", f"Todo eso en {s_} segundos, y nadie pudo reaccionar."], P3, "rapido")
        if eqd and dan / eqd > .5 and c in "345": p = int(round(100 * dan / eqd)); pega([f"In the end, {p} percent of his team's damage is his.", f"And {p} percent of the damage on his side is {N}."], [f"Al final, el {p} por ciento del daño de su equipo es suyo.", f"Y el {p} por ciento del daño de su lado lo puso {N}."], P3, "parte")
        if not suyos: pega(["And they lose nobody. That is a perfect fight.", "Zero deaths on his side. That is as clean as it gets."], ["Y no pierden a nadie. Eso es una pelea perfecta.", "Cero muertos de su lado, no se puede pedir más."], P3, "cero")
        elif otros > suyos: pega([f"They lose {num(suyos)} and take {num(otros)}. That is how you win a game.", f"{num(otros).capitalize()} for {num(suyos)}, a great trade."], [f"Pierden {num(suyos)} y se llevan {num(otros)}. Así se ganan las partidas.", f"{num(otros).capitalize()} por {num(suyos)}, un cambio buenísimo."], P3, "cambio")
        if c in "345" and not x["g"]: pega(["A great fight, and even so they lost the game.", "It's a shame, because this game ended in a loss."], ["Una gran pelea, y aun así perdieron la partida.", "Da lástima, porque esta partida la terminaron perdiendo."], P3, "perdio")
    else:
        K_ = hn(A[-1][1]) if A[-1][1] >= 0 else T_("the enemy", "el enemigo"); pri = next((q for q in ev if q[1] == "h" and q[3] == yo and e["h"][q[2]][2] != mio and ESP(q) and tm - 7 < q[0] <= tm), None)
        if c == "mb":
            a, b = vivos(max(0, tb_ - .2)); P1.append(di_([f"Look at the moment he buys back. It's {a} against {b}.", f"When he spends that gold, his team has {a} alive and the enemy has {b}."], [f"Miren el momento en que compra la vida. Son {a} contra {b}.", f"Cuando gasta ese oro, su equipo tiene {a} vivos y el rival tiene {b}."]))
            pega(["With fewer people alive, that gold almost never pays off.", "Outnumbered like that, it's better to wait and defend."], ["Con menos gente viva, ese oro casi nunca rinde.", "En desventaja, es mejor esperar y defender."], P3, "menos") if a < b else pega(["The buyback was not the problem. The way he came back in was.", "The idea was fine, but he had to wait for his team."], ["El problema no fue comprar, fue cómo volvió a entrar.", "La idea era buena, pero tenía que esperar a su equipo."], P3, "modo")
            if 1 < z < 40: pega([f"He lasts {z} seconds, and he can't buy back a second time.", f"{z} seconds later he is dead again, and with no buyback."], [f"Dura {z} segundos, y ya no puede volver a comprar.", f"{z} segundos después está muerto otra vez, y sin buyback."], P3, "dura")
        else:
            P1.append(di_([f"See where he is. He has just come back, and {K_} is already on him.", f"Let's look at it again. He walks right into {K_}."], [f"Miren dónde está. Acaba de volver, y ya tiene a {K_} encima.", f"Vamos a verla otra vez. Se mete directo donde está {K_}."]))
            pega(["After a death like that, you wait for your team before going out.", "When you're dying a lot, play behind somebody for a few minutes."], ["Después de morir así, se espera al equipo antes de salir.", "Cuando te están matando mucho, juega detrás de alguien unos minutos."], P3, "espera")
            pega(["This is when you look at the map first. If you don't see them, they're coming for you.", "A ward there, or a teammate, and he probably lives."], ["Aquí es cuando se mira el mapa primero. Si no los ves, vienen por ti.", "Con una ward ahí, o un compañero, seguramente se salva."], P3, "mapa")
        if pri: A_, S_ = hn(pri[2]), ESP(pri); pega([f"{A_} catches him with {S_}, and from there he can't get out.", f"The one who starts it is {A_}, with {S_}."], [f"{A_} lo agarra con {S_}, y de ahí ya no sale.", f"El que la empieza es {A_}, con {S_}."], P2, "agarra")
        if cu > 1: pega([f"In a moment he has {cu} of them on top, and takes {g5} damage.", f"{cu} enemies hit him at the same time, {g5} damage in seconds."], [f"En un momento tiene a {cu} encima, y recibe {g5} de daño.", f"Le pegan {cu} al mismo tiempo, {g5} de daño en segundos."], P2, "cuantos")
        elif g5 > 500: pega([f"{K_} alone deals {g5} damage to him in a few seconds."], [f"{K_} solo le mete {g5} de daño en unos segundos."], P2, "golpe")
        if solo(tm, 3000): pega(["And look around, there is no teammate near him.", "His team is too far away to help."], ["Y miren alrededor, no tiene ni un compañero cerca.", "Su equipo está demasiado lejos para ayudarlo."], P2, "lejos")
    def saca(P, n):
        o = []
        while P and len(o) < n: k = R.choice(["=" + c + k for k, _ in P])[1 + len(c):]; q = next(q for q in P if q[0] == k); P.remove(q); o.append(R.choice(q[1]))
        return o
    t = dura + .45; mu_ = T_(["Okay, look,", "See,", "And watch this,", "Here's the thing,", "Now,", "And you know what?"], ["Mira,", "A ver,", "Y ojo con esto,", "Fíjate,", "Bueno,", "¿Y sabes qué?"]); PA = [(P1[0], "cs")] + [(w, "cs" if k == 0 else "cg") for k, w in enumerate(saca(P2, 2))] + [(w, "cg") for w in saca(P3, 1)]; X_ = []
    for k, (tx, m) in enumerate(PA):
        if k in (1, 3): p_ = R.choice(mu_); tx = re.sub(r"^(Y|And) (\w)", lambda q_: q_[2].upper(), tx) if not p_.startswith(("And", "Y ", "¿")) else re.sub(r"^(Y|And) ", "", tx); tx = p_ + " " + (tx if p_[-1] == "?" else baja(tx))
        n_ = words(tx) / 2.4; L.append({**({"es": tr(tx)} if EN else {}), "t": round(t, 2), "end": round(t + n_, 2), "txt": re.sub(r"\s+", " ", tx), "who": "C", "mood": m, "rep": round(A[-1][0], 2)}); t += n_ + .4
    if len(PA) > 2: X_.append({"who": "A", "mood": "r", "tipo": "si", "tras": len(L) - len(PA) + R.randrange(1, len(PA) - 1)})
    # detrás, el otro reacciona a lo que ve
    for q in sorted(muertes, key=lambda q: (q[0] != A[-1][0], q[0])):
        su_ = e["h"][q[2]][2] == mio; t = round(q[0] + R.uniform(.75, 1.15), 2)
        if len([z_ for z_ in X_ if "t" in z_]) >= 3 or not cerca((q[0], "", q[1], q[2])) or any(abs(z_["t"] - t) < 4.5 for z_ in X_ if "t" in z_) or t > dura - .8 or any(y["who"] == "C" and y["t"] - 1.3 < t < y["end"] for y in L): continue
        X_.append({"t": t, "who": "C", "mood": "r", "tipo": "mal" if su_ else "bien"})
    if EN:
        num_ = {3: ("three", "tres"), 4: ("four", "cuatro"), 5: ("all five", "los cinco")}.get(min(5, len(x["k"]) if c in "345" else 0), ("", "")); z = x.get("z") or 0; sg = int(round(fin_ - ini)) if c in "345" and not prev else 0; h = int(round(minimo[1], -1))
        if c in "345": tit = (f"{h} HP left... and he kills {num_[0]}", f"Con {h} de vida mató a {num_[1]}") if minimo[0] < .3 and not cayo else (f"{tot} kills in {sg} seconds", f"{tot} muertes en {sg} segundos") if 1 < sg < 10 else (f"They lost the game, but look at this", "Perdieron la partida, pero miren esto") if not x["g"] else R.choice([Par(*p) for p in [("Nobody could stop him", "Nadie lo pudo parar"), (f"This is how you play {H}", f"Así se juega {H}"), (f"Never let {H} get this close", f"Nunca dejes que {H} se te acerque así"), (f"Watch what {N} does here", f"Miren lo que hace {N} aquí")] + ([(f"{red(dan)} damage in one fight", f"{red(dan)} de daño en una sola pelea")] if dan > 3000 else []) + ([(f"Alone against {tot} of them", f"Solo contra {tot}")] if all(solo(q[0], 2600) for q in A) else []) + ([("He went in... and nobody came out", "Entró... y no salió nadie")] if vivos(min(dura, off + e["dura"]))[1] == 0 else [])])
        elif c == "su": tit = (f"The support who saved {z} lives", f"El support que salvó {z} vidas") if z > 1 else ("Not one death on his team", "Ni una sola baja en su equipo") if not suyos else R.choice([Par(*p) for p in [("This is why you need a support", "Por esto necesitas un support"), ("The hero nobody talks about", "El héroe del que nadie habla"), (f"{hz} spells in one fight", f"{hz} hechizos en una sola pelea"), (f"His team wins because of {H}", f"Su equipo gana gracias a {H}")]])
        elif c == "mb": tit = (f"He paid to come back... for {z} seconds", f"Pagó por volver... para durar {z} segundos") if 1 < z < 60 else ("The worst buyback of the week", "La peor compra de vida de la semana")
        else: tit = (f"{len(x['k'])} deaths in a row, someone help him", f"{len(x['k'])} muertes seguidas, que alguien lo ayude") if len(x["k"]) > 1 else ("He had just come back...", "Acababa de volver...")
        L[0]["tit"] = [str(tit), tit.es] if isinstance(tit, Par) else list(tit)
    return L + X_

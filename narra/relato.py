# -*- coding: utf-8 -*-
"""Lo que dicen los narradores, sacado de la repetición: cada hechizo, a quién, con cuánta vida queda y quién cae. Nada se inventa.
Entra la jugada (x) y su pelea (e, la de /api/escena); sale la lista de frases con su segundo, para «en» y «es»."""
import json, os, random, re
AQUI = os.path.dirname(os.path.abspath(__file__)); NOM = json.load(open(os.path.join(AQUI, "nombres.json"), encoding="utf-8")); WPS = 2.75
words = lambda t: len(t.split())
def name(n): return re.sub(r"\s+", " ", re.sub(r"[^\w .'-]", " ", n)).strip()[:22] or "our player"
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
SPA = str.maketrans({"’": "'"})
def lines(l, x, e, he):
    EN = l == "en"; R = random.Random(f"{l}{x['m']}.{x['id']}.{x['t']}"); N = name(x["n"]); va, dura = x["va"], x["dura"]; yo = e["yo"]; mio = e["h"][yo][2]; T_ = lambda a, b: a if EN else b
    hn = lambda i: (he.get(e["h"][i][1], e["h"][i][0].replace("_", " ").title())).replace(" and ", " and " if EN else " y "); quien = lambda i: N if i == yo else hn(i); H = hn(yo); off = e["de"] - va; ev = sorted([[q[0] + off, *q[1:]] for q in e["e"]], key=lambda q: q[0]); ev = [q for q in ev if -.5 <= q[0] < dura]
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
            if a in HEC and ("{T}" not in HEC[a][0] or obj): tx = HEC[a][0 if EN else 1]; p += 2
            elif obj: tx = R.choice(T_(["{S} onto {T}!", "{A} with {S} on {T}!", "{S}, straight onto {T}!"], ["¡{S} a {T}!", "¡{A} le mete {S} a {T}!", "¡{S} directo a {T}!"]))
            else: tx = R.choice(T_(["{S} from {A}!", "There's {S} from {A}!", "{A} with {S}!"], ["¡{S} de {A}!", "¡Ahí está {S} de {A}!", "¡{A} con {S}!"]))
            S = f[0].upper() if f[1] else f[0]; tx = tx.format(S=S, A=quien(s), T=quien(d) if obj else "")
            if f[1]:   # a cuántos agarró: los que reciben daño suyo justo después y no antes
                antes = {z[3] for z in ev if z[1] == "d" and z[2] == s and t - 1.2 < z[0] < t}; da = {z[3] for z in ev if z[1] == "d" and z[2] == s and t <= z[0] < t + 1.3 and z[3] >= 0 and e["h"][z[3]][2] != e["h"][s][2]} - antes
                if len(da) >= 2: n = len(da); tx += T_(f" It hits {['', '', 'two', 'three', 'four', 'all five'][n]} of them!", f" ¡Agarra a {['', '', 'dos', 'tres', 'cuatro', 'los cinco'][n]}!")
            beat(t, p, tx, vale=lambda c, s=s: not hp(s, c)[2])
        elif k == "o":
            o = OBJ.get(q[4]); s, d = q[2], q[3]
            if not o or (q[4], s) in visto and t - visto[q[4], s] < 6: continue
            visto[q[4], s] = t; op = [w for w in o[1 if EN else 2] if "{T}" not in w or d >= 0 and d != s]
            if op: beat(t, o[0] + (2 if s == yo else 0) + (1 if d == yo else 0), R.choice(op).format(A=quien(s), T=quien(d) if d >= 0 else ""), vale=lambda c, s=s: not hp(s, c)[2])
        elif k == "m" and not any(q[0] == z[0] and q[3] == z[2] for z in A) and q[3] >= 0:
            v = q[3]
            if v == yo: beat(t, 9, T_(f"{N} is down!", f"¡Cae {N}!"))
            elif e["h"][v][2] == mio: beat(t, 7, R.choice(T_([f"They lose {hn(v)}!", f"{hn(v)} is dead on his side!"], [f"¡Pierden a {hn(v)}!", f"¡Cae {hn(v)}, de los suyos!"])))
            else: beat(t, 7, R.choice(T_([f"{hn(v)} goes down too!", f"His team picks up {hn(v)}!"], [f"¡Cae también {hn(v)}!", f"¡Su equipo se lleva a {hn(v)}!"])))
    # la vida: la suya cuando peligra y la de quien está a punto de caer
    bajo = 0; minimo = (1, 0, 0); ult = -9
    for d10 in range(0, int(dura * 10), 2):
        t = d10 / 10; h, m, muerto = hp(yo, t)
        if t < off or t > off + e["dura"]: continue
        if not muerto and m and h / m < minimo[0]: minimo = (h / m, h, t)
        f = h / m if m else 1; bajo = bajo and not muerto; r = int(round(h, -1)) or h
        if not muerto and f < .33 and t - ult > 5: ult = t; bajo = 1; beat(t, 8.5 if f < .2 else 7, R.choice(T_([f"{N} is down to {r} health!", f"He's got {r} HP left, he's in trouble!", f"{r} HP! He is hanging by a thread!"], [f"¡A {N} le quedan {r} de vida!", f"¡Tiene {r} de vida, está en problemas!", f"¡{r} de vida! ¡Está pendiendo de un hilo!"])), 3.2, lambda c, r=r: (lambda q: not q[2] and q[1] and q[0] / q[1] < .36)(hp(yo, c)))
        elif bajo and f > .62 and not muerto: bajo = 0; beat(t, 6.5, R.choice(T_([f"And he's healed back up, he is still in this!", f"{N} is back up to {r}!"], ["¡Y se recuperó, sigue vivo!", f"¡{N} vuelve a tener {r} de vida!"])), 2, lambda c: not hp(yo, c)[2])
    for i in range(10):
        if i == yo: continue
        u = -9
        for d10 in range(0, int(dura * 10), 3):
            t = d10 / 10; h, m, mu = hp(i, t)
            if t < off or t > off + e["dura"] or mu or not m or h / m > .16 or t - u < 6 or t - ult < 0: continue
            if any(z[2] == i and 0 < z[0] - t < 1.6 for z in muertes): u = t; continue
            u = t; ene = e["h"][i][2] != mio; beat(t, 5 if ene else 5.5, R.choice(T_([f"{hn(i)} is almost dead!", f"{hn(i)} is one hit away!"], [f"¡A {hn(i)} no le queda nada!", f"¡{hn(i)} está a un golpe!"])) if ene else T_(f"{hn(i)} is about to die, he needs help!", f"¡{hn(i)} se muere, necesita ayuda!"), 1.4, lambda c, i=i: not hp(i, c)[2])
    # ---- se arma: un tramo corrido entre muerte y muerte ----
    L = []; usado = set(); dicho = set()
    def tramo(t0, t1, ini, color):
        """Texto seguido desde t0 hasta t1: en cada instante, lo más importante que esté pasando."""
        tx = ini; cur = t0 + words(ini) / WPS + (.15 if ini else 0)
        while t1 - cur > .95:
            op = [b for b in B if id(b) not in usado and b[2] not in dicho and cur - b[3] <= b[0] <= cur + .35 and (not b[4] or b[4](cur)) and words(b[2]) / WPS <= t1 - cur + .25]
            if op: b = max(op, key=lambda b: b[1] - .5 * abs(b[0] - cur)); usado.add(id(b)); dicho.add(b[2]); tx += " " + b[2]; cur += words(b[2]) / WPS + .12; continue
            sig = min((b[0] for b in B if id(b) not in usado and b[0] > cur), default=99); hueco = min(sig, t1) - cur
            if hp(yo, cur)[2] and c != "mb": color = T_(["The fight goes on without him!", "His team has to finish this!", "Look at this fight!", "It is chaos out there!"], ["¡La pelea sigue sin él!", "¡Su equipo tiene que terminarla!", "¡Miren esta pelea!", "¡Es un caos ahí adentro!"])
            co = [w for w in color if w not in dicho and words(w) / WPS <= max(hueco, 0) + .5]
            if co and hueco > .8: w = R.choice(sorted(co, key=words, reverse=True)[:4]); dicho.add(w); tx += " " + w; cur += words(w) / WPS + .12
            else: cur += .3
        return tx.strip()
    vivos = lambda t: [sum(1 for i in range(10) if e["h"][i][2] == eq and not hp(i, t)[2]) for eq in (mio, 1 - mio)]
    def cuenta(t):
        a, b = vivos(t); return T_(f"It is {a} against {b} now!", f"¡Son {a} contra {b}!") if a != b and a and b else None
    GEN = T_(["He keeps hitting!", "They're all on top of each other!", "Look at this fight!", "He is not backing down!", "Where does he go from here?", "What is he going to do?"], ["¡No deja de pegar!", "¡Están todos encima!", "¡Miren esta pelea!", "¡No se echa para atrás!", "¿Y ahora qué hace?", "¡Nadie retrocede!"])
    INI = {"345": T_([f"Here we go! {N} on {H}!", f"Watch {N} here on {H}!", f"{N} is in on {H}!", f"Eyes on {N}, he's got {H}!"], [f"¡Aquí vamos! ¡{N} con {H}!", f"¡Ojo con {N}, que trae a {H}!", f"¡Entra {N} con {H}!", f"¡Miren a {N} con {H}!"]),
        "su": T_([f"Here comes the fight, {N} on {H}!", f"Big fight! {N} is there with {H}!", f"They're going in, {N} right behind on {H}!"], [f"¡Se viene la pelea, {N} con {H}!", f"¡Pelea grande! ¡Ahí está {N} con {H}!", f"¡Entran, y {N} va detrás con {H}!"]),
        "mb": T_([f"{N} is dead, but he has buyback!", f"{N} is watching this from the grave!"], [f"¡{N} está muerto, pero tiene para volver!", f"¡{N} mira la pelea desde la tumba!"]), "mf": T_([f"{N} is back out on the map with {H}.", f"Here's {N} on {H}, and he needs a quiet moment."], [f"Ahí va {N} otra vez con {H}.", f"Aquí está {N} con {H}, necesita un respiro."])}["345" if c in "345" else c]
    if c == "mf": GEN = T_(["Careful, careful!", "I don't like where this is going!", "Where is he going?", "Somebody tell him to turn around!"], ["¡Cuidado, cuidado!", "¡No me gusta nada esto!", "¿Pero a dónde va?", "¡Que alguien le diga que se devuelva!"])
    put = lambda t, end, txt, who="A", mood="hi": L.append({"t": round(max(.15, t), 2), "end": round(min(end, dura - .2), 2), "txt": re.sub(r"\s+", " ", txt), "who": who, "mood": mood})
    t1 = G[0][0][0]
    if c == "mb":
        tb = x["t"] - va; put(.2, tb, tramo(.2, tb, R.choice(INI if hp(yo, .3)[2] else T_([f"{N} is in trouble here on {H}!", f"Watch {N} here on {H}!"], [f"¡{N} está en problemas con {H}!", f"¡Ojo con {N}, que trae a {H}!"])), GEN[1:3]), mood="lo"); put(tb + .2, t1 - .1, tramo(tb + .2, t1 - .1, R.choice(T_([f"BUYBACK! {N} buys back in!", f"HE BUYS BACK! {N} is in again!"], [f"¡BUYBACK! ¡{N} compra la vida!", f"¡COMPRA LA VIDA! ¡{N} vuelve!"])), T_(["It's all or nothing!", "Can he turn this around?"], ["¡Es todo o nada!", "¿Podrá darle la vuelta?"])))
    else: put(.2, t1 - .05, tramo(.2, t1 - .05, R.choice(INI), GEN), mood="lo")
    n = prev; tot = len(A) + prev; vida = 0
    for g, q in enumerate(G):
        t = q[0][0]; ult_ = g == len(G) - 1; nx = dura if ult_ else G[g + 1][0][0]; V = [hn(z[2]) for z in q]; n += len(q); k0 = q[-1][1]
        if c in ("mb", "mf"):
            K = hn(k0) if k0 >= 0 else T_("the enemy", "el enemigo"); put(t, dura - 3, R.choice(T_([f"OH NO! {K} KILLS HIM! {N} IS DEAD AGAIN!", f"{K} GETS HIM! {N} GOES DOWN AGAIN!", f"AND HE'S GONE! {K} TAKES HIM DOWN AGAIN!"], [f"¡AY, NO! ¡{K} LO MATA! ¡{N} MUERE OTRA VEZ!", f"¡LO AGARRA {K}! ¡CAE {N} DE NUEVO!", f"¡SE ACABÓ! ¡{K} LO TUMBA OTRA VEZ!"])), mood="top"); break
        if len(V) == 1:
            if c == "su" and k0 >= 0 and k0 != yo: s = R.choice(T_([f"{hn(k0)} kills {V[0]}!", f"{V[0]} falls to {hn(k0)}!"], [f"¡{hn(k0)} mata a {V[0]}!", f"¡Cae {V[0]}, se lo lleva {hn(k0)}!"]))
            else: s = R.choice(T_([f"{V[0]} goes down!", f"He KILLS {V[0]}!", f"Down goes {V[0]}!", f"{V[0]} is dead!"], [f"¡Cae {V[0]}!", f"¡MATA a {V[0]}!", f"¡Se lleva a {V[0]}!", f"¡Fuera {V[0]}!"]))
        elif len(V) == 2: s = T_(f"{V[0]} goes down, {V[1]} goes down!", f"¡Cae {V[0]}, cae {V[1]}!")
        else: s = T_(", ".join(V[:-1]) + f" and {V[-1]}, all dead!", "¡" + ", ".join(V[:-1]) + f" y {V[-1]}, todos fuera!")
        if c in "345":
            s += " " + {1: "", 2: T_("That's two!", "¡Van dos!"), 3: T_("TRIPLE KILL!", "¡TRIPLE BAJA!"), 4: T_("ULTRA KILL!", "¡ULTRA KILL!")}.get(n, T_("RAMPAGE! IT'S A RAMPAGE!", "¡RAMPAGE! ¡ES UN RAMPAGE!")); h, m, mu = hp(yo, q[-1][0] + .1)
            if not mu and m and h / m < .3 and not ult_ and not vida and (words(s) + 5) / WPS < nx - t + .6: vida = 1; s += " " + T_(f"And he has {int(round(h, -1))} health!", f"¡Y le quedan {int(round(h, -1))} de vida!")
        elif not ult_ and len(G) > 2 and g % 2 and cuenta(t + .3): s += " " + cuenta(t + .3)
        if not ult_: put(t, nx - .05, tramo(t, nx - .05, s, T_(["He wants more!", "And he's not done!", "Who's next?!"], ["¡Quiere más!", "¡Y no ha terminado!", "¿Quién sigue?"]) + GEN if c in "345" else GEN)); continue
        if c in "345" and minimo[0] < .3 and tot >= 3 and minimo[2] < t: h = int(round(minimo[1], -1)); s += " " + {3: T_(f"HE HAD {h} HEALTH LEFT!", f"¡CON {h} DE VIDA!"), 4: T_(f"WITH {h} HEALTH! {N.upper()} IS UNBELIEVABLE!", f"¡CON {h} DE VIDA! ¡{N.upper()} ES INCREÍBLE!")}.get(min(5, tot), T_(f"DOWN TO {h} HEALTH, AND {N.upper()} KILLS THE ENTIRE TEAM!", f"¡LLEGÓ A TENER {h} DE VIDA Y {N.upper()} MATÓ AL EQUIPO ENTERO!"))
        elif c in "345": s += " " + R.choice({3: T_([f"What a play by {N}!", f"{N}, are you kidding me?!"], [f"¡Qué jugada de {N}!", f"¡{N}, por favor, qué es esto!"]), 4: T_([f"{N.upper()} IS UNBELIEVABLE!", f"OH MY GOODNESS, {N.upper()}!"], [f"¡{N.upper()} ES INCREÍBLE!", f"¡NO LO PUEDO CREER, {N.upper()}!"]), 5: T_([f"OH MY GOODNESS! {N.upper()} KILLS THE ENTIRE TEAM!"], [f"¡NO LO PUEDO CREER! ¡{N.upper()} MATÓ AL EQUIPO ENTERO!"])}[min(5, max(3, tot))])
        else: a, b = vivos(min(t + .4, off + e["dura"])); s += " " + (T_(f"THEY WIPE THEM OUT! THE WHOLE TEAM IS DEAD!", "¡BORRARON AL EQUIPO ENTERO!") if not b else T_("AND THE FIGHT IS WON!", "¡Y LA PELEA ES SUYA!") if hp(yo, t)[2] else R.choice(T_([f"THEY WIN THE FIGHT! {N.upper()} HOLDS IT TOGETHER!", "AND THE FIGHT IS WON!"], [f"¡GANAN LA PELEA! ¡{N.upper()} LO SOSTUVO TODO!", "¡Y LA PELEA ES SUYA!"])))
        put(t, dura - 2.8, s, mood="top")
    # ---- el analista: un dato de verdad de esa pelea ----
    f, h, _ = minimo; h = int(round(h, -1)); dan = sum(z[4] for z in ev if z[1] == "d" and z[2] == yo and z[3] >= 0 and e["h"][z[3]][2] != mio); z = x.get("z") or 0; O = []
    if c in "345":
        if f < .3: O.append(T_(f"He was down to {h} health, and he still killed {tot}!", f"¡Llegó a tener {h} de vida, y aun así mató a {tot}!"))
        if dan > 3000: O.append(T_(f"{round(dan / 1000, 1):g} thousand damage in one fight, that is ridiculous!", f"¡{int(round(dan, -2))} de daño en una sola pelea, qué barbaridad!"))
        if not x["g"]: O.append(T_("And they still lost this game, can you believe it?", "¡Y pensar que esa partida la perdieron!"))
        O.append(T_("You cannot give him that much space!", "¡No le puedes dar tanto espacio!"))
    elif c == "su":
        if z > 1: O.append(T_(f"He saved {z} lives in that fight, that's how supports win games!", f"¡Salvó {z} vidas, así es como un support gana partidas!"))
        a, b = vivos(dura - 2)
        if a == 5: O.append(T_("Not a single death on his side, beautiful!", "¡Ni una sola baja de su lado, qué belleza!"))
        O.append(T_(f"That does not happen without {N}!", f"¡Eso no pasa sin {N}!"))
    elif c == "mb": O = ([T_(f"{z} seconds! He bought back for {z} seconds!", f"¡{z} segundos! ¡Compró la vida para durar {z} segundos!")] if 1 < z < 40 else []) + [T_("That one is going to hurt!", "¡Esa le va a doler!")]
    else: O = ([T_(f"That's {len(x['k'])} deaths in a row, somebody help this man!", f"¡Van {len(x['k'])} muertes seguidas, que alguien ayude a este hombre!")] if len(x["k"]) > 1 else []) + [T_("Just stay in the fountain, my friend!", "¡Quédate en la fuente, amigo mío!")]
    top = L[-1]; fin = top["t"] + words(top["txt"]) / WPS + .15; O = [o for o in O if words(o) / WPS <= dura - .2 - fin + .5]
    if O: put(max(fin, dura - .2 - words(O[0]) / WPS - 1), dura - .2, O[0], "C", "c"); top["end"] = round(L[-1]["t"] - .04, 2)
    else: top["end"] = round(dura - .2, 2)
    return [y for y in L if y["end"] - y["t"] > .7 and y["txt"]]

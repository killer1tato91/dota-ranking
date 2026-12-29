# -*- coding: utf-8 -*-
"""Lo mismo que casters.py, en español neutro: qué se dice, en qué segundo, hasta cuándo y con qué ánimo. Solo se afirma lo que dicen los datos."""
import random
from casters import name, words
WPS = 2.75
def lines(x, he):
    R = random.Random(f"es{x['m']}.{x['id']}.{x['t']}"); hn = lambda i: he.get(i, "su héroe").replace(" and ", " y "); N, H = name(x["n"]), hn(x["h"]); va, dura = x["va"], x["dura"]
    K = sorted((k[1] - va, hn(k[0])) for k in x["k"] if len(k) > 1 and k[1] >= va and k[1] - va < dura); L = []; used = set()
    def pick(pool, room):
        P = [p for p in pool if p not in used]; fit = sorted([p for p in P if words(p) / WPS <= room], key=words, reverse=True) or sorted(P or pool, key=words)[:1]
        p = R.choice(fit[:6]); used.add(p); return p
    def put(t, end, txt, who="A", mood="hi"): L.append({"t": round(max(.15, t), 2), "end": round(min(end, dura - .25), 2), "txt": txt, "who": who, "mood": mood})
    def fill(txt, room, pool):
        while room - words(txt) / WPS >= 1.3:
            P = [p for p in pool if p not in used and words(p) / WPS <= room - words(txt) / WPS + .2]
            if not P: break
            p = R.choice(sorted(P, key=words, reverse=True)[:5]); used.add(p); txt += " " + p
        return txt
    BUILD = [f"¡{N} con {H} anda de cacería, señores, anda de cacería, y alguien está a punto de pasarla muy mal!", f"¡Aquí vamos, aquí vamos! ¡{N} con {H}, buscando el ángulo, buscando el momento!", f"¡No le quiten los ojos a {N}! ¡Está al acecho con {H}, y esto va a explotar!", f"¡Todas las miradas en {N}! ¡Tiene a {H}, tiene la posición y va con todo!",
        f"¡No saben lo que les viene! ¡{N} está ahí mismo con {H}, esperando el momento!", f"¡Se siente la tensión! {N} con {H}, midiendo la jugada... ¿se lanza?", f"¡Se acerca {N} con {H}! ¡Le gusta lo que ve!", f"¡Ojo con {N}, ojo con {H}!"]
    PRE = ["¡Ahí viene!", "¡Esperen, esperen!", "¡Vio algo, vio algo!", "¡Esto puede ser enorme!"]
    CALL = [lambda v: f"¡Cae {v}!", lambda v: f"¡Se lleva a {v}!", lambda v: f"¡{v} está muerto!" if False else f"¡Fuera {v}!", lambda v: f"¡Encuentra a {v}!", lambda v: f"¡Adiós, {v}!"]
    MORE = ["¡Y no ha terminado!", "¡Quiere más!", "¡No se detiene, no se detiene!", "¡No hay dónde esconderse!", "¡Están metidos en un problema enorme!", "¡Sigue, sigue, sigue!", "¿Quién es el próximo? ¿Quién sigue?", "¡Tienen que salir de ahí, tienen que correr!", "¡Los sigue persiguiendo, huele la sangre!", "¡Esto se está saliendo de control!", "¡Está encendido, está encendido!", "¡No lo pueden parar, sencillamente no lo pueden parar!", "¡Pero mírenlo, mírenlo!", "¡Los tiene a todos encima y no le importa!", "¡Y todavía falta, señores, todavía falta!"]
    WAR = ["¡Esto es una guerra!", "¡Vuelan los hechizos por todos lados!", "¡Están todos en la pelea!", "¡Pero qué pelea, señores!", "¡Se están tirando con todo lo que tienen!", "¡Es un caos total!", f"¡Y {N} en el medio de todo, manteniendo vivo a su equipo!", f"¡{N} está haciendo todo lo que puede!", "¡Nadie quiere soltar!", "¡Esta pelea no se acaba nunca!", "¡Qué lindo es ver esto!", f"¡Miren cómo se coloca {N}!"]
    c = x["c"]; first = K[0][0] if K else 7; ya = len(x["k"]) - len(K)
    def grupos():
        i = 0
        while i < len(K):
            j = i
            while j + 1 < len(K) and K[j + 1][0] - K[j][0] < 1.7: j += 1
            yield [v for _, v in K[i:j + 1]], K[i][0], j == len(K) - 1, dura if j == len(K) - 1 else K[j + 1][0], j + 1 + ya; i = j + 1
    if c in "345" and K:
        T = {3: ["¡TRIPLE BAJA!", "¡TRIPLE KILL!"], 4: ["¡ULTRA KILL!", "¡ES UN ULTRA KILL!"], 5: ["¡RAMPAGE! ¡ES UN RAMPAGE!", "¡RAMPAGE! ¡LO LOGRÓ, RAMPAGE!"]}; n = len(K) + ya
        put(.2, first, fill(pick(BUILD, first - .3), first - .3, PRE), mood="lo")
        for V, t, last, nx, tot in grupos():
            s = R.choice(CALL)(V[0]) if len(V) == 1 else R.choice([f"¡Cae {V[0]}, cae {V[1]}!", f"¡Se lleva a {V[0]}, y a {V[1]} también!"]) if len(V) == 2 else "¡" + ", ".join(V[:-1]) + f" y {V[-1]}, todos fuera!"
            if tot in T and (last or tot >= 3): s += " " + R.choice(T[tot])
            elif tot == 2 and not last: s += " " + R.choice(["¡Doble baja!", "¡Van dos!", "¡Y van dos!"])
            if last: s += " " + R.choice({3: [f"¡Pero qué jugada de {N}!", f"¡{N}, por favor, qué es esto!", f"¡{N} es un ejército de uno!"], 4: [f"¡{N.upper()} ES INCREÍBLE! ¡NO LO PUEDO CREER!", f"¡POR FAVOR, {N.upper()}! ¡QUÉ ACABAMOS DE VER!"], 5: [f"¡NO LO PUEDO CREER! ¡{N.upper()} MATÓ AL EQUIPO ENTERO! ¡QUÉ LOCURA!", f"¡{N.upper()} SE LOS LLEVÓ A TODOS! ¡EL ESTADIO SE VIENE ABAJO!"]}[min(5, max(3, n))]); put(t, dura - 2.4, s, mood="top")
            else: put(t, nx - .05, fill(s, nx - t - .15, MORE + (["¿Se lleva al último? ¿Se lo lleva?", "¡Los puede tener a todos!"] if tot >= 3 and n >= 5 else [])))
        put(dura - 2.6, dura - .2, pick(["¡Eso es una falta de respeto total!", "¡No le puedes dar tanto espacio!", "¡Una jugada perfecta!", "¡Así se adueña uno de la partida!", "¡No tengo palabras, qué belleza!", "¡Lo hizo ver tan fácil!"] + ([] if x["g"] else ["¡Y pensar que esa partida la perdieron!"]), 2.6), "C", "c")
    elif c == "su":
        put(.2, first, fill(pick([f"¡Se viene la pelea, y ahí está {N} con {H}! ¡Todo su equipo depende de él!", f"¡Entran, entran! ¡{N} con {H}, justo detrás de su equipo! ¡Aquí el support gana partidas!", f"¡Empezó! ¡Pelea grande, y {N} tiene que mantenerlos vivos con {H}!", f"¡Y aquí vamos! ¡{N} con {H}, junto a los suyos, y esto se prendió!"], first - .3), first - .3, WAR[:5]), mood="lo")
        CT = [lambda v: f"¡Cae {v}!", lambda v: f"¡Encuentran a {v}!", lambda v: f"¡Tumban a {v}!", lambda v: f"¡Fuera {v}!", lambda v: f"¡Se llevan a {v}!"]
        for V, t, last, nx, _ in grupos():
            s = R.choice(CT)(V[0]) if len(V) == 1 else f"¡Caen {', '.join(V[:-1])} y {V[-1]}!"
            if last: s += " " + R.choice([f"¡GANAN LA PELEA! ¡QUÉ ACTUACIÓN DE {N.upper()}!", f"¡BORRARON AL EQUIPO! ¡{N.upper()} ES EL HÉROE!" if len(K) >= 5 else f"¡SE LLEVAN LA PELEA! ¡{N.upper()} LO SOSTUVO TODO!", f"¡PELEA GANADA! ¡DE PIE POR {N.upper()}!"]); put(t, dura - 3.6, s, mood="top")
            else: put(t, nx - .05, fill(s, nx - t - .15, WAR))
        z = x.get("z") or 0; put(dura - 3.7, dura - .2, f"¡Salvó {z} vidas en esa pelea, y así es como un support gana partidas!" if z > 1 else "¡Salvó a su compañero, y eso lo cambia todo!" if z else "¡Así se juega de support, tomen nota!", "C", "c")
    elif c == "mb":
        t0 = x["t"] - va; d, kr = K[-1] if K else (t0 + 5, "el enemigo"); z = x.get("z") or 0
        put(.2, t0, fill(pick([f"¡{N} está muerto, pero tiene el oro! ¿Lo gasta? ¿Vuelve a la pelea?", f"¡La pelea está que arde y {N} la mira desde la tumba! ¡Tiene para volver!", f"¡Cayó {N}, y tiene el dedo en el botón de comprar la vida!"], t0 - .3), t0 - .3, WAR[:5]), mood="lo")
        put(t0 + .3, d - .05, fill(R.choice([f"¡BUYBACK! ¡{N} compra la vida! ¡Vuelve {H} a la pelea!", f"¡Lo hace! ¡{N} COMPRA LA VIDA! ¡Ahí viene!", f"¡BUYBACK de {N}! ¡Quiere volver!"]), d - t0 - .5, ["¿Podrá darle la vuelta?", "¡Va corriendo directo a la pelea!", "¡Es todo o nada!", "¡Es una apuesta enorme!", "¡Tiene que hacer que valga!", "¡Cuidado, cuidado!", "¡Todo depende de esto!"]))
        put(d, dura - 3.2, R.choice([f"¡AY, NO! ¡Ahí estaba {kr}! ¡{N} MUERE OTRA VEZ! ¡NO PUEDE SER!", f"¡NO, NO, NO! ¡{kr} LO MATA DE NUEVO! ¡QUÉ DESASTRE!", f"¡Y {kr} LO MANDA DE VUELTA! ¡AY, ESO DUELE!"]), mood="top")
        put(dura - 3.3, dura - .2, R.choice(([f"¡{z} segundos! ¡Compró la vida para durar {z} segundos! ¡Qué dolor!", f"¡Todo ese oro por {z} segundos de vida! ¡Ay, mi corazón!"] if 1 < z < 40 else []) + ["¡Esa puede ser la peor compra que he visto!", "¡A su equipo eso no le va a gustar nada!"]), "C", "c")
    else:
        d, kr = K[-1] if K else (dura - 8, "el enemigo"); n = len(x["k"])
        put(.2, d, fill(R.choice([f"Ahí vuelve {N} al mapa con {H}. De verdad, de verdad tiene que andar con cuidado.", f"Aquí está {N} con {H}, y no les voy a mentir, viene de unos minutos muy duros."]), d - .4, ["Ay, esto no me gusta.", "¿A dónde va? ¿Pero a dónde va?", "¡Que alguien le diga que se devuelva!", "¡Esto huele a peligro!", "¡No, no, por ahí no!", "¡Por favor, vuelve a la base!", "¡No puedo mirar!", "¡Hay enemigos por todas partes!"]), mood="lo")
        put(d, dura - 3.2, R.choice([f"¡AY, {kr.upper()} LO AGARRA! ¡{N} MUERE OTRA VEZ!", f"¡Y AHÍ ESTABA {kr.upper()}! ¡CAE {N.upper()} DE NUEVO! ¡INCREÍBLE!", f"¡SE ACABÓ! ¡{kr.upper()} ENCUENTRA A {N.upper()} UNA VEZ MÁS!"]), mood="top")
        put(dura - 3.3, dura - .2, R.choice(([f"¡Van {n} muertes seguidas, que alguien ayude a este hombre!", f"¡{n} muertes! ¡Ya tiene suscripción!"] if n > 1 else []) + ["¡Quédate en la fuente, amigo mío!", "¡Va a necesitar un abrazo después de esta!"]), "C", "c")
    L = [y for y in L if y["end"] - y["t"] > .8]; top = next((y for y in L if y["mood"] == "top"), None)
    if top and L[-1]["who"] == "C":
        need = top["t"] + words(top["txt"]) / WPS + .15
        if need > dura - words(L[-1]["txt"]) / WPS - .1: L.pop(); top["end"] = round(dura - .25, 2)
        else: L[-1]["t"] = round(max(need, min(L[-1]["t"], need + .5)), 2); top["end"] = round(L[-1]["t"] - .05, 2)
    return L

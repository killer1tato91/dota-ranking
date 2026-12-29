# -*- coding: utf-8 -*-
"""What the casters say. Every play becomes a list of lines with their second, their window and their mood.
who: A play-by-play, C analyst. mood: lo build-up, hi action, top climax. Only things the data proves are stated as facts."""
import random, re
THE = lambda h: h if h.startswith(("Io",)) else "the " + h
SAY = {"Io": "Io", "Nature's Prophet": "Nature's Prophet", "Bex & Bogg": "Bex and Bogg", "Outworld Destroyer": "Outworld Destroyer"}
words = lambda t: len(t.split())
WPS = 2.75   # words per second when they shout
def name(n): return re.sub(r"\s+", " ", re.sub(r"[^\w .'-]", " ", n)).strip()[:22] or "our player"
def lines(x, he):
    R = random.Random(f"en{x['m']}.{x['id']}.{x['t']}"); hn = lambda i: SAY.get(he.get(i, "his hero"), he.get(i, "his hero")); N, H = name(x["n"]), hn(x["h"]); TH = THE(H); va, dura = x["va"], x["dura"]
    K = sorted((k[1] - va, hn(k[0])) for k in x["k"] if len(k) > 1 and k[1] >= va and k[1] - va < dura); L = []; used = set()
    def pick(pool, room):
        """The longest line that fits, with some luck, never the same twice."""
        P = [p for p in pool if p not in used]; fit = [p for p in P if words(p) / WPS <= room]
        if not fit: fit = sorted(P or pool, key=words)[:1]
        fit.sort(key=words, reverse=True); p = R.choice(fit[:6]); used.add(p); return p
    def put(t, end, txt, who="A", mood="hi"): L.append({"t": round(max(.15, t), 2), "end": round(min(end, dura - .25), 2), "txt": txt, "who": who, "mood": mood})
    def fill(txt, room, pool):
        """Keeps talking until the next thing happens."""
        while True:
            left = room - words(txt) / WPS
            if left < 1.3: return txt
            P = [p for p in pool if p not in used and words(p) / WPS <= left + .2]
            if not P: return txt
            p = R.choice(sorted(P, key=words, reverse=True)[:5]); used.add(p); txt += " " + p
    BUILD = [f"{N} is on {TH}, and he is hunting, he is absolutely hunting right now, somebody is about to be in a lot of trouble!", f"Here we go, here we go! {N} on {TH}, looking for the angle, looking for that one opening...", f"Keep your eyes on {N} here! {TH[0].upper() + TH[1:]} is lurking, and I have a feeling this is about to explode!",
        f"All eyes on {N}! He's got {TH}, he's got the position, and he is going to go for it!", f"They don't know what's coming! {N} is right there on {TH}, just waiting for the moment!", f"Tension building here! {N} with {TH}, he's sizing this one up, will he pull the trigger?", f"{N} moves in on {TH}! He likes what he sees!", f"Watch {N} here, watch {TH}!"]
    CALL = [lambda v: f"{v} goes down!", lambda v: f"Down goes {v}!", lambda v: f"{v} is dead!", lambda v: f"He finds {v}!", lambda v: f"{v} falls!", lambda v: f"Gets {v}!", lambda v: f"{v} is gone!"]
    MORE = ["And he's not done!", "He wants more!", "He is NOT stopping there!", "There is nowhere to run!", "They're in so much trouble!", "He keeps going, he keeps going!", "Who's next? Who is next?!", "They have to get out of there, they have to run!", "He's still on the chase, he smells blood!", "This is getting out of hand!", "Oh, he is feeling it now!", "They can't stop him, they just cannot stop him!", "Look at him go!", "He's all over them!", "And there's still more to come here!"]
    WAR = ["It is an absolute brawl!", "Spells flying everywhere!", "Everybody is in this fight!", "What a fight this is!", "They're throwing everything at each other!", "This is total chaos!", f"And {N} is right in the middle of it, keeping everybody alive!", f"{N} doing everything he can here!", "They are not letting go!", "The fight just will not end!", "Oh, this is so good to watch!", f"Look at the positioning from {N}!"]
    c = x["c"]; first = K[0][0] if K else 7
    if c in "345" and K:
        T = {3: ["TRIPLE KILL!", "That's a TRIPLE KILL!"], 4: ["ULTRA KILL!", "It's an ULTRA KILL!"], 5: ["RAMPAGE! IT'S A RAMPAGE!", "RAMPAGE! HE GETS THE RAMPAGE!"]}
        put(.2, first, fill(pick(BUILD, first - .3), first - .3, MORE[:0] + ["Here it comes!", "Wait for it...", "Oh, he sees something!", "This could be huge!"]), mood="lo")
        n = len(K); i = 0; ya = len(x['k']) - n   # some fell before the clip starts
        while i < n:
            j = i
            while j + 1 < n and K[j + 1][0] - K[j][0] < 1.7: j += 1   # they die almost together: one breath
            g = K[i:j + 1]; last = j == n - 1; t = K[i][0]; nx = dura if last else K[j + 1][0]; tot = j + 1 + ya; V = [v for _, v in g]
            if len(g) == 1: s = R.choice(CALL)(V[0])
            elif len(g) == 2: s = R.choice([f"{V[0]} goes down, {V[1]} goes down!", f"{V[0]}, and {V[1]} too!", f"Gets {V[0]}, gets {V[1]}!"])
            else: s = ", ".join(V[:-1]) + f" and {V[-1]}, all of them dead!"
            if tot in T and (last or tot >= 3): s += " " + R.choice(T[tot])
            elif tot == 2 and not last: s += " " + R.choice(["Double kill!", "That's two!", "Two down!"])
            if last:
                end = {3: [f"What a play by {N}! {TH[0].upper() + TH[1:]} is on fire!", f"{N}, are you kidding me?!", f"{N} is a one man army!"], 4: [f"{N} IS UNBELIEVABLE! ARE YOU KIDDING ME?!", f"OH MY GOODNESS, {N.upper()}! WHAT HAVE WE JUST SEEN?!"], 5: [f"OH MY GOODNESS! {N.upper()} KILLS THE ENTIRE TEAM! THIS IS INSANE!", f"{N.upper()} HAS DONE IT! THE WHOLE TEAM! THE CROWD IS GOING WILD!"]}
                s += " " + R.choice(end[min(5, max(3, n + ya))]); put(t, dura - 2.4, s, mood="top")
            else: put(t, nx - .05, fill(s, nx - t - .15, MORE + ([f"Can he get the last one?!", "He could get them all here!"] if tot >= 3 and n >= 5 else [])), mood="hi")
            i = j + 1
        put(dura - 2.6, dura - .2, pick(["That is disgusting, that is just unfair!", "You cannot give him that much space!", "Oh, that was clinical!", "That's how you take over a game!", "I have no words, that was perfect!", "He made that look so easy!", "Absolutely filthy, I love it!"] + ([] if x["g"] else ["And they still lost this game, can you believe it?"]), 2.6), "C", "c")
    elif c == "su":
        B = [f"Here comes the fight, and {N} is right there on {TH}! His whole team is counting on him!", f"They're going in! {N} on {TH} is right behind his team, this is where a support wins you the game!", f"It's kicking off! Big fight coming, and {N} has to keep them alive with {TH}!", f"And here we go! {N} with {TH}, he's with his team, and it is ON!"]
        put(.2, first, fill(pick(B, first - .3), first - .3, WAR[:5]), mood="lo"); n = len(K); i = 0
        CT = [lambda v: f"{v} goes down!", lambda v: f"They find {v}!", lambda v: f"Down goes {v}!", lambda v: f"{v} is dead!", lambda v: f"They bring down {v}!", lambda v: f"{v} falls!"]
        while i < n:
            j = i
            while j + 1 < n and K[j + 1][0] - K[j][0] < 1.7: j += 1
            V = [v for _, v in K[i:j + 1]]; last = j == n - 1; t = K[i][0]; nx = dura if last else K[j + 1][0]
            s = R.choice(CT)(V[0]) if len(V) == 1 else " and ".join([", ".join(V[:-1]), V[-1]]) + (" both go down!" if len(V) == 2 else " all go down!")
            if last:
                s += " " + R.choice([f"THEY WIN THE FIGHT! WHAT A PERFORMANCE FROM {N.upper()}!", f"THEY'VE WIPED THEM OUT! {N.upper()} IS THE HERO!" if n >= 5 else f"THEY TAKE THE FIGHT! {N.upper()} HOLDS IT ALL TOGETHER!", f"AND THE FIGHT IS WON! {N.upper()}, TAKE A BOW!"]); put(t, dura - 3.6, s, mood="top")
            else: put(t, nx - .05, fill(s, nx - t - .15, WAR), mood="hi")
            i = j + 1
        z = x.get("z") or 0; sv = f"He saved {z} lives in that fight, and that is how supports win games!" if z > 1 else "He saves his teammate, and that changes everything!" if z else "Not a single death on his side, that is how you play support!" if False else "That is how you play support, take notes!"
        put(dura - 3.7, dura - .2, sv, "C", "c")
    elif c == "mb":
        t0 = x["t"] - va; d, kr = K[-1] if K else (t0 + 5, "the enemy"); z = x.get("z") or 0
        put(.2, t0, fill(pick([f"{N} is dead, but he's got the gold! Will he spend it? Will he come back in?", f"The fight is raging, and {N} is watching it from the grave! He's got buyback!", f"{N} is down, and his finger is on that buyback button!"], t0 - .3), t0 - .3, WAR[:5]), mood="lo")
        put(t0 + .3, d - .05, fill(R.choice([f"BUYBACK! {N} buys back! {H} is back in the fight!", f"He does it! {N} BUYS BACK! Here he comes!", f"BUYBACK from {N}! He wants back in!"]), d - t0 - .5, ["Can he turn it around?!", "He is running straight back in!", "This is all or nothing!", "It's a huge gamble!", "He's got to make this count!", "Careful now, careful!", "Everything is riding on this!"]))
        put(d, dura - 3.2, R.choice([f"OH NO! {kr} is right there! {N} IS DEAD AGAIN! NO WAY!", f"NO, NO, NO! {kr} KILLS HIM AGAIN! OH, THAT IS A DISASTER!", f"AND {kr} SENDS HIM RIGHT BACK! OH, THAT HURTS!"]), mood="top")
        put(dura - 3.3, dura - .2, R.choice(([f"{z} seconds! He bought back for {z} seconds! That is painful!", f"All that gold, for {z} seconds of life! Oh, my heart!"] if 1 < z < 40 else []) + ["That might be the worst buyback I have ever seen!", "His team is not going to be happy about that one!"]), "C", "c")
    else:
        d, kr = K[-1] if K else (dura - 8, "the enemy"); n = len(x["k"])
        put(.2, d, fill(R.choice([f"{N} is back on the map with {TH}. He really, really needs to be careful here.", f"Here's {N} on {TH}, and he has had a rough couple of minutes, I'm not going to lie."]), d - .4, ["Oh, I don't like this.", "Where is he going? Where is he going?!", "Somebody tell him to turn around!", "This feels dangerous!", "No, no, that is not the way!", "Please, just go back to base!", "I can't watch this!", "There are enemies everywhere!"]), mood="lo")
        put(d, dura - 3.2, R.choice([f"OH, {kr.upper()} CATCHES HIM! {N} IS DEAD, AGAIN!", f"AND THERE'S {kr.upper()}! {N} GOES DOWN AGAIN! UNBELIEVABLE!", f"HE'S DEAD! {kr.upper()} FINDS {N.upper()} ONE MORE TIME!"]), mood="top")
        put(dura - 3.3, dura - .2, R.choice(([f"That's {n} deaths in a row, somebody please help this man!", f"{n} deaths! He's basically on a subscription!"] if n > 1 else []) + ["Just stay in the fountain, my friend!", "He's going to need a hug after this one!"]), "C", "c")
    # A climax that needs the whole ending keeps it: the analyst stays quiet.
    top = next((y for y in L if y["mood"] == "top"), None)
    if top and L[-1]["who"] == "C":
        need = top["t"] + words(top["txt"]) / WPS + .15
        if need > dura - words(L[-1]["txt"]) / WPS - .1: L.pop(); top["end"] = round(dura - .25, 2)
        else: L[-1]["t"] = round(max(need, min(L[-1]["t"], need + .5)), 2); top["end"] = round(L[-1]["t"] - .05, 2)
    return [y for y in L if y["end"] - y["t"] > .8]

import json, gzip, os, urllib.request
d = json.load(gzip.open("repe/sale/9172023528.json.gz")); C = "https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/"; os.makedirs("repe/fotos", exist_ok=True); M = d["momentos"][0]["e"]; l = set()
H = {x[2][5:] for x in d["muertes"] if x[2].startswith("hero_")} | {x[3][5:] for x in d["muertes"] if x[3].startswith("hero_")}
for h in H: l.add("heroes/%s.png" % h)
for e in M:
    if e[0] == "h": l.add("abilities/%s.png" % e[4])
    if e[0] == "o": l.add("items/%s.png" % e[4].replace("item_", ""))
for p in sorted(l):
    try: b = urllib.request.urlopen(urllib.request.Request(C + p, headers={"User-Agent": "Mozilla/5.0"}), timeout=20).read(); open("repe/fotos/" + p.replace("/", "-"), "wb").write(b)
    except Exception as e: print(p, e)

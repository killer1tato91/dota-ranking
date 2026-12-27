# La foto de cada héroe, reducida a 32 x 18 puntos de color, para que la app reconozca los que se eligen. Guarda retratos.json.
import base64, io, json, urllib.request
from PIL import Image
def baja(u): return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 miescuadra.com"}), timeout=30).read()
H = json.loads(baja("https://api.opendota.com/api/heroes")); o = {}
for h in H:
    s = h["name"].replace("npc_dota_hero_", "")
    try: i = Image.open(io.BytesIO(baja(f"https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/{s}.png"))).convert("RGB")
    except Exception as e: print("falta", s, e); continue
    if not o: print("medida", i.size)
    o[h["id"]] = base64.b64encode(i.resize((32, 18), Image.LANCZOS).tobytes()).decode()
print(len(o), "retratos"); assert len(o) > 100
json.dump({"w": 32, "h": 18, "l": o}, open("retratos.json", "w"), separators=(",", ":"))

import sys, json, collections; sys.path.insert(0, "servidor/repe"); import repe
o = repe.lee(9172023528, [[9172023528, 1103884583, 3299, 3303]], [1103884583]); json.dump(o, open("prueba1.json", "w"))
o = repe.lee(9171441491, [], [1103884583]); json.dump(o, open("prueba2.json", "w"))
import gzip; d = json.load(gzip.open("sale.json.gz")); print(sorted({a[0] for x in d["caidas"] for a in x[2] if a[0].startswith("i:")}))

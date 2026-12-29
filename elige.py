import json,shutil,os
r={}
for x in open('sale/es_C.log',encoding='utf-8'):
    if x[0]=='{': j=json.loads(x); r[j['n']]=j
T=["Mira, lo que pasa aquí es muy sencillo. Él espera... espera un poco más, y entra justo cuando ellos ya gastaron todo.","A ver, fíjate en la posición. Está lejos, tiene vida, y no se desespera."]
G=["Aquí parece que se va, ¿no? Tiene poca vida... ¡pero no, se queda! ¡Y eso es lo que les gana la pelea!","Yo pensé que se moría, de verdad... ¡y mira lo que hace! ¡Qué bárbaro!"]
ok=lambda n:r[n]['bien']>.93 and r[n]['igual']>.98
a=min((f'calma{i}' for i in range(1,5) if ok(f'calma{i}')),key=lambda n:r[n]['f0']); b=max((f'giro{i}' for i in range(1,5) if ok(f'giro{i}')),key=lambda n:r[n]['mitad'][1]/max(1,r[n]['mitad'][0]))
R=json.load(open('narra/refs.json',encoding='utf-8')); R['es']['cs']=T[(int(a[-1])-1)//2]; R['es']['cg']=G[(int(b[-1])-1)//2]; json.dump(R,open('narra/refs.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
shutil.copy(f'sale/es_C_{a}.wav','narra/refs/es/cs.wav'); shutil.copy(f'sale/es_C_{b}.wav','narra/refs/es/cg.wav'); print('ELIJO',a,b)
n={'bien':0,'mal':0}
for j in range(10):
    k='mal' if j in (1,2,4,6,8) else 'bien'
    for s in (1,2,3):
        x=r.get(f'r{j}_{s}')
        if x and x['bien']>.6 and .3<x['seg']<2.2: shutil.copy(f'sale/es_C_r{j}_{s}.wav',f'narra/reac/es/{k}_{n[k]}.wav'); n[k]+=1
print(n)

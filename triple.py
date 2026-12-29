import json,re,glob,shutil,os
r=[]
for x in open('sale/t.log',encoding='utf-8'):
    if x[0]=='{':
        j=json.loads(x)
        if not j['n'].startswith('ref') and j['bien']>.7 and .8<j['seg']<3: r.append(j)
r.sort(key=lambda j:-j['f0']); os.makedirs('narra/gritos/es',exist_ok=True)
for j in r[:5]: shutil.copy(f"sale/es_A_{j['n']}.wav",f"narra/gritos/es/A{j['n'][0]}_{j['n'][1:]}.wav"); print(j)

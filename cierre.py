import os,sys,json; sys.path.insert(0,'narra'); import voces, soundfile as sf, numpy as np
os.makedirs('sale',exist_ok=True); n=int(sys.argv[1])
T=["Want your plays called like this? Go to me escuadra dot com!","Your best plays, called just like this. Me escuadra dot com!","Your turn! Find your own plays at me escuadra dot com!"]
for i,t in enumerate(T):
    for a in ('gi','hi'):
        w,sr=voces.Boca.dice('en',a,t,n*10+i); y={'txt':t,'t':0,'end':len(t.split())/2.4}; k=voces.nota('en',w,sr,y); sf.write(f'sale/c{i}_{a}_{n}.wav',w,sr); print(i,a,n,[round(k[0],2),round(k[1],2),round(k[2],1)],k[3],flush=True)

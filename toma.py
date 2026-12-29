# -*- coding: utf-8 -*-
"""Ensayo: de la misma voz inventada, salen un tono tranquilo, uno que se emociona de golpe y reacciones cortas. Se mide tono, parecido y texto."""
import os,sys,json,re,time,difflib,unicodedata,traceback
import numpy as np, soundfile as sf, torch, parselmouth, librosa, sherpa_onnx
l='es'; q='A'; n=int(sys.argv[1]); torch.set_num_threads(4); os.makedirs('sale',exist_ok=True); LEN={'es':'Spanish','en':'English'}[l]
REF=json.load(open('narra/refs.json',encoding='utf-8'))[l]; R=lambda k:f'narra/refs/{l}/{k}.wav'
from qwen_tts import Qwen3TTSModel
from parselmouth.praat import call
import gc
def clara(f):
    s=parselmouth.Sound(f); h=s.to_harmonicity_cc(.01,75,.1,1.0).values; h=h[h>-100]; pp=call(s,"To PointProcess (periodic, cc)",75,500); jt=100*call(pp,"Get jitter (local)",0,0,.0001,.02,1.3); c=call(call(s,"To PowerCepstrogram",60,.002,5000,50),"Get CPPS","yes",.02,.0005,60,330,.05,"Parabolic",.001,.05,"Straight","Robust")
    return float(np.median(h)),float(jt),float(c)

P={'A':("Va caminando despacio por el río, mirando el mapa. Por ahora, todo tranquilo.","¡Y AHÍ ESTÁ, LO ENCONTRÓ! ¡SE LO LLEVA, SE LO LLEVA! ¡NO LO PUEDO CREER!",
 ["Narrador deportivo latinoamericano, hombre de treinta y cinco años, voz de tenor clara, limpia y brillante, dicción perfecta, español latino neutro nativo. Empieza hablando tranquilo, con la garganta relajada y buen volumen, como en televisión; de golpe estalla de emoción y grita a todo pulmón, con voz aguda, abierta y limpia. Sin ronquera ni aspereza.",
  "Male native Latin American Spanish esports play-by-play commentator, bright clean tenor, crisp articulation. Starts calm, relaxed and conversational at normal volume; then suddenly explodes, shouting at the top of his lungs with a high, open, ringing clean voice, stadium hype. No rasp, no vocal fry, no breathiness."]),
 'C':("Mira, lo que pasa aquí es muy sencillo. Él espera, y entra cuando ellos ya gastaron todo.","¡Y mira lo que hace! ¡Dios mío, qué locura! ¡No lo puedo creer!",
 ["Analista de televisión latinoamericano, hombre de cuarenta años, voz de barítono clara, cálida y redonda, dicción muy clara, español latino neutro nativo. Empieza explicando con calma, como conversando con un amigo; de golpe se asombra y exclama con mucha emoción, casi riéndose. Sin ronquera ni aspereza.",
  "Male native Latin American Spanish TV analyst, warm clean resonant baritone, crisp articulation. Starts explaining calmly and conversationally; then suddenly amazed, exclaiming loudly with big excitement, almost laughing. No rasp, no vocal fry, no breathiness."])}
V=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign",device_map="cpu",dtype=torch.bfloat16); CA={'A':[],'C':[]}
for q_ in 'AC':
    for s_ in range(6 if q_=='A' else 4):
        torch.manual_seed(n*100+s_+(50 if q_=='C' else 0)); w,sr=V.generate_voice_design(text=P[q_][0]+".. "+P[q_][1],language="Spanish",instruct=P[q_][2][s_%2],max_new_tokens=260); f=f'sale/{q_}_todo{n}{s_}.wav'; sf.write(f,np.asarray(w[0],'f4'),sr); CA[q_].append(f); print('VD',f,round(len(w[0])/sr,1),flush=True)
del V; gc.collect()
B=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base",device_map="cpu",dtype=torch.bfloat16)
rec=sherpa_onnx.OfflineRecognizer.from_whisper(encoder='oido/small-encoder.int8.onnx',decoder='oido/small-decoder.int8.onnx',tokens='oido/small-tokens.txt',language=l,num_threads=4)
lim=lambda t:re.sub(r'[^a-z0-9 ]','',unicodedata.normalize('NFD',t.lower())).split()
def emb(f):
    p=B.create_voice_clone_prompt(ref_audio=f,x_vector_only_mode=True); e=p[0].ref_spk_embedding.float().flatten().numpy(); return p,e/np.linalg.norm(e)
base=['lo','hi','top'] if q=='A' else ['c']; X={k:emb(R(k)) for k in base}; C=sum(v[1] for v in X.values()); C/=np.linalg.norm(C)
def tono(w,sr):
    f=parselmouth.Sound(w.astype('f8'),sr).to_pitch(0.01,75,500).selected_array['frequency']; f=f[f>0]; return f
def mide(n,w,sr,txt):
    w=np.asarray(w,'f4'); sf.write(f'sale/{l}_{q}_{n}.wav',w,sr); t,_=librosa.effects.trim(w,top_db=38); x=librosa.resample(t,orig_sr=sr,target_sr=16000); s=rec.create_stream(); s.accept_waveform(16000,x); rec.decode_stream(s); o=s.result.text
    f=tono(t,sr); m=len(t)//2; a,b=tono(t[:m],sr),tono(t[m:],sr); md=lambda z:float(np.median(z)) if len(z) else 0; rms=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-6)
    r={'n':n,'seg':round(len(t)/sr,1),'f0':round(md(f)),'var':round(12*float(np.std(np.log2(f))) if len(f) else 0,1),'mitad':[round(md(a)),round(md(b))],'vol':[round(float(rms(t[:m])),1),round(float(rms(t[m:])),1)],'igual':round(float(emb(f'sale/{l}_{q}_{n}.wav')[1]@C),3),'bien':round(difflib.SequenceMatcher(None,' '.join(lim(txt)),' '.join(lim(o))).ratio(),2),'oi':o[:90]}
    print(json.dumps(r,ensure_ascii=False,default=lambda o:o.item()),flush=True)
def di(n,p,txt,s,**k):
    try: torch.manual_seed(s); w,sr=B.generate_voice_clone(text=txt,language=LEN,voice_clone_prompt=p,max_new_tokens=int(12.5*(len(txt.split())/1.5+5)),**k); mide(n,w[0],sr,txt)
    except Exception: print(n,traceback.format_exc()[-300:],flush=True)
for k in base: mide('ref_'+k,*sf.read(R(k),dtype='f4'),REF[k])

import re as _r
_l=lim; lim=lambda t:_l(_r.sub(r'([aeiou])\1+',r'\1',t.lower()))


def oye(w,sr):
    x=librosa.resample(w,orig_sr=sr,target_sr=16000); s=rec.create_stream(); s.accept_waveform(16000,x); rec.decode_stream(s); return s.result.text
rt=lambda a,b:difflib.SequenceMatcher(None,' '.join(lim(a)),' '.join(lim(b))).ratio()
EL={}
for q_ in 'AC':
    L=[]
    for f in CA[q_]:
        w,sr=sf.read(f,dtype='float32'); h=int(.02*sr); e=np.array([np.sqrt((w[i:i+h]**2).mean()) for i in range(0,len(w)-h,h)]); q0=e<max(.004,.06*np.percentile(e,95)); cor=[]; i=0
        while i<len(q0):
            if q0[i]:
                j=i
                while j<len(q0) and q0[j]: j+=1
                if j-i>=5 and .25*len(e)<i<.8*len(e): cor.append((j-i,(i+j)//2*h))
                i=j
            i+=1
        mj=None
        for _,m in sorted(cor,reverse=True)[:4]:
            a,z=rt(oye(w[:m],sr),P[q_][0]),rt(oye(w[m:],sr),P[q_][1])
            if mj is None or a+z>mj[0]+mj[1]: mj=(a,z,m)
        if not mj or min(mj[:2])<.8: print('NO',f,mj and mj[:2],flush=True); continue
        a,z,m=mj; fc,fl=f[:-4]+'_c.wav',f[:-4]+'_l.wav'; sf.write(fc,w[:m],sr); sf.write(fl,w[m:],sr); md=lambda t:float(np.median(tono(t,sr))); r1,r2=md(w[:m]),md(w[m:]); c=clara(fc); pt=c[2]-1.5*c[1]+.25*c[0]+7*min(1.1,np.log2(r2/r1))+(2 if q_=='A' and r2>300 else 0); L.append((pt,f)); print('TOMA',f,'claro',[round(v,1) for v in c],'grito',[round(v,1) for v in clara(fl)],'tono',round(r1),round(r2),'pts',round(pt,1),flush=True)
    EL[q_]=max(L)[1]; print('ELIJO',q_,EL[q_],flush=True)
import shutil
RJ=json.load(open('narra/refs.json',encoding='utf-8'))
for q_,ks in (('A',{'lo':'_c','gi':'','hi':'_l','top':'_l'}),('C',{'cs':'_c','cg':'','c':'_l'})):
    for k,t in ks.items(): shutil.copy(EL[q_][:-4]+t+'.wav',f'narra/refs/es/{k}.wav'); RJ['es'][k]={'_c':P[q_][0],'_l':P[q_][1],'':P[q_][0]+".. "+P[q_][1]}[t]
json.dump(RJ,open('narra/refs.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
pr=lambda q_,t:B.create_voice_clone_prompt(ref_audio=EL[q_][:-4]+t+'.wav',ref_text=P[q_][0] if t=='_c' else P[q_][1])
AL,AC_,CL=pr('A','_l'),pr('A','_c'),pr('C','_l')
for d_ in ('gritos','reac'): shutil.rmtree(f'narra/{d_}/es',1); os.makedirs(f'narra/{d_}/es')
def saca(p,t,sd,N,K,dest,mn,mx,ok=.62):
    c=[]
    for tx in t:
        for s_ in range(N):
            torch.manual_seed(sd+s_); w,sr=B.generate_voice_clone(text=tx,language=LEN,voice_clone_prompt=p,max_new_tokens=int(12.5*(len(tx.split())/1.5+3))); w,_=librosa.effects.trim(np.asarray(w[0],'f4'),top_db=38); d=len(w)/sr; f=tono(w,sr); z=rt(oye(w,sr),tx); f0=float(np.median(f)) if len(f) else 0; print(dest,tx,round(d,1),round(f0),round(z,2),flush=True)
            if z>ok and mn<d<mx: c.append((f0,len(c),w,sr))
    for i,(f0,_,w,sr) in enumerate(sorted(c,key=lambda v:-v[0])[:K]): sf.write(f'narra/{dest}_{i}.wav',w,sr)
saca(AL,["¡RAMPAGE! ¡ES UN RAMPAGE!","¡RAMPAAAGE! ¡RAMPAGE!","¡RAAAMPAAAGE!"],10,3,4,'gritos/es/AR',1,4)
saca(AL,["¡ULTRA KILL! ¡ULTRA KIIILL!","¡ES UN ULTRA KILL!"],20,2,3,'gritos/es/AU',.9,3.5)
saca(AL,["¡TRIPLE KILL! ¡TRIPLE KILL!","¡TRIPLE KILL!"],30,2,3,'gritos/es/AT',.8,3)
saca(CL,["¡RAMPAGE! ¡RAMPAGE!","¡RAMPAAAGE!"],40,2,2,'gritos/es/CR',.8,3.5)
for i,t in enumerate(["¡Oh, Dios mío!","¡No lo puedo creer!","¡Pero qué es esto!","¡Qué locura!","¡Mamá mía!","¡Míralo, míralo!"]): saca(CL,[t],50+i,2,1,f'reac/es/bien_{i}',.4,2.2,.75)
for i,t in enumerate(["¡No, no, no!","¡Uy, qué dolor!","¡Ay, no, hermano!"]): saca(CL,[t],70+i,2,1,f'reac/es/mal_{i}',.4,2.2,.75)
for i,t in enumerate(["Claro.","Sí, sí.","Exacto."]): saca(AC_,[t],80+i,2,1,f'reac/es/si_{i}',.3,1.6,.7)
del B,AL,AC_,CL; gc.collect()
sys.path.insert(0,'narra'); import voces; b='9161931184_1854_5_Anderson'; os.makedirs('voces',exist_ok=True)
x=json.load(open(f'crudos/{b}.json')); e=json.load(open(f'crudos/{b}.pelea')); inf=[]; g_,rp=voces.pista(b,x,'es',inf,e); open(f'voces/{b}.txt','w').write('\n'.join(inf)); json.dump({'g':g_,'rep':rp},open(f'voces/{b}.json','w')); print('FIN')

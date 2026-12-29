# -*- coding: utf-8 -*-
"""Ensayo: de la misma voz inventada, salen un tono tranquilo, uno que se emociona de golpe y reacciones cortas. Se mide tono, parecido y texto."""
import os,sys,json,re,time,difflib,unicodedata,traceback
import numpy as np, soundfile as sf, torch, parselmouth, librosa, sherpa_onnx
l='es'; q=sys.argv[1]; n=int(sys.argv[2]); torch.set_num_threads(4); os.makedirs('sale',exist_ok=True); LEN={'es':'Spanish','en':'English'}[l]
REF=json.load(open('narra/refs.json',encoding='utf-8'))[l]; R=lambda k:f'narra/refs/{l}/{k}.wav'
from qwen_tts import Qwen3TTSModel
from parselmouth.praat import call
import gc
def clara(f):
    s=parselmouth.Sound(f); h=s.to_harmonicity_cc(.01,75,.1,1.0).values; h=h[h>-100]; pp=call(s,"To PointProcess (periodic, cc)",75,500); jt=100*call(pp,"Get jitter (local)",0,0,.0001,.02,1.3); c=call(call(s,"To PowerCepstrogram",60,.002,5000,50),"Get CPPS","yes",.02,.0005,60,330,.05,"Parabolic",.001,.05,"Straight","Robust")
    return float(np.median(h)),float(jt),float(c)
D={'A':["Narrador profesional latinoamericano, hombre de unos treinta y cinco años, voz de tenor clara, limpia y brillante, garganta relajada, dicción perfecta, español latino neutro nativo. Habla tranquilo y cercano, con naturalidad, como un narrador de televisión en un momento de calma. Sin ronquera, sin susurro, sin aspereza.",
  "Male native Latin American Spanish sports commentator in his thirties, bright clean tenor voice, open relaxed throat, crisp articulation, smooth resonant tone, no rasp, no vocal fry, no breathiness. Conversational and confident, calm live TV moment."],
 'C':["Analista de televisión latinoamericano, hombre de unos cuarenta años, voz de barítono clara, cálida y redonda, garganta relajada, dicción muy clara, español latino neutro nativo. Explica con calma y simpatía, como conversando con un amigo. Sin ronquera, sin aspereza, sin susurro.",
  "Male native Latin American Spanish TV analyst, warm clean baritone, smooth resonant tone, open relaxed throat, crisp articulation, no rasp, no vocal fry, no breathiness. Friendly and conversational, explaining a play."]}[q]
CAL={'A':"Va caminando despacio por el río, mirando el mapa. Por ahora, todo tranquilo.",'C':"Mira, lo que pasa aquí es muy sencillo. Él espera un poco más, y entra justo cuando ellos ya gastaron todo."}[q]
V=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign",device_map="cpu",dtype=torch.bfloat16); CA=[]
for s_ in range(5):
    torch.manual_seed(n*100+s_); w,sr=V.generate_voice_design(text=CAL,language="Spanish",instruct=D[s_%2],max_new_tokens=220); f=f'sale/es_{q}_vd{n}{s_}.wav'; sf.write(f,np.asarray(w[0],'f4'),sr); CA.append((f,*clara(f))); print('VD',CA[-1],flush=True)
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

_m=mide
def mide(nm,w,sr,txt):
    _m(nm,w,sr,txt); print('CLARA',nm,[round(z,2) for z in clara(f'sale/{l}_{q}_{nm}.wav')],flush=True)
nota=lambda c:c[3]-1.5*c[2]+.25*c[1]
for c in CA: print('IGUAL',c[0],round(float(emb(c[0])[1]@C),3),round(nota(c),2),flush=True)
m=max(CA,key=nota); print('MEJOR',m,flush=True); px=emb(m[0])[0]; pi=B.create_voice_clone_prompt(ref_audio=m[0],ref_text=CAL)
F={'A':[('lo',["Aquí van los dos equipos, midiéndose. Nadie quiere entrar primero."],pi),('gi',["Va con calma, buscando el momento... ¡oh, lo encontró! ¡Y SE LO LLEVA!"],px),('hi',["¡Y no ha terminado, no ha terminado! ¡Cae Underlord! ¡Quieren correr, pero no hay salida!"],px),('top',["¿Se lleva al último? ¡SE LO LLEVA! ¡NO LO PUEDO CREER, SE LOS LLEVÓ A TODOS!"],px)],
 'C':[('cs',["A ver, fíjate en la posición. Está lejos, tiene vida, y no se desespera."],pi),('cg',["Yo pensé que se moría, de verdad... ¡y mira lo que hace! ¡Qué bárbaro!"],px)]}[q]
for k,ts,p in F:
    for s_ in range(3): di(f'{k}{n}{s_}',p,ts[0],n*1000+s_)
if q=='A': G_=[("R","¡RAMPAGE! ¡ES UN RAMPAGE!"),("R","¡RAMPAAAGE! ¡RAMPAAAGE!"),("U","¡ULTRA KILL! ¡ULTRA KILL!"),("T","¡TRIPLE KILL!")]
else: G_=[("R","¡RAMPAGE! ¡RAMPAGE!"),("bien","¡Dios mío!"),("bien","¡Oh, Dios mío!"),("bien","¡No lo puedo creer!"),("bien","¡Pero qué es esto!"),("bien","¡Qué locura!"),("bien","¡Mamá mía!"),("bien","¡Increíble!"),("bien","¡Míralo, míralo!"),("mal","¡Ay, no!"),("mal","¡No, no, no!"),("mal","¡Uy, qué dolor!"),("mal","¡Noooo, hermano!"),("si","Sí, sí."),("si","Claro, claro."),("si","Exacto.")]
for j_,(k,t) in enumerate(G_):
    for s_ in range(2): di(f'{k}_{j_}{n}{s_}',px,t,n*1000+s_*10+j_)
print('FIN')

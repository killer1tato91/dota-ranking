# -*- coding: utf-8 -*-
"""Ensayo: de la misma voz inventada, salen un tono tranquilo, uno que se emociona de golpe y reacciones cortas. Se mide tono, parecido y texto."""
import os,sys,json,re,time,difflib,unicodedata,traceback
import numpy as np, soundfile as sf, torch, parselmouth, librosa, sherpa_onnx
l,q=sys.argv[1:3]; torch.set_num_threads(4); os.makedirs('sale',exist_ok=True); LEN={'es':'Spanish','en':'English'}[l]
REF=json.load(open('narra/refs.json',encoding='utf-8'))[l]; R=lambda k:f'narra/refs/{l}/{k}.wav'
from qwen_tts import Qwen3TTSModel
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
T={('es','A'):(["Bueno... aquí están los dos equipos, midiéndose. Nadie quiere entrar primero, y se entiende.","Va caminando despacio por el río, mirando el mapa. Por ahora, todo tranquilo."],
  ["Nada todavía, se están mirando... espera, espera... ¡Y AHÍ ENTRA! ¡Lo agarró, lo agarró!","Va con calma, buscando el momento... ¡oh, lo encontró! ¡Y SE LO LLEVA!"]),
 ('en','A'):(["So... both teams are just sizing each other up here. Nobody wants to go first, and I get it.","He's walking slowly through the river, checking the map. All quiet, for now."],
  ["Nothing yet, they're just looking at each other... wait, wait... AND HE GOES IN! He's got him, he's got him!","He's taking his time, looking for the moment... oh, he found him! AND HE TAKES HIM DOWN!"]),
 ('es','C'):(["Mira, lo que pasa aquí es muy sencillo. Él espera... espera un poco más, y entra justo cuando ellos ya gastaron todo.","A ver, fíjate en la posición. Está lejos, tiene vida, y no se desespera."],
  ["Aquí parece que se va, ¿no? Tiene poca vida... ¡pero no, se queda! ¡Y eso es lo que les gana la pelea!","Yo pensé que se moría, de verdad... ¡y mira lo que hace! ¡Qué bárbaro!"]),
 ('en','C'):(["Look, what happens here is really simple. He waits... he waits a little longer, and he goes in right when they have nothing left.","Okay, watch the positioning. He's far away, he's healthy, and he is not panicking."],
  ["Here it looks like he's leaving, right? He's so low... but no, he stays! And that is what wins them the fight!","I thought he was dead, honestly... and look at what he does! Unbelievable!"])}[l,q]
i=0
for k in base[:2]:
    for j,t in enumerate(T[0]):
        for s in (1,2): i+=1; di(f'calma{i}',X[k][0],t,s*10+j)
i=0
for k in base[-2:]:
    for j,t in enumerate(T[1]):
        for s in (1,2): i+=1; di(f'giro{i}',X[k][0],t,s*10+j)
RE={('es','C'):["¡Ohhh!","¡No, no, no!","¡Uf!","¡Wow!","¡Ay, ay, ay!","¡Qué bárbaro!","¡No puede ser!","¡Eso, eso!","Jajaja, ¡no!","¡Míralo, míralo!"],('en','C'):["Ohhh!","No, no, no!","Oof!","Wow!","Oh my god!","No way!","Yes, yes!","Hahaha, no!","Look at that!","Oh, that hurts!"],
 ('es','A'):["Sí, sí.","Claro.","Ajá.","Mmm, es verdad.","Exacto.","Jaja, sí."],('en','A'):["Yeah, yeah.","Right.","Mhm.","That's true.","Exactly.","Haha, yeah."]}[l,q]
p=B.create_voice_clone_prompt(ref_audio=R('c'),ref_text=REF['c']) if q=='C' else X['lo'][0]
for j,t in enumerate(RE):
    for s in (1,2,3): di(f'r{j}_{s}',p,t,s*100+j)
print('FIN')

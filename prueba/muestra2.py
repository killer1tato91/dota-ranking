import time, torch, soundfile as sf, os, traceback
torch.set_num_threads(os.cpu_count()); os.makedirs('sale',exist_ok=True)
from qwen_tts import Qwen3TTSModel
m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base",device_map="cpu",dtype=torch.bfloat16)
R={'lo':"Here comes the Muerta! He's found the Bloodseeker! Down he goes!",'hi':"He is NOT done! Underlord falls! That's a triple kill! They're trying to run but there's nowhere to go!",'top':"Can he get the last one? HE GETS IT! RAMPAGE! OH MY GOODNESS, IT'S A RAMPAGE!",'c':"Oh, that is absolutely disgusting! You cannot give him that much space, he just deleted the entire team!"}
P={k:m.create_voice_clone_prompt(ref_audio=f'prueba/ref/{k}.wav',ref_text=t) for k,t in R.items()}
L=[('lo',"¡Todas las miradas en Anderson! ¡Tiene a Muerta, tiene la posición y va con todo!"),('hi',"¡Cae Bloodseeker, cae Underlord! ¡Van dos! ¡Y no ha terminado! ¡No lo pueden parar, sencillamente no lo pueden parar!"),('top',"¡Se lleva a Ancient Apparition! ¡RAMPAGE! ¡LO LOGRÓ, RAMPAGE! ¡NO LO PUEDO CREER! ¡ANDERSON MATÓ AL EQUIPO ENTERO!"),('c',"¡Eso es una falta de respeto total! ¡No le puedes dar tanto espacio!")]
for k,t in L:
    for s in (1,2):
        a=time.time(); torch.manual_seed(s); w,sr=m.generate_voice_clone(text=t,language="Spanish",voice_clone_prompt=P[k],max_new_tokens=220); sf.write(f'sale/A_{k}_{s}.wav',w[0],sr); print(k,s,'audio %.1f en %.0f'%(len(w[0])/sr,time.time()-a),flush=True)

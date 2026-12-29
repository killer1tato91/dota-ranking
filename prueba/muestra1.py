import time, torch, soundfile as sf, os, traceback
torch.set_num_threads(os.cpu_count()); os.makedirs('sale',exist_ok=True)
from qwen_tts import Qwen3TTSModel
m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign",device_map="cpu",dtype=torch.bfloat16)
T1="¡Ahí viene la Muerta, encontró al Bloodseeker! ¡Cae Bloodseeker! ¡Y no ha terminado, no ha terminado! ¡Cae Underlord! ¡Triple baja! ¡Quieren correr, pero no hay salida! ¡Ultra kill! ¿Se lleva al último? ¡SE LO LLEVA! ¡RAMPAGE! ¡NO LO PUEDO CREER, ES UN RAMPAGE!"
T2="¡Ay, eso es una falta de respeto! ¡No le puedes dar tanto espacio, acaba de borrar al equipo entero!"
D={'a':"Narrador deportivo latinoamericano, hombre de unos treinta y cinco años, voz de tenor potente y brillante, español latino neutro nativo. Narra una final de esports a estadio lleno: grita con emoción explosiva, muy rápido, la voz sube y casi se quiebra en el clímax, sin aliento, energía de transmisión en vivo.",
 'b':"Male native Latin American Spanish esports play-by-play commentator, raspy powerful voice like a football goal narrator, screaming with hype during the biggest play of a grand final. Rapid-fire delivery, pitch climbing with every sentence, huge emphasis on the last words, totally carried away.",
 'c':"Comentarista analista de esports, hombre latinoamericano, voz de barítono cálida y segura, español latino neutro, asombrado y riéndose de incredulidad justo después de una jugada increíble, enérgico, rápido, natural, transmisión en vivo."}
for n,t,i in (('es_a',T1,'a'),('es_b',T1,'b'),('es_a2',T1,'a'),('es_c',T2,'c'),('es_c2',T2,'c')):
    s=time.time(); torch.manual_seed(len(n)*7+ord(i))
    try: w,sr=m.generate_voice_design(text=t,language="Spanish",instruct=D[i]); sf.write(f'sale/{n}.wav',w[0],sr); print(n,'audio %.1f en %.0f'%(len(w[0])/sr,time.time()-s),flush=True)
    except Exception: print(traceback.format_exc()[-600:],flush=True)

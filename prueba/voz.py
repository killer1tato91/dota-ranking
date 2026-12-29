import json, os, sys, time, torch, soundfile as sf, traceback
torch.set_num_threads(os.cpu_count()); n, de = int(sys.argv[1]), int(sys.argv[2]); os.makedirs('sale', exist_ok=True)
from qwen_tts import Qwen3TTSModel
m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cpu", dtype=torch.bfloat16)
R = {'lo': "Here comes the Muerta! He's found the Bloodseeker! Down he goes!", 'hi': "He is NOT done! Underlord falls! That's a triple kill! They're trying to run but there's nowhere to go!", 'top': "Can he get the last one? HE GETS IT! RAMPAGE! OH MY GOODNESS, IT'S A RAMPAGE!", 'c': "Oh, that is absolutely disgusting! You cannot give him that much space, he just deleted the entire team!"}
P = {k: m.create_voice_clone_prompt(ref_audio=f'prueba/ref/{k}.wav', ref_text=t) for k, t in R.items()}
T = [(b, i, y) for b, v in sorted(json.load(open('prueba/tanda.json')).items()) for i, y in enumerate(v['l'])]
for z, (b, i, y) in enumerate(T):
    if z % de != n: continue
    for toma in range(2):
        t = time.time(); torch.manual_seed(100 * z + toma)
        try:
            w, sr = m.generate_voice_clone(text=y['txt'], language="English", voice_clone_prompt=P[y['mood']], max_new_tokens=int(12.5 * (len(y['txt'].split()) / 1.6 + 4))); sf.write(f'sale/{b}.{i}.{toma}.wav', w[0], sr); print(b, i, toma, 'audio %.1f' % (len(w[0]) / sr), 'en %.0f' % (time.time() - t), flush=True)
        except Exception: print(b, i, traceback.format_exc()[-500:], flush=True)

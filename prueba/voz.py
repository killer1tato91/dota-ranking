import time, torch, soundfile as sf, sys, os, gc, traceback
torch.set_num_threads(os.cpu_count()); os.makedirs('sale',exist_ok=True)
D={'a':"Male esports play-by-play commentator in his thirties at a sold-out arena final, bright powerful tenor voice, British-neutral accent. Shouting with explosive excitement, extremely fast, voice rising and nearly cracking at the climax, breathless, live broadcast energy.",
   'b':"Male esports caster, deep raspy American voice, screaming with hype during the biggest play of a grand final. Rapid-fire delivery, pitch climbing with every sentence, huge emphasis on the last words, totally carried away by the moment.",
   'c':"Male esports analyst, warm confident American baritone, amazed and laughing with disbelief right after an incredible play, energetic, fast, natural conversational live-broadcast tone."}
T1="Here comes the Muerta, he's found the Bloodseeker! Down he goes! And he's not done, he is NOT done! Underlord falls! That's a triple kill! They're trying to run but there's nowhere to go! ULTRA KILL! Can he get the last one? HE GETS IT! RAMPAGE! OH MY GOODNESS, IT'S A RAMPAGE!"
T2="Oh, that is absolutely disgusting! You cannot give him that much space, he just deleted the entire team!"
T3="He turns around! What a save, what a save! Spirit Breaker goes down, and they've turned the whole fight! UNBELIEVABLE!"
def mide(n,f):
    t=time.time()
    try: w,sr=f(); sf.write(f'sale/{n}.wav',w,sr); print(n,'audio %.1f s'%(len(w)/sr),'tardó %.0f s'%(time.time()-t),flush=True)
    except Exception: print(n,traceback.format_exc()[-900:],flush=True)
q=sys.argv[1]
if q=='qwen':
    from qwen_tts import Qwen3TTSModel
    m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign",device_map="cpu",dtype=torch.bfloat16)
    def g(t,i): w,sr=m.generate_voice_design(text=t,language="English",instruct=D[i]); return w[0],sr
    mide('dis_a',lambda:g(T1,'a')); mide('dis_b',lambda:g(T1,'b')); mide('dis_c',lambda:g(T2,'c'))
    del m; gc.collect(); m=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-0.6B-Base",device_map="cpu",dtype=torch.bfloat16)
    for i in 'ab':
        def k(): w,sr=m.generate_voice_clone(text=T3,language="English",ref_audio=f'sale/dis_{i}.wav',ref_text=T1); return w[0],sr
        mide('clon_'+i,k)
else:
    from chatterbox.tts import ChatterboxTTS
    m=ChatterboxTTS.from_pretrained(device="cpu")
    for e,c in ((.7,.4),(1.2,.3),(1.6,.3)): mide(f'cb_{e}',lambda:(m.generate(T1,exaggeration=e,cfg_weight=c,temperature=.9).squeeze().numpy(),m.sr))
    mide('cb_t3',lambda:(m.generate(T3,exaggeration=1.3,cfg_weight=.3).squeeze().numpy(),m.sr))

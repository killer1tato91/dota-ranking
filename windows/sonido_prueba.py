# Mira qué tono lleva el video: 440 (Dota) sí, 3000 (el otro programa) no.
import array, math, subprocess, sys
import imageio_ffmpeg
f = imageio_ffmpeg.get_ffmpeg_exe(); i = subprocess.run([f, "-hide_banner", "-i", sys.argv[1]], capture_output=True, text=True).stderr
for l in i.splitlines():
    if "Stream" in l or "Duration" in l: print(l.strip())
a = array.array("h", subprocess.run([f, "-v", "error", "-i", sys.argv[1], "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout); print("muestras", len(a))
if len(a) < 48000: print("sin sonido"); sys.exit(0)
def g(x, h):
    c = sum(v * math.cos(2 * math.pi * h * k / 16000) for k, v in enumerate(x)); s = sum(v * math.sin(2 * math.pi * h * k / 16000) for k, v in enumerate(x)); return 2 * math.hypot(c, s) / len(x)
t = [(round(g(a[p:p + 8000], 440)), round(g(a[p:p + 8000], 3000))) for p in range(8000, len(a) - 8000, 8000)]; print(t); n = sum(1 for x, y in t if x > 1000); print("sonido bien" if n > len(t) * .85 and all(y < 60 for _, y in t) else "sonido mal", n, len(t))

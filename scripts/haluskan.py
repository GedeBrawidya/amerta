import re, shutil, sys

path = sys.argv[1]
s = open(path, encoding="utf-8").read()
missed = []

def sub(label, pattern, repl):
    global s
    s, n = re.subn(pattern, repl, s)
    print(f"{n:3d}  {label}")
    if not n:
        missed.append(label)

def lit(label, old, new):
    sub(label, re.escape(old), lambda _: new)

# 1. Ukuran penjor: cover disamakan dengan penutup
for side, sign in (("left", "-"), ("right", "-")):
    lit(f"penjor cover {side}",
        f"-{side}-24 z-15 h-[70%] max-h-[540px] min-h-[360px] sm:-{side}-20",
        f"-{side}-16 z-15 h-[58%] max-h-[460px] min-h-[300px] sm:-{side}-14")
# 2. Ukuran payung: satu ukuran di hero dan penutup
for side in ("left", "right"):
    lit(f"payung hero {side}", f"bottom-8 -{side}-4 z-20 h-[32vh] max-h-[245px] min-h-[185px]", f"bottom-6 -{side}-4 z-20 h-44")
    lit(f"payung penutup {side}", f"bottom-6 -{side}-5 z-18 h-[26vh] max-h-[210px] min-h-[155px]", f"bottom-6 -{side}-4 z-18 h-44")

# 3. Ayunan lebih kecil dan lambat
sub("ayunan", r"rotate: \[(-?)1\.\d, -?1\.\d, -?1\.\d\]",
    lambda m: "rotate: [-0.7, 0.7, -0.7]" if m[1] else "rotate: [0.7, -0.7, 0.7]")
sub("tempo ayunan", r"duration: 5\.[25],(\s+repeat: Infinity)", r"duration: 8,\1")

# 4. Buang denyut, naik-turun, dan putaran
sub("animasi berulang", r"\s+animate=\{\s*prefersReducedMotion\s*\?\s*undefined\s*\:\s*\{\s*(?:scale:|y:|rotate: -?360)[^{}]*\}\s*\}\s*transition=\{\{[^{}]*Infinity[^{}]*\}\}", "")
lit("lingkaran berkedip", "animate-pulse ", "")

# 5. Animasi masuk hanya sekali, tidak diulang tiap scroll
lit("sekali saja", "once: false", "once: true")

# 6. Parallax yang bertabrakan dengan animasi masuk
sub("parallax", r"\n\s*style=\{\{ (?:x: payung(?:Left|Right)Shift|y: heroBgParallax) \}\}", "")
sub("variabel parallax", r"\n  const (?:heroBgParallax|payungLeftShift|payungRightShift) = useTransform\([^;]*;", "")
lit("import parallax", "\n  useTransform,", "")

# 7. Transisi buka undangan
sub("efek blur", r',\s*filter: "blur\([\d.]+px\)"', "")
lit("judul tidak melebar", '"0.26em"', '"0.06em"')
lit("zoom gapura", "scale: 1.85", "scale: 1.3")
lit("tempo gapura", "duration: 1.2, ease: EASE_BALI", "duration: 1.6, ease: EASE_BALI")
lit("jeda pudar", "delay: 0.45, duration: 0.75", "delay: 0.8, duration: 0.8")
lit("waktu buka", "prefersReducedMotion ? 0 : 1200", "prefersReducedMotion ? 0 : 1600")

# 8. Gulir otomatis
lit("langkah gulir", 'top: 0.75, behavior: "auto"', 'top: 1, behavior: "instant"')
lit("interval gulir", "}, 30);", "}, 40);")

# 9. Ikon tombol jadi teks
sub("ikon menu", r"\{navOpen \? \(\s*<X [^>]*/>\s*\) : \(\s*<Menu [^>]*/>\s*\)\}", '{navOpen ? "×" : "Menu"}')
sub("ikon musik", r"\{playing \? \(\s*<Pause [^>]*/>\s*\) : \(\s*<Play [^>]*/>\s*\)\}", '{playing ? "Jeda" : "Musik"}')
sub("import ikon", r"\n  (?:Menu|Pause|Play),", "")
lit("lebar tombol menu", "h-10 w-10 items-center justify-center rounded-full border border-[#C2954E] bg-[#FFFBF5]/95", "h-10 items-center justify-center rounded-full border border-[#C2954E] px-4 text-xs bg-[#FFFBF5]/95")
lit("lebar tombol musik", "h-11 w-11 items-center justify-center", "h-10 items-center justify-center px-4 text-xs")

shutil.copy(path, path + ".bak")
open(path, "w", encoding="utf-8").write(s)
print("\nSelesai. Cadangan:", path + ".bak")
if missed:
    print("Tidak ditemukan:", ", ".join(missed))

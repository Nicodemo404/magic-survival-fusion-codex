"""Build assets/og-banner.png (1200x630 link preview) in the Calm Grimoire style.

Counts come from the data files, so the banner never claims a stale number. No tiers or rankings.
Usage: python scripts/make_og_banner.py
"""
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

CODE = Path(__file__).resolve().parent.parent
OUT = CODE / "assets" / "og-banner.png"
FONTS = Path("C:/Windows/Fonts")

BG, SURFACE, BORDER = (0, 0, 0), (19, 19, 23), (38, 38, 42)
GOLD, GOLD_DIM, TEXT, MUTED = (216, 199, 142), (120, 110, 80), (228, 225, 216), (142, 139, 130)


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


def load(name):
    return json.loads((CODE / "data" / name).read_text(encoding="utf-8"))


combos = load("combinations_v09941.json")["combinations"]
arts = load("artifacts_v09941.json")
classes = load("classes_subjects_v09941.json")
n_combo = len(combos)
n_art = len(arts["artifacts"])
n_cls = len(classes["classes"])

W, H = 1200, 630
img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)

# soft gold glow behind the emblem
glow = Image.new("L", (W, H), 0)
ImageDraw.Draw(glow).ellipse((60, 95, 500, 535), fill=70)
glow = glow.filter(ImageFilter.GaussianBlur(70))
img.paste(Image.new("RGB", (W, H), (60, 52, 30)), (0, 0), glow)
d = ImageDraw.Draw(img)

# heptagram emblem (same shape as the app icon)
cx, cy, r = 280, 315, 175
d.ellipse((cx - r - 14, cy - r - 14, cx + r + 14, cy + r + 14), outline=GOLD_DIM, width=2)
d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=GOLD, width=3)
pts = [(cx + r * math.sin(2 * math.pi * k / 7), cy - r * math.cos(2 * math.pi * k / 7)) for k in range(7)]
star = [pts[(k * 3) % 7] for k in range(8)]
d.line(star, fill=GOLD, width=3, joint="curve")
for x, y in pts:
    d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=GOLD)

# combination thumbnails around the emblem's base
picks = ["overmind", "deus_ex_machina", "gate_of_creation", "perpetual_engine"]
thumbs = [c["id"] for c in combos if c["id"] in picks]
for i, cid in enumerate(thumbs):
    t = Image.open(CODE / "assets" / "thumbs" / f"{cid}.webp").convert("RGB").resize((64, 64), Image.LANCZOS)
    x = cx - 2 * 72 + 4 + i * 72
    y = cy + r + 30
    if y + 64 > H - 20:
        break
    img.paste(t, (x, y))
    d.rectangle((x - 1, y - 1, x + 64, y + 64), outline=GOLD_DIM, width=1)

# frame
d.rectangle((14, 14, W - 15, H - 15), outline=BORDER, width=2)

# text block
x0 = 560
d.text((x0, 150), "MAGIC SURVIVAL", font=font("georgiab.ttf", 58), fill=GOLD)
d.text((x0, 225), "FUSION CODEX  \u00b7  v0.9941", font=font("consola.ttf", 26), fill=TEXT)

chips = [f"{n_combo} COMBINATIONS", f"{n_art} ARTIFACTS", f"{n_cls} CLASSES", "BUILD PLANNER", "OFFLINE PWA"]
cf = font("consolab.ttf", 17)
x, y = x0, 290
for label in chips:
    w = d.textlength(label, font=cf) + 28
    if x + w > W - 50:
        x, y = x0, y + 46
    d.rounded_rectangle((x, y, x + w, y + 34), radius=7, fill=SURFACE, outline=BORDER, width=1)
    d.text((x + 14, y + 7), label, font=cf, fill=GOLD)
    x += w + 10

bf = font("segoeui.ttf", 22)
lines = ["Every in-game combination card, recipe and number,",
         "plus artifacts, synergies, classes and ultimates.",
         "Objective game data. Works offline."]
for i, line in enumerate(lines):
    d.text((x0, 410 + i * 34), line, font=bf, fill=MUTED)

img.save(OUT, optimize=True)
print(f"{OUT.name}: {W}x{H}, {n_combo} combinations, {n_art} artifacts, {n_cls} classes, {OUT.stat().st_size} bytes")

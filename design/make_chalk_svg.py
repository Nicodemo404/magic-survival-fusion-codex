"""Static chalk-edge frames for Design D (9-slice border-image), replacing the live SVG filter.

Each file is a 60 x 60 black shape whose outline wobbles inside a thin band. The wobble repeats every 36 px
between the 12 px slices, so `border-image-repeat: round` tiles the edges with no visible seam.

  chalk-lg.svg  cards, tiles, sheets, panels (about 3 px of roughness)
  chalk-sm.svg  search field, small buttons (about 1.5 px)
  chalk-top.svg tab bar: only the top edge is rough, the rest is flush

Usage: python design/make_chalk_svg.py
Use:   border: 12px solid transparent; border-image: url(chalk-lg.svg) 12 fill / 12px round;
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent
N, S, P = 60, 12, 36  # canvas, slice, period of the repeating middle part


def wobble(seed, amp):
    rnd = random.Random(seed)
    waves = [(k, rnd.uniform(0.35, 1.0), rnd.uniform(0, 2 * math.pi)) for k in (1, 2, 3, 5, 7)]
    total = sum(a for _, a, _ in waves)

    def f(t):  # t along the side, 0..N; periodic with period P so the middle tiles seamlessly
        v = sum(a * math.sin(2 * math.pi * k * (t - S) / P + ph) for k, a, ph in waves) / total
        return amp * (0.5 + 0.5 * v)  # inset from the outer edge, 0..amp
    return f


def frame(amp_top, amp_side, seed):
    top, right, bottom, left = (wobble(seed + i, a) for i, a in enumerate((amp_top, amp_side, amp_side, amp_side)))
    corner = 2.2  # small rounded-off corner, also slightly rough
    pts = []
    for x in range(0, N + 1):
        pts.append((x, top(x) + max(0.0, corner - min(x, N - x)) * 0.6))
    for y in range(1, N + 1):
        pts.append((N - right(y) - max(0.0, corner - min(y, N - y)) * 0.6, y))
    for x in range(N - 1, -1, -1):
        pts.append((x, N - bottom(x) - max(0.0, corner - min(x, N - x)) * 0.6))
    for y in range(N - 1, 0, -1):
        pts.append((left(y) + max(0.0, corner - min(y, N - y)) * 0.6, y))
    d = "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + "Z"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{N}" height="{N}" viewBox="0 0 {N} {N}">'
            f'<path d="{d}" fill="#000"/></svg>\n')


def flush_top_only(amp, seed):
    top = wobble(seed, amp)
    pts = [(x, top(x)) for x in range(0, N + 1)] + [(N, N), (0, N)]
    d = "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts) + "Z"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{N}" height="{N}" viewBox="0 0 {N} {N}">'
            f'<path d="{d}" fill="#000"/></svg>\n')


files = {
    "chalk-lg.svg": frame(3.0, 3.0, 11),
    "chalk-sm.svg": frame(1.5, 1.5, 23),
    "chalk-top.svg": flush_top_only(3.0, 37),
}
for name, svg in files.items():
    (OUT / name).write_text(svg, encoding="utf-8")
    print(f"{name}: {len(svg.encode()) / 1024:.1f} KB")

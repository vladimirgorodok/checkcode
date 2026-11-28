#!/usr/bin/env python3
"""Генератор иконок CheckCode Pro: индиго-градиент, белая галочка и точки-коды."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(OUT, "android/app/src/main/res")

S = 1024  # достаточно для супер-семплинга

def diagonal_gradient(size, c1, c2, c3):
    y, x = np.mgrid[0:size, 0:size]
    t = (x + y) / (2 * (size - 1))
    t = t[..., None]
    c1 = np.array(c1, float); c2 = np.array(c2, float); c3 = np.array(c3, float)
    lo = t < 0.5
    tt = np.where(lo, t / 0.5, (t - 0.5) / 0.5)
    start = np.where(lo, c1, c2)
    end = np.where(lo, c2, c3)
    arr = start + (end - start) * tt
    return Image.fromarray(arr.astype(np.uint8), "RGB")

def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m

def draw_glyph(draw, size, scale=0.56):
    cx = cy = size / 2
    r = size * scale / 2
    ring_w = max(2, int(size * 0.028))
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 255, 255, 235), width=ring_w)
    w = max(3, int(size * 0.062))
    p1 = (cx - r * 0.50, cy - r * 0.10)
    p2 = (cx - r * 0.14, cy + r * 0.26)
    p3 = (cx + r * 0.54, cy - r * 0.46)
    draw.line([p1, p2], fill=(255, 255, 255, 255), width=w, joint="curve")
    draw.line([p2, p3], fill=(255, 255, 255, 255), width=w, joint="curve")
    for pt in (p1, p2, p3):
        draw.ellipse([pt[0] - w / 2, pt[1] - w / 2, pt[0] + w / 2, pt[1] + w / 2], fill=(255, 255, 255, 255))
    dot_r = size * 0.020
    gap = size * 0.078
    dy = cy + r * 0.58
    for i, dx in enumerate((-gap, 0, gap)):
        a = 255 if i == 1 else 160
        draw.ellipse([cx + dx - dot_r, dy - dot_r, cx + dx + dot_r, dy + dot_r], fill=(255, 255, 255, a))

def full_icon(size):
    base = diagonal_gradient(S, (79, 70, 229), (124, 58, 237), (168, 85, 247))
    mask = rounded_mask(S, int(S * 0.235))
    canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    canvas.paste(base, (0, 0), mask)
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-S * 0.2, -S * 0.45, S * 0.9, S * 0.35], fill=(255, 255, 255, 46))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.05))
    canvas = Image.alpha_composite(canvas, Image.composite(glow, Image.new("RGBA", (S, S), (0, 0, 0, 0)), mask))
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw_glyph(ImageDraw.Draw(layer), S)
    canvas = Image.alpha_composite(canvas, layer)
    return canvas.resize((size, size), Image.LANCZOS)

def foreground(size):
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw_glyph(ImageDraw.Draw(layer), S, scale=0.42)
    return layer.resize((size, size), Image.LANCZOS)

def splash_mark(size):
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw_glyph(ImageDraw.Draw(layer), S, scale=0.62)
    return layer.resize((size, size), Image.LANCZOS)

densities = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
fg = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}

icons = {p: full_icon(p) for p in set(list(densities.values()) + [512, 192, 64])}
fgs = {p: foreground(p) for p in fg.values()}

for d, px in densities.items():
    dpath = os.path.join(RES, f"mipmap-{d}")
    os.makedirs(dpath, exist_ok=True)
    icons[px].save(os.path.join(dpath, "ic_launcher.png"))
    icons[px].save(os.path.join(dpath, "ic_launcher_round.png"))
    fgs[fg[d]].save(os.path.join(dpath, "ic_launcher_foreground.png"))

os.makedirs(os.path.join(RES, "drawable-nodpi"), exist_ok=True)
splash_mark(512).save(os.path.join(RES, "drawable-nodpi", "splash_mark.png"))

webicons = os.path.join(OUT, "web/icons")
os.makedirs(webicons, exist_ok=True)
icons[512].save(os.path.join(webicons, "icon-512.png"))
icons[192].save(os.path.join(webicons, "icon-192.png"))
icons[64].save(os.path.join(webicons, "favicon.png"))
base = diagonal_gradient(S, (79, 70, 229), (124, 58, 237), (168, 85, 247))
layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
draw_glyph(ImageDraw.Draw(layer), S, scale=0.42)
Image.alpha_composite(base.convert("RGBA"), layer).resize((512, 512), Image.LANCZOS).save(
    os.path.join(webicons, "maskable-512.png"))
print("Иконки готовы")

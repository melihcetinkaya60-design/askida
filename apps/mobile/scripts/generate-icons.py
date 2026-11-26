#!/usr/bin/env python3
"""Askıda marka ikonlarını üretir (askı/hanger + kalp). Çalıştırma:
    python3 apps/mobile/scripts/generate-icons.py
Gerekli: Pillow. Çıktı: apps/mobile/assets/images/
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

BRAND = (232, 89, 12, 255)  # #E8590C
WHITE = (255, 255, 255, 255)
OUT = Path(__file__).resolve().parent.parent / "assets" / "images"
SS = 4  # süper örnekleme


def glyph(size, ratio, color):
    """size x size saydam tuvalde, ortalanmış askı glifi. ratio: glifin tuvale oranı."""
    S = size * SS
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    g = S * ratio  # glif kutusu kenarı
    ox = (S - g) / 2
    oy = (S - g) / 2 + 0.07 * g
    P = lambda x, y: (ox + x * g, oy + y * g)  # 0..1 koordinat
    w = g * 0.075  # çizgi kalınlığı

    def line(a, b):
        pa, pb = P(*a), P(*b)
        d.line([pa, pb], fill=color, width=round(w))
        for p in (pa, pb):
            d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=color)

    # Kanca: boyundan başlayıp sola-yukarı-sağa kıvrılan halka
    cx, cy, r = 0.5, 0.19, 0.075
    pc = P(cx, cy)
    d.arc([pc[0] - r * g, pc[1] - r * g, pc[0] + r * g, pc[1] + r * g], start=90, end=345, fill=color, width=round(w))
    ang = math.radians(345)
    ex, ey = pc[0] + r * g * math.cos(ang), pc[1] + r * g * math.sin(ang)
    d.ellipse([ex - w / 2, ey - w / 2, ex + w / 2, ey + w / 2], fill=color)
    line((0.5, cy + r), (0.5, 0.40))
    # Omuzlar ve taban
    line((0.5, 0.40), (0.08, 0.72))
    line((0.5, 0.40), (0.92, 0.72))
    line((0.08, 0.72), (0.92, 0.72))
    # Küçük kalp (noktası)
    hx, hy, hr = 0.5, 0.57, 0.06
    ph = P(hx, hy)
    rr = hr * g
    d.ellipse([ph[0] - 1.6 * rr, ph[1] - 1.1 * rr, ph[0], ph[1] + 0.5 * rr], fill=color)
    d.ellipse([ph[0], ph[1] - 1.1 * rr, ph[0] + 1.6 * rr, ph[1] + 0.5 * rr], fill=color)
    d.polygon([(ph[0] - 1.55 * rr, ph[1] - 0.15 * rr), (ph[0] + 1.55 * rr, ph[1] - 0.15 * rr), (ph[0], ph[1] + 1.7 * rr)], fill=color)
    return img.resize((size, size), Image.LANCZOS)


def save(img, name):
    img.save(OUT / name)
    print("yazıldı", name, img.size, img.mode)


# iOS/uygulama ikonu: opak, turuncu zemin, beyaz glif (iOS kendi köşe maskesini uygular)
icon = Image.new("RGB", (1024, 1024), BRAND[:3])
icon.paste(glyph(1024, 0.78, WHITE), (0, 0), glyph(1024, 0.78, WHITE))
save(icon, "icon.png")

# Android adaptive: 432 dp güvenli alan -> glif ~%45
save(Image.new("RGBA", (432, 432), BRAND), "android-icon-background.png")
save(glyph(432, 0.46, WHITE), "android-icon-foreground.png")
save(glyph(432, 0.46, (0, 0, 0, 255)), "android-icon-monochrome.png")

# Splash: şeffaf zemin üstünde beyaz glif (arka plan app.json'da #E8590C)
save(glyph(512, 0.9, WHITE), "splash-icon.png")

# Favicon
fav = Image.new("RGBA", (96, 96), BRAND)
gl = glyph(96, 0.72, WHITE)
fav.alpha_composite(gl)
save(fav, "favicon.png")

"""
Generates original, brand-coloured illustrations for BAM sample content and the
homepage "Explore BAM" tiles. No text in images (accessibility), no third-party assets.

    python3 scripts/generate-sample-images.py

Outputs:
  public/sample/<key>.jpg          1200x900 event/news illustrations
  public/brand/explore/<key>.jpg   800x500 Explore BAM tile images
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

BRAND = (0, 173, 213)
NAVY = (11, 42, 63)
SEA = (0, 112, 140)
FOAM = (159, 227, 243)
SUN = (255, 200, 69)
CORAL = (232, 106, 51)
SAND = (255, 244, 220)
WHITE = (255, 255, 255)
PINK = (244, 143, 177)
GREEN = (46, 160, 110)

S = 2  # supersampling factor


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(w, h, top, bottom):
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=lerp(top, bottom, y / max(1, h - 1)))
    return im


def wave_poly(w, y, amp, length, phase=0.0, bottom=None):
    pts = []
    for x in range(0, w + 8, 8):
        pts.append((x, y + amp * math.sin((x / length) * 2 * math.pi + phase)))
    pts += [(w, bottom), (0, bottom)]
    return pts


def waves(d, w, h, base, colours, amp=18, length=420):
    for i, c in enumerate(colours):
        y = base + i * (h - base) / (len(colours) + 0.5)
        d.polygon(wave_poly(w, y, amp * (1 - i * 0.15), length * (1 + i * 0.2), phase=i * 1.7, bottom=h), fill=c)


def sun(d, cx, cy, r, colour=SUN, rays=True):
    if rays:
        for k in range(12):
            a = k * math.pi / 6
            d.line([(cx + math.cos(a) * r * 1.25, cy + math.sin(a) * r * 1.25), (cx + math.cos(a) * r * 1.6, cy + math.sin(a) * r * 1.6)], fill=colour, width=int(r * 0.12))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=colour)


def gull(d, x, y, s, colour=WHITE, width=None):
    width = width or max(2, int(s * 0.18))
    d.arc([x - s, y - s * 0.5, x, y + s * 0.5], 200, 340, fill=colour, width=width)
    d.arc([x, y - s * 0.5, x + s, y + s * 0.5], 200, 340, fill=colour, width=width)


def note(d, x, y, s, colour):
    d.ellipse([x - s * 0.55, y - s * 0.38, x + s * 0.55, y + s * 0.38], fill=colour)
    d.rectangle([x + s * 0.42, y - s * 2.2, x + s * 0.58, y], fill=colour)
    d.polygon([(x + s * 0.58, y - s * 2.2), (x + s * 1.3, y - s * 1.7), (x + s * 1.3, y - s * 1.35), (x + s * 0.58, y - s * 1.8)], fill=colour)


def person(d, x, base, h, colour, head=None):
    head = head or colour
    r = h * 0.16
    d.ellipse([x - r, base - h, x + r, base - h + 2 * r], fill=head)
    d.pieslice([x - h * 0.32, base - h + 2.2 * r, x + h * 0.32, base + h * 0.55], 180, 360, fill=colour)


def pier(d, w, y, colour):
    d.rectangle([w * 0.05, y, w * 0.78, y + 14 * S], fill=colour)
    for x in range(int(w * 0.08), int(w * 0.78), int(46 * S)):
        d.rectangle([x, y, x + 8 * S, y + 90 * S], fill=colour)
    # pavilion
    px = w * 0.62
    d.rectangle([px, y - 70 * S, px + 150 * S, y], fill=colour)
    d.polygon([(px - 12 * S, y - 70 * S), (px + 75 * S, y - 130 * S), (px + 162 * S, y - 70 * S)], fill=colour)
    d.ellipse([px + 63 * S, y - 150 * S, px + 87 * S, y - 126 * S], fill=colour)


def finish(im, w, h, path, blur=0):
    im = im.resize((w, h), Image.LANCZOS)
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, quality=86, optimize=True, progressive=True)


# ---------------- scenes ----------------
def scene_jazz(W, H):
    im = gradient(W, H, (8, 24, 46), (20, 70, 110)); d = ImageDraw.Draw(im)
    rnd = random.Random(1)
    for _ in range(60):
        x, y, r = rnd.randint(0, W), rnd.randint(0, int(H * 0.5)), rnd.choice([2, 3, 4]) * S
        d.ellipse([x - r, y - r, x + r, y + r], fill=(230, 240, 255))
    sun(d, W * 0.82, H * 0.2, 60 * S, colour=(255, 236, 170), rays=False)
    pier(d, W, H * 0.55, (4, 16, 30))
    waves(d, W, H, H * 0.66, [(10, 60, 95), (8, 48, 78), NAVY], amp=12 * S)
    for i, (x, y) in enumerate([(0.18, 0.28), (0.3, 0.2), (0.42, 0.3)]):
        note(d, W * x, H * y, 26 * S, SUN if i % 2 == 0 else FOAM)
    return im


def scene_openmic(W, H):
    im = gradient(W, H, (40, 20, 50), (15, 10, 25)); d = ImageDraw.Draw(im)
    d.polygon([(W * 0.5, 0), (W * 0.22, H), (W * 0.78, H)], fill=(90, 60, 70))
    d.polygon([(W * 0.5, 0), (W * 0.32, H), (W * 0.68, H)], fill=(130, 90, 80))
    d.rectangle([0, H * 0.82, W, H], fill=(60, 35, 30))
    # mic stand
    d.rectangle([W * 0.5 - 5 * S, H * 0.38, W * 0.5 + 5 * S, H * 0.82], fill=(20, 20, 24))
    d.ellipse([W * 0.5 - 70 * S, H * 0.8, W * 0.5 + 70 * S, H * 0.84], fill=(20, 20, 24))
    d.rounded_rectangle([W * 0.5 - 24 * S, H * 0.25, W * 0.5 + 24 * S, H * 0.4], radius=24 * S, fill=(200, 200, 210))
    for i in range(6):
        d.line([(W * 0.5 - 24 * S, H * 0.27 + i * 12 * S), (W * 0.5 + 24 * S, H * 0.27 + i * 12 * S)], fill=(140, 140, 150), width=2 * S)
    for x, y, c in [(0.25, 0.3, SUN), (0.75, 0.22, PINK), (0.8, 0.5, FOAM), (0.2, 0.55, CORAL)]:
        note(d, W * x, H * y, 22 * S, c)
    return im


def scene_choir(W, H):
    im = gradient(W, H, (255, 236, 200), (255, 214, 170)); d = ImageDraw.Draw(im)
    d.rectangle([0, H * 0.72, W, H], fill=(190, 120, 80))
    cols = [NAVY, SEA, CORAL, GREEN, BRAND, (120, 70, 140)]
    for row, base in enumerate([H * 0.62, H * 0.8]):
        n = 7 if row == 0 else 6
        for i in range(n):
            x = W * (0.1 + i * (0.8 / (n - 1))) + (0 if row == 0 else W * 0.065)
            person(d, x, base, 150 * S, cols[(i + row * 2) % len(cols)], head=(120, 80, 60) if (i + row) % 3 == 0 else (230, 180, 150))
    for x, y, c in [(0.2, 0.15, NAVY), (0.45, 0.1, CORAL), (0.7, 0.16, SEA)]:
        note(d, W * x, H * y, 24 * S, c)
    return im


def scene_heritage(W, H, dusk=False):
    top, bottom = ((255, 214, 170), (255, 240, 210)) if not dusk else ((120, 90, 140), (250, 180, 140))
    im = gradient(W, H, top, bottom); d = ImageDraw.Draw(im)
    sun(d, W * 0.8, H * 0.25, 55 * S, colour=SUN if not dusk else (255, 170, 110))
    # terrace of seafront buildings
    cols = [(230, 200, 160), (200, 220, 230), (240, 210, 190), (210, 230, 200), (235, 220, 170)]
    x = W * 0.02
    rnd = random.Random(3)
    while x < W * 0.7:
        bw = rnd.randint(90, 140) * S; bh = rnd.randint(170, 260) * S
        c = cols[rnd.randint(0, len(cols) - 1)]
        d.rectangle([x, H * 0.62 - bh, x + bw, H * 0.62], fill=c, outline=(120, 90, 70), width=2 * S)
        d.polygon([(x - 6 * S, H * 0.62 - bh), (x + bw / 2, H * 0.62 - bh - 50 * S), (x + bw + 6 * S, H * 0.62 - bh)], fill=(150, 90, 70))
        for wy in range(int(H * 0.62 - bh + 25 * S), int(H * 0.62 - 30 * S), int(55 * S)):
            for wx in (x + bw * 0.2, x + bw * 0.6):
                d.rectangle([wx, wy, wx + bw * 0.2, wy + 30 * S], fill=(90, 110, 130))
        x += bw + 4 * S
    d.rectangle([0, H * 0.62, W, H * 0.7], fill=(235, 215, 170))
    waves(d, W, H, H * 0.72, [BRAND, SEA, NAVY], amp=10 * S)
    for gx, gy in [(0.78, 0.45), (0.86, 0.4)]:
        gull(d, W * gx, H * gy, 22 * S, colour=NAVY)
    return im


def scene_exhibition(W, H):
    im = Image.new('RGB', (W, H), (245, 240, 232)); d = ImageDraw.Draw(im)
    d.rectangle([0, H * 0.8, W, H], fill=(190, 150, 110))
    frames = [(0.08, 0.18, 0.3, 0.5), (0.36, 0.12, 0.64, 0.6), (0.7, 0.2, 0.92, 0.48)]
    palettes = [(BRAND, SEA), (SUN, CORAL), (FOAM, BRAND)]
    for (x0, y0, x1, y1), (a, b) in zip(frames, palettes):
        X0, Y0, X1, Y1 = W * x0, H * y0, W * x1, H * y1
        d.rectangle([X0 - 14 * S, Y0 - 14 * S, X1 + 14 * S, Y1 + 14 * S], fill=(60, 45, 35))
        inner = gradient(int(X1 - X0), int(Y1 - Y0), a, (255, 250, 240))
        di = ImageDraw.Draw(inner)
        iw, ih = inner.size
        waves(di, iw, ih, ih * 0.6, [a, b, NAVY], amp=8 * S, length=200 * S)
        sun(di, iw * 0.72, ih * 0.3, ih * 0.1, colour=SUN, rays=False)
        im.paste(inner, (int(X0), int(Y0)))
        d.line([(X0 + (X1 - X0) / 2, Y0 - 14 * S), (X0 + (X1 - X0) / 2, 0)], fill=(90, 80, 70), width=2 * S)
    # visitors
    person(d, W * 0.28, H * 0.95, 190 * S, NAVY, head=(230, 180, 150))
    person(d, W * 0.72, H * 0.97, 170 * S, CORAL, head=(120, 80, 60))
    return im


def scene_theatre(W, H):
    im = gradient(W, H, (20, 30, 60), (10, 15, 30)); d = ImageDraw.Draw(im)
    # lighthouse + beam
    d.polygon([(W * 0.5, H * 0.3), (W * 1.1, H * 0.05), (W * 1.1, H * 0.45)], fill=(255, 236, 170))
    d.polygon([(W * 0.44, H * 0.8), (W * 0.47, H * 0.35), (W * 0.53, H * 0.35), (W * 0.56, H * 0.8)], fill=WHITE)
    for k in range(3):
        y = H * (0.45 + k * 0.12)
        d.polygon([(W * (0.465 - k * 0.01), y), (W * (0.535 + k * 0.01), y), (W * (0.54 + k * 0.01), y + H * 0.05), (W * (0.46 - k * 0.01), y + H * 0.05)], fill=CORAL)
    d.rectangle([W * 0.46, H * 0.28, W * 0.54, H * 0.35], fill=SUN)
    d.polygon([(W * 0.45, H * 0.28), (W * 0.5, H * 0.22), (W * 0.55, H * 0.28)], fill=CORAL)
    d.rectangle([0, H * 0.8, W, H], fill=(70, 40, 30))
    # curtains
    for side in (0, 1):
        for i in range(6):
            x = (i * W * 0.035) if side == 0 else (W - (i + 1) * W * 0.035)
            d.rectangle([x, 0, x + W * 0.035, H * 0.9 - i * 8 * S], fill=(170, 30, 50) if i % 2 == 0 else (140, 20, 40))
    d.rectangle([0, 0, W, H * 0.08], fill=(140, 20, 40))
    return im


def scene_familyart(W, H):
    im = Image.new('RGB', (W, H), SAND); d = ImageDraw.Draw(im)
    rnd = random.Random(7)
    for c in [BRAND, SUN, CORAL, PINK, GREEN, FOAM, SEA]:
        for _ in range(3):
            x, y, r = rnd.randint(0, W), rnd.randint(0, H), rnd.randint(40, 110) * S
            d.ellipse([x - r, y - r * 0.8, x + r, y + r * 0.8], fill=c)
    # palette
    px, py = W * 0.5, H * 0.55
    d.ellipse([px - 260 * S, py - 170 * S, px + 260 * S, py + 170 * S], fill=(222, 184, 135), outline=(150, 110, 70), width=5 * S)
    d.ellipse([px + 110 * S, py + 40 * S, px + 180 * S, py + 100 * S], fill=SAND)
    for i, c in enumerate([CORAL, SUN, GREEN, BRAND, NAVY, PINK]):
        a = math.pi * (1.05 + i * 0.16)
        d.ellipse([px + math.cos(a) * 170 * S - 34 * S, py + math.sin(a) * 100 * S - 26 * S, px + math.cos(a) * 170 * S + 34 * S, py + math.sin(a) * 100 * S + 26 * S], fill=c)
    # brush
    d.line([(W * 0.72, H * 0.12), (W * 0.52, H * 0.45)], fill=(150, 100, 60), width=18 * S)
    d.polygon([(W * 0.52, H * 0.45), (W * 0.49, H * 0.52), (W * 0.55, H * 0.47)], fill=NAVY)
    return im


def scene_folk(W, H):
    im = gradient(W, H, (60, 35, 25), (120, 70, 40)); d = ImageDraw.Draw(im)
    d.rectangle([0, H * 0.75, W, H], fill=(80, 45, 30))
    for x in range(0, W, int(120 * S)):
        d.rectangle([x, H * 0.75, x + 4 * S, H], fill=(60, 35, 20))
    # fairy lights
    for i in range(18):
        x = W * (i / 17); y = H * 0.1 + math.sin(i / 17 * math.pi) * H * 0.08
        d.ellipse([x - 9 * S, y - 9 * S, x + 9 * S, y + 9 * S], fill=[SUN, CORAL, FOAM][i % 3])
    # guitar
    gx, gy = W * 0.45, H * 0.62
    body = (210, 140, 70)
    d.ellipse([gx - 150 * S, gy - 60 * S, gx + 150 * S, gy + 200 * S], fill=body)
    d.ellipse([gx - 115 * S, gy - 170 * S, gx + 115 * S, gy + 40 * S], fill=body)
    d.ellipse([gx - 40 * S, gy - 20 * S, gx + 40 * S, gy + 60 * S], fill=(40, 25, 15))
    d.rectangle([gx - 18 * S, gy - 470 * S, gx + 18 * S, gy - 60 * S], fill=(90, 55, 30))
    d.rectangle([gx - 28 * S, gy - 520 * S, gx + 28 * S, gy - 460 * S], fill=(60, 35, 20))
    for i in range(-2, 3):
        d.line([(gx + i * 6 * S, gy - 470 * S), (gx + i * 6 * S, gy + 120 * S)], fill=(230, 230, 230), width=S)
    # pint glasses
    for x, h in [(0.75, 160), (0.82, 140)]:
        d.rectangle([W * x, H * 0.75 - h * S, W * x + 60 * S, H * 0.75], fill=(180, 100, 30))
        d.rectangle([W * x, H * 0.75 - h * S, W * x + 60 * S, H * 0.75 - (h - 25) * S], fill=(250, 240, 220))
    return im


def scene_brass(W, H):
    im = gradient(W, H, (140, 210, 240), (225, 245, 250)); d = ImageDraw.Draw(im)
    sun(d, W * 0.15, H * 0.18, 55 * S)
    d.rectangle([0, H * 0.7, W, H], fill=(110, 180, 90))
    for i in range(5):
        cx = W * (0.08 + i * 0.22); d.ellipse([cx - 90 * S, H * 0.6, cx + 90 * S, H * 0.74], fill=(70, 140, 70))
    # bandstand
    bx, by = W * 0.55, H * 0.72
    d.rectangle([bx - 220 * S, by - 30 * S, bx + 220 * S, by], fill=WHITE)
    for k in range(6):
        x = bx - 200 * S + k * 80 * S
        d.rectangle([x, by - 230 * S, x + 10 * S, by - 30 * S], fill=WHITE)
    d.polygon([(bx - 250 * S, by - 230 * S), (bx, by - 360 * S), (bx + 250 * S, by - 230 * S)], fill=CORAL)
    d.rectangle([bx - 250 * S, by - 240 * S, bx + 250 * S, by - 225 * S], fill=WHITE)
    d.ellipse([bx - 14 * S, by - 385 * S, bx + 14 * S, by - 357 * S], fill=SUN)
    for i in range(4):
        person(d, bx - 150 * S + i * 100 * S, by - 30 * S, 120 * S, NAVY, head=(230, 180, 150))
        d.ellipse([bx - 130 * S + i * 100 * S, by - 110 * S, bx - 100 * S + i * 100 * S, by - 80 * S], fill=SUN)
    for x, y in [(0.12, 0.45), (0.85, 0.3), (0.9, 0.5)]:
        note(d, W * x, H * y, 22 * S, NAVY)
    return im


def scene_jam(W, H):
    im = gradient(W, H, (12, 40, 60), (6, 20, 32)); d = ImageDraw.Draw(im)
    ky = H * 0.62
    kw = W / 22
    for i in range(22):
        d.rectangle([i * kw + S, ky, (i + 1) * kw - S, H], fill=WHITE)
    for i in range(22):
        if i % 7 in (0, 1, 3, 4, 5):
            d.rectangle([i * kw + kw * 0.65, ky, i * kw + kw * 1.35, ky + (H - ky) * 0.6], fill=(10, 10, 12))
    for x, y, c in [(0.15, 0.3, SUN), (0.3, 0.18, BRAND), (0.5, 0.32, CORAL), (0.68, 0.16, FOAM), (0.85, 0.3, PINK)]:
        note(d, W * x, H * y, 26 * S, c)
    return im


def scene_talk(W, H):
    return scene_heritage(W, H, dusk=True)


def scene_welcome(W, H):
    im = gradient(W, H, (0, 173, 213), (120, 220, 240)); d = ImageDraw.Draw(im)
    sun(d, W * 0.78, H * 0.25, 70 * S)
    waves(d, W, H, H * 0.6, [FOAM, WHITE, SAND], amp=16 * S)
    for gx, gy in [(0.3, 0.25), (0.4, 0.18), (0.48, 0.3)]:
        gull(d, W * gx, H * gy, 30 * S, colour=NAVY)
    return im


def scene_venue(W, H):
    im = gradient(W, H, (200, 235, 245), (255, 250, 240)); d = ImageDraw.Draw(im)
    d.rectangle([0, H * 0.78, W, H], fill=(230, 215, 190))
    bx0, bx1 = W * 0.2, W * 0.8
    d.rectangle([bx0, H * 0.35, bx1, H * 0.78], fill=WHITE, outline=NAVY, width=4 * S)
    d.polygon([(bx0 - 20 * S, H * 0.35), (W * 0.5, H * 0.12), (bx1 + 20 * S, H * 0.35)], fill=BRAND)
    for i in range(5):
        x = bx0 + (bx1 - bx0) * (0.08 + i * 0.2)
        d.rectangle([x, H * 0.45, x + (bx1 - bx0) * 0.1, H * 0.62], fill=(255, 220, 120), outline=NAVY, width=3 * S)
    d.rounded_rectangle([W * 0.45, H * 0.62, W * 0.55, H * 0.78], radius=30 * S, fill=NAVY)
    # map pin
    px, py = W * 0.84, H * 0.22
    d.ellipse([px - 55 * S, py - 55 * S, px + 55 * S, py + 55 * S], fill=CORAL)
    d.polygon([(px - 45 * S, py + 25 * S), (px, py + 120 * S), (px + 45 * S, py + 25 * S)], fill=CORAL)
    d.ellipse([px - 20 * S, py - 20 * S, px + 20 * S, py + 20 * S], fill=WHITE)
    return im


def scene_orgs(W, H):
    im = gradient(W, H, (255, 236, 200), (255, 250, 235)); d = ImageDraw.Draw(im)
    waves(d, W, H, H * 0.8, [BRAND, SEA], amp=10 * S)
    cols = [NAVY, CORAL, BRAND, GREEN, SEA, PINK, (120, 70, 140)]
    heads = [(230, 180, 150), (120, 80, 60), (200, 150, 110)]
    for i in range(7):
        person(d, W * (0.12 + i * 0.127), H * 0.82, (210 if i % 2 else 180) * S, cols[i], head=heads[i % 3])
    return im


def scene_membership(W, H):
    im = gradient(W, H, (0, 173, 213), (80, 205, 235)); d = ImageDraw.Draw(im)
    cx, cy, r = W * 0.5, H * 0.46, 150 * S
    d.ellipse([cx - r * 1.35, cy - r * 1.35, cx + r * 1.35, cy + r * 1.35], fill=(255, 255, 255))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SUN)
    # heart
    hs = 70 * S
    d.ellipse([cx - hs, cy - hs * 0.8, cx, cy + hs * 0.2], fill=CORAL)
    d.ellipse([cx, cy - hs * 0.8, cx + hs, cy + hs * 0.2], fill=CORAL)
    d.polygon([(cx - hs * 0.98, cy - hs * 0.15), (cx, cy + hs * 1.05), (cx + hs * 0.98, cy - hs * 0.15)], fill=CORAL)
    d.polygon([(cx - r * 0.7, cy + r * 1.1), (cx - r * 0.35, cy + r * 1.1), (cx - r * 0.5, cy + r * 1.8)], fill=NAVY)
    d.polygon([(cx + r * 0.7, cy + r * 1.1), (cx + r * 0.35, cy + r * 1.1), (cx + r * 0.5, cy + r * 1.8)], fill=NAVY)
    for gx, gy in [(0.15, 0.25), (0.82, 0.2), (0.88, 0.7)]:
        gull(d, W * gx, H * gy, 26 * S, colour=WHITE)
    return im


def scene_news(W, H):
    im = gradient(W, H, (230, 246, 250), (255, 250, 240)); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = W * 0.22, H * 0.14, W * 0.78, H * 0.88
    d.rectangle([x0 + 16 * S, y0 + 16 * S, x1 + 16 * S, y1 + 16 * S], fill=(200, 215, 220))
    d.rectangle([x0, y0, x1, y1], fill=WHITE, outline=NAVY, width=4 * S)
    d.rectangle([x0 + 30 * S, y0 + 30 * S, x1 - 30 * S, y0 + 80 * S], fill=NAVY)
    pic = [x0 + 30 * S, y0 + 110 * S, x0 + (x1 - x0) * 0.55, y1 - 40 * S]
    inner = gradient(int(pic[2] - pic[0]), int(pic[3] - pic[1]), BRAND, (200, 240, 250))
    di = ImageDraw.Draw(inner); iw, ih = inner.size
    waves(di, iw, ih, ih * 0.6, [SEA, NAVY], amp=8 * S, length=180 * S)
    sun(di, iw * 0.7, ih * 0.28, ih * 0.1, rays=False)
    im.paste(inner, (int(pic[0]), int(pic[1])))
    for i in range(9):
        y = y0 + 120 * S + i * 36 * S
        if y > y1 - 50 * S:
            break
        d.rectangle([pic[2] + 24 * S, y, x1 - 30 * S - (60 * S if i % 3 == 2 else 0), y + 12 * S], fill=(170, 185, 195))
    return im


def scene_contact(W, H):
    im = gradient(W, H, (150, 215, 240), (235, 248, 252)); d = ImageDraw.Draw(im)
    sun(d, W * 0.82, H * 0.2, 55 * S)
    waves(d, W, H, H * 0.68, [BRAND, SEA, NAVY], amp=12 * S)
    d.rectangle([0, H * 0.62, W, H * 0.7], fill=(235, 215, 170))
    # postbox
    px, py = W * 0.36, H * 0.66
    d.rounded_rectangle([px - 80 * S, py - 330 * S, px + 80 * S, py], radius=30 * S, fill=(200, 40, 45))
    d.pieslice([px - 80 * S, py - 400 * S, px + 80 * S, py - 260 * S], 180, 360, fill=(200, 40, 45))
    d.rectangle([px - 95 * S, py - 335 * S, px + 95 * S, py - 315 * S], fill=(160, 25, 30))
    d.rounded_rectangle([px - 50 * S, py - 280 * S, px + 50 * S, py - 262 * S], radius=6 * S, fill=(40, 20, 20))
    d.rectangle([px - 95 * S, py - 12 * S, px + 95 * S, py + 8 * S], fill=(160, 25, 30))
    d.ellipse([px - 26 * S, py - 230 * S, px + 26 * S, py - 178 * S], fill=SUN)
    # flying letters
    for (x, y, a) in [(0.6, 0.3, -12), (0.72, 0.42, 8), (0.5, 0.18, 4)]:
        env = Image.new('RGBA', (int(150 * S), int(100 * S)), (0, 0, 0, 0)); de = ImageDraw.Draw(env)
        de.rectangle([0, 0, 150 * S - 1, 100 * S - 1], fill=WHITE, outline=NAVY, width=3 * S)
        de.line([(0, 0), (75 * S, 55 * S), (150 * S, 0)], fill=NAVY, width=3 * S)
        env = env.rotate(a, expand=True, resample=Image.BICUBIC)
        im.paste(env, (int(W * x), int(H * y)), env)
    for gx, gy in [(0.2, 0.2), (0.28, 0.14)]:
        gull(d, W * gx, H * gy, 24 * S, colour=NAVY)
    return im


EVENT_SCENES = {
    'jazz-pier': scene_jazz, 'open-mic': scene_openmic, 'choir': scene_choir, 'heritage-walk': scene_heritage,
    'exhibition': scene_exhibition, 'theatre': scene_theatre, 'family-art': scene_familyart, 'folk': scene_folk,
    'brass': scene_brass, 'talk': scene_talk, 'jam': scene_jam, 'welcome': scene_welcome, 'venue': scene_venue,
}
EXPLORE_SCENES = {
    'whats-on': scene_jazz, 'venues': scene_venue, 'organisations': scene_orgs, 'membership': scene_membership, 'news': scene_news,
    'contact': scene_contact, 'about': scene_welcome,
}

if __name__ == '__main__':
    root = os.path.join(os.path.dirname(__file__), '..', 'public')
    for key, fn in EVENT_SCENES.items():
        finish(fn(1200 * S, 900 * S), 1200, 900, os.path.join(root, 'sample', f'{key}.jpg'))
    for key, fn in EXPLORE_SCENES.items():
        finish(fn(1200 * S, 750 * S), 800, 500, os.path.join(root, 'brand', 'explore', f'{key}.jpg'))
    print('done')

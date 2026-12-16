#!/usr/bin/env python3
"""Reel: "Hitler painter banna chahta tha" (graphics standard v2). Run from this folder:
   python3 scenes.py --stills 3 10 ...   |   python3 scenes.py reel_video_only.mp4"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'engine'))
import cairo
from v2 import *
from v2 import R

DUR = 69.2
CUTS = [2.3, 7.4, 14.0, 19.2, 23.9, 31.2, 36.2, 38.9, 42.1, 46.7, 50.8, 53.9, 58.4, 65.8]
CUT_KIND = {14.0: 'zoom', 36.2: 'drop', 38.9: 'zoom', 42.1: 'zoom', 53.9: 'drop', 65.8: 'zoom'}
MOODS = [(0, 'gold'), (2.3, 'warm'), (7.4, 'warm'), (18.1, 'cold'), (23.9, 'warm'), (31.2, 'cold'),
         (38.9, 'mono'), (42.1, 'dark'), (46.7, 'ember'), (50.8, 'dark'), (53.9, 'dark'), (58.4, 'warm'), (61.7, 'neutral'), (65.8, 'neutral')]
RED = (0.86, 0.16, 0.16)
GRADES['ember'] = ((1.0, 0.45, 0.25), 0.25, 0.25)
GOLD = (1.0, 0.80, 0.30)

def camz(ctx, z, fx=CW / 2, fy=CH / 2):
    ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy)

def shake(ctx, t, t0, dur=0.5, amp=14):
    if t0 <= t < t0 + dur:
        k = 1 - (t - t0) / dur
        ctx.translate(amp * k * math.sin(t * 90), amp * k * math.cos(t * 77))

# ---------------------------------------------------------------- props
def easel(ctx, x, y, s=1.0, paint=None, t=0):
    line(ctx, [(x - 70 * s, y + 260 * s), (x, y - 40 * s)], 9 * s, col=(0.45, 0.30, 0.18))
    line(ctx, [(x + 70 * s, y + 260 * s), (x, y - 40 * s)], 9 * s, col=(0.45, 0.30, 0.18))
    line(ctx, [(x, y + 260 * s), (x, y - 40 * s)], 7 * s, col=(0.40, 0.27, 0.16))
    rrect(ctx, x - 120 * s, y - 20 * s, 240 * s, 170 * s, 6 * s); fs(ctx, WHITE, 8 * s)
    if paint:
        ctx.save(); ctx.rectangle(x - 112 * s, y - 12 * s, 224 * s, 154 * s); ctx.clip()
        paint(ctx, x, y + 65 * s, s, t); ctx.restore()
    line(ctx, [(x - 130 * s, y + 152 * s), (x + 130 * s, y + 152 * s)], 9 * s, col=(0.45, 0.30, 0.18))

def landscape_paint(ctx, cx, cy, s, t, prog=1.0):
    vgrad(ctx, [(0, (0.6, 0.8, 0.98)), (1, (1.0, 0.9, 0.7))], cy - 80 * s, cy + 80 * s, cx - 120 * s, cx + 120 * s)
    circle(ctx, cx + 50 * s, cy - 30 * s, 18 * s, fill=GOLD, w=0)
    ctx.new_path(); ctx.move_to(cx - 120 * s, cy + 80 * s); ctx.line_to(cx - 50 * s, cy - 10 * s); ctx.line_to(cx, cy + 30 * s)
    ctx.line_to(cx + 60 * s, cy - 5 * s); ctx.line_to(cx + 120 * s, cy + 80 * s); ctx.close_path(); fs(ctx, (0.5, 0.72, 0.5), 0)
    if prog < 1:
        ctx.rectangle(cx - 120 * s + 240 * s * prog, cy - 80 * s, 240 * s, 160 * s); ctx.set_source_rgb(*WHITE); ctx.fill()

def hills(ctx, base, amp, col, off, seed, outline=0):
    ctx.new_path(); ctx.move_to(-300, CH + 300)
    for i in range(0, 15):
        x = -300 + i * 130 + off % 130
        y = base - amp * (0.5 + 0.5 * math.sin(i * 1.7 + seed))
        ctx.line_to(x, y)
    ctx.line_to(CW + 300, CH + 300); ctx.close_path(); fs(ctx, col, outline)

def skyline(ctx, base, off, col, seed, h=1.0, domes=True, snow=False):
    x = -300 + (off % 220)
    i = 0
    while x < CW + 300:
        w = 110 + hrand(i, seed) * 120; hh = (140 + hrand(i, seed + 1) * 260) * h
        ctx.rectangle(x, base - hh, w, hh + 600); ctx.set_source_rgb(*col); ctx.fill()
        if domes and hrand(i, seed + 2) > 0.6:
            ctx.new_path(); ctx.arc(x + w / 2, base - hh, w * 0.32, math.pi, 2 * math.pi); ctx.close_path(); ctx.fill()
            ctx.rectangle(x + w / 2 - 3, base - hh - w * 0.32 - 40, 6, 40); ctx.fill()
        elif hrand(i, seed + 3) > 0.75:
            ctx.new_path(); ctx.move_to(x + w * 0.3, base - hh); ctx.line_to(x + w / 2, base - hh - 120 * h); ctx.line_to(x + w * 0.7, base - hh)
            ctx.close_path(); ctx.fill()
        if snow:
            ctx.rectangle(x, base - hh - 6, w, 14); ctx.set_source_rgb(0.95, 0.96, 1.0); ctx.fill()
        for wy in range(int(base - hh + 30), int(base) - 20, 60):
            for wx in range(int(x + 18), int(x + w - 18), 34):
                if hrand(wx * 7 + wy, seed + 9) > 0.45:
                    ctx.rectangle(wx, wy, 14, 22); ctx.set_source_rgba(1, 0.85, 0.5, 0.35 if not snow else 0.6); ctx.fill()
        x += w + 8; i += 1

def academy(ctx, x, y, s=1.0):
    W_, H_ = 620 * s, 420 * s
    ctx.rectangle(x - W_ / 2, y - H_, W_, H_); fs(ctx, (0.93, 0.88, 0.78), 8)
    ctx.new_path(); ctx.move_to(x - W_ / 2 - 20, y - H_); ctx.line_to(x, y - H_ - 150 * s); ctx.line_to(x + W_ / 2 + 20, y - H_)
    ctx.close_path(); fs(ctx, (0.88, 0.82, 0.70), 8)
    for k in range(6):
        cx = x - W_ / 2 + 60 * s + k * (W_ - 120 * s) / 5
        rrect(ctx, cx - 18 * s, y - H_ + 70 * s, 36 * s, H_ - 120 * s, 6); fs(ctx, WHITE, 6)
    rrect(ctx, x - 55 * s, y - 190 * s, 110 * s, 190 * s, 10); fs(ctx, (0.45, 0.30, 0.20), 7)
    for k in range(3):
        ctx.rectangle(x - W_ / 2 - 20 - k * 20, y + k * 22, W_ + 40 + k * 40, 22); fs(ctx, (0.85, 0.80, 0.72), 5)
    ktext(ctx, 'AKADEMIE', int(46 * s), x, y - H_ + 36 * s, color=(80, 60, 40), font=ANTON)

def calendar(ctx, x, y, year, t, t0, flip_from=None):
    rrect(ctx, x - 170, y - 130, 340, 270, 18); fs(ctx, WHITE, 8)
    ctx.save(); rrect(ctx, x - 170, y - 130, 340, 70, 18); ctx.clip()
    ctx.rectangle(x - 170, y - 130, 340, 70); ctx.set_source_rgb(*RED); ctx.fill(); ctx.restore()
    for k in (-90, 90): circle(ctx, x + k, y - 135, 12, fill=INK, w=0)
    u = clamp((t - t0) / 0.35)
    if flip_from and u < 1:
        ktext(ctx, flip_from, 120, x, y + 45, color=(30, 30, 34), alpha=1 - u)
        ctx.save(); ctx.translate(x, y - 60); ctx.scale(1, 1 - u)
        rrect(ctx, -170, 0, 340, 200, 12); fs(ctx, (0.96, 0.96, 0.96), 6); ctx.restore()
    if u > 0 or not flip_from:
        ktext(ctx, year, 120, x, y + 45, color=(30, 30, 34), alpha=u if flip_from else 1)

def judge(ctx, x, y, t, hat=True, glasses=False, i=0):
    info = fig(ctx, (x, y), t + i, s=0.95, eyes='half', mouth='flat', hair=None, arms=((-30, 60), (30, -60)))
    hx, hy = info['head']
    if hat:
        ctx.rectangle(hx - 34, hy - 105, 68, 70); fs(ctx, INK, 0)
        ctx.rectangle(hx - 55, hy - 42, 110, 10); fs(ctx, INK, 0)
    if glasses:
        circle(ctx, hx - 14, hy - 2, 11, w=4); circle(ctx, hx + 16, hy - 2, 11, w=4)
    ctx.new_path(); ctx.move_to(hx - 26, hy + 16); ctx.curve_to(hx - 20, hy + 60, hx + 20, hy + 60, hx + 26, hy + 16)
    fs(ctx, (0.85, 0.85, 0.85), 5)

def silhouette(ctx, x, y, s, t, i, walk=1.0, dirn=1):
    ph = t * 4 + i
    legs = ((dirn * 25 * math.sin(ph) * walk, 0), (-dirn * 25 * math.sin(ph) * walk, 0))
    info = fig(ctx, (x, y), t, s=s, legs=legs, arms=((-15, 10), (15, -10)), col=(0.12, 0.13, 0.18),
               head_fill=(0.12, 0.13, 0.18), hair=None, faceless=True, breathe=False, lw=11)
    hx, hy = info['head']
    ctx.rectangle(hx - 30 * s, hy - 70 * s, 60 * s, 40 * s); ctx.set_source_rgb(0.12, 0.13, 0.18); ctx.fill()
    ctx.rectangle(hx - 48 * s, hy - 34 * s, 96 * s, 9 * s); ctx.fill()
    ctx.new_path(); ctx.move_to(x - 40 * s, y - 100 * s); ctx.line_to(x + 40 * s, y - 100 * s); ctx.line_to(x + 50 * s, y + 20 * s)
    ctx.line_to(x - 50 * s, y + 20 * s); ctx.close_path(); ctx.fill()

def candle(ctx, x, y, s, t, lit, i):
    rrect(ctx, x - 12 * s, y - 60 * s, 24 * s, 60 * s, 4 * s); fs(ctx, (0.95, 0.92, 0.85), 3 * s)
    if lit > 0:
        f = 1 + 0.15 * math.sin(t * 13 + i * 2.1)
        glow(ctx, x, y - 78 * s, 90 * s * lit, (1.0, 0.75, 0.35), 0.45 * lit)
        ellipse(ctx, x, y - 78 * s, 8 * s * lit, 18 * s * f * lit, fill=(1.0, 0.82, 0.35), w=0)
        ellipse(ctx, x, y - 74 * s, 4 * s * lit, 9 * s * lit, fill=(1, 1, 0.9), w=0)

# ---------------------------------------------------------------- scenes
def s_hook(ctx, t):
    vgrad(ctx, [(0, (0.10, 0.08, 0.06)), (1, (0.30, 0.20, 0.10))])
    rays(ctx, CW / 2, 1000, 20, 1800, (1.0, 0.8, 0.4), 0.10, t)
    glow(ctx, CW / 2, 1000, 700, (1.0, 0.75, 0.35), 0.5)
    camz(ctx, 1 + 0.04 * t, CW / 2, 900)
    def q(ctx, cx, cy, s, t_):
        u = clamp(t / 1.6)
        ctx.new_path(); ctx.arc(cx, cy - 25 * s, 40 * s, math.pi, math.pi + 1.6 * math.pi * u)
        ink(ctx, 14 * s, RED); ctx.stroke()
        if u > 0.95: circle(ctx, cx + 2 * s, cy + 55 * s, 9 * s, fill=RED, w=0)
    shadow(ctx, CW / 2, 1290, 260, 30, 0.35)
    easel(ctx, CW / 2, 960, 1.35, q, t)
    ktext(ctx, 'HITLER', 230, CW / 2, 420, t, 0.0, 'stamp', color=(235, 60, 50), depth=8)
    ktext(ctx, 'PAINTER BANNA', 104, CW / 2, 610, t, 0.45, 'pop', color=(255, 255, 255), depth=6)
    ktext(ctx, 'CHAHTA THA?', 104, CW / 2, 730, t, 0.75, 'pop', color=(255, 214, 64), depth=6)
    particles(ctx, t, 'dust', 40)

def s_dream(ctx, t):
    lt = t - 2.3; p = lt * 22
    vgrad(ctx, [(0, (0.98, 0.66, 0.42)), (0.55, (1.0, 0.86, 0.62)), (1, (1.0, 0.93, 0.78))])
    glow(ctx, 820, 760, 520, (1.0, 0.85, 0.5), 0.7)
    circle(ctx, 820, 760, 95, fill=(1.0, 0.86, 0.45), w=0)
    hills(ctx, 980, 160, (0.93, 0.70, 0.55), -p * 0.2, 1)
    hills(ctx, 1120, 120, (0.80, 0.68, 0.45), -p * 0.5, 4)
    camz(ctx, 1.0 + 0.05 * pr(t, 2.3, 7.4), 540, 1100)
    ctx.rectangle(-300, 1250, CW + 600, 900); fs(ctx, (0.55, 0.72, 0.38), 0)
    line(ctx, [(-300, 1250), (CW + 300, 1250)], 8)
    shadow(ctx, 430, 1262, 90); shadow(ctx, 690, 1262, 120)
    prog = clamp((t - 2.5) / 3.5)
    easel(ctx, 700, 940, 1.1, lambda c, x, y, s, tt: landscape_paint(c, x, y, s, tt, prog), t)
    bx = 700 - 110 + 220 * prog; by = 1010 + 40 * math.sin(t * 7)
    fig(ctx, (430, 1125), t, s=1.15, lean=4, eyes='happy' if t > 4.7 else 'open', mouth='smile', look=0.6,
        targets=(None, (bx - 20, by)), arms=((-20, 30), (0, 0)))
    line(ctx, [(bx - 20, by), (bx + 10, by - 30)], 7, col=(0.45, 0.3, 0.2))
    for i in range(7):
        fx = (i * 170 - p * 1.2) % (CW + 200) - 100
        line(ctx, [(fx, 1330), (fx, 1290)], 5, col=(0.3, 0.5, 0.25))
        circle(ctx, fx, 1284, 12, fill=[(1, 0.5, 0.5), (1, 0.85, 0.3), (0.8, 0.6, 1)][i % 3], w=4)
    u = pop(t, 4.6, 0.45)
    if u > 0:
        R.cloud_bubble(ctx, 540, 430, 640, 360, (460, 900), u)
        ctx.save(); ctx.translate(540, 410); ctx.scale(u, u)
        rrect(ctx, -170, -110, 340, 190, 8); fs(ctx, GOLD, 10)
        rrect(ctx, -150, -92, 300, 154, 4); fs(ctx, WHITE, 0)
        landscape_paint(ctx, 0, -15, 1.1, t)
        ctx.restore()
        for k in range(3):
            a = t * 1.5 + k * 2.1
            ktext(ctx, '*', 70, 540 + math.cos(a) * 240, 420 + math.sin(a) * 120, font=POP, color=(255, 200, 40))
        ktext(ctx, 'FAMOUS PAINTER', 70, 540, 590, t, 5.6, 'pop', color=(120, 70, 20))
    particles(ctx, t, 'dust', 50)

def s_vienna(ctx, t):
    lt = t - 7.4; p = lt * 55
    vgrad(ctx, [(0, (0.62, 0.78, 0.95)), (1, (1.0, 0.88, 0.70))])
    glow(ctx, 300, 500, 400, (1, 0.9, 0.6), 0.5)
    skyline(ctx, 1000, -p * 0.15, (0.74, 0.78, 0.88), 3, 1.1)
    skyline(ctx, 1110, -p * 0.4, (0.86, 0.76, 0.66), 7, 0.8)
    ctx.rectangle(-300, 1240, CW + 600, 900); fs(ctx, (0.72, 0.66, 0.60), 0)
    for i in range(12):
        x = (i * 140 - p) % (CW + 300) - 150
        line(ctx, [(x, 1240), (x - 60, 1400)], 4, a=0.15)
    line(ctx, [(-300, 1240), (CW + 300, 1240)], 8)
    ax = max(800, 1900 - lt * 300)
    if ax < CW + 400:
        shadow(ctx, ax, 1250, 330, 24); academy(ctx, ax, 1240, 1.0)
    for i in range(3):
        lx = (i * 520 + 260 - p) % (CW + 500) - 200
        line(ctx, [(lx, 1240), (lx, 900)], 9); circle(ctx, lx, 890, 20, fill=(1, 0.95, 0.7), w=7)
    walk = 1.0 if ax > 800 else 0.0
    bx = 330 + (0 if walk else 0)
    ph = t * 9
    legs = ((25 * math.sin(ph) * walk, -10 * walk), (-25 * math.sin(ph) * walk, -10 * walk))
    shadow(ctx, bx, 1250, 70)
    info = fig(ctx, (bx, 1115 - abs(math.sin(ph)) * 6 * walk), t, s=1.0, legs=legs, lean=6 * walk, eyes='open',
               mouth='smile', look=0.8, arms=((-25 * math.sin(ph) * walk, 20), (30, -70)))
    hx, hy = info['hands'][1]
    rrect(ctx, hx - 10, hy - 70, 120, 90, 6); fs(ctx, (0.55, 0.38, 0.25), 6)
    for i in range(3):
        bx_ = (i * 330 + 120 - p * 0.7) % (CW + 300) - 100
        R.bird(ctx, bx_, 420 + i * 60 + 10 * math.sin(t * 2 + i), t + i, 1.2)
    calendar(ctx, 540, 380, '1907', t, 7.5)
    ktext(ctx, 'VIENNA, AUSTRIA', 72, 540, 640, t, 9.9, 'slide', color=(255, 255, 255), depth=5)
    particles(ctx, t, 'dust', 25, a=0.6)

def s_judges(ctx, t):
    sx = sy = 0
    camz(ctx, 1.0 + 0.06 * pr(t, 14.0, 18.0) - 0.04 * pr(t, 18.1, 18.4), 540, 900)
    shake(ctx, t, 18.1, 0.6, 18)
    vgrad(ctx, [(0, (0.36, 0.18, 0.14)), (1, (0.22, 0.12, 0.10))])
    for x in range(-100, CW + 100, 180):
        rrect(ctx, x + 20, 300, 140, 700, 10); fs(ctx, (0.42, 0.22, 0.17), 5, a=0.6)
    glow(ctx, 540, 300, 600, (1, 0.85, 0.6), 0.25)
    for i, (jx, hat, gl) in enumerate(((330, True, False), (540, False, True), (750, True, True))):
        judge(ctx, jx, 900, t, hat, gl, i)
    rrect(ctx, 120, 880, 840, 170, 14); fs(ctx, (0.50, 0.30, 0.18), 8)
    for k in range(3): rrect(ctx, 200 + k * 260, 905, 160, 22, 6); fs(ctx, (0.95, 0.92, 0.85), 4)
    ctx.rectangle(-300, 1240, CW + 600, 900); fs(ctx, (0.30, 0.16, 0.12), 0)
    glow(ctx, 450, 1150, 460, (1, 0.9, 0.6), 0.35 if t < 18.1 else 0.12)
    shocked = t >= 18.1
    shadow(ctx, 300, 1250, 80)
    info = fig(ctx, (300, 1118), t, s=1.05, lean=-6 if not shocked else 6,
               eyes='wide' if shocked else 'happy', mouth='o' if shocked else 'smile',
               targets=((470, 1060), (480, 980)), look=0.6)
    lift = pop(t, 14.4, 0.5)
    px, py = 640, lerp(1180, 1030, lift)
    ctx.save(); ctx.translate(px, py); ctx.rotate(-0.06)
    rrect(ctx, -150, -110, 300, 210, 6); fs(ctx, (0.72, 0.52, 0.30), 9)
    ctx.save(); rrect(ctx, -132, -92, 264, 174, 4); ctx.clip(); landscape_paint(ctx, 0, -5, 1.1, t); ctx.restore()
    ctx.restore()
    if not shocked and t > 15.0:
        for k in range(4):
            a = t * 2 + k * 1.6
            ktext(ctx, '*', 56, px + math.cos(a) * 190, py - 40 + math.sin(a) * 130, font=POP, color=(255, 210, 60))
    stamp_box(ctx, 'REJECTED', px, py, t, 18.1, size=96)
    ktext(ctx, 'ACADEMY OF FINE ARTS', 52, 540, 230, t, 14.1, 'fade', color=(255, 225, 180), font=POP)

def s_again(ctx, t):
    camz(ctx, 1.0 + 0.05 * pr(t, 19.2, 23.9), 540, 1000)
    shake(ctx, t, 22.6, 0.5, 16)
    vgrad(ctx, [(0, (0.66, 0.74, 0.86)), (1, (0.88, 0.86, 0.84))])
    ctx.rectangle(120, 360, 840, 900); fs(ctx, (0.90, 0.86, 0.78), 9)
    for k in range(2):
        rrect(ctx, 150 + k * 700, 400, 60, 840, 8); fs(ctx, WHITE, 7)
    close = pr(t, 22.3, 22.6)
    dw = 210
    for side in (-1, 1):
        w = dw * lerp(0.25, 1.0, close)
        x0 = 540 + (0 if side > 0 else -w)
        ctx.rectangle(x0, 600, w, 640); fs(ctx, (0.45, 0.28, 0.18), 8)
        circle(ctx, 540 + side * 30 if close > 0.9 else x0 + (w - 30 if side < 0 else 30), 940, 10, fill=GOLD, w=4)
    if close < 1:
        ctx.rectangle(540 - dw * 0.25 * (1 - close) * 0 - 0, 600, 0, 0)
    ctx.rectangle(-300, 1240, CW + 600, 900); fs(ctx, (0.70, 0.68, 0.66), 0)
    line(ctx, [(-300, 1240), (CW + 300, 1240)], 8)
    walk_u = pr(t, 19.6, 21.3)
    bx = lerp(120, 380, walk_u)
    sad = t > 22.6
    ph = t * 9; wk = 1 if 19.6 < t < 21.3 else 0
    shadow(ctx, bx, 1250, 70)
    fig(ctx, (bx, 1115), t, s=1.0, lean=10 if sad else 4, legs=((25 * math.sin(ph) * wk, 0), (-25 * math.sin(ph) * wk, 0)),
        eyes='closed' if sad else 'open', mouth='frown' if sad else 'smile', look=0.8,
        arms=((-10, 0), (10, 0)) if sad else ((-20, 20), (40, 40)))
    calendar(ctx, 540, 380, '1908', t, 19.5, flip_from='1907')
    if t >= 22.6:
        stamp_box(ctx, 'PHIR SE REJECTED', 600, 720, t, 22.6, size=84, rot=0.12)
        ktext(ctx, '2X', 140, 880, 420, t, 23.0, 'stamp', color=(235, 60, 50), depth=6)

def s_drawings(ctx, t):
    camz(ctx, 1.0 + 0.04 * pr(t, 23.9, 31.2), 540, 900)
    vgrad(ctx, [(0, (0.62, 0.45, 0.30)), (1, (0.50, 0.35, 0.22))])
    for i in range(9): line(ctx, [(-100, 300 + i * 160), (CW + 100, 260 + i * 160)], 4, a=0.12)
    ktext(ctx, 'USKI DRAWINGS', 76, 540, 260, t, 24.0, 'pop', color=(255, 240, 210), depth=5)
    # sheet A: buildings
    ctx.save(); ctx.translate(540, 590); ctx.rotate(-0.04); ctx.scale(0.85, 0.85)
    rrect(ctx, -380, -230, 760, 460, 6); fs(ctx, (0.99, 0.97, 0.92), 6)
    u = clamp((t - 24.6) / 1.5)
    ctx.save(); ctx.rectangle(-360, -220, 720 * u, 440); ctx.clip()
    for k, (x, w, h) in enumerate(((-300, 170, 260), (-110, 220, 330), (130, 170, 230))):
        ctx.rectangle(x, 170 - h, w, h); fs(ctx, None, 5)
        for wy in range(int(200 - h), 150, 50):
            for wx in range(x + 20, x + w - 20, 40): ctx.rectangle(wx, wy, 18, 26); fs(ctx, None, 3)
    ctx.new_path(); ctx.move_to(-110, -160); ctx.line_to(0, -230 + 10); ctx.line_to(110, -160); fs(ctx, None, 5)
    ctx.restore()
    if t > 26.1:
        k = pop(t, 26.1, 0.3)
        ctx.save(); ctx.translate(300, -150); ctx.scale(k, k)
        circle(ctx, 0, 0, 60, fill=(0.2, 0.7, 0.35), w=6); line(ctx, [(-28, 0), (-8, 22), (30, -22)], 12, col=WHITE)
        ctx.restore()
    ctx.restore()
    ktext(ctx, 'IMAARATEIN: THEEK', 58, 540, 830, t, 26.1, 'pop', color=(190, 255, 200), font=POP)
    # sheet B: people / faces
    ctx.save(); ctx.translate(540, 1100); ctx.rotate(0.03); ctx.scale(0.85, 0.85)
    rrect(ctx, -380, -200, 760, 400, 6); fs(ctx, (0.99, 0.97, 0.92), 6)
    if t > 27.4:
        fig(ctx, (-200, 120), t, s=0.35, hair=None, faceless=True, breathe=False, lw=10)
    if t > 28.3:
        mx = lerp(-260, 200, pr(t, 28.3, 29.6)); my = 0
        circle(ctx, mx, my, 80, fill=(0.85, 0.93, 1.0), w=10, a=0.6)
        line(ctx, [(mx + 57, my + 57), (mx + 130, my + 130)], 18)
    if t > 29.6:
        k = pop(t, 29.6, 0.3)
        ctx.save(); ctx.translate(250, -110); ctx.scale(k, k)
        circle(ctx, 0, 0, 60, fill=RED, w=6)
        line(ctx, [(-24, -24), (24, 24)], 12, col=WHITE); line(ctx, [(-24, 24), (24, -24)], 12, col=WHITE)
        ctx.restore()
    ctx.restore()
    ktext(ctx, 'CHEHRE? BAHUT KAM!', 64, 540, 1330, t, 29.0, 'pop', color=(255, 200, 190), font=POP)

def s_street(ctx, t):
    lt = t - 31.2; p = lt * 30
    vgrad(ctx, [(0, (0.24, 0.30, 0.48)), (1, (0.66, 0.68, 0.78))])
    skyline(ctx, 1020, -p * 0.2, (0.36, 0.40, 0.55), 11, 1.1, snow=True)
    skyline(ctx, 1150, -p * 0.45, (0.30, 0.32, 0.44), 13, 0.8, snow=True)
    ctx.rectangle(-300, 1240, CW + 600, 900); fs(ctx, (0.86, 0.88, 0.94), 0)
    line(ctx, [(-300, 1240), (CW + 300, 1240)], 8)
    camz(ctx, 1.0 + 0.05 * pr(t, 31.2, 36.2), 540, 1100)
    line(ctx, [(860, 1240), (860, 760)], 10); circle(ctx, 860, 745, 24, fill=(1, 0.95, 0.75), w=7)
    glow(ctx, 860, 760, 380, (1.0, 0.85, 0.5), 0.45)
    for i in range(4):
        d = 1 if i % 2 == 0 else -1
        x = ((t - 31.2) * 90 * d + i * 330) % (CW + 400) - 200
        silhouette(ctx, x, 1150, 0.7, t, i, 1.0, d)
    ctx.rectangle(-300, 1180, CW + 600, 80); ctx.set_source_rgba(0.86, 0.88, 0.94, 0.5); ctx.fill()
    # stall
    rrect(ctx, 360, 1060, 420, 30, 6); fs(ctx, (0.55, 0.38, 0.25), 7)
    line(ctx, [(390, 1090), (390, 1240)], 8); line(ctx, [(750, 1090), (750, 1240)], 8)
    for k in range(5):
        u = pop(t, 32.2 + k * 0.35, 0.3)
        if u <= 0: continue
        ctx.save(); ctx.translate(420 + k * 78, 1040); ctx.rotate(-0.1 + k * 0.05); ctx.scale(u, u)
        rrect(ctx, -32, -46, 64, 80, 4); fs(ctx, WHITE, 5)
        ctx.save(); rrect(ctx, -26, -40, 52, 50, 3); ctx.clip(); landscape_paint(ctx, 0, -15, 0.3, t); ctx.restore()
        ctx.restore()
    shadow(ctx, 250, 1250, 70)
    fig(ctx, (250, 1115), t, s=1.0, eyes='half', mouth='flat', scarf=(0.75, 0.2, 0.2), look=0.7,
        targets=(None, (380 + 12 * math.sin(t * 2), 1010)))
    ktext(ctx, 'POSTCARDS', 68, 570, 900, t, 34.7, 'pop', color=(255, 240, 200), depth=4)
    particles(ctx, t, 'snow', 90)

def s_shelter(ctx, t):
    vgrad(ctx, [(0, (0.08, 0.08, 0.12)), (1, (0.16, 0.15, 0.20))])
    sw = math.sin(t * 1.6) * 0.12
    lx, ly = 540 + math.sin(sw) * 260, 420 + (1 - math.cos(sw)) * 260
    line(ctx, [(540, 160), (lx, ly)], 4, col=(0.5, 0.5, 0.5))
    glow(ctx, lx, ly + 40, 650, (1.0, 0.78, 0.45), 0.45)
    ctx.new_path(); ctx.move_to(lx - 40, ly); ctx.line_to(lx + 40, ly); ctx.line_to(lx + 22, ly - 30); ctx.line_to(lx - 22, ly - 30); ctx.close_path()
    fs(ctx, (0.35, 0.35, 0.38), 4)
    circle(ctx, lx, ly + 10, 16, fill=(1, 0.9, 0.6), w=0)
    for bx in (150, 930):
        for by in (760, 1080):
            rrect(ctx, bx - 130, by, 260, 34, 6); fs(ctx, (0.25, 0.22, 0.24), 5, col=(0.05, 0.05, 0.07))
        line(ctx, [(bx - 120, 700), (bx - 120, 1240)], 8, col=(0.05, 0.05, 0.07)); line(ctx, [(bx + 120, 700), (bx + 120, 1240)], 8, col=(0.05, 0.05, 0.07))
    ctx.rectangle(-300, 1240, CW + 600, 900); fs(ctx, (0.12, 0.11, 0.13), 0)
    camz(ctx, 1.0 + 0.06 * pr(t, 36.2, 38.9), 540, 1050)
    rrect(ctx, 330, 1080, 420, 40, 8); fs(ctx, (0.40, 0.33, 0.30), 6)
    line(ctx, [(350, 1120), (350, 1240)], 8); line(ctx, [(730, 1120), (730, 1240)], 8)
    fig(ctx, (540, 1075), t, s=1.0, lean=14, legs=((70, -80), (80, -85)), arms=((40, 40), (50, 30)), eyes='closed',
        mouth='frown', scarf=(0.75, 0.2, 0.2))
    ktext(ctx, 'BEGHAR LOGON KA AASHRAY', 56, 540, 300, t, 36.4, 'fade', color=(255, 225, 180), font=POP)
    particles(ctx, t, 'dust', 25, a=0.4)

def s_reveal(ctx, t):
    ctx.rectangle(0, 0, CW, CH); ctx.set_source_rgb(0.03, 0.03, 0.04); ctx.fill()
    camz(ctx, 1.0 + 0.08 * pr(t, 38.9, 42.1), 540, 1000)
    ctx.new_path(); ctx.move_to(470, -100); ctx.line_to(610, -100); ctx.line_to(820, 1240); ctx.line_to(260, 1240); ctx.close_path()
    g = cairo.LinearGradient(0, 0, 0, 1240); g.add_color_stop_rgba(0, 1, 1, 0.9, 0.35); g.add_color_stop_rgba(1, 1, 1, 0.9, 0.05)
    ctx.set_source(g); ctx.fill()
    ellipse(ctx, 540, 1245, 300, 40, fill=(1, 1, 0.9), w=0, a=0.25)
    sil = pr(t, 39.4, 40.3)
    col = (lerp(0.10, 0.02, sil),) * 3
    hf = tuple(lerp(a, 0.02, sil) for a in PAPER)
    fig(ctx, (540, 1115), t, s=1.1, eyes='half', mouth='flat', col=col, head_fill=hf, faceless=sil > 0.5, lw=10)
    ktext(ctx, 'US LADKE KA NAAM...', 60, 540, 330, t, 39.1, 'fade', color=(200, 200, 200), font=POP)
    ktext(ctx, 'ADOLF HITLER', 150, 540, 520, t, 40.5, 'type', color=(245, 245, 245), depth=6, dur=0.6)
    if t > 41.1:
        u = pr(t, 41.1, 41.5)
        ctx.rectangle(540 - 380 * u, 610, 760 * u, 12); ctx.set_source_rgb(*RED); ctx.fill()

def s_dictator(ctx, t):
    vgrad(ctx, [(0, (0.50, 0.16, 0.12)), (1, (0.28, 0.10, 0.09))])
    for k in range(2):
        a = math.sin(t * 0.9 + k * 2) * 0.5
        ctx.save(); ctx.translate(200 + k * 680, 1300); ctx.rotate(a)
        ctx.new_path(); ctx.move_to(-20, 0); ctx.line_to(20, 0); ctx.line_to(220, -1500); ctx.line_to(-220, -1500); ctx.close_path()
        ctx.set_source_rgba(1, 0.95, 0.8, 0.08); ctx.fill(); ctx.restore()
    grow = pr(t, 43.4, 46.0)
    ctx.save(); ctx.translate(540, 1240); ctx.scale(1 + 2.6 * grow, 1 + 2.6 * grow)
    ctx.push_group()
    fig(ctx, (0, -125), t, s=1.0, arms=((150, 20), (-30, 0)), col=(0, 0, 0), head_fill=(0, 0, 0), hair='part',
        faceless=True, breathe=False, lw=14)
    ctx.pop_group_to_source(); ctx.paint_with_alpha(0.55)
    ctx.restore()
    ctx.set_source_rgba(0, 0, 0, 0.35 * grow); ctx.rectangle(0, 0, CW, CH); ctx.fill()
    rrect(ctx, 400, 1100, 280, 160, 10); fs(ctx, (0.12, 0.10, 0.10), 6, col=(0.3, 0.3, 0.3))
    fig(ctx, (540, 1020), t, s=0.8, arms=((150 + 10 * math.sin(t * 4), 20), (-30, 0)), col=(0.02, 0.02, 0.02),
        head_fill=(0.02, 0.02, 0.02), faceless=True, lw=12)
    ctx.rectangle(-300, 1260, CW + 600, 900); fs(ctx, (0.06, 0.05, 0.05), 0)
    ktext(ctx, 'GERMANY', 70, 540, 300, t, 45.0, 'fade', color=(200, 190, 190), font=POP)
    ktext(ctx, 'TAANASHAH', 170, 540, 450, t, 45.8, 'stamp', color=(220, 40, 40), depth=7)

def s_war(ctx, t):
    vgrad(ctx, [(0, (0.10, 0.08, 0.08)), (1, (0.20, 0.10, 0.06))])
    camz(ctx, 1.0 + 0.08 * pr(t, 46.7, 50.8), 540, 820)
    shake(ctx, t, 49.3, 0.8, 10)
    ctx.translate(0, 80)
    rrect(ctx, 80, 380, 920, 860, 16); fs(ctx, (0.84, 0.78, 0.64), 8)
    blobs = [((300, 700), 170, 120), ((560, 640), 190, 150), ((760, 760), 160, 130), ((480, 900), 200, 110),
             ((760, 1010), 150, 110), ((280, 1000), 120, 90)]
    for (x, y), rx, ry in blobs: ellipse(ctx, x, y, rx, ry, fill=(0.72, 0.66, 0.50), w=5, a=0.9)
    ktext(ctx, 'EUROPE', 54, 540, 430, color=(90, 70, 50), font=ANTON)
    for i, ((x, y), rx, ry) in enumerate(blobs):
        u = pr(t, 47.2 + i * 0.45, 48.6 + i * 0.45)
        if u > 0:
            glow(ctx, x, y, 260 * u, (1.0, 0.45, 0.1), 0.8 * u)
            for k in range(5):
                fx = x + (hrand(k, i) - 0.5) * rx * 1.4; fy = y + (hrand(k, i + 3) - 0.5) * ry
                hgt = (40 + 30 * math.sin(t * 10 + k)) * u
                ellipse(ctx, fx, fy - hgt / 2, 14 * u, hgt / 2 + 1, fill=(1.0, 0.6, 0.15), w=0, a=0.9)
    particles(ctx, t, 'smoke', 14, (80, 300, 920, 1000), seed=3, a=pr(t, 47.5, 48.5))
    particles(ctx, t, 'ember', 70, a=pr(t, 47.3, 48.0))
    ktext(ctx, 'DOOSRA VISHWA YUDH', 96, 540, 220, t, 48.0, 'stamp', color=(255, 140, 60), depth=6)
    ktext(ctx, '1939 - 1945', 60, 540, 320, t, 48.6, 'fade', color=(230, 230, 230), font=POP)

def s_toll(ctx, t):
    ctx.rectangle(0, 0, CW, CH); ctx.set_source_rgb(0.06, 0.06, 0.07); ctx.fill()
    camz(ctx, 1.0 + 0.04 * pr(t, 50.8, 53.9), 540, 900)
    n = 0
    for r in range(6):
        for c in range(9):
            x = 140 + c * 100; y = 640 + r * 120
            fade = pr(t, 51.4 + (r * 9 + c) * 0.03, 51.9 + (r * 9 + c) * 0.03)
            fig(ctx, (x, y + 40), t + n, s=0.28, col=(0.75, 0.75, 0.78), head_fill=(0.75, 0.75, 0.78), hair=None,
                faceless=True, breathe=False, lw=14)
            n += 1
            if fade > 0:
                ctx.rectangle(x - 45, y - 60, 90, 120); ctx.set_source_rgba(0.06, 0.06, 0.07, 0.75 * fade); ctx.fill()
    u = pr(t, 52.4, 53.5)
    ktext(ctx, 'KARODON', 130, 540, 360, t, 52.4, 'stamp', color=(240, 240, 240), depth=6)
    ktext(ctx, 'JAANEIN GAYIN', 76, 540, 500, t, 52.9, 'fade', color=(210, 80, 80), font=ANTON)
    particles(ctx, t, 'ash', 80)

def s_holocaust(ctx, t):
    vgrad(ctx, [(0, (0.04, 0.05, 0.10)), (1, (0.10, 0.08, 0.10))])
    camz(ctx, 1.0 + 0.05 * pr(t, 53.9, 58.4), 540, 1000)
    rows = [(1240, 1.0, 7), (1110, 0.8, 8), (1000, 0.64, 9), (905, 0.5, 11)]
    idx = 0
    for y, s, n in rows[::-1]:
        span = 900 * s + 200
        for k in range(n):
            x = 540 - span / 2 + k * span / (n - 1)
            lit = pr(t, 54.3 + hrand(idx, 4) * 2.8, 54.6 + hrand(idx, 4) * 2.8)
            candle(ctx, x, y, s * 1.3, t, lit, idx); idx += 1
    ktext(ctx, 'HOLOCAUST', 140, 540, 380, t, 54.3, 'fade', color=(240, 240, 245), depth=5, dur=0.6)
    ktext(ctx, 'LAGBHAG 60 LAAKH YAHUDI', 66, 540, 520, t, 55.8, 'fade', color=(255, 220, 150), font=POP, dur=0.6)
    ktext(ctx, 'MAARE GAYE', 60, 540, 610, t, 57.3, 'fade', color=(220, 220, 225), font=POP, dur=0.5)

def s_whatif(ctx, t):
    if t < 61.7:
        vgrad(ctx, [(0, (0.98, 0.72, 0.45)), (1, (1.0, 0.90, 0.72))])
        rays(ctx, 540, 900, 18, 1800, (1, 0.9, 0.6), 0.18, t)
        camz(ctx, 1.0 + 0.1 * pr(t, 58.4, 61.7), 540, 1100)
        shadow(ctx, 540, 1250, 330, 24); academy(ctx, 540, 1240, 1.25)
        fig(ctx, (300, 1115), t, s=1.0, eyes='open', mouth='flat', look=0.8)
        ktext(ctx, 'AGAR...', 150, 540, 380, t, 60.0, 'pop', color=(255, 255, 255), depth=7)
        particles(ctx, t, 'dust', 40)
        return
    # split: top = a painter's life, bottom = what happened
    ctx.save(); ctx.rectangle(0, 0, CW, 860); ctx.clip()
    vgrad(ctx, [(0, (0.99, 0.86, 0.62)), (1, (1.0, 0.94, 0.82))], 0, 860)
    for k, x in enumerate((200, 540, 880)):
        rrect(ctx, x - 120, 300, 240, 180, 6); fs(ctx, GOLD, 9)
        ctx.save(); rrect(ctx, x - 104, 316, 208, 148, 4); ctx.clip(); landscape_paint(ctx, x, 390, 0.95, t); ctx.restore()
    ctx.rectangle(-100, 780, CW + 200, 200); fs(ctx, (0.85, 0.70, 0.52), 0)
    easel(ctx, 700, 560, 0.75, lambda c, x, y, s, tt: landscape_paint(c, x, y, s, tt), t)
    fig(ctx, (470, 700), t, s=0.7, eyes='happy', mouth='smile', look=0.7, targets=(None, (620, 600)))
    ktext(ctx, 'SIRF EK PAINTER?', 70, 540, 200, t, 61.8, 'slide', color=(120, 70, 20), depth=3)
    particles(ctx, t, 'dust', 25, (0, 0, CW, 860))
    ctx.restore()
    ctx.save(); ctx.rectangle(0, 860, CW, CH); ctx.clip()
    vgrad(ctx, [(0, (0.18, 0.17, 0.18)), (1, (0.08, 0.08, 0.09))], 860, CH)
    skyline(ctx, 1300, 0, (0.05, 0.05, 0.06), 21, 0.7, domes=False)
    particles(ctx, t, 'smoke', 10, (0, 900, CW, 500), seed=8)
    particles(ctx, t, 'ash', 40, (0, 860, CW, 600))
    ktext(ctx, 'YA YE TABAAHI?', 70, 540, 1030, t, 62.2, 'slide', color=(230, 90, 80), depth=3)
    ctx.restore()
    line(ctx, [(0, 860), (CW, 860)], 10, col=WHITE)
    u = pop(t, 63.2, 0.35)
    if u > 0:
        circle(ctx, 540, 860, 95 * u, fill=(0.98, 0.84, 0.25), w=8)
        if u > 0.9: ktext(ctx, '?', 130, 540, 865, color=(30, 30, 34), font=ANTON)

def s_cta(ctx, t):
    vgrad(ctx, [(0, (0.10, 0.10, 0.14)), (1, (0.20, 0.16, 0.12))])
    rays(ctx, 540, 820, 20, 1800, (1, 0.85, 0.5), 0.07, t)
    u = pop(t, 65.9, 0.4)
    if u > 0:
        ctx.save(); ctx.translate(540, 780); ctx.scale(u, u); ctx.rotate(math.sin(t * 3) * 0.04)
        rrect(ctx, -230, -170, 460, 300, 60); fs(ctx, WHITE, 10)
        ctx.new_path(); ctx.move_to(-90, 120); ctx.line_to(-150, 220); ctx.line_to(-10, 125); fs(ctx, WHITE, 10)
        ctx.rectangle(-95, 110, 90, 22); ctx.set_source_rgb(*WHITE); ctx.fill()
        for k in range(3): circle(ctx, -110 + k * 110, -20, 26, fill=(0.2, 0.2, 0.25), w=0)
        ctx.restore()
    ktext(ctx, 'AAPKO KYA LAGTA HAI?', 92, 540, 380, t, 65.8, 'pop', color=(255, 255, 255), depth=6)
    if t > 67.0:
        b = abs(math.sin((t - 67.0) * 5)) * 24
        ktext(ctx, 'COMMENT KARO', 96, 540, 1160, t, 67.0, 'stamp', color=(255, 214, 64), depth=6)
        ctx.save(); ctx.translate(540, 1300 + b)
        ctx.new_path(); ctx.move_to(-28, -60); ctx.line_to(28, -60); ctx.line_to(28, -10); ctx.line_to(58, -10)
        ctx.line_to(0, 45); ctx.line_to(-58, -10); ctx.line_to(-28, -10); ctx.close_path(); fs(ctx, (0.9, 0.25, 0.2), 7)
        ctx.restore()

SCENES = [(0, s_hook), (2.3, s_dream), (7.4, s_vienna), (14.0, s_judges), (19.2, s_again), (23.9, s_drawings),
          (31.2, s_street), (36.2, s_shelter), (38.9, s_reveal), (42.1, s_dictator), (46.7, s_war),
          (50.8, s_toll), (53.9, s_holocaust), (58.4, s_whatif), (65.8, s_cta)]

CAPS = [
    (2.4, 4.6, 'Ek ladka tha... jiska sapna tha,'),
    (4.7, 7.3, 'bada hokar ek mashhoor painter banna.'),
    (7.5, 9.0, 'Saal 1907...'),
    (9.1, 11.2, 'Woh Austria ke shehar Vienna pahuncha,'),
    (11.3, 14.0, 'wahan ki mashhoor Art Academy mein daakhila lene.'),
    (14.0, 16.7, 'Usne bade garv se apni paintings dikhaayi...'),
    (16.8, 18.0, 'aur jawaab aaya:'),
    (18.1, 19.15, 'REJECTED!'),
    (19.2, 21.3, 'Agle saal usne phir koshish ki...'),
    (21.4, 23.8, 'aur is baar bhi use daakhila nahi mila.'),
    (23.9, 26.8, 'Kaha jaata hai, uski banaayi imaaratein toh theek thi...'),
    (26.9, 30.9, 'lekin uski drawings mein insaan aur chehre bahut kam hote the.'),
    (31.2, 32.9, 'Haar kar woh Vienna ki galiyon mein'),
    (32.9, 36.1, 'apni chhoti-chhoti paintings aur postcards bechne laga...'),
    (36.2, 38.9, 'aur kai raatein beghar logon ke aashray mein guzaari.'),
    (39.1, 40.4, 'Us ladke ka naam tha...'),
    (40.5, 42.0, 'ADOLF HITLER.'),
    (42.1, 44.1, 'Painting mein naakaam hua wahi ladka'),
    (44.2, 46.6, 'aage chal kar Germany ka taanashah bana...'),
    (46.7, 50.7, 'aur usne duniya ko doosre vishwa yudh ki aag mein jhonk diya.'),
    (50.8, 53.8, 'Ek aisi jung, jismein karodon logon ki jaan gayi...'),
    (53.9, 58.3, 'aur Holocaust mein lagbhag saath laakh Yahudiyon ko maar diya gaya.'),
    (58.5, 59.9, 'Aaj bhi log sochte hain...'),
    (60.0, 62.9, 'agar us din Academy ne use daakhila de diya hota,'),
    (63.1, 65.6, 'toh kya duniya ka itihaas kuch aur hota?'),
    (65.8, 66.9, 'Aapko kya lagta hai?'),
    (67.0, 68.9, 'Comment mein zaroor bataaiye!'),
]
EMPH = {'REJECTED', 'REJECTED!', '1907', 'VIENNA', 'ADOLF', 'HITLER', 'JUNG', 'HOLOCAUST', 'LAAKH', 'KARODON',
        'ACADEMY', 'COMMENT', 'TAANASHAH', 'PAINTER', 'ITIHAAS'}
CHUNKS = build_chunks(CAPS)

def mood_at(t):
    prev = MOODS[0]
    for i, (tm, m) in enumerate(MOODS):
        if t >= tm: prev = (tm, m, MOODS[i - 1][1] if i else m)
    tm, m, before = prev
    return before, m, clamp((t - tm) / 0.6)

def frame(ctx, t):
    ctx.set_source_rgb(0, 0, 0); ctx.paint()
    dx, dy, z, streak = transition_offset(t, CUTS, CUT_KIND)
    fn = SCENES[0][1]
    for t0, f in SCENES:
        if t >= t0: fn = f
    ctx.save(); ctx.translate(dx, dy); ctx.translate(CW / 2, CH / 2); ctx.scale(z, z); ctx.translate(-CW / 2, -CH / 2)
    fn(ctx, t); ctx.restore()
    streaks(ctx, streak, vertical=(dy != 0))
    a, b, u = mood_at(t)
    grade(ctx, a, b, u)
    vignette(ctx, 0.45 if t > 38.9 else 0.32)
    grain(ctx, t, 0.08)
    if 2.3 <= t < 58.4 and not (38.9 <= t < 42.1) and not (46.6 <= t < 50.8):
        u2 = pop(t, 2.3, 0.4)
        surf, _, w, h = R.tsurf('HISTORY FACT', 44, (255, 255, 255), ANTON)
        ctx.save(); ctx.translate(540, 150); ctx.scale(u2, u2); ctx.rotate(-0.02)
        rrect(ctx, -w / 2 - 22, -h / 2 - 2, w + 44, h + 4, 22); fs(ctx, (0.80, 0.18, 0.16), 6)
        ctx.set_source_surface(surf, -w / 2, -h / 2); ctx.paint(); ctx.restore()
    captions(ctx, t, CHUNKS, EMPH)
    ctx.rectangle(0, CH - 14, CW * clamp(t / DUR), 14); ctx.set_source_rgb(1, 0.8, 0.27); ctx.fill()
    fo = clamp((t - (DUR - 0.6)) / 0.6)
    if fo > 0: ctx.rectangle(0, 0, CW, CH); ctx.set_source_rgba(0, 0, 0, fo); ctx.fill()

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--stills':
        render(frame, DUR, None, stills=[float(x) for x in sys.argv[2:]], still_dir='stills')
    else:
        render(frame, DUR, sys.argv[1] if len(sys.argv) > 1 else 'reel_video_only.mp4')

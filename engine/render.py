#!/usr/bin/env python3
"""Stickman video: "सुबह जल्दी उठने की जंग" — procedural 2D line-art renderer (Cairo + Pillow/raqm text)."""
import math, sys, subprocess
import numpy as np
import cairo
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1920, 1080, 24
DUR = 92.0
BOLD = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf'
LAT = '/home/user/stickman-video-director/skills/directing-stickman-videos/assets/fonts/Poppins-ExtraBold.ttf'
INK = (0.11, 0.11, 0.13)
PAPER = (0.985, 0.972, 0.945)
WHITE = (1, 1, 1)
RED = (0.90, 0.31, 0.28)
YEL = (0.99, 0.80, 0.27)
BLANKET = (0.62, 0.76, 0.93)
WOOD = (0.80, 0.62, 0.45)

# ---------------------------------------------------------------- helpers
def clamp(x, a=0., b=1.): return max(a, min(b, x))
def sm(x): x = clamp(x); return x * x * (3 - 2 * x)
def pr(t, a, b): return sm((t - a) / (b - a)) if b > a else float(t >= a)
def back(x):
    x = clamp(x); c1 = 1.9; c3 = c1 + 1
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
def pop(t, a, d=0.35): return back((t - a) / d) if t >= a else 0.0
def lerp(a, b, u): return a + (b - a) * u
def lerp2(p, q, u): return (lerp(p[0], q[0], u), lerp(p[1], q[1], u))

_cache = {}
def tsurf(s, size, color=(30, 30, 34), font=BOLD, stroke=0, scol=(255, 255, 255)):
    key = (s, size, color, font, stroke, scol)
    if key in _cache: return _cache[key]
    f = ImageFont.truetype(font, size, layout_engine=ImageFont.Layout.RAQM)
    l, t_, r, b = f.getbbox(s, stroke_width=stroke)
    pad = 14; w = r - l + 2 * pad; h = b - t_ + 2 * pad
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((pad - l, pad - t_), s, font=f, fill=color + (255,), stroke_width=stroke, stroke_fill=scol + (255,))
    a = np.asarray(im).astype(np.uint16)
    al = a[..., 3:4]
    pre = (a[..., :3] * al // 255).astype(np.uint8)
    bgra = np.concatenate([pre[..., 2:3], pre[..., 1:2], pre[..., 0:1], a[..., 3:4].astype(np.uint8)], axis=2)
    buf = bytearray(np.ascontiguousarray(bgra).tobytes())
    surf = cairo.ImageSurface.create_for_data(buf, cairo.FORMAT_ARGB32, w, h, w * 4)
    _cache[key] = (surf, buf, w, h)
    return _cache[key]

def text(ctx, s, size, x, y, sc=1.0, alpha=1.0, rot=0.0, **kw):
    if alpha <= 0.002 or sc <= 0.002: return
    surf, _, w, h = tsurf(s, size, **kw)
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc)
    ctx.set_source_surface(surf, -w / 2, -h / 2); ctx.paint_with_alpha(min(1, alpha)); ctx.restore()

def ink(ctx, w=8, col=INK, a=1):
    ctx.set_source_rgba(*col, a); ctx.set_line_width(w)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.set_line_join(cairo.LINE_JOIN_ROUND)

def line(ctx, pts, w=8, col=INK, a=1):
    ctx.move_to(*pts[0])
    for p in pts[1:]: ctx.line_to(*p)
    ink(ctx, w, col, a); ctx.stroke()

def fs(ctx, fill, w=8, col=INK, a=1):
    if fill is not None: ctx.set_source_rgba(*fill, a); ctx.fill_preserve()
    if w: ink(ctx, w, col, a); ctx.stroke()
    else: ctx.new_path()

def circle(ctx, x, y, r, fill=None, w=8, col=INK, a=1):
    ctx.new_sub_path(); ctx.arc(x, y, max(r, 0.1), 0, 2 * math.pi); fs(ctx, fill, w, col, a)

def ellipse(ctx, x, y, rx, ry, fill=None, w=8, a=1, rot=0):
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(rx, ry)
    ctx.new_sub_path(); ctx.arc(0, 0, 1, 0, 2 * math.pi); ctx.restore(); fs(ctx, fill, w, a=a)

def rrect(ctx, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0); ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi); ctx.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    ctx.close_path()

def burst(ctx, x, y, r1, r2, n, fill, rot=0, w=6, a=1):
    ctx.new_path()
    for i in range(2 * n):
        ang = rot + i * math.pi / n; r = r1 if i % 2 == 0 else r2
        p = (x + r * math.cos(ang), y + r * math.sin(ang))
        ctx.line_to(*p) if i else ctx.move_to(*p)
    ctx.close_path(); fs(ctx, fill, w, a=a)

def ik(sh, tg, l1, l2, bend=1):
    dx, dy = tg[0] - sh[0], tg[1] - sh[1]; d0 = math.hypot(dx, dy)
    d = clamp(d0, 1e-3, l1 + l2 - 0.5)
    a = math.atan2(dy, dx)
    cb = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
    b = math.acos(clamp(cb, -1, 1)); ang = a + bend * b
    el = (sh[0] + l1 * math.cos(ang), sh[1] + l1 * math.sin(ang))
    ux, uy = (dx / d0, dy / d0) if d0 > 1e-3 else (0, 1)
    return el, (sh[0] + ux * d, sh[1] + uy * d)

# ---------------------------------------------------------------- characters
def face(ctx, cx, cy, r, eyes='open', mouth='smile', look=0.0, rot=0.0):
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot)
    ex, ey, lx = r * 0.36, -r * 0.10, look * r * 0.22
    lw = max(3, r * 0.12)
    for s in (-1, 1):
        x, y = s * ex + lx, ey
        if eyes in ('open', 'angry'):
            circle(ctx, x, y, r * 0.10, fill=INK, w=0)
        if eyes == 'wide':
            circle(ctx, x, y, r * 0.16, fill=WHITE, w=lw * 0.6); circle(ctx, x + look * r * 0.05, y, r * 0.08, fill=INK, w=0)
        if eyes == 'closed':
            ctx.new_path(); ctx.arc(x, y - r * 0.06, r * 0.15, 0.15 * math.pi, 0.85 * math.pi); ink(ctx, lw); ctx.stroke()
        if eyes == 'happy':
            ctx.new_path(); ctx.arc(x, y + r * 0.08, r * 0.15, 1.15 * math.pi, 1.85 * math.pi); ink(ctx, lw); ctx.stroke()
        if eyes == 'half':
            line(ctx, [(x - r * 0.15, y - r * 0.03), (x + r * 0.15, y - r * 0.03)], lw)
            circle(ctx, x, y + r * 0.05, r * 0.07, fill=INK, w=0)
        if eyes == 'angry':
            o, i_ = x + s * r * 0.18, x - s * r * 0.16
            line(ctx, [(o, y - r * 0.32), (i_, y - r * 0.17)], lw)
        if eyes == 'dizzy':
            d = r * 0.11
            line(ctx, [(x - d, y - d), (x + d, y + d)], lw * 0.8); line(ctx, [(x - d, y + d), (x + d, y - d)], lw * 0.8)
    my = r * 0.40
    if mouth == 'smile':
        ctx.new_path(); ctx.arc(lx, my - r * 0.22, r * 0.30, 0.22 * math.pi, 0.78 * math.pi); ink(ctx, lw); ctx.stroke()
    elif mouth == 'grin':
        ctx.new_path(); ctx.arc(lx, my - r * 0.12, r * 0.30, 0.05 * math.pi, 0.95 * math.pi); ctx.close_path()
        fs(ctx, INK, w=lw * 0.7)
    elif mouth == 'flat':
        line(ctx, [(lx - r * 0.18, my), (lx + r * 0.18, my)], lw)
    elif mouth == 'o':
        circle(ctx, lx, my + r * 0.02, r * 0.11, fill=INK, w=0)
    elif mouth == 'shout':
        ellipse(ctx, lx, my, r * 0.22, r * 0.17, fill=INK, w=0)
    elif mouth == 'frown':
        ctx.new_path(); ctx.arc(lx, my + r * 0.20, r * 0.24, 1.25 * math.pi, 1.75 * math.pi); ink(ctx, lw); ctx.stroke()
    elif mouth == 'smirk':
        ctx.new_path(); ctx.move_to(lx - r * 0.22, my + r * 0.02); ctx.curve_to(lx - r * 0.05, my + r * 0.10, lx + r * 0.12, my + r * 0.06, lx + r * 0.24, my - r * 0.12)
        ink(ctx, lw); ctx.stroke()
    ctx.restore()

def stick(ctx, hip, P, s=1.0):
    lean = math.radians(P.get('lean', 0)); T, R = 115, 40
    up = (math.sin(lean), -math.cos(lean))
    neck = (hip[0] + up[0] * T * s, hip[1] + up[1] * T * s)
    head = (neck[0] + up[0] * (R + 6) * s, neck[1] + up[1] * (R + 6) * s)
    sh = (hip[0] + up[0] * T * 0.84 * s, hip[1] + up[1] * T * 0.84 * s)
    lw = 8 * s
    def seg(o, a1, a2, l1, l2):
        r1 = math.radians(a1); k = (o[0] + math.sin(r1) * l1 * s, o[1] + math.cos(r1) * l1 * s)
        r2 = math.radians(a1 + a2); e = (k[0] + math.sin(r2) * l2 * s, k[1] + math.cos(r2) * l2 * s)
        return k, e
    if P.get('legs', True):
        for key, dflt in (('l', -10), ('r', 10)):
            k, e = seg(hip, P.get(key + 'l1', dflt), P.get(key + 'l2', 0), 64, 64)
            line(ctx, [hip, k, e], lw)
    line(ctx, [hip, neck], lw)
    hands = {}
    if P.get('arms', True):
        for key, dflt in (('l', -18), ('r', 18)):
            tg = P.get(key + 't')
            if tg is not None:
                el, e = ik(sh, tg, 54 * s, 54 * s, P.get(key + 'bend', 1))
            else:
                el, e = seg(sh, P.get(key + 'a1', dflt), P.get(key + 'a2', 0), 54, 54)
            line(ctx, [sh, el, e], lw); hands[key] = e
    circle(ctx, head[0], head[1], R * s, fill=PAPER, w=lw)
    face(ctx, head[0], head[1], R * s, P.get('eyes', 'open'), P.get('mouth', 'smile'), P.get('look', 0), rot=lean)
    return dict(head=head, neck=neck, sh=sh, hands=hands)

def alarm(ctx, cx, cy, r, t, ring=0.0, fc=None, legs=None, fists=False, squash=1.0, rot=0.0,
          hands=(180, 0), legphase=0.0, leglen=0.0):
    ctx.save(); ctx.translate(cx, cy)
    if ring > 0:
        ctx.rotate(0.09 * ring * math.sin(t * 2 * math.pi * 13))
        ctx.translate(ring * 3 * math.sin(t * 2 * math.pi * 21), 0)
    ctx.rotate(rot)
    ctx.translate(0, r * 1.0 * (1 - squash)); ctx.scale(1 + (1 - squash) * 0.7, squash)
    lw = max(4, r * 0.075)
    # legs / feet
    if leglen > 0:
        for s in (-1, 1):
            sw = math.sin(legphase + (0 if s < 0 else math.pi)) * r * 0.35
            hipp = (s * r * 0.4, r * 0.8); foot = (s * r * 0.45 + sw, r * 0.8 + leglen * r)
            line(ctx, [hipp, foot], lw)
            ellipse(ctx, foot[0] + r * 0.12, foot[1], r * 0.2, r * 0.1, fill=INK, w=0)
    else:
        for s in (-1, 1):
            line(ctx, [(s * r * 0.55, r * 0.78), (s * r * 0.75, r * 1.12)], lw * 1.2)
    # hammer + bells
    line(ctx, [(0, -r * 0.95), (0, -r * 1.25)], lw)
    circle(ctx, 0, -r * 1.3, r * 0.08, fill=INK, w=0)
    for s in (-1, 1):
        a = math.radians(-90 + s * 42)
        bx, by = math.cos(a) * r * 1.02, math.sin(a) * r * 1.02
        ctx.save(); ctx.translate(bx, by); ctx.rotate(a + math.pi / 2)
        ctx.new_path(); ctx.arc(0, r * 0.12, r * 0.38, math.pi, 2 * math.pi); ctx.close_path(); fs(ctx, RED, lw)
        ctx.restore()
    if fists:
        for s in (-1, 1):
            sw = math.sin(t * 9 + (0 if s < 0 else 1.7)) * r * 0.12
            p1, p2 = (s * r * 0.95, r * 0.05), (s * r * 1.45, -r * 0.25 + sw)
            line(ctx, [p1, (s * r * 1.35, r * 0.25), p2], lw)
            circle(ctx, p2[0], p2[1], r * 0.17, fill=INK, w=0)
    circle(ctx, 0, 0, r, fill=RED, w=lw)
    circle(ctx, 0, 0, r * 0.78, fill=PAPER, w=lw * 0.7)
    if fc is None:
        for i in range(12):
            a = i * math.pi / 6; r1 = r * (0.62 if i % 3 else 0.56)
            line(ctx, [(math.sin(a) * r1, -math.cos(a) * r1), (math.sin(a) * r * 0.7, -math.cos(a) * r * 0.7)], lw * 0.5)
        hd, md = math.radians(hands[0]), math.radians(hands[1])
        line(ctx, [(0, 0), (math.sin(hd) * r * 0.36, -math.cos(hd) * r * 0.36)], lw * 1.1)
        line(ctx, [(0, 0), (math.sin(md) * r * 0.55, -math.cos(md) * r * 0.55)], lw * 0.8)
        circle(ctx, 0, 0, r * 0.06, fill=INK, w=0)
    else:
        face(ctx, 0, r * 0.02, r * 0.72, fc[0], fc[1], fc[2] if len(fc) > 2 else 0)
    ctx.restore()
    if ring > 0.05:
        k = int(t * 10) % 2
        for s in (-1, 1):
            for i, ang in enumerate((35, 58, 80)):
                a = math.radians(-90 + s * ang)
                d1, d2 = r * (1.55 + 0.1 * k), r * (1.9 + 0.1 * k)
                line(ctx, [(cx + math.cos(a) * d1, cy + math.sin(a) * d1), (cx + math.cos(a) * d2, cy + math.sin(a) * d2)],
                     max(4, r * 0.07), a=clamp(ring))

def zzz(ctx, x, y, t, s=1.0, alpha=1.0):
    for i in range(3):
        ph = (t * 0.55 + i / 3) % 1
        text(ctx, 'Z', int(46 * s), x + ph * 70 * s, y - ph * 130 * s, sc=0.6 + 0.6 * ph,
             alpha=alpha * math.sin(ph * math.pi), font=LAT, color=(60, 70, 120))

def cloud_bubble(ctx, x, y, w, h, tail_to, u=1.0):
    if u <= 0: return
    ctx.save(); ctx.translate(x, y); ctx.scale(u, u); ctx.translate(-x, -y)
    blobs = []
    n = 7
    for i in range(n):
        a = i * 2 * math.pi / n
        blobs.append((x + math.cos(a) * w * 0.42, y + math.sin(a) * h * 0.36, h * 0.36))
    blobs.append((x, y, h * 0.5))
    for bx, by, br in blobs: circle(ctx, bx, by, br, fill=None, w=16)
    for bx, by, br in blobs: circle(ctx, bx, by, br, fill=WHITE, w=0)
    ctx.restore()
    for i, f in enumerate((0.25, 0.5, 0.72)):
        p = lerp2(tail_to, (x - w * 0.25, y + h * 0.45), f)
        circle(ctx, p[0], p[1], (8 + i * 6) * u, fill=WHITE, w=6)

def speech(ctx, x, y, w, h, tail, u=1.0):
    if u <= 0: return
    ctx.save(); cx, cy = x + w / 2, y + h / 2
    ctx.translate(cx, cy); ctx.scale(u, u); ctx.translate(-cx, -cy)
    rrect(ctx, x, y, w, h, 50); fs(ctx, WHITE, 8)
    ctx.new_path(); ctx.move_to(x + 60, y + h - 6); ctx.line_to(*tail); ctx.line_to(x + 140, y + h - 6)
    fs(ctx, WHITE, 8)
    ctx.rectangle(x + 64, y + h - 14, 70, 12); ctx.set_source_rgb(*WHITE); ctx.fill()
    ctx.restore()

def pillow(ctx, x, y, rot=0, s=1.0):
    ellipse(ctx, x, y, 95 * s, 32 * s, fill=WHITE, w=7, rot=rot)
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot)
    line(ctx, [(-40 * s, -4 * s), (-10 * s, 4 * s)], 3, a=0.35); ctx.restore()

def sun(ctx, x, y, r, t, a=1.0):
    for i in range(12):
        ang = i * math.pi / 6 + t * 0.25
        line(ctx, [(x + math.cos(ang) * r * 1.25, y + math.sin(ang) * r * 1.25),
                   (x + math.cos(ang) * r * 1.55, y + math.sin(ang) * r * 1.55)], 7, col=(0.95, 0.62, 0.15), a=a)
    circle(ctx, x, y, r, fill=YEL, w=7, a=a)

def bird(ctx, x, y, t, s=1.0):
    f = math.sin(t * 12) * 0.5
    ctx.new_path(); ctx.move_to(x - 26 * s, y - 10 * s * (1 + f))
    ctx.curve_to(x - 14 * s, y - 14 * s * (1 + f), x - 6 * s, y - 6 * s, x, y)
    ctx.curve_to(x + 6 * s, y - 6 * s, x + 14 * s, y - 14 * s * (1 + f), x + 26 * s, y - 10 * s * (1 + f))
    ink(ctx, 5 * s); ctx.stroke()

def sky(ctx, top, bot, y0=0, y1=H):
    g = cairo.LinearGradient(0, y0, 0, y1); g.add_color_stop_rgb(0, *top); g.add_color_stop_rgb(1, *bot)
    ctx.rectangle(0, y0, W, y1 - y0); ctx.set_source(g); ctx.fill()

def badge(ctx, s, x, y, u, col=RED, size=64):
    if u <= 0: return
    surf, _, w, h = tsurf(s, size, color=(255, 255, 255))
    ctx.save(); ctx.translate(x, y); ctx.scale(u, u); ctx.rotate(-0.05)
    rrect(ctx, -w / 2 - 24, -h / 2 - 6, w + 48, h + 12, 26); fs(ctx, col, 7)
    ctx.restore()
    text(ctx, s, size, x, y, sc=u, rot=-0.05, color=(255, 255, 255))

def cam(ctx, z=1.0, cx=W / 2, cy=H / 2, sx=0, sy=0):
    ctx.translate(W / 2 + sx, H / 2 + sy); ctx.scale(z, z); ctx.translate(-cx, -cy)

def bg(ctx, col=PAPER):
    ctx.rectangle(-200, -200, W + 400, H + 400); ctx.set_source_rgb(*col); ctx.fill()

# ---------------------------------------------------------------- bedroom set
FLOOR = 880
def room(ctx, t, night=False, dawn=0.0):
    bg(ctx)
    # window
    wx, wy, ww, wh = 1500, 190, 300, 300
    ctx.save(); ctx.rectangle(wx, wy, ww, wh); ctx.clip()
    if night: sky(ctx, (0.12, 0.15, 0.32), (0.22, 0.25, 0.45), wy, wy + wh)
    else: sky(ctx, (0.62, 0.80, 0.95), (0.98, 0.88, 0.70), wy, wy + wh)
    if night:
        circle(ctx, wx + 210, wy + 90, 38, fill=(0.98, 0.95, 0.80), w=0)
        for (sx_, sy_) in ((60, 60), (120, 150), (230, 220), (80, 240), (170, 40)):
            circle(ctx, wx + sx_, wy + sy_, 4 + 2 * math.sin(t * 3 + sx_), fill=(1, 1, 0.9), w=0)
    ctx.restore()
    ctx.rectangle(wx, wy, ww, wh); fs(ctx, None, 9)
    line(ctx, [(wx + ww / 2, wy), (wx + ww / 2, wy + wh)], 7); line(ctx, [(wx, wy + wh / 2), (wx + ww, wy + wh / 2)], 7)
    rrect(ctx, wx - 20, wy + wh, ww + 40, 18, 6); fs(ctx, WOOD, 6)
    # floor
    line(ctx, [(-100, FLOOR), (W + 100, FLOOR)], 8)
    # bedside table
    rrect(ctx, 430, 770, 180, 110, 8); fs(ctx, WOOD, 7)
    line(ctx, [(450, 825), (590, 825)], 5)
    circle(ctx, 520, 848, 6, fill=INK, w=0)
    # bed frame
    rrect(ctx, 618, 590, 34, 300, 12); fs(ctx, WOOD, 7)
    rrect(ctx, 1418, 690, 30, 200, 10); fs(ctx, WOOD, 7)
    rrect(ctx, 640, 745, 790, 70, 18); fs(ctx, WHITE, 7)
    line(ctx, [(660, 815), (660, FLOOR)], 8); line(ctx, [(1410, 815), (1410, FLOOR)], 8)

def blanket(ctx, top=668, low=False):
    y = top
    ctx.new_path(); ctx.move_to(770, 760)
    ctx.curve_to(770, y + 30, 790, y, 830, y)
    ctx.curve_to(1000, y - 6, 1150, y + 6, 1250, y - 2)
    ctx.curve_to(1330, y - 10, 1395, y + 10, 1405, y + 50)
    ctx.line_to(1412, 800); ctx.line_to(772, 800); ctx.close_path()
    fs(ctx, BLANKET, 7)
    for i in range(6):
        cx = 860 + i * 95
        line(ctx, [(cx, y + 40), (cx + 40, y + 70)], 4, a=0.25)

def night_tint(ctx, a=0.45):
    ctx.rectangle(-200, -200, W + 400, H + 400); ctx.set_source_rgba(0.08, 0.10, 0.28, a); ctx.fill()

LYING_HIP = (880, 684)
def lying(ctx, eyes='closed', mouth='flat', head_drop=0.0):
    hip = (LYING_HIP[0], LYING_HIP[1] + head_drop * 0.3)
    return stick(ctx, hip, dict(lean=-86 + head_drop * 0.08, arms=False, ll1=88, rl1=92, eyes=eyes, mouth=mouth))

LSH = (782, 677)

# ---------------------------------------------------------------- scenes
def sA1(ctx, t):
    cam(ctx, 1 + 0.03 * t / 2)
    bg(ctx)
    burst(ctx, 960, 360, 260, 200, 14, (1.0, 0.93, 0.75), rot=t * 0.3, w=0)
    alarm(ctx, 960, 370, 120 * pop(t, 0.0, 0.45), t, ring=1.0, fc=('angry', 'grin'), fists=True)
    text(ctx, 'सुबह जल्दी उठने की', 96, 960, 640, sc=pop(t, 0.25), color=(30, 30, 34))
    text(ctx, 'जंग!', 190, 960, 820, sc=pop(t, 1.25, 0.3), rot=-0.04, color=(222, 70, 62), stroke=8, scol=(30, 30, 34))

def sA2(ctx, t):
    lt = t - 1.95
    cam(ctx, 1 + 0.04 * lt / 2.2)
    bg(ctx, (0.97, 0.95, 0.90))
    u = pr(t, 1.95, 3.2)
    hour = lerp(120, 180, u); minute = lerp(-720, 0, u)
    alarm(ctx, 960, 450, 220, t, hands=(hour, minute))
    text(ctx, 'सुबह 6:00 बजे', 110, 960, 830, sc=pop(t, 2.9), color=(222, 70, 62), stroke=6, scol=(255, 255, 255))

def sB(ctx, t):
    z = 1 + 0.03 * pr(t, 4.15, 6.6) + 0.06 * pr(t, 6.6, 7.4)
    sx = sy = 0
    if t > 7.4: sx, sy = 5 * math.sin(t * 53), 4 * math.cos(t * 47)
    cam(ctx, 1.3 * z, 930, 650, sx, sy)
    room(ctx, t, night=True)
    ring = 1.0 if t >= 7.4 else 0.0
    pillow(ctx, 720, 728)
    lying(ctx, 'closed', 'frown' if t > 8.0 else 'flat')
    blanket(ctx)
    pillow_drawn = False
    alarm(ctx, 520, 702, 50, t, ring=ring)
    night_tint(ctx, 0.42 * (1 - 0.35 * ring))
    if t < 7.3: zzz(ctx, 760, 600, t)
    for i, (x, y, tt, r_) in enumerate(((420, 570, 7.4, -0.15), (640, 480, 7.9, 0.12), (450, 400, 8.4, -0.08))):
        text(ctx, 'ट्रिन!', 96, x, y, sc=pop(t, tt, 0.25), rot=r_, color=(232, 74, 66), stroke=7, scol=(255, 255, 255))

def pillow_head(ctx):
    pillow(ctx, 720, 728)

def sC(ctx, t):
    cam(ctx, 1 + 0.03 * (t - 9.5) / 5.2)
    bg(ctx, (0.88, 0.93, 0.99))
    ctx.new_path(); ctx.move_to(1060, -200); ctx.line_to(W + 200, -200); ctx.line_to(W + 200, H + 200); ctx.line_to(860, H + 200); ctx.close_path()
    ctx.set_source_rgb(0.99, 0.88, 0.85); ctx.fill()
    line(ctx, [(1060, -50), (860, H + 50)], 10)
    sway = math.sin(t * 2.0) * 4
    P = dict(lean=-6 + sway * 0.5, eyes='half', mouth='flat', la1=-12, ra1=35, ra2=20, look=0.3)
    info = stick(ctx, (520, 690), P, s=1.6)
    hx, hy = info['hands']['r']
    pillow(ctx, hx + 70, hy + 10, rot=0.5, s=0.9)
    zzz(ctx, 600, 300, t, s=0.9)
    alarm(ctx, 1400, 600, 150, t, ring=0.35, fc=('angry', 'grin'), fists=True)
    text(ctx, 'जंग शुरू!', 110, 960, 150, sc=pop(t, 9.55), rot=-0.03, color=(255, 255, 255), stroke=9, scol=(30, 30, 34))
    text(ctx, 'इंसान', 84, 520, 300, sc=pop(t, 12.4), color=(40, 80, 160), stroke=6, scol=(255, 255, 255))
    text(ctx, 'VS', 210, 960, 560, sc=pop(t, 13.05, 0.3), rot=-0.08, font=LAT, color=(255, 210, 60), stroke=10, scol=(30, 30, 34))
    text(ctx, 'अलार्म', 84, 1400, 300, sc=pop(t, 13.7), color=(200, 50, 45), stroke=6, scol=(255, 255, 255))

def reach_arm(ctx, target):
    el, e = ik(LSH, target, 72, 72, 1)
    line(ctx, [LSH, el, e], 8)
    return e

def sD(ctx, t):
    cam(ctx, 1.3 + 0.05 * (t - 14.7) / 10.2, 930, 620)
    room(ctx, t, night=False)
    slapped = t >= 18.0
    ring = 0.0 if slapped else 1.0
    sq = 1.0
    if 18.0 <= t < 18.6: sq = 1 - 0.28 * math.sin((t - 18.0) / 0.6 * math.pi)
    pillow(ctx, 720, 728)
    lying(ctx, 'closed', 'smile' if t > 19 else 'flat')
    blanket(ctx)
    fc = ('dizzy', 'o') if 18.05 < t < 20.5 else None
    alarm(ctx, 520, 702, 50, t, ring=ring, squash=sq, fc=fc)
    # arm
    rest = (850, 700)
    above = (540, 620); hit = (528, 660)
    if t < 14.9: tg = None
    elif t < 17.4: tg = lerp2(rest, above, pr(t, 14.9, 17.3))
    elif t < 18.0: tg = lerp2(above, (535, 600), pr(t, 17.4, 17.8))
    elif t < 18.6: tg = hit
    elif t < 19.6: tg = lerp2(hit, rest, pr(t, 18.6, 19.6))
    else: tg = None
    if tg is not None: reach_arm(ctx, tg)
    badge(ctx, 'राउंड 1', 700, 330, pop(t, 14.75) * (1 - pr(t, 17.0, 17.4)), col=(0.25, 0.45, 0.80))
    if slapped and t < 19.6:
        u = max(pop(t, 18.0, 0.2), 0.001); fade = 1 - pr(t, 19.2, 19.6)
        ctx.save(); ctx.translate(560, 470); ctx.scale(u, u)
        burst(ctx, 0, 0, 210, 150, 12, YEL, rot=0.1, w=7, a=fade); ctx.restore()
        text(ctx, 'स्नूज़!', 100, 560, 470, sc=u, rot=-0.08, alpha=fade, color=(30, 30, 34))
    if t > 19.6: zzz(ctx, 740, 600, t)
    ub = pop(t, 21.25, 0.4)
    cloud_bubble(ctx, 1080, 380, 520, 230, (760, 610), ub)
    text(ctx, 'बस 5 मिनट और…', 64, 1080, 380, sc=ub, color=(30, 30, 34))

def sE(ctx, t):
    sx = sy = 0
    if 27.6 < t < 31.6 or 31.8 < t < 32.4: sx, sy = 9 * math.sin(t * 61), 7 * math.cos(t * 53)
    cam(ctx, 1 + 0.05 * (t - 24.9) / 9.5, 960, 560, sx, sy)
    bg(ctx)
    line(ctx, [(-100, FLOOR + 60), (W + 100, FLOOR + 60)], 8)
    rrect(ctx, 560, 820, 800, 160, 14); fs(ctx, WOOD, 8)
    # corner of the bed with sleeping hero's blanket
    rrect(ctx, 1500, 640, 600, 130, 30); fs(ctx, BLANKET, 8)
    zzz(ctx, 1640, 560, t, s=0.8, alpha=1 - pr(t, 27.4, 27.8))
    grow = pr(t, 27.5, 28.4)
    r = lerp(170, 235, grow)
    cy = 820 - r * 1.15
    if t < 25.9: fc = ('half', 'flat')
    elif t < 27.5: fc = ('angry', 'smirk')
    else: fc = ('angry', 'shout')
    ring = 0.0 if t < 27.5 else (1.6 if t < 31.7 else 0.5)
    alarm(ctx, 900, cy, r, t, ring=ring, fc=fc, fists=t > 27.5)
    badge(ctx, 'राउंड 2', 960, 110, pop(t, 24.95), col=RED, size=70)
    u = pop(t, 31.75, 0.3)
    speech(ctx, 1200, 150, 640, 280, (1080, 420), u)
    text(ctx, 'उठ जा!', 104, 1520, 240, sc=u, color=(222, 60, 52))
    text(ctx, 'वरना आज तेरी ख़ैर नहीं!', 46, 1520, 345, sc=pop(t, 32.45, 0.3), color=(30, 30, 34))

def sF(ctx, t):
    cam(ctx, 1.33 - 0.03 * (t - 34.4) / 11.2, 900, 600)
    room(ctx, t)
    # pillow path
    P0, P1, P2 = (720, 728), (720, 520), (528, 690)
    if t < 35.2: pp, prot = P0, 0
    elif t < 36.9: pp, prot = lerp2(P0, P1, pr(t, 35.2, 36.8)), lerp(0, -0.25, pr(t, 35.2, 36.8))
    elif t < 39.6: pp, prot = (P1[0], P1[1] - 8 * math.sin((t - 36.9) * 6)), -0.25
    elif t < 40.0: pp, prot = lerp2(P1, P2, pr(t, 39.6, 40.0)), lerp(-0.25, 0.0, pr(t, 39.6, 40.0))
    else:
        wig = 4 * math.sin(t * 30) * (1 - pr(t, 40.0, 41.2))
        pp, prot = (P2[0] + wig, P2[1]), 0.0
    head_drop = pr(t, 35.2, 36.0) * 30
    on_bed = t < 35.2
    if on_bed: pillow(ctx, *pp)
    mouth = 'grin' if 40.7 < t < 42.8 else ('smile' if t > 42.8 else 'flat')
    lying(ctx, 'closed', mouth, head_drop=head_drop)
    blanket(ctx)
    ring = 1.0 if t < 40.0 else 0.0
    alarm(ctx, 520, 702, 50, t, ring=ring)
    if not on_bed:
        pillow(ctx, pp[0], pp[1], rot=prot, s=1.0 if t < 39.6 else lerp(1.0, 1.05, pr(t, 39.6, 40)))
    if 35.2 <= t < 41.2:
        reach_arm(ctx, (pp[0] + 30, pp[1] + 18))
    elif t < 35.2 and t > 34.6:
        reach_arm(ctx, lerp2((850, 700), (760, 720), pr(t, 34.6, 35.2)))
    if 40.0 <= t < 40.6:
        a = 1 - pr(t, 40.0, 40.6)
        for i in range(5):
            ang = math.pi + i * math.pi / 4
            line(ctx, [(528 + math.cos(ang) * 130, 700 + math.sin(ang) * 70), (528 + math.cos(ang) * 175, 700 + math.sin(ang) * 95)], 6, a=a)
    u = pop(t, 37.6, 0.3) * (1 - pr(t, 39.4, 39.7))
    text(ctx, 'तकिया!', 110, 720, 360, sc=u, rot=-0.06, color=(40, 80, 160), stroke=7, scol=(255, 255, 255))
    if t > 43.2: zzz(ctx, 740, 610, t)

ALARM_TABLE = (520, 702)
def alarm_path_G(t):
    """position, legs, ring, rot for the escaping alarm."""
    if t < 48.5: return ALARM_TABLE, 0.0, 0.4 * pr(t, 46.8, 48.4), 0.0, 1.0
    if t < 49.3:
        u = (t - 48.5) / 0.8
        y = ALARM_TABLE[1] - math.sin(u * math.pi) * 160 - 24 * u
        return (ALARM_TABLE[0], y), 1.0 * pr(t, 48.5, 48.8), 1.0, 0.0, 1.0
    base = (ALARM_TABLE[0], ALARM_TABLE[1] - 24)
    if t < 50.6: return base, 1.0, 1.0, 0.0, 1.0
    if t < 51.1:
        sq = 1 - 0.25 * math.sin(pr(t, 50.6, 51.1) * math.pi)
        return base, 1.0, 1.0, 0.0, sq
    floor_y = FLOOR - 50 * 1.8
    if t < 51.75:
        u = pr(t, 51.1, 51.75)
        x = lerp(base[0], 800, u); y = lerp(base[1], floor_y, u) - math.sin(u * math.pi) * 170
        return (x, y), 1.0, 1.0, -0.6 * u, 1.0
    # runs back and forth along the floor
    k = t - 51.75
    x = 1000 + 560 * math.sin(k * 2.3 - 0.37)
    return (x, floor_y - abs(math.sin(k * 14)) * 10), 1.0, 1.0, 0.0, 1.0

def sG(ctx, t):
    cam(ctx, 1.15 + 0.03 * pr(t, 45.6, 47.0) - 0.03 * pr(t, 48.3, 49.0), 960, 600)
    room(ctx, t)
    sit = pr(t, 54.1, 55.4)
    stand = pr(t, 56.6, 57.9)
    # hero
    if stand <= 0:
        hip = lerp2((880, 684), (880, 702), sit)
        lean = lerp(-86, 0, sit)
        eyes = 'closed' if t < 54.0 else ('half' if t < 55.0 else 'angry')
        mouth = 'smile' if t < 54.0 else ('flat' if t < 55.0 else 'frown')
        P = dict(lean=lean, ll1=88, rl1=92, eyes=eyes, mouth=mouth, arms=sit > 0.5, la1=40, la2=40, ra1=50, ra2=30)
        stick(ctx, hip, P)
        btop = lerp(668, 712, sit)
        blanket(ctx, btop)
    else:
        blanket(ctx, 712)
        hip = (lerp(880, 1560, stand), lerp(702, FLOOR - 128, stand) - math.sin(stand * math.pi) * 60)
        P = dict(lean=lerp(0, 8, stand), ll1=lerp(88, -8, stand), rl1=lerp(92, 10, stand),
                 eyes='angry', mouth='frown', la1=-30, la2=-40, ra1=30, ra2=40, look=-0.6)
        stick(ctx, hip, P)
    pos, legs, ring, rot, sq = alarm_path_G(t)
    if t < 48.5:
        alarm(ctx, pos[0], pos[1], 50, t, ring=ring)
        wig = math.sin(t * 25) * 6 * pr(t, 46.5, 48.4)
        pillow(ctx, 528 + wig, 690, rot=wig * 0.01, s=1.05)
        if t > 47.0:
            text(ctx, '?!', 64, 560, 600, sc=pop(t, 47.0), font=LAT, color=(222, 60, 52))
    else:
        # pillow flies off to the floor
        u = pr(t, 48.5, 49.4)
        px = lerp(528, 300, u); py = lerp(690, FLOOR - 30, u) - math.sin(u * math.pi) * 200
        pillow(ctx, px, py, rot=lerp(0, 0.4, u))
        alarm(ctx, pos[0], pos[1], 50, t, ring=ring, legphase=t * 18, leglen=0.9 * legs, rot=rot, squash=sq,
              fc=('angry', 'grin'))
    u = pop(t, 45.7, 0.3) * (1 - pr(t, 48.2, 48.5))
    if u > 0:
        ctx.save(); ctx.translate(960, 260); ctx.scale(u, u)
        burst(ctx, 0, 0, 230, 165, 14, YEL, rot=t * 0.4, w=7); ctx.restore()
        text(ctx, 'ट्विस्ट!', 110, 960, 260, sc=u, rot=-0.05, color=(30, 30, 34))

def sH(ctx, t):
    cam(ctx, 1 + 0.04 * (t - 58.0) / 5.5, 1000, 560)
    light = pr(t, 60.8, 63.2)
    bg(ctx)
    wx, wy, ww, wh = 1250, 210, 430, 420
    ctx.save(); ctx.rectangle(wx, wy, ww, wh); ctx.clip()
    sky(ctx, (lerp(0.55, 0.62, light), lerp(0.70, 0.82, light), 0.95), (1.0, lerp(0.80, 0.88, light), lerp(0.60, 0.55, light)), wy, wy + wh)
    sun(ctx, wx + 250, wy + wh + 40 - 200 * light, 70, t)
    ctx.restore()
    ctx.rectangle(wx, wy, ww, wh); fs(ctx, None, 10)
    line(ctx, [(wx + ww / 2, wy), (wx + ww / 2, wy + wh)], 7); line(ctx, [(wx, wy + wh / 2), (wx + ww, wy + wh / 2)], 7)
    rrect(ctx, wx - 30, wy + wh, ww + 60, 22, 6); fs(ctx, WOOD, 7)
    if light > 0:
        ctx.new_path(); ctx.move_to(wx, wy + wh); ctx.line_to(wx + ww, wy + wh); ctx.line_to(wx + ww - 60, FLOOR); ctx.line_to(wx - 420, FLOOR); ctx.close_path()
        ctx.set_source_rgba(1.0, 0.85, 0.40, 0.28 * light); ctx.fill()
    ctx.rectangle(-2000, FLOOR, W + 4000, 3000); ctx.set_source_rgb(0.86, 0.72, 0.56); ctx.fill()
    line(ctx, [(-100, FLOOR), (W + 100, FLOOR)], 8)
    # alarm runs to the window and hops onto the sill
    floor_y = FLOOR - 90
    sill_y = wy + wh - 90
    if t < 59.8:
        x = lerp(380, 1160, pr(t, 58.0, 59.8)); y = floor_y - abs(math.sin(t * 14)) * 10; ring = 1
    elif t < 60.4:
        u = pr(t, 59.8, 60.4); x = lerp(1160, 1470, u); y = lerp(floor_y, sill_y, u) - math.sin(u * math.pi) * 160; ring = 1
    else:
        x, y = 1470, sill_y; ring = 1.0 - pr(t, 60.6, 61.0)
    alarm(ctx, x, y, 50, t, ring=ring, legphase=t * 18 if t < 60.4 else 0, leglen=0.9,
          fc=('angry', 'grin') if t < 61.0 else ('happy', 'smile'))
    # hero runs after it
    if t < 60.7:
        hx = lerp(40, 1060, pr(t, 58.1, 60.7)); ph = t * 2 * math.pi * 2.2
        hip = (hx, FLOOR - 124 - abs(math.sin(ph)) * 10)
        P = dict(lean=14, ll1=35 * math.sin(ph), ll2=-40 * (0.5 + 0.5 * math.cos(ph)),
                 rl1=-35 * math.sin(ph), rl2=-40 * (0.5 - 0.5 * math.cos(ph)),
                 la1=-45 * math.sin(ph), la2=70, ra1=45 * math.sin(ph), ra2=70, eyes='angry', mouth='shout', look=0.8)
    else:
        hip = (1060, FLOOR - 128)
        wonder = t > 61.6
        P = dict(lean=lerp(10, -4, pr(t, 60.7, 61.2)), eyes='wide' if wonder else 'angry', mouth='o' if wonder else 'frown',
                 look=0.9, la1=-20, ra1=lerp(20, 140, pr(t, 62.0, 62.6)), ra2=lerp(0, -60, pr(t, 62.0, 62.6)))
    stick(ctx, hip, P)

def sI(ctx, t):
    lt = t - 63.5
    cam(ctx, 1.06 - 0.06 * pr(t, 63.5, 71.2))
    sky(ctx, (0.55, 0.78, 0.96), (1.0, 0.86, 0.66), -200, 760)
    sy_ = lerp(760, 360, sm(lt / 2.2))
    sun(ctx, 1180, sy_, 105, t)
    for i, (cx_, cy_) in enumerate(((300, 220), (760, 160), (1600, 250))):
        x = cx_ + lt * (14 + 4 * i)
        for dx, dy, r in ((0, 0, 50), (55, 12, 40), (-50, 14, 38)):
            circle(ctx, x + dx, cy_ + dy, r, fill=WHITE, w=0, a=0.95)
    # hills
    ctx.new_path(); ctx.move_to(-200, 760); ctx.curve_to(300, 560, 700, 600, 1000, 720)
    ctx.curve_to(1300, 600, 1700, 580, W + 200, 720); ctx.line_to(W + 200, H + 1500); ctx.line_to(-200, H + 1500); ctx.close_path()
    fs(ctx, (0.66, 0.84, 0.58), 8)
    # road
    ru = pr(t, 66.4, 67.4)
    if ru > 0:
        ctx.save(); ctx.rectangle(-200, lerp(H + 200, 600, ru), W + 400, 2000); ctx.clip()
        ctx.new_path(); ctx.move_to(940, 690); ctx.line_to(1010, 690); ctx.line_to(2100, H + 1500); ctx.line_to(-180, H + 1500); ctx.close_path()
        fs(ctx, (0.80, 0.80, 0.82), 8)
        for k in range(9):
            y0 = 720 + k * k * 14 + k * 30
            line(ctx, [(975, y0), (975, y0 + 12 + k * 8)], 4 + k, col=WHITE)
        ctx.restore()
    # tree
    sw = math.sin(t * 2.6) * (0.04 + 0.05 * pr(t, 65.0, 65.6))
    ctx.save(); ctx.translate(330, 860); ctx.rotate(sw)
    line(ctx, [(0, 0), (0, -260)], 14)
    for dx, dy, r in ((0, -330, 110), (-80, -270, 80), (85, -270, 80)):
        circle(ctx, dx, dy, r, fill=(0.50, 0.75, 0.45), w=8)
    ctx.restore()
    # wind
    wa = pr(t, 65.0, 65.5)
    if wa > 0:
        for i in range(4):
            x = ((t * 520 + i * 470) % (W + 600)) - 300; y = 300 + i * 90
            ctx.new_path(); ctx.move_to(x, y)
            ctx.curve_to(x + 80, y - 30, x + 160, y + 30, x + 240, y)
            ink(ctx, 5, (0.35, 0.55, 0.75), 0.7 * wa); ctx.stroke()
    # birds
    if t > 68.2:
        for i in range(4):
            bx = -100 + (t - 68.2) * (180 + i * 25) + i * 90
            bird(ctx, bx, 330 + i * 45 + 15 * math.sin(t * 2 + i), t + i, s=1.2 - 0.1 * i)

def sJ(ctx, t):
    cam(ctx, 1.12 + 0.06 * (t - 71.2) / 13.1, 960, 600)
    sky(ctx, (0.60, 0.80, 0.96), (1.0, 0.88, 0.70), -200, H + 200)
    sun(ctx, 1560, 260, 95, t)
    for (cx_, cy_) in ((400, 170), (1050, 120)):
        x = cx_ + (t - 71.2) * 10
        for dx, dy, r in ((0, 0, 46), (50, 10, 36), (-46, 12, 34)):
            circle(ctx, x + dx, cy_ + dy, r, fill=WHITE, w=0)
    # distant hills
    ctx.new_path(); ctx.move_to(-200, 700); ctx.curve_to(500, 560, 900, 620, 1300, 660); ctx.curve_to(1600, 600, 1800, 620, W + 200, 650)
    ctx.line_to(W + 200, H + 200); ctx.line_to(-200, H + 200); ctx.close_path(); fs(ctx, (0.72, 0.86, 0.64), 7)
    # balcony floor and railing
    ctx.rectangle(-2000, FLOOR, W + 4000, 3000); fs(ctx, (0.90, 0.84, 0.76), 0)
    line(ctx, [(-100, FLOOR), (W + 100, FLOOR)], 8)
    line(ctx, [(-100, 640), (W + 100, 640)], 12); line(ctx, [(-100, 840), (W + 100, 840)], 8)
    for x in range(-40, W + 80, 95):
        line(ctx, [(x, 640), (x, 840)], 6)
    # small table
    rrect(ctx, 1000, 760, 150, 16, 6); fs(ctx, WOOD, 6)
    line(ctx, [(1075, 776), (1075, FLOOR)], 8); line(ctx, [(1030, FLOOR), (1120, FLOOR)], 8)
    # alarm relaxing on the railing
    alarm(ctx, 1330, 640 - 66, 48, t, fc=('closed', 'smile'))
    zzz(ctx, 1370, 500, t, s=0.6)
    # chair
    line(ctx, [(700, 560), (720, 750)], 9)
    line(ctx, [(715, 750), (905, 750)], 10)
    line(ctx, [(725, 750), (715, FLOOR)], 8); line(ctx, [(895, 750), (905, FLOOR)], 8)
    # hero seated with chai
    has_cup = t >= 72.2
    sip = pr(t, 75.0, 75.6) * (1 - pr(t, 76.6, 77.2))
    hand_t = lerp2((905, 650), (868, 575), sip)
    happy = t > 74.6
    P = dict(lean=-4, ll1=86, ll2=-86, rl1=90, rl2=-90, eyes='happy' if happy else 'open',
             mouth='smile', la1=40, la2=50, rt=hand_t if has_cup else None, ra1=40, ra2=60, look=0.4)
    info = stick(ctx, (760, 738), P)
    if has_cup:
        hx, hy = info['hands']['r']
        s = pop(t, 72.2, 0.3)
        ctx.save(); ctx.translate(hx + 16, hy - 6); ctx.scale(s, s)
        ctx.new_path(); ctx.move_to(-26, -30); ctx.line_to(26, -30); ctx.line_to(20, 22); ctx.line_to(-20, 22); ctx.close_path()
        fs(ctx, WHITE, 6)
        ellipse(ctx, 0, -28, 24, 6, fill=(0.62, 0.40, 0.22), w=0)
        ctx.new_path(); ctx.arc(30, -6, 13, -math.pi / 2, math.pi / 2); ink(ctx, 6); ctx.stroke()
        for i in range(3):
            x0 = -14 + i * 14; ph = t * 3 + i
            ctx.new_path(); ctx.move_to(x0, -42)
            ctx.curve_to(x0 + 10 * math.sin(ph), -62, x0 - 10 * math.sin(ph), -82, x0 + 6 * math.sin(ph), -100)
            ink(ctx, 4, (0.5, 0.5, 0.55), 0.7); ctx.stroke()
        ctx.restore()
    if 76.6 < t < 79.7:
        for i in range(5):
            ph = ((t - 76.6) * 0.5 + i * 0.2) % 1
            text(ctx, '✦', 46, 620 + i * 70, 520 - ph * 160, alpha=math.sin(ph * math.pi), color=(245, 160, 40),
                 font='/usr/share/fonts/truetype/freefont/FreeSans.ttf')
    # result board
    ub = pop(t, 79.65, 0.3)
    if ub > 0:
        ctx.save(); ctx.translate(960, 220); ctx.scale(ub, ub)
        rrect(ctx, -380, -150, 760, 300, 34); fs(ctx, WHITE, 8); ctx.restore()
        text(ctx, 'जंग: हार गया', 66, 960, 150, sc=ub, color=(120, 120, 128))
        if t > 79.65:
            line(ctx, [(760, 152), (lerp(760, 1160, pr(t, 80.4, 80.9)), 152)], 6, col=(0.75, 0.2, 0.2), a=pr(t, 80.4, 80.45))
        us = pop(t, 81.6, 0.3)
        text(ctx, 'दिन: जीत लिया!', 92, 960, 270, sc=us * lerp(1.6, 1.0, clamp((t - 81.6) / 0.3)), rot=-0.05,
             color=(30, 150, 70), stroke=6, scol=(255, 255, 255))

def sK(ctx, t):
    cam(ctx, 1.0)
    bg(ctx)
    sl = pr(t, 84.3, 84.9)
    hlA = pr(t, 87.4, 87.6) * (1 - pr(t, 88.3, 88.5))
    hlB = pr(t, 88.4, 88.6)
    for side, (x0, col, title) in enumerate(((260, (0.99, 0.87, 0.84), 'टीम अलार्म'), (1040, (0.86, 0.92, 0.99), 'टीम आप'))):
        off = (1 - sl) * (-900 if side == 0 else 900)
        hl = hlA if side == 0 else hlB
        cx, cy = x0 + 310 + off, 520
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + 0.06 * hl, 1 + 0.06 * hl)
        rrect(ctx, -310, -320, 620, 640, 40); fs(ctx, col, 8 + 6 * hl, col=(RED if side == 0 else (0.25, 0.45, 0.80)) if hl > 0.1 else INK)
        ctx.restore()
        text(ctx, title, 76, cx, cy - 240 * (1 + 0.06 * hl), sc=1 + 0.06 * hl, color=(30, 30, 34))
        if side == 0:
            alarm(ctx, cx, cy + 40, 120, t, ring=0.6 * hlA, fc=('angry', 'grin'), fists=True)
        else:
            wave = math.sin(t * 8) * 18
            stick(ctx, (cx, cy + 120), dict(eyes='happy', mouth='grin', ra1=150 + wave, ra2=25, la1=-25), s=1.15)
    text(ctx, 'आप किसकी टीम में?', 78, 960, 110, sc=pop(t, 84.6), color=(30, 30, 34))
    if t > 89.6:
        b = abs(math.sin((t - 89.6) * 5)) * 20
        u = pop(t, 89.6)
        ctx.save(); ctx.translate(960, 860 + b); ctx.scale(u, u)
        ctx.new_path(); ctx.move_to(-28, -60); ctx.line_to(28, -60); ctx.line_to(28, -10); ctx.line_to(58, -10)
        ctx.line_to(0, 45); ctx.line_to(-58, -10); ctx.line_to(-28, -10); ctx.close_path(); fs(ctx, RED, 7)
        ctx.restore()

SCENES = [(0, 1.95, sA1), (1.95, 4.15, sA2), (4.15, 9.5, sB), (9.5, 14.7, sC), (14.7, 24.9, sD),
          (24.9, 34.4, sE), (34.4, 45.6, sF), (45.6, 58.0, sG), (58.0, 63.5, sH), (63.5, 71.2, sI),
          (71.2, 84.3, sJ), (84.3, DUR + 1, sK)]

CAPS = [
    (2.0, 4.1, 'सुबह के ठीक छह बजे…'),
    (4.2, 6.5, 'कमरे में एकदम सन्नाटा।'),
    (6.6, 9.4, 'और फिर… ट्रिन ट्रिन ट्रिन!'),
    (9.5, 12.3, 'शुरू हो गई दुनिया की सबसे पुरानी जंग,'),
    (12.4, 14.6, 'इंसान बनाम अलार्म।'),
    (14.7, 17.9, 'हमारे हीरो ने आँखें खोले बिना ही पहला वार किया…'),
    (17.95, 18.8, 'स्नूज़!'),
    (18.85, 21.3, 'और दिल से एक ही आवाज़ आई,'),
    (21.4, 24.8, 'बस पाँच मिनट और भाई, बस पाँच मिनट।'),
    (24.9, 27.4, 'पर अलार्म भी कोई कच्चा खिलाड़ी नहीं था।'),
    (27.5, 30.3, 'ठीक पाँच मिनट बाद वो और ज़ोर से चीख़ा,'),
    (30.45, 31.7, 'जैसे कह रहा हो,'),
    (31.8, 34.3, 'उठ जा, वरना आज तेरी ख़ैर नहीं!'),
    (34.4, 37.5, 'हीरो ने अपना सबसे बड़ा हथियार निकाला…'),
    (37.55, 38.5, 'तकिया!'),
    (38.55, 40.6, 'अलार्म को तकिये के नीचे दबाया,'),
    (40.7, 42.7, 'चेहरे पर जीत वाली मुस्कान आई,'),
    (42.8, 45.5, 'और वो फिर से नींद की दुनिया में चला गया।'),
    (45.6, 48.4, 'लेकिन कहानी में असली ट्विस्ट तो अब आया।'),
    (48.5, 50.5, 'अलार्म तकिये के नीचे से निकला,'),
    (50.6, 53.9, 'बिस्तर से कूदा, और पूरे कमरे में भागने लगा!'),
    (54.0, 56.5, 'अब हीरो के पास कोई रास्ता नहीं बचा।'),
    (56.6, 57.9, 'उसे उठना ही पड़ा।'),
    (58.0, 60.7, 'वो अलार्म के पीछे भागा, खिड़की तक पहुँचा…'),
    (60.8, 63.4, 'और तभी उसकी नज़र बाहर गई।'),
    (63.5, 66.4, 'उगता हुआ सूरज, ठंडी हवा,'),
    (66.5, 68.3, 'ख़ाली शांत सड़कें,'),
    (68.4, 71.1, 'और कहीं दूर चिड़ियों की चहचहाहट।'),
    (71.2, 74.5, 'उसने एक कप गरम चाय बनाई, बालकनी में बैठा,'),
    (74.6, 76.7, 'और पहली बार महसूस किया'),
    (76.8, 79.5, 'कि सुबह इतनी ख़ूबसूरत भी हो सकती है।'),
    (79.65, 81.5, 'जंग वो हार गया था…'),
    (81.6, 84.2, 'पर आज का दिन वो जीत चुका था।'),
    (84.3, 87.3, 'तो अब बताइए, कल सुबह आप किसकी टीम में हैं?'),
    (87.4, 89.5, 'अलार्म की… या अपनी?'),
    (89.6, 91.6, 'जवाब कमेंट में ज़रूर लिखिए!'),
]

def caption(ctx, t):
    for a, b, s in CAPS:
        if a <= t < b:
            u = clamp((t - a) / 0.12); out = 1 - clamp((t - (b - 0.08)) / 0.08)
            surf, _, w, h = tsurf(s, 54, color=(28, 28, 32))
            sc = 0.94 + 0.06 * u
            ctx.save(); ctx.translate(960, 1000); ctx.scale(sc, sc)
            rrect(ctx, -w / 2 - 28, -h / 2 - 4, w + 56, h + 8, 30)
            ctx.set_source_rgba(1, 1, 1, 0.9 * u * out); ctx.fill_preserve()
            ink(ctx, 3, INK, 0.5 * u * out); ctx.stroke()
            ctx.restore()
            text(ctx, s, 54, 960, 1000, sc=sc, alpha=u * out, color=(28, 28, 32))

def frame(ctx, t):
    for a, b, f in SCENES:
        if a <= t < b:
            ctx.save(); f(ctx, t); ctx.restore()
            fl = 1 - clamp((t - a) / 0.16)
            if a > 0 and fl > 0:
                ctx.rectangle(0, 0, W, H); ctx.set_source_rgba(1, 1, 1, 0.55 * fl); ctx.fill()
            break
    caption(ctx, t)
    fo = clamp((t - (DUR - 0.5)) / 0.5)
    fi = 1 - clamp(t / 0.25)
    if fo > 0 or fi > 0:
        ctx.rectangle(0, 0, W, H); ctx.set_source_rgba(*PAPER, max(fo, fi)); ctx.fill()

def main():
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    if len(sys.argv) > 1 and sys.argv[1] == '--stills':
        for ts in sys.argv[2:]:
            t = float(ts); ctx = cairo.Context(surf); frame(ctx, t)
            surf.write_to_png(f'stills/t{t:06.2f}.png')
        return
    out = sys.argv[1] if len(sys.argv) > 1 else 'video_only.mp4'
    n = int(round(DUR * FPS))
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS),
                          '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out],
                         stdin=subprocess.PIPE)
    for i in range(n):
        t = i / FPS
        ctx = cairo.Context(surf); frame(ctx, t); surf.flush()
        p.stdin.write(bytes(surf.get_data()))
        if i % 240 == 0: print(f'frame {i}/{n}', flush=True)
    p.stdin.close(); p.wait()

if __name__ == '__main__':
    main()

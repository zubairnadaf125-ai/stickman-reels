#!/usr/bin/env python3
"""Graphics standard v2 toolkit for 9:16 reels (1080x1920).
Mood grading, grain, vignette, particles, parallax helpers, transitions, kinetic text, characters with
breathing/blinks, and Hinglish word-by-word captions. Scene code lives per reel (reels/<slug>/scenes.py)."""
import math, os, sys, subprocess
import numpy as np
import cairo

sys.path.insert(0, os.path.dirname(__file__))
import render as R                                     # drawing primitives + text rasteriser
from render import (clamp, sm, pr, pop, back, lerp, lerp2, line, circle, ellipse, rrect, fs, ink, burst, ik, face)

CW, CH, FPS = 1080, 1920, 24
FONTS = '/home/user/stickman-video-director/skills/directing-stickman-videos/assets/fonts/'
ANTON = FONTS + 'Anton.ttf'
POP = FONTS + 'Poppins-ExtraBold.ttf'
INK = (0.10, 0.10, 0.12)
PAPER = (0.985, 0.972, 0.945)
WHITE = (1, 1, 1)

def hrand(i, k=0):
    """deterministic pseudo-random in [0,1)"""
    x = math.sin(i * 127.1 + k * 311.7) * 43758.5453
    return x - math.floor(x)

# ---------------------------------------------------------------- text
def ktext(ctx, s, size, x, y, t=None, t0=0.0, style='pop', color=(255, 255, 255), font=ANTON,
          stroke=0, scol=(20, 20, 24), depth=0, alpha=1.0, rot=0.0, dur=0.35):
    """kinetic text: pop | stamp | slide | type | fade; depth>0 adds a stacked 3D shadow."""
    if t is not None and t < t0: return
    u = 1.0 if t is None else clamp((t - t0) / dur)
    sc, a, dx, txt = 1.0, alpha, 0.0, s
    if style == 'pop': sc = back(u)
    elif style == 'stamp':
        sc = lerp(2.4, 1.0, sm(u)) if u < 1 else 1.0; a = alpha * clamp(u * 3)
    elif style == 'slide': dx = (1 - sm(u)) * 600; a = alpha * u
    elif style == 'fade': a = alpha * u
    elif style == 'type':
        n = int(len(s) * clamp((t - t0) / max(dur, 0.01))) if t is not None else len(s)
        txt = s[:max(n, 0)]
        if not txt: return
    if sc <= 0.01 or a <= 0.01: return
    surf, _, w, h = R.tsurf(txt, size, color, font, stroke, scol)
    ox = -w / 2
    if style == 'type':
        fw = R.tsurf(s, size, color, font, stroke, scol)[2]; ox = -fw / 2
    for k in range(depth, 0, -1):
        ctx.save(); ctx.translate(x + dx + k * 2.2, y + k * 2.8); ctx.rotate(rot); ctx.scale(sc, sc)
        ctx.set_source_rgba(0, 0, 0, a * (0.55 if k == depth else 0.35)); ctx.mask_surface(surf, ox, -h / 2); ctx.restore()
    ctx.save(); ctx.translate(x + dx, y); ctx.rotate(rot); ctx.scale(sc, sc)
    ctx.set_source_surface(surf, ox, -h / 2); ctx.paint_with_alpha(min(1, a)); ctx.restore()

def stamp_box(ctx, s, x, y, t, t0, col=(0.85, 0.12, 0.12), size=110, rot=-0.18):
    if t < t0: return
    u = clamp((t - t0) / 0.22)
    sc = lerp(2.2, 1.0, sm(u))
    surf, _, w, h = R.tsurf(s, size, (int(col[0] * 255), int(col[1] * 255), int(col[2] * 255)), ANTON)
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc)
    rrect(ctx, -w / 2 - 26, -h / 2 - 8, w + 52, h + 16, 18); ink(ctx, 12, col, clamp(u * 3)); ctx.stroke()
    rrect(ctx, -w / 2 - 40, -h / 2 - 22, w + 80, h + 44, 24); ink(ctx, 5, col, clamp(u * 3)); ctx.stroke()
    ctx.set_source_surface(surf, -w / 2, -h / 2); ctx.paint_with_alpha(clamp(u * 3)); ctx.restore()

# ---------------------------------------------------------------- characters
def fig(ctx, hip, t, s=1.0, lean=0.0, legs=((-10, 0), (10, 0)), arms=((-18, 0), (18, 0)), targets=(None, None),
        eyes='open', mouth='smile', look=0.0, col=INK, head_fill=PAPER, hair='part', scarf=None, breathe=True,
        blink=True, faceless=False, lw=9):
    """stick figure with breathing, blinking, hair and optional scarf. returns dict(head, hands, neck)."""
    by = math.sin(t * 2.2) * 2.5 if breathe else 0
    hip = (hip[0], hip[1] - by * 0.4)
    L = math.radians(lean); T, Rh = 115, 40
    up = (math.sin(L), -math.cos(L))
    neck = (hip[0] + up[0] * T * s, hip[1] + up[1] * T * s - by)
    head = (neck[0] + up[0] * (Rh + 6) * s, neck[1] + up[1] * (Rh + 6) * s)
    sh = (hip[0] + up[0] * T * 0.84 * s, hip[1] + up[1] * T * 0.84 * s - by)
    w = lw * s
    def seg(o, a1, a2, l1, l2):
        r1 = math.radians(a1); k = (o[0] + math.sin(r1) * l1 * s, o[1] + math.cos(r1) * l1 * s)
        r2 = math.radians(a1 + a2); e = (k[0] + math.sin(r2) * l2 * s, k[1] + math.cos(r2) * l2 * s)
        return k, e
    for a1, a2 in legs:
        k, e = seg(hip, a1, a2, 64, 64); line(ctx, [hip, k, e], w, col)
    line(ctx, [hip, neck], w, col)
    hands = []
    for (a1, a2), tg in zip(arms, targets):
        if tg is not None: el, e = ik(sh, tg, 56 * s, 56 * s, 1 if tg[0] >= sh[0] else -1)
        else: el, e = seg(sh, a1 + math.sin(t * 2.2) * 2, a2, 54, 54)
        line(ctx, [sh, el, e], w, col); hands.append(e)
    if scarf:
        ctx.save(); ctx.translate(*neck); ctx.rotate(L)
        rrect(ctx, -26 * s, -6 * s, 52 * s, 18 * s, 8 * s); fs(ctx, scarf, 5 * s)
        ctx.new_path(); ctx.move_to(10 * s, 8 * s); ctx.line_to(22 * s + math.sin(t * 5) * 6 * s, 52 * s); ctx.line_to(4 * s, 52 * s)
        ctx.close_path(); fs(ctx, scarf, 5 * s); ctx.restore()
    circle(ctx, head[0], head[1], Rh * s, fill=head_fill, w=w, col=col)
    ctx.save(); ctx.translate(*head); ctx.rotate(L)
    if hair == 'part':
        ctx.new_path(); ctx.arc(0, 0, Rh * s, math.pi * 1.02, math.pi * 1.98)
        ctx.curve_to(Rh * 0.6 * s, -Rh * 0.55 * s, -Rh * 0.2 * s, -Rh * 0.75 * s, -Rh * 0.98 * s, -Rh * 0.2 * s)
        ctx.close_path(); ctx.set_source_rgb(*col); ctx.fill()
    ctx.restore()
    if not faceless:
        e = eyes
        if blink and eyes in ('open', 'wide') and (t % 3.3) < 0.12: e = 'closed'
        face(ctx, head[0], head[1] + 4 * s, Rh * s, e, mouth, look, rot=L)
    return dict(head=head, hands=hands, neck=neck)

def shadow(ctx, x, y, rx, ry=None, a=0.18):
    ellipse(ctx, x, y, rx, ry or rx * 0.18, fill=(0, 0, 0), w=0, a=a)

# ---------------------------------------------------------------- environment helpers
def vgrad(ctx, stops, y0=-200, y1=CH + 200, x0=-400, x1=CW + 400):
    g = cairo.LinearGradient(0, y0, 0, y1)
    for o, c in stops: g.add_color_stop_rgb(o, *c)
    ctx.rectangle(x0, y0, x1 - x0, y1 - y0); ctx.set_source(g); ctx.fill()

def glow(ctx, x, y, r, col, a=0.6):
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    g.add_color_stop_rgba(0, *col, a); g.add_color_stop_rgba(1, *col, 0)
    ctx.rectangle(x - r, y - r, 2 * r, 2 * r); ctx.set_source(g); ctx.fill()

def rays(ctx, x, y, n, length, col, a, t, spread=0.09):
    for i in range(n):
        ang = i * 2 * math.pi / n + t * 0.08
        ctx.new_path(); ctx.move_to(x, y)
        ctx.line_to(x + math.cos(ang) * length, y + math.sin(ang) * length)
        ctx.line_to(x + math.cos(ang + spread) * length, y + math.sin(ang + spread) * length); ctx.close_path()
        ctx.set_source_rgba(*col, a); ctx.fill()

def particles(ctx, t, kind, n=60, area=(0, 0, CW, CH), seed=0, a=1.0):
    x0, y0, w, h = area
    for i in range(n):
        r1, r2, r3 = hrand(i, seed), hrand(i, seed + 1), hrand(i, seed + 2)
        if kind == 'dust':        # golden motes floating
            x = x0 + (r1 * w + math.sin(t * 0.6 + i) * 30) % w
            y = y0 + (r2 * h - t * (8 + r3 * 14)) % h
            circle(ctx, x, y, 2 + r3 * 4, fill=(1.0, 0.88, 0.55), w=0, a=a * (0.35 + 0.4 * math.sin(t * 2 + i) ** 2))
        elif kind == 'snow':
            x = x0 + (r1 * w + math.sin(t * 1.2 + i) * 40 + t * 25) % w
            y = y0 + (r2 * h + t * (90 + r3 * 120)) % h
            circle(ctx, x, y, 3 + r3 * 6, fill=WHITE, w=0, a=a * 0.85)
        elif kind == 'ash':
            x = x0 + (r1 * w + math.sin(t * 0.8 + i) * 50) % w
            y = y0 + (r2 * h + t * (40 + r3 * 50)) % h
            circle(ctx, x, y, 2 + r3 * 4, fill=(0.75, 0.75, 0.75), w=0, a=a * 0.6)
        elif kind == 'ember':
            x = x0 + (r1 * w + math.sin(t * 2 + i) * 30) % w
            y = y0 + h - (r2 * h + t * (120 + r3 * 160)) % h
            circle(ctx, x, y, 2 + r3 * 4, fill=(1.0, 0.55 + 0.3 * r3, 0.15), w=0, a=a * (0.5 + 0.5 * math.sin(t * 9 + i)))
        elif kind == 'smoke':
            ph = (t * 0.12 + r1) % 1
            x = x0 + r2 * w + math.sin(ph * 6 + i) * 40
            y = y0 + h - ph * h
            glow(ctx, x, y, 60 + ph * 180, (0.25, 0.25, 0.27), a * 0.45 * math.sin(ph * math.pi))

# ---------------------------------------------------------------- post: grade, grain, vignette
GRADES = {
    'warm': ((1.0, 0.72, 0.38), 0.22, 0.0),       # soft-light tint colour, tint alpha, desaturation
    'gold': ((1.0, 0.80, 0.45), 0.28, 0.0),
    'neutral': ((1, 1, 1), 0.0, 0.0),
    'cold': ((0.45, 0.62, 0.95), 0.30, 0.25),
    'dark': ((0.30, 0.32, 0.40), 0.35, 0.70),
    'mono': ((0.5, 0.5, 0.5), 0.0, 0.95),
}
def grade(ctx, mood_a, mood_b=None, u=0.0):
    def apply(m, k):
        col, ta, des = GRADES[m]
        if des > 0:
            ctx.set_operator(cairo.OPERATOR_HSL_SATURATION)
            ctx.rectangle(0, 0, CW, CH); ctx.set_source_rgba(0.5, 0.5, 0.5, des * k); ctx.fill()
        if ta > 0:
            ctx.set_operator(cairo.OPERATOR_SOFT_LIGHT)
            ctx.rectangle(0, 0, CW, CH); ctx.set_source_rgba(*col, ta * k); ctx.fill()
        ctx.set_operator(cairo.OPERATOR_OVER)
    apply(mood_a, 1 - u if mood_b else 1)
    if mood_b: apply(mood_b, u)

_grain = []
def grain(ctx, t, a=0.07):
    if not _grain:
        rng = np.random.default_rng(7)
        for _ in range(4):
            n = (rng.random((CH // 2, CW // 2)) * 255).astype(np.uint8)
            arr = np.dstack([n, n, n, np.full_like(n, 255)])
            buf = bytearray(arr.tobytes())
            _grain.append((cairo.ImageSurface.create_for_data(buf, cairo.FORMAT_ARGB32, CW // 2, CH // 2, CW * 2), buf))
    s = _grain[int(t * 12) % 4][0]
    ctx.save(); ctx.set_operator(cairo.OPERATOR_OVERLAY); ctx.scale(2, 2)
    ctx.set_source_surface(s, 0, 0); ctx.paint_with_alpha(a); ctx.restore()

def vignette(ctx, a=0.35):
    g = cairo.RadialGradient(CW / 2, CH * 0.45, CW * 0.45, CW / 2, CH * 0.45, CH * 0.75)
    g.add_color_stop_rgba(0, 0, 0, 0, 0); g.add_color_stop_rgba(1, 0, 0, 0, a)
    ctx.rectangle(0, 0, CW, CH); ctx.set_source(g); ctx.fill()

# ---------------------------------------------------------------- captions (Hinglish, word by word)
def build_chunks(caps):
    chunks = []
    for a, b, s in caps:
        words = s.upper().split(); wts = [len(w) + 2 for w in words]; tot = sum(wts)
        span = (b - a) - 0.05; times = []; acc = a
        for w_ in wts: times.append((acc, acc + span * w_ / tot)); acc += span * w_ / tot
        groups, cur = [], []
        for i, w in enumerate(words):
            cur.append(i)
            if len(cur) == 3 or sum(len(words[j]) for j in cur) > 14 or w.endswith((',', '.', '!', '?', '...')):
                groups.append(cur); cur = []
        if cur: groups.append(cur)
        for g in groups:
            end = times[g[-1]][1] if g[-1] != len(words) - 1 else b
            chunks.append(dict(start=times[g[0]][0], end=end, words=[(words[j], times[j][0]) for j in g]))
    return chunks

def captions(ctx, t, chunks, emph, y=1480, size=84):
    for ch in chunks:
        if not (ch['start'] <= t < ch['end']): continue
        spoken = [ws for _, ws in ch['words'] if ws <= t]
        latest = max(spoken) if spoken else None
        items = []
        for wd, ws in ch['words']:
            hot = ws == latest or wd.strip('.,!?') in emph
            col = (255, 214, 64) if (ws <= t and hot) else (255, 255, 255)
            items.append((wd, ws, col))
        widths = [R.tsurf(wd, size, (255, 255, 255), POP, 8, (20, 20, 24))[2] - 28 for wd, _, _ in items]
        gap = 22; total = sum(widths) + gap * (len(widths) - 1)
        scale = min(1.0, 980 / total); x = CW / 2 - total * scale / 2
        u = clamp((t - ch['start']) / 0.12); yy = y + 18 * (1 - u)
        for (wd, ws, col), wdt in zip(items, widths):
            cx = x + wdt * scale / 2
            sc = scale * (1.12 if ws <= t < ws + 0.14 else 1.0)
            surf, _, w, h = R.tsurf(wd, size, col, POP, 8, (20, 20, 24))
            ctx.save(); ctx.translate(cx + 5, yy + 7); ctx.scale(sc, sc)
            ctx.set_source_rgba(0, 0, 0, 0.4 * u); ctx.mask_surface(surf, -w / 2, -h / 2); ctx.restore()
            ctx.save(); ctx.translate(cx, yy); ctx.scale(sc, sc)
            ctx.set_source_surface(surf, -w / 2, -h / 2); ctx.paint_with_alpha(u); ctx.restore()
            x += (wdt + gap) * scale
        break

# ---------------------------------------------------------------- transitions + driver
def transition_offset(t, cuts, kind_of):
    """returns (dx, dy, zoom, streak_alpha) for whip-pan / zoom-through around each cut."""
    for c in cuts:
        k = kind_of.get(c, 'whip')
        if c - 0.14 <= t < c + 0.16:
            if k == 'whip':
                if t < c: u = (t - (c - 0.14)) / 0.14; return (-sm(u) ** 2 * CW * 0.9, 0, 1.0, u)
                u = (t - c) / 0.16; return ((1 - sm(u)) ** 2 * CW * 0.9, 0, 1.0, 1 - u)
            if k == 'zoom':
                if t < c: u = (t - (c - 0.14)) / 0.14; return (0, 0, 1 + 1.5 * u * u, u * 0.6)
                u = (t - c) / 0.16; return (0, 0, 1 + 0.25 * (1 - sm(u)), (1 - u) * 0.6)
            if k == 'drop':
                if t < c: u = (t - (c - 0.14)) / 0.14; return (0, -sm(u) ** 2 * CH * 0.6, 1.0, u)
                u = (t - c) / 0.16; return (0, (1 - sm(u)) ** 2 * CH * 0.6, 1.0, 1 - u)
    return (0, 0, 1.0, 0)

def streaks(ctx, a, vertical=False):
    if a <= 0.01: return
    for i in range(14):
        y = hrand(i, 5) * CH; hgt = 4 + hrand(i, 6) * 18
        ctx.set_source_rgba(1, 1, 1, a * 0.35)
        if vertical: ctx.rectangle(hrand(i, 5) * CW, 0, hgt, CH)
        else: ctx.rectangle(0, y, CW, hgt)
        ctx.fill()

def render(frame_fn, dur, out, stills=None, still_dir='stills'):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, CW, CH)
    if stills:
        os.makedirs(still_dir, exist_ok=True)
        for t in stills:
            ctx = cairo.Context(surf); frame_fn(ctx, t); surf.write_to_png(f'{still_dir}/t{t:06.2f}.png')
        return
    n = int(round(dur * FPS))
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{CW}x{CH}', '-r', str(FPS),
                          '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out],
                         stdin=subprocess.PIPE)
    for i in range(n):
        ctx = cairo.Context(surf); frame_fn(ctx, i / FPS); surf.flush()
        p.stdin.write(bytes(surf.get_data()))
        if i % 240 == 0: print(f'frame {i}/{n}', flush=True)
    p.stdin.close(); p.wait()

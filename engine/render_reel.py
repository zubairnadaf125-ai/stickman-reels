#!/usr/bin/env python3
"""9:16 Reel version of "Subah Ki Jung": reuses the scene drawings from render.py, adds a vertical
camera, richer sets, Hinglish on-screen text and word-by-word Hinglish reel captions."""
import math, sys, subprocess
import cairo
import render as R
from render import (clamp, sm, pr, pop, back, lerp, lerp2, line, circle, ellipse, rrect, fs, ink, burst,
                    alarm, stick, zzz, speech, sun, INK, PAPER, WHITE, RED, YEL, WOOD, FLOOR, W, H)

CW, CH, FPS = 1080, 1920, 24
DUR = R.DUR
FONTS = '/home/user/stickman-video-director/skills/directing-stickman-videos/assets/fonts/'
ANTON = FONTS + 'Anton.ttf'
POP = FONTS + 'Poppins-ExtraBold.ttf'
ANCHOR = (540, 860)

# ---------------------------------------------------------------- Hinglish on-screen text
MAP = {
    'सुबह जल्दी उठने की': ('SUBAH JALDI UTHNE KI', ANTON, 1.15),
    'जंग!': ('JUNG!', ANTON, 1.25),
    'सुबह 6:00 बजे': ('SUBAH 6:00 BAJE', ANTON, 1.0),
    'ट्रिन!': ('TRIN!', ANTON, 1.1),
    'जंग शुरू!': ('JUNG SHURU!', ANTON, 1.1),
    'इंसान': ('INSAAN', ANTON, 1.1),
    'अलार्म': ('ALARM', ANTON, 1.1),
    'राउंड 1': ('ROUND 1', ANTON, 1.0),
    'राउंड 2': ('ROUND 2', ANTON, 1.0),
    'स्नूज़!': ('SNOOZE!', ANTON, 1.05),
    'बस 5 मिनट और…': ('Bas 5 minute aur...', POP, 0.72),
    'उठ जा!': ('UTH JA!', ANTON, 1.05),
    'वरना आज तेरी ख़ैर नहीं!': ('Warna aaj teri khair nahi!', POP, 0.82),
    'तकिया!': ('TAKIYA!', ANTON, 1.1),
    'ट्विस्ट!': ('TWIST!', ANTON, 1.15),
    'जंग: हार गया': ('Jung: haar gaya', POP, 0.72),
    'दिन: जीत लिया!': ('Din: JEET LIYA!', ANTON, 1.0),
    'टीम अलार्म': ('TEAM ALARM', ANTON, 1.0),
    'टीम आप': ('TEAM AAP', ANTON, 1.0),
    'आप किसकी टीम में?': ('Aap kiski team mein?', POP, 0.95),
}
_orig_tsurf = R.tsurf
def tsurf(s, size, color=(30, 30, 34), font=R.BOLD, stroke=0, scol=(255, 255, 255)):
    if s in MAP:
        s2, f2, k = MAP[s]
        return _orig_tsurf(s2, int(size * k), color, f2, stroke, scol)
    return _orig_tsurf(s, size, color, font, stroke, scol)
R.tsurf = tsurf

_orig_text = R.text
def text(ctx, s, size, x, y, sc=1.0, alpha=1.0, rot=0.0, **kw):
    if size >= 76 and alpha > 0.01 and sc > 0.01:       # soft drop shadow under punch words
        surf, _, w, h = tsurf(s, size, **kw)
        ctx.save(); ctx.translate(x + 7, y + 9); ctx.rotate(rot); ctx.scale(sc, sc)
        ctx.set_source_rgba(0, 0, 0, 0.22 * alpha); ctx.mask_surface(surf, -w / 2, -h / 2); ctx.restore()
    _orig_text(ctx, s, size, x, y, sc, alpha, rot, **kw)
R.text = text

# ---------------------------------------------------------------- set dressing upgrades
def cam(ctx, z=1.0, cx=W / 2, cy=H / 2, sx=0, sy=0):
    ctx.translate(sx, sy)                    # the reel camera does framing; keep only the shake
R.cam = cam

def bg(ctx, col=PAPER):
    ctx.rectangle(-4000, -4000, 10000, 10000); ctx.set_source_rgb(*col); ctx.fill()
R.bg = bg

_orig_sky = R.sky
def sky(ctx, top, bot, y0=0, y1=H):
    if y0 <= -200: y0 = -2500
    if y1 >= H + 200: y1 = H + 2500
    g = cairo.LinearGradient(0, max(y0, -600), 0, y1 if y1 < H + 200 else H + 200)
    g.add_color_stop_rgb(0, *top); g.add_color_stop_rgb(1, *bot)
    ctx.rectangle(-4000, y0, 10000, y1 - y0); ctx.set_source(g); ctx.fill()
R.sky = sky

def night_tint(ctx, a=0.45):
    ctx.rectangle(-4000, -4000, 10000, 10000); ctx.set_source_rgba(0.08, 0.10, 0.28, a); ctx.fill()
R.night_tint = night_tint

WALL = (0.99, 0.93, 0.85)
FLOORC = (0.86, 0.72, 0.56)
def floor_fill(ctx, y=FLOOR):
    ctx.rectangle(-4000, y, 10000, 4000); ctx.set_source_rgb(*FLOORC); ctx.fill()
    for k, dy in enumerate((55, 130, 230, 360, 520)):
        line(ctx, [(-4000, y + dy), (6000, y + dy)], 3, a=0.13)
        for x in range(-1000 + (k % 2) * 160, 3000, 320):
            line(ctx, [(x, y + dy - (dy - ((55, 130, 230, 360, 520)[k - 1] if k else 0))), (x, y + dy)], 3, a=0.10)

def wall(ctx, col=WALL):
    bg(ctx, col)
    for x in range(-1000, 3000, 120):
        ctx.rectangle(x, -4000, 40, 4000 + FLOOR); ctx.set_source_rgba(1, 1, 1, 0.22); ctx.fill()

def shadow(ctx, x, y, rx, ry, a=0.13):
    ellipse(ctx, x, y, rx, ry, fill=(0, 0, 0), w=0, a=a)

def plant(ctx, x, y, t):
    for i, (a_, l_) in enumerate(((-0.5, 150), (-0.15, 190), (0.2, 170), (0.55, 140))):
        a2 = a_ + 0.04 * math.sin(t * 1.5 + i)
        tip = (x + math.sin(a2) * l_, y - 100 - math.cos(a2) * l_)
        ellipse(ctx, (x + tip[0]) / 2, (y - 100 + tip[1]) / 2, 22, l_ / 2, fill=(0.45, 0.72, 0.45), w=6, rot=a2)
    ctx.new_path(); ctx.move_to(x - 60, y - 110); ctx.line_to(x + 60, y - 110); ctx.line_to(x + 45, y); ctx.line_to(x - 45, y)
    ctx.close_path(); fs(ctx, (0.88, 0.48, 0.36), 7)

def room(ctx, t, night=False, dawn=0.0):
    wall(ctx, (0.80, 0.82, 0.93) if night else WALL)
    floor_fill(ctx)
    # poster above the bed
    rrect(ctx, 860, 300, 270, 190, 10); fs(ctx, WHITE, 7)
    ctx.save(); rrect(ctx, 875, 315, 240, 160, 6); ctx.clip()
    sky(ctx, (0.70, 0.86, 0.98), (0.98, 0.90, 0.75), 315, 475)
    ctx.new_path(); ctx.move_to(870, 480); ctx.line_to(950, 380); ctx.line_to(1010, 440); ctx.line_to(1060, 395); ctx.line_to(1130, 480)
    ctx.close_path(); fs(ctx, (0.55, 0.75, 0.55), 5)
    circle(ctx, 1065, 350, 18, fill=YEL, w=4)
    ctx.restore()
    # window with curtains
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
    line(ctx, [(wx - 70, wy - 30), (wx + ww + 70, wy - 30)], 9)
    for s, x0 in ((-1, wx - 60), (1, wx + ww + 60)):
        ctx.new_path(); ctx.move_to(x0 - 40, wy - 30); ctx.line_to(x0 + 40, wy - 30)
        ctx.curve_to(x0 + 30, wy + 150, x0 + 50, wy + 300, x0 + 30 * -s + 20, wy + wh + 60)
        ctx.line_to(x0 - 30, wy + wh + 60); ctx.curve_to(x0 - 50, wy + 300, x0 - 30, wy + 150, x0 - 40, wy - 30)
        ctx.close_path(); fs(ctx, (0.95, 0.60, 0.45), 7)
    rrect(ctx, wx - 20, wy + wh, ww + 40, 18, 6); fs(ctx, WOOD, 6)
    line(ctx, [(-4000, FLOOR), (6000, FLOOR)], 8)
    # rug + shadows
    ellipse(ctx, 1040, FLOOR + 70, 470, 48, fill=(0.93, 0.56, 0.47), w=7)
    ellipse(ctx, 1040, FLOOR + 70, 400, 32, fill=None, w=4, a=0.4)
    shadow(ctx, 1040, FLOOR + 6, 440, 14); shadow(ctx, 520, FLOOR + 6, 110, 10)
    plant(ctx, 1760, FLOOR, t)
    # bedside table
    rrect(ctx, 430, 770, 180, 110, 8); fs(ctx, WOOD, 7)
    line(ctx, [(450, 825), (590, 825)], 5)
    circle(ctx, 520, 848, 6, fill=INK, w=0)
    # bed frame
    rrect(ctx, 618, 590, 34, 300, 12); fs(ctx, WOOD, 7)
    rrect(ctx, 1418, 690, 30, 200, 10); fs(ctx, WOOD, 7)
    rrect(ctx, 640, 745, 790, 70, 18); fs(ctx, WHITE, 7)
    line(ctx, [(660, 815), (660, FLOOR)], 8); line(ctx, [(1410, 815), (1410, FLOOR)], 8)
R.room = room

# night-cap + hair for the hero
CAP = {'on': False}
_orig_stick = R.stick
def stick2(ctx, hip, P, s=1.0):
    info = _orig_stick(ctx, hip, P, s)
    hx, hy = info['head']; r = 40 * s; lean = math.radians(P.get('lean', 0))
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(lean)
    if CAP['on']:
        ctx.new_path(); ctx.move_to(-r * 0.98, -r * 0.25)
        ctx.curve_to(-r * 0.9, -r * 1.2, r * 0.2, -r * 1.5, r * 1.45, -r * 0.75)
        ctx.curve_to(r * 0.9, -r * 0.85, r * 1.0, -r * 0.5, r * 0.98, -r * 0.25)
        ctx.close_path(); fs(ctx, (0.32, 0.52, 0.88), 6 * s)
        line(ctx, [(-r * 0.98, -r * 0.25), (r * 0.98, -r * 0.25)], 11 * s, col=WHITE)
        line(ctx, [(-r * 0.98, -r * 0.18), (r * 0.98, -r * 0.18)], 3 * s, a=0.6)
        circle(ctx, r * 1.48, -r * 0.72, r * 0.2, fill=WHITE, w=5 * s)
    else:
        for dx, a in ((-0.25, -0.4), (0.0, 0.0), (0.25, 0.4)):
            x0, y0 = r * dx, -r * 0.98
            line(ctx, [(x0, y0), (x0 + math.sin(a) * r * 0.35, y0 - math.cos(a) * r * 0.35)], 6 * s)
    ctx.restore()
    return info
R.stick = stick2

# ---------------------------------------------------------------- re-laid-out vertical scenes
def sC(ctx, t):
    bg(ctx, (0.86, 0.92, 0.99))
    ctx.new_path(); ctx.move_to(1300, -3000); ctx.line_to(5000, -3000); ctx.line_to(5000, 4000); ctx.line_to(560, 4000); ctx.close_path()
    ctx.set_source_rgb(0.99, 0.87, 0.84); ctx.fill()
    for i in range(18):                                # speed rays
        a = i * math.pi / 9 + t * 0.2
        ctx.new_path(); ctx.move_to(960, 600)
        ctx.line_to(960 + math.cos(a) * 2000, 600 + math.sin(a) * 2000)
        ctx.line_to(960 + math.cos(a + 0.08) * 2000, 600 + math.sin(a + 0.08) * 2000); ctx.close_path()
        ctx.set_source_rgba(1, 1, 1, 0.35); ctx.fill()
    line(ctx, [(1300, -900), (560, 1900)], 10)
    sway = math.sin(t * 2.0) * 4
    info = stick(ctx, (700, 930), dict(lean=-6 + sway * 0.5, eyes='half', mouth='flat', la1=-12, ra1=35, ra2=20, look=0.3), s=1.45)
    hx, hy = info['hands']['r']
    R.pillow(ctx, hx + 60, hy + 10, rot=0.5, s=0.85)
    zzz(ctx, 780, 560, t, s=0.9)
    alarm(ctx, 1220, 300, 135, t, ring=0.35, fc=('angry', 'grin'), fists=True)
    text(ctx, 'जंग शुरू!', 110, 960, -40, sc=pop(t, 9.55), rot=-0.03, color=(255, 255, 255), stroke=9, scol=(30, 30, 34))
    text(ctx, 'इंसान', 84, 650, 560, sc=pop(t, 12.4), color=(40, 80, 160), stroke=6, scol=(255, 255, 255))
    text(ctx, 'VS', 210, 960, 640, sc=pop(t, 13.05, 0.3), rot=-0.08, font=R.LAT, color=(255, 210, 60), stroke=10, scol=(30, 30, 34))
    text(ctx, 'अलार्म', 84, 1220, 70, sc=pop(t, 13.7), color=(200, 50, 45), stroke=6, scol=(255, 255, 255))

def sE(ctx, t):
    sx = sy = 0
    if 27.6 < t < 31.6 or 31.8 < t < 32.4: sx, sy = 9 * math.sin(t * 61), 7 * math.cos(t * 53)
    ctx.translate(sx, sy)
    wall(ctx)
    floor_fill(ctx, FLOOR + 60)
    line(ctx, [(-4000, FLOOR + 60), (6000, FLOOR + 60)], 8)
    shadow(ctx, 960, FLOOR + 66, 440, 16)
    rrect(ctx, 560, 820, 800, 160, 14); fs(ctx, WOOD, 8)
    grow = pr(t, 27.5, 28.4)
    r = lerp(170, 235, grow)
    cy = 820 - r * 1.15
    if t < 25.9: fc = ('half', 'flat')
    elif t < 27.5: fc = ('angry', 'smirk')
    else: fc = ('angry', 'shout')
    ring = 0.0 if t < 27.5 else (1.6 if t < 31.7 else 0.5)
    alarm(ctx, 960, cy, r, t, ring=ring, fc=fc, fists=t > 27.5)
    R.badge(ctx, 'राउंड 2', 960, -190, pop(t, 24.95), col=RED, size=76)
    u = pop(t, 31.75, 0.3)
    speech(ctx, 640, -80, 640, 270, (900, 260), u)
    text(ctx, 'उठ जा!', 104, 960, 0, sc=u, color=(222, 60, 52))
    text(ctx, 'वरना आज तेरी ख़ैर नहीं!', 46, 960, 105, sc=pop(t, 32.45, 0.3), color=(30, 30, 34))

def sI(ctx, t):
    R.sI(ctx, t)

def sK(ctx, t):
    bg(ctx, (0.99, 0.95, 0.88))
    for i in range(18):
        a = i * math.pi / 9 + t * 0.15
        ctx.new_path(); ctx.move_to(960, 500)
        ctx.line_to(960 + math.cos(a) * 2500, 500 + math.sin(a) * 2500)
        ctx.line_to(960 + math.cos(a + 0.09) * 2500, 500 + math.sin(a + 0.09) * 2500); ctx.close_path()
        ctx.set_source_rgba(1, 0.85, 0.55, 0.35); ctx.fill()
    sl = pr(t, 84.3, 84.9)
    hlA = pr(t, 87.4, 87.6) * (1 - pr(t, 88.3, 88.5))
    hlB = pr(t, 88.4, 88.6)
    for side, (cy0, col, title) in enumerate(((170, (0.99, 0.86, 0.83), 'टीम अलार्म'), (720, (0.85, 0.91, 0.99), 'टीम आप'))):
        off = (1 - sl) * (-1300 if side == 0 else 1300)
        hl = hlA if side == 0 else hlB
        cx, cy = 960 + off, cy0
        sc_ = 1 + 0.06 * hl
        ctx.save(); ctx.translate(cx, cy); ctx.scale(sc_, sc_)
        rrect(ctx, -460 + 10, -230 + 14, 920, 460, 44); ctx.set_source_rgba(0, 0, 0, 0.15); ctx.fill()
        rrect(ctx, -460, -230, 920, 460, 44)
        fs(ctx, col, 8 + 6 * hl, col=(RED if side == 0 else (0.25, 0.45, 0.80)) if hl > 0.1 else INK)
        ctx.restore()
        text(ctx, title, 96, cx + 170 * sc_, cy, sc=sc_, color=(30, 30, 34))
        if side == 0:
            alarm(ctx, cx - 250 * sc_, cy + 20, 105 * sc_, t, ring=0.6 * hlA, fc=('angry', 'grin'), fists=True)
        else:
            wave = math.sin(t * 8) * 18
            CAP['on'] = False
            stick(ctx, (cx - 250 * sc_, cy + 75), dict(eyes='happy', mouth='grin', ra1=150 + wave, ra2=25, la1=-25), s=0.95 * sc_)
    text(ctx, 'आप किसकी टीम में?', 78, 960, -180, sc=pop(t, 84.6), color=(30, 30, 34))
    if t > 89.6:
        b = abs(math.sin((t - 89.6) * 5)) * 20
        u = max(pop(t, 89.6), 0.001)
        ctx.save(); ctx.translate(960, 1080 + b); ctx.scale(u, u)
        ctx.new_path(); ctx.move_to(-28, -60); ctx.line_to(28, -60); ctx.line_to(28, -10); ctx.line_to(58, -10)
        ctx.line_to(0, 45); ctx.line_to(-58, -10); ctx.line_to(-28, -10); ctx.close_path(); fs(ctx, RED, 7)
        ctx.restore()

SCENES = [(0, 1.95, R.sA1), (1.95, 4.15, R.sA2), (4.15, 9.5, R.sB), (9.5, 14.7, sC), (14.7, 24.9, R.sD),
          (24.9, 34.4, sE), (34.4, 45.6, R.sF), (45.6, 58.0, R.sG), (58.0, 63.5, R.sH), (63.5, 71.2, sI),
          (71.2, 84.3, R.sJ), (84.3, DUR + 1, sK)]

# ---------------------------------------------------------------- vertical camera
def L3(a, b, u): return tuple(lerp(x, y, u) for x, y in zip(a, b))
def reelcam(t):
    if t < 1.95: return (960, 590, 1.0 + 0.05 * pr(t, 0, 1.95))
    if t < 4.15: return (960, 590, 1.0 + 0.05 * pr(t, 1.95, 4.15))
    if t < 9.5: return L3((900, 640, 0.86), (620, 600, 1.35), pr(t, 6.4, 7.4))
    if t < 14.7: return (960, 600, 1.0 + 0.03 * pr(t, 9.5, 14.7))
    if t < 24.9:
        c = L3((700, 600, 1.25), (570, 610, 1.55), pr(t, 17.2, 17.9))
        return L3(c, (960, 580, 1.12), pr(t, 19.4, 20.6))
    if t < 34.4: return (960, 450, 1.0 + 0.05 * pr(t, 24.9, 34.4))
    if t < 45.6:
        c = L3((720, 590, 1.35), (600, 640, 1.5), pr(t, 39.4, 40.1))
        return L3(c, (860, 620, 1.12), pr(t, 41.3, 42.8))
    if t < 58.0:
        c = (820, 600, 1.2)
        ax = R.alarm_path_G(t)[0][0]
        follow = (clamp(ax, 620, 1300), 690, 1.05)
        c = L3(c, follow, pr(t, 50.6, 51.4))
        return L3(c, (1150, 640, 1.1), pr(t, 53.6, 54.4))
    if t < 63.5: return (lerp(520, 1280, pr(t, 58.0, 61.2)), 560, 1.0)
    if t < 71.2: return (900, 520, 0.98 - 0.06 * pr(t, 63.5, 71.2))
    if t < 84.3: return (1010, 560, 1.22 + 0.06 * pr(t, 71.2, 84.3))
    return (960, 600, 1.0)

# ---------------------------------------------------------------- Hinglish word-by-word captions
CAPS = [
    (2.0, 4.1, 'Subah ke theek chhe baje...'),
    (4.2, 6.5, 'Kamre mein ekdum sannaata.'),
    (6.6, 9.4, 'Aur phir... TRIN TRIN TRIN!'),
    (9.5, 12.3, 'Shuru ho gayi duniya ki sabse puraani jung,'),
    (12.4, 14.6, 'Insaan banaam alarm!'),
    (14.7, 17.9, 'Humare hero ne aankhein khole bina hi pehla vaar kiya...'),
    (17.95, 18.8, 'SNOOZE!'),
    (18.85, 21.3, 'Aur dil se ek hi aawaaz aayi,'),
    (21.4, 24.8, 'Bas paanch minute aur bhai, bas paanch minute.'),
    (24.9, 27.4, 'Par alarm bhi koi kachcha khiladi nahi tha.'),
    (27.5, 30.3, 'Theek paanch minute baad woh aur zor se cheekha,'),
    (30.45, 31.7, 'Jaise keh raha ho,'),
    (31.8, 34.3, 'Uth ja, warna aaj teri khair nahi!'),
    (34.4, 37.5, 'Hero ne apna sabse bada hathiyaar nikaala...'),
    (37.55, 38.5, 'TAKIYA!'),
    (38.55, 40.6, 'Alarm ko takiye ke neeche dabaaya,'),
    (40.7, 42.7, 'Chehre pe jeet waali muskaan aayi,'),
    (42.8, 45.5, 'Aur woh phir se neend ki duniya mein chala gaya.'),
    (45.6, 48.4, 'Lekin kahaani mein asli twist toh ab aaya.'),
    (48.5, 50.5, 'Alarm takiye ke neeche se nikla,'),
    (50.6, 53.9, 'Bistar se kooda, aur poore kamre mein bhaagne laga!'),
    (54.0, 56.5, 'Ab hero ke paas koi raasta nahi bacha.'),
    (56.6, 57.9, 'Use uthna hi pada.'),
    (58.0, 60.7, 'Woh alarm ke peeche bhaaga, khidki tak pahuncha...'),
    (60.8, 63.4, 'Aur tabhi uski nazar bahar gayi.'),
    (63.5, 66.4, 'Ugta hua sooraj, thandi hawa,'),
    (66.5, 68.3, 'Khaali shaant sadkein,'),
    (68.4, 71.1, 'Aur kahin door chidiyon ki chehchahaat.'),
    (71.2, 74.5, 'Usne ek cup garam chai banaayi, balcony mein baitha,'),
    (74.6, 76.7, 'Aur pehli baar mehsoos kiya'),
    (76.8, 79.5, 'Ki subah itni khoobsurat bhi ho sakti hai.'),
    (79.65, 81.5, 'Jung woh haar gaya tha...'),
    (81.6, 84.2, 'Par aaj ka din woh jeet chuka tha.'),
    (84.3, 87.3, 'Toh ab bataiye, kal subah aap kiski team mein hain?'),
    (87.4, 89.5, 'Alarm ki... ya apni?'),
    (89.6, 91.6, 'Jawaab comment mein zaroor likhiye!'),
]
EMPH = {'TRIN', 'JUNG', 'SNOOZE!', 'TAKIYA!', 'TWIST', 'HERO', 'ALARM', 'CHAI', 'JEET', 'COMMENT', 'SOORAJ,', 'NAHI!'}

def build_chunks():
    chunks = []
    for a, b, s in CAPS:
        words = s.upper().split()
        wts = [len(w) + 2 for w in words]; tot = sum(wts)
        span = (b - a) - 0.05; times = []; acc = a
        for w_ in wts:
            times.append((acc, acc + span * w_ / tot)); acc += span * w_ / tot
        groups, cur = [], []
        for i, w in enumerate(words):
            cur.append(i)
            if len(cur) == 3 or sum(len(words[j]) for j in cur) > 13 or w.endswith((',', '.', '!', '?')):
                groups.append(cur); cur = []
        if cur: groups.append(cur)
        for g in groups:
            chunks.append(dict(start=times[g[0]][0], end=times[g[-1]][1] if g[-1] != len(words) - 1 else b,
                               words=[(words[j], times[j][0]) for j in g]))
    return chunks
CHUNKS = build_chunks()

def caption(ctx, t):
    for ch in CHUNKS:
        if ch['start'] <= t < ch['end']:
            size = 84
            items = []
            for wd, ws in ch['words']:
                active = t >= ws
                col = (255, 214, 64) if active and (wd.strip('.,!?') in EMPH or wd in EMPH or ws == max(x[1] for x in ch['words'] if x[1] <= t)) else (255, 255, 255)
                surf = R._orig_tsurf if False else None
                items.append((wd, col, active))
            widths = [_orig_tsurf(wd, size, (255, 255, 255), POP, 8, (20, 20, 24))[2] - 28 for wd, _, _ in items]
            gap = 22; total = sum(widths) + gap * (len(widths) - 1)
            scale = min(1.0, 980 / total)
            x = 540 - total * scale / 2
            u = clamp((t - ch['start']) / 0.12)
            y = 1480 + 18 * (1 - u)
            for (wd, col, active), wdt in zip(items, widths):
                cx = x + wdt * scale / 2
                cur = active and col == (255, 214, 64)
                sc = scale * (1.1 if cur and t - [ws for w_, ws in ch['words'] if w_ == wd][0] < 0.15 else 1.0)
                surf, _, w, h = _orig_tsurf(wd, size, col if active else (255, 255, 255), POP, 8, (20, 20, 24))
                ctx.save(); ctx.translate(cx + 5, y + 7); ctx.scale(sc, sc)
                ctx.set_source_rgba(0, 0, 0, 0.35 * u); ctx.mask_surface(surf, -w / 2, -h / 2); ctx.restore()
                ctx.save(); ctx.translate(cx, y); ctx.scale(sc, sc)
                ctx.set_source_surface(surf, -w / 2, -h / 2); ctx.paint_with_alpha(u); ctx.restore()
                x += (wdt + gap) * scale
            break

def overlay(ctx, t):
    # vignette
    g = cairo.RadialGradient(540, 900, 500, 540, 900, 1250)
    g.add_color_stop_rgba(0, 0, 0, 0, 0); g.add_color_stop_rgba(1, 0, 0, 0, 0.22)
    ctx.rectangle(0, 0, CW, CH); ctx.set_source(g); ctx.fill()
    # series tag
    if t > 1.95 and not (9.5 <= t < 14.7 or 24.9 <= t < 34.4 or t >= 84.3):
        u = pop(t, 1.95, 0.4)
        surf, _, w, h = _orig_tsurf('SUBAH KI JUNG', 46, (255, 255, 255), ANTON)
        ctx.save(); ctx.translate(540, 150); ctx.scale(u, u); ctx.rotate(-0.02)
        rrect(ctx, -w / 2 - 22, -h / 2 - 2, w + 44, h + 4, 22); fs(ctx, RED, 6)
        ctx.set_source_surface(surf, -w / 2, -h / 2); ctx.paint(); ctx.restore()
    # progress bar
    ctx.rectangle(0, CH - 14, CW * clamp(t / DUR), 14); ctx.set_source_rgb(*YEL); ctx.fill()

def frame(ctx, t):
    CAP['on'] = 4.15 <= t < 58.0 and not (9.5 <= t < 14.7)
    for a, b, f in SCENES:
        if a <= t < b:
            cx, cy, z = reelcam(t)
            ctx.save(); ctx.translate(*ANCHOR); ctx.scale(z, z); ctx.translate(-cx, -cy)
            f(ctx, t); ctx.restore()
            fl = 1 - clamp((t - a) / 0.16)
            if a > 0 and fl > 0:
                ctx.rectangle(0, 0, CW, CH); ctx.set_source_rgba(1, 1, 1, 0.55 * fl); ctx.fill()
            break
    overlay(ctx, t)
    caption(ctx, t)
    fo = clamp((t - (DUR - 0.5)) / 0.5); fi = 1 - clamp(t / 0.25)
    if fo > 0 or fi > 0:
        ctx.rectangle(0, 0, CW, CH); ctx.set_source_rgba(*PAPER, max(fo, fi)); ctx.fill()

_orig_tsurf = _orig_tsurf

def main():
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, CW, CH)
    if len(sys.argv) > 1 and sys.argv[1] == '--stills':
        for ts in sys.argv[2:]:
            t = float(ts); ctx = cairo.Context(surf); frame(ctx, t)
            surf.write_to_png(f'stills_reel/t{t:06.2f}.png')
        return
    out = sys.argv[1] if len(sys.argv) > 1 else 'reel_video_only.mp4'
    n = int(round(DUR * FPS))
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{CW}x{CH}', '-r', str(FPS),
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

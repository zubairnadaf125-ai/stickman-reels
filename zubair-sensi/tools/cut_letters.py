"""Cuts the letters of the opening (SENSI X ESPORTS), of HEADSHOT and of the ZUBAIR wordmark out of Teko Bold (OFL).

python3 tools/cut_letters.py <teko-latin-700-normal.woff2>
Writes web/js/letters.js: for each letter its width and its shapes, in units of the capital height.
"""
import json, os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
import pathops                                       # pip install skia-pathops

OUT = os.path.join(os.path.dirname(__file__), '..', 'web', 'js', 'letters.js')
TEXT = 'ZUBAIRHEDSOTNXP'


def contours(font, ch):
    gs, name = font.getGlyphSet(), font.getBestCmap()[ord(ch)]
    raw = DecomposingRecordingPen(gs)
    gs[name].draw(raw)
    path = pathops.Path()
    raw.replay(path.getPen())
    path.simplify(fix_winding=True)                 # the strokes of a letter overlap in the font: melt them into one shape
    pen = RecordingPen()
    path.draw(pen)
    out, cur = [], []
    for op, pts in pen.value:
        if op == 'moveTo':
            cur = [['M', *pts[0]]]
        elif op == 'lineTo':
            cur.append(['L', *pts[0]])
        elif op == 'curveTo':
            cur.append(['C', *pts[0], *pts[1], *pts[2]])
        elif op == 'qCurveTo':                      # TrueType: implied points between the control points
            ctrl, end = pts[:-1], pts[-1]
            for i, c in enumerate(ctrl):
                e = end if i == len(ctrl) - 1 else ((c[0] + ctrl[i + 1][0]) / 2, (c[1] + ctrl[i + 1][1]) / 2)
                cur.append(['Q', *c, *e])
        elif op in ('closePath', 'endPath') and cur:
            out.append(cur)
            cur = []
    return out, gs[name].width


def ends(c):
    return [(s[-2], s[-1]) for s in c]


def area(c):
    p = ends(c)
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def inside(pt, c):
    p, r = ends(c), False
    for i in range(len(p)):
        (x1, y1), (x2, y2) = p[i], p[i - 1]
        if (y1 > pt[1]) != (y2 > pt[1]) and pt[0] < (x2 - x1) * (pt[1] - y1) / (y2 - y1) + x1:
            r = not r
    return r


def main(path):
    font = TTFont(path)
    cap = max(y for c in contours(font, 'H')[0] for _, y in ends(c))
    res = {}
    for ch in TEXT:
        cs, w = contours(font, ch)
        big = max(cs, key=lambda c: abs(area(c)))
        sign = area(big) > 0
        shapes = [{'o': c, 'h': []} for c in cs if (area(c) > 0) == sign]
        for c in cs:
            if (area(c) > 0) != sign:
                next(s for s in shapes if inside(ends(c)[0], s['o']))['h'].append(c)
        f = lambda c: ''.join(s[0] + ' '.join('%g' % round(v / cap, 4) for v in s[1:]) for s in c) + 'Z'
        res[ch] = {'w': round(w / cap, 4), 's': [[f(s['o'])] + [f(h) for h in s['h']] for s in shapes]}
    with open(OUT, 'w') as fh:
        fh.write('// Letters cut from Teko Bold (SIL Open Font License) by tools/cut_letters.py. Unit = capital height, y goes up.\n')
        fh.write('// w = width with spacing, s = shapes, each [outline, hole, ...] as SVG path data.\n')
        fh.write('export const LETTERS = {\n' + ''.join('  %s: %s,\n' % (k, json.dumps(v, separators=(',', ':'))) for k, v in res.items()) + '};\n')
    print({k: (v['w'], [len(s) for s in v['s']]) for k, v in res.items()}, os.path.getsize(OUT))


main(sys.argv[1])

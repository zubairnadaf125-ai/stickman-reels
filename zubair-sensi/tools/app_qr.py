#!/usr/bin/env python3
"""store/app-qr.png: scan it to download the app. pip install qrcode pillow"""
import sys, pathlib, qrcode
from PIL import Image, ImageDraw, ImageFont
root = pathlib.Path(__file__).resolve().parent.parent
URL = 'https://github.com/zubairnadaf125-ai/stickman-reels/raw/claude/loving-faraday-55xyh1/zubair-sensi/release/SensiXEsports.apk'
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0); q.add_data(URL); q.make(fit=True)
m = q.get_matrix(); n = len(m); W, H = 1080, 1480; c = 800 // n; side = c * n; x0, y0 = (W - side) // 2, 400
im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
for y in range(H): k = y / H; d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * k) for a, b in zip((38, 24, 96), (9, 6, 21))))
d.rounded_rectangle([x0 - 50, y0 - 50, x0 + side + 50, y0 + side + 50], 44, fill='#fff')
for y in range(n):
    for x in range(n):
        if m[y][x]: d.rectangle([x0 + x * c, y0 + y * c, x0 + x * c + c - 1, y0 + y * c + c - 1], fill='#120b2c')
s = 168; icon = Image.open(root / 'store/icon-512.png').convert('RGB').resize((s, s), Image.LANCZOS); mask = Image.new('L', (s * 4, s * 4)); ImageDraw.Draw(mask).rounded_rectangle([0, 0, s * 4 - 1, s * 4 - 1], 150, fill=255)
cx, cy = W // 2, y0 + side // 2; d.rounded_rectangle([cx - s // 2 - 10, cy - s // 2 - 10, cx + s // 2 + 10, cy + s // 2 + 10], 46, fill='#fff'); im.paste(icon, (cx - s // 2, cy - s // 2), mask.resize((s, s), Image.LANCZOS))
font = lambda size, bold=True: ImageFont.truetype(sys.argv[1] if bold else sys.argv[2], size)
d.text((cx, 130), 'SENSI X ESPORTS', font=font(92), fill='#fff4e8', anchor='mm'); d.text((cx, 240), 'Headshot sensitivity app by Zubair', font=font(40, False), fill='#c9bdf2', anchor='mm')
d.text((cx, y0 + side + 130), 'Scan karo, download karo', font=font(60), fill='#ffd23f', anchor='mm'); d.text((cx, y0 + side + 205), 'Android 7 ya naya', font=font(34, False), fill='#c9bdf2', anchor='mm')
im.save(root / 'store/app-qr.png')

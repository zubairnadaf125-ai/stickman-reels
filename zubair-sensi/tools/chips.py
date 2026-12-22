"""Chipset names -> a short display name and a rough speed figure.

The figure is an approximate AnTuTu v10 total in thousands. It is only used to
sort phones into speed classes for the sensitivity maths, never shown as a
benchmark result.
"""
import re

SPEED = [
    # Qualcomm
    (r'snapdragon 8 elite (?:extreme )?gen 6', 4300), (r'snapdragon 8 elite gen 5', 3700), (r'snapdragon 8 gen 5', 3000), (r'snapdragon 8 elite', 2700),
    (r'snapdragon 8s gen 4', 1950), (r'snapdragon 8 gen 3', 2050), (r'snapdragon 8s gen 3', 1500),
    (r'snapdragon 8\+? gen 2', 1550), (r'snapdragon 8\+ gen 1', 1280), (r'snapdragon 8 gen 1', 1180),
    (r'snapdragon 7\+ gen 3', 1400), (r'snapdragon 7\+ gen 2', 1100), (r'snapdragon 7 gen 4', 1050),
    (r'snapdragon 7s gen 4', 860), (r'snapdragon 7 gen 3', 820), (r'snapdragon 7s gen 3', 800),
    (r'snapdragon 7 gen 1', 690), (r'snapdragon 7s gen 2', 600), (r'snapdragon 6 gen 5', 800), (r'snapdragon 6 gen 4', 720),
    (r'snapdragon 6 gen 3', 620), (r'snapdragon 6 gen 1', 570), (r'snapdragon 6s gen 4', 520),
    (r'snapdragon 6s gen 3', 450), (r'snapdragon 6s', 350), (r'snapdragon 4 gen 5', 520), (r'snapdragon 4 gen 4', 480), (r'snapdragon 4 gen 2', 460),
    (r'snapdragon 4 gen 1', 410), (r'snapdragon 4s gen 2', 400),
    (r'snapdragon 888', 900), (r'snapdragon 870', 800), (r'snapdragon 865', 780), (r'snapdragon 860', 640),
    (r'snapdragon 855', 610), (r'snapdragon 845', 440), (r'snapdragon 835', 330), (r'snapdragon 82[01]', 250),
    (r'snapdragon 81[08]|snapdragon 808', 150), (r'snapdragon 80[015]', 90),
    (r'snapdragon 782g', 650), (r'snapdragon 780g', 620), (r'snapdragon 778g', 610), (r'snapdragon 768g', 460),
    (r'snapdragon 765', 430), (r'snapdragon 750g', 400), (r'snapdragon 732g', 350), (r'snapdragon 730', 325),
    (r'snapdragon 720g', 320), (r'snapdragon 71[02]', 250), (r'snapdragon 695', 420), (r'snapdragon 690', 370),
    (r'snapdragon 685', 330), (r'snapdragon 680', 310), (r'snapdragon 678', 290), (r'snapdragon 675', 285),
    (r'snapdragon 670', 240), (r'snapdragon 665', 220), (r'snapdragon 662', 230), (r'snapdragon 660', 190),
    (r'snapdragon 65[0-9]|snapdragon 620|snapdragon 618', 130), (r'snapdragon 636', 150), (r'snapdragon 632', 140),
    (r'snapdragon 630', 120), (r'snapdragon 62[56]', 100), (r'snapdragon 61[567]', 65),
    (r'snapdragon 480', 360), (r'snapdragon 460', 190), (r'snapdragon 450', 100), (r'snapdragon 439', 95),
    (r'snapdragon 43[05]', 75), (r'snapdragon 429', 80), (r'snapdragon 42[57]', 60), (r'snapdragon 4[01]\d', 45),
    (r'snapdragon 2\d\d', 40), (r'qcm6490', 600), (r'qcm4490', 430),
    # MediaTek
    (r'dimensity 9500s', 2300), (r'dimensity 9500', 3600), (r'dimensity 9400', 2700), (r'dimensity 9300', 2100), (r'dimensity 9200', 1520),
    (r'dimensity 9000', 1090), (r'dimensity 9600m', 3600), (r'dimensity 9600', 4200), (r'dimensity 8500', 2100), (r'dimensity 8450|dimensity 8400', 1700), (r'dimensity 83[05]0', 1400),
    (r'dimensity 82[05]0', 960), (r'dimensity 8100', 850), (r'dimensity 8050', 750), (r'dimensity 8020', 680),
    (r'dimensity 8000', 780), (r'dimensity 7500', 800), (r'dimensity 7400|dimensity 7360', 740), (r'dimensity 7350', 750), (r'dimensity 7300', 680),
    (r'dimensity 7200', 720), (r'dimensity 7100', 560), (r'dimensity 7050|dimensity 7060', 530), (r'dimensity 7030', 510), (r'dimensity 7025', 500),
    (r'dimensity 7020', 460), (r'dimensity 6[34]\d\d', 430), (r'dimensity 6100', 420), (r'dimensity 6080', 420),
    (r'dimensity 6020', 390), (r'dimensity 1300', 770), (r'dimensity 1200', 730), (r'dimensity 1100', 680),
    (r'dimensity 1080', 510), (r'dimensity 1050', 560), (r'dimensity 1000', 540), (r'dimensity 930', 480),
    (r'dimensity 920', 500), (r'dimensity 900', 460), (r'dimensity 820', 430), (r'dimensity 810', 400),
    (r'dimensity 800', 375), (r'dimensity 7[02]0', 350),
    (r'helio g200', 470), (r'helio g100', 430), (r'helio g99', 420), (r'helio g96', 330), (r'helio g95', 340), (r'helio g90', 320),
    (r'helio g9[12]', 260), (r'helio g88', 250), (r'helio g8[015]', 240), (r'helio g70', 210), (r'helio g50', 110), (r'helio g3[5-7]', 122),
    (r'helio g25', 100), (r'helio p9\d', 235), (r'helio p7\d', 190), (r'helio p65', 200), (r'helio p60', 180),
    (r'helio p35', 115), (r'helio p30', 120), (r'helio p2[2-5]', 92), (r'helio p20', 85), (r'helio p1\d', 65),
    (r'helio a25', 95), (r'helio a22', 85), (r'helio a20', 70), (r'helio x30', 160), (r'helio x2\d', 115), (r'helio x10', 65),
    (r'mt6750', 60), (r'mt6739', 50), (r'mt675\d', 48), (r'mt673\d', 40), (r'mt65[89]\d', 28), (r'mt8\d+', 45),
    # Unisoc / Spreadtrum
    (r'unisoc t8200', 480), (r'unisoc t8100', 470), (r'unisoc t8[0-9]\d\d', 560), (r'unisoc t820', 540), (r'unisoc t9100', 540), (r'unisoc t765', 480), (r'unisoc t760', 470), (r'unisoc t750', 400),
    (r'unisoc t7300', 330), (r'unisoc t7280', 300), (r'unisoc t72\d\d', 270), (r'unisoc t7100|unisoc t603', 120), (r'unisoc t62\d', 310), (r'unisoc t61[568]', 265), (r'unisoc t612', 250),
    (r'unisoc t61\d', 235), (r'unisoc t60\d', 235), (r'unisoc t70\d', 200), (r'unisoc t310', 95), (r'sc986\d', 95),
    (r'sc985\d', 65), (r'sc98[023]\d', 42), (r'sc77\d\d|sc88\d\d', 28),
    # Samsung
    (r'exynos 2600', 3000), (r'exynos 2500', 2200), (r'exynos 2400', 1680), (r'exynos 2200', 1150), (r'exynos 2100', 830), (r'exynos 1680', 1050), (r'exynos 1610', 520), (r'exynos 1580', 930),
    (r'exynos 1480', 730), (r'exynos 1380', 610), (r'exynos 1330', 470), (r'exynos 1280', 500), (r'exynos 1080', 690),
    (r'exynos 990', 700), (r'exynos 98[2]\d', 580), (r'exynos 9810', 430), (r'exynos 980', 440), (r'exynos 880', 370),
    (r'exynos 8895', 330), (r'exynos 8890', 240), (r'exynos 96\d\d', 225), (r'exynos 850', 150), (r'exynos 790\d', 130),
    (r'exynos 788\d', 120), (r'exynos 787[0-2]', 75), (r'exynos 7420', 150), (r'exynos 75\d\d', 45), (r'exynos 3', 35), (r'exynos 5', 60),
    # Google
    (r'tensor g6', 1900), (r'tensor g5', 1500), (r'tensor g4', 1250), (r'tensor g3', 1130), (r'tensor g2', 950), (r'tensor', 880),
    # HiSilicon
    (r'kirin 9030', 1500), (r'kirin 9020', 1250), (r'kirin 9010', 970), (r'kirin 9000', 900), (r'kirin 990', 690), (r'kirin 985', 550), (r'kirin 980', 540),
    (r'kirin 970', 350), (r'kirin 960', 250), (r'kirin 95\d', 180), (r'kirin 820', 430), (r'kirin 810', 360), (r'kirin 80\d\d', 620),
    (r'kirin 710', 190), (r'kirin 65\d', 100), (r'kirin 6', 45),
    # Apple
    (r'apple a20', 2900), (r'a19 pro', 2500), (r'a19', 2250), (r'a18 pro', 1900), (r'a18', 1750), (r'a17', 1600), (r'a16', 1480), (r'a15', 1320), (r'a14', 1050),
    (r'a13', 900), (r'a12', 680), (r'a11', 450), (r'a10', 330), (r'a9', 220), (r'a8', 110),
    (r'xring o1', 2600),
]
SPEED = [(re.compile(p), v) for p, v in SPEED]


def chip_name(raw):
    """'MediaTek Helio G85 MT6769Z' -> ('MediaTek Helio G85', 'MT6769Z')"""
    s = re.sub(r'\s*\([^)]*\)', '', raw or '').strip()
    s = re.sub(r'\s+', ' ', s)
    if not s or s in ('Yes', ':'):
        return '', ''
    code = ''
    m = re.search(r'\b(SM\d{4}(?:-[A-Z0-9-]+)?|SDM\d{3}|MSM\d{4}\w*|APQ\d{4}\w*|QM215|MT\d{4}\w*(?:/\w+)?|S5[EP]\d+|UMS\d+\w*|Hi\d\w+|APL\w+)\b', s)
    if m:
        code = m.group(1)
    if s.startswith('Qualcomm'):
        n = re.split(r'\s(?:SM\d|SDM\d|MSM\d|APQ\d|QM2|QSD)', s)[0]
        n = re.sub(r'\s5G$|\s4G$', '', n)
        n = n.replace('Qualcomm Snapdragon', 'Snapdragon').strip()
        n = {'Snapdragon 620': 'Snapdragon 652', 'Snapdragon 618': 'Snapdragon 650'}.get(n, n)
        return n, code
    if s.startswith('MediaTek'):
        n = re.sub(r'\sMT\d{4}.*$', '', s).strip()
        return (n if n != 'MediaTek' else 'MediaTek ' + code), code
    if 'KIRIN' in s:
        m = re.search(r'KIRIN\s?(\d+\w*)(\s5G|\s4G)?', s)
        return 'Kirin ' + m.group(1) + (' 5G' if (m.group(2) or '').strip() == '5G' and m.group(1) in ('990', '9000') else ''), code
    if s.startswith('Samsung Google Tensor'):
        m = re.search(r'Tensor( G\d)?', s)
        return 'Google Tensor' + (m.group(1) or ''), code
    if s.startswith('Samsung Exynos'):
        m = re.search(r'Exynos (?:\d (?:Octa|Quad|Hexa) )?(\d{3,4}\w?)', s)
        return ('Exynos ' + m.group(1)) if m else s.replace('Samsung ', ''), code
    if s.startswith(('UNISOC', 'Spreadtrum')):
        m = re.search(r'\b(T\d{3,4}|SC\d{4}\w*)\b', s)
        return ('Unisoc ' + m.group(1)) if m else s, code
    if s.startswith('Apple'):
        m = re.search(r'A\d+(?: (?:Bionic|Fusion|Pro))?', s)
        return ('Apple ' + m.group(0)) if m else s, code
    if s.startswith('Xiaomi Xring'):
        return 'XRING O1', code
    return s, code


def chip_speed(name, year=2018, cores=8):
    n = (name or '').lower().replace('mediatek ', '')
    for rx, v in SPEED:
        if rx.search(n):
            return v
    return {True: 45, False: 90}[year < 2017]

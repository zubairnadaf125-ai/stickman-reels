#!/usr/bin/env python3
"""Builds web/data/phones.json, the phone list the app searches.

    python3 tools/build_phones.py <phonedb25k.json> <supported_devices.csv>

Sources
  * PhoneDB.net specs, from the Hugging Face dataset Nadirova/Phone_SpecsDataset_25K
  * Google Play supported devices (model code -> marketing name)
  * tools/phonedb_new.json: PhoneDB datasheets newer than that dataset, in the same shape
  * tools/extra_phones.tsv: phones PhoneDB does not carry (Infinix, Tecno, itel, Lava)
    and phones newer than the dataset, typed in by hand

Only plain facts (sizes, numbers, part names) are kept, one record per phone.
"""
import collections
import csv
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chips import chip_name, chip_speed  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'web', 'data', 'phones.json')
NEWER = os.path.join(HERE, 'phonedb_new.json')
MIN_YEAR = 2014

# ---------------------------------------------------------------- names

BRAND_RULES = [
    (r'^BBK [Vv]ivo iQOO\b', 'iQOO', 'iQOO'), (r'^BBK iQOO\b', 'iQOO', 'iQOO'), (r'^BBK [Vv]ivo\b', 'vivo', 'vivo'),
    (r'^Oppo Realme\b', 'realme', 'realme'), (r'^Oppo OnePlus\b', 'OnePlus', 'OnePlus'), (r'^Oppo\b', 'OPPO', 'OPPO'),
    (r'^Xiaomi (?:Redmi|Hongmi)\b', 'Redmi', 'Redmi'), (r'^Xiaomi Pocophone\b', 'POCO', 'POCO'), (r'^Xiaomi Poco\b', 'POCO', 'POCO'),
    (r'^Xiaomi Black Shark\b', 'Black Shark', 'Black Shark'), (r'^Xiaomi\b', 'Xiaomi', ''),
    (r'^Huawei Honor\b', 'HONOR', 'HONOR'), (r'^Huawei\b', 'Huawei', 'Huawei'),
    (r'^ZTE Nubia Red ?Magic\b', 'REDMAGIC', 'REDMAGIC'), (r'^ZTE Nubia\b', 'nubia', 'nubia'), (r'^ZTE\b', 'ZTE', 'ZTE'),
    (r'^Motorola (?:New )?', 'Motorola', ''), (r'^Samsung\b', 'Samsung', ''), (r'^Apple\b', 'Apple', ''),
    (r'^Asus\b', 'ASUS', 'ASUS'), (r'^Tecno Mobile\b', 'TECNO', 'TECNO'), (r'^Infinix\b', 'Infinix', 'Infinix'),
    (r'^Itel\b', 'itel', 'itel'), (r'^Lava Xolo\b', 'XOLO', 'XOLO'), (r'^Lava\b', 'Lava', 'Lava'),
    (r'^UMI (?:Umidigi)?', 'Umidigi', 'Umidigi'), (r'^Doogee HOMTOM\b', 'HomTom', 'HomTom'), (r'^Google\b', 'Google', 'Google'),
    (r'^Sony\b', 'Sony', 'Sony'), (r'^Nothing\b', 'Nothing', 'Nothing'), (r'^Alcatel One Touch\b', 'Alcatel', 'Alcatel'),
    (r'^GiONEE\b', 'Gionee', 'Gionee'), (r'^uleFone\b', 'Ulefone', 'Ulefone'), (r'^RIM\b', 'BlackBerry', ''),
    (r'^Caterpillar CAT\b', 'CAT', 'CAT'), (r'^Lenovo Lemon\b', 'Lenovo', 'Lenovo Lemon'),
]
CUT = re.compile(
    r'\b(?:Dual SIM|Triple SIM|Globa?l?|TD-LTE|LTE-A|LTE|TD-SCDMA|WCDMA|HSPA|UMTS|CDMA|EDGE|GPRS|WiMAX'
    r'|(?:Standard|Premium|Base|Top|Extreme|Ultimate|Starter|Exclusive|Limited|Special|Official|Enhanced|Collector\'?s?|Champion|Flagship|Exploration|Transparent|Elite|Youth) Edition'
    r'|\d+(?:\.\d+)?(?:GB|TB|MB)|V\d+ (?:IN|LATAM|EU|APAC|MEA|GLOBAL|CN))\b')
CODE = re.compile(
    r'^(?:SM-[A-Z]\w+|CPH\d{4}|RMX\d{4}|V\d{4}[A-Z]*|I\d{4}|XT\d{4}(?:-\w+)?|M?\d{4,8}[A-Z0-9]{2,8}|[A-Z]{2,4}\d{3,4}|P[A-Z]{3}\d{2,3}|A\d{3}P?'
    r'|AI\d{4}\w*|ASUS_\w+|NX\d{3}\w*|[A-Z]{3}-[A-Z]{1,2}\d{2}\w*|TA-\d{4}|X\d{3,4}[A-Z]?|G[A-Z0-9]{4}|XQ-\w+|LM-?\w+|IN20\d\d|[A-Z]{2}\d{4}|PCxx|L\d{5}|KSR-\w+|KTUS-\w+)$')


def split_title(title):
    t = re.sub(r'\s{2,}\(.*\)\s*$', '', title.replace('\xa0', ' ')).strip()
    codes = []
    brand, prefix = t.split()[0], t.split()[0]
    for rx, b, p in BRAND_RULES:
        m = re.search(rx, t)
        if m:
            brand, prefix, t = b, p, t[m.end():].strip()
            break
    else:
        t = t[len(prefix):].strip()
    if brand == 'Samsung':
        m = re.match(r'(S[MC][-H]\S+|SC-\S+|SGH-\S+|SHV-\S+|GT-\S+)\s+', t)
        if m:
            c = m.group(1).split('/')[0]
            codes.append(c)
            t = t[m.end():]
    m = CUT.search(t)
    name, rest = (t[:m.start()], t[m.start():]) if m else (t, '')
    for w in re.split(r'[\s/]+', rest):
        if CODE.match(w) and not re.match(r'^\d+GB$', w):
            codes.append(w)
    name = name.strip(' -/')
    # words PhoneDB adds that are not part of the shop name
    name = re.sub(r'\s+(?:UW|NFC|Duos|Optimo Maxx|Optimo|HK|Rev\.?\s?\w)\b', '', name)
    if brand == 'LG':
        name = re.sub(r'^(?:LM|L|D|H|K|M|V|G|E|P|F|X|US|VS|LS|LGL?|MS|AS|AN|UN)-?[A-Z]?\d{2,4}\w*\s+(?=\S)', '', name)
    if brand == 'Apple':
        codes += re.findall(r'\bA\d{4}\b', name)
        name = re.sub(r'\s+A\d{4}\b', '', name)
    words = name.split()
    while len(words) > 2 and CODE.match(words[-1]) and not re.match(r'^[A-Z]\d{1,3}$', words[-1]):
        codes.append(words.pop())
    year = ''
    keep = []
    for w in words:
        if re.match(r'^20[12]\d$', w):
            year = w
        else:
            keep.append(w)
    g5 = '5G' in keep
    g4 = '4G' in keep
    keep = [w for w in keep if w not in ('5G', '4G', '3G')]
    base = ' '.join(keep)
    if brand == 'Xiaomi':
        m = re.match(r'^Mi (\d+)(\w*)(.*)$', base)
        if m and (int(m.group(1)) >= 12 or (m.group(1) == '11' and (m.group(2) == 'T' or 'Lite NE' in base))) and int(m.group(1)) < 30:
            base = base[3:]
        base = re.sub(r'^Mi (Mix (?:Fold|Flip))', r'\1', base)
        base = ('Xiaomi ' if not base.startswith('Mi ') else '') + base
        if base.startswith('Mi '):
            base = 'Xiaomi ' + base
    elif brand == 'POCO':
        base = 'POCO ' + base
    elif prefix:
        base = prefix + ' ' + base
    if brand == 'Motorola':
        base = re.sub(r'^Moto Edge\b', 'Motorola Edge', base)
        base = re.sub(r'^RAZR (\d+\w*)( Ultra)?(?: \d(?:st|nd|rd|th) gen)?$', r'Motorola Razr \1\2', base)
        base = re.sub(r'^RAZR\b', 'Motorola Razr', base)
        base = re.sub(r'^Moto ([ge])(\d)', lambda m: 'Moto ' + m.group(1).upper() + m.group(2), base)
        if not re.match(r'^(Moto|Motorola)', base):
            base = 'Motorola ' + base
    if brand == 'Huawei':
        base = re.sub(r'^Huawei Nova\b', 'Huawei nova', base)
    if brand == 'OPPO':
        base = re.sub(r'\bReno (\d)', r'Reno\1', base)
        if base.startswith('OPPO Narzo'):
            brand, base = 'realme', base.replace('OPPO', 'realme')
    if brand == 'POCO':
        base = base.replace('POCO Poco', 'POCO')
    if brand == 'Samsung':
        base = re.sub(r'\bZ (Flip|Fold) (\d)', r'Z \1\2', base)
        base = re.sub(r'\bNote (\d\d)', r'Note\1', base)
        base = re.sub(r'\s+(?:Star Wars|BTS Edition|Olympic Games Edition|Thom Browne.*|BMW.*|Maison.*)$', '', base)
    base = re.sub(r'\s+\d{2,3}W\b', '', base)            # charging speed is not a model name
    base = re.sub(r'\s+', ' ', base).strip(' /')
    if ' / ' in base and brand in ('Redmi', 'Motorola') and re.match(r'(Redmi|Moto)\b', base.split(' / ')[-1]):
        base = base.split(' / ')[-1]                     # "Hongmi 4X / Redmi 4X": the last one is the shop name
    if base in ('Redmi', 'Redmi Redmi'):
        base = 'Redmi 1'                                 # the very first one had no number
    return dict(brand=brand, base=base, year=year, g4=g4, g5=g5, codes=codes, region=rest)


# ---------------------------------------------------------------- values

MP = [0.3, 2, 3, 5, 7, 8, 10, 11, 12, 13, 16, 20, 21, 23, 24, 25, 32, 40, 48, 50, 60, 64, 100, 108, 200]


def num(s, d=None):
    m = re.search(r'\d+(?:\.\d+)?', s or '')
    return float(m.group(0)) if m else d


def mp(s):
    v = num(s)
    if v is None or v < 0.25:
        return None
    b = min(MP, key=lambda x: abs(x - v) / max(x, 1))
    v = b if abs(b - v) / v < 0.08 else round(v)
    return int(v) if v == int(v) else v


def clean(s):
    s = (s or '').replace('\xa0', ' ').strip()
    return '' if s in ('Yes', ':', '') or s.startswith(': ') else s


def os_name(s):
    s = clean(s)
    m = re.match(r'Google Android ([\d.]+)( Go| Oreo Go)?', s)
    if m:
        return 'Android ' + re.sub(r'\.0(\.0)?$', '', m.group(1)) + (' Go' if m.group(2) or 'Go Edition' in s or 'Go edition' in s else '')
    m = re.match(r'Apple (iOS [\d.]+)', s)
    if m:
        return m.group(1)
    return re.sub(r'^(Huawei|Honor) ', '', s)


def display_type(s, brand):
    s = clean(s)
    if 'OLED' in s:
        return 'OLED' if brand == 'Apple' else 'AMOLED'
    if 'IPS' in s:
        return 'IPS LCD'
    if 'PLS' in s:
        return 'PLS LCD'
    return 'LCD' if s else ''


def ip_rating(sol, liq):
    a = re.match(r'^(\d) ', sol or '')
    b = re.match(r'^(\d) ', liq or '')
    if a and b:
        return 'IP%s%s' % (a.group(1), b.group(1))
    if b and not a:
        return 'IPX' + b.group(1)
    return ''


# Refresh rates PhoneDB leaves out or fills with the touch rate.
def fix_refresh(name, brand, year, hz):
    n = name.lower()
    if brand == 'Apple':
        m = re.match(r'iphone (\d+)(e?)(.*)', n)
        g = int(m.group(1)) if m else 0
        if g >= 17 and not (m and m.group(2)):
            return 120, 0
        return (120, 0) if g >= 13 and 'pro' in n else (60, 0)
    known = {
        'oneplus 7 pro': 90, 'oneplus 7t': 90, 'oneplus 7t pro': 90, 'oneplus 7t pro 5g mclaren': 90, 'realme x2 pro': 90,
        'realme xt 730g': 60, 'google pixel 4': 90, 'google pixel 4 xl': 90, 'nubia red magic 3': 90, 'razer phone': 120, 'razer phone 2': 120,
        'asus rog phone': 90, 'asus rog phone ii': 120, 'asus rog phone 2': 120,
    }
    if n in known:
        return known[n], 0
    if hz and hz > 185:           # touch rate typed into the refresh field
        return (144 if hz >= 300 else 120), 1
    if hz:
        return (60 if hz == 61 else int(hz)), 0
    return 60, (1 if year >= 2019 else 0)


# inner screen sizes, which PhoneDB leaves blank for phones that open like a book
FOLD = [(r'z fold special', 8.0), (r'z fold7|w26$', 8.0), (r'z fold[2-6]|w2[1-5]$', 7.6), (r'galaxy fold|w20', 7.3), (r'pixel (?:9|10) pro fold', 8.0), (r'pixel fold', 7.6),
        (r'find n2?$', 7.1), (r'find n3$|oneplus open', 7.82), (r'x fold', 8.03), (r'mix fold 4', 7.98), (r'mix fold', 8.02),
        (r'magic v', 7.9), (r'mate x ?[35]', 7.85), (r'mate x ?6', 7.93), (r'mate x', 8.0), (r'phantom v fold', 7.85)]


def inner_screen(name, s):
    """(width, height, inches) of the big inside screen, or None for normal phones."""
    a = re.match(r'(\d+)x(\d+)', s.get('Resolution', ''))
    b = re.match(r'(\d+)x(\d+)', s.get('Secondary Display Resolution', ''))
    if not a or not b:
        return None
    pa, pb = (int(m.group(1)) * int(m.group(2)) for m in (a, b))
    if pb < pa * 1.25:
        return None
    for rx, inch in FOLD:
        if re.search(rx, name.lower()):
            return sorted(map(int, b.groups())) + [inch]
    return None


# list name -> the name printed on the box in India; a phone that is already there under that name is merged into it
RENAME = {
    'Galaxy S10 2019': 'Galaxy S10', 'Galaxy A23 5G 2022': 'Galaxy A23 5G', 'Galaxy A22 5G 2021': 'Galaxy A22 5G', 'Galaxy A21 2020': 'Galaxy A21',
    'Galaxy A20 2019': 'Galaxy A20', 'realme 11 5G 2023': 'realme 11 5G', 'Moto G7 2019': 'Moto G7', 'OPPO A57 2022': 'OPPO A57', 'OPPO A77 2022': 'OPPO A77',
    'Redmi K50 5G': 'Redmi K50', 'Redmi K60 5G': 'Redmi K60', 'Redmi K70 5G': 'Redmi K70', 'Redmi K80 5G': 'Redmi K80', 'Nothing CMF Phone 1': 'CMF Phone 1',
    'iPhone SE 2nd gen': 'iPhone SE 2020', 'iPhone SE 3rd gen': 'iPhone SE 2022', 'Moto G62': 'Moto G62 5G', 'Moto G84': 'Moto G84 5G', 'Moto G85': 'Moto G85 5G',
    'Moto G73': 'Moto G73 5G', 'Moto G82': 'Moto G82 5G', 'Moto G71': 'Moto G71 5G', 'Moto G64': 'Moto G64 5G', 'Moto G45': 'Moto G45 5G', 'Moto G34': 'Moto G34 5G',
    'iQOO Neo7': 'iQOO Neo 7', 'Moto G 2nd gen 5G': 'Moto G 5G 2023',
    'Redmi K90 Max 5G': 'Redmi K90 Max', 'Redmi K90 Ultra 5G': 'Redmi K90 Ultra', 'Redmi K100 Pro 5G': 'Redmi K100 Pro', 'Redmi K100 Pro Max 5G': 'Redmi K100 Pro Max',
    'POCO F9 Pro 5G': 'POCO F9 Pro', 'POCO F9 Ultra 5G': 'POCO F9 Ultra',
}
# single facts where the big list is wrong and the shops agree on something else
PATCH = {'OPPO Reno8 T 5G': {'d': 'AMOLED'}, 'Galaxy M17e 5G': {'im': ''}}        # PhoneDB shows a Galaxy A07 for the M17e
CHIP_5G = re.compile(
    r'Dimensity|Snapdragon (?:[4-8]s?\+? (?:Gen|Elite)|695|480|690|750G|765|768|778G|780G|782G|855\+? 5G|865|870|888)|Snapdragon 8 Elite|Unisoc (?:T7[4567]\d$|T8\d\d)'
    r'|Exynos (?:9[89]\d\b.*5G|880|980|990|1080|1280|1330|1380|1480|1580|1680|2\d00)|Apple A(?:1[4-9]|20)|Tensor|Kirin (?:985|990 5G|9000)')


def tidy_names(final):
    for a, b in RENAME.items():
        ka, kb = key_of(a), key_of(b)
        if ka not in final:
            continue
        p = final.pop(ka)
        if kb in final:
            q = final[kb]
            if p.get('x', 0) > q.get('x', 0) or (p.get('x', 0) == q.get('x', 0) and len(json.dumps(p)) > len(json.dumps(q))):
                p, q = q, p
            q['k'] = q.get('k', []) + [c for c in p.get('k', []) if c not in q.get('k', [])]
            for f in ('m', 'st'):
                q[f] = sorted(set(q.get(f) or []) | set(p.get(f) or []))
            p = q
        p['n'] = b
        if b.startswith('CMF'):
            p['b'] = 'CMF'
        final[kb] = p
    for p in final.values():
        p.update(PATCH.get(p['n'], {}))
        if CHIP_5G.search(p.get('c') or '') and '4G Gen' not in p['c'] and int((p.get('y') or '2000')[:4]) >= 2020 and p['b'] != 'Huawei':
            p['g5'] = 1


def key_of(name):
    return re.sub(r'[^a-z0-9+]+', '', name.lower().replace('plus', '+'))


# ---------------------------------------------------------------- Google Play names

PLAY_BRAND = {'oppo': 'OPPO', 'vivo': 'vivo', 'realme': 'realme', 'samsung': 'Samsung', 'redmi': 'Redmi', 'poco': 'POCO', 'xiaomi': 'Xiaomi',
              'oneplus': 'OnePlus', 'infinix': 'Infinix', 'tecno': 'TECNO', 'itel': 'itel', 'lava': 'Lava', 'honor': 'HONOR', 'motorola': 'Motorola',
              'nothing': 'Nothing', 'cmf by nothing': 'CMF', 'google': 'Google', 'micromax': 'Micromax', 'nokia': 'Nokia', 'hmd': 'HMD', 'asus': 'ASUS'}


def play_rows(path):
    raw = open(path, 'rb').read()
    txt = raw.decode('utf-16') if raw[:2] in (b'\xff\xfe', b'\xfe\xff') else raw.decode('utf-8-sig')
    for r in list(csv.reader(txt.splitlines()))[1:]:
        if len(r) > 3 and r[1].strip():
            yield [x.strip() for x in r[:4]]


def read_row(r):
    """One PhoneDB datasheet -> name parts, facts, picture; None when it is not a phone we list."""
    s = {k: clean(v.get('value') if isinstance(v, dict) else v) for k, v in r['specs'].items() if k and k != 'null' and v}
    rel = s.get('Released', '')
    if s.get('Device Category') != 'Smartphone' or s.get('Platform') not in ('Android', 'iOS / iPadOS'):
        return None
    if not rel[:4].isdigit() or int(rel[:4]) < MIN_YEAR:
        return None
    t = split_title(r['title'])
    if not t['base'] or t['base'].lower() == t['brand'].lower():
        return None
    t.update(s=s, img=r['img'], url=r['url'], rel=rel)
    return t


def main(phonedb, play):
    raw = json.load(open(phonedb, encoding='utf-8'))
    have = {re.search(r'id=(\d+)', r['url']).group(1) for r in raw}
    named = collections.defaultdict(list)       # newer datasheets of phones that are typed in under this name
    for r in json.load(open(NEWER, encoding='utf-8')):
        if r.get('name'):
            named[r['name']].append(r)
        elif re.search(r'id=(\d+)', r['url']).group(1) not in have:
            raw.append(r)
    by_code = collections.defaultdict(set)
    for b, m, dev, model in play_rows(play):
        by_code[model.upper()].add((b, m))

    groups = collections.defaultdict(list)
    for r in raw:
        t = read_row(r)
        if not t:
            continue
        # Google's own marketing name settles Samsung and most model-coded phones
        for c in t['codes']:
            hits = [m for b, m in by_code.get(c.upper(), ()) if not re.search(r'[^\x00-\x7f]', m) and m.upper() != c.upper()]
            if hits:
                t['play'] = max(hits, key=lambda m: (len(m), -m.count('-'), m))      # same pick on every run
                break
        if t['brand'] == 'Samsung' and t.get('play') and t['play'].startswith('Galaxy'):
            p = re.sub(r'\s*\(\s*(20\d\d)\s*\)', r' \1', t['play'])
            t['base'] = re.sub(r'\s?5G\b', '', p).strip()
            t['g5'] = '5G' in p and not re.match(r'Galaxy (?:S\d|Note|Z )', p)
            t['g4'] = False
            t['year'] = ''
        if t['brand'] == 'Samsung' and re.match(r'Galaxy (?:S(?!10$)\d|Note|Z |Fold)', t['base']):
            t['g5'], t['year'] = False, ''
        groups[key_of(t['base'])].append(t)

    phones = []
    for rows in groups.values():
        # split one shop name into really different phones: by 5G, then by year + chip
        parts = collections.defaultdict(list)
        any5 = any(x['g5'] for x in rows)
        any4 = any(not x['g5'] for x in rows)
        for x in rows:
            w = round(num(x['s'].get('Display Diagonal'), 0) / 25.4, 1)
            parts[(x['g5'] if (any5 and any4) else None, x['year'], w)].append(x)
        merged = []
        for (g5, yr, w), xs in sorted(parts.items(), key=lambda k: k[1][0]['rel']):
            for m in merged:
                if m[0] == g5 and abs(m[2] - w) <= 0.12 and abs(int(m[3][0]['rel'][:4]) - int(xs[0]['rel'][:4])) <= 1:
                    m[3].extend(xs)
                    break
            else:
                merged.append([g5, yr, w, list(xs)])
        same = collections.Counter((m[0]) for m in merged)
        lead = {}
        for g in same:
            sizes = sorted(((len(m[3]), i) for i, m in enumerate(merged) if m[0] == g), reverse=True)
            if len(sizes) > 1 and sizes[0][0] >= 3 * sizes[1][0]:
                lead[g] = sizes[0][1]
        for i, (g5, yr, w, xs) in enumerate(merged):
            name = xs[0]['base']
            # Google names say whether "5G" is part of the shop name
            pl = ' '.join(x.get('play', '') for x in xs)
            is5 = all(x['g5'] for x in xs)
            if is5 and xs[0]['brand'] != 'Apple':
                if any4 or '5G' in pl or (not pl and xs[0]['brand'] in ('realme', 'vivo', 'OPPO', 'Redmi', 'POCO', 'Motorola', 'OnePlus', 'HONOR')):
                    name += ' 5G'
            if same[g5] > 1 and lead.get(g5) != i and (yr or xs[0]['rel'][:4]) and not re.search(r'20\d\d', name):
                name += ' ' + (yr or xs[0]['rel'][:4])
            phones.append(record(name, xs))
    for name, rows in named.items():
        phones.append(record(name, [t for t in map(read_row, rows) if t]))

    # second pass: same final name -> keep the richer one, merge codes
    final = {}
    for p in phones:
        k = key_of(p['n'])
        if k in final:
            a = final[k]
            if len(json.dumps(p)) > len(json.dumps(a)):
                a, p = p, a
            a['k'] = sorted(set(a.get('k', []) + p.get('k', [])))
            a['m'] = sorted(set(a.get('m', []) + p.get('m', [])))
            a['st'] = sorted(set(a.get('st', []) + p.get('st', [])))
            final[k] = a
        else:
            final[k] = p

    for k in list(final):
        p = final[k]
        m = re.match(r'^(.*?)\s+(?:\S+\s+){0,4}Edition(?: 5G)?$', p['n'])
        while m:
            base = m.group(1)
            q = final.get(key_of(base)) or final.get(key_of(base + ' 5G'))
            if q and q is not p and q.get('c') == p.get('c') and abs(int(q['y'][:4]) - int(p['y'][:4])) < 2 and abs((q.get('s') or 0) - (p.get('s') or 0)) < 0.13:
                q['k'] = sorted(set(q.get('k', []) + p.get('k', [])))
                q['m'] = sorted(set(q.get('m', []) + p.get('m', [])))
                q['st'] = sorted(set(q.get('st', []) + p.get('st', [])))
                del final[k]
                break
            if ' ' not in base:
                break
            m = re.match(r'^(.*?)\s+\S+$', base) if len(base.split()) > 2 else None

    extra = os.path.join(HERE, 'extra_phones.tsv')
    if os.path.exists(extra):
        for p in extra_rows(extra):
            k = key_of(p['n'])
            olds = [final.pop(q) for q in list(final) if q == k or
                    (re.match(re.escape(k) + r'20\d\d$', q) and abs(final[q].get('s', 0) - p['s']) < 0.13)]
            for old in olds:             # typed-in rows win, but keep what they lack
                p.setdefault('k', [])
                p['k'] += [c for c in old.get('k', []) if c not in p['k']]
                for f, v in old.items():
                    if f in ('cc', 'nm', 'co', 'ck', 'g') and old.get('c') != p['c']:
                        continue
                    if v not in ('', None, [], 0) and p.get(f) in ('', None, []):
                        p[f] = v
                    p.setdefault(f, v)
            final[k] = p

    chip_facts(final.values())
    tidy_names(final)

    # Google model codes for every phone whose shop name matches exactly
    names = {}
    for k, p in final.items():
        names[k] = p
        b = p['b'].lower()
        short = key_of(re.sub('^' + re.escape(b) + r'\s+', '', p['n'].lower()))
        names.setdefault(b + ':' + short, p)
    hit = 0
    for b, m, dev, model in play_rows(play):
        if re.search(r'[^\x00-\x7f]', m):
            continue
        m2 = re.sub(r'\s*\(\s*(20\d\d)\s*\)', r' \1', m)
        bb = PLAY_BRAND.get(b.lower(), b).lower()
        sub = bb
        for x in ('redmi', 'poco', 'iqoo', 'realme', 'honor'):
            if m2.lower().startswith(x):
                sub = x
        p = names.get(key_of(m2)) or names.get(sub + ':' + key_of(re.sub('^' + re.escape(sub) + r'\s+', '', m2.lower())))
        if p is not None and model and model.upper() not in [c.upper() for c in p.get('k', [])]:
            p.setdefault('k', []).append(model)
            hit += 1

    out = sorted(final.values(), key=lambda p: (p['b'].lower(), -int(p.get('y', '0')[:4] or 0), p['n']))
    for p in out:
        p['k'] = sorted(set(p.get('k', [])))[:40]
        for f in [f for f, v in p.items() if v in ('', None, [], 0) and f not in ('hq',)]:
            del p[f]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in out) + '\n]\n')
    print('phones', len(out), 'codes added from Google Play', hit, 'bytes', os.path.getsize(OUT))


MONTHS = {m: i + 1 for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split())}


def record(name, xs):
    # the Indian or global version is the one to show; then the fullest record
    def rank(x):
        r = x['region']
        return ((2 if re.search(r'\bIN\b', r) else 0) + (1 if 'Global' in r else 0), len(x['s']))
    xs = sorted(xs, key=rank, reverse=True)
    x = xs[0]
    s = dict(x['s'])
    for o in xs[1:]:
        for k, v in o['s'].items():
            if v and not s.get(k):
                s[k] = v
    first = min(xs, key=lambda q: (q['rel'][:4], MONTHS.get(q['rel'][5:8], 13)))
    year = int(first['rel'][:4])
    mon = MONTHS.get(first['rel'][5:8])
    chip, code = chip_name(s.get('CPU'))
    if chip == 'Unisoc T615' and 'T7250' in s['CPU'] and year >= 2025:
        chip = 'Unisoc T7250'          # same chip, sold under its new number since 2025
        s['Graphical Controller'] = 'ARM Mali-G57MP1'
    nm = re.search(r'(\d+) nm', s.get('CPU', ''))
    cores = re.search(r'\b(single|dual|quad|hexa|octa|deca)-core', s.get('CPU', ''))
    hz, guess = fix_refresh(name, x['brand'], year, num(s.get('Display Refresh Rate')))
    res = re.match(r'(\d+)x(\d+)', s.get('Resolution', ''))
    a, b = (sorted(map(int, res.groups())) if res else (0, 0))
    diag = num(s.get('Display Diagonal'))
    fold = inner_screen(name, s)
    if fold:
        a, b, diag = fold[0], fold[1], fold[2] * 25.4
    bat = int(num(s.get('Nominal Battery Capacity'), 0))
    if bat and (num(s.get('Nominal Battery Voltage'), 0) > 7 or (year >= 2019 and bat < 2700 and (diag or 0) >= 6.2 * 25.4)):
        bat *= 2                       # two cells in series, listed as one
    rams, sts = set(), set()
    for q in xs:
        v = num(q['s'].get('RAM Capacity (converted)'))
        if v and 'GiB' in q['s'].get('RAM Capacity (converted)', ''):
            rams.add(int(v) if v == int(v) else v)
        v = num(q['s'].get('Non-volatile Memory Capacity (converted)'))
        if v and 'GB' in q['s'].get('Non-volatile Memory Capacity (converted)', ''):
            sts.add(1024 if v in (1000, 1024) else int(round(v)))
    cams = [mp(s.get('Number of effective pixels'))] + [mp(s.get(k)) for k in
            ('Aux. Camera Number of Pixels ', 'Aux. 2 Camera Number of Pixels', 'Aux. 3 Camera Number of Pixels')]
    vid = re.match(r'(\d+)x(\d+)', s.get('Video Recording', ''))
    v = max(map(int, vid.groups())) if vid else 0
    ppi = num(s.get('Pixel Density'))
    if diag and a:
        ppi = round((a * a + b * b) ** .5 / (diag / 25.4))
    gpu = re.sub(r'^(ARM|Qualcomm|Imagination|Samsung) ', '', s.get('Graphical Controller', ''))
    gpu = re.sub(r'\s*GPU$', '', gpu)
    gpu = re.sub(r'(Mali-\w+?)(MP|MC)(\d+)', r'\1 MC\3', gpu)
    codes = sorted({c for q in xs for c in q['codes']})
    return dict(
        n=name, b=x['brand'], y='%d%s' % (year, '-%02d' % mon if mon else ''),
        s=round(diag / 25.4, 2) if diag else None, r='%dx%d' % (a, b) if a else '', p=int(ppi) if ppi else None,
        h=hz, hq=guess, tr=int(num(s.get('Touchscreen Sampling rate'), 0)) or None, d=display_type(s.get('Display Type'), x['brand']),
        cut='hole' if s.get('Display Hole') else 'notch' if s.get('Display Notch') else '',
        gl=clean(s.get('Scratch Resistant Screen')),
        c=chip, cc=code, nm=int(nm.group(1)) if nm else None, co=cores.group(1) if cores else '',
        ck=round(num(s.get('CPU Clock'), 0) / 1000, 2) or None, g=gpu, v=chip_speed(chip, year),
        m=sorted(rams), mt=clean(s.get('RAM Type')).replace(' SDRAM', ''), st=sorted(sts),
        sf=clean(s.get('Non-volatile Memory Interface')).replace(' 2-lane', ''),
        bt=bat or None,
        os=os_name(s.get('Operating System')),
        cm=[c for c in cams if c], fc=mp(s.get('Secondary Camera Number of pixels')),
        vr='8K' if v >= 7600 else '4K' if v >= 3400 else 'FHD' if v >= 1900 else 'HD' if v else '',
        w=num(s.get('Width')), l=num(s.get('Height')), t=num(s.get('Depth')), wt=round(num(s.get('Mass'), 0)) or None,
        fp='screen' if 'In-screen' in s.get('Additional sensors', '') else 'body' if 'FP sensor' in s.get('Additional sensors', '') else '',
        gy=1 if s.get('Built-in gyroscope') or x['s'].get('Built-in gyroscope') else 0,
        nf=1 if s.get('NFC') else 0, ir=1 if x['s'].get('IR') else 0, jk=1 if '3.5' in s.get('Audio Output', '') else 0,
        sd=1 if s.get('Expansion Interfaces') else 0, g5=1 if any(q['g5'] for q in xs) else 0,
        ip=ip_rating(s.get('Protection from solid materials'), s.get('Protection from liquids')),
        sp=s.get('Loudspeaker(s)') if s.get('Loudspeaker(s)') in ('mono', 'stereo') else '',
        bl=clean(s.get('Bluetooth')).replace('Bluetooth ', ''),
        im=x['img'].rsplit('/', 1)[-1] if x.get('img') else '', id=int(re.search(r'id=(\d+)', x['url']).group(1)),
        k=codes,
    )


# process, cores, top clock, graphics of chips newer than the PhoneDB dump
CHIPS = {
    'MediaTek Dimensity 6400': (6, 'octa', 2.5, 'Mali-G57 MC2'), 'MediaTek Dimensity 6360': (6, 'octa', 2.4, 'Mali-G57 MC2'),
    'MediaTek Dimensity 7060': (6, 'octa', 2.6, 'IMG BXM-8-256'), 'MediaTek Dimensity 7100': (6, 'octa', 2.4, 'Mali-G610 MC2'),
    'MediaTek Dimensity 7360': (4, 'octa', 2.5, 'Mali-G615 MC2'), 'MediaTek Dimensity 7400': (4, 'octa', 2.6, 'Mali-G615 MC2'),
    'MediaTek Dimensity 8450': (4, 'octa', 3.25, 'Mali-G720 MC7'), 'MediaTek Dimensity 8500': (4, 'octa', 3.4, 'Mali-G720 MC8'),
    'MediaTek Dimensity 9400+': (3, 'octa', 3.73, 'Immortalis-G925 MC12'), 'MediaTek Dimensity 9400e': (4, 'octa', 3.4, 'Immortalis-G720 MC12'),
    'MediaTek Dimensity 9500': (3, 'octa', 4.21, 'Mali-G1 Ultra MC12'), 'MediaTek Dimensity 9500s': (3, 'octa', 3.73, 'Immortalis-G925 MC12'),
    'MediaTek Helio G50': (12, 'octa', 2.2, 'PowerVR GE8320'), 'MediaTek Helio G200': (6, 'octa', 2.2, 'Mali-G57 MC2'),
    'MediaTek Helio G92': (12, 'octa', 2.0, 'Mali-G52 MC2'),
    'Unisoc T7100': (28, 'octa', 1.6, 'PowerVR GE8322'), 'Unisoc T7225': (12, 'octa', 1.8, 'Mali-G57 MC1'), 'Unisoc T7250': (12, 'octa', 1.8, 'Mali-G57 MC1'),
    'Unisoc T615': (12, 'octa', 1.8, 'Mali-G57 MC1'), 'Unisoc T620': (12, 'octa', 2.2, 'Mali-G57 MC1'), 'Unisoc T603': (28, 'octa', 1.8, 'PowerVR GE8322'),
    'Unisoc T765': (6, 'octa', 2.3, 'Mali-G57 MC2'), 'Unisoc T8200': (6, 'octa', 2.3, 'Mali-G57 MC2'), 'Snapdragon 4 Gen 4': (None, 'octa', 2.3, 'Adreno 613'), 'Unisoc T7300': (6, 'octa', 2.2, 'Mali-G57 MC2'),
    'Snapdragon 6 Gen 4': (4, 'octa', 2.3, 'Adreno 810'), 'Snapdragon 6s Gen 4': (4, 'octa', 2.4, 'Adreno 710'),
    'Snapdragon 7 Gen 4': (4, 'octa', 2.8, 'Adreno 722'), 'Snapdragon 7s Gen 4': (4, 'octa', 2.7, 'Adreno 810'),
    'Snapdragon 8 Gen 5': (3, 'octa', 3.8, 'Adreno 829'), 'Snapdragon 8 Elite Gen 5': (3, 'octa', 4.6, 'Adreno 840'),
    'Exynos 2500': (3, 'deca', 3.3, 'Xclipse 950'), 'Exynos 2600': (2, 'deca', 3.8, 'Xclipse 960'), 'Exynos 1680': (4, 'octa', 2.9, 'Xclipse 550'),
    'Google Tensor G5': (3, 'octa', 3.78, 'IMG DXT-48-1536'), 'Google Tensor G6': (None, 'hepta', 4.11, 'PowerVR CXTP-48-1536'),
    'Snapdragon 8 Elite Extreme Gen 6': (None, 'octa', 5.01, 'Adreno 850'), 'MediaTek Helio G99+': (6, 'octa', 2.2, 'Mali-G57 MC2'), 'Apple A19': (3, 'hexa', 4.26, 'Apple GPU'), 'Apple A19 Pro': (3, 'hexa', 4.26, 'Apple GPU'),
}


def chip_facts(phones):
    """Fills process / cores / clock / graphics of hand-typed phones from phones with the same chip."""
    plain = lambda c: re.sub(r'\s+(?:Ultra|Ultimate|Extreme|Extra|Max|Pro|Turbo|Energy|Apex)$|(?<=7300)\+$', '', c)
    seen = collections.defaultdict(collections.Counter)
    for p in phones:
        if p.get('nm') and p.get('g') and not p.get('x'):
            seen[plain(p['c'])][(p['nm'], p.get('co'), p.get('ck'), p['g'])] += 1
    for p in phones:
        if not p.get('x'):
            continue
        c = plain(p['c'])
        f = CHIPS.get(c) or (seen[c].most_common(1)[0][0] if c in seen and c else None)
        if f:
            for k, v in zip(('nm', 'co', 'ck', 'g'), f):
                if not p.get(k):
                    p[k] = v


def extra_rows(path):
    """TSV: name|brand|yyyy-mm|inch|res|hz|panel|cut|chip|ram|storage|mAh|rear cams|front|android|WxHxD|grams"""
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#'):
            continue
        f = [x.strip() for x in line.split('|')]
        f += [''] * (18 - len(f))
        n, b, y, inch, res, hz, panel, cut, chip, ram, sto, bat, rear, front, osv, dims, gram, extra = f[:18]
        a, c = sorted(map(int, res.strip('~').split('x')))
        p = dict(n=n, b=b, y=y, s=float(inch), r='%dx%d' % (a, c), p=round((a * a + c * c) ** .5 / float(inch)), h=int(hz.strip('~')),
                 hq=1 if '~' in hz else 0, rq=1 if '~' in res else 0, d=panel, cut=cut,
                 c=chip, v=chip_speed(chip, int(y[:4])), m=[float(x) if '.' in x else int(x) for x in ram.split(',')] if ram else [],
                 st=[int(x) for x in sto.split(',')] if sto else [], bt=int(bat) if bat else None,
                 cm=[float(x) if '.' in x else int(x) for x in rear.split(',')] if rear else [], fc=(float(front) if '.' in front else int(front)) if front else None,
                 os=osv, g5=1 if re.search(
                     r'5G\b|Dimensity|Snapdragon (?:[4-8]s?\+? Gen|695|480|690|750G|778G|782G|87\d|888|8 Elite)|Unisoc (?:T7[56]\d$|T8\d\d)|Apple A(?:1[4-9]|20)|Tensor', n + ' ' + chip) else 0, x=1)
        if dims:
            p['w'], p['l'], p['t'] = [float(x) for x in dims.split('x')]
        if gram:
            p['wt'] = int(gram)
        yield p


if __name__ == '__main__':
    main(*sys.argv[1:3])

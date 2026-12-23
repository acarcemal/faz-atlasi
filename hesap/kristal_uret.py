"""
Fazların birim hücreleri: COD (Crystallography Open Database, kamu malı) CIF dosyalarından web/kristal/yapilar.js

  python -I hesap/kristal_uret.py

CIF'teki asimetrik birim, dosyadaki simetri işlemleriyle açılır; atom sayısı ve formül denetlenir.
Aynı konumu paylaşan elementler (σ, χ) tek "metal" konumu sayılır: hangi elementin oturacağını çeliğin bileşimi belirler.
"""
import json, os, re, sys
from fractions import Fraction
from math import cos, sin, radians, sqrt

sys.stdout.reconfigure(encoding='utf-8')
B = os.path.dirname(os.path.abspath(__file__))
SAYI = lambda s: float(re.sub(r'\(\d+\)', '', s))


def oku(no):
    s = open(os.path.join(B, 'veri_kristal', f'{no}.cif'), encoding='utf-8', errors='replace').read()
    h = [SAYI(re.search(rf'_cell_{k}\s+(\S+)', s).group(1)) for k in
         ('length_a', 'length_b', 'length_c', 'angle_alpha', 'angle_beta', 'angle_gamma')]
    satir = s.splitlines()
    i = next((i for i, x in enumerate(satir) if x.strip() in ('_space_group_symop_operation_xyz', '_symmetry_equiv_pos_as_xyz')), len(satir))
    sim = []
    for x in satir[i + 1:]:
        x = re.sub(r"^\s*\d+\s+(?=['\"xyz-])", '', x).strip().strip("'\"")
        if x.count(',') != 2:
            break
        sim.append(x)
    j = next(i for i, x in enumerate(satir) if x.strip() == '_atom_site_label')
    kol = []
    while satir[j].strip().startswith('_'):
        kol.append(satir[j].strip()); j += 1
    at = []
    while j < len(satir) and len(satir[j].split()) == len(kol):
        d = dict(zip(kol, satir[j].split())); j += 1
        at.append((d['_atom_site_label'], [SAYI(d['_atom_site_fract_' + k]) for k in 'xyz']))
    return h, sim, at


def uygula(op, r):
    o = []
    for t in op.lower().replace(' ', '').split(','):
        v = 0.0
        for isaret, terim in re.findall(r'([+-]?)([xyz]|\d+/\d+|[\d.]+)', t):
            q = r['xyz'.index(terim)] if terim in ('x', 'y', 'z') else float(Fraction(terim))
            v += -q if isaret == '-' else q
        o.append(v % 1)
    return o


def yakin(p, q):
    return all(min(abs(a - b), 1 - abs(a - b)) < 2e-3 for a, b in zip(p, q))


def ac(no, konum):
    """konum: {etiket: (rol, kısa ad)}; listede olmayan etiketler atlanır (aynı konumun ikinci elementi)"""
    h, sim, at = oku(no)
    out = []
    for ad, r in at:
        if ad not in konum:
            continue
        rol, k = konum[ad]
        yer = []
        for op in sim:
            p = uygula(op, r)
            if not any(yakin(p, q) for q in yer):
                yer.append(p)
        out += [[rol, k] + [round(0.0 if x > 0.9995 else x, 4) for x in p] for p in yer]
    return h, out


# bcc/fcc/bct: konumlar tanımın kendisi
F = [[0, 0, 0], [.5, .5, 0], [.5, 0, .5], [0, .5, .5]]
I = [[0, 0, 0], [.5, .5, .5]]
kub = lambda a: [a, a, a, 90, 90, 90]
MC_no, M2C_no = '9008764', '5910009'
_mc = oku(MC_no)[0]; _m2c = oku(M2C_no)[0]
YAPI = {
    'G': dict(h=kub(3.58), at=[['M', 'M'] + p for p in F] + [['O', 'O'] + p for p in ([.5, .5, .5], [.5, 0, 0], [0, .5, 0], [0, 0, .5])],
              grup='Fm-3m', formul=(4, 0)),
    'A': dict(h=kub(2.866), at=[['M', 'M'] + p for p in I], grup='Im-3m', formul=(2, 0)),
    'D': dict(h=kub(2.93), at=[['M', 'M'] + p for p in I], grup='Im-3m', formul=(2, 0)),
    'M': dict(h=[2.85, 2.85, 2.97, 90, 90, 90], at=[['M', 'M'] + p for p in I] + [['O', 'O', .5, .5, 0], ['O', 'O', 0, 0, .5]],
              grup='I4/mmm', formul=(2, 0)),
    'CU': dict(h=kub(3.615), at=[['M', 'M'] + p for p in F], grup='Fm-3m', formul=(4, 0)),
    'MC': dict(h=_mc, at=[['M', 'M'] + p for p in F] + [['C', 'C'] + p for p in ([.5, .5, .5], [.5, 0, 0], [0, .5, 0], [0, 0, .5])],
               grup='Fm-3m', cod=MC_no, formul=(4, 4)),
    # M2C: metal hcp, oktahedral boşlukların yarısı karbon (istatistik); iki boşluktan biri dolu çizilir
    'M2C': dict(h=_m2c, at=[['M', 'M', .3333, .6667, .25], ['M', 'M', .6667, .3333, .75], ['C', 'C', 0, 0, 0], ['O', 'O', 0, 0, .5]],
                grup='P6₃/mmc', cod=M2C_no, formul=(2, 1)),
}
CIF = {
    'C': ('2300061', {'Fe1': ('M', 'M1'), 'Fe2': ('M', 'M2'), 'C': ('C', 'C')}, 'Pnma', (12, 4)),
    'K23': ('2107332', {'Cr1': ('M', '4a'), 'Cr2': ('M', '8c'), 'Cr3': ('M', '48h'), 'Cr4': ('M', '32f'), 'C1': ('C', 'C')}, 'Fm-3m', (92, 24)),
    'K7': ('1009019', {**{f'Cr{i}': ('M', f'M{i}') for i in range(1, 6)}, 'C1': ('C', 'C'), 'C2': ('C', 'C')}, 'Pnma', (28, 12)),
    # M6C (η): metal konumları Fe-W-C ölçümünden, karbon 16c'de (M12C'deki 8a karbonu alınmaz)
    'K6': ('1530928', {'W1': ('M', '48f'), 'Fe1': ('M', '32e'), 'Fe2': ('M', '16d'), 'C1': ('C', 'C')}, 'Fd-3m', (96, 16)),
    'SG': ('2106166', {'Fe1': ('M', 'A'), 'Cr2': ('M', 'B'), 'Fe3': ('M', 'C'), 'Fe4': ('M', 'D'), 'Fe5': ('M', 'E')}, 'P4₂/mnm', (30, 0)),
    'CHI': ('9015334', {'Mo1': ('M', '2a'), 'Mo2': ('M', '8c'), 'FeD1': ('M', '24g1'), 'FeD2': ('M', '24g2')}, 'I-43m', (58, 0)),
    'LAV': ('1501464', {'Mo001': ('M', '4f'), 'Fe002': ('M', '2a'), 'Fe003': ('M', '6h')}, 'P6₃/mmc', (12, 0)),
}
for k, (no, kon, grup, frm) in CIF.items():
    h, at = ac(no, kon)
    YAPI[k] = dict(h=h, at=at, grup=grup, cod=no, formul=frm)


def eksen(h):
    a, b, c, al, be, ga = h
    al, be, ga = map(radians, (al, be, ga))
    cx = c * cos(be); cy = c * (cos(al) - cos(be) * cos(ga)) / sin(ga)
    return [[a, 0, 0], [b * cos(ga), b * sin(ga), 0], [cx, cy, sqrt(max(0, c * c - cx * cx - cy * cy))]]


def en_kisa(h, at, roller):
    E = eksen(h); A = [a for a in at if a[0] in roller]; en = 99
    for i, p in enumerate(A):
        for q in A[i:]:
            for n in ((x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1)):
                f = [q[2 + k] + n[k] - p[2 + k] for k in range(3)]
                d = sqrt(sum(sum(f[k] * E[k][m] for k in range(3)) ** 2 for m in range(3)))
                if d > 1e-6: en = min(en, d)
    return en


for k, y in YAPI.items():
    m = sum(a[0] == 'M' for a in y['at']); c = sum(a[0] == 'C' for a in y['at'])
    d = en_kisa(y['h'], y['at'], 'MC')
    print(f"{k:4} {y['grup']:9} metal {m:3} karbon {c:3}  en kısa uzaklık {d:.2f} Å")
    assert (m, c) == y['formul'], (k, m, c)
    assert d > 1.7, (k, d)
    y['h'] = [round(x, 4) for x in y['h']]; del y['formul']

with open(os.path.join(B, '..', 'web', 'kristal', 'yapilar.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write("'use strict';\n/* hesap/kristal_uret.py üretir, elle değiştirme. Birim hücreler: h = [a, b, c (Å), α, β, γ], at = [rol, konum, x, y, z]\n"
            "   rol: M metal, C karbon, O karbonun girebildiği boş yer. Kaynak: Crystallography Open Database (cod = kayıt no). */\nwindow.KRISTAL_YAPI = {\n"
            + ',\n'.join(f'  {k}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))}' for k, v in YAPI.items()) + '\n};\n')

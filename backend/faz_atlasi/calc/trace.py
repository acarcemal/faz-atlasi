"""
Sınır izleme (boundary tracing) ile dikey kesit.

Tam ızgara (hesap/kesit_uret.py: 111 satır × 65+ karbon noktası) yerine her sıcaklık satırında:
  1. Seyrek karbon taraması (SEYREK, ~21 nokta) + bir önceki satırın sınırlarının iki yanı (ipucu noktaları)
  2. Faz kümesinin değiştiği her aralık, hepsi tek pycalphad çağrısında olacak şekilde ikiye bölünerek daraltılır
     (bisection) — aralık genişliği TOL(w) altına inene kadar. Aradan üçüncü bir küme çıkarsa aralık ikiye ayrılır.
Satırlar yukarıdan aşağı izlenir; sınırlar sıcaklıkla sürekli kaydığı için ipucu noktaları yeni satırdaki sınırı
çoğunlukla ilk adımda yakalar. Paralel çalışmada sıcaklık aralığı parçalara bölünür, her parça kendi zincirini izler.

Bileşim gösterimi kesit_uret.py ile aynıdır: alaşım elementlerinin mol kesri, ailenin referans karbonunda sabit.
Çıktı satırları web arayüzünün kesit biçimiyle uyumludur: {'T', 'r': [{'p': [fazlar], 'x': [C_baş, C_son]}]}.
"""
import os
import time
from multiprocessing import get_context

import numpy as np

from .engine import agirlik_to_mol, fazlar_icin, get_engine, sira, wC_to_xC

SEYREK = [0.002, 0.006, 0.01, 0.02, 0.035, 0.05, 0.08, 0.12, 0.18, 0.25, 0.35, 0.45, 0.55, 0.65, 0.77, 0.9,
          1.05, 1.2, 1.4, 1.6, 1.8]


def tol(w):
    """Sınırın kabul edilen belirsizliği (ağ.% C): düşük karbonda ferrit çözünürlüğü için ince, yüksekte kaba."""
    return max(0.002, 0.008 * w)


def _alas_mol(bilesim, C_ref):
    x = agirlik_to_mol({**bilesim, 'C': C_ref})
    return {e: v for e, v in x.items() if e not in ('C', 'FE')}


def _anahtar(r):
    return None if r is None else sira(r)


def satir_izle(motor, xa, fazlar, T, ipucu=(), C_max=1.8, once=(), eski=None):
    """
    Tek sıcaklık satırı. Her nokta denge denetiminden geçer (Engine.coz_denetli); geçemeyen nokta kullanılmaz.
    once: komşu satırda kararlı bulunan faz kodları (yalnız hız için).
    eski: satırın önceki bölgeleri. Seyrek taramadaki ve her sınırın iki yanındaki noktalar onları doğruluyorsa ikiye
    bölmeye gerek kalmadan aynen döner.
    Dönüş: (bölgeler, sınırlar, hesaplanan nokta sayısı).
    """
    nokta, kararli = {}, set(once)

    def hesapla(ws):
        ws = sorted({round(float(w), 5) for w in ws if 0 < w <= C_max} - set(nokta))
        if ws:
            for w, (r, itki) in zip(ws, motor.coz_denetli(xa, [wC_to_xC(w, xa) for w in ws], T, fazlar, motor.HIZLI_PDENS, set(kararli))):
                nokta[w] = _anahtar(r) if itki >= -motor.ITKI_ESIK else None
                kararli.update(nokta[w] or ())
        return len(ws)

    if eski:
        ipucu = []
        for a, b in zip(eski, eski[1:]):
            s = a['x'][1]
            ipucu += [s - min(1.2 * tol(s), (s - a['x'][0]) / 2), s + min(1.2 * tol(s), (b['x'][1] - s) / 2)]
        kararli.update(k for b in eski for k in b['p'])
    hesapla([w for w in SEYREK if w <= C_max] + [C_max] + list(ipucu))
    if eski and all(any(b['x'][0] - tol(w) / 2 <= w <= b['x'][1] + tol(w) / 2 and list(k or ()) == b['p'] for b in eski) for w, k in nokta.items()):
        return eski, [{'C': a['x'][1], 'sol': a['p'], 'sag': b['p']} for a, b in zip(eski, eski[1:])], len(nokta)
    for _ in range(24):
        gecerli = sorted((w, k) for w, k in nokta.items() if k is not None)
        araliklar = [(a, b) for (a, ka), (b, kb) in zip(gecerli, gecerli[1:]) if ka != kb and b - a > tol(b)]
        yeni = []
        for a, b in araliklar:
            orta = round((a + b) / 2, 5)
            # orta nokta daha önce denenip çözülemediyse çeyrek noktalar denenir
            yeni += [a + (b - a) / 4, b - (b - a) / 4] if orta in nokta else [orta]
        if not araliklar or not hesapla(yeni):
            break

    gecerli = sorted((w, k) for w, k in nokta.items() if k is not None)
    bolgeler = []
    for i, (w, k) in enumerate(gecerli):
        if bolgeler and bolgeler[-1]['p'] == list(k):
            continue
        s = 0.0 if i == 0 else round(0.5 * (gecerli[i - 1][0] + w), 4)
        if bolgeler:
            bolgeler[-1]['x'][1] = s
        bolgeler.append({'p': list(k), 'x': [s, None]})
    bolgeler[-1]['x'][1] = C_max
    bolgeler = kirintisiz(bolgeler)
    return bolgeler, [{'C': a['x'][1], 'sol': a['p'], 'sag': b['p']} for a, b in zip(bolgeler, bolgeler[1:])], len(nokta)


def kirintisiz(bolgeler):
    """
    İki yanında aynı fazlar olan çok dar bölge (karbonun %6'sı; en az 0,003, en çok 0,01 %C) denge denetiminin eşiğinde kalan tek
    noktadan gelir: komşularıyla birleşir.
    """
    out = [{'p': b['p'], 'x': list(b['x'])} for b in bolgeler]
    i = 1
    while i < len(out) - 1:
        if out[i]['x'][1] - out[i]['x'][0] < min(0.01, max(0.003, 0.06 * out[i]['x'][0])) and out[i - 1]['p'] == out[i + 1]['p']:
            out[i - 1]['x'][1] = out[i + 1]['x'][1]
            del out[i:i + 2]
        else:
            i += 1
    return out


def _ipucu(sinirlar):
    out = []
    for s in sinirlar:
        d = max(0.004, 0.04 * s['C'])
        out += [s['C'] - d, s['C'] + d]
    return out


def _parca(args):
    bilesim, C_ref, Ts, C_max = args
    motor = get_engine()
    xa = _alas_mol(bilesim, C_ref)
    fazlar = fazlar_icin(bilesim)
    satirlar, ipucu, once, n = [], (), (), 0
    for T in Ts:
        b, s, k = satir_izle(motor, xa, fazlar, T, ipucu, C_max, once)
        satirlar.append({'T': T, 'r': b, 's': s})
        ipucu, once, n = _ipucu(s), {f for q in b for f in q['p']}, n + k
    return satirlar, n


def cizgiler(satirlar):
    """Ardışık satırlardaki aynı tür sınırları (sol/sağ faz kümesi aynı, C'si en yakın) çoklu çizgilere bağlar."""
    acik, biten = [], []
    for satir in satirlar:
        yeni = []
        for s in satir['s']:
            tur = (tuple(s['sol']), tuple(s['sag']))
            aday = [c for c in acik if c['tur'] == tur and c not in yeni]
            c = min(aday, key=lambda c: abs(c['pts'][-1][0] - s['C']), default=None)
            if c is None or abs(c['pts'][-1][0] - s['C']) > max(0.1, 0.3 * s['C']):
                c = {'tur': tur, 'pts': []}
            c['pts'].append([s['C'], satir['T']])
            yeni.append(c)
        biten += [c for c in acik if c not in yeni]
        acik = yeni
    biten += acik
    return [{'between': [list(c['tur'][0]), list(c['tur'][1])], 'pts': c['pts']} for c in biten]


def isopleth(bilesim, C_ref, T_min=550, T_max=1100, dT=5, C_max=1.8, islemci=None, havuz=None):
    """
    bilesim: alaşım elementleri ağ.% (büyük harf, C hariç), C_ref: alaşım mol kesirlerinin sabitlendiği karbon.
    havuz: dışarıdan verilen işlem havuzu (birçok aile art arda hesaplanırken işlemler TDB'yi bir kez yükler);
    verilirse islemci havuzun boyudur.
    Dönüş: JSON'a hazır sözlük (alloy_families.isopleth_boundaries).
    """
    t0 = time.time()
    Ts = [float(T) for T in np.arange(T_max, T_min - 0.01, -dT)]
    islemci = islemci or int(os.environ.get('FAZ_TRACE_PROCS', 1))
    if islemci > 1:
        parcalar = [list(p) for p in np.array_split(Ts, islemci) if len(p)]
        isler = [(bilesim, C_ref, [float(T) for T in p], C_max) for p in parcalar]
        if havuz is not None:
            sonuc = havuz.map(_parca, isler, chunksize=1)
        else:
            with get_context('spawn').Pool(len(parcalar)) as pool:
                sonuc = pool.map(_parca, isler)
        satirlar = [s for p, _ in sonuc for s in p]
        n = sum(k for _, k in sonuc)
    else:
        satirlar, n = _parca((bilesim, C_ref, Ts, C_max))
    satirlar.sort(key=lambda s: s['T'])
    return {
        'composition': {e.capitalize(): v for e, v in bilesim.items()},
        'C_ref': C_ref,
        'x_alloy': _alas_mol(bilesim, C_ref),
        'T': [T_min, T_max, dT], 'C_max': C_max,
        'rows': [{'T': s['T'], 'r': s['r']} for s in satirlar],
        'lines': cizgiler(satirlar),
        'phases_considered': fazlar_icin(bilesim),
        'meta': {'method': 'boundary tracing (row bisection)', 'points': n, 'seconds': round(time.time() - t0, 1),
                 'model': 'MatCalc mc_fe v2.062 (ODbL) + pycalphad'},
    }

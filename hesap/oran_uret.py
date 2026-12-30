"""
Kütüphane ailelerinin faz oranları: web/veri/oran/<aile>.js

  FAZ_TDB=hesap/tdb/mc_fe_pycalphad.tdb .venv/Scripts/python hesap/oran_uret.py [--islem 3] [aile ...]
  ... hesap/oran_uret.py --dogrula 12 [aile ...]     rastgele noktalarda doğrudan hesapla karşılaştırır

Aile kesitleri (web/veri/aile) yalnız faz sınırlarını taşır; anlık hesap sunucusu olmayan sitede oranlar buradan gelir.
Her faz bölgesinde birkaç sıcaklıkta, soldan sağa birkaç noktada denge çözülür. Aradaki noktada oran, noktanın bölge
içindeki yatay yerine (u: 0 sol sınır, 1 sağ sınır) göre bulunur (web/kesit.js: oranYerel ile aynı kural). İki sıcaklığın
ortası da hesaplanıp ara değerle karşılaştırılır; fark HATA'yı aşıyorsa aralık 5 °C'ye kadar bölünür.
Biten aile atlanır: kesilen hesap aynı komutla sürer. Kaynak: MatCalc mc_fe v2.062 (TU Wien), ODbL 1.0 + pycalphad.
"""
import argparse, json, os, random, sys, time, warnings
from multiprocessing import get_context

warnings.filterwarnings('ignore')
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(KOK, 'backend'))
VERI = os.environ.get('FAZ_VERI') or os.path.join(KOK, 'web/veri')         # hesap/kesit_onar.py ara klasörde çalıştırır
AILE, ORAN = os.path.join(VERI, 'aile'), os.path.join(VERI, 'oran')
U = {1: (0.5,), 3: (0.03, 0.5, 0.97), 5: (0.03, 0.25, 0.5, 0.75, 0.97)}     # nokta sayısı -> yatay yerler (kesit.js'te de var)
HATA = 0.012
yatay = lambda en: U[1 if en < 0.01 else 3 if en < 0.05 else 5]            # en: bölge genişliği, ağ.% C


def oku(yol):
    s = open(yol, encoding='utf-8').read()
    return json.loads(s[s.index(',') + 1:s.rindex(')')])


def etiketle(rows):
    """Her satırın bölgelerine ad: fazlar, aynı fazlar ayrı bir karbon aralığında yeniden çıkarsa 'fazlar#1'... Alttaki satırın
    örtüşen bölgesiyle aynı adı alır (web/kesit.js: oranEtiket ile aynı kural)."""
    out, once, say = [], [], {}
    for r in rows:
        l = []
        for q in r['r']:
            k = ','.join(q['p'])
            ad = next((n for n, x in once if n.split('#')[0] == k and x[0] <= q['x'][1] and q['x'][0] <= x[1] and all(n != m for m, _ in l)), None)
            if ad is None:
                n = say.get(k, 0)
                say[k] = n + 1
                ad = f'{k}#{n}' if n else k
            l.append((ad, q['x']))
        out.append([n for n, _ in l])
        once = l
    return out


def bolgeler(d):
    """{bölge adı: {T: (sol, sağ)}}"""
    out = {}
    for r, adlar in zip(d['rows'], etiketle(d['rows'])):
        for q, ad in zip(r['r'], adlar):
            out.setdefault(ad, {})[r['T']] = tuple(q['x'])
    return out


def sicakliklar(s):
    """Başlangıç: 50 °C'de bir; bölgenin uçları ve genişliğinin birden değiştiği yerlerin iki yanı (orada u'nun anlamı değişir)"""
    ts = sorted(s)
    sec = {T for T in ts if T % 50 == 0} | {ts[0], ts[-1]}
    for a, b in zip(ts, ts[1:]):
        if b - a > 5 or max(abs(s[a][0] - s[b][0]), abs(s[a][1] - s[b][1])) > 0.12:
            sec |= {a, b}
    return sorted(sec)


def cozucu(d):
    from faz_atlasi.calc import engine as E, trace
    m = E.get_engine()
    b = {e.upper(): x for e, x in d['composition'].items()}
    xa, fz = trace._alas_mol(b, d['C_ref']), E.fazlar_icin(b)
    return lambda ws, T, once=None: [r and {k: q['w'] for k, q in r.items()} for r, _ in m.coz_denetli(xa, [E.wC_to_xC(max(w, 0.002), xa) for w in ws], T, fz, None, once)]


def hesapla(fid):
    if os.path.exists(os.path.join(ORAN, fid + '.js')):      # aynı anda çalışan başka hesap bitirmiş
        return fid, None
    try:
        durum(is_='oran', aile=fid, bekliyor=True)
        bellek_bekle()
        d, nokta = oku(os.path.join(AILE, fid + '.js')), 0
        coz = cozucu(d)
        B = {k: s for k, s in bolgeler(d).items() if ',' in k}
        out = {k: {} for k in B}
        istek, sinanan = {(T, k) for k, s in B.items() for T in sicakliklar(s)}, {}
        while istek:
            for T in sorted({T for T, _ in istek}):
                l = [(k, [B[k][T][0] + u * (B[k][T][1] - B[k][T][0]) for u in yatay(B[k][T][1] - B[k][T][0])]) for q, k in istek if q == T]
                ws = sorted({w for _, x in l for w in x})
                durum(is_='oran', aile=fid, T=T, nokta=nokta)
                nokta += len(ws)
                deger = dict(zip(ws, coz(ws, T, {f for k, _ in l for f in k.split('#')[0].split(',')})))
                for k, x in l:
                    p, satir = k.split('#')[0].split(','), []
                    for w in x:
                        q = deger[w] or {}
                        top = sum(q.get(f, 0) for f in p)
                        # bölgenin fazlarını vermeyen nokta sınırın öbür yanına düşmüştür
                        satir.append([q.get(f, 0) / top for f in p] if top > 0.9 else None)
                    dolu = [i for i, v in enumerate(satir) if v]
                    out[k][T] = [satir[min(dolu, key=lambda i: abs(i - j))] for j in range(len(satir))] if dolu else None
            # ortası hesaplanan aralık: ara değer tutmuyorsa iki yarısı da bölünür
            sonraki = set()
            def ortala(k, a, b):
                m = [T for T in B[k] if a < T < b and T not in out[k]]
                if m:
                    T = min(m, key=lambda T: abs(T - (a + b) / 2))
                    sonraki.add((T, k)); sinanan[T, k] = (a, b)
            if not sinanan:
                for k in B:
                    ts = sorted(T for T in out[k] if out[k][T])
                    for a, b in zip(ts, ts[1:]):
                        ortala(k, a, b)
            else:
                for (T, k), (a, b) in list(sinanan.items()):
                    if (T, k) not in istek or not out[k][T]:
                        continue
                    x0, x1 = B[k][T]
                    t = (T - a) / (b - a)
                    if any(abs((1 - t) * p + t * q - g) > HATA for u, v in zip(yatay(x1 - x0), out[k][T])
                           for p, q, g in zip(ara(out[k][a], u), ara(out[k][b], u), v)):
                        ortala(k, a, T); ortala(k, T, b)
            istek = sonraki
        veri = {k: [[T, [[round(1e4 * x) for x in v] for v in s[T]]] for T in sorted(s) if s[T]] for k, s in out.items()}
        yol = os.path.join(ORAN, fid + '.js')
        with open(yol + '.tmp', 'w', encoding='utf-8') as f:
            f.write(f'ORAN_YUKLE({json.dumps(fid)},' + json.dumps({k: v for k, v in veri.items() if v}, separators=(',', ':')) + ');\n')
        os.replace(yol + '.tmp', yol)
        return fid, None
    except Exception as e:
        return fid, repr(e)


def ara(satir, u):
    us = U[len(satir)]
    if len(us) == 1:
        return satir[0]
    i = max(0, min(len(us) - 2, sum(x <= u for x in us) - 1))
    t = (u - us[i]) / (us[i + 1] - us[i])
    return [max(0, a + t * (b - a)) for a, b in zip(satir[i], satir[i + 1])]


def kestir(d, o, w, T):
    """Dosyadaki veriden oran (T: 5 °C'lik satırlardan biri)"""
    i = next(i for i, r in enumerate(d['rows']) if r['T'] == T)
    j = next(j for j, q in enumerate(d['rows'][i]['r']) if q['x'][0] <= w <= q['x'][1])
    q = d['rows'][i]['r'][j]
    p, (a, b) = q['p'], q['x']
    if len(p) == 1:
        return {p[0]: 1}
    l = o.get(etiketle(d['rows'])[i][j])
    if not l:
        return None
    u = (w - a) / (b - a) if b > a else 0.5
    alt = max((x for x in l if x[0] <= T), key=lambda x: x[0], default=l[0])
    ust = min((x for x in l if x[0] >= T), key=lambda x: x[0], default=l[-1])
    t = (T - alt[0]) / (ust[0] - alt[0]) if ust[0] > alt[0] else 0
    v = [(1 - t) * x + t * y for x, y in zip(ara(alt[1], u), ara(ust[1], u))]
    return dict(zip(p, (x / sum(v) for x in v)))


def dogrula(a):
    fid, n = a
    d, o = oku(os.path.join(AILE, fid + '.js')), oku(os.path.join(ORAN, fid + '.js'))
    coz, rs, out = cozucu(d), random.Random(fid), []
    for _ in range(n):
        T, w = rs.choice(d['rows'])['T'], round(rs.uniform(0.02, 1.2), 3)
        g, k = coz([w], T)[0], kestir(d, o, w, T)
        if g:
            out.append((max(abs(g.get(f, 0) - (k or {}).get(f, 0)) for f in {*g, *(k or {})}), fid, T, w, g, k))
    return out


def havuz(fn, isler, islem):
    import psutil
    with get_context('spawn').Pool(islem, initializer=sessiz, maxtasksperchild=1 if fn is hesapla else 4) as p:
        for r in p.imap_unordered(fn, isler):
            yield r
            if psutil.virtual_memory().available < 0.35 * 2 ** 30:
                print('bellek azaldı, duruyorum; aynı komutla sürer', flush=True)
                sys.exit(3)


def durum(**k):
    """Kontrol paneli (hesap/panel.py) için: bu işlem şu an neyi hesaplıyor"""
    y = os.path.join(KOK, 'hesap', 'onarim', 'durum', f'{os.getpid()}.json')
    try:
        os.makedirs(os.path.dirname(y), exist_ok=True)
        with open(y + '.tmp', 'w', encoding='utf-8') as f:
            json.dump({**k, 'an': time.time()}, f)
        os.replace(y + '.tmp', y)
    except OSError:
        pass


def bellek_bekle():
    """Yeni aileye, büyük sistemlerin sığacağı kadar boş bellek varken başla"""
    import psutil
    for _ in range(120):
        if psutil.virtual_memory().available > 1.6 * 2 ** 30:
            return
        time.sleep(random.uniform(4, 8))


def sessiz():
    if sys.platform == 'win32':      # bilgisayar kullanılırken yavaşlatmasın
        import psutil
        psutil.Process().nice(psutil.IDLE_PRIORITY_CLASS)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('aile', nargs='*')
    p.add_argument('--islem', type=int, default=3)
    p.add_argument('--dogrula', type=int)
    a = p.parse_args()
    os.makedirs(ORAN, exist_ok=True)
    if a.dogrula:
        ad = a.aile or sorted(f[:-3] for f in os.listdir(ORAN) if f.endswith('.js'))
        s = sorted((q for l in havuz(dogrula, [(f, a.dogrula) for f in ad], a.islem) for q in l), key=lambda q: q[0])
        h = [q[0] for q in s]
        print(f'{len(h)} nokta: ortanca {h[len(h) // 2]:.4f}, %90 {h[int(len(h) * .9)]:.4f}, %98 {h[int(len(h) * .98)]:.4f}, en çok {h[-1]:.4f}')
        for q in s[-6:]:
            yaz = lambda x: x and {k: round(v, 3) for k, v in x.items()}
            print(' ', round(q[0], 3), *q[1:4], yaz(q[4]), yaz(q[5]))
        return
    # sık kullanılan aile önce; ızgarası (web/veri/kesit) olan ailelerde de kesit ayrı yüklendiği için oran gerekir
    K = open(os.path.join(KOK, 'web/veri/kutuphane/celikler2.js'), encoding='utf-8').read()
    ailede = [c['aile'] for c in json.loads(K[K.index('{'):K.rindex('}') + 1])['celikler']]
    isler = a.aile or sorted({f for f in ailede if f and os.path.exists(os.path.join(AILE, f + '.js'))}, key=lambda f: (-ailede.count(f), f))
    isler = [f for f in isler if not os.path.exists(os.path.join(ORAN, f + '.js'))]
    if sys.platform == 'win32':
        import ctypes      # hesap sürerken bilgisayar uykuya geçmesin (trace_families.py ile aynı)
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)
    t0 = time.time()
    print(len(isler), 'aile', flush=True)
    for i, (f, hata) in enumerate(havuz(hesapla, isler, a.islem), 1):
        print(f'{i}/{len(isler)} {time.time() - t0:.0f} s {f}', hata or '', flush=True)


if __name__ == '__main__':
    main()

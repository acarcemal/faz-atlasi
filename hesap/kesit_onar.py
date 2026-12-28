"""
Aile kesitlerindeki çözücü gürültüsünü onarır (web/veri/aile/*.js).

  .venv/Scripts/python hesap/kesit_onar.py --say            şüpheli satırları sayar
  .venv/Scripts/python hesap/kesit_onar.py --islem 6 [aile ...]    şüpheli satırları yeniden hesaplar

Denge çözücüsü bazı noktalarda daha yüksek enerjili (yarı kararlı) bir çözümde takılır; kesitte ince sahte bölgeler
ve satırdan satıra yanıp sönen fazlar olarak görünür. Bu noktalar kesin olarak ayıklanabilir: alaşım elementlerinin
mol kesri satır boyunca sabit olduğundan, gerçek dengenin serbest enerjisi karbon mol kesrinin dışbükey işlevidir.
Komşu iki noktanın kirişinden yüksek enerjili nokta denge değildir; daha sık başlangıç ızgarasıyla yeniden çözülür,
yine tutmazsa atılır. Onarılan ailenin oran dosyası silinir; ardından hesap/oran_uret.py çalıştırılır.
"""
import argparse, json, os, random, sys, time
from multiprocessing import get_context

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(KOK, 'backend'), os.path.join(KOK, 'hesap')]
from oran_uret import AILE, ORAN, bellek_bekle, oku, sessiz  # noqa: E402

DAR = 0.05        # iki yanı aynı olan bölge bundan darsa şüpheli (ağ.% C)
KIRIS = 0.05      # kirişin üstünde kabul edilen enerji (J/mol)
YOL = os.path.join(KOK, 'hesap', 'onarim')


def faz(r, w):
    return next((q['p'] for q in r['r'] if q['x'][0] <= w <= q['x'][1]), None)


def supheli(rows):
    """İçinde sahte dar bölge olan ya da iki komşusu birbiriyle anlaşırken kendisi ayrılan satırlar"""
    out = set()
    for i, r in enumerate(rows):
        q = r['r']
        if any(q[j - 1]['p'] == q[j + 1]['p'] and q[j]['x'][1] - q[j]['x'][0] < DAR for j in range(1, len(q) - 1)):
            out.add(i)
        elif 0 < i < len(rows) - 1:
            n = 0
            for k in range(60):
                w = 0.015 + 0.03 * k
                a, b, c = faz(rows[i - 1], w), faz(r, w), faz(rows[i + 1], w)
                n = n + 1 if a == c != b else 0
                if n >= 2:
                    out.add(i)
                    break
    return sorted(out)


def coz(m, xa, xcs, T, fz, pd):
    """[(enerji, faz kümesi)] ya da çözülemeyen nokta için None"""
    import numpy as np
    from pycalphad import equilibrium, variables as v
    from faz_atlasi.calc import engine as E
    el = ['C'] + sorted(xa)
    mod, prf = m.hazir(el, fz)
    eq = equilibrium(m.db, ['FE', 'VA'] + el, fz, {**{v.X(e): x for e, x in xa.items()}, v.X('C'): sorted(xcs), v.T: T + 273.15,
                     v.P: 1e5, v.N: 1}, model=mod, phase_records=prf, calc_opts={'pdens': pd})
    n = eq.Phase.shape[-1]
    P, N, G = eq.Phase.values.reshape(-1, n), eq.NP.values.reshape(-1, n), eq.GM.values.ravel()
    bl = [str(c) for c in eq.X.component.values]
    X = {c: eq.X.sel(component=c).values.reshape(-1, n) for c in bl}
    out = {}
    for i, x in enumerate(sorted(xcs)):
        k = {E.faz_kodu(str(P[i][j]), {c: float(X[c][i][j]) for c in bl}) for j in range(n) if P[i][j] and np.isfinite(N[i][j]) and N[i][j] > 1e-5}
        out[x] = (float(G[i]), tuple(E.sira(k))) if k and np.isfinite(G[i]) else None
    return out


def kiris_ustu(nk):
    """Alt dışbükey zarfın üstünde kalan noktalar. nk: {xC: (enerji, küme)}"""
    zarf = []
    for x in sorted(nk):
        g = nk[x][0]
        while len(zarf) > 1:
            (x0, g0), (x1, g1) = zarf[-2:]
            if g1 >= g0 + (g - g0) * (x1 - x0) / (x - x0):
                zarf.pop()
            else:
                break
        zarf.append((x, g))
    out, i = [], 0
    for x in sorted(nk):
        while i < len(zarf) - 2 and zarf[i + 1][0] < x:
            i += 1
        (x0, g0), (x1, g1) = zarf[i], zarf[min(i + 1, len(zarf) - 1)]
        z = g0 if x1 == x0 else g0 + (g1 - g0) * (x - x0) / (x1 - x0)
        if nk[x][0] - z > KIRIS:
            out.append(x)
    return out


def satir(a):
    """(aile, bileşim, C_ref, T, ipucu karbonları, C_max) -> (T, bölgeler)"""
    fid, bil, C_ref, T, ipucu, C_max = a
    from faz_atlasi.calc import engine as E, trace
    bellek_bekle()
    m, b = E.get_engine(), {e.upper(): x for e, x in bil.items()}
    xa, fz = trace._alas_mol(b, C_ref), E.fazlar_icin(b)
    yedek = [f for f in fz if f != 'HCP_A3'] if 'CU' in xa else None
    nk, wx, kotu = {}, {}, set()

    def ekle(ws, pdler=(60,)):
        xs = {float(E.wC_to_xC(round(w, 5), xa)): round(w, 5) for w in ws if 0.0005 < w <= C_max}
        wx.update(xs)
        kalan = [x for x in xs if x not in kotu]
        for pd in pdler:
            if not kalan:
                break
            r = coz(m, xa, kalan, T, fz, pd)
            bos = [x for x in kalan if r[x] is None]
            if bos and yedek:
                r.update(coz(m, xa, bos, T, yedek, pd))
            for x, v in r.items():
                if v and (x not in nk or v[0] < nk[x][0]):
                    nk[x] = v
        # zarfın üstündekiler: daha sık ızgarayla bir kez daha, olmazsa atılır
        for pd in (200, 700):
            u = kiris_ustu(nk)
            if not u:
                return
            for x, v in coz(m, xa, u, T, fz, pd).items():
                if v and v[0] < nk[x][0]:
                    nk[x] = v
        for x in kiris_ustu(nk):
            del nk[x]
            kotu.add(x)

    # uç noktanın komşusu tek yanlı olduğundan kiriş onu yakalayamaz: orada bütün ızgaralar denenir
    ekle([0.002, 0.006, C_max], (60, 200, 700))
    ekle(sorted({round(w, 3) for w in [*trace.SEYREK, *ipucu]} - {0.002, 0.006, C_max}), (60, 200))
    for _ in range(14):
        s = sorted(nk)
        ara = []
        for x, y in zip(s, s[1:]):
            if nk[x][1] != nk[y][1] and wx[y] - wx[x] > trace.tol(wx[y]):
                w = (wx[x] + wx[y]) / 2
                if float(E.wC_to_xC(round(w, 5), xa)) in kotu:
                    w = wx[x] + (wx[y] - wx[x]) * random.uniform(.2, .8)
                ara.append(w)
        if not ara:
            break
        ekle(ara)
    s, out = sorted(nk), []
    for i, x in enumerate(s):
        p = list(nk[x][1])
        if out and out[-1]['p'] == p:
            continue
        c = 0.0 if i == 0 else round((wx[s[i - 1]] + wx[x]) / 2, 4)
        if out:
            out[-1]['x'][1] = c
        out.append({'p': p, 'x': [c, None]})
    out[-1]['x'][1] = C_max
    # sınır belirsizliğinden dar, iki yanı aynı artık bölge kalmasın
    i = 1
    while i < len(out) - 1:
        if out[i - 1]['p'] == out[i + 1]['p'] and out[i]['x'][1] - out[i]['x'][0] <= 1.5 * trace.tol(out[i]['x'][1]):
            out[i - 1]['x'][1] = out[i + 1]['x'][1]
            del out[i:i + 2]
        else:
            i += 1
    return fid, T, out


def calis(a):
    """Ardışık satırlar: her satır bir öncekinin onarılmış sınırlarından başlar. a: (aile, bileşim, C_ref, [(T, ipucu)], C_max)"""
    f, bil, C_ref, satirlar, C_max = a
    out, once = [], set()
    for T, ip in satirlar:
        try:
            r = satir((f, bil, C_ref, T, sorted({*(once or ip)}), C_max))[2]
            once = {q['x'][1] + s * max(.004, .012 * q['x'][1]) for q in r[:-1] for s in (-1, 1)}
            with open(os.path.join(YOL, f + '.jsonl'), 'a', encoding='utf-8') as o:
                o.write(json.dumps([T, r]) + '\n')
            out.append((T, r))
        except Exception as e:
            out.append((T, repr(e)))
    return f, out


def main():
    p = argparse.ArgumentParser()
    p.add_argument('aile', nargs='*')
    p.add_argument('--islem', type=int, default=4)
    p.add_argument('--say', action='store_true')
    p.add_argument('--hepsi', action='store_true', help='şüpheli görünmese de bütün satırlar (geniş sahte bölge için)')
    p.add_argument('--biriktir', action='store_true', help='web dosyalarına dokunma; sonuçlar hesap/onarim içinde birikir, bayraksız çalıştırınca yazılır')
    a = p.parse_args()
    adlar = a.aile or [f[:-3] for f in os.listdir(AILE) if f.endswith('.js')]
    D = {f: oku(os.path.join(AILE, f + '.js')) for f in adlar}
    S = {f: list(range(len(d['rows']))) if a.hepsi else supheli(d['rows']) for f, d in D.items()}
    # çok elementli ailede nokta başına süre katlanır: hızlı bitenler önce
    adlar = sorted((f for f in adlar if S[f]), key=lambda f: (len(D[f]['composition']), -len(S[f])))
    print(len(adlar), 'aile,', sum(map(len, S.values())), 'şüpheli satır', flush=True)
    if a.say:
        print(*(f'{len(S[f])} {f}' for f in adlar[:40]), sep='\n')
        return
    os.makedirs(YOL, exist_ok=True)
    isler, biten = [], {}
    for f in adlar:
        y = os.path.join(YOL, f + '.jsonl')           # kesilirse buradan sürer
        biten[f] = {T: r for T, r in map(json.loads, open(y, encoding='utf-8'))} if os.path.exists(y) else {}
        rows = D[f]['rows']
        grup = []
        for i in S[f]:
            if rows[i]['T'] in biten[f]:
                continue
            ip = {q['x'][1] + s for r in rows[max(0, i - 1):i + 2] if len(r['r']) < 9 for q in r['r'][:-1] for s in (-.012, .012)}
            if not grup or i - grup[-1][0] > 2 or len(grup) >= 6:
                grup = []
                isler.append((f, D[f]['composition'], D[f]['C_ref'], grup, D[f]['C_max']))
            grup.append((i, rows[i]['T'], sorted(ip)))
    isler = [(f, b, c, [(T, ip) for _, T, ip in g], m) for f, b, c, g, m in isler]
    nokta = sum(len(x[3]) for x in isler)
    kalan = {f: len(S[f]) - sum(rows_T in biten[f] for rows_T in (D[f]['rows'][i]['T'] for i in S[f])) for f in adlar}
    t0, hata = time.time(), 0

    def yaz(f):
        if a.biriktir:
            return
        d = D[f]
        for r in d['rows']:
            if r['T'] in biten[f]:
                r['r'] = biten[f][r['T']]
        with open(os.path.join(AILE, f + '.js.tmp'), 'w', encoding='utf-8', newline='\n') as o:
            o.write(f'AILE_YUKLE({json.dumps(f)},' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ');\n')
        os.replace(os.path.join(AILE, f + '.js.tmp'), os.path.join(AILE, f + '.js'))
        if os.path.exists(q := os.path.join(ORAN, f + '.js')):
            os.remove(q)
        print(f'  yazıldı {f}: kalan şüpheli {len(supheli(d["rows"]))}/{len(S[f])}', flush=True)

    for f in adlar:
        if not kalan[f]:
            yaz(f)
    n = 0
    with get_context('spawn').Pool(a.islem, initializer=sessiz, maxtasksperchild=3) as h:
        for f, sonuc in h.imap_unordered(calis, isler):
            for T, r in sonuc:
                n += 1
                if isinstance(r, str):
                    hata += 1
                    print('hata', f, T, r, flush=True)
                else:
                    biten[f][T] = r
            kalan[f] -= len(sonuc)
            if not kalan[f]:
                yaz(f)
            print(f'{n}/{nokta} {time.time() - t0:.0f} s, hata {hata}', flush=True)


if __name__ == '__main__':
    main()

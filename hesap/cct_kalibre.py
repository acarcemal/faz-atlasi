"""CCT hız katsayılarının ve sertlik bağıntılarının ölçümlere kalibrasyonu.
Yayımlanmış katsayılar önsel (ridge): veri bir katsayıyı desteklemiyorsa yayımlanmış değerde kalır.
Eğitim: Rose–Hougardy (423 ölçüm) + SAE H bantları (borsuz, bant ortası). Sınama: çelik ailesi dışarıda bırakılır.
Kullanım: python hesap/cct_kalibre.py ÖNSEL [ÖNSEL...]"""
import os, sys, json
import numpy as np, pandas as pd
from concurrent.futures import ProcessPoolExecutor
from cct_model import *

def tanim():
    t = []
    for k, s in (('F', [1.5, 2.5, 0.6, 0.8, 0.6, 1.0, 2.0]), ('P', [1.5, 2.5, 0.6, 1.0, 0.6, 1.0, 2.5]), ('B', [2, 5, 0.6, 0.8, 0.5, 0.8, 1.5])):
        t += [(k, i, v) for i, v in enumerate(s)]
    t += [('pMo', None, 2.0), ('taneT', None, 1.0), ('cS', None, float(os.environ.get('CCT_CS', 0.5))), ('Bs', None, 25.0), ('sF', None, 1.5), ('sP', None, 1.5), ('sB', None, 1.5)] + [(a + b, None, 0.25) for a in 'nk' for b in 'FPB']
    for k, s in (('hM', [25, 80, 15, 10, 6, 10, 15, 10]), ('hB', [60, 80, 60, 40, 15, 40, 50]), ('hBl', [15, 20, 12, 8, 4, 8, 10]),
                 ('hF', [20, 40, 15, 10, 5, 10, 15]), ('hFl', [6, 12, 5, 4, 2, 4, 5])):
        t += [(k, i, v) for i, v in enumerate(s)]
    return t
TAN = tanim(); NP = len(TAN)

def ac(th, n=None):
    """th: (p,) ya da (m, p); m varsa her satır n noktaya yayılır"""
    th = np.atleast_2d(th); P = {k: (np.tile(v.astype(float), (len(th), 1)) if np.ndim(v) else np.full(len(th), float(v))) for k, v in YAYIN.items()}
    for (k, i, s), z in zip(TAN, th.T):
        if i is None: P[k] = P[k] + z * s
        else: P[k][:, i] += z * s
    if n is None: return {k: v[0] for k, v in P.items()}
    return {k: np.repeat(v, n, axis=0) for k, v in P.items()}

rob = lambda r: np.sign(r) * np.sqrt(2 * (np.sqrt(1 + r * r) - 1))
def artik(th, V, prior):
    """th (m,p) -> (m, artık sayısı)"""
    th = np.atleast_2d(th); m = len(th); X, hz, TA, HV, FR, w, N, BT = V; n = len(X); r1 = FR[:, 0] >= 0
    XX, H, T = np.tile(X, (m, 1)), np.tile(hz, m), np.tile(TA, m); P = ac(th, n)
    O, bt = coz(XX, H, T, P, 5.0, np.tile(N, m), True); h = sertlik(XX, H, O, P).reshape(m, n)
    kg = np.tile(kalinti(X), m); F = np.tile(FR, (m, 1))
    hm = sertlik(XX, H, np.column_stack([F[:, 0], 0 * H, F[:, 1], F[:, 2] * (1 - kg), F[:, 2] * kg]), P).reshape(m, n)
    O = O.reshape(m, n, 5); fr = np.stack([O[..., 0] + O[..., 1], O[..., 2], O[..., 3] + O[..., 4]], -1) - FR
    hv, tv = np.isfinite(HV), np.isfinite(BT); bt = bt.reshape(m, n, 2)
    return np.concatenate([(w * rob((h - HV) / 30))[:, hv], (0.7 * w * rob((hm - HV) / 30))[:, r1 & hv], (0.6 * w[:, None] * rob(fr / 0.12))[:, r1].reshape(m, -1),
                           (np.where(N > 0, W_SIC, w)[:, None] * rob((bt - BT) / 20))[:, tv], prior * th], 1)

def uydur(V, prior=1.0, it=16):
    th = np.zeros(NP); lam = 0.3; r = artik(th, V, prior)[0]; f = r @ r; eps = 0.03
    for _ in range(it):                                   # Levenberg–Marquardt; türev toplu hesaplanır
        J = ((artik(th + eps * np.eye(NP), V, prior) - r) / eps).T; A = J.T @ J; g = J.T @ r; eski = f
        L = [lam * k for k in (0.1, 1, 10, 100)]
        D = np.array([th - np.linalg.solve(A + l * np.diag(np.diag(A)), g) for l in L]); R = artik(D, V, prior); ff = (R * R).sum(1); k = int(ff.argmin())
        if ff[k] >= f: break
        th, r, f, lam = D[k], R[k], ff[k], max(L[k], 1e-3)
        if eski - f < 1e-3 * eski: break
    return th

W_SIC = float(os.environ.get('CCT_WT', 0.4))   # Trzaska sıcaklıklarının ağırlığı
def trzaska(d):
    """Trzaska 2015: ~500 ölçülmüş CCT diyagramından ferrit ve beynit başlangıcı, °C (yayımlanan ort. sapma 20 ve 31 °C).
    Atlasta sıcaklık yazmıyor; yapının ölçüldüğü (≥ %5) noktalarda bu değer hedef alınır. Hız: 800–500 °C ortalaması"""
    q = (60 * d.hiz * (300 / 680) / np.log(780 / 480)) ** 0.25; T = d.T_aust_C
    F = 857 - 257 * d.C - 69 * d.Mn + 23 * d.Si - 20 * d.Cr - 38 * d.Ni - 20 * d.Mo + 34 * d.V + 0.07 * T - 17 * q
    B = 675 - 212 * d.C - 57 * d.Mn - 17 * d.Si - 49 * d.Cr - 29 * d.Ni - 60 * d.Mo - 94 * d.V + 0.056 * T - 1.6 * q
    return F.where((d.f_FP >= 0.05) & (d.C < 0.65)), B.where((d.f_B >= 0.05) & (d.C < 0.65))

aile = lambda s: s.split('|')[0].rstrip('*')
W_YAYIN = float(os.environ.get('CCT_W', 0.6))            # az sayıda ama hem pay hem sıcaklık içeren yayın ölçümlerinin ağırlığı
W_YENI = float(os.environ.get('CCT_WY', W_YAYIN))           # açık lisanslı (CC BY) dilatometre ölçümleri; 0: yalnız sınamada
AYNI = {'T6 42CrMo4': 'R:42CrMo4', 'M 16MnCr5': 'R:16MnCr5', 'E2 EN8': 'R:Ck45', 'T4 C45': 'R:Ck45', 'E1 EN3B': 'R:EN3B', 'E3 SA-540': 'R:SA-540'}   # aynı çelik hem eğitimde hem sınamada olmasın
def veri():
    d = rose(); d['g'] = 'R:' + d.steel.map(aile); d['w'] = 1.0; d['TA'] = d.T_aust_C
    j = jominy(); j['g'] = ('J:' + j.grade.str[:2]).replace('J:41', 'R:42CrMo4'); j['w'] = 0.6
    b = pd.concat([bagimsiz(), zhang()], ignore_index=True); b['g'] = b.ad.map(AYNI).fillna('L:' + b.ad); b['w'] = 1.0; b['steel'] = b.ad
    for c in ('f_FP', 'f_B', 'f_M'): j[c] = -1.0; b[c] = -1.0
    d['N'] = 1; j['N'] = 1; y = yayin(); y['g'] = 'R:' + y.aile; y['w'] = np.where(y.kaynak.str.contains('CC BY'), W_YENI, W_YAYIN)
    for t, k in ((d, 'R'), (j, 'J'), (b, 'L'), (y, 'Y')): t['kay'] = k
    for t in (j, b): t['Fs'] = t['Bs'] = np.nan
    d['Fs'], d['Bs'] = trzaska(d)
    return pd.concat([d, j, b, y], ignore_index=True)
def paket(d): return (d[EL].to_numpy(float), d.hiz.to_numpy(float), d.TA.to_numpy(float), d.HV.to_numpy(float), d[['f_FP', 'f_B', 'f_M']].to_numpy(float), d.w.to_numpy(float), d.N.to_numpy(float), d[['Fs', 'Bs']].to_numpy(float))

def kat(a):
    k, K, prior = a; d = veri(); G = sorted(d.g.unique()); disari = d.g.isin(G[k::K]) if k is not None else d.g.isin([])
    P = ac(uydur(paket(d[~disari & (d.w > 0)]), prior))
    if k is None: return P
    t = d[disari]; a = (t[EL], t.hiz.to_numpy(), t.TA.to_numpy(), P); N = t.N.to_numpy(); O, bt = coz(*a, 2.0, N, True); h = sertlik(t[EL], a[1], O, P)
    return pd.DataFrame({'h': h, 'Fs': bt[:, 0], 'Bs': bt[:, 1], 'FP': O[:, 0] + O[:, 1], 'B': O[:, 2], 'M': O[:, 3] + O[:, 4]}, index=t.index)

if __name__ == '__main__':
    d = veri(); q = dokum(); K = 11; pr = [float(x) for x in sys.argv[1:]] or [0.7]; kay = d.kay; H = d.HV.notna()
    with ProcessPoolExecutor(int(os.environ.get('CCT_IS', 11))) as ex: s = list(ex.map(kat, [(k, K, p) for p in pr for k in [None] + list(range(K))]))
    for i, p in enumerate(pr):
        P, *kk = s[i * (K + 1):(i + 1) * (K + 1)]; r = pd.concat(kk).sort_index(); print('=== önsel', p, 'yayın ağırlığı', W_YAYIN, W_YENI, 'sıcaklık ağırlığı', W_SIC)
        ozet('Yayın dışındakiler, aile dışarıda', d[kay != 'Y'], r.h[kay != 'Y'], 'g')
        for k, ad, gr in (('R', 'Rose–Hougardy', 'steel'), ('L', 'Collins/Trzaska/Merkblatt/Zhang', 'steel'), ('J', 'SAE H bandı', 'grade'), ('Y', 'Sabit hızlı yayın diyagramları', 'steel')):
            m = (kay == k) & H; g = ozet('  ' + ad, d[m], r.h[m], gr); print('    ', {a: int(v) for a, v in g.sort_values().tail(13).items()})
        yn = (kay == 'Y') & d.kaynak.fillna('').str.contains('CC BY'); ozet('  CC BY ölçümleri', d[yn & H], r.h[yn & H], 'steel')
        for k in 'RY':
            m = (kay == k) & (d.f_FP >= 0); print('  pay (puan)', k, {a: f'{100 * np.abs(r[a] - d[c])[m].mean():.1f} ({100 * (r[a] - d[c])[m].mean():+.1f})' for a, c in (('FP', 'f_FP'), ('B', 'f_B'), ('M', 'f_M'))},
                'en bol yapı doğru %', round(100 * (r[['FP', 'B', 'M']].to_numpy()[m].argmax(1) == d[['f_FP', 'f_B', 'f_M']].to_numpy()[m].argmax(1)).mean()))
        for k, a in ((k, a) for k in 'RY' for a in ('Fs', 'Bs')): e = (r[a] - d[a])[kay == k].dropna(); print('  başlangıç', 'Trzaska' if k == 'R' else 'ölçüm', a, len(e), f'ort {e.abs().mean():.0f} yan {e.mean():+.0f} °C')
        h, _ = hv(q[EL], q.hiz.to_numpy(), q.TA.to_numpy(), P); print({k: int(v) for k, v in ozet('SON SINAV: 5 ölçülmüş Jominy', q, h, 'ad').items()})
        print('  sabit hız çarpanı', round(float(np.exp(P['cS'])), 2), 'Bs ek', round(P['Bs'], 1), 'F', P['F'].round(2)[:7], 'B', P['B'].round(2)[:7])
        json.dump({k: v.tolist() for k, v in P.items()}, open(KOK / 'veri_cct' / f"katsayilar{os.environ.get('CCT_AD', '')}.json", 'w'))

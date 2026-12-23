"""
Temperlenmiş martenzitin sertliği: ölçümlere uydurma ve sınama.

  python -I hesap/temper_kalibre.py          katsayıları basar, web/soguma/temper.js içine yazar

Veri: hesap/veri_cct/temperleme.csv (Raiipa derlemesi; Grange ve Baughman 1956, Penha 2010 ve başka yayınlar).
Model: Hollomon–Jaffe parametresi P = T(K)·(c + log10 saat)/1000 ve sertliğin P'ye göre eğrisi; eğri karbona, alaşım
elementlerinin katkısı da P'ye bağlıdır (Grange, Hribal, Porter 1977'nin toplanır katkı yaklaşımı). Ridge regresyonu.
Sınama: her çelik (aynı ad) sırayla dışarıda bırakılır, model onu hiç görmeden kestirir.
"""
import csv, json, os, re, sys
import numpy as np

sys.stdout.reconfigure(encoding='utf-8')
B = os.path.dirname(os.path.abspath(__file__))
EL = ['Mn', 'Si', 'Ni', 'Cr', 'Mo', 'V']


def oku():
    ad, t, T, C, X, H, H0, kay = [], [], [], [], [], [], [], []
    for r in csv.DictReader(open(os.path.join(B, 'veri_cct', 'temperleme.csv'), encoding='utf-8')):
        ad.append(r['celik']); kay.append(r['kaynak']); t.append(float(r['sure_s'])); T.append(float(r['T_C'])); C.append(float(r['C']))
        X.append([float(r[e]) for e in EL]); H.append(float(r['HRC'])); H0.append(float(r['HRC_ilk'] or 'nan'))
    return np.array(ad), np.array(t), np.array(T), np.array(C), np.array(X), np.array(H), np.array(H0), np.array(kay)


def matris(t, T, C, X, c):
    p = ((T + 273.15) * (c + np.log10(t / 3600)) / 1000 - 15) / 4
    g = [p ** i for i in range(4)]
    k = [g[i] * q for q in (np.ones_like(C), np.sqrt(C), C) for i in range(4)]
    k += [X[:, j] * g[i] for j in range(len(EL)) for i in range(3)]
    return np.stack(k, 1)


def coz(M, y, lam):
    o = np.sqrt((M ** 2).mean(0)); o[o == 0] = 1; Z = M / o
    R = lam * np.eye(Z.shape[1]) * len(y); R[0, 0] = 0
    return np.linalg.solve(Z.T @ Z + R, Z.T @ y) / o


def cv(ad, M, y, lam):
    q = np.empty_like(y)
    for a in np.unique(ad):
        d = ad == a; q[d] = M[d] @ coz(M[~d], y[~d], lam)
    return q


if __name__ == '__main__':
    ad, t, T, C, X, H, H0, kay = oku()
    print(len(H), 'ölçüm,', len(np.unique(ad)), 'çelik;', {k: int((kay == k).sum()) for k in np.unique(kay)})
    en = None
    for c in np.arange(14, 23.1, 1):
        M = matris(t, T, C, X, c)
        for lam in (1e-5, 1e-4, 3e-4, 1e-3, 3e-3):
            q = cv(ad, M, H, lam); e = np.abs(q - H).mean()
            if en is None or e < en[0]: en = (e, c, lam, q)
    e, c, lam, q = en
    d = q - H
    print(f'c = {c}, lambda = {lam}: görülmemiş çelikte ort. sapma {e:.2f} HRC, RMSE {np.sqrt((d ** 2).mean()):.2f}, %80 içinde ±{np.quantile(abs(d), .8):.1f}, %90 ±{np.quantile(abs(d), .9):.1f}')
    for lo, hi in ((0, 250), (250, 450), (450, 600), (600, 800)):
        m = (T >= lo) & (T < hi); print(f'  {lo}-{hi} °C  n={m.sum():4} ort {abs(d[m]).mean():.2f} yanlılık {d[m].mean():+.2f}')
    for a in np.unique(ad):
        m = ad == a; print(f'  {a:22} n={m.sum():3} C {C[m][0]:.2f} ort {abs(d[m]).mean():.2f} yanlılık {d[m].mean():+.2f}')
    w = coz(matris(t, T, C, X, c), H, lam)
    k = {'c': float(c), 'w': [float(f'{v:.6g}') for v in w], 'pay': round(float(np.quantile(abs(d), .8)), 1), 'mae': round(float(e), 2), 'n': len(H), 'celik': len(np.unique(ad))}
    yol = os.path.join(B, '..', 'web', 'soguma', 'temper.js')
    if os.path.exists(yol):
        s = open(yol, encoding='utf-8').read()
        s = re.sub(r'/\*K\*/.*?/\*K\*/', lambda _: '/*K*/' + json.dumps(k) + '/*K*/', s, flags=re.S)
        open(yol, 'w', encoding='utf-8', newline='\n').write(s); print('yazıldı')
    print(k)

"""web/soguma/cct.js hesabının numpy karşılığı; kalibrasyon ve doğrulama için.
Bütün noktalar aynı anda (vektörel) çözülür. P: parametre sözlüğü; YAYIN = makaledeki katsayılar."""
import copy
import numpy as np
import pandas as pd
from pathlib import Path

KOK = Path(__file__).resolve().parent
EL = ['C', 'Si', 'Mn', 'Ni', 'Cr', 'Mo', 'V']
# ln(FC), ln(PC), ln(BC): [sabit, C, Si, Mn, Ni, Cr, Mo, V]; perlitte Mo'nun karekökü girer
YAYIN = {
    'F': np.array([1, 6.31, 0.31, 1.78, 1.12, 2.7, 4.06, 0.0]),
    'P': np.array([-4.25, 4.12, 0.44, 4.36, 1.71, 3.33, 5.19, 0.0]),
    'B': np.array([-10.23, 10.18, 0.0, 0.85, 0.55, 0.9, 0.36, 0.0]),
    'G': np.array([0.41, 0.32, 0.29]),      # tane üsteli: ferrit, perlit, beynit
    'tane0': 8.0, 'taneT': 0.0, 'pMo': 0.0,  # perlitte Mo'nun doğrusal terimi
                # ASTM no = tane0 - taneT*(T_A - 860)/100
    'sF': 0.0, 'sP': 0.0, 'sB': 0.0,         # ortak etki katsayıları
    'nF': 0.4, 'nP': 0.4, 'nB': 0.4, 'kF': 0.4, 'kP': 0.4, 'kB': 0.4,
    'cS': 0.0,                              # sabit hızda (dilatometre) dönüşüme kalan etkin sürenin düzeltmesi: hız x exp(cS)
    'Bs': 0.0,                              # Bs düzeltmesi, °C
    # Maynier sertlikleri: [sabit, C, Si, Mn, Ni, Cr, Mo] + log10(V)*[sabit, C, Si, Mn, Ni, Cr, Mo, V]
    'hM': np.array([127, 949, 27, 11, 8, 16, 0, 21.0]),
    'hB': np.array([-323, 185, 330, 153, 65, 144, 191.0]), 'hBl': np.array([89, 53, -55, -22, -10, -20, -33.0]),
    'hF': np.array([42, 223, 53, 30, 12.6, 7, 19.0]), 'hFl': np.array([10, 0, -19, 0, 4, 8, 0, 130.0]),
}
KRAUSS = np.array([[0.05, 260], [0.1, 370], [0.2, 505], [0.3, 615], [0.4, 700], [0.5, 760], [0.6, 795], [0.7, 825], [0.8, 840], [0.9, 846], [1, 848], [1.2, 838]])
E140 = np.array([[238, 20], [266, 25], [302, 30], [345, 35], [392, 40], [446, 45], [513, 50], [595, 55], [697, 60], [832, 65], [940, 68]])


def ic(D, k):
    """D @ k; k her nokta için ayrı satırsa satır satır"""
    return D @ k if np.ndim(k) == 1 else np.einsum('ij,ij->i', D, k)


def yum(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ms(X):
    C, Si, Mn, Ni, Cr, Mo, _ = X.T
    a = 539 - 423 * C - 30.4 * Mn - 17.7 * Ni - 12.1 * Cr - 7.5 * Mo
    b = 565 - 600 * (1 - np.exp(-0.96 * C)) - 31 * Mn - 13 * Si - 10 * Cr - 18 * Ni - 12 * Mo
    g = yum(0.3, 0.5, C)
    return a * (1 - g) + b * g


def kalinti(X):
    C, Si, Mn, Ni, Cr, Mo, _ = X.T
    k = np.maximum(27.2 - 0.14 * Mn - 0.21 * Si - 0.11 * Cr - 0.08 * Ni - 0.05 * Mo - 19.8 * (1 - np.exp(-1.56 * C)), 5) / 1000
    M = ms(X)
    return np.where(M > 20, np.exp(-k * (M - 20)), 1.0)


def pay(x, n=0.4, k=0.4):
    """Dönüşüm hızının pay çarpanı; n başlangıcın, k sonun keskinliği (Li 1998: ikisi de 0,4)"""
    y = np.clip(x, 1e-6, 0.999)
    return y ** (n * (1 - y)) * (1 - y) ** (k * y)


ORTAM = 20.0
def newton700(T1, T2, t):
    """T1'den T2'ye t saniyede üstel (Newton) soğuyan parçanın 700 °C'deki hızı"""
    return (700 - ORTAM) * np.log((T1 - ORTAM) / (T2 - ORTAM)) / t


def coz(X, hiz, TA, P=YAYIN, adim=2.0, N=None, bas=False):
    """-> F, P, B, M, RA oranları (bas: ayrıca ferrit+perlitin ve beynitin %1'e ulaştığı sıcaklık; ulaşmazsa Ms). X: n×7 bileşim, hiz: 700 °C'deki hız, °C/s; N: 1 = üstel (gerçek parça), 0 = sabit hız (dilatometre)"""
    N = np.ones(len(X)) if N is None else np.asarray(N, float)
    X = np.asarray(X, float); C, Si, Mn, Ni, Cr, Mo, V = X.T
    A3f = 1570 - 25 * Mn + 80 * Si - 3 * Cr - 32 * Ni
    A3 = (A3f - 323 * C - 32) / 1.8
    A1 = (1333 - 25 * Mn + 40 * Si + 42 * Cr - 26 * Ni - 32) / 1.8
    Bs = 637 - 58 * C - 35 * Mn - 15 * Ni - 34 * Cr - 41 * Mo + P['Bs']
    M = ms(X); D = np.column_stack([np.ones(len(X)), X]); Dp = D.copy(); Dp[:, 6] = np.sqrt(Mo)
    nk = [(np.clip(P['n' + k], 0.1, 0.92), np.clip(P['k' + k], 0.1, 2.5)) for k in 'FPB']
    S2 = Cr * Mo + 0.3 * Ni * Cr + 0.5 * Ni * Mo          # alaşımların birlikte etkisi
    tane = np.clip(P['tane0'] - P['taneT'] * (np.asarray(TA) - 860) / 100, 1, 12)
    kF, kP, kB = (2 ** (g * tane) / np.exp(np.clip(ic(d, P[k]) + (P['pMo'] * Mo if k == 'P' else 0) + P['s' + k] * S2, -40, 60)) for g, d, k in zip(np.moveaxis(np.asarray(P['G']), -1, 0), (D, Dp, D), 'FPB'))
    f = np.zeros(len(X)); p = f.copy(); y = f.copy()
    T0 = np.maximum(A3, A1); Fs, Bb = M.copy(), M.copy()
    for i in range(int((T0.max() - M.min()) / adim) + 1):
        T = T0 - adim / 2 - i * adim; ac = T > M
        dt = adim / (hiz * ((1 - N) * np.exp(P.get('cS', 0.0)) + N * np.maximum(T - ORTAM, 5) / (700 - ORTAM)))
        E = np.exp(-27500 / (1.987 * (T + 273.15))) * dt * ac
        a = (T < A3) & (p < 0.01) & (y < 0.01); f0, y0 = f + p, y
        Cg = (A3f - (1.8 * np.maximum(T, A1) + 32)) / 323; dn = np.clip((Cg - C) / np.maximum(Cg - 0.02, 1e-6), 0, 1)
        dn1 = np.maximum(dn, 1e-9)
        yeni = np.minimum(dn, f + dn * kF * np.maximum(A3 - T, 0) ** 3 * E * pay(f / dn1, *nk[0]))
        f = np.where(a & (dn > f), yeni, f)
        w = np.maximum(p + np.maximum(0, 1 - f - p - y), 1e-9)
        p = np.where(T < A1, np.minimum(w, p + w * kP * np.maximum(A1 - T, 0) ** 3 * E * pay(p / w, *nk[1])), p)
        w = np.maximum(y + np.maximum(0, 1 - f - p - y), 1e-9)
        y = np.where(T < Bs, np.minimum(w, y + w * kB * np.maximum(Bs - T, 0) ** 2 * E * pay(y / w, *nk[2])), y)
        if bas:                                           # adım içinde doğrusal aradeğer
            for S, e, z in ((Fs, f0, f + p), (Bb, y0, y)):
                g = (e < 0.01) & (z >= 0.01); S[g] = (T + adim / 2 - adim * (0.01 - e) / np.maximum(z - e, 1e-12))[g]
    m = np.maximum(0, 1 - f - p - y); g = kalinti(X)
    O = np.column_stack([f, p, y, m * (1 - g), m * g])
    return (O, np.column_stack([Fs, Bb])) if bas else O


def sertlik(X, hiz, O, P=YAYIN):
    X = np.asarray(X, float); C, Si, Mn, Ni, Cr, Mo, V = X.T
    l = np.log10(hiz * 3600); D = np.column_stack([np.ones(len(X)), X[:, :6]]); h = P['hM']
    mart = ic(D, h[..., :7]) + h[..., 7] * l
    mart = np.where(C < 0.45, mart, np.minimum(mart, np.interp(C, *KRAUSS.T)))
    bey = ic(D, P['hB']) + l * ic(D, P['hBl'])
    fp = ic(D, P['hF']) + l * ic(np.column_stack([D, V]), P['hFl'])
    return (O[:, 0] + O[:, 1]) * fp + O[:, 2] * bey + O[:, 3] * mart + O[:, 4] * (51 * C + 109)


def hv(X, hiz, TA, P=YAYIN, adim=2.0, N=None):
    O = coz(X, hiz, TA, P, adim, N)
    return sertlik(X, hiz, O, P), O


def rose():
    d = pd.read_csv(KOK / 'veri_cct' / 'rose_hougardy_cct.csv')
    d['V'] = d.steel.map({'50CrV4': 0.1, '27MnCrV4': 0.1, '42MnV7': 0.1}).fillna(0.0)
    d['hiz'] = newton700(d.T_aust_C, 500, d.t500_s)
    d['celik'] = d.steel + '|' + d.C.astype(str)
    return d


JOMINY_F = {1: 490, 2: 305, 3: 195, 4: 125, 5: 77, 6: 56.3, 7: 42, 8: 32.3, 9: 26, 10: 21.4, 11: 18, 12: 16.3, 13: 14, 14: 12.3, 15: 11, 16: 10, 18: 8.3, 20: 7, 22: 6.0, 24: 5.1, 26: 4.5, 28: 4.0, 30: 3.7, 32: 3.5}


def jominy_hiz(mm):
    """Jominy çubuğunda uçtan mm uzaklıkta ~704 °C'deki hız, °C/s (yaygın ASM ölçeği; log-log aradeğer)"""
    j = np.array(list(JOMINY_F)) * 1.5875; v = np.array(list(JOMINY_F.values())) / 1.8
    return np.exp(np.interp(np.log(mm), np.log(j), np.log(v)))


def hrc_hv(h): return np.interp(h, E140[:, 1], E140[:, 0])


def jominy():
    """SAE H bantlarının ortası, borsuz çelikler; bileşim aralığın ortası, yazılmayan artıklar tipik değer"""
    c = pd.read_csv(KOK / 'veri_cct' / 'sae_h_bilesim.csv'); c['grade'] = c.grade.str.replace('AISI ', '')
    c = c[c.B_max.isna() & ~c.grade.str.contains('B')].drop_duplicates('grade').set_index('grade')
    X = pd.DataFrame({e: (c[f'{e}_min'] + c[f'{e}_max']) / 2 for e in EL}).fillna({'Ni': 0.1, 'Cr': 0.1, 'Mo': 0.02, 'V': 0.0, 'Si': 0.25})
    j = pd.read_csv(KOK / 'veri_cct' / 'jominy_h_bantlari.csv').dropna(subset=['HRC_min', 'HRC_max']); X = X[X.Si <= 1.2]; j = j[(j.HRC_min >= 20) & j.grade.isin(X.index) & (j.J_sixteenths % 1 == 0)]
    j = j[j.J_sixteenths.isin([1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 28, 32])].join(X, on='grade')
    j['hiz'] = jominy_hiz(j.J_sixteenths * 1.5875); j['HV'] = hrc_hv((j.HRC_min + j.HRC_max) / 2); j['TA'] = np.where(j.C < 0.25, 925, np.where(j.C < 0.37, 870, 845))
    j['tur'] = j.grade
    return j.dropna(subset=EL).reset_index(drop=True)


def dokum():
    """Tomašić 2025: ölçülmüş 5 Jominy eğrisi. Kalibrasyonda kullanılmaz"""
    t = pd.read_csv(KOK / 'veri_cct' / 'jominy_dokumler.csv', comment='#'); r = []
    for _, x in t.iterrows():
        for k in t.columns:
            if k[0] == 'J' and x[k] >= 20: r.append({'ad': x.grade, **{e: x.get(e, 0.0) for e in EL}, 'hiz': jominy_hiz(float(k[1:])), 'HV': hrc_hv(x[k]), 'TA': 860})
    return pd.DataFrame(r).fillna(0.0)


def zhang():
    """Zhang 2016 (WPI), Şekil 52, 56, 58: karbürlenmiş parçada karbon–sertlik; su/yağ verilmiş, menevişsiz. Hız yayımlanmamış, ~50 °C/s alındı"""
    A = {'Z 8620': dict(Si=.2355, Mn=.805, Cr=.56, Mo=.1535, Ni=.4525), 'Z 9310': dict(Si=.259, Mn=.59, Cr=1.12, Ni=3.18, Mo=.073), 'Z 1018': dict(Si=.215, Mn=.745, Cr=.12, Ni=.081, Mo=.0225)}
    n = {'Z 8620': [(.267, 541), (.298, 571), (.317, 581), (.337, 600), (.358, 632), (.38, 653), (.404, 657), (.43, 668), (.456, 665), (.484, 687), (.513, 694), (.544, 722), (.577, 732), (.61, 740), (.645, 763), (.682, 742)],
         'Z 9310': [(.115, 425), (.135, 427), (.145, 451), (.168, 464), (.182, 471), (.198, 489), (.215, 506), (.234, 523), (.254, 531), (.276, 557), (.3, 577), (.325, 583), (.351, 631), (.379, 628), (.409, 630), (.44, 645), (.473, 652), (.507, 655), (.543, 661), (.58, 637), (.619, 632), (.66, 588)],
         'Z 1018': [(.69, 750), (.75, 745), (.797, 758)]}
    return pd.DataFrame([{'ad': k, 'N': 1, 'V': 0.0, **A[k], 'C': c, 'HV': h, 'hiz': 550.0 if k == 'Z 1018' else 55.0, 'TA': 860} for k in n for c, h in n[k]])


def bagimsiz():
    """Kalibrasyonda HİÇ kullanılmayan ölçümler (hesap/test_cct.js ile aynı)."""
    H = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50]; S = [1.7, 5, 17, 50, 100, 250, 630, 1700, 5000, 17000, 50000]; r = []
    def ek(ad, b, hz, HV, TA=860, N=0):
        for v, h in zip(hz, HV): r.append({'ad': ad, 'N': N, **{e: b.get(e, 0.25 if e == 'Si' else 0.0) for e in EL}, 'hiz': v, 'HV': h, 'TA': TA})
    ek('E1 EN3B', dict(C=.18, Si=.16, Mn=.73, Ni=.04, Cr=.06, Mo=.01), H, [129, 129, 131, 137, 143, 153, 166, 181, 224], 900)
    ek('E2 EN8', dict(C=.44, Si=.2, Mn=.77, Ni=.07, Cr=.14, Mo=.02), H, [188, 191, 195, 198, 222, 228, 237, 247, 328], 900)
    ek('E3 SA-540', dict(C=.4, Si=.26, Mn=.75, Ni=1.81, Cr=.86, Mo=.32), H, [377, 429, 555, 601, 645, 659, 672, 678, 684], 870)
    def T(ad, b, TA, atla, HV): ek(ad, b, [newton700(TA, 500, s) for s in S[atla:]], HV, TA, 1)
    T('T1 30CrMo', dict(C=.3, Mn=.5, Cr=1, Mo=.2), 850, 0, [570, 545, 455, 325, 305, 277, 250, 235, 225, 215, 208])
    T('T2 30NiCrMo', dict(C=.3, Mn=.8, Cr=.5, Ni=.55, Mo=.2), 850, 0, [592, 575, 525, 370, 302, 275, 240, 207, 196, 185, 173])
    T('T3 36CrNiMo', dict(C=.36, Mn=.7, Cr=1.5, Ni=1.5, Mo=.25), 850, 1, [643, 640, 630, 617, 585, 497, 387, 365, 355, 305])
    T('T4 C45', dict(C=.44, Mn=.8, Cr=.14, Ni=.2), 850, 2, [370, 260, 235, 228, 220, 214, 208, 205, 204])
    T('T5 40NiCrMo', dict(C=.41, Mn=.85, Cr=.5, Ni=.55, Mo=.25), 850, 0, [680, 670, 640, 508, 445, 390, 362, 345, 282, 250, 233])
    T('T6 42CrMo4', dict(C=.4, Mn=.85, Cr=1.05, Mo=.3), 870, 0, [630, 620, 597, 562, 525, 432, 397, 353, 292, 267, 253])
    ek('M 16MnCr5', dict(C=.16, Si=.25, Mn=1.15, Cr=.95), [newton700(800, 500, 300 / v) for v in (545, 96, 15.7, 6, 3.7, 1.67, 1.17, .69, .52, .25, .15)], [423, 412, 305, 268, 260, 229, 207, 188, 182, 181, 165], N=1)
    return pd.DataFrame(r)


def yayin():
    """Sabit hızla ölçülmüş yayın diyagramları (faz payı, HV, dönüşüm başlangıcı); grafikten okundu. Olmayan değer NaN"""
    d = pd.read_csv(KOK / 'veri_cct' / 'yayin_cct.csv'); d['hiz'] = d.hiz_C_s; d['N'] = 0; d['steel'] = d.ad
    for k, c in (('f_FP', 'FP'), ('f_B', 'B'), ('f_M', 'M')): d[k] = (d[c] / 100).fillna(-1.0)
    return d.drop(columns=['B', 'M', 'FP'])


def ozet(ad, d, tah, grup):
    e = np.asarray(tah) - d.HV.to_numpy()
    print(f'{ad:34s} n={len(d):4d}  MAE {np.abs(e).mean():5.1f}  RMSE {np.sqrt((e**2).mean()):5.1f}  yan {e.mean():+5.1f}  <=50HV %{100*(np.abs(e)<=50).mean():.0f}')
    return pd.Series(np.abs(e)).groupby(d[grup].to_numpy()).mean()


if __name__ == '__main__':
    d = rose(); h, O = hv(d[EL], d.hiz.to_numpy(), d.T_aust_C.to_numpy())
    g = ozet('Rose-Hougardy, bugünkü hesap', d, h, 'celik'); print(g.round(0).to_string())
    for k, s in (('F+P', O[:, 0] + O[:, 1] - d.f_FP), ('B', O[:, 2] - d.f_B), ('M', O[:, 3] + O[:, 4] - d.f_M)): print(k, 'MAE', round(np.abs(s).mean(), 3), 'yan', round(s.mean(), 3))
    # olculen paylarla yalniz sertlik formulunun hatasi
    kg = kalinti(d[EL].to_numpy()); Om = np.column_stack([d.f_FP, 0 * d.f_FP, d.f_B, d.f_M * (1 - kg), d.f_M * kg])
    ozet('ölçülen paylar + Maynier', d, sertlik(d[EL], d.hiz.to_numpy(), Om), 'celik')
    j = jominy(); print(j.grade.nunique(), 'SAE H çeliği'); h, _ = hv(j[EL], j.hiz.to_numpy(), j.TA.to_numpy()); print(ozet('Jominy bant ortası, bugünkü', j, h, 'grade').round(0).astype(int).to_dict())
    t = dokum(); h, _ = hv(t[EL], t.hiz.to_numpy(), t.TA.to_numpy()); print(ozet('Ölçülmüş 5 Jominy, bugünkü', t, h, 'ad').round(0).to_dict())
    b = bagimsiz(); h, _ = hv(b[EL], b.hiz.to_numpy(), b.TA.to_numpy(), N=b.N.to_numpy()); print(ozet('Bağımsız 101 ölçüm, bugünkü', b, h, 'ad').round(0).to_string())

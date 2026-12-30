"""
pycalphad motoru — süreç başına tek örnek (singleton).

TDB bir kez okunur; her element kümesi için faz modelleri ve derlenmiş enerji fonksiyonları (PhaseRecordFactory)
ilk kullanımda kurulup bellekte tutulur. Aynı alaşım sistemine sonraki istekler derleme maliyeti ödemez.

Hesaba giren elementler TDB'nin kendisinden okunur (Engine.destekli). hesap/tdb_temizle.py'nin ürettiği
mc_fe_pycalphad.tdb şu an sadece C, Cr, Cu, Mn, Mo, Ni, Si, V, W içerir; N, Ti, Nb, Al, Co, B, P, S hesap dışıdır
(etkileri ihmal edilir ve yanıtta `ignored_elements` olarak bildirilir).
Bileşimler ağırlıkça %; pycalphad koşulları mol kesri olarak verilir.
"""
import hashlib
import os
import threading
import warnings
from collections import OrderedDict

import numpy as np

warnings.filterwarnings('ignore')

KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
TDB = os.environ.get('FAZ_TDB') or os.path.join(KOK, 'hesap', 'tdb', 'mc_fe_pycalphad.tdb')

KUTLE = {'FE': 55.847, 'C': 12.011, 'MN': 54.938, 'SI': 28.0855, 'CR': 51.996, 'NI': 58.69, 'MO': 95.94,
         'V': 50.9415, 'W': 183.85, 'CU': 63.546, 'CO': 58.9332, 'NB': 92.9064, 'TI': 47.88, 'AL': 26.98154,
         'N': 14.0067, 'B': 10.811}
HESAP_DISI = {'P', 'S', 'AS', 'ZR'}

TEMEL_FAZLAR = ['LIQUID', 'FCC_A1', 'BCC_A2', 'CEMENTITE', 'M7C3', 'M23C6', 'M6C', 'HCP_A3']

# Faz kodları hesap/kesit_uret.py ile aynı (web arayüzü bu kodları tanıyor) + paslanmazlar için yeni kodlar
KOD = {'BCC_A2': 'A', 'CEMENTITE': 'C', 'M7C3': 'K7', 'M23C6': 'K23', 'M6C': 'K6', 'HCP_A3': 'M2C',
       'LIQUID': 'L', 'SIGMA': 'SG', 'CHI_A12': 'CHI', 'LAVES_PHASE': 'LAV'}
FAZ_ADI = {**{k: f for f, k in KOD.items()}, 'G': 'FCC_A1', 'MC': 'FCC_A1', 'CU': 'FCC_A1'}
SIRA = ['L', 'G', 'A', 'C', 'K7', 'K23', 'K6', 'MC', 'M2C', 'SG', 'CHI', 'LAV', 'CU']


def fazlar_icin(bilesim):
    """Yüksek Cr/Mo'lu çeliklerde intermetalik fazlar da gerekir (σ, χ, Laves)."""
    f = list(TEMEL_FAZLAR)
    if bilesim.get('CR', 0) >= 10:
        f.append('SIGMA')
        if bilesim.get('MO', 0) >= 1:
            f += ['CHI_A12', 'LAVES_PHASE']
    return f


def faz_kodu(faz, X):
    """
    X: fazın mol kesirleri. FCC_A1'in ikinci kompozisyon kümeleri östenit değildir:
      * MC/MN karbonitrür (VC, NbC, TiN): ara yer atomu oranı yüksek
      * ε-Cu (bakır çökeltisi): Cu'lu çeliklerde düşük sıcaklıkta %98+ Cu'lu FCC. Östenit sayılırsa Ae1
        bulunamıyor ve kesitte 550 °C'de "östenit" görünüyordu.
    """
    if faz == 'FCC_A1':
        if X.get('C', 0) + X.get('N', 0) > 0.25:
            return 'MC'
        return 'CU' if X.get('CU', 0) > 0.5 else 'G'
    return KOD.get(faz, faz)


def sira(kodlar):
    return tuple(sorted(kodlar, key=lambda k: SIRA.index(k) if k in SIRA else 99))


def agirlik_to_mol(w):
    """w: element -> ağ.% (Fe hariç, büyük harf). Fe = kalan."""
    w = dict(w)
    w['FE'] = 100 - sum(w.values())
    n = {e: w[e] / KUTLE[e] for e in w}
    top = sum(n.values())
    return {e: n[e] / top for e in n}


def wC_to_xC(wC, xa):
    """Alaşım mol kesirleri (xa, C ve Fe hariç) sabitken karbon ağ.% -> mol kesri (kesit_uret.py ile aynı)."""
    sa = sum(xa.values())
    ma = sum(x * KUTLE[e] for e, x in xa.items())
    f = wC / 100
    return f * ((1 - sa) * KUTLE['FE'] + ma) / (KUTLE['C'] - f * (KUTLE['C'] - KUTLE['FE']))


def _altorguler(pr):
    """Site kesri dizisinde her alt örgünün [başlangıç, bitiş) aralığı"""
    ix = [v.sublattice_index for v in pr.variables[-pr.phase_dof:]]
    bas = [i for i in range(len(ix)) if i == 0 or ix[i] != ix[i - 1]]
    return list(zip(bas, bas[1:] + [len(ix)]))


def _formul_mol(pr):
    """Formül başına mol sayıları site kesirlerinin doğrusal işlevidir: element × site kesri matrisi"""
    ns, y = pr.num_statevars, np.concatenate([[1.0, 1e5, 1000.0], np.full(pr.phase_dof, 0.5)])
    M = np.zeros((len(pr.nonvacant_elements), pr.phase_dof))
    for i in range(len(M)):
        g = np.zeros(ns + pr.phase_dof)
        pr.formulamole_grad(g, y, i)
        M[i] = g[ns:]
    return M


def _duzleme_in(pr, alt, M, y, T_K, m, adim=60):
    """
    Fazın teğet düzlemden uzaklığını (mol atom başına, J) y site kesirlerinden başlayıp yerel en düşüğe indirir. Güncelleme
    ln y -= hız * eğim / (RT * örgü çarpanı): ideal karışımda tek adımda tam sonuç verir; uzaklık artarsa hız yarılanır.
    m: kimyasal potansiyeller (pr.nonvacant_elements sırası), M: _formul_mol. Dönüş: (uzaklık, site kesirleri)
    """
    ns, mM, atom = pr.num_statevars, m @ M, M.sum(0)
    dof = np.concatenate([[1.0, 1e5, T_K], y])
    G, g = np.zeros(1), np.zeros(len(dof))

    def deger(d):
        pr.formulaobj(G, d)
        a = atom @ d[ns:]
        return (G[0] - mM @ d[ns:]) / a if a > 1e-9 else np.inf

    f, hiz = deger(dof), 1.0
    for _ in range(adim):
        g[:] = 0
        pr.formulagrad(g, dof)
        t, yeni = g[ns:] - mM, dof.copy()
        for (a, b), carpan in alt:
            if b - a > 1:
                y = dof[ns + a:ns + b]
                u = -hiz * t[a:b] / (8.3145 * T_K * carpan)
                q = np.maximum(y, 1e-14) * np.exp(np.minimum(np.maximum(u - u @ y, -6), 6))
                yeni[ns + a:ns + b] = q / q.sum()
        fy = deger(yeni)
        if np.isfinite(fy) and fy < f:
            fark, f, dof, hiz = f - fy, fy, yeni, min(1.0, hiz * 1.5)
            if fark < 1e-4 * max(1.0, abs(f)):       # yukarıda kalan faz için ince yakınsama gerekmez
                break
        else:
            hiz /= 2
            if hiz < 1e-3:
                break
    return f, dof[ns:]


class Engine:
    # Başlangıç ızgarasının yoğunluğu (calc_opts pdens). None = pycalphad varsayılanı; tek nokta hesabı bununla başlar.
    PDENS = int(os.environ['FAZ_PDENS']) if os.environ.get('FAZ_PDENS') else None
    # HIZLI_PDENS (~%40 kısa) sınır izlemede ilk deneme içindir; yanlış faz kümesi verdiği noktaları denge denetimi yakalar.
    HIZLI_PDENS = 30
    # Denge denetimi: bulunan çözümün teğet düzleminin (kimyasal potansiyeller) altında enerjisi olan bir faz noktası varsa
    # çözüm denge değildir. Çözücü bazen böyle yarı kararlı bir çözümde takılır; o noktalar _sutun ile çözülür.
    DENETIM_PDENS = 150          # denetim ızgarası yalnız yerel aramanın başlangıç noktalarını verir
    ITKI_ESIK = 0.1              # J/mol; çözücünün kendi yakınsama payı
    SUTUN_ESIK = 0.03            # J/mol; _sutun bu yakınlıkta durur

    def __init__(self, tdb=TDB, model_kapasite=None):
        self.tdb_yolu = tdb
        self._db = None
        self._modeller = OrderedDict()   # (elementler, fazlar) -> (models, prf); LRU
        # toplu kesit hesabında işlemler aileden aileye geçer: eski sistemleri bellekte tutmamak için küçük tutulur
        self._kapasite = model_kapasite or int(os.environ.get('FAZ_MODEL_CACHE', 16))
        self.kilit = threading.Lock()     # pycalphad iş parçacığı güvenli değil; çağrılar sıraya girer
        with open(tdb, 'rb') as f:
            self.tdb_ozet = hashlib.sha256(f.read()).hexdigest()[:16]
        self._destekli = None
        self._yapilar = {}
        self._havuz = (None,)
        self._izgaralar = OrderedDict()   # (elementler, faz, T) -> denetim ızgarası; LRU

    @property
    def destekli(self):
        """Matris fazlarında (FCC/BCC) tanımlı elementler — hesap bunlarla yapılabilir."""
        if self._destekli is None:
            el = set()
            for faz in ('FCC_A1', 'BCC_A2'):
                for alt in self.db.phases[faz].constituents:
                    el |= {str(s.name) for s in alt}
            self._destekli = (el - {'VA', 'FE'}) & set(KUTLE)
        return self._destekli

    @property
    def db(self):
        if self._db is None:
            from pycalphad import Database
            self._db = Database(self.tdb_yolu)
        return self._db

    def hazir(self, elems, fazlar):
        anahtar = (tuple(elems), tuple(fazlar))
        if anahtar in self._modeller:
            self._modeller.move_to_end(anahtar)
            return self._modeller[anahtar]
        for (el, fz), v in self._modeller.items():       # faz alt kümesi: aynı modeller kullanılır, yeniden derlenmez
            if el == anahtar[0] and set(fazlar) <= set(fz):
                return v
        from pycalphad import variables as v
        from pycalphad.codegen.phase_record_factory import PhaseRecordFactory
        from pycalphad.core.utils import instantiate_models, unpack_species
        comps = ['FE', 'VA'] + list(elems)
        models = instantiate_models(self.db, comps, fazlar)
        prf = PhaseRecordFactory(self.db, sorted(unpack_species(self.db, comps)), [v.N, v.P, v.T], models)
        self._modeller[anahtar] = (models, prf)
        if len(self._modeller) > self._kapasite:
            self._modeller.popitem(last=False)
        return models, prf

    def coz(self, xa, xCs, T_C, fazlar, pdens=None):
        """
        Sabit alaşım mol kesirleri (xa) ve bir dizi karbon mol kesri için denge.
        Dönüş: her nokta için {kod: {'w': kütle kesri, 'X': {element: mol kesri}}} ya da çözüm yoksa None.
        Çözümün gerçekten denge olduğu burada denetlenmez; coz_denetli / coz_saglam kullanın.
        """
        return [r for r, _, _ in self._coz(xa, xCs, T_C, fazlar, pdens)]

    def _coz(self, xa, xCs, T_C, fazlar, pdens=None, ek=None):
        """[(coz sonucu, G J/mol, {element: kimyasal potansiyel})]; xCs hangi sırada verildiyse o sırada.
        ek: {faz: [site kesirleri]} başlangıç ızgarasına eklenecek noktalar"""
        from pycalphad import equilibrium, variables as v
        elems = ['C'] + sorted(xa)
        models, prf = self.hazir(elems, fazlar)
        secenek = {'pdens': pdens or self.PDENS} if (pdens or self.PDENS) else {}
        if ek:
            G = self._izgara(elems, fazlar, T_C)
            secenek['points'] = {f: np.vstack([G[f][0], *y]) for f, y in ek.items()}
        eq = equilibrium(self.db, ['FE', 'VA'] + elems, fazlar,
                         {**{v.X(e): x for e, x in xa.items()}, v.X('C'): sorted(set(xCs)), v.T: T_C + 273.15,
                          v.P: 1e5, v.N: 1},
                         model=models, phase_records=prf,
                         calc_opts=secenek or None)
        nv = eq.Phase.shape[-1]
        ph = eq.Phase.values.reshape(-1, nv)
        npv = eq.NP.values.reshape(-1, nv)
        bilesenler = [str(c) for c in eq.X.coords['component'].values]
        X = {c: eq.X.sel(component=c).values.reshape(-1, nv) for c in bilesenler}
        G = eq.GM.values.ravel()
        mb = [str(c) for c in eq.MU.coords['component'].values]
        MU = eq.MU.values.reshape(-1, len(mb))
        out = []
        for i in range(len(G)):
            kutle, xs = {}, {}
            for j in range(nv):
                p, n = ph[i][j], npv[i][j]
                if not p or not np.isfinite(n) or n < 1e-5:
                    continue
                xj = {c: float(X[c][i][j]) for c in bilesenler}
                k = faz_kodu(str(p), xj)
                m = float(n) * sum(xj[c] * KUTLE[c] for c in bilesenler)
                # aynı kodlu iki küme gelirse kütle ağırlıklı birleştir
                eski = kutle.get(k, 0)
                xs[k] = {c: (xs.get(k, {}).get(c, 0) * eski + xj[c] * m) / (eski + m) for c in bilesenler}
                kutle[k] = eski + m
            if not kutle:
                out.append((None, np.inf, None))
                continue
            top = sum(kutle.values())
            out.append(({k: {'w': kutle[k] / top, 'X': xs[k]} for k in kutle}, float(G[i]), dict(zip(mb, MU[i]))))
        yer = {x: i for i, x in enumerate(sorted(set(xCs)))}
        return [out[yer[x]] for x in xCs]

    def _izgara(self, elems, fazlar, T_C):
        """{faz: (site kesirleri, enerji, mol kesirleri)}, bileşen sırası; bileşimden bağımsız olduğu için sıcaklık başına bir kez"""
        out = {}
        for faz in fazlar:
            anahtar = (tuple(elems), faz, round(T_C, 3))
            if anahtar not in self._izgaralar:
                from pycalphad import calculate
                models, prf = self.hazir(elems, fazlar)
                g = calculate(self.db, ['FE', 'VA'] + elems, [faz], T=T_C + 273.15, P=1e5, N=1, model=models,
                              phase_records=prf, pdens=self.DENETIM_PDENS)
                bl = [str(c) for c in g.X.component.values]
                GM, X, Y = g.GM.values.ravel(), g.X.values.reshape(-1, len(bl)), g.Y.values.reshape(-1, g.Y.shape[-1])
                ok = np.isfinite(GM) & np.isfinite(X).all(1)
                self._izgaralar[anahtar] = (np.asfortranarray(Y[ok][:, :prf[faz].phase_dof]), GM[ok], X[ok], bl)
                while len(self._izgaralar) > 24:
                    self._izgaralar.popitem(last=False)
            out[faz] = self._izgaralar[anahtar]
        return out

    def _yapi(self, faz, pr):
        """(alt örgü aralıkları ve çarpanları, _formul_mol)"""
        # elementler de anahtarda: fazda çözünmeyen element matrise boş satır ekler
        a = (faz, tuple(pr.nonvacant_elements), tuple(str(v) for v in pr.variables[-pr.phase_dof:]))
        if a not in self._yapilar:
            self._yapilar[a] = list(zip(_altorguler(pr), (float(c) for c in self.db.phases[faz].sublattices))), _formul_mol(pr)
        return self._yapilar[a]

    @staticmethod
    def _cukurlar(Y, u, n=5):
        """En düşük noktalardan birbirinden uzak n tanesi: aynı fazın östenit, MC, bakır gibi ayrı çukurları için"""
        def uzak(ix, k):
            t = np.zeros(len(ix), bool)
            for j in range(Y.shape[1]):
                t |= np.abs(Y[ix, j] - Y[k, j]) > 0.25
            return ix[t]

        def sec(ix, s):
            while len(s) < n and len(ix):
                s.append(ix[np.argmin(u[ix])])
                ix = uzak(ix, s[-1]) if len(s) < n else ix
            return s

        # önce yalnız en düşük noktalar arasında (sonuç aynıdır, büyük ızgarada ~10 kat hızlı), yetmezse hepsinde
        s = sec(np.argpartition(u, 400)[:400], []) if len(u) > 800 else []
        if len(s) == n:
            return s
        ix = np.arange(len(u))
        for k in s:
            ix = uzak(ix, k)
        return sec(ix, s)

    @classmethod
    def _baslangiclar(cls, Y, X, u):
        """
        Yerel aramanın başlangıçları: en düşük 12 ayrı çukur ve her elementin en zengin noktası. Yalnız 5 çukurla W'ce zengin
        M6C ile Laves fazı (kendi ızgarasında bir çukurda birkaç yüz J/mol aşağıda) hiç denenmeden kaçıyordu.
        """
        return list(dict.fromkeys([*map(int, cls._cukurlar(Y, u, 12)), *map(int, X.argmax(0))]))

    def itki(self, elems, fazlar, T_C, mu):
        """Teğet düzleme en yakın (altındaysa eksi) faz noktasının uzaklığı, J/mol. Eksi: çözüm denge değil.
        Dönüş: (uzaklık, [(faz, düzlemin altındaki en düşük nokta)])"""
        _, prf = self.hazir(elems, fazlar)
        en, alttaki = np.inf, []
        for faz, (Y, GM, X, bl) in self._izgara(elems, fazlar, T_C).items():
            if not len(GM):
                continue
            m = np.array([mu[c] for c in bl])
            u = GM - X @ m
            pr = prf[faz]
            for k in self._baslangiclar(Y, X, u):
                f, y = _duzleme_in(pr, *self._yapi(faz, pr), Y[k], T_C + 273.15, m)
                en = min(en, f)
                if f < -self.ITKI_ESIK:
                    alttaki.append((faz, y))
        return float(en), alttaki

    def _coz_dolu(self, xa, xCs, T_C, fazlar, pdens=None, ek=None):
        """
        _coz; çözücünün nadiren sonuç vermediği noktalar karbon çok az kaydırılarak yeniden denenir.
        Cu'lu çeliklerde HCP_A3 (M2C) modeli östenit bölgesinde NaN verip bütün dengeyi çökertiyor (ör. %0,16 C,
        %0,3 Cu, 850 °C; sıcaklık ya da ızgara değiştirmek işe yaramıyor). Orada M2C zaten kararlı değil: bu
        noktalar HCP_A3 olmadan yeniden çözülür.
        """
        out = self._coz(xa, xCs, T_C, fazlar, pdens, ek)
        for i, r in enumerate(out):
            for d in (1e-5, -1e-5, 1e-4, -1e-4):
                if r[0] is not None:
                    break
                if xCs[i] + d > 0:
                    r = out[i] = self._coz(xa, [xCs[i] + d], T_C, fazlar, pdens, ek)[0]
        eksik = [i for i, r in enumerate(out) if r[0] is None]
        if eksik and 'CU' in xa and 'HCP_A3' in fazlar:
            yedek = [f for f in fazlar if f != 'HCP_A3']
            for i, r in zip(eksik, self._coz(xa, [xCs[i] for i in eksik], T_C, yedek, pdens, ek and {f: y for f, y in ek.items() if f != 'HCP_A3'})):
                out[i] = r
        return out

    def _sutun(self, elems, xa, xC, T_C, fazlar, tur=250):
        """
        pycalphad'ın takıldığı nokta için denge: eldeki faz noktalarının en düşük enerjili karışımı doğrusal programlamayla
        bulunur, her faz çıkan teğet düzleme indirilir, altta kalan noktalar eklenip yinelenir. Bütün fazlar her turda
        yarıştığından yarı kararlı çözümde kalmaz. Dönüş: (coz sonucu, itki). Noktalar aynı sıcaklıktaki sonraki
        bileşimler için saklanır.
        """
        from scipy.optimize import linprog
        _, prf = self.hazir(elems, fazlar)
        izgara = self._izgara(elems, fazlar, T_C)
        fazlar = [f for f in fazlar if len(izgara[f][1])]
        bl = izgara[fazlar[0]][3]
        yer = {f: [bl.index(str(c)) for c in prf[f].nonvacant_elements] for f in fazlar}
        b = np.array([xC if c == 'C' else xa.get(c, 0) for c in bl])
        b[bl.index('FE')] = 1 - xC - sum(xa.values())
        anahtar = (tuple(elems), tuple(fazlar), round(T_C, 3))
        if self._havuz[0] != anahtar:
            F, G, X = [], [], []       # seyrek örnek ve her elementin uç noktaları (bileşim örtünün içinde kalsın)
            for f in fazlar:
                _, Gf, Xf, _ = izgara[f]
                k = np.unique(np.concatenate([np.arange(0, len(Xf), max(1, len(Xf) // 150)), Xf.argmax(0), Xf.argmin(0)]))
                F += [(f, izgara[f][0][q]) for q in k]
                G.append(Gf[k])
                X.append(Xf[k])
            self._havuz = (anahtar, F, np.concatenate(G), np.vstack(X))
        _, F, G, X = self._havuz
        tara, bas = True, []
        for _ in range(tur):
            r = linprog(G / 1000, A_eq=X.T, b_eq=b, method='highs')
            if r.x is None:
                return None, -np.inf
            m, etkin = np.asarray(r.eqlin.marginals) * 1000, np.flatnonzero(r.x > 1e-9)
            while True:
                if tara:                                        # başlangıçlar: bütün ızgaranın birbirinden uzak çukurları
                    bas = [(f, izgara[f][0][k]) for f in fazlar for k in self._baslangiclar(izgara[f][0], izgara[f][2], izgara[f][1] - izgara[f][2] @ m)]
                en, inen = 0.0, []
                for f, y in bas + [F[k] for k in etkin]:
                    yapi = self._yapi(f, prf[f])
                    d, y = _duzleme_in(prf[f], *yapi, y, T_C + 273.15, m[yer[f]])
                    if np.isfinite(d):
                        inen.append((d, f, y))
                        en = min(en, d)
                if en < -self.SUTUN_ESIK or tara:
                    break
                tara = True                                     # bitti sayılmadan önce ızgara bir kez daha taranır
            if en >= -self.SUTUN_ESIK:
                break
            tara, bas = False, []
            for d, f, y in sorted(inen, key=lambda q: q[0]):
                if d < 2000 and all(f != g or np.abs(y - z).max() > 0.02 for g, z in bas):
                    bas.append((f, y))
            yeni = [q for q in inen if q[0] < -self.SUTUN_ESIK / 3]
            x = np.zeros((len(yeni), len(bl)))
            for k, (d, f, y) in enumerate(yeni):
                a = self._yapi(f, prf[f])[1] @ y
                x[k, yer[f]] = a / a.sum()
            F, G, X = F + [(f, y) for _, f, y in yeni], np.append(G, [q[0] for q in yeni] + x @ m), np.vstack([X, x])
        if len(F) > 6000:                                       # sonraki noktalara yalnız düzleme yakın olanlar kalsın
            kal = np.flatnonzero((G - X @ m < 3000) | (np.arange(len(F)) < len(self._havuz[1])) & (np.arange(len(F)) < 3000))
            self._havuz = (anahtar, [F[k] for k in kal], G[kal], X[kal])
        else:
            self._havuz = (anahtar, F, G, X)
        kutle, xs = {}, {}
        for k in etkin:
            xj = dict(zip(bl, map(float, X[k])))
            kod, q = faz_kodu(F[k][0], xj), float(r.x[k]) * sum(xj[e] * KUTLE[e] for e in bl)
            if r.x[k] < 1e-5:
                continue
            eski = kutle.get(kod, 0)
            xs[kod] = {e: (xs.get(kod, {}).get(e, 0) * eski + xj[e] * q) / (eski + q) for e in bl}
            kutle[kod] = eski + q
        top = sum(kutle.values())
        return {k: {'w': q / top, 'X': xs[k]} for k, q in kutle.items()}, en

    def coz_denetli(self, xa, xCs, T_C, fazlar, pdens=None, once=None):
        """
        [(coz sonucu, itki)]. İtki -ITKI_ESIK'in altındaysa çözüm denge değildir: teğet düzlemin altında kalan fazlar ve
        noktaları başlangıca eklenip bir kez daha çözülür, yine olmazsa _sutun ile. Hiçbiri denetimi geçemezse itkisi sıfıra
        en yakın olan döner; çağıran itkiye bakıp noktayı atabilir.
        once: yakındaki noktalarda kararlı bulunan faz kodları. Hesap onlarla başlar, eksik fazı denetim ekler; denetim
        her zaman bütün fazlara karşı yapıldığından sonucun kesinliği değişmez, yalnız hızlanır.
        """
        elems = ['C'] + sorted(xa)
        self.hazir(elems, fazlar)
        out, ek = [(None, -np.inf)] * len(xCs), {}
        aktif = {FAZ_ADI.get(k, k) for k in once} & set(fazlar) if once else set(fazlar)
        kotu = list(range(len(xCs)))
        for _ in range(2):
            for i, r in zip(kotu, self._coz_dolu(xa, [xCs[i] for i in kotu], T_C, [f for f in fazlar if f in aktif], pdens, ek)):
                e, a = (-np.inf, []) if r[0] is None else self.itki(elems, fazlar, T_C, r[2])
                if e > out[i][1] or out[i][0] is None:
                    out[i] = (r[0], e)
                if r[0] is None:                      # az fazla çözüm yoksa bir sonraki turda hepsi
                    aktif = set(fazlar)
                for f, y in a:
                    aktif.add(f)
                    if len(ek.setdefault(f, [])) < 60:
                        ek[f].append(y)
            kotu = [i for i in kotu if out[i][1] < -self.ITKI_ESIK]
            if not kotu:
                return out
        for i in kotu:
            r = self._sutun(elems, xa, xCs[i], T_C, fazlar)
            if r[1] > out[i][1]:
                out[i] = r
        return out

    def coz_saglam(self, xa, xCs, T_C, fazlar, pdens=None):
        """Denge olduğu denetlenmiş çözümler; biçim coz() ile aynı"""
        return [r for r, _ in self.coz_denetli(xa, xCs, T_C, fazlar, pdens)]


def faz_bilesimi_agirlik(X):
    """Faz mol kesirleri -> ağ.%"""
    M = sum(x * KUTLE[e] for e, x in X.items())
    return {e: 100 * x * KUTLE[e] / M for e, x in X.items()}


_motor = None
_motor_kilit = threading.Lock()


def get_engine():
    global _motor
    with _motor_kilit:
        if _motor is None:
            _motor = Engine()
        return _motor

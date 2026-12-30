"""
Kristal görünümü için faz bileşimleri: web/kristal/bilesim.js

  .venv/Scripts/python hesap/kristal_bilesim_uret.py

Kütüphanedeki her çelik için denge fazlarının metal atomları (atomca %, karbon ve azot hariç 100'e tamamlanmış).
Hangi alaşım elementinin hangi faza ne kadar girdiği buradan okunur. Hesapta olmayan elementler (N, Ti, Nb, Al...)
motorun tanımadığı elementlerdir, yazılmaz. Kaynak: MatCalc mc_fe v2.062 (TU Wien), ODbL 1.0 + pycalphad.
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(KOK, 'backend'))
SICAKLIK = [600, 700, 800, 950, 1100]


def celikler():
    s = open(os.path.join(KOK, 'web/veri/kutuphane/celikler2.js'), encoding='utf-8').read()
    return json.loads(s[s.index('{'):s.rindex('}') + 1])['celikler']


def hesapla(c):
    try:
        from faz_atlasi.calc import engine as E
        m = E.get_engine()
        w = {e.upper(): n for e, _, _, n in c['bil'] if n}
        C = max(w.get('C', 0.01), 0.002)
        w = {e: x for e, x in w.items() if e in m.destekli and x >= 0.03 and e != 'C'}
        w['C'] = C
        x = E.agirlik_to_mol(w); xC = x.pop('C'); x.pop('FE')
        out = {}
        for T in SICAKLIK:
            r = None
            for d in (0, 3, -3):
                r = m.coz_saglam(x, [xC], T + d, E.fazlar_icin(w))[0]
                if r: break
            if not r:
                continue
            f = {}
            for k, v in r.items():
                if v['w'] < 0.0005:
                    continue
                me = {e: q for e, q in v['X'].items() if e not in ('C', 'N', 'VA')}
                top = sum(me.values())
                f[k] = {e.capitalize(): round(100 * q / top, 1) for e, q in me.items() if q / top >= 0.0005}
            out[T] = f
        return c['id'], out
    except Exception as h:
        return c['id'], str(h)[:120]


if __name__ == '__main__':
    L = celikler()
    if len(sys.argv) > 1:
        L = [c for c in L if c['ad'] in sys.argv[1:]]
    L.sort(key=lambda c: sorted(e for e, *_ in c['bil']))
    with ProcessPoolExecutor(min(6, max(1, (os.cpu_count() or 4) - 3))) as p:
        R = dict(p.map(hesapla, L, chunksize=4))
    hata = {k: v for k, v in R.items() if not isinstance(v, dict) or not v}
    R = {k: v for k, v in R.items() if k not in hata}
    print(len(R), 'çelik; hata:', hata)
    if len(sys.argv) > 1:
        print(json.dumps(R, indent=0)[:6000]); sys.exit()
    with open(os.path.join(KOK, 'web/kristal/bilesim.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write("'use strict';\n/* hesap/kristal_bilesim_uret.py üretir, elle değiştirme. çelik id: { °C: { faz: { metal: atomca % } } } */\n"
                '/* Kaynak: MatCalc mc_fe v2.062 (TU Wien), ODbL 1.0 */\nwindow.KRISTAL_BILESIM = '
                + json.dumps(R, separators=(',', ':')) + ';\n')

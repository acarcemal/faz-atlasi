"""
Kütüphane çeliklerinin faz oranlı kesitlerini (web/veri/kesit/*.js) denge denetimli sınırlarla yeniler.

  FAZ_ONARIM=hesap/onarim/kesit hesap/kesit_onar.py --ek hesap/onarim/ek --islem 4     önce sınırlar
  hesap/kesit_izgara.py --islem 4                                                     sonra ızgara; web/veri/kesit'e yazar

Izgara noktasının fazları yeni sınırların verdiği bölgeyle aynıysa değer durur; değilse nokta yeniden çözülür.
"""
import argparse, json, os, sys, time
from multiprocessing import get_context

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(KOK, 'backend'), os.path.join(KOK, 'hesap')]
from oran_uret import bellek_bekle, oku, sessiz  # noqa: E402

KESIT, SINIR = os.path.join(KOK, 'web/veri/kesit'), os.path.join(KOK, 'hesap/onarim/kesit/aile')


def onar(f):
    from faz_atlasi.calc import engine as E, trace
    bellek_bekle()
    k, y = oku(os.path.join(KESIT, f)), {r['T']: r['r'] for r in oku(os.path.join(SINIR, f))['rows']}
    b = {e.upper(): v for e, v in k['bilesim'].items() if e != 'C'}
    m = E.get_engine()
    xa, fz, n = trace._alas_mol(b, k['bilesim']['C']), E.fazlar_icin(b), 0
    for r in k['rows']:
        r['r'] = y[r['T']]
        kume = [next(q['p'] for q in r['r'] if w <= q['x'][1]) for w in k['C']]
        var = lambda j: {p for p, o in r['o'].items() if o[j]}
        kotu = [j for j in range(len(k['C'])) if var(j) != set(kume[j])]
        if not kotu:
            continue
        for j, (s, itki) in zip(kotu, m.coz_denetli(xa, [E.wC_to_xC(k['C'][j], xa) for j in kotu], r['T'], fz, once={p for q in r['r'] for p in q['p']})):
            if itki < -m.ITKI_ESIK:
                continue
            n += 1
            for alan in 'oc':
                for p in set(r[alan]) | set(s):
                    d = r[alan].setdefault(p, [0 if alan == 'o' else None] * len(k['C']))
                    d[j] = (0 if alan == 'o' else None) if p not in s else round(s[p]['w'], 4) if alan == 'o' else round(E.faz_bilesimi_agirlik(s[p]['X']).get('C', 0), 4)
        for alan in 'oc':
            r[alan] = {p: v for p, v in r[alan].items() if any(v)}
    yol = os.path.join(KESIT, f)
    with open(yol + '.tmp', 'w', encoding='utf-8', newline='\n') as o:
        o.write(f'KESIT_YUKLE({json.dumps(f[:-3])},' + json.dumps(k, ensure_ascii=False, separators=(',', ':')) + ');\n')
    os.replace(yol + '.tmp', yol)
    return f, n


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--islem', type=int, default=4)
    a, t0 = p.parse_args(), time.time()
    fs = [f for f in sorted(os.listdir(SINIR)) if f.endswith('.js') and os.path.exists(os.path.join(KESIT, f))]
    with get_context('spawn').Pool(a.islem, initializer=sessiz, maxtasksperchild=3) as h:
        for f, n in h.imap_unordered(onar, fs):
            print(f'{time.time() - t0:.0f} s {f}: {n} nokta yenilendi', flush=True)

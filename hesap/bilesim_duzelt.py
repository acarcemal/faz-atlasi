"""
backend/faz_atlasi/library/duzeltme.py'deki bileşim düzeltmelerini yayımlanmış statik dosyalara uygular:
celikler2.js (bileşim, aile, uyum, rejim), aile kesitleri, kristal/bilesim.js ve mikroyapi/paslanmaz.js.

  .venv/Scripts/python hesap/bilesim_duzelt.py [--islem 4]

Kesiti zaten olan aile yeniden hesaplanmaz; kesilirse aynı komutla sürer. Veritabanı gerekmez.
Ardından yeni aileler için hesap/oran_uret.py çalıştırılır.
"""
import argparse, json, os, sys
from multiprocessing import get_context

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(KOK, 'backend'), os.path.join(KOK, 'hesap')]
VERI = os.path.join(KOK, 'web', 'veri')


def oku(yol):
    s = open(yol, encoding='utf-8').read()
    i, j = s.index('{'), s.rindex('}') + 1
    return s[:i], json.loads(s[i:j]), s[j:]


def yaz(yol, on, veri, son):
    with open(yol + '.tmp', 'w', encoding='utf-8', newline='\n') as f:
        f.write(on + json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + son)
    os.replace(yol + '.tmp', yol)


def celik(a):
    from faz_atlasi.calc import isil_islem, sapma
    from faz_atlasi.calc.point import PointService
    sinif, nom, alasim = a
    ps = PointService()
    return isil_islem.rejim(sinif, nom, ps), sapma.olc(ps, nom, alasim)


def ek(a):
    """kristal ve paslanmaz dosyalarındaki tek çeliklik kayıtlar"""
    import kristal_bilesim_uret as k, paslanmaz_uret as p
    return k.hesapla(a)[1], p.hesapla(a)[1] if a['sinif'] in p.SICAKLIK else None


if __name__ == '__main__':
    from faz_atlasi.calc.engine import get_engine
    from faz_atlasi.calc.trace import isopleth
    from faz_atlasi.library import duzeltme, families
    from faz_atlasi.library.classify import eksik_elementler
    p = argparse.ArgumentParser(); p.add_argument('--islem', type=int, default=4)
    n = p.parse_args().islem
    ky = os.path.join(VERI, 'kutuphane', 'celikler2.js')
    on, K, son = oku(ky)
    C = [c for c in K['celikler'] if c['ad'] in duzeltme.DUZELTME]
    assert len(C) == len(duzeltme.DUZELTME)
    m, isler = get_engine(), []
    for c in C:
        b = duzeltme.uygula(c['ad'], {e: (a, u, v) for e, a, u, v in c['bil']})
        c['bil'] = [[e, *b[e]] for e in sorted(b, key=lambda e: (e != 'C', e))]
        nom = {e: v[2] for e, v in b.items() if v[2]}
        c['aile'], c['ust'], c['eksik'] = families.family_id(nom), None, eksik_elementler(nom)
        al = families.alloy_part(nom)
        isler.append((c['sinif'], nom, al))
        yol = os.path.join(VERI, 'aile', c['aile'] + '.js')
        if not os.path.exists(yol):
            print('kesit', c['ad'], c['aile'], flush=True)
            d = isopleth({e.upper(): v for e, v in al.items() if e.upper() in m.destekli}, round(nom['C'], 3), islemci=n)
            d = {k: d[k] for k in ('composition', 'C_ref', 'T', 'C_max', 'rows', 'ignored_elements', 'phases_considered') if k in d}
            yaz(yol, f'AILE_YUKLE({json.dumps(c["aile"])},', d, ');\n')
        K['aileler'][c['aile']] = {'kesit': True, 'ust': None}
    with get_context('spawn').Pool(n) as h:
        for c, (r, u) in zip(C, h.map(celik, isler, 1)):
            c['rejim'], c['uyum'] = r, u
        ekler = h.map(ek, C, 1)
    for ad, i in (('kristal/bilesim.js', 0), ('mikroyapi/paslanmaz.js', 1)):
        yol = os.path.join(KOK, 'web', ad); s = open(yol, encoding='utf-8').read()
        j = s.index('{', s.rindex('*/')); v = json.loads(s[j:s.rindex('}') + 1])
        for c, e in zip(C, ekler):
            if e[i]:
                v[str(c['id'])] = json.loads(json.dumps(e[i]))
        yaz(yol, s[:j], v, s[s.rindex('}') + 1:])
    kalan = {c['aile'] for c in K['celikler']} | {c['ust'] for c in K['celikler']}
    for f in [f for f in K['aileler'] if f not in kalan]:
        print('kullanılmayan aile çıkarıldı:', f)
        del K['aileler'][f]
        for k in ('aile', 'oran'):
            if os.path.exists(q := os.path.join(VERI, k, f + '.js')):
                os.remove(q)
    yaz(ky, on, K, son)
    for c in C:
        print(c['ad'], c['aile'], {k: v for k, v in c['rejim']['calphad'].items() if v}, 'Ms', c['rejim'].get('Ms'))

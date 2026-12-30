"""
celikler2.js'teki ısıl işlem sıcaklıklarını (rejim) ve çelik-aile uyumunu denge denetimli çözücüyle yeniler.

  .venv/Scripts/python hesap/rejim_yenile.py --islem 4 [çelik id ...]   hesaplar (hesap/onarim/rejim.jsonl; kesilirse sürer)
  .venv/Scripts/python hesap/rejim_yenile.py --yaz                      celikler2.js'e yazar
"""
import argparse, json, os, sys, time
from multiprocessing import get_context

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(KOK, 'backend'), os.path.join(KOK, 'hesap')]
from oran_uret import bellek_bekle, oku, sessiz  # noqa: E402

KUT = os.path.join(KOK, 'web/veri/kutuphane/celikler2.js')
ARA = os.path.join(KOK, 'hesap/onarim/rejim.jsonl')


def kutuphane():
    s = open(KUT, encoding='utf-8').read()
    return s, json.loads(s[s.index('{'):s.rindex('}') + 1])


def calis(a):
    i, sinif, nom, alasim = a
    from faz_atlasi.calc import isil_islem, sapma
    from faz_atlasi.calc.point import PointService
    bellek_bekle()
    try:
        ps = PointService()
        return i, isil_islem.rejim(sinif, nom, ps), sapma.olc(ps, nom, alasim) if alasim is not None and nom.get('C') else None
    except Exception as e:
        return i, None, repr(e)


def main():
    p = argparse.ArgumentParser()
    p.add_argument('id', nargs='*', type=int)
    p.add_argument('--islem', type=int, default=4)
    p.add_argument('--yaz', action='store_true')
    a = p.parse_args()
    s, d = kutuphane()
    biten = {i: (r, u) for i, r, u in map(json.loads, open(ARA, encoding='utf-8'))} if os.path.exists(ARA) else {}
    if a.yaz:
        n = 0
        for c in d['celikler']:
            if c['id'] in biten:
                c['rejim'], u = biten[c['id']]
                c['uyum'] = u or c['uyum']
                n += 1
        with open(KUT + '.tmp', 'w', encoding='utf-8', newline='\n') as o:
            o.write(s[:s.index('{')] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + s[s.rindex('}') + 1:])
        os.replace(KUT + '.tmp', KUT)
        print(n, 'çelik yazıldı')
        return
    isler = []
    for c in d['celikler']:
        if c['id'] in biten or a.id and c['id'] not in a.id:
            continue
        y = os.path.join(KOK, 'web/veri/aile', (c['aile'] or '') + '.js')
        isler.append((c['id'], c['sinif'], {e: v for e, _, _, v in c['bil']}, oku(y)['composition'] if os.path.exists(y) else None))
    isler.sort(key=lambda x: len(x[2]))
    t0 = time.time()
    print(len(isler), 'çelik', flush=True)
    with get_context('spawn').Pool(a.islem, initializer=sessiz, maxtasksperchild=8) as h:
        for n, (i, r, u) in enumerate(h.imap_unordered(calis, isler), 1):
            if r is None:
                print('hata', i, u, flush=True)
                continue
            with open(ARA, 'a', encoding='utf-8') as o:
                o.write(json.dumps([i, r, u], ensure_ascii=False) + '\n')
            print(f'{n}/{len(isler)} {time.time() - t0:.0f} s', flush=True)


if __name__ == '__main__':
    main()

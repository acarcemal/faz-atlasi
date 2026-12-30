"""
Aile kesitlerini (web/veri/aile/*.js) denge denetimli çözücüyle baştan hesaplar.

  .venv/Scripts/python hesap/kesit_onar.py --islem 6 [aile ...]    hesaplar; sonuçlar hesap/onarim/aile içinde birikir
  .venv/Scripts/python hesap/kesit_onar.py --yaz [aile ...]        biten ve faz oranı hesaplanan aileleri web/veri'ye koyar

Çözücü bazı noktalarda daha yüksek enerjili (yarı kararlı) bir çözümde takılır; kesitte sahte bölgeler ve satırdan satıra
yanıp sönen fazlar olarak görünür. Engine.coz_denetli her noktada bunu denetler (backend/faz_atlasi/calc/engine.py).
Arada faz oranları aynı klasörden hesaplanır: FAZ_VERI=hesap/onarim hesap/oran_uret.py. Kesilirse aynı komutla sürer.
"""
import argparse, json, os, shutil, sys, time
from multiprocessing import get_context

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(KOK, 'backend'), os.path.join(KOK, 'hesap')]
from oran_uret import bellek_bekle, durum, oku, sessiz  # noqa: E402

AILE, ORAN = os.path.join(KOK, 'web/veri/aile'), os.path.join(KOK, 'web/veri/oran')
YOL = os.environ.get('FAZ_ONARIM') or os.path.join(KOK, 'hesap', 'onarim')
ZINCIR = 16       # art arda hesaplanan satır: her satır bir öncekinin sınırlarından başlar


def calis(a):
    """(aile, bileşim, C_ref, [(T, eski bölgeler)], C_max) -> (aile, [[T, bölgeler]] ya da hata metni)"""
    f, bil, C_ref, satirlar, C_max = a
    from faz_atlasi.calc import engine as E, trace
    durum(is_='kesit', aile=f, bekliyor=True)
    bellek_bekle()
    try:
        m, b = E.get_engine(), {e.upper(): x for e, x in bil.items()}
        xa, fz = trace._alas_mol(b, C_ref), E.fazlar_icin(b)
        out, ip, once = [], (), ()
        for i, (T, eski) in enumerate(satirlar):
            durum(is_='kesit', aile=f, T=T, i=i, n=len(satirlar))
            r, s, _ = trace.satir_izle(m, xa, fz, T, ip, C_max, once, eski)
            ip, once = trace._ipucu(s), {k for q in r for k in q['p']}
            out.append([T, r])
        return f, out
    except Exception as e:
        return f, f'{satirlar[0][0]}: {e!r}'


def main():
    p = argparse.ArgumentParser()
    p.add_argument('aile', nargs='*')
    p.add_argument('--islem', type=int, default=4)
    p.add_argument('--yaz', action='store_true')
    p.add_argument('--ek', help='aile dosyaları web/veri/aile yerine bu klasörden')
    a = p.parse_args()
    adlar = a.aile or [f[:-3] for f in os.listdir(a.ek or AILE) if f.endswith('.js')]
    yeni = {k: os.path.join(YOL, k) for k in ('aile', 'oran', 'satir')}
    for y in yeni.values():
        os.makedirs(y, exist_ok=True)
    if a.yaz:
        n = 0
        for f in adlar:
            q = [os.path.join(yeni[k], f + '.js') for k in ('aile', 'oran')]
            if all(map(os.path.exists, q)):
                shutil.copyfile(q[0], os.path.join(AILE, f + '.js'))
                shutil.copyfile(q[1], os.path.join(ORAN, f + '.js'))
                n += 1
        print(n, 'aile yazıldı')
        return
    kaynak = {f: os.path.join(a.ek or AILE, f + '.js') for f in adlar}
    D = {f: oku(y) for f, y in kaynak.items() if not os.path.exists(os.path.join(yeni['aile'], f + '.js'))}
    adlar = sorted(D, key=lambda f: (len(D[f]['composition']), f))       # az elementli aile hızlı biter
    # satir_on: çözücünün önceki sürümünden kalan satırlar; doğrulananlar yeniden hesaplanmaz
    biten, onceki, isler = {}, {}, []
    satirlar = lambda y: dict(map(json.loads, open(y, encoding='utf-8'))) if os.path.exists(y) else {}
    for f in adlar:
        biten[f] = satirlar(os.path.join(yeni['satir'], f + '.jsonl'))
        onceki[f] = satirlar(os.path.join(YOL, 'satir_on', f + '.jsonl'))
        kalan = [r for r in D[f]['rows'] if r['T'] not in biten[f]][::-1]     # sıcaktan soğuğa
        for i in range(0, len(kalan), ZINCIR):
            isler.append((f, D[f]['composition'], D[f]['C_ref'], [(r['T'], onceki[f].get(r['T'], r['r'])) for r in kalan[i:i + ZINCIR]], D[f]['C_max']))
    top, n, t0 = sum(len(x[3]) for x in isler), 0, time.time()
    print(len(adlar), 'aile,', top, 'satır', flush=True)

    def bitir(f):
        d = D[f]
        if len(biten[f]) < len(d['rows']):
            return
        for r in d['rows']:
            r['r'] = biten[f][r['T']]
        y = os.path.join(yeni['aile'], f + '.js')
        with open(y + '.tmp', 'w', encoding='utf-8', newline='\n') as o:
            o.write(f'AILE_YUKLE({json.dumps(f)},' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ');\n')
        os.replace(y + '.tmp', y)
        print('  bitti', f, flush=True)

    for f in adlar:
        bitir(f)
    if sys.platform == 'win32':
        import ctypes      # hesap sürerken bilgisayar uykuya geçmesin
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)
    with get_context('spawn').Pool(a.islem, initializer=sessiz, maxtasksperchild=1) as h:   # sıra bekleyen işlem bellek tutmasın
        for f, r in h.imap_unordered(calis, isler):
            if isinstance(r, str):
                print('hata', f, r, flush=True)
                continue
            with open(os.path.join(yeni['satir'], f + '.jsonl'), 'a', encoding='utf-8') as o:
                o.writelines(json.dumps(x) + '\n' for x in r)
            biten[f].update(dict(r))
            n += len(r)
            bitir(f)
            print(f'{n}/{top} {time.time() - t0:.0f} s', flush=True)


if __name__ == '__main__':
    main()

"""
Mikroyapı kartı için paslanmaz çeliklerin denge fazları: web/mikroyapi/paslanmaz.js

  .venv/Scripts/python hesap/paslanmaz_uret.py            hepsini 6 süreçte hesaplar, dosyayı yazar (~4 dk)

Sıcaklıklar pratikteki işlem aralığının temsili ortasıdır (°C):
  östenitik, Fe-Ni, yarı östenitik 1075 · ferritik 800 · martenzitik 1020 (su verme) ve 750 (yumuşatma)
Dubleks burada hesaplanmaz: veritabanı azotu yanlış temsil ediyor, oran model.js'teki bağıntıdan gelir.
Motor N, Ti, Nb, Al, Co'yu tanımaz (backend/faz_atlasi/calc/engine.py).
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(KOK, 'backend'))
SICAKLIK = {'austenitic_stainless': [1075], 'fe_ni_alloy': [1075], 'semi_austenitic_stainless': [1075],
            'ferritic_stainless': [800], 'martensitic_stainless': [1020, 750]}


def celikler():
    s = open(os.path.join(KOK, 'web/veri/kutuphane/celikler2.js'), encoding='utf-8').read()
    return json.loads(s[s.index('{'):s.rindex('}') + 1])['celikler']


def hesapla(c):
    from faz_atlasi.calc import engine as E
    m = E.get_engine()
    w = {e.upper(): n for e, _, _, n in c['bil'] if n}
    C = w.get('C', 0.01)
    w = {e: x for e, x in w.items() if e in m.destekli and x >= 0.03 and e != 'C'}
    w['C'] = C
    x = E.agirlik_to_mol(w); xC = x.pop('C'); x.pop('FE')
    out = {}
    for T in SICAKLIK[c['sinif']]:
        r = None
        for d in (0, 3, -3, 8):
            r = m.coz_saglam(x, [xC], T + d, E.fazlar_icin(w))[0]
            if r: break
        if not r:
            continue
        o = {k: round(v['w'], 4) for k, v in r.items() if v['w'] > 0.0005}
        g = {}
        if 'G' in r:
            g = {e.capitalize(): round(q, 3) for e, q in E.faz_bilesimi_agirlik(r['G']['X']).items() if e != 'FE' and q > 0.004}
        out[T] = {'f': o, 'g': g}
    return c['id'], out


if __name__ == '__main__':
    L = sorted((c for c in celikler() if c['sinif'] in SICAKLIK), key=lambda c: sorted(e for e, *_ in c['bil']))
    with ProcessPoolExecutor(6) as p:
        R = dict(p.map(hesapla, L, chunksize=4))
    eksik = [c['ad'] for c in L if len(R[c['id']]) < len(SICAKLIK[c['sinif']])]
    with open(os.path.join(KOK, 'web/mikroyapi/paslanmaz.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write("'use strict';\n/* hesap/paslanmaz_uret.py üretir, elle değiştirme. çelik id: { °C: { f: faz payları (ağırlıkça), g: östenitin bileşimi } } */\n"
                '/* Kaynak: MatCalc mc_fe v2.062 (TU Wien), ODbL 1.0 */\nconst PASLANMAZ = '
                + json.dumps(R, separators=(',', ':')) + ';\n')
    print(len(R), 'çelik; eksik:', eksik)

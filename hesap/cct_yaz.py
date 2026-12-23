"""hesap/veri_cct/katsayilar.json -> web/soguma/cct.js içindeki katsayı satırları"""
import json, math, re
from pathlib import Path
K = Path(__file__).resolve().parent; P = json.load(open(K / 'veri_cct' / 'katsayilar.json')); y = K.parent / 'web/soguma/cct.js'; s = y.read_text(encoding='utf-8')
r = lambda a: str([round(x, 3) + 0 for x in a])
def yaz(kalip, yeni):
    global s
    s, n = re.subn(kalip, lambda m: yeni, s, count=1, flags=re.M); assert n == 1, kalip
R = lambda x: round(P[x], 3)
for k in 'FPB': P['n' + k] = min(0.92, max(0.1, P['n' + k])); P['k' + k] = min(2.5, max(0.1, P['k' + k]))   # cct_model.coz ile aynı sınırlar
yaz(r"TANE_T = [\d.-]+", f"TANE_T = {R('taneT')}")
yaz(r"^    ferrit: \{ k:.*$", f"    ferrit: {{ k: {r(P['F'][:7])}, ortak: {R('sF')}, G: 0.41, n: {R('nF')}, m: {R('kF')} }},")
yaz(r"^    perlit: \{ k:.*$", f"    perlit: {{ k: {r(P['P'][:7])}, ortak: {R('sP')}, mo: {R('pMo')}, G: 0.32, n: {R('nP')}, m: {R('kP')} }},")
yaz(r"^    beynit: \{ k:.*$", f"    beynit: {{ k: {r(P['B'][:7])}, ortak: {R('sB')}, G: 0.29, n: {R('nB')}, m: {R('kB')} }},")
yaz(r"SABIT_KAT = [\d.-]+", f"SABIT_KAT = {round(math.exp(P['cS']), 3)}")
yaz(r"BS_EK = [\d.-]+", f"BS_EK = {round(P['Bs'], 1)}")
yaz(r"^    martenzit: \{ s:.*$", f"    martenzit: {{ s: {r(P['hM'][:7])}, l: [{round(P['hM'][7], 3)}, 0, 0, 0, 0, 0, 0], v: 0 }},")
yaz(r"^    beynit: \{ s:.*$", f"    beynit: {{ s: {r(P['hB'])}, l: {r(P['hBl'])}, v: 0 }},")
yaz(r"^    ferritPerlit: \{ s:.*$", f"    ferritPerlit: {{ s: {r(P['hF'])}, l: {r(P['hFl'][:7])}, v: 130 }},")
y.write_text(s, encoding='utf-8', newline='\n')

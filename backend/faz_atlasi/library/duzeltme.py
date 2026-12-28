"""
Açık veri setlerindeki, standartla çelişen bileşim değerlerinin düzeltmeleri.

{çelik adı: {element: yeni nominal ağ.%, None = bu elementi çıkar}}. Yalnız kaynağı bulunan değerler yazılır.
build.py içe aktarırken, hesap/bilesim_duzelt.py yayımlanmış statik dosyalara uygular.
"""
DUZELTME = {
    # Veri setinde tungsten hiç yok; S1'in ana alaşım elementi: %1,50-3,00 W (azom.com ArticleID=6140)
    'AISI Type S1 Tool Steel': {'W': 2.25},
    # Veri setinde aynı adla iki satır var (%1 Ni ve CA6NM'ye benzeyen %4 Ni); ortancaları %2,5 Ni veriyordu.
    # Standarda uyan satır alındı: ASTM A743, en çok %1,00 Ni
    'Cast Stainless Steel CA15': {'Ni': 1.0, 'Si': 1.5, 'Mo': 0.5, 'Cu': None, 'V': None},
    'Cast Stainless Steel CA15M': {'C': 0.15, 'Ni': 1.0, 'Si': 0.65, 'Mo': 0.575, 'Cu': None, 'V': None},
    # Azot yanlış satırda: %0,10-0,20 N, CF3M'nin değil CF3MN'nin özelliği (ASTM A351)
    'Cast Stainless Steel CF3M': {'N': None},
    'Cast Stainless Steel CF3MN': {'N': 0.15},
    # Niyobyum yok; ASTM A351: en az 8 x C, en çok %1,00 (%0,08 C için 0,64-1,00)
    'Cast Stainless Steel CF8C': {'Nb': 0.82},
    # Adında tungsten yok (A azot, T titan, L döküm), kaynakta da yok: aloro.org 20Х25Н13АТЛ
    '20X25N13ATL': {'W': None},
    # Molibdenli levha çeliklerinin veri setinde molibdeni boş. Aralıkların ortası:
    # A533 D %0,45-0,60 (energy-steel.com ASTM-A533.pdf anma değeri 0,50; A-C satırlarındaki 0,525 alındı)
    'ASTM A533 Low Alloy Steel (Mn1.325 Ni0.3)': {'Mo': 0.525},
    # A542 %0,90-1,10 (energy-steel.com); veri setindeki A542/A542M satırında da 1,0
    'ASTM A542 Low Alloy Steel (Cr2.25 Mn0.45 C0.15)': {'Mo': 1.0},
    'ASTM A542 Low Alloy Steel (Cr3 Mn0.45)': {'Mo': 1.0},
    'ASTM A542 Low Alloy Steel (Cr2.25 Mn0.45 C0.13)': {'Mo': 1.0},
    # A543 B ve C: eFunda %0,45-0,60; güncel baskı %0,20-0,65 (matmatch.com)
    'ASTM A543 Low Alloy Steel (Ni2.925 Cr1.75)': {'Mo': 0.525},
    'ASTM A543 Low Alloy Steel (Ni2.75 Cr1.5)': {'Mo': 0.525},
    # A734 A %0,25-0,40 · A735 %0,23-0,47 (eFunda) · A736 A ve C %0,15-0,25 (steelspecs.com, eFunda)
    'ASTM A734 Low Alloy Steel (Ni1.05 Cr1.05)': {'Mo': 0.325},
    'ASTM A735 Low Alloy Steel': {'Mo': 0.35},
    'ASTM A736 Low Alloy Steel (Mn1.475 Cu1.15)': {'Mo': 0.2},
    'ASTM A736 Low Alloy Steel (Cu1.15 Ni0.85)': {'Mo': 0.2},
}


def uygula(ad, bil):
    """bil: element -> (min, max, nominal); düzeltilmiş kopyasını döndürür."""
    yeni = dict(bil)
    for e, v in DUZELTME.get(ad, {}).items():
        if v is None:
            yeni.pop(e, None)
        else:
            yeni[e] = (None, None, v)
    return yeni

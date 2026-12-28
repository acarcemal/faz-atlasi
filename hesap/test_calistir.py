"""Bütün tarayıcı testlerini Edge ile penceresiz ve aynı anda koşturur. Kullanım: python hesap/test_calistir.py [port] [sayfa adının parçası ...]"""
import html, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
P = next((a for a in sys.argv[1:] if a.isdigit()), '8790'); SEC = [a for a in sys.argv[1:] if not a.isdigit()]
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
SAYFA = ['hesap/test_cct.html', 'hesap/test_isitma.html', 'hesap/test_karburleme.html', 'hesap/test_sertlestirme.html', 'web/mikroyapi/test.html', 'hesap/test_kristal.html'] + [f'hesap/test_kutuphane.html?k={k}&n=9' for k in range(9)] + [f'hesap/test_yuzey_kutuphane.html?k={k}&n=9' for k in range(9)]
def kos(s, kalan=3):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        o = subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--user-data-dir=' + d, '--virtual-time-budget=90000', '--dump-dom', f'http://localhost:{P}/{s}'], capture_output=True, timeout=110).stdout.decode('utf-8', 'replace')
    o = re.sub(r'<(script|style)\b.*?</\1>', '', o, flags=re.S); m = html.unescape(re.sub(r'<[^>]+>', '\n', o)); r = [x.strip() for x in m.split('\n') if x.strip()]
    r = [x for x in r if re.search(r'SONUC|KALDI|kaldı|\d+/\d+ geçti', x)][:40]
    return (s, r, m) if r or not kalan else kos(s, kalan - 1)      # yük altında sayfa erken dökülebiliyor
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    with ThreadPoolExecutor(3) as ex:
        for s, r, m in ex.map(kos, [s for s in SAYFA if not SEC or any(q in s for q in SEC)]): print('==', s, *(r or ['SONUÇ YOK: ' + m[:200]]), sep='\n  ')

"""Sesi olmayan ya da okunuşu değişen soruları kaydeder ve denetler.
  python kaydet.py bekleyen                 kaç kayıt gerektiğini yazar
  python kaydet.py uret PARÇA TOPLAM ÇIKTI  kayıtların bir parçasını üretir
  python kaydet.py birlestir ÇIKTI          parçaların sonuçlarını kayitlar.json'a işler
Model klasörleri SES_MODEL ve DENETIM_MODEL ortam değişkenleriyle verilir."""
import difflib, glob, json, os, re, shutil, subprocess, sys
from okunus import okunus, HARF_ADI

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KAYIT = os.path.join(KOK, 'ses-kayit', 'kayitlar.json')
SES_NO, SINIR, IYI = 5, .9, .97   # SINIR altı şüpheli listesine girer, IYI altı yeniden denenir. Supertonic 3'ün 5 numaralı (0'dan sayılır) erkek sesi


def ozet(s):
    """ses.js içindeki ozet() ile aynı olmalı: iki ayrı başlangıçla FNV-1a, UTF-16 birimleri üzerinden."""
    b = s.encode('utf-16-le'); o = ''
    for h in (0x811c9dc5, 0x9747b28c):
        for i in range(0, len(b), 2): h = ((h ^ (b[i] | b[i + 1] << 8)) * 0x01000193) & 0xffffffff
        o += f'{h:08x}'
    return o[:12]


def sorular():
    for f in sorted(glob.glob(os.path.join(KOK, 'sorular', '*.js'))):
        for l in open(f, encoding='utf-8').read().replace('`', '\n').split('\n'):
            if re.match(r'^[0-3]\|', l): yield l.split('|')[1]


def kayitlar(): return json.load(open(KAYIT, encoding='utf-8')) if os.path.exists(KAYIT) else {}
def yol(ad): return f'{ad}.mp3' if ad.startswith('harf-') else f'{ad[:2]}/{ad}.mp3'


def hepsi():
    d = {f'harf-{ord(h):x}': (h, f'{a.replace("i", "İ").upper() if a in "ıi" else a.capitalize()} harfi.') for h, a in HARF_ADI.items()}
    d.update({ozet(q): (q, okunus(q)) for q in sorular()}); return d


def bekleyen():
    k = kayitlar()
    return [(ad, q, m) for ad, (q, m) in sorted(hepsi().items()) if k.get(ad, {}).get('m') != m or not os.path.exists(os.path.join(KOK, 'sesler', yol(ad)))]


def yalin(s): return re.sub(r'[\W_]+', '', s.replace('I', 'ı').replace('İ', 'i').lower().replace('â', 'a').replace('î', 'i').replace('û', 'u'))


def uret(parca, toplam, cikti):
    import numpy as np, sherpa_onnx as so
    d, w = os.environ['SES_MODEL'] + '/', os.environ['DENETIM_MODEL'] + '/'
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=d + 'duration_predictor.int8.onnx', text_encoder=d + 'text_encoder.int8.onnx', vector_estimator=d + 'vector_estimator.int8.onnx',
        vocoder=d + 'vocoder.int8.onnx', tts_json=d + 'tts.json', unicode_indexer=d + 'unicode_indexer.bin', voice_style=d + 'voice.bin'))))
    asr = so.OfflineRecognizer.from_whisper(encoder=w + 'turbo-encoder.int8.onnx', decoder=w + 'turbo-decoder.int8.onnx', tokens=w + 'turbo-tokens.txt', language='tr', num_threads=2)

    def seslendir(m, deneme=0):
        g = so.GenerationConfig(); g.sid = SES_NO; g.num_steps = 16; g.speed = (1, .95, 1.04, .9)[deneme]; g.extra = {'lang': 'tr'}
        r = tts.generate(m, g); a = np.array(r.samples, dtype=np.float32); f = r.sample_rate // 100
        e = np.array([np.sqrt((a[i:i + f] ** 2).mean()) for i in range(0, len(a), f)]); k = np.where(e > e.max() * .02)[0]
        a = a[max(0, k[0] - 4) * f:(k[-1] + 12) * f]                                        # baştaki ve sondaki sessizliği kes
        a = a * (.1 / np.sqrt((e[e > e.max() * .15] ** 2).mean())); t = abs(a).max()          # her kayıt aynı yükseklikte
        return (a if t < .95 else np.tanh(a / t * 1.2) / np.tanh(1.2) * .95), r.sample_rate

    def dinle(a, sr):
        s = asr.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(sr // 4), a, np.zeros(sr // 2)]).astype(np.float32)); asr.decode_stream(s); return s.result.text.strip()

    def benzer(q, m, d):
        en = 0
        for x, y in ((m, d), (m, okunus(d) if d else ''), (q, d), (okunus(q), okunus(d) if d else '')):
            x, y = yalin(x), yalin(y)
            if len(y) > len(x) + 2 and difflib.SequenceMatcher(None, x, y[len(x):], autojunk=False).find_longest_match(0, len(x), 0, len(y) - len(x)).size >= len(y) - len(x) - 2: y = y[:len(x)]   # denetim programı kısa kayıtlarda cümleyi baştan yineliyor
            en = max(en, difflib.SequenceMatcher(None, x, y, autojunk=False).ratio())
        return en

    def mp3(a, sr, ad):
        p = os.path.join(cikti, 'sesler', yol(ad)); os.makedirs(os.path.dirname(p), exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', '24000', '-b:a', '48k', '-map_metadata', '-1', p], input=a.astype(np.float32).tobytes(), check=True)

    sonuc, liste, i = {}, bekleyen()[parca::toplam], 0
    os.makedirs(cikti, exist_ok=True)
    while i < len(liste):
        grup, sure = [], 0     # denetim programı 30 saniyelik pencereyle çalışır, birkaç soru birlikte dinletilir
        while i < len(liste) and sure < 20:
            ad, q, m = liste[i]; a, sr = seslendir(m); grup.append((ad, q, m, a)); sure += len(a) / sr + .7; i += 1
        toplu = dinle(np.concatenate([np.concatenate([g[3], np.zeros(int(.7 * sr))]) for g in grup]), sr); y = yalin(okunus(toplu)) if toplu else ''
        for ad, q, m, a in grup:
            x = yalin(m); b = difflib.SequenceMatcher(None, x, y, autojunk=False).find_longest_match(0, len(x), 0, len(y))
            bas = max(0, b.b - b.a); puan = difflib.SequenceMatcher(None, x, y[bas:bas + len(x)], autojunk=False).ratio(); duyulan = ''
            if puan < IYI or ad.startswith('harf-'):
                en = None
                for n in range(4):
                    if n: a, sr = seslendir(m, n)
                    duyulan = dinle(a, sr); p = benzer(q, m, duyulan)
                    if ad.startswith('harf-') and yalin(duyulan) in (yalin(q + ' harfi'), yalin(m)): p = 1
                    if not en or p > en[0]: en = (p, a, duyulan)
                    if p >= IYI: break
                puan, a, duyulan = en
            mp3(a, sr, ad); sonuc[ad] = dict(q=q, m=m, p=round(puan, 2), **(dict(d=duyulan) if puan < IYI else {}))
        print(f'{i}/{len(liste)}', flush=True)
    json.dump(sonuc, open(os.path.join(cikti, f'sonuc-{parca}.json'), 'w', encoding='utf-8'), ensure_ascii=False)


def birlestir(cikti):
    k = kayitlar()
    for f in glob.glob(os.path.join(cikti, 'sonuc-*.json')): k.update(json.load(open(f, encoding='utf-8')))
    shutil.copytree(os.path.join(cikti, 'sesler'), os.path.join(KOK, 'sesler'), dirs_exist_ok=True)
    var = hepsi()
    for ad in [a for a in k if a not in var]:                       # soru silinmiş ya da metni değişmiş
        del k[ad]; p = os.path.join(KOK, 'sesler', yol(ad)); os.path.exists(p) and os.remove(p)
    open(KAYIT, 'w', encoding='utf-8').write('{\n' + ',\n'.join(f'{json.dumps(a)}: {json.dumps(k[a], ensure_ascii=False)}' for a in sorted(k)) + '\n}\n')
    s = sorted((x for x in k.values() if x['p'] < SINIR), key=lambda x: x['p'])
    open(os.path.join(KOK, 'ses-kayit', 'supheli.md'), 'w', encoding='utf-8').write(f'# Dinlenmesi gereken {len(s)} kayıt\n\nDenetim programı bu kayıtları soruyla aynı duymadı. Çoğu yabancı ad olabilir.\n\n' + ''.join(f"- **{x['q']}** ({x['p']}) duyulan: {x['d']}\n" for x in s))
    print(len(k), 'kayıt,', len(s), 'şüpheli')


if __name__ == '__main__':
    n = sys.argv[1]
    if n == 'bekleyen': print(len(bekleyen()))
    elif n == 'uret': uret(int(sys.argv[2]), int(sys.argv[3]), sys.argv[4])
    elif n == 'birlestir': birlestir(sys.argv[2])

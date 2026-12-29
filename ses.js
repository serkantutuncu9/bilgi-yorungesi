// ses.js — oyunun efektleri ve soruların sesli okunması. Efektler anlık üretilir, sorular kayıttan okunur.
window.BY = window.BY || {};
BY.Ses = (function () {
  const oku = (k) => { try { return localStorage.getItem(k) === '1'; } catch (_) { return false; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (_) { /* gizli pencere */ } };
  let c = null, ana, efektKapali = oku('by_efekt_kapali'), okumaKapali = oku('by_okuma_kapali');
  const K = window.speechSynthesis;
  function baslat() { // ilk dokunuşta çağrılır, telefonlar sesi ancak o zaman açar
    const S = window.AudioContext || window.webkitAudioContext; if (!S) return;
    if (!c) { c = new S(); ana = c.createGain(); ana.gain.value = .5; ana.connect(c.destination); kasaYukle(); }
    if (c.state !== 'running') c.resume();
  }
  // Coin kazanma sesi: yazar kasa ve dökülen paralar (efekt/KAYNAKLAR.txt). İnmezse ses çalmaz, oyun sürer
  let kasa = null, kasaCalan = null;
  function kasaYukle() { if (window.fetch) fetch('./efekt/kazanma.mp3').then((y) => { if (!y.ok) throw y; return y.arrayBuffer(); }).then((b) => new Promise((t, h) => c.decodeAudioData(b, t, h))).then((b) => { kasa = b; }).catch(() => {}); }
  function kasaSus() { if (kasaCalan) try { kasaCalan.stop(); } catch (_) { /* zaten bitti */ } kasaCalan = null; }
  function ton(f, sure, gec = 0, g = .2, tip = 'sine', f2) {
    if (!c || efektKapali) return;
    const o = c.createOscillator(), k = c.createGain(), t = c.currentTime + gec;
    o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + sure);
    k.gain.setValueAtTime(.0001, t); k.gain.linearRampToValueAtTime(g, t + .012); k.gain.exponentialRampToValueAtTime(.0006, t + sure);
    o.connect(k); k.connect(ana); o.start(t); o.stop(t + sure + .05);
  }
  const cam = (f, gec, g = .16) => { ton(f, .7, gec, g); ton(f * 2.76, .25, gec, g * .18); };
  // Aynı dilde birkaç ses varsa en doğal olanı seçilir
  const DOGAL = [/premium/i, /natural|online/i, /enhanced|geliştirilmiş|siri/i, /google/i], KABA = /eloquence|compact|espeak/i;
  const ses = () => { const l = K ? K.getVoices().filter((v) => /^tr/i.test(v.lang)) : [], not = (v) => { const a = v.name + ' ' + v.voiceURI, i = DOGAL.findIndex((d) => d.test(a)); return i >= 0 ? i : KABA.test(a) ? 9 : 5; }; return l.sort((a, b) => not(a) - not(b))[0]; };
  // Okuma parça parça yapılır: önce harfin adı, sonra soru. Harften ve her noktalamadan sonra
  // gerçek bir boşluk bırakılır, çünkü telefon sesleri noktalamayı çoğu zaman atlıyor.
  // Sonlardaki h, telefon seslerinin kısa e'yi ı ya da i gibi söylemesini önlemek içindir.
  const HARF_ADI = { A: 'a', E: 'e', I: 'ı', İ: 'i', O: 'o', Ö: 'ö', U: 'u', Ü: 'ü', H: 'ha', K: 'ka' };
  for (const h of 'BCÇDFGJLMNPRSŞTVYZ') HARF_ADI[h] = `${h.toLocaleLowerCase('tr')}eh`;
  const BOSLUK = { ',': 160, ':': 400, ';': 400, '.': 400, '?': 400, '!': 400 };
  function parcala(harf, soru) {
    const m = soru.replace(/^"([^"]*[^"?!.,])"\s+/, '$1, ').replace(/"(?=\p{L})([^"]+)"(?=\p{L})/gu, "$1'").replace(/"/g, '').replace(/\.\.\./g, 'nokta nokta').replace(/(nokta nokta)\s+/g, '$1, ')
      .replace(/([,:;?!])\s+/g, '$1\n').replace(/(\p{L}{3}\.)\s+(?=\p{Lu})/gu, '$1\n');
    return [[`${HARF_ADI[harf] || harf} harfi.`, 600], ...m.split('\n').filter(Boolean).map((p) => [p, BOSLUK[p.slice(-1)] || 0])];
  }
  let okumaNo = 0, bekle = 0;
  // Sorular önceden kaydedilmiş sesle okunur (sesler/ klasörü, ses-kayit/ hazırlar). Kayıt yoksa ya da
  // internet yetişmezse cihazın kendi sesi devreye girer.
  const calar = new Audio(), SESSIZ = `data:audio/wav;base64,${btoa('RIFF\x44\x03\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x20\x03\0\0' + '\x80'.repeat(800))}`;
  const inen = new Map(); let kayitVar = !!window.fetch, acildi = false;
  calar.preload = 'auto'; calar.setAttribute('playsinline', '');
  function ozet(s) { // ses-kayit/kaydet.py içindeki ozet() ile aynı olmalı
    return [0x811c9dc5, 0x9747b28c].map((h) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); }).join('').slice(0, 12);
  }
  const harfYolu = (h) => `./sesler/harf-${h.charCodeAt(0).toString(16)}.mp3`, soruYolu = (s) => { const o = ozet(s); return `./sesler/${o.slice(0, 2)}/${o}.mp3`; };
  function indir(yol) {
    if (!inen.has(yol)) {
      const is = fetch(yol).then((r) => { if (r.status === 404 && yol.includes('harf-')) kayitVar = false; if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => URL.createObjectURL(b));
      is.catch(() => { if (inen.get(yol) === is) inen.delete(yol); }); inen.set(yol, is);
      if (inen.size > 16) { const eski = inen.keys().next().value; inen.get(eski).then((u) => URL.revokeObjectURL(u), () => {}); inen.delete(eski); }
    }
    return inen.get(yol);
  }
  const zamanli = (is, ms) => Promise.race([is, new Promise((_, red) => setTimeout(() => red(new Error('gecikti')), ms))]);
  if (K) K.getVoices();
  // Cihazın sesiyle okur. Türkçe ses yoksa soruyu gözle okuyacak kadar bekler.
  function cihazla(no, harf, soru, bitti) {
    const s = ses(); if (!s) { bekle = setTimeout(() => { if (no === okumaNo) bitti(); }, 1100 + soru.length * 55); return; }
    const l = parcala(harf, soru), git = (i) => {
      if (no !== okumaNo) return; if (i >= l.length) return bitti();
      const u = new SpeechSynthesisUtterance(l[i][0]); u.voice = s; u.lang = 'tr-TR'; u.rate = i ? .92 : .8; u.pitch = 1;
      let gecti = false; u.onend = u.onerror = () => { if (gecti || no !== okumaNo) return; gecti = true; bekle = setTimeout(() => git(i + 1), i + 1 < l.length ? l[i][1] : 0); };
      BY._okunan = u; K.speak(u);
    };
    git(0);
  }
  const cal = (u) => new Promise((ok, red) => { calar.onended = ok; calar.onerror = () => red(new Error('çalınamadı')); calar.src = u; calar.play().catch(red); });
  async function kayitla(no, harf, soru, bitti) {
    let basladi = false;
    try {
      const [h, s] = await zamanli(Promise.all([indir(harfYolu(harf)), indir(soruYolu(soru))]), 2500);
      if (no !== okumaNo) return; await cal(h); basladi = true;
      await new Promise((ok) => { bekle = setTimeout(ok, 480); }); // kaydın kendi başı ve sonuyla birlikte 0,6 saniye
      if (no !== okumaNo) return; await cal(s); if (no === okumaNo) bitti();
    } catch (_) { if (no !== okumaNo) return; if (basladi) bitti(); else cihazla(no, harf, soru, bitti); }
  }
  return {
    baslat,
    dogru: () => { cam(587.3, 0); cam(880, .09); },
    seri: () => [587.3, 740, 880, 1174.7].forEach((f, i) => cam(f, i * .08)),
    yanlis: () => { ton(196, .32, 0, .2, 'triangle', 130); },
    pas: () => ton(440, .14, 0, .1, 'sine', 330),
    // iPhone sesli okumaya ancak bir dokunuş sırasında bir kez konuşulduysa sonradan da izin verir
    uyandir() {
      if (okumaKapali) return;
      if (K && !K.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; K.speak(u); }
      if (!acildi) { calar.src = SESSIZ; calar.play().then(() => { acildi = true; }, () => {}); }
    },
    coin: () => { ton(988, .1, 0, .12); ton(1318.5, .35, .08, .14); },
    kazan() {
      if (!c || !kasa || efektKapali) return; kasaSus();
      const g = c.createGain(); g.gain.value = 1.5; g.connect(ana); kasaCalan = c.createBufferSource(); kasaCalan.buffer = kasa; kasaCalan.connect(g); kasaCalan.start();
    },
    sec: () => { baslat(); ton(660, .07, 0, .07); },
    az: () => ton(988, .09, 0, .07),
    final: () => [293.7, 440, 587.3, 740, 880].forEach((f, i) => cam(f, i * .13, .14)),
    parcala,
    // Sıradaki sorunun sesini önceden indirir, böylece soru gelince beklenmez
    hazirla(harf, soru) { if (!okumaKapali && kayitVar) { indir(harfYolu(harf)).catch(() => {}); indir(soruYolu(soru)).catch(() => {}); } },
    // Okuma kapalıysa ya da okuyacak ses yoksa 0 döner, oyun okuma süresi kadar bekler. Yoksa okumanın en uzun süresini (ms) döner.
    oku(harf, soru, bitti) {
      const kayit = kayitVar && navigator.onLine !== false; if (okumaKapali || (!kayit && !ses())) return 0;
      this.sus(); const no = okumaNo; if (kayit) kayitla(no, harf, soru, bitti); else cihazla(no, harf, soru, bitti);
      return 7600 + soru.length * 140 + parcala(harf, soru).reduce((t, p) => t + p[1] + 400, 0);
    },
    sus() { kasaSus(); okumaNo++; clearTimeout(bekle); if (!calar.paused) calar.pause(); if (K && (K.speaking || K.pending)) K.cancel(); },
    get efektKapali() { return efektKapali; }, set efektKapali(v) { efektKapali = v; yaz('by_efekt_kapali', v); },
    get okumaKapali() { return okumaKapali; }, set okumaKapali(v) { okumaKapali = v; yaz('by_okuma_kapali', v); if (v) this.sus(); },
  };
})();

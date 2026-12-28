// ses.js — oyunun efektleri ve soruların sesli okunması. Efektler anlık üretilir, ses dosyası yüklenmez.
window.BY = window.BY || {};
BY.Ses = (function () {
  const oku = (k) => { try { return localStorage.getItem(k) === '1'; } catch (_) { return false; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (_) { /* gizli pencere */ } };
  let c = null, ana, efektKapali = oku('by_efekt_kapali'), okumaKapali = oku('by_okuma_kapali');
  const K = window.speechSynthesis;
  function baslat() { // ilk dokunuşta çağrılır, telefonlar sesi ancak o zaman açar
    const S = window.AudioContext || window.webkitAudioContext; if (!S) return;
    if (!c) { c = new S(); ana = c.createGain(); ana.gain.value = .5; ana.connect(c.destination); }
    if (c.state !== 'running') c.resume();
  }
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
  if (K) K.getVoices();
  return {
    baslat,
    dogru: () => { cam(587.3, 0); cam(880, .09); },
    seri: () => [587.3, 740, 880, 1174.7].forEach((f, i) => cam(f, i * .08)),
    yanlis: () => { ton(196, .32, 0, .2, 'triangle', 130); },
    pas: () => ton(440, .14, 0, .1, 'sine', 330),
    // iPhone sesli okumaya ancak bir dokunuş sırasında bir kez konuşulduysa sonradan da izin verir
    uyandir() { if (K && !okumaKapali && !K.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; K.speak(u); } },
    coin: () => { ton(988, .1, 0, .12); ton(1318.5, .35, .08, .14); },
    sec: () => { baslat(); ton(660, .07, 0, .07); },
    az: () => ton(988, .09, 0, .07),
    final: () => [293.7, 440, 587.3, 740, 880].forEach((f, i) => cam(f, i * .13, .14)),
    parcala,
    // Türkçe ses yoksa 0 döner, oyun okuma süresi kadar bekler. Varsa okumanın en uzun süresini (ms) döner.
    oku(harf, soru, bitti) {
      const s = okumaKapali ? null : ses(); if (!s) return 0;
      this.sus(); const no = okumaNo, l = parcala(harf, soru);
      const git = (i) => {
        if (no !== okumaNo) return; if (i >= l.length) return bitti();
        const u = new SpeechSynthesisUtterance(l[i][0]); u.voice = s; u.lang = 'tr-TR'; u.rate = i ? .92 : .8; u.pitch = 1;
        let gecti = false; u.onend = u.onerror = () => { if (gecti || no !== okumaNo) return; gecti = true; bekle = setTimeout(() => git(i + 1), i + 1 < l.length ? l[i][1] : 0); };
        BY._okunan = u; K.speak(u);
      };
      git(0); return 5000 + soru.length * 140 + l.reduce((t, p) => t + p[1] + 400, 0);
    },
    sus() { okumaNo++; clearTimeout(bekle); if (K && (K.speaking || K.pending)) K.cancel(); },
    get efektKapali() { return efektKapali; }, set efektKapali(v) { efektKapali = v; yaz('by_efekt_kapali', v); },
    get okumaKapali() { return okumaKapali; }, set okumaKapali(v) { okumaKapali = v; yaz('by_okuma_kapali', v); if (v) this.sus(); },
  };
})();

// oyun.js — Bilgi Yörüngesi: A'dan Z'ye 28 harf, 28 soru, 180 saniye.
// Soru okunurken süre durur; okuma bitince ya da oyuncu yazmaya başlayınca süre akar.
window.BY = window.BY || {};
(function () {
  // Oyun başka bir sitenin içine konursa sayfası BY.yer'i tanımlar:
  // kok: dosyaların klasörü, donus ve donusAd: başlangıç ekranındaki geri bağlantısı, davet: oda davetinin açacağı adres
  const YER = Object.assign({ kok: './', donus: '', donusAd: '', davet: '' }, BY.yer);
  const Ses = BY.Ses, $ = (id) => document.getElementById(id), sahne = $('sahne'), govde = document.body;
  const HARF = [...'ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ'], SURE = 180, PAS = 3;
  const KATEGORI = [['cografya', 'Coğrafya'], ['tarih', 'Tarih'], ['bilim', 'Bilim ve Doğa'], ['dil', 'Dil ve Edebiyat'], ['sanat', 'Sanat, Müzik ve Sinema'], ['spor', 'Spor ve Oyunlar'], ['teknoloji', 'Teknoloji ve İcatlar'], ['yasam', 'Yaşam ve Kültür']];
  // Taraftar soruları: Tümü'nde çıkmaz, yalnızca kulüp tek başına ya da Özel'de seçilince sorulur
  const KULUP = [['fenerbahce', 'Fenerbahçe'], ['galatasaray', 'Galatasaray'], ['besiktas', 'Beşiktaş'], ['trabzonspor', 'Trabzonspor']], HEPSI = [...KATEGORI, ...KULUP];
  const AD = Object.fromEntries([...HEPSI, ['tumu', 'Tümü'], ['ozel', 'Özel']]);
  const SEVIYE = ['Kolay', 'Orta', 'Zor', 'Çok zor'];
  // Puan: doğru 100 (seviyeyle çarpılır), yanlış −25, bilmiyorum −15, pas 0.
  // Üst üste doğrularda şu basamaklarda seri × 10 gelir. Tur bitince kalan saniye × 10 × doğru oranı eklenir.
  const CARPAN = [1, 1.25, 1.5, 2], DOGRU = 100, YANLIS = -25, GEC = -15, SANIYE = 10, TAM = 200, SERI = [3, 5, 7, 10, 14, 18, 23, 28];
  // Coin: tur sonunda toplam puanın COIN.oran kadarı kazanılır. İpucu her soruda bir kez, ek pas ve ek süre turda bir kez alınır. Satın alınan saniye puana eklenmez.
  const COIN = { ilk: 1000, oran: .05 }, FIYAT = { ipucu: 100, pas: 100, sure: 100 }, EK_SURE = 20;
  const buyut = (m) => m.normalize('NFC').toLocaleUpperCase('tr').replace(/\s+/g, ' ').trim();
  const kacis = (m) => m.replace(/[&<>"']/g, (h) => `&#${h.charCodeAt(0)};`);
  const al = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch (_) { return v; } };
  const koy = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* gizli pencere */ } };
  const ayar = Object.assign({ kat: 'tumu', ozel: ['cografya', 'bilim'], seviye: 0 }, al('by_ayar', {}));
  let coin = Math.max(0, +al('by_cuzdan', COIN.ilk) || 0);
  const coinEkle = (n) => { coin += n; koy('by_cuzdan', coin); };
  const duyur = (m) => { $('duyuru').textContent = m; };
  const sayi = (n) => Math.round(n).toLocaleString('tr');
  const eksi = (n) => (n < 0 ? '−' + sayi(-n) : '0');
  const simge = BY.resim.al;
  const IKON = {
    dur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 6v12M15.500 6v12"/></svg>',
    geri: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 5l-7 7 7 7"/></svg>',
    gonder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7"/></svg>',
    ev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7M6.500 9.500V20h11V9.500M10.500 20v-5h3v5"/></svg>',
    carpi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    ipucu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17c0-3-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5-3 8zM10 21h4"/></svg>',
  };
  const cerceve = self !== top, dokunmatik = matchMedia('(pointer: coarse)').matches; // cerceve: oyun başka bir sayfanın içinde açıldı
  const iphone = /iphone/i.test(navigator.userAgent)
  let O = null; // süren oyun
  const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches; // cihazda hareketi azalt açık

  // ---------------------------------------------------------------- görünüm ve efektler
  // Yalnızca transform ve opacity oynatılır, böylece telefonda yazmayı yavaşlatmaz
  function tema(k) {
    const t = HEPSI.some((x) => x[0] === k) ? k : ''; if ((govde.dataset.tema || '') === t) return;
    if (t) govde.dataset.tema = t; else delete govde.dataset.tema;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(govde).getPropertyValue('--gece').trim();
  }
  const ekle = (kok, sinif, renk, ms) => { const e = document.createElement('i'); e.className = sinif; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--r', renk); kok.appendChild(e); setTimeout(() => e.remove(), ms); return e; };
  function cevapEfekti(i, dogru, cok) {
    const h = sahne.querySelector('.halka'), b = h && h.querySelector(`.harf[data-i="${i}"]`); if (sakin || !b || !b.animate) return;
    const renk = dogru ? 'var(--yesil)' : 'var(--kirmizi)'; ekle(h, dogru ? 'dalga' : 'isi', renk, 700);
    if (!dogru) return b.animate([0, -5, 5, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320);
    for (let n = 0, son = cok ? 20 : 14; n < son; n++) {
      const p = ekle(h, 'parca', '', 850), a = n / son * Math.PI * 2, u = 48 + Math.random() * 46;
      p.style.cssText = `left:${b.style.left};top:${b.style.top};background:${['#3fc46b', '#ffd23f', '#fff8ea'][n % 3]}`;
      p.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * u}px, ${Math.sin(a) * u}px) rotate(${n * 80}deg) scale(.3)`, opacity: 0 }], { duration: 720, easing: 'cubic-bezier(.1, .7, .4, 1)', fill: 'forwards' });
    }
  }
  function konfeti(n) {
    if (sakin || !govde.animate) return; const k = document.createElement('div'); k.id = 'konfeti'; k.setAttribute('aria-hidden', 'true'); sahne.firstChild.appendChild(k);
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), x = (Math.random() - .5) * 160; p.style.cssText = `left:${Math.random() * 100}%;background:${BY.resim.renk[i % 8]}`; k.appendChild(p);
      p.animate([{ transform: 'none' }, { transform: `translate(${x}px, ${innerHeight + 60}px) rotate(${360 + Math.random() * 720}deg)` }], { duration: 1900 + Math.random() * 1500, delay: Math.random() * 700, easing: 'cubic-bezier(.3, .2, .7, .9)', fill: 'forwards' });
    }
    setTimeout(() => k.remove(), 4200);
  }
  // Sayı, eski değerinden yenisine sayarak çıkar
  function sayarak(e, bas, son, ms) {
    if (sakin || bas === son) { e.textContent = sayi(son); return; } const t0 = performance.now();
    const adim = (t) => { if (!e.isConnected) return; const x = Math.min(1, Math.max(0, (t - t0) / ms)); e.textContent = sayi(bas + (son - bas) * (1 - (1 - x) ** 3)); if (x < 1) requestAnimationFrame(adim); }; requestAnimationFrame(adim);
  }
  let yazilanPuan = 0;
  function puanYaz(p) { const e = $('puan'); if (!e || p === yazilanPuan) return; e.classList.remove('artti'); if (p > yazilanPuan) { void e.offsetWidth; e.classList.add('artti'); } sayarak(e, yazilanPuan, p, 350); yazilanPuan = p; }

  // ---------------------------------------------------------------- soru bankası
  // Satır: seviye|soru|cevap/başka doğru cevap
  const banka = {};
  BY.bilgi = (kat, metin) => {
    const l = banka[kat] || (banka[kat] = {});
    metin.trim().split('\n').forEach((s) => {
      const [sv, soru, cev, kim] = s.split('|'); if (!cev) return;
      const cevap = cev.split('/'), b = buyut(cevap[0])[0], harf = { Â: 'A', Î: 'İ', Û: 'U' }[b] || b, a = harf + sv;
      (l[a] || (l[a] = [])).push({ soru, cevap, harf, kat, sv: +sv, kisi: kim ? kim.split(',') : [] });
    });
  };
  const yukle = Promise.all(HEPSI.map(([k]) => new Promise((tamam, hata) => {
    const s = document.createElement('script'); s.src = `${YER.kok}sorular/${k}.js`; s.onload = tamam; s.onerror = hata; document.head.appendChild(s);
  }))).then(() => { BY.hazir = true; });
  yukle.catch(() => {});
  const karistir = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const iz = (m) => { let h = 5381; for (let i = 0; i < m.length; i++) h = ((h * 33) ^ m.charCodeAt(i)) >>> 0; return h.toString(36); };
  // Son çıkan sorular hatırlanır ve en sona atılır. Kategoriler sırayla gelir;
  // sıradaki kategoride o harf yoksa öbürüne, hiçbirinde yoksa en yakın seviyeye bakılır.
  function sec(katlar, sv) {
    const son = al('by_son', []), yer = new Map(son.map((x, i) => [x, i])), cevaplar = new Set(), kulup = katlar.every((k) => KULUP.some((x) => x[0] === k)); let sira = [];
    // Aynı kişi bir oyunda yalnızca bir kez sorulur: "Edin Dzeko" E'de çıktıysa "Dzeko" D'de çıkmaz
    const yok = new Set(), kisiler = new Set(), gecen = al('by_kisi', []), yakin = new Set(gecen.flat());
    // Kulüplerde "... ülkesi?" soruları bir oyunda en çok iki kez ve birbirinden uzak çıkar
    const ulkeMi = (x) => kulup && /ülke|millî takımı?\?$/.test(x.soru); let ulke = 0, sonUlke = -99, sirano = 0;
    const uygun = (x) => !cevaplar.has(x.cevap[0]) && !x.kisi.some((a) => kisiler.has(a)) && !(ulkeMi(x) && (ulke > 1 || sirano - sonUlke < 8));
    const al1 = (q) => { sira = sira.filter((x) => x !== q.kat); cevaplar.add(q.cevap[0]); q.kisi.forEach((a) => kisiler.add(a)); if (ulkeMi(q)) { ulke++; sonUlke = sirano; } return q; };
    const liste = HARF.map((harf, no) => {
      sirano = no;
      if (!sira.length) sira = karistir(katlar);
      // Kulüplerde soru havuzu daha küçük: o seviyede görülmemiş soru kalmadıysa tekrar etmeden önce komşu seviyelere bakılır.
      // Son üç oyunda geçen kişiler başka bir soruyla da gelmesin diye önce onlarsız denenir
      if (kulup) for (const ara of [yakin, yok]) for (const s of [sv, sv - 1, sv + 1, sv - 2, sv + 2]) for (const k of [...sira, ...karistir(katlar.filter((x) => !sira.includes(x)))]) {
        const q = karistir((banka[k][harf + s] || []).filter((x) => uygun(x) && !yer.has(iz(x.soru)) && !x.kisi.some((a) => ara.has(a))))[0];
        if (q) return al1(q);
      }
      for (const s of [0, -1, 1, -2, 2, -3, 3].map((d) => sv + d).filter((x) => x >= 0 && x < 4)) {
        const dolu = [...sira, ...karistir(katlar.filter((k) => !sira.includes(k)))].filter((k) => (banka[k][harf + s] || []).length);
        for (const k of dolu) {
          const eski = (q) => yer.get(iz(q.soru)) ?? -1;
          const q = karistir(banka[k][harf + s]).filter(uygun).sort((a, b) => eski(a) - eski(b))[0];
          if (!q || (eski(q) >= 0 && dolu.indexOf(k) < dolu.length - 1)) continue;
          return al1(q);
        }
      }
      return null;
    });
    const yeni = liste.filter(Boolean).map((q) => iz(q.soru)), kume = new Set(yeni);
    if (kisiler.size) koy('by_kisi', [...gecen, [...kisiler]].slice(-3));
    koy('by_son', [...son.filter((x) => !kume.has(x)), ...yeni].slice(-4000));
    return liste;
  }
  // Cevabın farklı yazılışları (ek, W ve V, kişi ve antlaşma adları) yazim.js'te
  const { sade, dogruMu } = BY.yazim;
  // Kutudaki hazır harfler: başta cevabın ilk harfi, ipucu alınınca ikinci harfi de (E-posta için "E-P").
  const hazirHarf = (q, n) => { const c = q.cevap[0]; let i = 0; while (i < c.length && n) if (/[\p{L}\p{N}]/u.test(c[i++])) n--; return c.slice(0, i); };
  // Oyuncu alışkanlıkla hazır harfleri yeniden yazarsa kutuda ikinci kez görünmezler, ama ne yazdığı o.yut'ta
  // durur: "Aachen" gibi cevaplarda o harf gerçekten ikinci harf olabilir, iki okuma da doğru sayılır.
  const esit = (a, b) => a === b || !!sade(a) && sade(a) === sade(b);
  function hazirYut(o, g) {
    const v = g.value;
    if (v && !o.once) {
      let k = v;
      if (o.yut && !o.kuyruk && k.length > o.yut.length && esit(k.slice(0, o.yut.length), o.yut)) k = k.slice(o.yut.length); // bazı Android klavyeleri silinen harfi geri getirir
      while (k && o.kuyruk) { const n = [...o.kuyruk].findIndex((h) => esit(h, k[0])); if (n < 0) break; o.yut += k[0]; k = k.slice(1); o.kuyruk = o.kuyruk.slice(n + 1); }
      if (k !== v) g.value = k;
    } else if (!v && o.once) { o.kuyruk = o.on; o.yut = ''; }
    o.once = g.value;
  }
  const okunus = (q, o, y) => [o.on + y, o.on + o.yut + y, hazirHarf(q, 1) + y, y];
  const tamam = (q, o, y) => !!(o.yut + y).trim() && okunus(q, o, y).some((m) => dogruMu(q, m));
  // Cevabın baştaki sözcükleri yazılmış, gerisi eksik: "Ankara Kalesi" için "Ankara"
  const eksik = (q, o, y) => okunus(q, o, y).some((m) => BY.yazim.eksik(q, m));

  // ---------------------------------------------------------------- giriş
  const EN_IYI = `by_en_iyi_${SURE}`; // süre değişirse eski puanlarla karşılaştırılmaz
  const enIyi = () => al(EN_IYI, {});
  const katlar = () => (ayar.kat === 'tumu' ? KATEGORI.map((x) => x[0]) : ayar.kat === 'ozel' ? ayar.ozel : [ayar.kat]);
  const anaEkranda = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let kur = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); kur = e; if (govde.dataset.ekran === 'giris') ekleYaz(); });
  function ekleYaz() {
    const e = $('ekle'); if (!e || BY.yer || cerceve || anaEkranda() || !/^http/.test(location.protocol)) return;
    if (kur) { e.innerHTML = '<button type="button" class="metin">Ana ekrana ekle</button>'; e.firstChild.onclick = () => { kur.prompt(); kur = null; e.textContent = ''; }; }
    else if (/iphone|ipad/i.test(navigator.userAgent)) e.textContent = 'Ana ekrana eklemek için Paylaş menüsünde “Ana Ekrana Ekle”ye dokun.';
  }
  const sesTuslari = () => `<div class="sesler"><label><input type="checkbox" data-s="okuma" ${Ses.okumaKapali ? '' : 'checked'}><span>Soruları sesli oku</span></label><label><input type="checkbox" data-s="efekt" ${Ses.efektKapali ? '' : 'checked'}><span>Ses efektleri</span></label><p class="ses-not">Seslendirme yapay zekâ ile üretildi.</p></div>`;
  const sesBagla = (kok) => kok.querySelectorAll('[data-s]').forEach((i) => { i.onchange = (e) => { e.stopPropagation(); Ses[i.dataset.s + 'Kapali'] = !i.checked; }; });
  // Çember: oyunda soruların durumunu, başlangıç sayfasında birkaç renkli harfi gösterir
  const aci = (i) => (i / HARF.length) * Math.PI * 2 - Math.PI / 2;
  const halka = (durum, ic = (h) => h) => `<svg class="yol" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="cam" cx=".5" cy=".18" r=".8"><stop offset="0"/><stop offset="1"/></radialGradient><linearGradient id="madalya" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset=".45" stop-color="#eeb54a"/><stop offset="1" stop-color="#b87a1e"/></linearGradient></defs><circle class="iz" cx="50" cy="50" r="42"/><circle class="s0" cx="50" cy="50" r="28.500"/><circle class="s1 kalan" cx="50" cy="50" r="28.500" pathLength="100"/><circle class="s2" cx="50" cy="50" r="26.2"/></svg>${HARF.map((h, i) => `<b class="harf ${durum[i] || ''}" data-i="${i}" style="--n:${i};left:${(50 + 42 * Math.cos(aci(i))).toFixed(2)}%;top:${(50 + 42 * Math.sin(aci(i))).toFixed(2)}%">${ic(h)}</b>`).join('')}`;
  let yeniSurum = false;
  const ekranAc = (ad) => { dur(); govde.dataset.ekran = ad; tema(ad === 'kategori' || ad === 'zorluk' ? ayar.kat : ''); if (ad !== 'giris') gecmis(); };
  // Telefonun geri hareketi bir önceki ekrana döndürür: başlangıç dışındaki her ekranda geçmişte bir adım tutulur
  const gecmis = () => { if (!cerceve && !(history.state && history.state.ic)) history.pushState({ ic: 1 }, ''); };
  const geriTusu = () => `<button type="button" class="by-dugme geri" aria-label="Geri">${IKON.geri}</button>`;

  // Açılış efekti: harfler A'dan Z'ye sırayla altın olur, hepsi birden parlar, madalya gibi bir tur dönerken zeminleri saydamlaşır,
  // altın çerçeve çizilir ve halkanın üstünden cam yansıması geçer. Süreler ms. Sayfa açılınca bir kez oynar, sonra hep bitmiş hali görünür
  let acildi = false;
  function acilisEfekti(h) {
    if (acildi || sakin || !h.animate) { h.classList.add('bitti'); return 0; }
    acildi = true;
    const BASLA = 750, ARA = 136, SURE = 368, PARLA = 672, DONUS = [688, 1024], KOYU = '#0e1c3a', ACIK = '#fff8ea', MAVI = '#eaf0fc';
    const tur = DONUS[0] + DONUS[1], yan = DONUS[0] + DONUS[1] / 2, hepsi = BASLA + (HARF.length - 1) * ARA + SURE, donus = hepsi + PARLA, son = donus + tur;
    const oynat = (e, kareler, delay, duration, ayar) => e.animate(kareler, { delay, duration, fill: 'both', ...ayar }), bul = (s) => h.querySelector(s);
    // Enine daralıp açılan daire kendi ekseninde dönüyor gibi görünür, harf hiç ters dönmez
    const madalya = [{ scale: '1 1', offset: 0, easing: 'ease-in' }, { scale: '.03 1', offset: DONUS[0] / 2 / tur, easing: 'ease-out' }, { scale: '1 1', offset: DONUS[0] / tur, easing: 'ease-in' }, { scale: '.03 1', offset: yan / tur, easing: 'ease-out' }, { scale: '1 1', offset: 1 }];
    h.querySelectorAll('.harf').forEach((b, i) => {
      const [taban, altin, yazi] = b.children, t = BASLA + i * ARA, tek = { fill: 'none' }, kalir = { fill: 'forwards' }, offset = [0, .2, .55, 1];
      oynat(b, [{ scale: 1, zIndex: 3, easing: 'cubic-bezier(.2, .9, .3, 1)' }, { scale: 1.5, zIndex: 3, offset: .25 }, { scale: 1.5, zIndex: 3, offset: .5, easing: 'ease-in-out' }, { scale: 1, zIndex: 3 }], t, SURE, tek);
      oynat(altin, { opacity: [0, 1, 1, 0], offset }, t, SURE, tek); oynat(yazi, { color: [MAVI, KOYU, KOYU, MAVI], offset }, t, SURE, tek);
      oynat(b, { scale: [1, 1.2, 1] }, hepsi, PARLA * .7, { fill: 'none', easing: 'ease-out' });
      oynat(altin, { opacity: [0, 1] }, hepsi, 90, kalir); oynat(yazi, { color: [MAVI, KOYU] }, hepsi, 90, kalir); oynat(taban, { opacity: [1, 0] }, hepsi + 100, 60, kalir);
      oynat(b, madalya, donus, tur, tek); oynat(altin, { opacity: [1, 0] }, donus + tur * .38, tur * .5, kalir);
      oynat(yazi, { color: [KOYU, ACIK], textShadow: ['0 0 0 transparent', '0 .05em .14em #0c1832'] }, donus + yan - 20, 40, kalir); // madalya tam yandan görünürken
      oynat(yazi, { scale: [1, 1.18] }, donus + yan, tur - yan, { fill: 'forwards', easing: 'ease-out' });
    });
    const cerceve = bul('.s1'), parilti = bul('.parilti'), dolas = son + 1500;
    oynat(cerceve, { strokeDasharray: ['0 100', '100 100'] }, donus + tur * .4, tur * .6, { easing: 'cubic-bezier(.5, 0, .3, 1)' }); oynat(cerceve, { opacity: [0, 1] }, donus + tur * .4, 60);
    oynat(bul('.cam-isik b'), { transform: ['translateX(-190%)', 'translateX(190%)'] }, son + 80, 1900, { easing: 'cubic-bezier(.3, .25, .6, .9)' });
    // Parıltı ilk turu hızlı atar, sonra sakin dönüşüne yavaşlar
    oynat(parilti, { opacity: [0, 1] }, dolas, 350); const d = oynat(parilti, { transform: ['rotate(0)', 'rotate(1turn)'] }, dolas, 7000, { iterations: Infinity });
    (function yavasla() {
      if (!h.isConnected) return;
      const t = d.currentTime - dolas, hiz = t < 0 ? 1 : 1 + 2.5 * Math.max(0, 1 - t / 7700) ** 2; if (t >= 0) d.playbackRate = hiz;
      if (t < 0 || hiz > 1) requestAnimationFrame(yavasla);
    })();
    return donus;
  }

  // 1. Başlangıç
  function giris() {
    if (yeniSurum) return location.reload();
    ekranAc('giris');
    sahne.innerHTML = `<div class="giris"><div class="halka acilis" aria-hidden="true">${halka({}, (h) => `<i class="taban"></i><i class="altin"></i><span>${h}</span>`)}<i class="parilti"></i>${BY.logo.madalyon()}<i class="cam-isik"><b></b></i></div><h1 class="marka" aria-label="Bilgi Yörüngesi">${BY.logo.tek()}</h1>${YER.donus ? `<a class="donus" href="${YER.donus}">${IKON.geri}<span>${YER.donusAd}</span></a>` : ''}
      <div class="kose"><p class="coin" aria-label="Toplam coin"><i></i><span id="coin-yaz">${sayi(coin)}</span></p><span id="hesap"></span></div>
      <div class="giris-alt"><p>A’dan Z’ye 28 harf, 28 soru, ${SURE} saniye. Çemberi yeşile boya!</p><button class="buyuk" type="button" id="basla">Başla</button>${sesTuslari()}<p class="ekle" id="ekle"></p></div></div>`;
    const ilk = !acildi, donus = acilisEfekti(sahne.querySelector('.halka')); BY.logo.madalyonBaslat(sahne.querySelector('.madalyon'), donus); if (ilk) BY.logo.tekBaslat(sahne.querySelector('.marka'));
    $('basla').onclick = () => (BY.odaAyar ? mod() : kategori()); sesBagla(sahne); ekleYaz(); if (BY.Hesap && BY.Hesap.acik) BY.Hesap.dugme($('hesap')); sahne.scrollTop = 0;
  }

  // hesap.js'in kullandığı kapı: cihazdaki ilerlemeyi okur ve yazar, kendi ekranını açar
  BY.ilerleme = {
    oku: () => ({ coin, enIyi: enIyi(), ad: al('by_ad', ''), avatar: al('by_avatar', '') }),
    yaz(v) { coinEkle(v.coin - coin); koy(EN_IYI, v.enIyi ? Object.fromEntries([...new Set([...Object.keys(enIyi()), ...Object.keys(v.enIyi)])].map((k) => [k, Math.max(enIyi()[k] || 0, v.enIyi[k] || 0)])) : {}); koy('by_ad', v.ad); if (v.avatar !== undefined) koy('by_avatar', v.avatar); if (O && $('coin')) haklar(); },
  };
  BY.arac = { avatarim: () => avatarim(), avatarResmi: (a, s) => avatarResmi(a, s), avatarDugme: () => avatarDugme(), avatarBagla: (f) => avatarBagla(f), sahne, ekranAc, geriTusu, geri: () => geri(), kacis, sayi, coinYaz: () => { if ($('coin-yaz')) $('coin-yaz').textContent = sayi(coin); } };

  // 2. Kategori: dokunmak yalnızca seçer, İlerle ile geçilir. Özel'de birkaç kategori işaretlenir.
  const kartSec = (b) => sahne.querySelectorAll('.kart').forEach((x) => x.setAttribute('aria-checked', x === b));
  const secimAlt = (ad) => `<div class="secim-alt"><button type="button" class="buyuk" id="ilerle">${ad}</button></div>`;
  function kategori(e, ozel = false) {
    ekranAc('kategori');
    const kart = (k, ad, not) => `<button type="button" class="kart" data-k="${k}" role="${ozel ? 'checkbox' : 'radio'}" aria-checked="${ozel ? ayar.ozel.includes(k) : ayar.kat === k}"><span><b>${ad}</b>${not ? `<i>${not}</i>` : ''}</span>${simge(k)}</button>`;
    sahne.innerHTML = `<div class="secim"><header>${geriTusu()}<h1>${ozel ? 'Kendi karışımın' : 'Kategori seç'}</h1></header>
      <div class="kartlar ${ozel ? 'coklu' : ''}" role="${ozel ? 'group' : 'radiogroup'}">${ozel ? '' : kart('tumu', 'Tümü', '8 kategori karışık')}${KATEGORI.map(([k, ad]) => kart(k, ad)).join('')}${ozel ? '' : kart('ozel', 'Özel', 'Kendi karışımını yap')}<h2 class="ayrac">Taraftar köşesi${ozel ? '' : '<small>Tümü’nde sorulmaz</small>'}</h2>${KULUP.map(([k, ad]) => kart(k, ad)).join('')}</div>${secimAlt('İlerle')}</div>`;
    sahne.scrollTop = 0; sahne.querySelector('.geri').onclick = geri;
    const ileri = $('ilerle'); ileri.disabled = ozel && !ayar.ozel.length;
    ileri.onclick = () => (!ozel && ayar.kat === 'ozel' ? kategori(null, true) : zorluk());
    sahne.querySelectorAll('.kart').forEach((b) => { b.onclick = () => {
      const k = b.dataset.k;
      if (ozel) { const vardi = ayar.ozel.includes(k); ayar.ozel = vardi ? ayar.ozel.filter((x) => x !== k) : [...ayar.ozel, k]; b.setAttribute('aria-checked', !vardi); ileri.disabled = !ayar.ozel.length; } else { ayar.kat = k; kartSec(b); tema(k); } Ses.sec();
      koy('by_ayar', ayar);
    }; });
  }

  // 3. Zorluk
  function zorluk() {
    ekranAc('zorluk'); const en = enIyi();
    sahne.innerHTML = `<div class="secim"><header>${geriTusu()}<div><h1>Zorluk seç</h1><p>${ayar.kat === 'ozel' ? ayar.ozel.map((k) => AD[k]).join(', ') : ayar.kat === 'tumu' ? 'Tüm kategoriler' : AD[ayar.kat]}</p></div></header>
      <div class="kartlar seviyeler" role="radiogroup">${SEVIYE.map((s, i) => { const p = en[`${ayar.kat}|${i}`]; return `<button type="button" class="kart" data-s="${i}" role="radio" aria-checked="${ayar.seviye === i}">${BY.resim.kadran(i)}<span><b>${s}</b><i>Doğru cevap ${sayi(DOGRU * CARPAN[i])} puan${p ? `, en iyin ${sayi(p)}` : ''}</i></span></button>`; }).join('')}</div>${secimAlt(!odada ? 'Oyna' : BY.Oda.acik ? 'Tamam' : 'Odayı kur')}</div>`;
    sahne.scrollTop = 0; sahne.querySelector('.geri').onclick = geri; $('ilerle').onclick = () => (!odada ? basla() : odaKur());
    sahne.querySelectorAll('.kart').forEach((b) => { b.onclick = () => { ayar.seviye = +b.dataset.s; koy('by_ayar', ayar); kartSec(b); Ses.sec(); }; });
  }
  function geri() {
    const e = govde.dataset.ekran;
    if (O) durakla();
    else if (e === 'lobi' || e === 'sonuc' && BY.Oda.acik) odadanCik();
    else if (e === 'zorluk') kategori(null, ayar.kat === 'ozel');
    else if (e === 'kategori' && sahne.querySelector('.coklu')) kategori();
    else if (e === 'kategori' && odada) { if (BY.Oda.acik) lobi(); else arkadas(); }
    else if (e === 'kategori' && BY.odaAyar) mod();
    else if (e === 'sonuc') kategori();
    else if (e === 'arkadas') mod();
    else giris();
  }

  // ---------------------------------------------------------------- arkadaşlarla oyun
  // odada: seçim ekranları oda için açıldı. V: odanın son hali. benimTur: bu telefonda oynanan son tur.
  let odada = false, V = null, benimTur = 0;
  const katYazi = () => (ayar.kat === 'ozel' ? katlar().join(',') : ayar.kat);
  const katAdi = (k) => k.split(',').map((x) => AD[x]).filter(Boolean).join(', ') || AD.tumu;
  function mod() {
    odada = false; ekranAc('mod');
    sahne.innerHTML = `<div class="secim"><header>${geriTusu()}<h1>Nasıl oynayacaksın?</h1></header><div class="kartlar modlar">
      <button type="button" class="kart" id="tek"><span><b>Tek oyna</b><i>Kendi rekorunu kır</i></span>${simge('tek')}</button><button type="button" class="kart" id="cok"><span><b>Arkadaşlarınla oyna</b><i>Aynı sorular, aynı anda</i></span>${simge('cok')}</button></div></div>`;
    sahne.querySelector('.geri').onclick = geri; $('tek').onclick = () => kategori(); $('cok').onclick = () => arkadas();
  }
  const HATA = { yok: 'Bu kodla açık bir oda bulamadım. Kodu kontrol et.', dolu: 'Bu oda dolu, en çok 10 kişi oynayabilir.' };
  const hataYaz = (m) => { const e = $('oda-not'); if (e) e.textContent = m; };
  const CEVRIMDISI = 'İnternet bağlantın yok. Arkadaşlarınla oynamak için internet gerekir, Tek oyna internetsiz de çalışır.';
  const odaHatasi = (e) => hataYaz(HATA[e.message] || !navigator.onLine && CEVRIMDISI || 'Odaya bağlanamadım. İnternetini kontrol edip tekrar dene.');
  // Avatar: ilk gereken yerde rastgele biri verilir, oyuncu dilediği zaman değiştirir
  const avatarim = () => { let a = al('by_avatar', ''); if (!BY.avatar.al(a)) { a = BY.avatar.liste[Math.floor(Math.random() * BY.avatar.liste.length)]; koy('by_avatar', a); } return a; };
  const avatarResmi = (a, sinif) => `<img class="${sinif}" src="${BY.avatar.al(a)}" alt="" draggable="false">`;
  const avatarDugme = () => `<button type="button" class="avatar-sec" id="avatar" aria-label="Avatarını değiştir, şu an ${BY.avatar.ad(avatarim())}">${avatarResmi(avatarim(), 'avatar')}<span>Değiştir</span></button>`;
  function avatarBagla(secildi) {
    $('avatar').onclick = () => {
      const p = document.createElement('div'), simdi = avatarim(); p.className = 'perde avatarlar'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', 'Avatarını seç');
      p.innerHTML = `<div><header><h2>Avatarını seç</h2><button type="button" class="by-dugme" aria-label="Kapat">${IKON.carpi}</button></header><div class="avatar-liste">${BY.avatar.liste.map((a) => `<button type="button" data-a="${a}" aria-label="${BY.avatar.ad(a)}" aria-pressed="${a === simdi}">${avatarResmi(a, 'avatar')}</button>`).join('')}</div></div>`;
      sahne.appendChild(p); const kapat = () => { p.remove(); if ($('avatar')) $('avatar').focus(); }; p.querySelector('.by-dugme').onclick = kapat; p.onkeydown = (e) => { if (e.key === 'Escape') kapat(); };
      p.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { koy('by_avatar', b.dataset.a); Ses.sec(); $('avatar').outerHTML = avatarDugme(); avatarBagla(secildi); kapat(); if (secildi) secildi(); }; });
      const s = p.querySelector('[aria-pressed=true]'), l = s.parentNode; l.scrollTop = s.offsetTop - (l.clientHeight - s.offsetHeight) / 2; s.focus({ preventScroll: true });
    };
  }
  const adim = () => al('by_ad', '') || (BY.Hesap && BY.Hesap.acik ? BY.Hesap.ad() : '');
  function arkadas(not = '', kod = '') {
    if (!not && !navigator.onLine) not = CEVRIMDISI;
    odada = false; ekranAc('arkadas');
    sahne.innerHTML = `<div class="secim arkadas"><header>${geriTusu()}<h1>Arkadaşlarınla oyna</h1></header>
      <div class="kimlik">${avatarDugme()}<label class="alan"><span>Adın</span><input id="ad" type="text" maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false" value="${kacis(adim())}"></label></div>
      <div class="oda-kutu"><label class="alan"><span>Oda kodu</span><input id="kod" type="text" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="5 rakam" value="${kacis(kod)}"></label><button type="button" class="buyuk" id="katil">Odaya katıl</button></div>
      <p class="ya-da">ya da</p><button type="button" class="ikinci" id="kur">Yeni oda kur</button><p class="oda-not" id="oda-not" role="status">${kacis(not)}</p></div>`;
    sahne.scrollTop = 0; sahne.querySelector('.geri').onclick = geri;
    const adAl = () => { const a = $('ad').value.replace(/\s+/g, ' ').trim(); if (!a) { hataYaz('Önce adını yaz, arkadaşların seni böyle görecek.'); $('ad').focus(); return ''; } koy('by_ad', a); return a; };
    const katil = async () => {
      const a = adAl(), k = $('kod').value.replace(/\D/g, ''), b = $('katil'); if (!a || b.disabled) return; if (!navigator.onLine) return hataYaz(CEVRIMDISI);
      if (k.length !== 5) { hataYaz('Oda kodu 5 rakamdan oluşur.'); $('kod').focus(); return; }
      Ses.baslat(); Ses.uyandir(); b.disabled = $('kur').disabled = true; hataYaz('Odaya bağlanıyorum.');
      V = null; benimTur = 0; let ilk = null; const bekleyen = [];
      try { benimTur = await BY.Oda.katil(k, a, (v) => (ilk === null ? bekleyen.push(v) : odaGeldi(v)), avatarim()); ilk = true; if (bekleyen.length) odaGeldi(bekleyen.pop()); } catch (e) { odaHatasi(e); if ($('katil')) $('katil').disabled = $('kur').disabled = false; }
    };
    avatarBagla(); $('katil').onclick = katil; $('kur').onclick = () => { if (!navigator.onLine) return hataYaz(CEVRIMDISI); if (adAl()) { odada = true; kategori(); } };
    $('kod').oninput = () => { $('kod').value = $('kod').value.replace(/\D/g, ''); }; $('kod').onkeydown = $('ad').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); if (e.target.id === 'kod') katil(); else $('kod').focus(); } };
  }
  async function odaKur() {
    const b = $('ilerle'), oyun = { kat: katYazi(), sv: ayar.seviye }; if (b.disabled) return;
    Ses.baslat(); Ses.uyandir();
    if (BY.Oda.acik) { BY.Oda.ayarla(oyun); return lobi(); }
    b.disabled = true; b.textContent = 'Oda kuruluyor'; V = null; benimTur = 0;
    try { await BY.Oda.kur(adim(), oyun, odaGeldi, avatarim()); } catch (e) { arkadas(); odaHatasi(e); }
  }
  // Odadaki her değişiklikte çağrılır; null, odanın kapandığını bildirir
  function odaGeldi(v) {
    if (!v) { V = null; odada = false; return arkadas('Oda kapandı.'); }
    const ilk = !V; V = v; odada = v.kurucuyum; const e = govde.dataset.ekran;
    if (v.oyun.durum === 'oyun' && v.oyun.tur > benimTur) return odaTuru();
    // Bağlı herkes bitirince kurucunun telefonu turu kapatır
    if (v.kurucuyum && v.oyun.durum === 'oyun' && v.oyuncular.every((p) => !p.bagli || p.tur === v.oyun.tur && p.bitti)) BY.Oda.ayarla({ durum: 'bekliyor' });
    if (ilk || e === 'lobi') return lobi();
    if (e === 'sonuc') odaKarne(); else if (O) rakipler();
  }
  const siraliPuan = () => (V ? V.oyuncular.filter((p) => p.tur === V.oyun.tur) : []).sort((a, b) => b.puan - a.puan || a.zaman - b.zaman);
  const pulRengi = (p) => BY.resim.renk[Math.max(0, V.oyuncular.findIndex((x) => x.id === p.id)) % 10]; // odaya giriş sırasına göre
  const oyuncuSatir = (p, sag) => `<li class="${p.ben ? 'ben' : ''} ${p.bagli ? '' : 'kopuk'}">${BY.avatar.al(p.avatar) ? avatarResmi(p.avatar, 'pul') : `<i class="pul" style="--r:${pulRengi(p)}" aria-hidden="true">${kacis(buyut([...p.ad.trim()][0] || '?'))}</i>`}<b>${kacis(p.ad)}${p.ben ? ' (sen)' : ''}</b><span>${sag}</span></li>`;
  function lobi() {
    const yeni = govde.dataset.ekran !== 'lobi'; if (yeni) ekranAc('lobi');
    const v = V, suruyor = v.oyun.durum === 'oyun', adres = YER.davet || (/^http/.test(location.protocol) ? location.origin + location.pathname : ''), link = adres && `${adres}?oda=${v.kod}`;
    if (yeni) {
      sahne.innerHTML = `<div class="secim lobi"><header>${geriTusu()}<div><h1>Oda</h1><p id="oda-ayar"></p></div></header><div class="halka acilis"><i class="gezen"></i>${halka({})}<div class="orta"><span>oda kodu</span><strong>${v.kod}</strong></div></div>
        ${link ? '<button type="button" class="ikinci" id="davet">Arkadaşlarını davet et</button>' : ''}<ul class="oyuncular" id="oyuncular"></ul><p class="oda-not" id="oda-not" role="status"></p>${v.kurucuyum ? secimAlt('Oyunu başlat') : ''}</div>`;
      sahne.scrollTop = 0; sahne.querySelector('.geri').onclick = geri;
      if (v.kurucuyum) $('ilerle').onclick = odaBasla;
      if ($('davet')) $('davet').onclick = async () => {
        const url = $('davet').dataset.link, metin = `Bilgi Yörüngesi oynayalım! Oda kodu: ${V.kod}`;
        try { if (navigator.share) await navigator.share({ text: metin, url }); else { await navigator.clipboard.writeText(`${metin}\n${url}`); hataYaz('Davet kopyalandı, istediğin yere yapıştır.'); } } catch (e) { if (e.name !== 'AbortError') hataYaz(`Bağlantı: ${url}`); }
      };
    }
    if ($('davet')) $('davet').dataset.link = link;
    tema(v.oyun.kat); $('oda-ayar').textContent = `${katAdi(v.oyun.kat)}, ${(SEVIYE[v.oyun.sv] || '').toLocaleLowerCase('tr')}`;
    sahne.querySelectorAll('.lobi .harf').forEach((b, i) => { b.className = `harf ${i < v.oyuncular.length ? 'dogru' : ''}`; });
    $('oyuncular').innerHTML = v.oyuncular.map((p) => oyuncuSatir(p, !p.bagli ? 'bağlantısı koptu' : p.kurucu ? 'kurucu' : 'hazır')).join('');
    if (!v.kurucuyum) hataYaz(suruyor ? 'Tur sürüyor, bitince yenisine katılırsın.' : 'Kurucu başlatınca oyun açılır.'); else hataYaz(v.oyuncular.length < 2 ? 'Kodu arkadaşlarına gönder, katılanlar burada görünür.' : '');
  }
  function odaBasla() {
    if (!V || !V.kurucuyum || V.oyun.durum === 'oyun') return;
    Ses.baslat(); Ses.uyandir();
    yukle.then(() => { const l = sec(V.oyun.kat === 'tumu' ? KATEGORI.map((x) => x[0]) : V.oyun.kat.split(',').filter((k) => banka[k]), V.oyun.sv); BY.Oda.ayarla({ durum: 'oyun', tur: V.oyun.tur + 1, sorular: JSON.stringify(l.map((q) => q && [q.soru, q.cevap, q.kat, q.sv])) }); }, () => hataYaz('Sorular yüklenemedi. Sayfayı yenileyip tekrar dene.'));
  }
  // Sorular odadan gelir, böylece herkes aynı soruları görür
  function odaSorulari() {
    let l = []; try { l = JSON.parse(V.oyun.sorular); } catch (_) { /* boş tur */ }
    return HARF.map((harf, i) => { const q = Array.isArray(l) && l[i]; return q && typeof q[0] === 'string' && Array.isArray(q[1]) && q[1].length && q[1].every((c) => typeof c === 'string' && c) && banka[q[2]] ? { soru: q[0], cevap: q[1], kat: q[2], sv: +q[3] || 0, harf } : null; });
  }
  function odaTuru() {
    benimTur = V.oyun.tur; const oyun = V.oyun;
    BY.Oda.bildir({ tur: benimTur, puan: 0, dogru: 0, harf: 0, bitti: false });
    tur(oyun.sv, oyun.kat.includes(',') ? 'ozel' : oyun.kat, () => odaSorulari(), true);
  }
  // Geri sayım: iPhone klavyeyi yalnızca dokunuşla açtığı için o sırada ekrana dokunmak yazı kutusunu açar
  function geriSay(o, bitti) {
    const p = document.createElement('div'); let n = 3; p.className = 'geri-say'; p.innerHTML = `<div><strong>3</strong>${dokunmatik ? '<p>Klavyeyi açmak için ekrana dokun</p>' : ''}</div>`; sahne.appendChild(p);
    p.onmousedown = (e) => e.preventDefault(); p.onclick = () => { Ses.baslat(); Ses.uyandir(); odak(); p.classList.add('dokundu'); };
    Ses.az(); o.sayac = setInterval(() => { if (O !== o) return clearInterval(o.sayac); if (--n) { const s = p.querySelector('strong'); s.textContent = n; s.classList.remove('at'); void s.offsetWidth; s.classList.add('at'); Ses.az(); return; } clearInterval(o.sayac); p.remove(); bitti(); }, 1000);
  }
  function rakipler() {
    if (!V || !O || !O.oda) return; const l = siraliPuan(), b = l.findIndex((p) => p.ben) + 1;
    if ($('sira')) $('sira').textContent = b && l.length > 1 ? `${b}. sıra` : '';
    if ($('rakipler')) $('rakipler').innerHTML = l.map((p) => oyuncuSatir(p, p.bitti ? `${sayi(p.puan)} bitti` : sayi(p.puan))).join('');
  }
  const odaBildir = (o, ek = {}) => { if (o.oda) BY.Oda.bildir({ puan: Math.max(0, Math.round(o.puan)), dogru: o.durum.filter((x) => x === 'dogru').length, harf: o.durum.filter((x) => x === 'dogru' || x === 'yanlis').length, ...ek }); };
  function odaKarne() {
    const e = $('oda-karne'); if (!e || !V) return; const l = siraliPuan(), oynayan = l.filter((p) => p.bagli && !p.bitti).length, ben = l.findIndex((p) => p.ben);
    e.innerHTML = `<h3>${oynayan ? `${oynayan} kişi hâlâ oynuyor` : l.length > 1 && ben === 0 ? 'Odanın birincisi sensin!' : l.length > 1 ? `Birinci ${kacis(l[0].ad)}` : 'Oda sıralaması'}</h3><ol class="oyuncular">${l.map((p) => oyuncuSatir(p, `${sayi(p.puan)}${p.bitti ? '' : p.bagli ? ' oynuyor' : ' koptu'}`)).join('')}</ol>`;
    const y = $('yine'); if (V.kurucuyum) { y.disabled = V.oyun.durum === 'oyun'; y.textContent = y.disabled ? 'Bekleniyor' : 'Yeni tur'; }
  }
  // nereye: çıkınca açılacak ekran. Yeni sürüm bekliyorsa ana sayfa kendini yeniler, bu yüzden önce odanın kapanması beklenir
  function odadanCik(nereye = arkadas) {
    const cik = () => { const k = V && V.kurucuyum; V = null; odada = false; const c = BY.Oda.cik(k); if (nereye === giris && yeniSurum) Promise.resolve(c).finally(giris); else nereye(); };
    if (!V || !V.kurucuyum || V.oyuncular.length < 2 || sahne.querySelector('.perde')) { if (!sahne.querySelector('.perde')) cik(); return; }
    const p = document.createElement('div'); p.className = 'perde'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
    p.innerHTML = '<div><h2>Oda kapansın mı?</h2><p>Odayı sen kurdun. Çıkarsan herkes için kapanır.</p><button type="button" class="buyuk">Odada kal</button><button type="button" class="ikinci">Odayı kapat</button></div>';
    sahne.appendChild(p); p.querySelector('.buyuk').onclick = () => p.remove(); p.querySelector('.ikinci').onclick = cik; p.querySelector('.buyuk').focus();
  }

  // ---------------------------------------------------------------- oyun
  function basla() {
    if (ayar.kat === 'ozel' && !ayar.ozel.length) return kategori();
    Ses.baslat(); Ses.uyandir(); tur(ayar.seviye, ayar.kat, () => sec(katlar(), ayar.seviye), false);
  }
  function tur(seviye, kat, sorulari, oda) {
    dur();
    const o = O = { sorular: HARF.map(() => null), durum: HARF.map(() => ''), i: -1, tur: 1, pas: PAS, kalan: SURE * 1000, puan: 0, seri: 0, seriP: 0, arti: 0, yanlis: 0, bilmem: 0, seviye, kat, oda, akiyor: false, son: 0, no: 0, alinan: {}, ipuclu: {}, coin: 0, on: '', kuyruk: '', yut: '', once: '' };
    govde.dataset.ekran = 'oyun'; yazilanPuan = 0; tema(kat); ciz(); gecmis(); rakipler();
    const git = () => { if (O !== o) return; o.sorular = sorulari(); o.durum = o.sorular.map((q) => (q ? '' : 'yok')); siradaki(); o.kare = requestAnimationFrame(akis); };
    const hazir = () => yukle.then(git, () => { if (O === o) $('soru').querySelector('h2').textContent = 'Sorular yüklenemedi. Sayfayı yenileyip tekrar dene.'; });
    if (oda) geriSay(o, hazir); else if (BY.hazir) git(); else hazir();
  }
  // Telefon, klavyeyi ancak dokunuşla aynı anda odak verilirse açar; bu yüzden yazı kutusu sorulardan önce çizilir.
  function ciz() {
    sahne.innerHTML = `<div class="oyun">
      <div class="ust"><button type="button" class="by-dugme" id="durak" aria-label="Duraklat">${IKON.dur}</button><span class="puan"><b id="puan">0</b> puan<span class="coin"><i></i><span id="coin">${sayi(coin)}</span></span><span class="sira" id="sira"></span></span></div>
      <div class="halka acilis">${halka(O.durum)}<div class="orta"><strong class="sn" role="timer">${SURE}</strong><span>saniye</span></div></div>
      <section class="soru" id="soru"><div class="ic"><b class="bas-harf"></b><span class="sn kucuk" aria-hidden="true">${SURE}</span><p class="kat"></p><p class="not"></p><h2></h2></div>
        <form class="yaz" autocomplete="off"><div class="bekle"><i></i><i></i><i></i><span></span></div><span class="on" id="on" aria-hidden="true"></span><input id="cevap" type="text" aria-label="Cevabını yaz" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="send" maxlength="40"><button type="button" class="gonder" aria-label="Cevabı gönder">${IKON.gonder}</button></form>
        <div class="gucler"><button type="button" class="guc" id="ipucu"><span class="guc-ad">${IKON.ipucu}<em>İpucu</em></span><small></small></button><button type="button" class="guc" id="eksure"><span class="guc-ad">+${EK_SURE}<em>sn</em></span><small></small></button></div></section>
      <div class="tuslar"><div class="tus"><span class="hak" aria-hidden="true"><i></i><i></i><i></i></span><button type="button" id="pas">Pas</button></div><div class="tus"><button type="button" id="bilmem" aria-label="Bilmiyorum" title="Bilmiyorum">${IKON.carpi}</button></div></div>${O.oda ? '<ul class="rakipler oyuncular" id="rakipler" aria-label="Oda sıralaması"></ul>' : ''}</div>`;
    if (!dokunmatik) sahne.firstElementChild.onmousedown = (e) => { if (!e.target.closest('input, button, a')) { e.preventDefault(); if (!$('cevap').disabled) odak(); } }; // bilgisayarda boş yere tıklamak yazı kutusundan çıkarmasın
    sahne.querySelectorAll('.tuslar, .gonder, .gucler').forEach((e) => { e.onpointerdown = e.onmousedown = (x) => x.preventDefault(); }); // odak kutuda kalsın
    $('durak').onclick = durakla; $('ipucu').onclick = ipucuAl; $('eksure').onclick = sureAl;
    boyut(); odak();
  }
  // ---- coin ile alınan haklar
  const alinir = (k) => O && O.i >= 0 && !O.kilit && !O.durdu && !O.alinan[k] && coin >= FIYAT[k];
  const pasAlinir = () => O.tur === 1 && !O.pas && alinir('pas');
  function hakAl(k) { O.alinan[k] = true; coinEkle(-FIYAT[k]); Ses.coin(); odak(); haklar(); }
  function haklar() {
    const o = O; yaz('#coin', sayi(coin));
    for (const [id, k, ad] of [['ipucu', 'ipucu', 'İpucu, ikinci harfi yaz'], ['eksure', 'sure', `${EK_SURE} saniye ekle`]]) {
      const b = $(id); b.setAttribute('aria-disabled', !alinir(k)); b.classList.toggle('alindi', !!o.alinan[k]);
      b.lastElementChild.innerHTML = o.alinan[k] ? 'alındı' : `<i></i>${FIYAT[k]}`; b.setAttribute('aria-label', `${ad}, ${o.alinan[k] ? 'alındı' : `${FIYAT[k]} coin`}`);
    }
    const p = $('pas'), satilik = pasAlinir(); p.classList.toggle('satilik', satilik);
    p.innerHTML = satilik ? `<span>+1</span><small><i></i>${FIYAT.pas}</small>` : 'Pas';
    p.disabled = !!o.kilit || !satilik && (o.tur === 2 || !o.pas); p.setAttribute('aria-label', satilik ? `Bir pas hakkı al, ${FIYAT.pas} coin` : `Pas, ${o.pas} hak kaldı`);
    sahne.querySelectorAll('.hak i').forEach((x, n) => { x.className = n < o.pas ? 'var' : ''; });
  }
  function onYaz(m) { O.on = O.kuyruk = m; O.yut = ''; O.once = $('cevap').value; $('on').textContent = buyut(m) + (/\s$/.test(m) ? ' ' : ''); onOlc(); }
  // Hazır harflerin genişliği ölçülür, oyuncunun yazısı hemen yanından başlar
  function onOlc() { const e = $('on'); if (e) e.parentNode.style.setProperty('--on', `${Math.ceil(e.getBoundingClientRect().width)}px`); }
  function ipucuAl() {
    const o = O; if (!alinir('ipucu')) return odak();
    const q = o.sorular[o.i], g = $('cevap'), ilk = o.on, iki = hazirHarf(q, 2); o.ac(); o.ipuclu[o.i] = true; hakAl('ipucu');
    // Kutuda yazılı olan korunur; yalnızca artık hazır gelen harfler iki kez görünmesin diye baştan düşülür
    for (const on of [iki, iki.slice(ilk.length)]) { const b = g.value.slice(0, on.length); if (on && sade(b) === sade(on)) { g.value = g.value.slice(on.length); break; } }
    onYaz(iki); duyur(`İkinci harf ${buyut(iki.slice(-1))}`);
    if (dogruMu(q, iki + g.value)) sonuc(true);
  }
  function sureAl() { const o = O; if (!alinir('sure')) return odak(); o.kalan += EK_SURE * 1000; o.ekSure = EK_SURE; hakAl('sure'); duyur(`${EK_SURE} saniye eklendi`); }
  const odak = () => { $('cevap').focus({ preventScroll: true }); };
  const yaz = (s, m) => sahne.querySelectorAll(s).forEach((e) => { e.textContent = m; });
  const boya = (i) => { const b = sahne.querySelector(`.harf[data-i="${i}"]`); if (b) b.className = `harf ${O.durum[i]}${i === O.i ? ' simdi' : ''}`; };
  // Halka her düzende bütün görünür; klavye açılınca kalan yüksekliğe sığacak kadar küçülür.
  // Oyun bir çerçevenin içindeyken klavyenin yüksekliği okunamaz, iPhone tarayıcıları da onu geç ya da eksik bildirir. Orada yaklaşık payı düşülür.
  let tamBoy = 0, tamEn = 0;
  function boyut() {
    const v = window.visualViewport, yakin = v && v.scale > 1.05, w = innerWidth, k = document.documentElement.style; let h = Math.round(v && !yakin ? v.height : innerHeight);
    if (w !== tamEn) { tamEn = w; tamBoy = 0; } tamBoy = Math.max(tamBoy, h);
    if ((cerceve && dokunmatik || iphone) && w < 500 && (iphone || tamBoy - h < 120) && document.activeElement === $('cevap')) {
      const ekran = screen.height || h + 150, klavye = ekran >= 780 ? 380 : 304, ust = Math.min(105, Math.max(0, ekran - h));
      h = Math.min(h, Math.max(290, ekran - klavye - ust));
    }
    k.setProperty('--yuk', `${h}px`); k.setProperty('--kay', `${Math.round(v && !yakin ? v.offsetTop : 0)}px`);
    govde.dataset.duzen = w < 560 || w <= h ? 'dik' : h < 560 ? 'yan' : 'genis'; govde.classList.toggle('dar', govde.dataset.duzen === 'dik' ? w < 560 : h < 260); onOlc();
  }
  const sonra = (o, f, ms) => { clearTimeout(o.bekle); o.is = f; o.bekle = setTimeout(() => { o.is = null; f(); }, ms); };
  function siradaki() {
    const o = O, eski = o.i; o.akiyor = false; o.no++;
    const uygun = (x) => (o.tur === 1 ? o.durum[x] === '' : o.durum[x] === 'pas');
    let i = o.i + 1; while (i < HARF.length && !uygun(i)) i++;
    if (i >= HARF.length) { if (o.tur === 1 && o.durum.includes('pas')) { o.tur = 2; o.i = -1; if (eski >= 0) boya(eski); return siradaki(); } return bitir(); }
    o.i = i; if (eski >= 0) boya(eski); boya(i);
    const q = o.sorular[i], no = o.no, h = HARF[i], s = $('soru'), g = $('cevap'); tema(q.kat);
    s.className = 'soru okunuyor';
    s.querySelector('.bas-harf').textContent = h; s.querySelector('.kat').innerHTML = `${simge(q.kat)}${AD[q.kat]}`;
    s.querySelector('h2').textContent = q.soru; s.querySelector('h2').className = q.soru.length > 60 ? 'uzun' : q.soru.length > 34 ? 'orta-boy' : ''; s.querySelector('.not').textContent = '';
    puanYaz(Math.max(0, o.puan));
    $('bilmem').disabled = false; g.value = ''; o.alinan.ipucu = !!o.ipuclu[i]; onYaz(hazirHarf(q, o.ipuclu[i] ? 2 : 1)); haklar();
    g.setAttribute('aria-label', `Cevabını yaz, ilk harfi ${h}`);
    const ac = () => { if (O !== o || o.no !== no || o.akiyor || o.kilit || o.durdu && !o.oda) return; Ses.sus(); clearTimeout(o.bekle); o.is = null; s.classList.remove('okunuyor'); o.akiyor = true; o.son = performance.now(); };
    o.ac = ac;
    g.oninput = () => { if (o.kilit) { g.value = q.cevap[0]; return; } if (o.durdu) return; if (!o.akiyor && g.value) ac(); hazirYut(o, g); if (tamam(q, o, g.value)) sonuc(true); };
    // Gönderme form olayına bağlı değil: çerçeve içinde form gönderimi kapalı olabilir
    const gonder = () => { if (o.no !== no || o.kilit || o.durdu || !g.value.trim()) return; const oldu = tamam(q, o, g.value);
      if (!oldu && eksik(q, o, g.value)) { s.querySelector('.not').textContent = 'Eksik, tam adını yaz'; s.classList.add('eksik'); duyur('Eksik, tam adını yaz'); Ses.pas(); setTimeout(() => { if (o.no === no) s.classList.remove('eksik'); }, 1800); return; }
      sonuc(oldu, true); };
    s.querySelector('.yaz').onsubmit = (e) => e.preventDefault(); s.querySelector('.gonder').onclick = gonder;
    g.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); gonder(); } };
    $('pas').onclick = () => { if (o.no !== no) return; if (pasAlinir()) { o.pas++; return hakAl('pas'); } if ( o.tur === 2 || !o.pas || o.kilit) return; o.pas--; o.seri = 0; o.durum[i] = 'pas'; Ses.sus(); Ses.pas(); duyur('Pas'); odak(); siradaki(); };
    $('bilmem').onclick = () => { if (o.no === no && !o.kilit) { odak(); sonuc(false); } };
    // Türkçe ses varsa okuma bitince, yoksa sorunun uzunluğu kadar bekleyip süre başlar
    const okundu = Ses.oku(h, q.soru, ac), ms = okundu || 1100 + q.soru.length * 55;
    s.querySelector('.bekle span').textContent = okundu ? 'Soruyu dinle' : 'Soruyu oku'; sonra(o, ac, ms);
    let y = i + 1; while (y < HARF.length && !uygun(y)) y++; if (y < HARF.length) Ses.hazirla(HARF[y], o.sorular[y].soru);
  }
  function seriGoster(n, puan) {
    const e = document.createElement('div'); e.className = 'seri'; e.setAttribute('aria-hidden', 'true');
    e.innerHTML = `<b>${n}</b><span>doğru üst üste</span><strong>+${puan}</strong>`; sahne.querySelector('.halka').appendChild(e); setTimeout(() => e.remove(), 1700);
  }
  function sonuc(dogru, denedi) { // denedi: cevap yazıp gönderdi
    const o = O, q = o.sorular[o.i], i = o.i, s = $('soru'), g = $('cevap'); if (o.kilit) return;
    o.kilit = true; o.akiyor = false; clearTimeout(o.bekle); Ses.sus();
    const kazanc = dogru ? DOGRU * CARPAN[o.seviye] : denedi ? YANLIS : GEC; o.puan += kazanc;
    if (dogru) o.arti += kazanc; else o[denedi ? 'yanlis' : 'bilmem']++;
    o.seri = dogru ? o.seri + 1 : 0;
    const ek = SERI.includes(o.seri) ? o.seri * 10 : 0; o.puan += ek; o.seriP += ek;
    puanYaz(Math.max(0, o.puan)); o.durum[i] = dogru ? 'dogru' : 'yanlis'; boya(i); cevapEfekti(i, dogru, ek);
    s.classList.remove('okunuyor', 'eksik'); s.classList.add(dogru ? 'dogru' : 'yanlis'); g.value = q.cevap[0]; // kutu salt okunur yapılmaz, yoksa telefon klavyeyi kapatır
    $('bilmem').disabled = true; haklar();
    s.querySelector('.not').innerHTML = dogru ? `<b>+${sayi(kazanc)}</b> Doğru!` : `<b class="eksi">${eksi(kazanc)}</b> Doğru cevap bu.`;
    if (ek) seriGoster(o.seri, ek);
    duyur(dogru ? `Doğru${ek ? `. ${o.seri} doğru üst üste, ${ek} ek puan` : ''}` : `Doğru cevap: ${q.cevap[0]}`);
    odaBildir(o); Ses[ek ? 'seri' : dogru ? 'dogru' : 'yanlis']();
    sonra(o, () => { if (O !== o) return; o.kilit = false; siradaki(); }, ek ? 1600 : dogru ? 900 : 2200);
  }
  function akis(t) {
    const o = O; if (!o) return;
    if (o.akiyor) { const s = o.oda ? t - o.son : Math.min(250, t - o.son); if (s > 0) o.kalan -= s; o.son = t; }
    const sn = Math.max(0, Math.ceil(o.kalan / 1000));
    if (o.yazilan !== sn) { o.yazilan = sn; yaz('.sn', sn); govde.classList.toggle('az-sure', sn <= 20); if (sn <= 10 && sn > 0) Ses.az(); }
    const y = sahne.querySelector('.kalan'); if (y) y.style.strokeDashoffset = Math.max(0, 100 - o.kalan / SURE / 10);
    govde.classList.toggle('bekliyor', !o.akiyor);
    if (o.kalan <= 0) return bitir();
    o.kare = requestAnimationFrame(akis);
  }
  function dur() { govde.classList.remove('az-sure', 'bekliyor'); if (O) { cancelAnimationFrame(O.kare); clearTimeout(O.bekle); clearInterval(O.sayac); O = null; } Ses.sus(); }

  // Duraklat: soru örtülür, süre durur
  function durakla() {
    const o = O; if (!o || o.durdu || o.i < 0) return;
    if (o.oda) o.ac(); // odada süre durmaz, yoksa duraklatan fazladan düşünürdü
    o.durdu = true; if (!o.oda) { o.akti = o.akiyor; o.akiyor = false; clearTimeout(o.bekle); } Ses.sus(); if (document.activeElement) document.activeElement.blur();
    const p = document.createElement('div'); p.className = 'perde'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', 'Duraklatıldı');
    p.innerHTML = `<div>${o.oda ? '<h2>Oyun sürüyor</h2><p>Odada süre durmaz, arkadaşların oynamaya devam ediyor.</p>' : `<h2>Duraklatıldı</h2><p>${Math.ceil(o.kalan / 1000)} saniyen kaldı.</p>`}${sesTuslari()}<button type="button" class="buyuk">Devam et</button><button type="button" class="ikinci">Turu bitir</button><button type="button" class="metin">${o.oda ? 'Odadan çık' : 'Ana sayfaya dön'}</button></div>`;
    sahne.firstChild.inert = true; sahne.appendChild(p); sesBagla(p);
    const kapat = () => { p.remove(); sahne.firstChild.inert = false; o.durdu = false; };
    p.querySelector('.buyuk').onclick = () => {
      kapat(); Ses.baslat(); odak(); if (o.oda) return;
      if (o.kilit) { const f = o.is; if (f) sonra(o, f, 300); } else if (o.akti) { o.akiyor = true; o.son = performance.now(); } else o.ac();
    };
    p.querySelector('.ikinci').onclick = () => { kapat(); o.kilit = false; bitir(); };
    p.querySelector('.metin').onclick = () => { if (!o.oda) return giris(); kapat(); if (V && V.kurucuyum && V.oyuncular.length > 1) { o.durdu = true; odadanCik(); const k = sahne.querySelector('.perde .buyuk'); k.onclick = () => { sahne.querySelector('.perde').remove(); o.durdu = false; odak(); }; } else odadanCik(); };
    p.querySelector('.buyuk').focus();
  }

  // ---------------------------------------------------------------- sonuç
  // Kazanılan para iki tam tur döner; resimler yüklenmezse duran para kalır
  function paraDondur(e) {
    const t = document.createElement('canvas'); t.className = 'gizli'; e.append(t); let para = null;
    BY.para.kur(t).then((p) => { t.className = ''; e.style.background = 'none'; p.boya(); para = p; }).catch(() => t.remove());
    setTimeout(() => { if (!e.isConnected) return; Ses.kazan(); if (para) para.dondur(4, 2600); }, 900); // tur sonu müziği bitince
  }
  function bitir() {
    const o = O; o.akiyor = false; o.i = -1; cancelAnimationFrame(o.kare); clearTimeout(o.bekle); Ses.sus(); govde.classList.remove('az-sure', 'bekliyor');
    const say = (d) => o.durum.filter((x) => x === d).length, d = say('dogru'), kalan = Math.max(0, Math.ceil(o.kalan / 1000) - (o.ekSure || 0)), n = o.sorular.filter(Boolean).length;
    const bitti = !o.durum.includes('') && !o.durum.includes('pas'), sure = Math.round(kalan * SANIYE * (n ? d / n : 0)), tam = n > 0 && d === n ? TAM : 0, toplam = Math.max(0, Math.round(o.puan + sure + tam));
    o.coin = Math.round(toplam * COIN.oran); coinEkle(o.coin);
    const en = enIyi(), a = `${o.kat}|${o.seviye}`, eskiEn = en[a] || 0, rekor = toplam > eskiEn; if (rekor) { en[a] = toplam; koy(EN_IYI, en); }
    const kacan = HARF.map((h, i) => [h, i]).filter(([, i]) => o.sorular[i] && o.durum[i] !== 'dogru');
    const misafir = o.oda && !(V && V.kurucuyum); govde.dataset.ekran = 'sonuc'; tema(o.kat); Ses.final();
    const satir = (ad, v) => `<div><dt>${ad}</dt><dd>${v}</dd></div>`;
    sahne.innerHTML = `<div class="oyun sonuc"><div class="halka acilis">${halka(O.durum)}<div class="orta"><strong id="toplam">${sayi(toplam)}</strong><span>puan</span></div></div>
      <section class="karne"><h2>${d === n ? 'Bütün çember yeşil!' : `28 sorudan ${d} doğru`}</h2>
        <p class="alt-baslik">${AD[o.kat]}, ${SEVIYE[o.seviye].toLocaleLowerCase('tr')}. ${rekor && eskiEn ? `Yeni en iyi puanın, öncekinden ${sayi(toplam - eskiEn)} fazla.` : eskiEn && !rekor ? `En iyi puanın ${sayi(eskiEn)}.` : !bitti && o.kalan <= 0 ? 'Süre doldu.' : ''}</p>
        <p class="coin kazanc"><i></i><span>${o.coin ? `<b>${sayi(o.coin)} coin kazandın</b> ` : ''}${sayi(coin)} coinin var</span></p>
        ${o.oda ? '<div id="oda-karne"></div>' : ''}<p class="sayi"><span class="dogru"><b>${d}</b> doğru</span><span class="yanlis"><b>${o.yanlis}</b> yanlış</span><span class="bilmem"><b>${o.bilmem}</b> bilmem</span><span class="pas"><b>${say('pas')}</b> pas</span></p>
        <dl>${satir('Doğrular', `+${sayi(o.arti)}`)}${satir('Üst üste', `+${sayi(o.seriP)}`)}${satir('Eksiler', eksi(o.yanlis * YANLIS + o.bilmem * GEC))}${satir(`Kalan ${kalan} saniye`, `+${sayi(sure)}`)}${tam ? satir('Hepsi doğru', `+${TAM}`) : ''}</dl>
        ${kacan.length ? `<h3>Bir dahaki sefere bilirsin</h3><ul>${kacan.map(([h, i]) => `<li><b class="harf ${o.durum[i]}">${h}</b><p>${kacis(o.sorular[i].soru)}<strong>${kacis(o.sorular[i].cevap[0])}</strong></p></li>`).join('')}</ul>` : ''}
        <div class="son-alt"><button type="button" class="buyuk" id="yine">Yeni tur</button><button type="button" class="ikinci" id="degis">${misafir ? 'Odadan çık' : 'Kategoriyi değiştir'}</button><button type="button" class="ikinci ev" id="ana" aria-label="Ana sayfa">${IKON.ev}<span>Ana sayfa</span></button></div>${o.oda && !misafir ? '<button type="button" class="metin" id="cik">Odayı kapat</button>' : ''}
      </section></div>`;
    if (o.oda) odaBildir(o, { puan: toplam, bitti: true });
    if (BY.Hesap && BY.Hesap.acik) BY.Hesap.esitle();
    if (o.coin) paraDondur(sahne.querySelector('.kazanc i'));
    O = null; sahne.scrollTop = 0; sayarak($('toplam'), 0, toplam, 1100); if (d >= n / 2 && n || rekor && eskiEn) konfeti(d === n ? 90 : 50); const y = sahne.querySelector('.kalan'); y.style.strokeDashoffset = 100 - kalan / SURE * 100;
    if (!o.oda) { $('yine').onclick = basla; $('degis').onclick = () => kategori(); $('ana').onclick = giris; return; }
    odaKarne(); if (misafir) { $('yine').remove(); $('degis').onclick = () => odadanCik(); } else { $('yine').onclick = odaBasla; $('degis').onclick = () => kategori(); $('cik').onclick = () => odadanCik(); }
    $('ana').onclick = () => odadanCik(giris);
  }

  // ---------------------------------------------------------------- pencere olayları
  addEventListener('resize', boyut); if (window.visualViewport) { visualViewport.addEventListener('resize', boyut); visualViewport.addEventListener('scroll', boyut); }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && O) { if (O.durdu) sahne.querySelector('.perde .buyuk').click(); else durakla(); } });
  for (const x of ['focusin', 'focusout']) addEventListener(x, () => { if (cerceve && dokunmatik || iphone) requestAnimationFrame(boyut); });
  addEventListener('popstate', () => { geri(); if (govde.dataset.ekran !== 'giris') gecmis(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !(O && O.oda)) durakla(); });
  addEventListener('pagehide', () => Ses.sus());
  for (const x of ['online', 'offline']) addEventListener(x, () => { const e = $('oda-not'); if (govde.dataset.ekran === 'arkadas' && (x === 'offline' || e.textContent === CEVRIMDISI)) e.textContent = x === 'offline' ? CEVRIMDISI : ''; });
  // Yeni sürüm inince sayfa kendini yeniler; oyun sürüyorsa giriş ekranına dönülmesi beklenir
  if (!BY.yer && !cerceve && 'serviceWorker' in navigator && /^http/.test(location.protocol)) {
    const sw = navigator.serviceWorker, eskiVar = !!sw.controller;
    sw.register('./sw.js').then((r) => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
    sw.addEventListener('controllerchange', () => { if (!eskiVar) return; yeniSurum = true; if (govde.dataset.ekran === 'giris') location.reload(); });
  }
  if (document.fonts) document.fonts.ready.then(onOlc);
  boyut();
  const davet = (new URLSearchParams(location.search).get('oda') || '').replace(/\D/g, '').slice(0, 5);
  if (davet && BY.odaAyar) { if (!cerceve) history.replaceState(null, '', location.pathname); arkadas('', davet); } else if (!(BY.Hesap && BY.Hesap.acik && BY.Hesap.ac())) giris();
  BY.deneme = { durum: () => O, banka, sec, dogruMu, HARF, sira: siradaki, coin: (n) => { if (n !== undefined) coinEkle(n - coin); return coin; } };
})();

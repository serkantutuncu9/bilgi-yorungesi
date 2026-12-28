// hesap.js — isteğe bağlı Google girişi. Yalnızca bağımsız oyunda yüklenir, giriş yapmayan oyuncu için hiçbir yere bağlanmaz.
// Google'dan ad soyad ve e-posta alınır. Hesapta coin, en iyi puanlar ve oyundaki ad saklanır; ad soyad Firebase kimliğindedir.
// Odaların geçici kimliğiyle karışmasın diye ayrı bir Firebase uygulaması ("hesap") kullanılır.
window.BY = window.BY || {};
BY.Hesap = (function () {
  const A = BY.hesapAyar || {}, ILK = 1000, KAYIT = 'by_hesap', ESKI = 'by_hesap_eski', BEKLEYEN = 'by_giris';
  const al = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
  const koy = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const acik = !!(A.istemci && BY.odaAyar) && !BY.yer && self === top && A.donus.startsWith(location.origin + '/');
  if (!acik) return { acik: false };
  const zamanli = (soz, ms = 12000) => Promise.race([soz, new Promise((_, hata) => setTimeout(() => hata(new Error('zaman')), ms))]);
  const rastgele = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const temiz = (m) => String(m).replace(/\s+/g, ' ').trim().slice(0, 40);
  // Odada ad soyadın tamamı görünür (en çok 40 harf). 19. sürüme dek 16 harfe kısalıyordu; öyle kaydedilmiş ad ilk eşitlemede bir kez tamamlanır
  const kisa = (m) => temiz(m).slice(0, 40);
  const eskiKisa = (m) => { const s = temiz(m).split(' '), a = s[0], z = s[s.length - 1]; return m.length <= 16 || s.length < 2 ? m.slice(0, 16) : `${a} ${z}`.length <= 16 ? `${a} ${z}` : `${a.slice(0, 13)} ${z[0]}.`; };
  const $ = (id) => document.getElementById(id);
  let F = null, auth, db, suren = null, durum = '', tazelendi = false;

  // Google'dan dönüş: anahtar adres çubuğundan ve geçmişten hemen silinir
  let gelen = null;
  if (/[#&](id_token|error)=/.test(location.hash)) { gelen = new URLSearchParams(location.hash.slice(1)); history.replaceState(null, '', location.pathname); }

  async function baglan() {
    if (!window.FB) await new Promise((tamam, hata) => { const s = document.createElement('script'); s.src = './firebase.js'; s.onload = tamam; s.onerror = () => { s.remove(); hata(new Error('betik')); }; document.head.appendChild(s); });
    if (!F) {
      F = window.FB; const { deneme, ...ayar } = BY.odaAyar, app = F.initializeApp(ayar, 'hesap');
      auth = F.initializeAuth(app, { persistence: [F.browserLocalPersistence, F.inMemoryPersistence] }); db = F.getDatabase(app);
      if (deneme) { F.connectAuthEmulator(auth, `http://${deneme}:9099`, { disableWarnings: true }); F.connectDatabaseEmulator(db, deneme, 9000); }
      F.goOffline(db);
    }
    await auth.authStateReady();
  }
  // Veritabanına yalnızca iş süresince bağlı kalınır
  async function baglantiyla(is) { F.goOnline(db); try { return await is(); } finally { F.goOffline(db); } }
  const yer = (uid) => F.ref(db, `hesaplar/${uid}`);

  function googleGit(amac) {
    const b = { durum: rastgele(), tek: rastgele(), amac, zaman: Date.now() };
    if (!koy(BEKLEYEN, b)) { yaz('Tarayıcın bu sayfanın kayıt tutmasına izin vermiyor. Gizli pencerede değilken tekrar dene.'); return; }
    const k = al(KAYIT);
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: A.istemci, redirect_uri: A.donus, response_type: 'id_token', scope: 'openid email profile', state: b.durum, nonce: b.tek, hl: 'tr', ...(amac === 'sil' && k ? { login_hint: k.ePosta } : { prompt: 'select_account' }) }));
  }
  async function dondu() {
    const g = gelen, b = al(BEKLEYEN); gelen = null; koy(BEKLEYEN, null);
    if (g.get('error')) throw new Error(g.get('error') === 'access_denied' ? 'vazgecti' : 'google');
    const jeton = g.get('id_token');
    if (!b || b.durum !== g.get('state') || Date.now() - b.zaman > 15 * 60000) throw new Error('eslesmedi');
    const ic = JSON.parse(atob(jeton.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (ic.nonce !== b.tek || ic.aud !== A.istemci) throw new Error('eslesmedi');
    await zamanli(baglan(), 20000);
    const kimlik = F.GoogleAuthProvider.credential(jeton);
    if (b.amac === 'sil') { if (!auth.currentUser) throw new Error('eslesmedi'); await zamanli(F.reauthenticateWithCredential(auth.currentUser, kimlik), 20000); await sil(); return 'silindi'; }
    const u = (await zamanli(F.signInWithCredential(auth, kimlik), 20000)).user, eski = al(ESKI);
    // Oturum bu cihazda kendiliğinden düşmüşse kaldığı yerden sürer, aynı coinler ikinci kez eklenmez
    if (!u.displayName && ic.name) await zamanli(F.updateProfile(u, { displayName: temiz(ic.name) })).catch(() => {});
    if (u.photoURL) F.updateProfile(u, { photoURL: '' }).catch(() => {}); // fotoğraf kullanılmıyor
    const adSoyad = temiz(u.displayName || '');
    if (adSoyad && u.metadata.creationTime === u.metadata.lastSignInTime) BY.ilerleme.yaz({ ...BY.ilerleme.oku(), ad: kisa(adSoyad) });
    if (!al(KAYIT)) koy(KAYIT, { uid: u.uid, ePosta: u.email || '', adSoyad, ...(eski && (eski.uid === u.uid ? eski : { temel: eski.taban })) });
    koy(ESKI, null);
    return 'girdi';
  }

  // Eşitleme: hesaptaki coine bu cihazdaki değişim eklenir, puanların yükseği kalır. Her yazmanın numarası (son) olduğu için
  // yanıtı kaybolan bir yazma ikinci kez eklenmez.
  function esitle() {
    if (!al(KAYIT) || !BY.ilerleme) return Promise.resolve(false);
    return suren || (suren = esit().then(() => { durum = 'tamam'; return true; }, (e) => { durum = e.message === 'silinmis' ? '' : 'bekliyor'; return false; }).then((s) => { suren = null; yenile(); return s; }));
  }
  async function esit() {
    if (!navigator.onLine) throw new Error('internet');
    await zamanli(baglan(), 20000);
    const k = al(KAYIT); if (!auth.currentUser || auth.currentUser.uid !== k.uid) { if (k.taban !== undefined) koy(ESKI, { uid: k.uid, taban: k.taban, adTaban: k.adTaban, avTaban: k.avTaban }); ayir(); throw new Error('silinmis'); }
    if (!tazelendi) { await zamanli(F.reload(auth.currentUser)).catch(() => {}); tazelendi = true; } // ad başka cihazda değişmiş olabilir
    const ilk = k.taban === undefined; let ben = BY.ilerleme.oku(), avatar = '';
    if (!ilk && !k.tamAd && k.adSoyad && ben.ad !== kisa(k.adSoyad) && ben.ad === eskiKisa(k.adSoyad)) { BY.ilerleme.yaz({ ...ben, ad: kisa(k.adSoyad) }); ben = BY.ilerleme.oku(); }
    if (!k.op) { k.op = rastgele(); k.fark = ilk ? 0 : ben.coin - k.taban; k.coinAn = ben.coin; koy(KAYIT, k); }
    const yeni = await zamanli(baglantiyla(async () => {
      const var_ = (await F.get(yer(k.uid))).val();
      if (!var_ && !ilk) { await F.signOut(auth); ayir(); throw new Error('silinmis'); } // hesap başka cihazda silinmiş
      const s = await F.runTransaction(yer(k.uid), (h) => {
        if (h && h.son === k.op) return { ...h, zaman: F.serverTimestamp() };
        const enIyi = { ...(h && h.enIyi) }; for (const [a, p] of Object.entries(ben.enIyi)) if (/^[a-z]+\|[0-3]$/.test(a) && p > 0) enIyi[a] = Math.min(20000, Math.max(Math.round(p), enIyi[a] || 0));
        const ad = h && h.ad && (ilk || ben.ad === k.adTaban) ? h.ad : ben.ad;
        const coin = !h ? k.coinAn : ilk ? h.coin + Math.max(0, k.coinAn - (k.temel ?? ILK)) : h.coin + k.fark;
        return { coin: Math.min(1e7, Math.max(0, Math.round(coin))), son: k.op, zaman: F.serverTimestamp(), ...(Object.keys(enIyi).length ? { enIyi } : {}), ...(ad ? { ad } : {}), ...(h && h.avatar ? { avatar: h.avatar } : {}) };
      }, { applyLocally: false });
      // Avatar ayrı yazılır: kurallar onu henüz tanımıyorsa geri kalan kayıt etkilenmez, sonra yeniden denenir
      const h = s.snapshot.val(); avatar = h.avatar || '';
      if (ben.avatar && ben.avatar !== avatar && !(avatar && (ilk || ben.avatar === k.avTaban))) await F.set(F.ref(db, `hesaplar/${k.uid}/avatar`), ben.avatar).then(() => { avatar = ben.avatar; }, () => {});
      return h;
    }), 20000);
    const simdi = BY.ilerleme.oku();
    BY.ilerleme.yaz({ coin: Math.max(0, yeni.coin + simdi.coin - k.coinAn), enIyi: yeni.enIyi || {}, ad: simdi.ad !== ben.ad ? simdi.ad : yeni.ad || simdi.ad, avatar: simdi.avatar !== ben.avatar ? simdi.avatar : avatar || simdi.avatar });
    koy(KAYIT, { uid: k.uid, ePosta: k.ePosta, adSoyad: temiz(auth.currentUser.displayName || ''), taban: yeni.coin, adTaban: yeni.ad || '', avTaban: avatar, tamAd: true });
    if (BY.ilerleme.oku().coin !== yeni.coin) return esit(); // yazma beklerken kazanılanlar da gitsin
  }
  async function adYaz(ad) {
    await zamanli(baglan(), 20000); if (!auth.currentUser) throw new Error('kimlik');
    await zamanli(F.updateProfile(auth.currentUser, { displayName: ad }));
    koy(KAYIT, { ...al(KAYIT), adSoyad: ad }); BY.ilerleme.yaz({ ...BY.ilerleme.oku(), ad: kisa(ad) }); esitle();
  }
  function ayir() { koy(KAYIT, null); durum = ''; }
  async function cik() {
    if (!await esitle()) { if (al(KAYIT)) throw new Error('kayit'); return; }
    await F.signOut(auth); ayir(); BY.ilerleme.yaz({ coin: ILK, enIyi: null, ad: '', avatar: '' });
  }
  async function sil() {
    if (suren) await suren;
    const u = auth.currentUser; await zamanli(baglantiyla(() => F.remove(yer(u.uid)))); await zamanli(F.deleteUser(u)); ayir();
  }

  // ---------------------------------------------------------------- ekran
  const G = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const HATA = { vazgecti: 'Giriş yapmadan döndün. Oyuna girişsiz devam edebilirsin.', eslesmedi: 'Giriş tamamlanamadı. Tekrar dene, olmazsa oyunu tarayıcıda açıp oradan gir.', kayit: 'Son kazandıkların hesabına kaydedilemedi, bu yüzden çıkış yapılmadı. İnternetini kontrol edip tekrar dene.', 'auth/user-mismatch': 'Başka bir Google hesabı seçtin, bu yüzden hiçbir şey silinmedi.' };
  const INTERNET = 'İnternet bağlantın yok. Bağlanınca tekrar dene.';
  const hataMetni = (e) => HATA[e.code] || HATA[e.message] || (navigator.onLine ? 'Bir sorun çıktı. Biraz sonra tekrar dene.' : INTERNET);
  const yaz = (m) => { const e = $('hesap-not'); if (e) e.textContent = m; };
  const durumMetni = () => (suren ? 'Kaydediliyor.' : durum === 'tamam' ? 'İlerlemen hesabında kayıtlı.' : durum === 'bekliyor' ? (navigator.onLine ? 'Hesabına şu an kayıt yapılamadı. Coinlerin ve puanların bu cihazda duruyor, kayıt sonra yeniden denenecek.' : 'İnternet yok. Coinlerin ve puanların bu cihazda duruyor, bağlanınca hesabına kaydedilecek.') : '');
  function yenile() {
    const e = document.body.dataset.ekran;
    if (e === 'giris') { BY.arac.coinYaz(); if ($('hesap')) BY.Hesap.dugme($('hesap')); } else if (e === 'hesap' && $('hesap-durum')) { $('hesap-durum').textContent = durumMetni(); BY.arac.coinYaz(); const r = document.querySelector('#avatar img'); if (r) r.src = BY.avatar.al(BY.arac.avatarim()); if (!al(KAYIT) && !document.querySelector('.perde')) ekran('Oturumun kapandı.'); }
  }
  function ekran(not = '') {
    const { sahne, ekranAc, geriTusu, geri, kacis, sayi } = BY.arac, k = al(KAYIT); ekranAc('hesap');
    const gizlilik = '<a class="metin" href="./gizlilik.html">Gizlilik metni</a>';
    sahne.innerHTML = `<div class="secim hesap"><header>${geriTusu()}<h1>${k ? 'Hesabım' : 'İlerlemeni sakla'}</h1></header>${k
      ? `<form class="oda-kutu" id="ad-form"><div class="kimlik">${BY.arac.avatarDugme()}<label class="alan"><span>Ad soyad</span><input id="ad-soyad" type="text" maxlength="40" autocomplete="name" spellcheck="false" placeholder="Adın ve soyadın" value="${kacis(k.adSoyad || '')}"></label></div><button type="submit" class="ikinci" id="ad-kaydet">Kaydet</button></form>
        <div class="bilgi"><p class="satir"><span>E-posta, yalnızca sen görürsün</span><b class="posta">${kacis(k.ePosta)}</b></p><p class="satir"><span>Toplam coin</span><b class="coin"><i></i><span id="coin-yaz">${sayi(BY.ilerleme.oku().coin)}</span></b></p><p id="hesap-durum" role="status">${durumMetni()}</p></div>
        <p class="oda-not" id="hesap-not" role="status">${kacis(not)}</p><button type="button" class="ikinci" id="oturum-kapat">Oturumu kapat</button><button type="button" class="metin tehlike" id="hesap-sil">Hesabımı ve verilerimi sil</button>`
      : `<div class="bilgi"><p>Google ile oturum açarsan coinlerin ve en iyi puanların hesabında saklanır. Telefon değiştirsen de kaybolmaz.</p>
          <ul><li>Google’dan adını, soyadını ve e-posta adresini alırız.</li><li>Arkadaşlarınla oynarken odadakiler adını soyadını görür. Dilersen değiştirebilirsin. E-postanı yalnızca sen görürsün.</li><li>Bilgiler Google’ın Firebase hizmetinde tutulur. Hesabını istediğin an buradan silebilirsin.</li><li>Oturum açmak 13 yaş ve üstü içindir. Daha küçükler oyunun tamamını girişsiz oynar.</li></ul></div>
        <button type="button" class="google" id="google">${G}<span>Google ile oturum aç</span></button><p class="oda-not" id="hesap-not" role="status">${kacis(not)}</p><p class="istege">Oturum açmak zorunda değilsin, oyunun tamamı girişsiz de oynanır.</p>`}${gizlilik}</div>`;
    sahne.scrollTop = 0; sahne.querySelector('.geri').onclick = geri;
    if (!k) { $('google').onclick = () => (navigator.onLine ? yasSor() : yaz(INTERNET)); return; }
    BY.arac.avatarBagla(() => esitle());
    $('ad-form').onsubmit = async (e) => {
      e.preventDefault(); const ad = temiz($('ad-soyad').value), b = $('ad-kaydet'); if (!ad) return yaz('Adını ve soyadını yaz.'); if (!navigator.onLine) return yaz(INTERNET); if (b.disabled) return;
      b.disabled = true; try { await adYaz(ad); if ($('ad-soyad')) { $('ad-soyad').value = ad; $('ad-soyad').blur(); } yaz(`Kaydedildi. Arkadaşların seni ${kisa(ad)} olarak görecek.`); } catch (x) { yaz(hataMetni(x)); } b.disabled = false;
    };
    if (!not && !k.adSoyad) yaz('Adını ve soyadını yaz, arkadaşların seni böyle görsün.');
    $('oturum-kapat').onclick = () => sor('Oturum kapansın mı?', 'Coinlerin ve puanların hesabında kalır. Bu cihaz yeni bir oyuncu gibi baştan başlar.', 'Vazgeç', 'Oturumu kapat', async () => { yaz('Oturum kapatılıyor.'); try { await cik(); ekran('Oturumun kapandı.'); } catch (e) { yaz(hataMetni(e)); } });
    $('hesap-sil').onclick = () => sor('Hesabın silinsin mi?', 'E-posta adresin, adın, coinlerin ve puanların hesabından kalıcı olarak silinir, geri alınamaz. Bu cihazdaki coin ve puanlar cihazda kalır. Silmeden önce Google kim olduğunu bir kez daha sorabilir.', 'Vazgeç', 'Hesabı sil', async () => {
      if (!navigator.onLine) return yaz(INTERNET); yaz('Hesabın siliniyor.');
      try { await zamanli(baglan(), 20000); if (!auth.currentUser) { ayir(); return ekran('Oturumun kapandı.'); } if (Date.now() - Date.parse(auth.currentUser.metadata.lastSignInTime) > 4 * 60000) return googleGit('sil'); await sil(); ekran('Hesabın ve hesabındaki bilgiler silindi.'); } catch (e) { if (e.code === 'auth/requires-recent-login') return googleGit('sil'); yaz(hataMetni(e)); }
    });
  }
  // Google'a gitmeden önce sorulur, yanıt hiçbir yere kaydedilmez
  function yasSor() {
    const p = document.createElement('div'); p.className = 'perde'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
    p.innerHTML = '<div><h2>Kaç yaşındasın?</h2><p>Yanıtını saklamıyoruz.</p><button type="button" class="ikinci" id="yas-kucuk">13 yaşından küçüğüm</button><button type="button" class="ikinci" id="yas-buyuk">13 yaşında ya da daha büyüğüm</button><button type="button" class="metin">Vazgeç</button></div>';
    BY.arac.sahne.appendChild(p); p.querySelector('.metin').onclick = () => p.remove(); p.querySelector('.metin').focus();
    $('yas-kucuk').onclick = () => { p.remove(); yaz('Google ile oturum açmak 13 yaş ve üstü için. Oyunun tamamını oturum açmadan oynayabilirsin.'); };
    $('yas-buyuk').onclick = () => { p.remove(); googleGit('gir'); };
  }
  function sor(baslik, metin, kal, yap, is) {
    const p = document.createElement('div'); p.className = 'perde'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
    p.innerHTML = `<div><h2>${baslik}</h2><p>${metin}</p><button type="button" class="buyuk">${kal}</button><button type="button" class="ikinci">${yap}</button></div>`;
    BY.arac.sahne.appendChild(p); p.querySelector('.buyuk').onclick = () => p.remove(); p.querySelector('.ikinci').onclick = () => { p.remove(); is(); }; p.querySelector('.buyuk').focus();
  }

  addEventListener('online', () => esitle());
  addEventListener('pageshow', (e) => { if (e.persisted && document.body.dataset.ekran === 'hesap') ekran(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.dataset.ekran !== 'oyun') esitle(); });
  return {
    acik, esitle,
    // Başlangıç ekranının sağ üstündeki düğme
    ad: () => { const k = al(KAYIT); return k && k.adSoyad ? kisa(k.adSoyad) : ''; },
    dugme(kok) {
      const k = al(KAYIT), kisi = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.500"/><path d="M3.500 21a8.500 7.500 0 0 1 17 0z"/></svg>';
      kok.innerHTML = k ? `<button type="button" class="kisi yuvarlak" aria-label="Hesabım" title="Hesabım">${BY.arac.avatarResmi(BY.arac.avatarim(), 'avatar')}</button>` : `<button type="button" class="kisi" title="Google ile oturum aç">${kisi}<span>Oturum aç</span></button>`; kok.firstChild.onclick = () => ekran();
    },
    // Oyun açılırken: Google'dan dönüldüyse hesap ekranını açar, oturum varsa eşitler
    ac() {
      if (!gelen) { setTimeout(esitle, 1200); return false; }
      ekran('Google’dan döndün, hesabına bağlanıyorum.');
      dondu().then((s) => { ekran(s === 'silindi' ? 'Hesabın ve hesabındaki bilgiler silindi.' : 'Hoş geldin! Oturumun açık.'); if (s === 'girdi') { esitle(); yenile(); } }, (e) => ekran(hataMetni(e)));
      return true;
    },
  };
})();

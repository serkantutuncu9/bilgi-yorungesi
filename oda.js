// oda.js — canlı odalar. Firebase'e yalnızca bir oda kurulunca ya da bir odaya katılınca bağlanılır.
// Oyuncudan yalnızca ad istenir. Kurucu çıkınca oda silinir; yarıda kalan odaları altı saat sonra oda kuran ilk oyuncu temizler.
window.BY = window.BY || {};
BY.Oda = (function () {
  const ESKI = 6 * 60 * 60 * 1000;
  let F = null, db, auth, uid, kod = null, kova = null, birak = [], bas = {}, cikis = Promise.resolve();
  const zamanli = (soz, ms = 12000) => Promise.race([soz, new Promise((_, hata) => setTimeout(() => hata(new Error('zaman')), ms))]);
  const yer = (yol) => F.ref(db, yol);
  const betik = () => (window.FB ? Promise.resolve() : new Promise((tamam, hata) => {
    const s = document.createElement('script'); s.src = `${(BY.yer && BY.yer.kok) || './'}firebase.js`; s.onload = tamam; s.onerror = () => { s.remove(); hata(new Error('betik')); }; document.head.appendChild(s);
  }));
  async function baglan() {
    await cikis; // önceki odadan çıkış bitmeden bağlanılırsa silinen kimlik yeni odayı koparır
    await betik();
    if (!F) {
      F = window.FB; const { deneme, ...ayar } = BY.odaAyar, app = F.initializeApp(ayar);
      auth = F.initializeAuth(app, { persistence: [F.browserLocalPersistence, F.inMemoryPersistence] }); db = F.getDatabase(app);
      if (deneme) { F.connectAuthEmulator(auth, `http://${deneme}:9099`, { disableWarnings: true }); F.connectDatabaseEmulator(db, deneme, 9000); }
    }
    F.goOnline(db); await auth.authStateReady();
    if (!auth.currentUser) await F.signInAnonymously(auth);
    uid = auth.currentUser.uid;
  }
  // Oda kodları kuruldukları altı saate göre sekiz kovadan birine yazılır. Kova ancak içine altı saattir
  // oda eklenmediyse okunabilir, böylece süren odaların kodu listelenemez ama unutulanlar silinebilir.
  async function temizle() {
    for (let s = 0; s < 8; s++) {
      const v = await F.get(yer(`kovalar/${s}`)).then((x) => x.val(), () => null);
      for (const k of Object.keys((v && v.kodlar) || {}).slice(0, 30)) await F.remove(yer(`odalar/${k}`)).then(() => F.remove(yer(`kovalar/${s}/kodlar/${k}`))).catch(() => {});
    }
  }
  const oyuncu = (ad) => ({ ad, zaman: F.serverTimestamp(), bagli: true, tur: 0, puan: 0, dogru: 0, harf: 0, bitti: false });
  // Ayrı yazılır: veritabanı kuralları avatarı henüz tanımıyorsa oda yine açılır, yalnızca resim görünmez
  const avatarYaz = (k, a) => { if (a) F.set(yer(`odalar/${k}/oyuncular/${uid}/avatar`), a).catch(() => {}); };
  function izle(k, geldi) {
    kod = k; let vardi = false;
    const ben = `odalar/${k}/oyuncular/${uid}`;
    // Bağlantı koparsa sunucu oyuncuyu "bağlı değil" işaretler, geri gelince düzelir
    birak.push(F.onValue(yer('.info/connected'), (s) => { if (s.val() && kod === k) F.onDisconnect(yer(`${ben}/bagli`)).set(false).then(() => kod === k && F.set(yer(`${ben}/bagli`), true)).catch(() => {}); }));
    birak.push(F.onValue(yer(`odalar/${k}`), (s) => {
      const v = s.val(); if (kod !== k) return;
      if (!v || !v.oyuncular || !v.oyuncular[uid]) { if (!vardi && v) return; kapat(); return geldi(null); }
      vardi = true;
      geldi({ kod: k, uid, kurucuyum: v.kurucu === uid, oyun: v.oyun, oyuncular: Object.entries(v.oyuncular).map(([id, o]) => ({ ...o, id, ben: id === uid, kurucu: id === v.kurucu })).sort((a, b) => a.zaman - b.zaman) });
    }, () => { kapat(); geldi(null); }));
  }
  function kapat() { birak.forEach((f) => f()); birak = []; kod = null; bas = {}; }
  // Odadan çıkınca geçici kimlik de silinir
  async function kimlikSil() { try { await zamanli(F.deleteUser(auth.currentUser), 4000); } catch (_) { /* bir dahaki odada aynı kimlik kullanılır */ } F.goOffline(db); }
  return {
    get acik() { return !!kod; }, get kod() { return kod; },
    async kur(ad, oyun, geldi, avatar) {
      await zamanli(baglan(), 20000); temizle().catch(() => {});
      kova = Math.floor(Date.now() / ESKI) % 8;
      for (let i = 0; i < 6; i++) {
        const k = String(10000 + Math.floor(Math.random() * 90000));
        try {
          await zamanli(F.update(yer(), { [`odalar/${k}`]: { kurucu: uid, zaman: F.serverTimestamp(), oyun: { durum: 'bekliyor', tur: 0, ...oyun }, oyuncular: { [uid]: oyuncu(ad) } }, [`kovalar/${kova}/zaman`]: F.serverTimestamp(), [`kovalar/${kova}/kodlar/${k}`]: true }));
          izle(k, geldi); avatarYaz(k, avatar); return k;
        } catch (e) { if (e.message === 'zaman') throw e; } // kod kullanımdaysa yazma reddedilir, başka kod denenir
      }
      throw new Error('kod');
    },
    async katil(k, ad, geldi, avatar) {
      await zamanli(baglan(), 20000);
      const v = (await zamanli(F.get(yer(`odalar/${k}`)))).val();
      if (!v || v.zaman < Date.now() - ESKI) throw new Error('yok');
      const eski = (v.oyuncular || {})[uid];
      if (!eski && Object.keys(v.oyuncular || {}).length >= 10) throw new Error('dolu');
      // Yarıda çıkıp dönen oyuncu aynı turu baştan oynayamaz, o turda kaldığı puanla görünür
      await zamanli(eski ? F.update(yer(`odalar/${k}/oyuncular/${uid}`), { ad, bagli: true, bitti: true }) : F.set(yer(`odalar/${k}/oyuncular/${uid}`), oyuncu(ad)));
      izle(k, geldi); avatarYaz(k, avatar); return eski ? eski.tur : 0;
    },
    ayarla: (oyun) => F.update(yer(`odalar/${kod}/oyun`), oyun).catch(() => {}),
    bildir(o) { if (!kod) return; const yeni = Object.fromEntries(Object.entries(o).filter(([k, v]) => bas[k] !== v)); Object.assign(bas, yeni); if (Object.keys(yeni).length) F.update(yer(`odalar/${kod}/oyuncular/${uid}`), yeni).catch(() => {}); },
    cik(kurucuyum) {
      const k = kod; if (!k) return cikis; kapat();
      return (cikis = ayril(k, kurucuyum));
    },
  };
  async function ayril(k, kurucuyum) {
    try {
      await zamanli(F.onDisconnect(yer(`odalar/${k}/oyuncular/${uid}/bagli`)).cancel(), 3000);
      await zamanli(kurucuyum ? F.update(yer(), { [`odalar/${k}`]: null, [`kovalar/${kova}/kodlar/${k}`]: null }) : F.remove(yer(`odalar/${k}/oyuncular/${uid}`)), 5000);
    } catch (_) { /* bağlantı yoksa oda sonra temizlenir */ }
    await kimlikSil();
  }
})();

// para.js: iki yüzü ve tırtıklı kenarı olan altın para. Kalınlık her açıda gerçekten hesaplanır, ışık harflerin de üstünden geçer.
(() => {
  const BY = window.BY = window.BY || {};
  const TAU = Math.PI * 2, R = 250, EGIM = .3, KALIN = 62;
  // aci: dikey eksende dönüş (radyan). 0 = A ? Z yüzü, PI = yazılı yüz
  function ciz(tuval, on, arka, aci, { dis = 72, kalin = KALIN, isik = .38 } = {}) {
    const c = tuval.getContext('2d'), S = tuval.width, o = S / 540, sy = Math.sin(aci), cy = Math.cos(aci), sa = Math.sin(EGIM), ca = Math.cos(EGIM);
    const u = [cy, sy * sa, -sy * ca], v = [0, ca, sa], n = [sy, -cy * sa, cy * ca], h = kalin / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.setTransform(o, 0, 0, o, S / 2, S / 2);
    // tırtıklı kenar: yalnızca bize bakan parçalar, her diş ışığa göre ayrı renkte
    const adim = dis * 6, uc = (f, r, k) => { const a = Math.cos(f) * r, b = Math.sin(f) * r; return [a * u[0] + b * v[0] + n[0] * k, a * u[1] + b * v[1] + n[1] * k]; };
    c.lineWidth = 1.2; c.lineJoin = 'round';
    for (let i = 0; i < adim; i++) {
      const f = (i + .5) / adim * TAU, cf = Math.cos(f), sf = Math.sin(f), z = cf * u[2] + sf * v[2]; if (z <= -.02) continue;
      const x = cf * u[0] + sf * v[0], y = cf * u[1] + sf * v[1], cukur = [1, .84, .46, .46, .84, 1][i % 6], p = Math.max(0, -.4 * x - .45 * y + .8 * z), l = Math.min(1.2, (.62 + .62 * p * p) * cukur), r = R - (cukur < .6 ? 8 : cukur < 1 ? 4 : 1);
      c.fillStyle = c.strokeStyle = `rgb(${Math.min(255, 238 * l + 14) | 0} ${Math.min(255, 176 * l + 4) | 0} ${Math.min(255, 66 * l * l) | 0})`;
      const q = [uc(i / adim * TAU, r, h), uc((i + 1) / adim * TAU, r, h), uc((i + 1) / adim * TAU, r, -h), uc(i / adim * TAU, r, -h)];
      c.beginPath(); q.forEach((e, j) => c[j ? 'lineTo' : 'moveTo'](...e)); c.closePath(); c.fill(); c.stroke();
    }
    // bize bakan yüz
    const y = n[2] >= 0 ? 1 : -1, g = Math.abs(n[2]); if (g < .015) return;
    c.transform(u[0] * y, u[1] * y, v[0], v[1], n[0] * h * y, n[1] * h * y); c.drawImage(y > 0 ? on : arka, -256, -256, 512, 512);
    c.beginPath(); c.arc(0, 0, R - 6, 0, TAU); c.save(); c.clip();
    c.fillStyle = `rgb(40 18 0 / ${.5 * (1 - g / ca)})`; c.fillRect(-256, -256, 512, 512);
    // ışık şeridi dönüşle birlikte bütün yüzün, harflerin de üstünden kayar
    let d = Math.atan2(sy * y, cy * y); d = d / (Math.PI / 2) * 620; c.rotate(Math.PI / 4); c.globalCompositeOperation = 'screen';
    for (const [x, en, k] of [[-62, 120, 1], [48, 30, .75]]) { const G = c.createLinearGradient(x + d - en / 2, 0, x + d + en / 2, 0); G.addColorStop(0, 'rgb(255 240 190 / 0)'); G.addColorStop(.22, `rgb(255 240 190 / ${isik * k})`); G.addColorStop(.78, `rgb(255 240 190 / ${isik * k})`); G.addColorStop(1, 'rgb(255 240 190 / 0)'); c.fillStyle = G; c.fillRect(x + d - en / 2, -400, en, 800); }
    c.restore();
  }
  const yukle = (y) => new Promise((t, h) => { const i = new Image(); i.onload = () => t(i); i.onerror = h; i.src = y; });
  const sakin = matchMedia('(prefers-reduced-motion: reduce)');
  // Bir tuvali paraya çevirir; dondur(yarimTur, ms) döndürür
  async function kur(tuval, onYol, arkaYol) {
    const [on, arka] = await Promise.all([yukle(onYol), yukle(arkaYol)]); let aci = 0, hedef = 0, kare = 0;
    const boya = (a = aci) => { const b = Math.round(tuval.clientWidth * Math.min(3, devicePixelRatio || 1)) || 300; if (tuval.width !== b) tuval.width = tuval.height = b; ciz(tuval, on, arka, a); };
    boya(); new ResizeObserver(() => boya()).observe(tuval);
    return { boya, dondur(yarim, ms = 1700) {
      hedef += yarim * Math.PI; const bas = aci, son = hedef, t0 = performance.now(); cancelAnimationFrame(kare); if (sakin.matches) { aci = son; return boya(); }
      const git = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / ms)), e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; aci = bas + (son - bas) * e; boya(); if (p < 1) kare = requestAnimationFrame(git); }; kare = requestAnimationFrame(git);
    } };
  }
  BY.para = { kur: (tuval) => kur(tuval, './simge/para-on.webp', './simge/para-arka.webp') };
})();

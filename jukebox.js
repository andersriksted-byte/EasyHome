// Jukebox – skin til musikpauseskærmen (vægskærmen).
// Tre lag: kabinet, krom, vindue og panel tegnes ÉN gang (fuld opløsning); pladerne i vinduet tegnes kun, mens de bevæger sig;
// neonlyset tegnes i halv opløsning med glød fra et kvart-opløsnings-lag (ca. 30 billeder/sek.). Ingen store CSS-skygger.
// Knapper, tekst og lister er almindelig HTML ovenpå (data-act håndteres i app.js).

const W = 1080, H = 1920, cx = W / 2;
const CHROME = [[18, 18, 26], [70, 72, 88], [150, 150, 170], [235, 225, 240], [120, 150, 200], [250, 252, 255], [255, 255, 255]];
const GLASS = [[30, 30, 40], [60, 60, 72], [90, 90, 105]];
const PX = 330, PY = 680; // pladetallerkenens midte (tegnes i den gamle målestok og flyttes DY op)
const DY = -80; // den øvre del (skilt, vindue, knapper) flyttes op, så skærmens højde udnyttes
const WIN = { x: 160, y: 480, w: 760, h: 380 }; // vinduet (før flytning)
const MX = 30, TOP = 70, BOT = 1770; // rammens yderkant
const T1 = 46, T2 = 92, TW = 40; // neonrørenes placering og tykkelse

const mix = (stops, t) => { const k = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(k)), f = k - i, a = stops[i], c = stops[i + 1]; return `rgb(${a[0] + (c[0] - a[0]) * f | 0},${a[1] + (c[1] - a[1]) * f | 0},${a[2] + (c[2] - a[2]) * f | 0})`; };
function cyl(ctx, pathFn, w, stops) { const n = 14; for (let i = 0; i < n; i++) { const t = i / (n - 1); ctx.lineWidth = w * (1 - t * 0.92); ctx.strokeStyle = mix(stops, t); ctx.lineCap = 'round'; pathFn(); ctx.stroke(); } }
function arch(ctx, inset, bottom) { const L = MX + inset, R = W - MX - inset, top = TOP + inset, r = (R - L) / 2; ctx.beginPath(); ctx.moveTo(L, bottom); ctx.lineTo(L, top + r); ctx.arc(cx, top + r, r, Math.PI, 0); ctx.lineTo(R, bottom); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function archPts(ins) { const L = MX + ins, R = W - MX - ins, top = TOP + ins, r = (R - L) / 2, p = []; for (let y = BOT; y > top + r; y -= 8) p.push([L, y]); for (let a = Math.PI; a <= 2 * Math.PI; a += 8 / r) p.push([cx + Math.cos(a) * r, top + r + Math.sin(a) * r]); for (let y = top + r; y <= BOT; y += 8) p.push([R, y]); return p; }
const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2), cl = (v, a, b) => Math.max(a, Math.min(b, v)), seg = (T, a, b) => ease(cl((T - a) / (b - a), 0, 1)), L = (a, b, t) => a + (b - a) * t;

// ---------- Kabinettet (tegnes én gang) ----------
function drawBase(b) {
  let g;
  for (let i = 0; i <= W; i += 60) { b.fillStyle = i / 60 % 2 ? '#2a150c' : '#24120a'; b.fillRect(i, 0, 52, H); b.fillStyle = '#0d0604'; b.fillRect(i + 52, 0, 8, H); }
  g = b.createRadialGradient(cx, 820, 100, cx, 900, 1200); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); b.fillStyle = g; b.fillRect(0, 0, W, H);
  // kabinet af rød, lakeret træ
  arch(b, 4, BOT + 20); b.closePath();
  g = b.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#1a0606'); g.addColorStop(.12, '#4a1210'); g.addColorStop(.5, '#2a0a0a'); g.addColorStop(.88, '#4a1210'); g.addColorStop(1, '#1a0606'); b.fillStyle = g; b.fill();
  { const wc = document.createElement('canvas'); wc.width = 270; wc.height = 480; const wx = wc.getContext('2d'); const d = wx.createImageData(270, 480);
    for (let y = 0; y < 480; y++) for (let x = 0; x < 270; x++) { const v = Math.sin(x * 0.35 + Math.sin(y * 0.02 + x * 0.05) * 3.2) * 0.5 + 0.5; const n = Math.abs((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1); const k = v * 0.7 + n * 0.3; const i = (y * 270 + x) * 4; d.data[i] = 120 + k * 90; d.data[i + 1] = 60 + k * 40; d.data[i + 2] = 50 + k * 30; d.data[i + 3] = 255; }
    wx.putImageData(d, 0, 0); b.save(); arch(b, 4, BOT + 20); b.closePath(); b.clip(); b.globalCompositeOperation = 'multiply'; b.globalAlpha = .55; b.drawImage(wc, 0, 0, W, H); b.restore(); }
  b.save(); arch(b, 4, BOT + 20); b.closePath(); b.clip(); g = b.createLinearGradient(0, 0, W, 0);
  [[.08, 0], [.11, .25], [.14, 0], [.86, 0], [.89, .18], [.92, 0]].forEach(([o, a]) => g.addColorStop(o, `rgba(255,220,220,${a})`)); b.fillStyle = g; b.fillRect(0, 0, W, H); b.restore();
  // indre panel (mørkt glas)
  arch(b, 138, BOT + 20); b.closePath(); g = b.createLinearGradient(0, 150, 0, BOT); g.addColorStop(0, '#1c1730'); g.addColorStop(.5, '#0b0a14'); g.addColorStop(1, '#120808'); b.fillStyle = g; b.fill();
  b.save(); arch(b, 138, BOT + 20); b.closePath(); b.clip(); b.translate(cx, 330 + DY);
  for (let i = 0; i < 48; i++) { b.rotate(Math.PI * 2 / 48); g = b.createLinearGradient(0, 0, 0, -700); g.addColorStop(0, 'rgba(255,80,170,.22)'); g.addColorStop(1, 'rgba(255,80,170,0)'); b.fillStyle = g; b.beginPath(); b.moveTo(0, 0); b.lineTo(-18, -700); b.lineTo(18, -700); b.fill(); }
  b.restore();
  b.save(); arch(b, 138, BOT + 20); b.closePath(); b.clip(); b.shadowColor = 'rgba(0,0,0,.95)'; b.shadowBlur = 60; b.lineWidth = 60; b.strokeStyle = '#000'; arch(b, 108, BOT + 60); b.stroke(); b.restore();
  // krombånd og de tomme glasrør (neonet tegnes levende ovenpå)
  cyl(b, () => arch(b, 14, BOT), 24, CHROME); cyl(b, () => arch(b, 128, BOT), 20, CHROME);
  cyl(b, () => arch(b, T1, BOT), TW + 4, GLASS); cyl(b, () => arch(b, T2, BOT), TW + 4, GLASS);
  b.save(); b.translate(0, DY);
  // skilt
  cyl(b, () => rr(b, cx - 300, 200, 600, 230, [120, 120, 40, 40]), 16, CHROME);
  rr(b, cx - 288, 212, 576, 206, [110, 110, 32, 32]); g = b.createRadialGradient(cx, 320, 20, cx, 320, 320); g.addColorStop(0, '#5a0d22'); g.addColorStop(1, '#13040a'); b.fillStyle = g; b.fill();
  // vindue
  cyl(b, () => rr(b, 150, 470, 780, 400, 40), 18, CHROME); rr(b, WIN.x, WIN.y, WIN.w, WIN.h, 32);
  g = b.createLinearGradient(160, 480, 920, 860); g.addColorStop(0, '#1f2240'); g.addColorStop(1, '#06070d'); b.fillStyle = g; b.fill();
  // tallerken til EP'er
  cyl(b, () => { b.beginPath(); b.arc(PX, PY, 138, 0, 7); }, 16, CHROME);
  b.beginPath(); b.arc(PX, PY, 128, 0, 7); b.fillStyle = '#16161c'; b.fill();
  for (let r = 124; r > 20; r -= 10) { b.beginPath(); b.arc(PX, PY, r, 0, 7); b.strokeStyle = '#1e1e26'; b.lineWidth = 2; b.stroke(); }
  cyl(b, () => { b.beginPath(); b.arc(PX, PY, 16, 0, 7); }, 10, CHROME);
  // baglys og reol til arkivet
  g = b.createRadialGradient(740, 690, 20, 740, 690, 260); g.addColorStop(0, 'rgba(120,90,255,.38)'); g.addColorStop(1, 'rgba(120,90,255,0)'); b.fillStyle = g; b.fillRect(560, 480, 360, 380);
  cyl(b, () => { b.beginPath(); b.moveTo(575, 846); b.lineTo(905, 846); }, 12, CHROME);
  b.save(); rr(b, WIN.x, WIN.y, WIN.w, WIN.h, 32); b.clip(); b.shadowColor = 'rgba(0,0,0,.9)'; b.shadowBlur = 40; b.lineWidth = 40; b.strokeStyle = '#000'; rr(b, 140, 460, 800, 420, 44); b.stroke(); b.restore();
  // knapbjælke
  cyl(b, () => rr(b, 230, 975, 620, 110, 55), 18, CHROME); rr(b, 240, 985, 600, 90, 45); g = b.createLinearGradient(0, 985, 0, 1075); g.addColorStop(0, '#262a46'); g.addColorStop(1, '#0c0d18'); b.fillStyle = g; b.fill();
  cyl(b, () => { b.beginPath(); b.arc(cx, 1030, 80, 0, 7); }, 16, CHROME);
  g = b.createRadialGradient(cx, 1000, 10, cx, 1030, 74); g.addColorStop(0, '#c8ffef'); g.addColorStop(.5, '#20d6a0'); g.addColorStop(1, '#08694c'); b.beginPath(); b.arc(cx, 1030, 72, 0, 7); b.fillStyle = g; b.fill();
  b.fillStyle = '#e8eaff'; b.beginPath(); b.moveTo(330, 1030); b.lineTo(370, 1005); b.lineTo(370, 1055); b.fill(); b.fillRect(318, 1005, 8, 50);
  b.beginPath(); b.moveTo(750, 1030); b.lineTo(710, 1005); b.lineTo(710, 1055); b.fill(); b.fillRect(754, 1005, 8, 50);
  b.restore();
  // panel til rum og lydstyrke
  cyl(b, () => rr(b, 172, 1012, 736, 190, 26), 14, CHROME); rr(b, 181, 1021, 718, 172, 19);
  g = b.createLinearGradient(0, 1021, 0, 1193); g.addColorStop(0, '#1d2036'); g.addColorStop(1, '#0d0e19'); b.fillStyle = g; b.fill();
  // sokkel under kabinettet til pauseskærmens funktionsknapper
  rr(b, 70, BOT + 14, W - 140, H - BOT - 30, [16, 16, 34, 34]); g = b.createLinearGradient(0, BOT, 0, H); g.addColorStop(0, '#3a0e0c'); g.addColorStop(1, '#14040a'); b.fillStyle = g; b.fill();
  cyl(b, () => { b.beginPath(); b.moveTo(84, BOT + 22); b.lineTo(W - 84, BOT + 22); }, 14, CHROME);
  rr(b, 250, BOT + 46, W - 500, 92, 46); g = b.createLinearGradient(0, BOT + 46, 0, BOT + 138); g.addColorStop(0, '#0b0b12'); g.addColorStop(1, '#1c1d2c'); b.fillStyle = g; b.fill();
  cyl(b, () => rr(b, 250, BOT + 46, W - 500, 92, 46), 10, CHROME);
  // panel til kilde, søgning og resultater
  cyl(b, () => rr(b, 172, 1214, 736, 548, 30), 16, CHROME); rr(b, 182, 1224, 716, 528, 22);
  g = b.createLinearGradient(0, 1224, 0, 1752); g.addColorStop(0, '#191b2e'); g.addColorStop(1, '#0b0c16'); b.fillStyle = g; b.fill();
  b.save(); rr(b, 182, 1224, 716, 528, 22); b.clip(); b.shadowColor = 'rgba(0,0,0,.9)'; b.shadowBlur = 30; b.lineWidth = 30; b.strokeStyle = '#000'; rr(b, 167, 1209, 746, 558, 34); b.stroke(); b.restore();
}

// ---------- Plader (EP'er) ----------
const IMG = new Map();
function img(url) { if (!url) return null; let m = IMG.get(url); if (!m) { m = new Image(); m.decoding = 'async'; m.src = url; IMG.set(url, m); if (IMG.size > 60) IMG.delete(IMG.keys().next().value); } return m.complete && m.naturalWidth ? m : null; }
const COLS = [['#2a7d5a', '#0a2a1c'], ['#7a3fff', '#1e0b4a'], ['#ff9a3a', '#7a2a00'], ['#ffd34a', '#7a5a00'], ['#2a4d8a', '#0b1636'], ['#e0408a', '#4a0b2a'], ['#28c8ff', '#063a55'], ['#1aa36b', '#053a24'], ['#c3162f', '#4a0613'], ['#b8bccf', '#3a3d4c']];
const SH = (() => { const s = document.createElement('canvas'); s.width = s.height = 200; const x = s.getContext('2d'); const g = x.createRadialGradient(100, 100, 56, 100, 100, 100); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 200, 200); return s; })();
// art: billed-URL eller [farve1, farve2]
function disc(c, x, y, rx, ry, rot, art, lift = 0) {
  c.drawImage(SH, x - rx * 1.3 + 8 + lift * .6, y - ry * 1.3 + 12 + lift, rx * 2.6, ry * 2.6);
  c.save(); c.translate(x, y); c.scale(rx / 160, ry / 160);
  c.beginPath(); c.arc(0, 0, 160, 0, 7); c.fillStyle = '#0b0b0e'; c.fill(); c.lineWidth = 3 * 160 / Math.max(rx, 20); c.strokeStyle = '#2a2a33'; c.stroke();
  for (let r = 154; r > 84; r -= 3.5) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.strokeStyle = r % 7 < 3.5 ? '#1c1c24' : '#0f0f13'; c.lineWidth = 2; c.stroke(); }
  c.rotate(rot);
  const im = typeof art === 'string' ? img(art) : null;
  c.save(); c.beginPath(); c.arc(0, 0, 80, 0, 7); c.clip();
  if (im) c.drawImage(im, -80, -80, 160, 160);
  else { const cc = Array.isArray(art) ? art : COLS[0]; const g = c.createRadialGradient(-14, -14, 6, 0, 0, 80); g.addColorStop(0, cc[0]); g.addColorStop(1, cc[1]); c.fillStyle = g; c.fillRect(-80, -80, 160, 160); }
  c.restore();
  // stort EP-hul med indsats (tre arme)
  c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fillStyle = '#08080a'; c.fill(); c.fillStyle = '#ffc23a';
  for (let k = 0; k < 3; k++) { c.save(); c.rotate(k * 2.094); c.fillRect(-5, -30, 10, 22); c.restore(); }
  c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fillStyle = '#222'; c.fill(); c.restore();
  c.save(); c.translate(x, y); c.scale(rx / 160, ry / 160); c.beginPath(); c.arc(0, 0, 158, 0, 7); c.clip(); c.rotate(-.6);
  const g = c.createLinearGradient(-160, 0, 160, 0); g.addColorStop(.38, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(190,225,255,.2)'); g.addColorStop(.62, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-160, -160, 320, 320); c.restore();
}
function arm(c, ang) {
  c.save(); c.translate(490, 540); c.rotate(ang); c.translate(-490, -540);
  cyl(c, () => { c.beginPath(); c.moveTo(490, 540); c.lineTo(480, 690); c.lineTo(428, 742); }, 12, CHROME);
  c.save(); c.translate(428, 742); c.rotate(-.75); c.beginPath(); c.roundRect(-22, -12, 44, 26, 6); const g = c.createLinearGradient(0, -12, 0, 14); g.addColorStop(0, '#ffd27a'); g.addColorStop(1, '#a85a10'); c.fillStyle = g; c.fill(); c.restore(); c.restore();
  c.beginPath(); c.arc(490, 540, 24, 0, 7); const g2 = c.createRadialGradient(482, 532, 4, 490, 540, 24); g2.addColorStop(0, '#fff'); g2.addColorStop(1, '#555a6e'); c.fillStyle = g2; c.fill();
}
function grip(c, x, y, open) {
  cyl(c, () => { c.beginPath(); c.moveTo(x, 486); c.lineTo(x, y - 14); }, 14, CHROME);
  const j = open ? 20 : 9; for (const s of [-1, 1]) cyl(c, () => { c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x + s * j, y - 4); c.lineTo(x + s * j, y + 10); }, 8, CHROME);
  c.beginPath(); c.arc(x, y - 16, 9, 0, 7); c.fillStyle = '#e8eaff'; c.fill();
}
const SLOTS = 11, SX = (i) => 598 + i * 29, SY = 684, OLD = 4, NEW = 8;

// ---------- Selve skinnet ----------
export function mountJukebox(host) {
  const root = document.createElement('div'); root.className = 'jbx'; root.setAttribute('data-nocap', '');
  root.innerHTML = `<div class="jbx-s"><canvas class="jbx-base" width="${W}" height="${H}"></canvas><canvas class="jbx-rec" width="${WIN.w}" height="${WIN.h}"></canvas><canvas class="jbx-glow" width="${W / 2}" height="${H / 2}"></canvas>
<div class="jbx-date"></div><button class="jbx-skin" data-act="jbSkin" aria-label="Skift til pladen">◐ Plade</button>
<div class="jbx-meta"><span class="jbx-dot"></span><b class="jbx-t"></b><span class="jbx-a"></span><i class="jbx-bar"><b></b></i></div>
<div class="jbx-ui"><button class="jbx-hit prev" data-act="jbCtl" data-k="prev" aria-label="Forrige"></button><button class="jbx-hit play" data-act="jbCtl" data-k="play" aria-label="Afspil/pause"></button><button class="jbx-hit next" data-act="jbCtl" data-k="next" aria-label="Næste"></button>
<div class="jbx-rooms"></div><div class="jbx-vol"><button data-act="jbCtl" data-k="vdn" aria-label="Lavere">−</button><i><b></b></i><button data-act="jbCtl" data-k="vup" aria-label="Højere">+</button><span></span></div>
<div class="jbx-cats"></div><label class="jbx-q"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" enterkeyhint="search" autocomplete="off" data-jbq><span class="jbx-n"></span></label>
<div class="jbx-list"></div></div></div>`;
  host.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const base = $('.jbx-base').getContext('2d'), rc = $('.jbx-rec').getContext('2d'), gc = $('.jbx-glow').getContext('2d');
  drawBase(base);
  const nC = document.createElement('canvas'); nC.width = W / 2; nC.height = H / 2; const nc = nC.getContext('2d');
  const sC = document.createElement('canvas'); sC.width = W / 4; sC.height = H / 4; const sc = sC.getContext('2d');
  const AP = { [T1]: archPts(T1), [T2]: archPts(T2) };
  const SPK = Array.from({ length: 70 }, (_, i) => ({ ins: i % 2 ? T1 : T2, u: Math.random(), f: .6 + Math.random() * 1.2, ph: Math.random() * 6, s: .6 + Math.random() * .8 }));
  const S = { playing: false, art: null, title: '', ch: null, spin: 0, rack: [], sig: {}, beat: 0, alive: true, last: 0, lastRec: 0, hue0: Math.random() * 360 };

  function neon(t, beat, run) {
    nc.setTransform(1, 0, 0, 1, 0, 0); nc.clearRect(0, 0, W / 2, H / 2); nc.setTransform(.5, 0, 0, .5, 0, 0);
    const hue = (S.hue0 + t * 0.03) % 360;
    for (const [ins, h] of [[T1, hue], [T2, (hue + 180) % 360]]) {
      const p = () => arch(nc, ins, BOT);
      nc.globalAlpha = .6; for (let i = 0; i < 8; i++) { const k = i / 7; nc.lineWidth = TW * (1 - k * .85); nc.strokeStyle = k > .9 ? '#fff6fb' : `hsl(${h} 100% ${40 + k * 30 + beat * 3}%)`; nc.lineCap = 'round'; p(); nc.stroke(); } nc.globalAlpha = 1;
      // bløde lyspulser, der løber fra ende til ende (modsat vej i de to rør)
      const len = AP[ins].length * 8, dir = ins === T1 ? 1 : -1, Lm = 420, steps = 9, b0 = -dir * run;
      for (let k = 0; k < steps; k++) { const Lk = Lm * (1 - k / steps) + 8, off = b0 - (Lm - Lk) / 2;
        for (const [w, col, a] of [[TW, `hsl(${h} 100% 64%)`, .2], [14, '#ffffff', .16]]) { nc.save(); nc.setLineDash([Lk, len / 2 - Lk]); nc.lineDashOffset = off; nc.lineWidth = w; nc.lineCap = 'round'; nc.strokeStyle = col; nc.globalAlpha = a; p(); nc.stroke(); nc.restore(); } }
    }
    // funklen: bløde glimt inde i rørene
    for (const s of SPK) { const pts = AP[s.ins]; const q = pts[Math.floor(s.u * (pts.length - 1))]; const w = .5 - .5 * Math.cos(t / 1000 * s.f + s.ph); const k = w * w * w; if (k < .03) continue;
      const R = (5 + k * 9) * s.s; nc.save(); nc.translate(q[0], q[1]); nc.globalAlpha = k * .9; const gg = nc.createRadialGradient(0, 0, 0, 0, 0, R * 2.2); gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(.35, 'rgba(255,255,255,.55)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); nc.fillStyle = gg; nc.beginPath(); nc.arc(0, 0, R * 2.2, 0, 7); nc.fill();
      if (k > .55) { nc.globalAlpha = (k - .55) * 1.4; nc.strokeStyle = 'rgba(255,255,255,.9)'; nc.lineWidth = 1.2; const r2 = R * 2.6; nc.beginPath(); nc.moveTo(-r2, 0); nc.lineTo(r2, 0); nc.moveTo(0, -r2); nc.lineTo(0, r2); nc.stroke(); } nc.restore(); }
    // skiltets neonskrift (øvre del flyttet DY op)
    nc.translate(0, DY); nc.save(); nc.font = 'italic 300 118px Outfit, system-ui, sans-serif'; nc.textAlign = 'center'; nc.lineWidth = 7; nc.strokeStyle = `hsl(350 100% ${55 + beat * 10}%)`; nc.strokeText('Jukebox', cx, 362); nc.lineWidth = 2; nc.strokeStyle = '#ffe6ec'; nc.strokeText('Jukebox', cx, 362); nc.restore();
    nc.lineWidth = 5; nc.strokeStyle = '#5fffd0'; nc.beginPath(); nc.arc(cx, 1030, 86, 0, 7); nc.stroke();
    nc.translate(0, -DY); nc.lineWidth = 6; nc.strokeStyle = `hsl(${(hue + 90) % 360} 100% 62%)`; nc.beginPath(); nc.roundRect(244, BOT + 40, W - 488, 104, 52); nc.stroke(); nc.translate(0, DY);
    nc.lineWidth = 4; nc.strokeStyle = 'rgba(60,220,255,.9)'; nc.beginPath(); nc.arc(PX, PY, 146, 0, 7); nc.stroke();
    // glød: kvart opløsning, sløret, lagt på med "lighter"
    sc.clearRect(0, 0, W / 4, H / 4); sc.filter = 'blur(5px)'; sc.drawImage(nC, 0, 0, W / 4, H / 4); sc.filter = 'none';
    gc.clearRect(0, 0, W / 2, H / 2); gc.globalCompositeOperation = 'lighter'; gc.globalAlpha = .8 + beat * .1; gc.drawImage(sC, 0, 0, W / 2, H / 2); gc.globalAlpha = 1; gc.drawImage(nC, 0, 0); gc.globalCompositeOperation = 'source-over';
  }

  function rec(now) {
    rc.setTransform(1, 0, 0, 1, 0, 0); rc.clearRect(0, 0, WIN.w, WIN.h); rc.save(); rc.beginPath(); rc.roundRect(0, 0, WIN.w, WIN.h, 32); rc.clip(); rc.translate(-WIN.x, -WIN.y); // samme målestok som tegningen før flytningen
    const ch = S.ch; const T = ch ? (now - ch.at) / 1000 : -1; const armRest = -.5;
    let cur = null, mov = null, gx = null, gy = null, gopen = true, armA = 0, newIn = false;
    const oldA = ch ? ch.from : S.art, newA = ch ? ch.to : S.art;
    if (!ch) cur = { x: PX, y: PY, rx: 112, ry: 112, art: S.art };
    else {
      armA = armRest * seg(T, 0, .5) * (1 - seg(T, 3.7, 4.2));
      if (T < 1.0) { cur = { x: PX, y: PY, rx: 112, ry: 112, art: oldA }; gx = PX; gy = L(500, PY, seg(T, .5, 1.0)); }
      else if (T < 1.9) { const k = seg(T, 1.0, 1.9); mov = { x: L(PX, SX(OLD), k), y: L(PY, SY, k) - Math.sin(k * Math.PI) * 40, rx: L(112, 34, k), ry: L(112, 108, k), art: oldA }; gx = mov.x; gy = mov.y; gopen = false; }
      else if (T < 2.2) { gx = L(SX(OLD), SX(NEW), seg(T, 1.9, 2.2)); gy = SY; }
      else if (T < 3.4) { const k = seg(T, 2.5, 3.4), u = seg(T, 2.2, 2.5); mov = { x: L(SX(NEW), PX, k), y: L(SY - 40 * u, PY, k) - Math.sin(k * Math.PI) * 40, rx: L(34, 112, k), ry: L(108, 112, k), art: newA }; gx = mov.x; gy = mov.y; gopen = false; newIn = true; }
      else { cur = { x: PX, y: PY, rx: 112, ry: 112, art: newA }; newIn = true; if (T < 3.7) { gx = PX; gy = L(PY, 500, seg(T, 3.4, 3.7)); } }
      if (T > 4.3) { S.ch = null; S.art = ch.to; }
    }
    for (let i = 0; i < SLOTS; i++) {
      let art = S.rack[i] || COLS[i % COLS.length];
      if (i === OLD) { if (!ch || T < 1.9) continue; art = oldA; }
      if (i === NEW) { if (newIn) continue; art = ch ? newA : art; }
      disc(rc, SX(i), SY, 34, 108, 0, art);
    }
    if (cur) disc(rc, cur.x, cur.y, cur.rx, cur.ry, (ch && T < 4.2) ? 0 : S.spin, cur.art);
    arm(rc, armA);
    if (mov) disc(rc, mov.x, mov.y, mov.rx, mov.ry, 0, mov.art, 26);
    if (gx !== null) grip(rc, gx, gy, gopen);
    rc.restore();
    return T;
  }

  // ca. 30 billeder i sekundet; pladerne tegnes kun, når de drejer eller skiftes
  let run = 0, prevT = 0;
  function loop(now) {
    if (!S.alive) return;
    if (!root.isConnected) { S.alive = false; return; }
    requestAnimationFrame(loop);
    if (now - S.last < 32) return; const dt = Math.min(100, now - (S.last || now)); S.last = now;
    const bpm = 0.468; const ph = (now / 1000 / bpm) % 1; S.beat = S.playing ? Math.max(0, 1 - ph * 2.2) * .7 : 0;
    run += dt * (S.playing ? 0.55 : 0.12);
    neon(now, S.beat, run);
    if (S.playing && !S.ch) S.spin += dt * 0.0035;
    if (S.ch || S.playing || S.dirty || now - S.lastRec > 2000) { rec(now); S.lastRec = now; S.dirty = false; }
    prevT = now;
  }
  requestAnimationFrame(loop);

  const html = (sel, key, val, fn) => { if (S.sig[key] === val) return; S.sig[key] = val; $(sel).innerHTML = fn(); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return {
    root,
    destroy() { S.alive = false; root.remove(); },
    update(st) {
      // skalér til skærmen (plads til pauseskærmens knapper nederst)
      const sc = Math.min(innerWidth / W, innerHeight / H); if (S.sc !== sc) { S.sc = sc; root.style.setProperty('--jbs', sc.toFixed(4)); }
      // nyt nummer → pladeskift (ikke ved første visning)
      const art = st.image || COLS[8]; const key = st.key || st.title; const tnow = performance.now();
      if (key !== S.title) { if (S.title && !S.ch && tnow - (S.chAt || 0) > 20000) { S.ch = { at: tnow, from: S.art || COLS[0], to: art }; S.chAt = tnow; } else if (S.ch) { S.ch.to = art; } else { S.art = art; S.dirty = true; } S.title = key; }
      else if (!S.ch && st.image && S.art !== st.image) { S.art = st.image; S.dirty = true; }
      if (S.playing !== !!st.playing) { S.playing = !!st.playing; S.dirty = true; }
      if (st.rack && st.rack.join('|') !== S.rack.join('|')) { S.rack = st.rack.slice(0, SLOTS); S.dirty = true; }
      $('.jbx-date').textContent = st.date || '';
      $('.jbx-t').textContent = st.title || 'Intet spiller'; $('.jbx-a').textContent = st.artist || '';
      $('.jbx-meta').classList.toggle('ch', !!S.ch);
      $('.jbx-bar b').style.width = st.dur ? Math.min(100, st.pos / st.dur * 100).toFixed(1) + '%' : '0%';
      $('.jbx-hit.play').classList.toggle('pause', !!st.playing);
      $('.jbx-vol i b').style.width = (st.volume || 0) + '%'; $('.jbx-vol span').textContent = st.volume == null ? '–' : st.volume;
      $('.jbx-rooms').style.gridTemplateColumns = `repeat(${st.rooms.length > 6 ? Math.ceil(st.rooms.length / 2) : Math.max(1, st.rooms.length)},1fr)`; $('.jbx-rooms').classList.toggle('two', st.rooms.length > 6);
      html('.jbx-rooms', 'rooms', JSON.stringify(st.rooms), () => st.rooms.map((r) => `<button class="${r.on ? 'on' : ''}" data-act="jbRoom" data-pid="${esc(r.id)}" aria-pressed="${r.on}">${esc(r.name)}</button>`).join(''));
      html('.jbx-cats', 'cat', st.cat, () => [['radio', 'Radio'], ['podcast', 'Podcasts'], ['apple', 'Apple Music'], ['playlist', 'Playlister']].map(([k, n]) => `<button class="${st.cat === k ? 'on' : ''}" data-act="jbCat" data-k="${k}">${n}</button>`).join(''));
      const inp = $('[data-jbq]'); inp.placeholder = st.ph || 'Søg …'; if (document.activeElement !== inp && inp.value !== (st.q || '')) inp.value = st.q || '';
      $('.jbx-n').textContent = st.busy ? '…' : st.items ? String(st.items.length) : '';
      html('.jbx-list', 'list', JSON.stringify([st.items, st.err]), () => st.err ? `<div class="jbx-empty">${esc(st.err)}</div>` : !st.items || !st.items.length ? `<div class="jbx-empty">${esc(st.empty || 'Intet fundet')}</div>`
        : st.items.map((x, i) => `<button class="jbx-it${x.on ? ' on' : ''}" data-act="jbPlay" data-i="${i}"><i style="${x.img ? `background-image:url('${esc(x.img)}')` : `background:linear-gradient(135deg,${COLS[i % COLS.length][0]},#120808)`}"></i><span><b>${esc(x.name)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></button>`).join(''));
    }
  };
}

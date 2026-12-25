// Jukebox – skin til musikpauseskærmen (vægskærmen). Opbygning inspireret af de klassiske 40'er-jukebokse:
// bue med to brede lysrør, kromkrone, kuppelvindue med pladeskifter, titelpanel med vælgertaster, kromgitter med display,
// U-rør om en gitterfront med medaljon (afspil) og en sokkel til pauseskærmens knapper.
// Lag: kabinettet tegnes ÉN gang; pladerne i vinduet tegnes kun, mens de bevæger sig; lyset tegnes i halv opløsning
// med glød fra et kvart-opløsnings-lag (ca. 30 billeder/sek.). Knapper, tekst og lister er HTML ovenpå (data-act i app.js).

const W = 1080, H = 1920, cx = W / 2;
// Tegnes af processoren i stedet for grafikkortet: vægskærmens grafikkort lavede små farvede prikker ved bløde former
const CPU = { willReadFrequently: true };
const CHROME = [[18, 18, 26], [70, 72, 88], [150, 150, 170], [235, 225, 240], [120, 150, 200], [250, 252, 255], [255, 255, 255]];
const GLASS = [[40, 26, 22], [70, 50, 44], [105, 80, 70]];
const MX = 34, TOP = 50, TB = 1772; // buens yderkant og hvor søjlerne (lysrørene) slutter
const T1 = 44, T2 = 110, TW = 60; // lysrørenes placering og tykkelse
const AY = TOP + (W - 2 * MX) / 2; // buens centrum (y)
const DOME = 200, DB = 700; // kuppelvinduets indrykning og bund
const RS = .78, RX = 238, RY = 404; // pladeskifteren: tegnet i målestok 760×380 og skaleret ind i kuplen
const PX = 330, PY = 680, WIN = { x: 160, y: 480, w: 760, h: 380 };
const UX1 = 300, UX2 = 780, UT = 1458, UC = 1600, UR = 240, URY = 150, UW = 54; // U-røret (flad bund)
const MY = 1662; // medaljonens midte // U-røret
const BANDS = [[700, 836]]; // krombånd over søjlerne (y fra–til)

const mix = (stops, t) => { const k = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(k)), f = k - i, a = stops[i], c = stops[i + 1]; return `rgb(${a[0] + (c[0] - a[0]) * f | 0},${a[1] + (c[1] - a[1]) * f | 0},${a[2] + (c[2] - a[2]) * f | 0})`; };
function cyl(ctx, pathFn, w, stops) { const n = 14; for (let i = 0; i < n; i++) { const t = i / (n - 1); ctx.lineWidth = w * (1 - t * 0.92); ctx.strokeStyle = mix(stops, t); ctx.lineCap = 'round'; pathFn(); ctx.stroke(); } }
function arch(ctx, inset, bottom) { const L = MX + inset, R = W - MX - inset, r = (R - L) / 2; ctx.beginPath(); ctx.moveTo(L, bottom); ctx.lineTo(L, AY); ctx.arc(cx, AY, r, Math.PI, 0); ctx.lineTo(R, bottom); }
function uPath(ctx, o = 0) { ctx.beginPath(); ctx.moveTo(UX1 + o, UT); ctx.lineTo(UX1 + o, UC); ctx.ellipse(cx, UC, UR - o, URY - o, 0, Math.PI, 0, true); ctx.lineTo(UX2 - o, UT); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function pts(fn) { const c = document.createElement('canvas').getContext('2d', CPU), p = []; // punkter langs en sti (hver 8. px)
  const segs = fn(); for (const [a, b] of segs) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < d; s += 8) p.push([a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d]); } return p; }
function archPts(ins) { const L = MX + ins, R = W - MX - ins, r = (R - L) / 2, p = []; for (let y = TB; y > AY; y -= 8) p.push([L, y]); for (let a = Math.PI; a <= 2 * Math.PI; a += 8 / r) p.push([cx + Math.cos(a) * r, AY + Math.sin(a) * r]); for (let y = AY; y <= TB; y += 8) p.push([R, y]); return p; }
function uPts() { const p = []; for (let y = UT; y < UC; y += 8) p.push([UX1, y]); for (let a = Math.PI; a >= 0; a -= 8 / UR) p.push([cx + Math.cos(a) * UR, UC + Math.sin(a) * URY]); for (let y = UC; y > UT; y -= 8) p.push([UX2, y]); return p; }
const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2), cl = (v, a, b) => Math.max(a, Math.min(b, v)), seg = (T, a, b) => ease(cl((T - a) / (b - a), 0, 1)), L = (a, b, t) => a + (b - a) * t;
function bar(b, x, y, w, h) { const g = b.createLinearGradient(0, y, 0, y + h); [[0, '#55586a'], [.25, '#f4f5fb'], [.5, '#9a9eb2'], [.75, '#e6e8f2'], [1, '#3a3c4a']].forEach(([o, c]) => g.addColorStop(o, c)); rr(b, x, y, w, h, h / 2); b.fillStyle = g; b.fill(); }
function wood(b, clip, dark) { // mahogni med årer
  const wc = document.createElement('canvas'); wc.width = 270; wc.height = 480; const wx = wc.getContext('2d', CPU); const d = wx.createImageData(270, 480);
  for (let y = 0; y < 480; y++) for (let x = 0; x < 270; x++) { const v = Math.sin(x * 0.3 + Math.sin(y * 0.018 + x * 0.04) * 3.4) * 0.5 + 0.5; const n = Math.abs((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1); const k = v * 0.7 + n * 0.3; const i = (y * 270 + x) * 4; d.data[i] = 150 + k * 80; d.data[i + 1] = 90 + k * 50; d.data[i + 2] = 70 + k * 30; d.data[i + 3] = 255; }
  wx.putImageData(d, 0, 0); b.save(); clip(); b.clip(); b.fillStyle = dark ? '#2a0f07' : '#5a2210'; b.fillRect(0, 0, W, H); b.globalCompositeOperation = 'multiply'; b.globalAlpha = .7; b.drawImage(wc, 0, 0, W, H); b.restore(); }

// ---------- Kromkronen (eget lag over lysrørene) ----------
function drawCrest(b) {
  let g; b.translate(-340, -10);
  const chrome = (y0, y1) => { const q = b.createLinearGradient(0, y0, 0, y1); [[0, '#2e303c'], [.14, '#f7f8fd'], [.3, '#c9ccda'], [.48, '#6d7184'], [.56, '#23252f'], [.72, '#b9bdcf'], [.88, '#f2f3f9'], [1, '#55586a']].forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  // svungne kromfinner, der følger buen
  for (const s of [-1, 1]) {
    const wing = () => { b.beginPath(); b.moveTo(cx + s * 40, 66); b.bezierCurveTo(cx + s * 92, 54, cx + s * 152, 74, cx + s * 192, 136); b.bezierCurveTo(cx + s * 199, 149, cx + s * 188, 160, cx + s * 176, 151); b.bezierCurveTo(cx + s * 140, 110, cx + s * 96, 100, cx + s * 40, 122); b.closePath(); };
    b.save(); b.shadowColor = 'rgba(0,0,0,.6)'; b.shadowBlur = 10; b.shadowOffsetY = 4; wing(); b.fillStyle = '#444'; b.fill(); b.restore();
    wing(); b.fillStyle = chrome(56, 158); b.fill();
    b.save(); wing(); b.clip(); b.lineCap = 'round';
    for (const [k, col, w] of [[.32, 'rgba(20,22,30,.45)', 2.5], [.36, 'rgba(255,255,255,.5)', 1.2], [.62, 'rgba(20,22,30,.45)', 2.5], [.66, 'rgba(255,255,255,.5)', 1.2]]) { b.strokeStyle = col; b.lineWidth = w; b.beginPath(); b.moveTo(cx + s * 40, 66 + 56 * k); b.bezierCurveTo(cx + s * 94, 54 + 46 * k, cx + s * 150, 76 + 36 * k, cx + s * 186, 138 + 12 * k); b.stroke(); }
    b.restore();
    b.strokeStyle = 'rgba(255,255,255,.8)'; b.lineWidth = 1.5; b.beginPath(); b.moveTo(cx + s * 44, 66); b.bezierCurveTo(cx + s * 92, 55, cx + s * 150, 75, cx + s * 188, 134); b.stroke();
  }
  // rød glaskuppel i midten
  const cap = () => { b.beginPath(); b.moveTo(cx - 46, 178); b.lineTo(cx - 46, 74); b.quadraticCurveTo(cx - 46, 26, cx, 24); b.quadraticCurveTo(cx + 46, 26, cx + 46, 74); b.lineTo(cx + 46, 178); b.closePath(); };
  b.save(); b.shadowColor = 'rgba(0,0,0,.6)'; b.shadowBlur = 12; b.shadowOffsetY = 4; cap(); b.fillStyle = '#300'; b.fill(); b.restore();
  cap(); g = b.createRadialGradient(cx, 104, 4, cx, 110, 90); g.addColorStop(0, 'rgba(255,190,150,.95)'); g.addColorStop(.3, 'rgba(255,70,40,.9)'); g.addColorStop(.75, 'rgba(176,18,10,.92)'); g.addColorStop(1, 'rgba(70,4,4,.95)'); b.fillStyle = g; b.fill();
  b.save(); cap(); b.clip();
  for (let x = cx - 40; x < cx + 46; x += 9) { b.fillStyle = 'rgba(0,0,0,.12)'; b.fillRect(x, 20, 2, 160); b.fillStyle = 'rgba(255,220,200,.08)'; b.fillRect(x + 3, 20, 2, 160); }
  g = b.createLinearGradient(cx - 40, 0, cx - 22, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); b.fillStyle = g; b.fillRect(cx - 40, 40, 18, 120);
  b.restore();
  b.lineWidth = 7; g = b.createLinearGradient(cx - 50, 0, cx + 50, 0); g.addColorStop(0, '#4a4d5c'); g.addColorStop(.25, '#f6f7fc'); g.addColorStop(.5, '#8e92a6'); g.addColorStop(.75, '#eef0f6'); g.addColorStop(1, '#3a3c4a'); b.strokeStyle = g; cap(); b.stroke();
  // kromkrave under kuplen
  rr(b, cx - 76, 166, 152, 30, 9); b.fillStyle = chrome(166, 196); b.fill();
  for (let x = cx - 60; x <= cx + 60; x += 20) { b.fillStyle = 'rgba(20,22,30,.4)'; b.fillRect(x - 1, 170, 2, 22); }
}

// ---------- Glas: faste genskin oven på lyset (tegnes én gang, halv opløsning) ----------
function drawGlass(b) {
  b.scale(.5, .5); b.lineCap = 'round'; let g;
  // blanke striber langs rørene (glasset)
  for (const [ins, w] of [[T1, TW], [T2, TW]]) { b.globalAlpha = .55; b.lineWidth = 7; b.strokeStyle = '#ffffff'; arch(b, ins - w * .24, TB - 10); b.stroke(); b.globalAlpha = .18; b.lineWidth = 16; arch(b, ins - w * .2, TB - 10); b.stroke(); b.globalAlpha = .22; b.lineWidth = 4; arch(b, ins + w * .3, TB - 10); b.stroke(); }
  b.globalAlpha = 1; b.save(); b.globalCompositeOperation = 'destination-out'; // ingen glasstriber hen over krombåndene
  for (const [y0, y1] of BANDS) for (const x0 of [MX - 18, W - MX - 168]) { b.beginPath(); b.roundRect(x0, y0, 186, y1 - y0, 14); b.fill(); }
  b.restore();
  b.globalAlpha = .5; b.lineWidth = 6; uPath(b, -UW * .24); b.stroke(); b.globalAlpha = .16; b.lineWidth = 14; uPath(b, -UW * .2); b.stroke(); b.globalAlpha = .2; b.lineWidth = 4; uPath(b, UW * .3); b.stroke();
  b.globalAlpha = 1;
  // kuplens glas: skråt genskin og en blank kant
  const r = (W - 2 * MX) / 2 - DOME; b.save(); b.beginPath(); b.moveTo(cx - r, DB); b.lineTo(cx - r, AY); b.arc(cx, AY, r, Math.PI, 0); b.lineTo(cx + r, DB); b.closePath(); b.clip();
  g = b.createLinearGradient(240, 250, 620, 700); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.35, 'rgba(255,255,255,.04)'); g.addColorStop(.36, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(.56, 'rgba(255,255,255,.07)'); g.addColorStop(.62, 'rgba(255,255,255,0)'); b.fillStyle = g; b.fillRect(0, 0, W, DB);
  b.restore(); b.globalAlpha = .35; b.strokeStyle = '#fff'; b.lineWidth = 5; b.beginPath(); b.arc(cx, AY, r - 16, Math.PI * 1.12, Math.PI * 1.42); b.stroke(); b.globalAlpha = 1;
  // titelpanel, display og små skærme som glas
  const sheen = (x, y, w, h, rad, a) => { b.save(); rr(b, x, y, w, h, rad); b.clip(); g = b.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.45, `rgba(255,255,255,${a * .25})`); g.addColorStop(.46, 'rgba(255,255,255,0)'); b.fillStyle = g; b.fillRect(x, y, w, h); b.restore(); };
  sheen(205, 779, 670, 518, 16, .1); sheen(336, 1338, 408, 96, 9, .45); sheen(219, 1355, 94, 58, 7, .3); sheen(767, 1355, 94, 58, 7, .3);
  // medaljon og knapper: blank top
  for (const [x, rad] of [[cx, 49], [436, 27], [644, 27]]) { b.save(); b.beginPath(); b.arc(x, MY, rad, 0, 7); b.clip(); g = b.createRadialGradient(x - rad * .3, MY - rad * .6, 2, x - rad * .3, MY - rad * .6, rad * .9); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); b.fillStyle = g; b.fillRect(x - rad, MY - rad, rad * 2, rad * 2); b.restore(); }
}

// ---------- Kabinettet (tegnes én gang) ----------
function drawBase(b) {
  let g;
  b.fillStyle = '#0a0605'; b.fillRect(0, 0, W, H);
  g = b.createRadialGradient(cx, 900, 100, cx, 900, 1100); g.addColorStop(0, 'rgba(255,140,60,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, W, H);
  // kabinet: bue + søjler + nedre træsøjler
  const body = () => { arch(b, 0, 1780); b.closePath(); };
  wood(b, body, false);
  b.save(); body(); b.clip(); g = b.createLinearGradient(0, 0, W, 0); [[0, .55], [.09, 0], [.13, .22], [.2, 0], [.8, 0], [.87, .16], [.91, 0], [1, .55]].forEach(([o, a]) => g.addColorStop(o, o === 0 || o === 1 ? `rgba(0,0,0,${a})` : `rgba(255,210,170,${a})`)); b.fillStyle = g; b.fillRect(0, 0, W, H); b.restore();
  // forside (mørkere træ inden for rørene)
  const face = () => { arch(b, 150, 1780); b.closePath(); };
  wood(b, face, true);
  b.save(); face(); b.clip(); b.shadowColor = 'rgba(0,0,0,.9)'; b.shadowBlur = 40; b.lineWidth = 40; b.strokeStyle = '#000'; arch(b, 130, 1800); b.stroke(); b.restore();
  // krom langs buen og de tomme lysrør
  cyl(b, () => arch(b, 6, TB), 16, CHROME); cyl(b, () => arch(b, 148, TB), 14, CHROME);
  cyl(b, () => arch(b, T1, TB), TW + 2, GLASS); cyl(b, () => arch(b, T2, TB), TW + 2, GLASS);
  // krombånd med røde felter over søjlerne
  for (const [y0, y1] of BANDS) for (const x0 of [MX - 18, W - MX - 168]) { const w = 186, n = y1 - y0 > 80 ? 3 : 1, h = (y1 - y0) / (n * 2 - 1);
    for (let k = 0; k < n * 2 - 1; k++) { const y = y0 + k * h; if (k % 2 === 0) bar(b, x0, y, w, h); else { rr(b, x0 + 10, y, w - 20, h, 3); g = b.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#5a0a0a'); g.addColorStop(.5, '#ff3a2a'); g.addColorStop(1, '#5a0a0a'); b.fillStyle = g; b.fill(); for (let j = 1; j < 6; j++) bar(b, x0 + j * w / 6 - 4, y, 8, h); } } }
  // kuppelvindue
  const dome = () => { const r = (W - 2 * MX) / 2 - DOME; b.beginPath(); b.moveTo(cx - r, DB); b.lineTo(cx - r, AY); b.arc(cx, AY, r, Math.PI, 0); b.lineTo(cx + r, DB); b.closePath(); };
  cyl(b, () => { dome(); }, 22, CHROME);
  dome(); g = b.createLinearGradient(0, 250, 0, DB); g.addColorStop(0, '#20183a'); g.addColorStop(1, '#07060e'); b.fillStyle = g; b.fill();
  b.save(); dome(); b.clip(); b.translate(cx, DB);
  for (let i = 0; i < 36; i++) { b.save(); b.rotate(-Math.PI + (i + .5) * Math.PI / 36); g = b.createLinearGradient(0, 0, 520, 0); g.addColorStop(0, 'rgba(255,190,90,.20)'); g.addColorStop(1, 'rgba(255,190,90,0)'); b.fillStyle = g; b.beginPath(); b.moveTo(0, 0); b.lineTo(520, -12); b.lineTo(520, 12); b.fill(); b.restore(); }
  b.restore();
  // pladeskifteren (samme målestok som pladelaget)
  b.save(); b.translate(RX, RY); b.scale(RS, RS); b.translate(-WIN.x, -WIN.y);
  cyl(b, () => { b.beginPath(); b.arc(PX, PY, 138, 0, 7); }, 16, CHROME);
  b.beginPath(); b.arc(PX, PY, 128, 0, 7); b.fillStyle = '#16161c'; b.fill();
  for (let r = 124; r > 20; r -= 10) { b.beginPath(); b.arc(PX, PY, r, 0, 7); b.strokeStyle = '#1e1e26'; b.lineWidth = 2; b.stroke(); }
  cyl(b, () => { b.beginPath(); b.arc(PX, PY, 16, 0, 7); }, 10, CHROME);
  g = b.createRadialGradient(740, 690, 20, 740, 690, 260); g.addColorStop(0, 'rgba(255,170,80,.30)'); g.addColorStop(1, 'rgba(255,170,80,0)'); b.fillStyle = g; b.fillRect(560, 480, 360, 380);
  cyl(b, () => { b.beginPath(); b.moveTo(575, 846); b.lineTo(905, 846); }, 12, CHROME);
  b.restore();
  b.save(); dome(); b.clip(); b.shadowColor = 'rgba(0,0,0,.9)'; b.shadowBlur = 40; b.lineWidth = 40; b.strokeStyle = '#000'; dome(); b.stroke(); b.restore();
  // krom-rist under kuplen
  for (let k = 0; k < 4; k++) bar(b, 222, 712 + k * 12, 636, 9);
  // titelpanel med vælgertaster i midten
  cyl(b, () => rr(b, 196, 770, 688, 536, 22), 16, CHROME); rr(b, 205, 779, 670, 518, 16); g = b.createLinearGradient(0, 779, 0, 1297); g.addColorStop(0, '#2a1a12'); g.addColorStop(1, '#120a06'); b.fillStyle = g; b.fill();
  rr(b, 486, 842, 108, 448, 10); g = b.createLinearGradient(486, 0, 594, 0); g.addColorStop(0, '#6d7184'); g.addColorStop(.5, '#e6e8f2'); g.addColorStop(1, '#6d7184'); b.fillStyle = g; b.fill();
  rr(b, 492, 848, 96, 436, 8); b.fillStyle = '#1a0606'; b.fill();
  for (const x of [196, 860]) { rr(b, x - 8, 760, 32, 556, 10); g = b.createLinearGradient(x - 8, 0, x + 24, 0); g.addColorStop(0, '#4a4d5c'); g.addColorStop(.5, '#f2f3f9'); g.addColorStop(1, '#4a4d5c'); b.fillStyle = g; b.fill(); for (let y = 776; y < 1304; y += 14) { b.fillStyle = 'rgba(0,0,0,.25)'; b.fillRect(x - 6, y, 28, 3); } }
  // kromgitter med display (200 lavere end før)
  b.save(); b.translate(0, 200);
  rr(b, 210, 1118, 660, 136, 12); b.fillStyle = '#140a06'; b.fill();
  for (let x = 216; x < 866; x += 13) { g = b.createLinearGradient(x, 0, x + 10, 0); g.addColorStop(0, '#5a5d6e'); g.addColorStop(.5, '#f2f3f9'); g.addColorStop(1, '#4a4c5a'); b.fillStyle = g; b.fillRect(x, 1122, 10, 128); }
  b.fillStyle = 'rgba(200,20,20,.55)'; for (let x = 222; x < 866; x += 39) b.fillRect(x, 1200, 6, 50);
  for (const [x, w] of [[214, 104], [762, 104]]) { cyl(b, () => rr(b, x, 1150, w, 68, 10), 10, CHROME); rr(b, x + 5, 1155, w - 10, 58, 7); g = b.createLinearGradient(0, 1155, 0, 1213); g.addColorStop(0, '#0e2a1c'); g.addColorStop(1, '#051a10'); b.fillStyle = g; b.fill(); }
  cyl(b, () => rr(b, 330, 1132, 420, 108, 12), 12, CHROME); rr(b, 336, 1138, 408, 96, 9); g = b.createLinearGradient(0, 1138, 0, 1234); g.addColorStop(0, '#fff3a0'); g.addColorStop(.5, '#ffd23a'); g.addColorStop(1, '#e8a810'); b.fillStyle = g; b.fill();
  b.restore();
  // inden for U-røret: mørk, glat front (knapperne står frit); gitteret sidder uden for lysbuen
  const inner = () => { b.beginPath(); b.moveTo(UX1 + 4, UT); b.lineTo(UX1 + 4, UC); b.ellipse(cx, UC, UR - 4, URY - 4, 0, Math.PI, 0, true); b.lineTo(UX2 - 4, UT); b.closePath(); };
  b.save(); inner(); b.clip(); g = b.createRadialGradient(cx, 1560, 30, cx, 1560, 300); g.addColorStop(0, '#2e1c10'); g.addColorStop(1, '#0c0604'); b.fillStyle = g; b.fillRect(0, UT, W, 600);
  g = b.createLinearGradient(0, UT, 0, UT + 160); g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, UT, W, 160); b.restore();
  { const o = UW / 2 + 3; b.save(); b.beginPath(); b.rect(176, UT, W - 352, 1772 - UT);
    b.moveTo(UX1 - o, UT); b.lineTo(UX1 - o, UC); b.ellipse(cx, UC, UR + o, URY + o, 0, Math.PI, 0, true); b.lineTo(UX2 + o, UT); b.closePath(); b.clip('evenodd');
    g = b.createLinearGradient(0, UT, 0, 1772); g.addColorStop(0, '#3a2c18'); g.addColorStop(1, '#1a1208'); b.fillStyle = g; b.fillRect(176, UT, W - 352, 1772 - UT);
    for (let y = UT; y < 1772; y += 6) for (let x = 176; x < W - 176; x += 6) { b.fillStyle = (x + y) % 12 ? 'rgba(0,0,0,.2)' : 'rgba(255,230,180,.07)'; b.fillRect(x, y, 3, 3); }
    for (let k = -12; k < 16; k++) { cyl(b, () => { b.beginPath(); b.moveTo(176 + k * 56, UT); b.lineTo(176 + k * 56 + 420, UT + 420); }, 6, CHROME); cyl(b, () => { b.beginPath(); b.moveTo(W - 176 - k * 56, UT); b.lineTo(W - 176 - k * 56 - 420, UT + 420); }, 6, CHROME); }
    g = b.createLinearGradient(0, UT, 0, UT + 120); g.addColorStop(0, 'rgba(20,10,4,.85)'); g.addColorStop(1, 'rgba(20,10,4,0)'); b.fillStyle = g; b.fillRect(0, UT, W, 120);
    b.restore(); }
  cyl(b, () => uPath(b), UW + 2, GLASS);
  // medaljon (afspil/pause) og forrige/næste
  cyl(b, () => { b.beginPath(); b.arc(cx, MY, 56, 0, 7); }, 14, CHROME);
  g = b.createRadialGradient(cx - 14, MY - 16, 4, cx, MY, 50); g.addColorStop(0, '#ff7a5a'); g.addColorStop(.6, '#c41810'); g.addColorStop(1, '#5a0404'); b.beginPath(); b.arc(cx, MY, 49, 0, 7); b.fillStyle = g; b.fill();
  b.save(); b.translate(cx, MY); b.fillStyle = 'rgba(255,200,60,.35)'; b.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 17 : 44, a = i * Math.PI / 8 - Math.PI / 2; b.lineTo(Math.cos(a) * r, Math.sin(a) * r); } b.fill(); b.restore();
  for (const [x, d] of [[436, -1], [644, 1]]) { cyl(b, () => { b.beginPath(); b.arc(x, MY, 32, 0, 7); }, 10, CHROME); g = b.createRadialGradient(x, MY - 9, 3, x, MY, 28); g.addColorStop(0, '#fffef6'); g.addColorStop(.5, '#f4e8c8'); g.addColorStop(1, '#b89a5e'); b.beginPath(); b.arc(x, MY, 27, 0, 7); b.fillStyle = g; b.fill();
    b.fillStyle = '#8a1408'; b.beginPath(); b.moveTo(x + d * 9, MY); b.lineTo(x - d * 7, MY - 11); b.lineTo(x - d * 7, MY + 11); b.fill(); b.fillRect(d < 0 ? x - 13 : x + 9, MY - 11, 4, 22); }
  // sokkel med plads til pauseskærmens knapper
  bar(b, MX, 1772, W - 2 * MX, 22);
  rr(b, MX + 30, 1794, W - 2 * MX - 60, 110, [0, 0, 26, 26]); g = b.createLinearGradient(0, 1794, 0, 1904); g.addColorStop(0, '#3a1608'); g.addColorStop(1, '#120603'); b.fillStyle = g; b.fill();
  for (const x of [MX + 60, W - MX - 160]) { rr(b, x, 1800, 100, 90, 14); g = b.createLinearGradient(x, 0, x + 100, 0); g.addColorStop(0, '#4a4d5c'); g.addColorStop(.5, '#e6e8f2'); g.addColorStop(1, '#4a4d5c'); b.fillStyle = g; b.fill(); }
  rr(b, 250, 1780, 580, 92, 46); g = b.createLinearGradient(0, 1780, 0, 1872); g.addColorStop(0, '#0b0b12'); g.addColorStop(1, '#1c1d2c'); b.fillStyle = g; b.fill();
  cyl(b, () => rr(b, 250, 1780, 580, 92, 46), 10, CHROME);
}

// ---------- Plader (EP'er) ----------
const IMG = new Map();
function img(url) { if (!url) return null; let m = IMG.get(url); if (!m) { m = new Image(); m.decoding = 'async'; m.src = url; IMG.set(url, m); if (IMG.size > 60) IMG.delete(IMG.keys().next().value); } return m.complete && m.naturalWidth ? m : null; }
const COLS = [['#2a7d5a', '#0a2a1c'], ['#7a3fff', '#1e0b4a'], ['#ff9a3a', '#7a2a00'], ['#ffd34a', '#7a5a00'], ['#2a4d8a', '#0b1636'], ['#e0408a', '#4a0b2a'], ['#28c8ff', '#063a55'], ['#1aa36b', '#053a24'], ['#c3162f', '#4a0613'], ['#b8bccf', '#3a3d4c']];
const SH = (() => { const s = document.createElement('canvas'); s.width = s.height = 200; const x = s.getContext('2d', CPU); const g = x.createRadialGradient(100, 100, 56, 100, 100, 100); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 200, 200); return s; })();
// art: billed-URL eller [farve1, farve2]
function disc(c, x, y, rx, ry, rot, art, lift = 0, fx = true) {
  if (fx) c.drawImage(SH, x - rx * 1.3 + 8 + lift * .6, y - ry * 1.3 + 12 + lift, rx * 2.6, ry * 2.6);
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
  if (!fx) return;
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

// ---------- Udseende (ligger her, så tegning og layout altid har samme version) ----------
const CSS = `@font-face{font-family:JbRetro;src:url(jb-bebas.woff2) format('woff2');font-display:swap}
@font-face{font-family:JbScript;src:url(jb-script.woff2) format('woff2');font-display:swap}
/* ---------- Jukebox-skin (jukebox.js) – 1080×1920-tegning skaleret til skærmen ---------- */
:root.ds2 .ph-saver .pm.jbm>.jbx{position:absolute!important;inset:0!important;z-index:5;background:#0a0605;overflow:hidden}
.jbx-s{position:absolute;left:50%;top:0;width:1080px;height:1920px;transform-origin:50% 0;transform:translateX(-50%) scale(var(--jbs,.5));font-family:JbRetro,Outfit,system-ui,sans-serif;color:#fff}
.jbx-s canvas{position:absolute;display:block}
.jbx-base{left:0;top:0;width:1080px;height:1920px}
.jbx-rec{left:238px;top:404px;width:760px;height:380px;transform:scale(.78);transform-origin:0 0}
.jbx-glow{left:0;top:0;width:1080px;height:1920px;pointer-events:none}
.jbx-gls{left:0;top:0;width:1080px;height:1920px;pointer-events:none}
.jbx-top{left:340px;top:10px;width:400px;height:220px;pointer-events:none}
.jbx-date{position:absolute;left:0;right:0;top:376px;text-align:center;font-size:24px;letter-spacing:.22em;color:#ffd27a;text-transform:uppercase;opacity:.85}
.jbx-disco{position:absolute;left:24px;top:20px;height:54px;padding:0 20px;border-radius:27px;background:linear-gradient(#f2f4fb,#8a8fa3 55%,#d9dce8);border:0;color:#1a1c28;font:400 26px JbRetro,Outfit,system-ui,sans-serif;letter-spacing:1px;box-shadow:0 2px 0 #0008,inset 0 1px 0 #fff}
.jbx-disco.on{color:#fff;background:linear-gradient(90deg,#ff3a8a,#ffb03a,#3aff9a,#3ab0ff,#b03aff);box-shadow:0 0 14px #ff6ad0,inset 0 1px 0 #fff8;text-shadow:0 1px 2px #0008}
.jbx-skin{position:absolute;right:24px;top:20px;height:54px;padding:0 20px;border-radius:27px;background:linear-gradient(#f2f4fb,#8a8fa3 55%,#d9dce8);border:0;color:#1a1c28;font:400 26px JbRetro,Outfit,system-ui,sans-serif;box-shadow:0 2px 0 #0008,inset 0 1px 0 #fff}
/* display i kromgitteret */
.jbx-meta{position:absolute;left:350px;width:380px;top:1346px;height:82px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#5a0c06;text-align:center;transition:opacity .4s}
.jbx-meta.ch{opacity:0}
.jbx-t{font-size:38px;font-weight:400;width:100%;overflow:hidden;white-space:nowrap}
.jbx-t span{display:inline-block;padding-left:100%;animation:jbmq var(--d,12s) linear infinite;will-change:transform}
@keyframes jbmq{from{transform:translateX(0)}to{transform:translateX(-100%)}}
.jbx-a{font-size:25px;font-weight:400;color:#7a2a0a;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jbx-bar{display:block;width:84%;height:5px;border-radius:3px;background:#a0600a55;position:relative;margin-top:4px}
.jbx-bar b{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:#a01208}
.jbx-tl,.jbx-tr{position:absolute;top:1355px;width:94px;height:58px;line-height:60px;text-align:center;font:400 46px JbRetro,Outfit,sans-serif;letter-spacing:1px;color:#7dffb8;text-shadow:0 0 8px #3fff9a;white-space:nowrap;overflow:hidden}
.jbx-tl{left:219px}.jbx-tr{left:767px}
.jbx-ui{position:absolute;inset:0;pointer-events:none}
.jbx-ui>*{pointer-events:auto}
/* forrige / medaljon / næste */
.jbx-hit{position:absolute;top:1628px;width:68px;height:68px;border:0;background:transparent;border-radius:50%}
.jbx-hit.prev{left:402px}.jbx-hit.next{left:610px}
.jbx-hit.play{left:480px;top:1602px;width:120px;height:120px;display:grid;place-items:center}
.jbx-hit.play::before{content:'';width:0;height:0;border-left:30px solid #fff;border-top:19px solid transparent;border-bottom:19px solid transparent;margin-left:7px;filter:drop-shadow(0 2px 0 #5a0404)}
.jbx-hit.play.pause::before{width:9px;height:36px;border:0;margin:0;background:#fff;box-shadow:16px 0 0 #fff;transform:translateX(-8px)}
/* rum som krom-taster øverst i gitterfronten */
.jbx-rooms{position:absolute;left:352px;right:352px;top:1464px;display:grid;gap:7px;grid-auto-rows:42px}
.jbx-rooms button{touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;position:relative;min-width:0;border-radius:6px;font:400 21px JbRetro,Outfit,system-ui,sans-serif;color:#3a2a1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:8px 5px 0;border:3px solid #c9ccda;border-color:#f4f5fb #6d7184 #4a4d5c #d9dce8;background:linear-gradient(#fffdf6,#f1e7cf 60%,#d9c9a6);box-shadow:inset 0 -4px 0 #bfae88,0 3px 0 #1a1208}
.jbx-rooms button::before{content:"";position:absolute;left:50%;top:5px;width:18px;height:4px;margin-left:-9px;border-radius:2px;background:#5a1a10;box-shadow:inset 0 1px 1px #000}
.jbx-rooms button.on::before{background:#ff3a1a;box-shadow:0 0 6px #ff3a1a}
.jbx-rooms button.on{background:radial-gradient(ellipse at 50% 30%,#fff8d0,#ffd04a 55%,#f09a18);color:#4a1a00;border-color:#fffbe0 #8a6a3a #6a4a1a #e6d0a0;box-shadow:inset 0 -4px 0 #c8761a,0 3px 0 #1a1208,0 0 14px #ffb03acc}
.jbx-rooms button.sel{background:radial-gradient(ellipse at 50% 30%,#eaf8ff,#6ad0ff 55%,#2a8ae8);color:#06204a;border-color:#f0fbff #3a6a9a #1a4a7a #a0d0f0;box-shadow:inset 0 -4px 0 #1a6ac8,0 3px 0 #1a1208,0 0 14px #3ab0ffcc}
.jbx-rooms button.sel::before{background:#3ad0ff;box-shadow:0 0 6px #3ad0ff}
.jbx-vol.sel i b{background:repeating-linear-gradient(90deg,transparent 0 9px,#0a0603 9px 12px),linear-gradient(90deg,#6ae8ff,#3ab0ff 60%,#3a6aff);box-shadow:0 0 8px #3ab0ff}
.jbx-vol.sel span{color:#9adcff}
.jbx-rooms button.hold{transform:translateY(2px);filter:saturate(.4) brightness(.85);transition:filter .6s linear,transform .1s}
.jbx-vol{box-sizing:border-box;position:absolute;left:352px;right:352px;top:1560px;height:44px;display:flex;align-items:center;gap:12px}
.jbx-vol button{width:44px;height:44px;border-radius:50%;border:0;background:radial-gradient(circle at 38% 30%,#ffffff,#c9ccda 45%,#5a5d6e);color:#20222f;font:400 26px/1 JbRetro,Outfit,system-ui,sans-serif;box-shadow:0 3px 0 #1a1208,0 0 0 3px #2a1a0e}
.jbx-vol i{flex:1;min-width:0;height:18px;border-radius:4px;background:repeating-linear-gradient(90deg,#3a1a0a 0 9px,#0a0603 9px 12px);box-shadow:inset 0 1px 3px #000,0 0 0 2px #6a4a2a;position:relative;overflow:hidden}
.jbx-vol i b{position:absolute;left:0;top:0;bottom:0;background:repeating-linear-gradient(90deg,transparent 0 9px,#0a0603 9px 12px),linear-gradient(90deg,#7dff6a,#ffd23a 60%,#ff3a1a);box-shadow:0 0 8px #ffb03a}
.jbx-vol span{font-size:32px;font-weight:300;width:40px;text-align:right;color:#ffe2b0}
/* titelpanel: søgning øverst, vælgertaster i midten, titelstrimler til siderne */
.jbx-q{box-sizing:border-box;position:absolute;left:216px;right:216px;top:786px;height:50px;border-radius:25px;background:#0a0603;box-shadow:inset 0 2px 4px #000,0 0 0 3px #b9bdcf,0 0 0 5px #4a4d5c;display:flex;align-items:center;gap:12px;padding:0 8px 0 20px;color:#e8cfa0}
.jbx-q input{flex:1;min-width:0;height:100%;border:0;background:transparent;color:#fff;font:400 27px JbRetro,Outfit,system-ui,sans-serif;outline:none}
.jbx-q input::placeholder{color:#a08a6a}
.jbx-n{font-size:20px;color:#a08a6a}
.jbx-clr{display:none;width:38px;height:38px;border-radius:50%;border:0;background:#3a2a1a;color:#ffe2b0;font:400 26px/1 JbRetro,Outfit,system-ui,sans-serif}
.jbx-q.has .jbx-clr{display:block}
.jbx-djb{display:none;height:40px;padding:0 14px;border-radius:20px;border:0;background:radial-gradient(ellipse at 50% 30%,#ffe0c8,#ff5a2a 55%,#c41810);color:#fff;font:400 22px JbRetro,Outfit,sans-serif;white-space:nowrap;box-shadow:0 0 10px #ff4a1a99}
.jbx-q.dj .jbx-djb{display:block}
.jbx-djb.busy{animation:jbDjP 1s ease-in-out infinite alternate}
@keyframes jbDjP{from{opacity:.55}to{opacity:1}}.jbx-q.has .jbx-n{display:none}
.jbx-cats{position:absolute;z-index:3;left:496px;width:88px;top:852px;height:428px;display:flex;flex-direction:column;gap:8px}
.jbx-cats button{flex:1;height:auto;min-width:0;overflow:hidden;padding:0 2px;border-radius:5px;border:3px solid;border-color:#f4f5fb #6d7184 #4a4d5c #d9dce8;background:linear-gradient(#f4e6c8,#d8bf8e);color:#6a1208;font:400 25px/1.1 JbRetro,Outfit,system-ui,sans-serif;box-shadow:inset 0 -4px 0 #b8975a,0 2px 0 #000}
.jbx-cats button.on{background:radial-gradient(ellipse at 50% 35%,#ffe0c8,#ff5a2a 55%,#c41810);color:#fff;border-color:#fff0e8 #8a3a2a #6a1a10 #f0b8a8;box-shadow:inset 0 -4px 0 #8a0c06,0 2px 0 #000,0 0 14px #ff4a1acc;text-shadow:0 1px 0 #6a0806}
.jbx-list{position:absolute;z-index:1;left:214px;right:214px;top:850px;height:440px;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;column-gap:120px;row-gap:8px;grid-auto-rows:64px;align-content:start;overscroll-behavior:contain;scrollbar-width:none}
.jbx-list::-webkit-scrollbar{display:none}
.ph-saver .jbx-list,.ph-saver .jbx-list *{touch-action:pan-y!important}
.jbx-it{position:relative;display:flex;align-items:center;gap:8px;padding:0 8px 0 0;border-radius:2px;background:linear-gradient(#fffef8,#f4ecd8);border:0;color:#2a1a10;text-align:left;min-width:0;overflow:hidden;box-shadow:inset 0 3px 0 #fff,inset 0 4px 0 #c41810,inset 0 -4px 0 #c41810,0 2px 0 #1a1208}
.jbx-it:nth-child(even) em{order:4;box-shadow:inset 2px 0 0 #6a0806}.jbx-it:nth-child(even) i{order:1}.jbx-it:nth-child(even){padding:0 0 0 8px}
.jbx-ui button:active,.jbx-ui .jbx-it:active{transform:translateY(2px) scale(.98);filter:brightness(1.15)}
.jbx-it.on{background:linear-gradient(#fff8d8,#ffe08a);box-shadow:inset 0 4px 0 #c41810,inset 0 -4px 0 #c41810,0 0 12px #ffb03acc}
.jbx-it i{order:3;width:42px;height:42px;border-radius:3px;flex:none;background-size:cover;background-position:center;box-shadow:0 0 0 1px #c9b896}
.jbx-it em{order:1;align-self:stretch;flex:none;width:40px;display:grid;place-items:center;font:400 22px JbRetro,Outfit,system-ui,sans-serif;font-style:normal;color:#fff;background:linear-gradient(#e0301e,#9a0e08);box-shadow:inset -2px 0 0 #6a0806}
.jbx-it i.q{position:relative;width:50px!important;height:50px!important}
.jbx-it i.q::after{content:'+';position:absolute;right:-2px;bottom:-2px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:400 24px/1 JbRetro,Outfit,sans-serif;color:#fff;background:radial-gradient(circle at 40% 30%,#ff8a6a,#c41810 70%);box-shadow:0 0 0 2px #f4f5fb,0 2px 3px #0008}
.jbx-it i.q.qd::after{content:'✓';font:700 16px/1 Outfit,sans-serif;background:radial-gradient(circle at 40% 30%,#8affb0,#16a35a 70%)}
.jbx-it i.q:active{transform:scale(.92)}
.jbx-it i.jbx-del,.jbx-it i.jbx-now{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font:400 30px/1 Outfit,sans-serif;font-style:normal;flex:none}
.jbx-it i.jbx-del{color:#fff;background:radial-gradient(circle at 40% 30%,#ff8a6a,#c41810 70%);box-shadow:0 0 0 2px #f4f5fb,0 2px 3px #0008}
.jbx-it i.jbx-del:active{transform:scale(.9)}
.jbx-it i.jbx-now{color:#c41810;font-size:22px}
.jbx-it span{order:2;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;justify-content:center;gap:3px;padding:7px 0 6px;box-sizing:border-box;height:100%;overflow:hidden}
.jbx-it b{font:400 23px/1 JbRetro,Outfit,system-ui,sans-serif;color:#3a1a0e;max-width:100%;padding:0 4px;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jbx-it small{font:400 16px/1.1 Outfit,system-ui,sans-serif;max-width:100%;padding:0 4px;box-sizing:border-box;color:#7a5a3a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jbx-empty{grid-column:1;line-height:1.3;padding:24px;text-align:center;color:#c9a878;font-size:26px}
`;

// ---------- Selve skinnet ----------
export function mountJukebox(host) {
  try { document.fonts.load('700 104px JbScript'); document.fonts.load('400 20px JbRetro'); } catch (e) { /* ingen font-API */ }
  let st0 = document.getElementById('jbx-css'); if (!st0) { st0 = document.createElement('style'); st0.id = 'jbx-css'; document.head.appendChild(st0); } if (st0.textContent !== CSS) st0.textContent = CSS;
  const root = document.createElement('div'); root.className = 'jbx'; root.setAttribute('data-nocap', '');
  root.innerHTML = `<div class="jbx-s"><canvas class="jbx-base" width="${W}" height="${H}"></canvas><canvas class="jbx-rec" width="${WIN.w}" height="${WIN.h}"></canvas><canvas class="jbx-glow" width="${W / 2}" height="${H / 2}"></canvas><canvas class="jbx-gls" width="${W / 2}" height="${H / 2}"></canvas><canvas class="jbx-top" width="400" height="220"></canvas>
<div class="jbx-date"></div><button class="jbx-skin" data-act="jbSkin" aria-label="Skift til pladen">◐ Plade</button>
<div class="jbx-meta"><b class="jbx-t"></b><span class="jbx-a"></span><i class="jbx-bar"><b></b></i></div><div class="jbx-tl"></div><div class="jbx-tr"></div>
<div class="jbx-ui"><button class="jbx-disco" data-act="jbDisco" data-disco aria-label="Festlys">✦ DISCO</button><button class="jbx-hit prev" data-act="jbCtl" data-k="prev" aria-label="Forrige"></button><button class="jbx-hit play" data-act="jbCtl" data-k="play" aria-label="Afspil/pause"></button><button class="jbx-hit next" data-act="jbCtl" data-k="next" aria-label="Næste"></button>
<div class="jbx-rooms"></div><div class="jbx-vol"><button data-act="jbCtl" data-k="vdn" aria-label="Lavere">−</button><i><b></b></i><button data-act="jbCtl" data-k="vup" aria-label="Højere">+</button><span></span></div>
<div class="jbx-cats"></div><label class="jbx-q"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="text" enterkeyhint="search" autocomplete="off" data-jbq><span class="jbx-n"></span><button class="jbx-clr" data-act="jbClr" aria-label="Ryd">×</button><button class="jbx-djb" data-act="jbDj" aria-label="Lad Gemini vælge musik">🎧 DJ</button></label>
<div class="jbx-list"></div></div></div>`;
  host.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const base = $('.jbx-base').getContext('2d', CPU), rc = $('.jbx-rec').getContext('2d'), gc = $('.jbx-glow').getContext('2d');
  drawBase(base); drawCrest($('.jbx-top').getContext('2d', CPU)); drawGlass($('.jbx-gls').getContext('2d', CPU));
  const S = { playing: false, art: null, title: '', ch: null, spin: 0, rack: [], sig: {}, beat: 0, alive: true, last: 0, lastRec: 0, hue0: Math.random() * 360 };

  // ---------- Lyset ----------
  // Rør, glød, ringe og skilt tegnes ÉN gang (af processoren) som lag. Hvert billede farves rørene blot om og lægges
  // på med grafikkortet, og kun de små lysklatter og glimt, der bevæger sig, tegnes. Det holder vægskærmen glat.
  const HW = W / 2, HH = H / 2;
  const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function bloom(src) { // blød glød: nedskaleret i trin og lagt oven på originalen
    const q = mkc(W / 4, H / 4), e = mkc(W / 8, H / 8), f = mkc(W / 16, H / 16);
    q.getContext('2d', CPU).drawImage(src, 0, 0, W / 4, H / 4); e.getContext('2d', CPU).drawImage(q, 0, 0, W / 8, H / 8); f.getContext('2d', CPU).drawImage(e, 0, 0, W / 16, H / 16);
    const out = mkc(HW, HH), o = out.getContext('2d', CPU); o.imageSmoothingQuality = 'high'; o.globalCompositeOperation = 'lighter';
    o.globalAlpha = .55; o.drawImage(f, 0, 0, HW, HH); o.globalAlpha = .6; o.drawImage(e, 0, 0, HW, HH); o.globalAlpha = .55; o.drawImage(q, 0, 0, HW, HH); o.globalAlpha = 1; o.drawImage(src, 0, 0); return out; }
  function bandsOut(c) { const x = c.getContext('2d', CPU); x.save(); x.setTransform(.5, 0, 0, .5, 0, 0); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
    for (const [y0, y1] of BANDS) for (const x0 of [MX - 18, W - MX - 168]) { const w = 186, n = y1 - y0 > 80 ? 3 : 1, h = (y1 - y0) / (n * 2 - 1);
      for (let k = 0; k < n * 2 - 1; k++) { const y = y0 + k * h; x.beginPath(); if (k % 2 === 0) x.roundRect(x0, y, w, h, h / 2); else x.rect(x0 + 10, y - 1, w - 20, h + 2); x.fill(); } }
    x.restore(); return c; }
  const layer = (fn) => { const c = mkc(HW, HH), x = c.getContext('2d', CPU); x.setTransform(.5, 0, 0, .5, 0, 0); x.lineCap = 'butt'; x.lineJoin = 'round'; fn(x); return c; };
  const TUBES = [{ p: (c) => arch(c, T1, TB), pts: archPts(T1), w: TW, dh: 0, dir: 1 }, { p: (c) => arch(c, T2, TB), pts: archPts(T2), w: TW, dh: 48, dir: -1 }, { p: (c) => uPath(c), pts: uPts(), w: UW, dh: 24, dir: 1, tray: true }];
  // rørets form som hvid maske (farves hvert billede), med glød
  for (const tb of TUBES) tb.mask = bandsOut(bloom(layer((x) => {
    for (let i = 0; i < 6; i++) { const k = i / 5; x.globalAlpha = .3; x.lineWidth = tb.w * (1.15 - k * .85); x.strokeStyle = '#fff'; tb.p(x); x.stroke(); }
    if (tb.tray) { x.globalAlpha = 1; x.lineWidth = 6; x.beginPath(); x.roundRect(244, 1774, 592, 104, 52); x.stroke(); } })));
  // den hvide kerne i alle rør
  const CORE = bandsOut(bloom(layer((x) => { for (const tb of TUBES) { x.globalAlpha = .55; x.lineWidth = tb.w * .28; x.strokeStyle = '#fff6fb'; tb.p(x); x.stroke(); x.globalAlpha = .9; x.lineWidth = tb.w * .1; tb.p(x); x.stroke(); } })));
  // faste farvede lys: ring om pladen og medaljonen
  const STAT = bloom(layer((x) => { x.lineWidth = 5; x.strokeStyle = '#ffb04a'; x.beginPath(); x.arc(cx, MY, 62, 0, 7); x.stroke();
    x.save(); x.translate(RX, RY); x.scale(RS, RS); x.translate(-WIN.x, -WIN.y); x.lineWidth = 4; x.strokeStyle = 'rgba(255,190,90,.9)'; x.beginPath(); x.arc(PX, PY, 146, 0, 7); x.stroke(); x.restore(); }));
  const CREST = bloom(layer((x) => { x.fillStyle = '#ff3a20'; x.beginPath(); x.moveTo(cx - 40, 170); x.lineTo(cx - 40, 76); x.quadraticCurveTo(cx - 40, 34, cx, 32); x.quadraticCurveTo(cx + 40, 34, cx + 40, 76); x.lineTo(cx + 40, 170); x.fill(); }));
  // neonskiltet: skrift og noder hver for sig (så de kan flimre hver for sig); tegnes igen, når skriften er hentet
  let SIGN = null, NOTES = null;
  const drawSign = () => { SIGN = bloom(layer((x) => { x.font = '700 104px JbScript, "Dancing Script", cursive'; x.textAlign = 'center'; x.lineWidth = 7; x.strokeStyle = 'hsl(335 100% 64%)'; x.strokeText('Jukebox', cx, 352); x.lineWidth = 2.5; x.strokeStyle = '#ffeaf3'; x.strokeText('Jukebox', cx, 352); }));
    NOTES = bloom(layer((x) => { x.lineCap = 'round'; for (const [px, py, sz, m] of [[318, 300, 1, 1], [762, 296, .9, -1]]) { x.save(); x.translate(px, py); x.scale(sz * m, sz); x.rotate(-.12);
      for (const [lw, col] of [[7, 'hsl(205 100% 62%)'], [2.5, '#eaf6ff']]) { x.lineWidth = lw; x.strokeStyle = col; x.beginPath(); x.ellipse(-14, 40, 14, 10, -.4, 0, 7); x.moveTo(0, 38); x.lineTo(0, -16); x.lineTo(40, -26); x.lineTo(40, 28); x.moveTo(54, 30); x.ellipse(26, 30, 14, 10, -.4, 0, 7); x.stroke(); } x.restore(); } })); };
  drawSign(); try { document.fonts.load('700 104px JbScript').then(drawSign).catch(() => {}); } catch (e) { /* ingen font-API */ }
  // små billeder til glimt og lysklatter
  const SPR = (() => { const c = mkc(64, 64), x = c.getContext('2d', CPU); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
  const CROSS = (() => { const c = mkc(64, 64), x = c.getContext('2d', CPU); for (const [x0, y0, x1, y1] of [[0, 32, 64, 32], [32, 0, 32, 64]]) { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); }
    x.drawImage(SPR, 22, 22, 20, 20); return c; })();
  function tint(tb, h) { const hh = Math.round(h); if (tb.sh === hh) return tb.spr; tb.sh = hh; const c = tb.spr || (tb.spr = mkc(64, 64)); const x = c.getContext('2d', CPU); x.clearRect(0, 0, 64, 64); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.25, `hsla(${hh},100%,80%,.8)`); g.addColorStop(.6, `hsla(${hh},100%,60%,.3)`); g.addColorStop(1, `hsla(${hh},100%,55%,0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }
  const SPK = Array.from({ length: 40 }, (_, i) => ({ tb: i % 3, u: Math.random(), f: .6 + Math.random() * 1.2, ph: Math.random() * 6, s: .6 + Math.random() * .8 }));
  const inBand = (q) => BANDS.some(([y0, y1]) => q[1] > y0 - 6 && q[1] < y1 + 6) && (q[0] < 215 || q[0] > W - 215);
  const tmp = mkc(HW, HH), tx = tmp.getContext('2d');
  function neon(t, beat, run) {
    const hue = (S.hue0 + t * 0.012) % 360;
    gc.setTransform(1, 0, 0, 1, 0, 0); gc.globalCompositeOperation = 'source-over'; gc.globalAlpha = 1; gc.clearRect(0, 0, HW, HH); gc.globalCompositeOperation = 'lighter';
    // rørene: masken farves og lægges på
    for (const tb of TUBES) { const h = (hue + tb.dh) % 360; tx.globalCompositeOperation = 'copy'; tx.drawImage(tb.mask, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = `hsl(${h | 0},100%,${56 + beat * 6 | 0}%)`; tx.fillRect(0, 0, HW, HH); gc.globalAlpha = .9 + beat * .1; gc.drawImage(tmp, 0, 0); }
    gc.globalAlpha = .85; gc.drawImage(CORE, 0, 0); gc.globalAlpha = 1; gc.drawImage(STAT, 0, 0); gc.globalAlpha = .55 + beat * .3; gc.drawImage(CREST, 0, 0);
    // skiltet med flimmer en gang imellem
    if (!S.flk || t > S.flk.end + S.flk.gap) S.flk = { at: t, end: t + 700, gap: 7000 + Math.random() * 9000, part: Math.random() < .5 ? 0 : 1 };
    const fl = t < S.flk.end ? (Math.sin((t - S.flk.at) * .09) > .1 ? 1 : .15) : 1;
    gc.globalAlpha = (S.flk.part === 0 ? fl : 1) * (.9 + beat * .1); gc.drawImage(SIGN, 0, 0); gc.globalAlpha = S.flk.part === 1 ? fl : 1; gc.drawImage(NOTES, 0, 0);
    gc.setTransform(.5, 0, 0, .5, 0, 0);
    // bløde lysklatter, der løber langs rørene (klokkeformet styrke – ingen kanter)
    for (const tb of TUBES) { const h = (hue + tb.dh) % 360, P = tb.pts, n = P.length, len = n * 8, Lm = 640, N = 12, sz = tb.w * 1.9, spr = tint(tb, h);
      for (let k = 0; k < 2; k++) { const c = (((tb.dir * run + k * len / 2) % len) + len) % len;
        for (let j = -N; j <= N; j++) { const q = P[((Math.floor((c + j * Lm / (2 * N)) / 8) % n) + n) % n]; if (inBand(q)) continue; const f = j / N; gc.globalAlpha = Math.exp(-f * f * 3.2) * .55; gc.drawImage(spr, q[0] - sz / 2, q[1] - sz / 2, sz, sz); } } }
    // funklen i rørene og ved skiltet
    for (const s of SPK) { const P = TUBES[s.tb].pts, q = P[Math.floor(s.u * (P.length - 1))]; if (inBand(q)) continue; const w = .5 - .5 * Math.cos(t / 1000 * s.f + s.ph), k = w * w * w; if (k < .03) continue;
      const R = (5 + k * 9) * s.s * 2.2; gc.globalAlpha = k * .9; gc.drawImage(SPR, q[0] - R, q[1] - R, R * 2, R * 2); if (k > .55) { gc.globalAlpha = (k - .55) * 1.6; gc.drawImage(CROSS, q[0] - R * 1.3, q[1] - R * 1.3, R * 2.6, R * 2.6); } }
    for (const [x, y, f, ph] of [[436, 262, 1.1, 0], [668, 300, .8, 2], [560, 386, 1.3, 4], [300, 372, .9, 5.2]]) { const w = .5 - .5 * Math.cos(t / 1000 * f + ph), k = w * w * w * w; if (k < .05) continue; const r = 14 + k * 30; gc.globalAlpha = k; gc.drawImage(CROSS, x - r, y - r, r * 2, r * 2); }
    gc.setTransform(1, 0, 0, 1, 0, 0); gc.globalAlpha = 1; gc.globalCompositeOperation = 'source-over';
  }

  // faste dele af pladeskifteren gemmes som billeder: reolen, armen og den drejende plade (pr. billede)
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const C = { rack: mk(WIN.w, WIN.h), arm: mk(WIN.w, WIN.h), sprite: null, spKey: null, rkKey: null };
  const SHINE = (() => { const c = mk(240, 240), x = c.getContext('2d', CPU); x.translate(120, 120); x.scale(112 / 160, 112 / 160); x.beginPath(); x.arc(0, 0, 158, 0, 7); x.clip(); x.rotate(-.6); const g = x.createLinearGradient(-160, 0, 160, 0); g.addColorStop(.38, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(190,225,255,.2)'); g.addColorStop(.62, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-160, -160, 320, 320); return c; })();
  { const x = C.arm.getContext('2d', CPU); x.translate(-WIN.x, -WIN.y); arm(x, 0); }
  const artKey = (a) => (typeof a === 'string' ? a + (img(a) ? '#ok' : '') : String(a));
  function fast() {
    const rk = S.rack.map(artKey).join('|');
    if (C.rkKey !== rk) { C.rkKey = rk; const x = C.rack.getContext('2d', CPU); x.clearRect(0, 0, WIN.w, WIN.h); x.save(); x.translate(-WIN.x, -WIN.y); for (let i = 0; i < SLOTS; i++) disc(x, SX(i), SY, 34, 108, 0, S.rack[i] || COLS[i % COLS.length]); x.restore(); }
    const sk = artKey(S.art);
    if (C.spKey !== sk) { C.spKey = sk; C.sprite = mk(240, 240); disc(C.sprite.getContext('2d', CPU), 120, 120, 112, 112, 0, S.art, 0, false); }
    rc.setTransform(1, 0, 0, 1, 0, 0); rc.clearRect(0, 0, WIN.w, WIN.h); rc.drawImage(C.rack, 0, 0);
    const px = PX - WIN.x, py = PY - WIN.y; rc.drawImage(SH, px - 112 * 1.3 + 8, py - 112 * 1.3 + 12, 112 * 2.6, 112 * 2.6);
    rc.save(); rc.translate(px, py); rc.rotate(S.spin); rc.drawImage(C.sprite, -120, -120); rc.restore();
    rc.drawImage(SHINE, px - 120, py - 120); rc.drawImage(C.arm, 0, 0);
  }

  function rec(now) {
    if (!S.ch) { fast(); return -1; }
    rc.setTransform(1, 0, 0, 1, 0, 0); rc.clearRect(0, 0, WIN.w, WIN.h); rc.save(); rc.translate(-WIN.x, -WIN.y);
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
  root.addEventListener('pointerdown', () => { S.hold = performance.now() + 450; }, { passive: true, capture: true });
    // Lyset tegnes ca. 30 gange i sek.; lige efter et tryk holdes en kort pause, så knappen svarer med det samme
    if (now < (S.hold || 0) || now - S.last < 32) return; const dt = Math.min(100, now - (S.last || now)); S.last = now;
    const bpm = 0.468; const ph = (now / 1000 / bpm) % 1; S.beat = S.playing ? Math.max(0, 1 - ph * 2.2) * .7 : 0;
    run += dt * (S.playing ? 0.3 : 0.08);
    const t0 = performance.now(); neon(now, S.beat, run); const cost = performance.now() - t0; S.cost = (S.cost || cost) * .95 + cost * .05; if (!S.slow && S.cost > 9) S.slow = true; else if (S.slow && S.cost < 4) S.slow = false;
    if (S.playing && !S.ch) S.spin += dt * 0.0035;
    if (S.ch || S.dirty || now - S.lastRec > (S.playing ? 48 : 2000)) { rec(now); S.lastRec = now; S.dirty = false; }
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
      $('.jbx-date').textContent = st.date || ''; $('.jbx-disco').classList.toggle('on', !!st.disco);
      { const tt = st.title || 'Intet spiller'; if (S.tt !== tt) { S.tt = tt; const sp = document.createElement('span'); sp.textContent = tt; sp.style.setProperty('--d', Math.max(8, tt.length * .38 + 6).toFixed(1) + 's'); $('.jbx-t').replaceChildren(sp); } } $('.jbx-a').textContent = st.artist || '';
      $('.jbx-meta').classList.toggle('ch', !!S.ch);
      const f = st.dur > 20000 ? 1000 : 1, mm = (v) => { v /= f; return Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0'); }, mm0 = (v) => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0'); $('.jbx-tl').textContent = st.dur ? mm(st.pos || 0) : (st.playing ? 'LIVE' : '–'); $('.jbx-tr').textContent = st.dur ? '-' + mm(Math.max(0, st.dur - (st.pos || 0))) : '♪'; for (const e of [$('.jbx-tl'), $('.jbx-tr')]) e.style.fontSize = e.textContent.length > 5 ? '36px' : '';
      $('.jbx-q').classList.toggle('has', !!(st.q || '')); $('.jbx-q').classList.toggle('dj', !!st.dj && st.cat === 'apple'); { const db = $('.jbx-djb'); db.classList.toggle('busy', !!st.djBusy); db.textContent = st.djBusy ? '🎧 Finder …' : '🎧 DJ'; }
      $('.jbx-bar b').style.width = st.dur ? Math.min(100, st.pos / st.dur * 100).toFixed(1) + '%' : '0%';
      $('.jbx-hit.play').classList.toggle('pause', !!st.playing);
      $('.jbx-vol').classList.toggle('sel', !!st.volSel); $('.jbx-vol i b').style.width = (st.volume || 0) + '%'; $('.jbx-vol span').textContent = st.volume == null ? '–' : st.volume;
      $('.jbx-rooms').style.gridTemplateColumns = `repeat(${st.rooms.length > 4 ? Math.ceil(st.rooms.length / 2) : Math.max(1, st.rooms.length)},1fr)`;
      html('.jbx-rooms', 'rooms', JSON.stringify(st.rooms), () => st.rooms.map((r) => `<button class="${r.sel ? 'on sel' : r.on ? 'on' : ''}" data-act="jbRoom" data-pid="${esc(r.id)}" aria-pressed="${r.on}">${esc(r.name)}</button>`).join(''));
      html('.jbx-cats', 'cat', st.cat, () => [['radio', 'Radio'], ['podcast', 'Podcast'], ['apple', 'Apple<br>Music'], ['playlist', 'Play-<br>lister'], ['queue', 'Kø']].map(([k, n]) => `<button class="${st.cat === k ? 'on' : ''}" data-act="jbCat" data-k="${k}">${n}</button>`).join(''));
      const inp = $('[data-jbq]'); inp.placeholder = st.ph || 'Søg …'; if (document.activeElement !== inp && inp.value !== (st.q || '')) inp.value = st.q || '';
      $('.jbx-n').textContent = st.busy ? '…' : st.items ? String(st.items.length) : '';
      html('.jbx-list', 'list', JSON.stringify([st.items, st.err]), () => st.err ? `<div class="jbx-empty">${esc(st.err)}</div>` : !st.items || !st.items.length ? `<div class="jbx-empty">${esc(st.empty || 'Intet fundet')}</div>`
        : st.items.map((x, i) => `<button class="jbx-it${x.on ? ' on' : ''}" data-act="jbPlay" data-i="${i}"><em>${'ABCDEFGHJK'[Math.floor(i / 9) % 10]}${i % 9 + 1}</em>${x.k === 'q' ? (x.on ? `<i class="jbx-now" aria-hidden="true">▶</i>` : `<i class="jbx-del" data-act="jbQDel" data-i="${i}" aria-label="Fjern fra køen">×</i>`) : `<i ${x.q ? `class="q${x.qd ? ' qd' : ''}" data-act="jbQ" data-i="${i}" aria-label="Sæt i kø" ` : ''}style="${x.img ? `background-image:url('${esc(x.img)}')` : `background:linear-gradient(135deg,${COLS[i % COLS.length][0]},#120808)`}"></i>`}<span><b>${esc(x.name)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></button>`).join(''));
    }
  };
}

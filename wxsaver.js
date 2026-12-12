// Levende vejrhimmel til pauseskærmen: himmel efter tid på døgnet, sol/måne/stjerner, skyer der driver med vinden,
// regn, sne, tåge og lyn. Tegnes i lav opløsning og højst 30 billeder i sekundet, så den store skærm ikke belastes.
let cv = null; let ctx = null; let raf = 0; let lastT = 0; let W = 0; let H = 0; let SC = 1;
let P = null; // mål-værdier
const S = { sky: null, cloud: 0, dark: 0, rain: 0, snow: 0, fog: 0, wind: 0, sun: 0, night: 0, flash: 0, nextFlash: 0 };
let drops = []; let flakes = []; let clouds = []; let stars = []; let sprites = [];

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c1, c2, t) => c1.map((v, i) => Math.round(lerp(v, c2[i], t)));
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const SKY = {
  night: [[8, 14, 32], [22, 34, 66]],
  dawn: [[58, 72, 128], [244, 160, 120]],
  day: [[46, 124, 214], [150, 200, 240]],
  dusk: [[44, 46, 104], [238, 128, 92]],
  grey: [[92, 104, 120], [168, 176, 186]],
  greyN: [[20, 24, 32], [44, 50, 60]]
};

function phase(p) {
  const now = p.at || Date.now(); const rise = p.sunrise ? +p.sunrise : 0; const set = p.sunset ? +p.sunset : 0;
  if (!rise || !set) return p.isDay ? { day: 1 } : { night: 1 };
  const m = 50 * 60000; const near = (t) => Math.max(0, 1 - Math.abs(now - t) / m);
  const dawn = near(rise); const dusk = near(set);
  const day = now > rise && now < set ? 1 - Math.max(dawn, dusk) : 0;
  const night = Math.max(0, 1 - day - dawn - dusk);
  return { dawn, dusk, day, night };
}
function skyColors(p) {
  const ph = phase(p); let top = [0, 0, 0]; let bot = [0, 0, 0]; let tot = 0;
  for (const k of ['night', 'dawn', 'day', 'dusk']) { const w = ph[k] || 0; if (!w) continue; top = top.map((v, i) => v + SKY[k][0][i] * w); bot = bot.map((v, i) => v + SKY[k][1][i] * w); tot += w; }
  top = top.map((v) => v / (tot || 1)); bot = bot.map((v) => v / (tot || 1));
  const g = Math.min(1, (p.cloud || 0) / 100 * 0.75 + (p.rain > 0 ? 0.25 : 0) + (p.kind === 'fog' ? 0.5 : 0) + (p.kind === 'thunder' ? 0.4 : 0));
  const grey = (ph.night || 0) > 0.5 ? SKY.greyN : SKY.grey;
  return { top: mix(top, grey[0], g), bot: mix(bot, grey[1], g), night: ph.night || 0, sunUp: (ph.day || 0) + (ph.dawn || 0) * 0.6 + (ph.dusk || 0) * 0.6 };
}

function makeSprite(seed, dark) {
  const c = document.createElement('canvas'); const w = 360; const h = 160; c.width = w; c.height = h; const x = c.getContext('2d');
  let r = seed; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  for (let i = 0; i < 14; i++) {
    const cx = 50 + rnd() * (w - 100); const cy = h * 0.55 + (rnd() - 0.5) * h * 0.35; const rad = 30 + rnd() * 50;
    const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rad); const v = dark ? 150 : 255;
    gr.addColorStop(0, `rgba(${v},${v},${v + (dark ? 8 : 0)},0.55)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
  }
  return c;
}

function size() {
  if (!cv) return;
  SC = 0.5; // halv opløsning – himlen er blød alligevel
  W = Math.max(1, Math.round(cv.clientWidth * SC)); H = Math.max(1, Math.round(cv.clientHeight * SC));
  cv.width = W; cv.height = H;
  stars = Array.from({ length: Math.round(W * H / 2600) }, () => ({ x: Math.random() * W, y: Math.random() * H * 0.6, r: Math.random() * 1.1 + 0.3, p: Math.random() * 6 }));
}

export function start(canvas, params) {
  stop(); cv = canvas; ctx = cv.getContext('2d'); size();
  sprites = [0, 1, 2, 3].map((i) => makeSprite(17 + i * 31, false)).concat([0, 1, 2, 3].map((i) => makeSprite(23 + i * 37, true)));
  clouds = Array.from({ length: 14 }, (_, i) => ({ x: Math.random() * 1.4 - 0.2, y: Math.random() * 0.55, s: 0.7 + Math.random() * 1.2, sp: i % 4, z: 0.4 + Math.random() * 0.6 }));
  set(params, true); lastT = 0; raf = requestAnimationFrame(frame);
  window.addEventListener('resize', size);
}
export function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; window.removeEventListener('resize', size); cv = null; ctx = null; drops = []; flakes = []; }
export function set(params, now) {
  P = params; const sc = skyColors(params);
  const k = params.kind; const rain = params.rain || 0;
  const tgt = {
    cloud: Math.min(1, Math.max((params.cloud || 0) / 100, ['rain', 'drizzle', 'snow', 'thunder'].includes(k) ? 0.75 : 0, k === 'cloud' ? 0.9 : 0)),
    dark: ['rain', 'thunder'].includes(k) || rain > 0.5 ? 1 : k === 'drizzle' ? 0.5 : 0,
    rain: k === 'snow' ? 0 : Math.min(1, rain > 0 ? 0.25 + rain / 4 : k === 'drizzle' ? 0.2 : ['rain', 'thunder'].includes(k) ? 0.45 : 0),
    snow: k === 'snow' ? Math.min(1, 0.35 + rain / 2) : 0,
    fog: k === 'fog' ? 1 : 0,
    wind: Math.min(20, params.wind || 0) * Math.sin(((params.windDir || 270) + 180) * Math.PI / 180), // positiv = mod øst (højre)
    sun: Math.max(0, sc.sunUp * (1 - Math.min(1, (params.cloud || 0) / 110))),
    night: sc.night
  };
  S.tgt = tgt; S.skyT = sc;
  if (now || !S.sky) { Object.assign(S, tgt); S.sky = { top: sc.top, bot: sc.bot }; }
}

function frame(t) {
  if (!cv) return;
  raf = requestAnimationFrame(frame);
  if (document.hidden) return;
  if (lastT && t - lastT < 33) return; // ~30 billeder/sek.
  const dt = Math.min(0.1, lastT ? (t - lastT) / 1000 : 0.033); lastT = t;
  // Glidende overgang mod målet (fx når en time vælges)
  const a = Math.min(1, dt * 1.5);
  for (const k of ['cloud', 'dark', 'rain', 'snow', 'fog', 'wind', 'sun', 'night']) S[k] = lerp(S[k], S.tgt[k], a);
  S.sky = { top: mix(S.sky.top, S.skyT.top, a), bot: mix(S.sky.bot, S.skyT.bot, a) };
  draw(t / 1000, dt);
}

function draw(time, dt) {
  const x = ctx;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgb(S.sky.top)); g.addColorStop(1, rgb(S.sky.bot));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // Stjerner og måne
  if (S.night > 0.05) {
    const vis = S.night * (1 - S.cloud * 0.85);
    for (const s of stars) { x.globalAlpha = vis * (0.55 + 0.45 * Math.sin(time * 1.3 + s.p)); x.fillStyle = '#fff'; x.fillRect(s.x, s.y, s.r, s.r); }
    x.globalAlpha = S.night * (1 - S.cloud * 0.7);
    const mx = W * 0.78; const my = H * 0.16; const mr = Math.min(W, H) * 0.045;
    const mg = x.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4); mg.addColorStop(0, 'rgba(230,236,255,0.35)'); mg.addColorStop(1, 'rgba(230,236,255,0)');
    x.fillStyle = mg; x.beginPath(); x.arc(mx, my, mr * 4, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#EEF1FA'; x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.fill();
    x.fillStyle = rgb(S.sky.top, 0.9); x.beginPath(); x.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.9, 0, Math.PI * 2); x.fill();
    x.globalAlpha = 1;
  }
  // Sol med stråleglød
  if (S.sun > 0.03) {
    const sx = W * 0.76; const sy = H * 0.15; const sr = Math.min(W, H) * 0.06;
    const pulse = 1 + Math.sin(time * 0.6) * 0.04;
    const sg = x.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 6 * pulse);
    sg.addColorStop(0, `rgba(255,244,200,${0.9 * S.sun})`); sg.addColorStop(0.25, `rgba(255,214,120,${0.35 * S.sun})`); sg.addColorStop(1, 'rgba(255,200,120,0)');
    x.fillStyle = sg; x.beginPath(); x.arc(sx, sy, sr * 6 * pulse, 0, Math.PI * 2); x.fill();
    x.fillStyle = `rgba(255,250,228,${S.sun})`; x.beginPath(); x.arc(sx, sy, sr, 0, Math.PI * 2); x.fill();
  }
  // Skyer – driver med vinden (lidt bevægelse selv i stille vejr)
  const n = Math.round(S.cloud * clouds.length);
  const drift = (0.004 + Math.abs(S.wind) * 0.0016) * Math.sign(S.wind || 1);
  for (let i = 0; i < clouds.length; i++) {
    const c = clouds[i]; c.x += drift * dt * c.z; if (c.x > 1.3) c.x = -0.4; if (c.x < -0.4) c.x = 1.3;
    if (i >= n) continue;
    const sp = sprites[c.sp + (S.dark > 0.5 ? 4 : 0)]; const w = W * 0.55 * c.s; const h = w * 0.45;
    x.globalAlpha = Math.min(1, 0.35 + S.cloud * 0.6) * (S.night > 0.5 ? 0.55 : 1) * c.z;
    x.drawImage(sp, c.x * W - w / 2, c.y * H, w, h);
  }
  x.globalAlpha = 1;
  if (S.dark > 0.05) { x.fillStyle = `rgba(20,26,36,${S.dark * 0.28})`; x.fillRect(0, 0, W, H); }
  // Tåge
  if (S.fog > 0.05) {
    for (let i = 0; i < 4; i++) { const y = H * (0.35 + i * 0.17); const off = Math.sin(time * 0.05 + i) * W * 0.1;
      const fg = x.createLinearGradient(0, y - H * 0.12, 0, y + H * 0.12); fg.addColorStop(0, 'rgba(220,224,230,0)'); fg.addColorStop(0.5, `rgba(220,224,230,${0.28 * S.fog})`); fg.addColorStop(1, 'rgba(220,224,230,0)');
      x.fillStyle = fg; x.fillRect(off - W * 0.1, y - H * 0.12, W * 1.2, H * 0.24); }
  }
  // Regn
  const AF = Math.max(0.12, Math.min(1, (W * H) / (540 * 960))); const LF = Math.max(0.35, Math.min(1, H / 700)); // lille hjørne: færre og kortere dråber
  const want = Math.round(S.rain * 260 * AF);
  while (drops.length < want) drops.push({ x: Math.random() * W * 1.3 - W * 0.15, y: Math.random() * -H, v: 0.8 + Math.random() * 0.5, l: (6 + Math.random() * 9) * LF });
  if (drops.length > want) drops.length = want;
  if (drops.length) {
    const vx = S.wind * 7 * LF; const vy = H * 1.1; x.strokeStyle = `rgba(210,225,245,${0.3 + 0.25 * LF})`; x.lineWidth = 1; x.beginPath();
    for (const d of drops) {
      d.x += vx * dt * d.v; d.y += vy * dt * d.v;
      if (d.y > H) { d.y = -d.l - Math.random() * 40; d.x = Math.random() * W * 1.3 - W * 0.15; }
      const k = d.l / Math.hypot(vx, vy); x.moveTo(d.x, d.y); x.lineTo(d.x - vx * k, d.y - vy * k);
    }
    x.stroke();
  }
  // Sne
  const wantS = Math.round(S.snow * 170 * AF);
  while (flakes.length < wantS) flakes.push({ x: Math.random() * W, y: Math.random() * -H, r: 0.8 + Math.random() * 1.8, v: 0.5 + Math.random() * 0.6, p: Math.random() * 6 });
  if (flakes.length > wantS) flakes.length = wantS;
  if (flakes.length) {
    x.fillStyle = 'rgba(255,255,255,0.9)';
    for (const f of flakes) {
      f.y += H * 0.09 * f.v * dt; f.x += (Math.sin(time + f.p) * 8 + S.wind * 3) * dt;
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; } if (f.x > W) f.x = 0; if (f.x < 0) f.x = W;
      x.beginPath(); x.arc(f.x, f.y, f.r, 0, Math.PI * 2); x.fill();
    }
  }
  // Lyn
  if (P && P.kind === 'thunder') {
    if (!S.nextFlash) S.nextFlash = time + 4 + Math.random() * 8;
    if (time > S.nextFlash) { S.flash = 1; S.nextFlash = time + 5 + Math.random() * 10; }
  }
  if (S.flash > 0.01) { x.fillStyle = `rgba(235,240,255,${S.flash * 0.55})`; x.fillRect(0, 0, W, H); S.flash *= Math.pow(0.02, dt); }
}

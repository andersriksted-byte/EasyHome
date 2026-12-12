// Vejrkort: baggrundskort (samme som trafikkortet) med regnradar fra RainViewer og temperaturen de steder, I har valgt
import { loadLeaflet, baseLayer } from './trmap.js';

let M = null; // { map, el, base, dark, radar, layer, radarAt, frame }
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tidslinjen kigger fremad: først radaren lige nu (RainViewer), derefter regnprognosen kvarter for kvarter de næste 3 timer
// (Open-Meteo: DMI's og andre modellers nedbør i et gitter over kortet – tegnes som et blødt lag oven på kortet).
// RainViewer har ikke længere prognose-billeder, kun de seneste 2 timer.
// Open-Meteo tæller hvert gitterpunkt som et opslag (gratis grænse 10.000 om dagen): 10×8 punkter, hentes højst hver halve time
const GX = 10, GY = 8, DLAT = 1.5, DLON = 2.6, STEPS = 12;
async function radarNow() {
  if (M.radar && Date.now() - M.radarAt < 5 * 60000) return M.radar;
  const j = await (await fetch('https://api.rainviewer.com/public/weather-maps.json')).json();
  const past = (j.radar && j.radar.past) || []; const f = past[past.length - 1];
  M.radarAt = Date.now(); M.radar = f ? { url: `${j.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, time: f.time * 1000 } : null;
  return M.radar;
}
const rainCol = (mmh) => { if (mmh < 0.1) return null; const S = [[0.1, [120, 190, 255, 110]], [0.5, [60, 150, 255, 160]], [1.5, [30, 100, 235, 190]], [4, [255, 200, 40, 210]], [8, [240, 80, 40, 225]], [15, [190, 40, 160, 235]]];
  for (let i = S.length - 1; i >= 0; i--) if (mmh >= S[i][0]) { if (i === S.length - 1) return S[i][1]; const [a, ca] = S[i], [b, cb] = S[i + 1]; const f = Math.min(1, (mmh - a) / (b - a)); return ca.map((x, k) => Math.round(x + (cb[k] - x) * f)); } return null; };
async function forecast(center) {
  const ck = center.lat.toFixed(2) + ',' + center.lon.toFixed(2);
  if (M.fc && M.fcKey === ck && Date.now() - M.fcAt < 30 * 60000) return M.fc;
  const lats = [], lons = [];
  for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { lats.push((center.lat + DLAT - (2 * DLAT * y) / (GY - 1)).toFixed(3)); lons.push((center.lon - DLON + (2 * DLON * x) / (GX - 1)).toFixed(3)); }
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lats.join(',')}&longitude=${lons.join(',')}&minutely_15=precipitation&forecast_minutely_15=16&past_minutely_15=1&timezone=UTC`);
  let arr = await r.json(); if (!Array.isArray(arr)) arr = [arr];
  const times = ((arr[0] || {}).minutely_15 || {}).time || []; const now = Date.now();
  let i0 = times.findIndex((t) => Date.parse(t + 'Z') > now); if (i0 < 0) i0 = 0;
  const frames = [];
  for (let k = i0; k < Math.min(times.length, i0 + STEPS); k++) {
    const cv = document.createElement('canvas'); cv.width = GX; cv.height = GY; const cx = cv.getContext('2d'); const img = cx.createImageData(GX, GY);
    arr.forEach((pt, n) => { const v = ((pt.minutely_15 || {}).precipitation || [])[k]; const c = rainCol((+v || 0) * 4); if (c) img.data.set(c, n * 4); });
    cx.putImageData(img, 0, 0); frames.push({ time: Date.parse(times[k] + 'Z'), img: cv.toDataURL() });
  }
  const hy = DLAT / (GY - 1), hx = DLON / (GX - 1);
  M.fc = { frames, bounds: [[center.lat - DLAT - hy, center.lon - DLON - hx], [center.lat + DLAT + hy, center.lon + DLON + hx]] }; M.fcKey = ck; M.fcAt = Date.now();
  return M.fc;
}
async function radarFrames(center) {
  const [now, fc] = await Promise.all([radarNow().catch(() => null), forecast(center).catch(() => null)]);
  const fr = [];
  if (now) fr.push({ kind: 'radar', url: now.url, time: now.time });
  if (fc) fc.frames.forEach((f) => fr.push({ kind: 'fc', img: f.img, time: f.time, bounds: fc.bounds }));
  M.frames = fr; return fr;
}
// Afspil radarbillederne i loop – med en tidslinje over kortet. Træk/tryk på tidslinjen for selv at vælge tidspunkt (afspilningen holder pause),
// ▶ starter igen; rører man den ikke i 20 sek., kører den selv videre.
const hm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function timeline(fr) {
  let tl = M.el.querySelector('.wx-tl');
  const key = fr.map((f) => f.time).join('|');
  if (!tl || tl.dataset.k !== key) {
    if (tl) tl.remove();
    tl = document.createElement('div'); tl.className = 'wx-tl'; tl.dataset.k = key;
    tl.innerHTML = `<button class="wx-pp" type="button" aria-label="Afspil/pause"></button><div class="wx-tr">${fr.map((f, k) => `<i class="wx-tk${new Date(f.time).getMinutes() === 0 ? ' hr' : ''}" style="left:${(k / Math.max(1, fr.length - 1)) * 100}%">${k === 0 || (new Date(f.time).getMinutes() === 0 && k > 1) ? `<small>${k === 0 ? 'nu' : hm(f.time)}</small>` : ''}</i>`).join('')}<b class="wx-kn"></b></div><span class="wx-tt"></span>`;
    M.el.appendChild(tl);
    const tr = tl.querySelector('.wx-tr');
    const pick = (e) => { const r = tr.getBoundingClientRect(); const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); M.pause(Math.round(f * (fr.length - 1))); };
    let drag = false;
    tr.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); drag = true; try { tr.setPointerCapture(e.pointerId); } catch (x) { /* */ } pick(e); });
    tr.addEventListener('pointermove', (e) => { if (drag) { e.stopPropagation(); pick(e); } });
    ['pointerup', 'pointercancel'].forEach((ev) => tr.addEventListener(ev, () => { drag = false; }));
    tl.querySelector('.wx-pp').addEventListener('click', (e) => { e.stopPropagation(); if (M.playing) M.pause(M.i); else M.play(); });
    ['pointerdown', 'touchstart', 'mousedown', 'wheel', 'dblclick'].forEach((ev) => tl.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
  }
  return tl;
}
function animate(onTime) {
  clearTimeout(M.anim); const L = window.L; const fr = M.frames || []; if (!fr.length) return;
  const key = fr.map((f) => f.time + f.kind).join('|');
  if (M.layKey !== key) {
    (M.lays || []).forEach((l) => l.remove());
    M.lays = fr.map((f) => (f.kind === 'radar' ? L.tileLayer(f.url, { opacity: 0, zIndex: 4, maxNativeZoom: 7, maxZoom: 12, attribution: 'Radar: <a href="https://www.rainviewer.com/" target="_blank" rel="noopener">RainViewer</a>' }) : L.imageOverlay(f.img, f.bounds, { opacity: 0, zIndex: 4, className: 'wx-fc', attribution: 'Prognose: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>' })).addTo(M.map));
    M.layKey = key; M.i = 0;
  }
  const tl = timeline(fr);
  const show = (i) => {
    M.i = i; M.lays.forEach((l, k) => l.setOpacity(k === i ? 0.75 : 0));
    const last = i === 0; // "nu" er først – resten er prognose
    tl.querySelector('.wx-kn').style.left = (i / Math.max(1, fr.length - 1)) * 100 + '%';
    tl.querySelector('.wx-tt').textContent = last ? 'Nu' : hm(fr[i].time);
    tl.querySelector('.wx-pp').innerHTML = M.playing ? '<svg width="18" height="18" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>';
    tl.classList.toggle('paused', !M.playing);
    if (onTime) onTime(fr[i].time, last);
  };
  const step = () => {
    if (!M || !document.contains(M.el)) return; // siden er lukket
    show(M.i); const hold = M.i === 0 || M.i === fr.length - 1;
    M.anim = setTimeout(() => { M.i = (M.i + 1) % fr.length; step(); }, hold ? 2000 : 700);
  };
  M.play = () => { clearTimeout(M.anim); clearTimeout(M.idle); M.playing = true; step(); };
  M.pause = (i) => { clearTimeout(M.anim); clearTimeout(M.idle); M.playing = false; show(i); M.idle = setTimeout(() => { if (M && document.contains(M.el)) M.play(); }, 20000); };
  if (M.playing === false) show(M.i); else { M.playing = true; step(); }
}

export async function sync(el, { center, places, dark, onTime }) {
  if (!el) return;
  try { await loadLeaflet(); } catch (e) { el.innerHTML = '<div class="empty">Kortet kunne ikke hentes.</div>'; return; }
  const L = window.L;
  if (!M || M.el !== el || !el.contains(M.map.getContainer())) {
    if (M) { try { M.map.remove(); } catch (e) { /* væk */ } }
    const box = document.createElement('div'); box.className = 'wx-leaf'; el.innerHTML = ''; el.appendChild(box);
    const map = L.map(box, { zoomControl: false, attributionControl: true, preferCanvas: true });
    map.attributionControl.setPrefix('');
    if (M) { clearTimeout(M.anim); clearTimeout(M.idle); }
    M = { map, el, base: null, dark: null, layer: L.layerGroup().addTo(map), radarAt: 0, radar: null, fc: null, fcAt: 0, fcKey: '', frames: null, lays: [], layKey: '', i: 0, anim: 0, key: '' };
    map.setView([center.lat, center.lon], 7);
  }
  const { map } = M;
  if (M.dark !== dark) { if (M.base) M.base.remove(); M.base = baseLayer(dark).addTo(map); M.dark = dark; }
  // Temperaturen på stederne
  M.layer.clearLayers();
  places.forEach((p) => {
    if (p.temp === null || p.temp === undefined) return;
    const icon = L.divIcon({ className: 'wx-pin', html: `<span class="${p.home ? 'home' : ''}">${p.icon || ''}<b>${Math.round(p.temp)}°</b><small>${esc(p.name)}</small></span>`, iconSize: [0, 0], iconAnchor: [0, 0] });
    L.marker([p.lat, p.lon], { icon, interactive: false, zIndexOffset: p.home ? 1000 : 0 }).addTo(M.layer);
  });
  const key = center.lat + ',' + center.lon; if (M.key !== key) { M.key = key; map.setView([center.lat, center.lon], 7); }
  try { await radarFrames(center); animate(onTime); } catch (e) { if (onTime) onTime(null); }
  setTimeout(() => map.invalidateSize(), 0);
}

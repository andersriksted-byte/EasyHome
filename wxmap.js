// Vejrkort: baggrundskort (samme som trafikkortet) med regnradar fra RainViewer og temperaturen de steder, I har valgt
import { loadLeaflet, baseLayer } from './trmap.js';

let M = null; // { map, el, base, dark, radar, layer, radarAt, frame }
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Radarbilleder for de seneste 2 timer (hvert 10. minut) – hentes højst hvert 5. minut
async function radarFrames() {
  if (M.frames && Date.now() - M.radarAt < 5 * 60000) return M.frames;
  const j = await (await fetch('https://api.rainviewer.com/public/weather-maps.json')).json();
  const past = (j.radar && j.radar.past) || [];
  M.radarAt = Date.now(); M.frames = past.map((f) => ({ url: `${j.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, time: f.time * 1000 }));
  return M.frames;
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
    tl.innerHTML = `<button class="wx-pp" type="button" aria-label="Afspil/pause"></button><div class="wx-tr">${fr.map((f, k) => `<i class="wx-tk${new Date(f.time).getMinutes() === 0 ? ' hr' : ''}" style="left:${(k / Math.max(1, fr.length - 1)) * 100}%">${new Date(f.time).getMinutes() === 0 || k === fr.length - 1 ? `<small>${k === fr.length - 1 ? 'nu' : hm(f.time)}</small>` : ''}</i>`).join('')}<b class="wx-kn"></b></div><span class="wx-tt"></span>`;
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
  const key = fr.map((f) => f.url).join('|');
  if (M.layKey !== key) {
    (M.lays || []).forEach((l) => l.remove());
    M.lays = fr.map((f) => L.tileLayer(f.url, { opacity: 0, zIndex: 4, maxNativeZoom: 7, maxZoom: 12, attribution: 'Weather data by <a href="https://www.rainviewer.com/" target="_blank" rel="noopener">RainViewer</a>' }).addTo(M.map));
    M.layKey = key; M.i = fr.length - 1;
  }
  const tl = timeline(fr);
  const show = (i) => {
    M.i = i; M.lays.forEach((l, k) => l.setOpacity(k === i ? 0.75 : 0));
    const last = i === fr.length - 1;
    tl.querySelector('.wx-kn').style.left = (i / Math.max(1, fr.length - 1)) * 100 + '%';
    tl.querySelector('.wx-tt').textContent = last ? 'Nu' : hm(fr[i].time);
    tl.querySelector('.wx-pp').innerHTML = M.playing ? '<svg width="18" height="18" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>' : '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>';
    tl.classList.toggle('paused', !M.playing);
    if (onTime) onTime(fr[i].time, last);
  };
  const step = () => {
    if (!M || !document.contains(M.el)) return; // siden er lukket
    show(M.i); const last = M.i === fr.length - 1;
    M.anim = setTimeout(() => { M.i = (M.i + 1) % fr.length; step(); }, last ? 2000 : 650);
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
    M = { map, el, base: null, dark: null, layer: L.layerGroup().addTo(map), radarAt: 0, frames: null, lays: [], layKey: '', i: 0, anim: 0, key: '' };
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
  try { await radarFrames(); animate(onTime); } catch (e) { if (onTime) onTime(null); }
  setTimeout(() => map.invalidateSize(), 0);
}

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
// Afspil radarbillederne i loop: hvert billede vises et øjeblik, det nyeste lidt længere
function animate(onTime) {
  clearTimeout(M.anim); const L = window.L; const fr = M.frames || []; if (!fr.length) return;
  const key = fr.map((f) => f.url).join('|');
  if (M.layKey !== key) {
    (M.lays || []).forEach((l) => l.remove());
    M.lays = fr.map((f) => L.tileLayer(f.url, { opacity: 0, zIndex: 4, maxNativeZoom: 7, maxZoom: 12, attribution: 'Weather data by <a href="https://www.rainviewer.com/" target="_blank" rel="noopener">RainViewer</a>' }).addTo(M.map));
    M.layKey = key; M.i = fr.length - 1;
  }
  const step = () => {
    if (!M || !document.contains(M.el)) return; // siden er lukket
    M.lays.forEach((l, k) => l.setOpacity(k === M.i ? 0.75 : 0));
    if (onTime) onTime(fr[M.i].time, M.i === fr.length - 1);
    const last = M.i === fr.length - 1; M.i = (M.i + 1) % fr.length;
    M.anim = setTimeout(step, last ? 2000 : 650);
  };
  step();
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
    if (M) clearTimeout(M.anim);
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

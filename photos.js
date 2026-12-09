// Familiens billeder: uploades fra telefonerne (formindskes først), gemmes hos workeren og vises som kort og pauseskærm
import { workerFetch, hasProxy, settings } from './util.js';

export const state = { list: [], at: 0, err: '', loading: false, albums: {} };
export const albums = () => ((settings.photos || {}).albums || []);
// Tjek et nyt album-link (navn og antal billeder)
export async function checkAlbum(t) { const j = await (await workerFetch('/photos/icloud?fresh=1&t=' + encodeURIComponent(t))).json(); if (j.error) throw new Error(j.error); return j; }

export async function load(force = false, fresh = false) {
  if (!hasProxy() || state.loading) return state.list;
  if (!force && Date.now() - state.at < 10 * 60000) return state.list;
  state.loading = true;
  let up = state.list.filter((p) => !p.url); let errs = [];
  try { const j = await (await workerFetch('/photos/list' + (fresh ? '?fresh=1' : ''))).json(); up = j.photos || []; }
  catch (e) { errs.push(e.message); }
  // Delte iCloud-album: billederne vises direkte fra iCloud (adresserne fornyes af workeren hver time)
  const al = []; state.albums = {};
  for (const a of albums()) {
    try { const j = await (await workerFetch('/photos/icloud?t=' + encodeURIComponent(a.t))).json(); state.albums[a.t] = { name: j.name, n: (j.photos || []).length, owner: j.owner }; (j.photos || []).forEach((p) => al.push({ ...p, album: a.t, by: a.by || '' })); }
    catch (e) { state.albums[a.t] = { err: e.message }; }
  }
  state.list = [...up, ...al]; state.err = errs.join(' · ');
  state.at = Date.now(); state.loading = false;
  return state.list;
}

// Billeder hentes med nøglen og vises som blob-adresser; de seneste huskes, så diasshowet ikke henter igen og igen
const mem = new Map();
export async function url(id, thumb = false) {
  const ip = state.list.find((p) => p.id === id); if (ip && ip.url) return ip.url;
  const k = (thumb ? 't:' : 'f:') + id;
  if (mem.has(k)) { const v = mem.get(k); mem.delete(k); mem.set(k, v); return v; }
  const b = await (await workerFetch(`/photos/img/${id}${thumb ? '?t=1' : ''}`)).blob();
  const u = URL.createObjectURL(b); mem.set(k, u);
  while (mem.size > 40) { const [ok, ov] = mem.entries().next().value; mem.delete(ok); URL.revokeObjectURL(ov); }
  return u;
}
export const cached = (id, thumb = false) => ((state.list.find((p) => p.id === id) || {}).url) || mem.get((thumb ? 't:' : 'f:') + id) || '';

// Formindsk til skærmstørrelse (længste side 2048) og miniature (400) som JPEG
async function shrink(file, max, q) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k); const h = Math.round(bmp.height * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', q));
  bmp.close && bmp.close();
  return { blob, w, h };
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export async function upload(file, by) {
  if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|heic|heif|webp)$/i.test(file.name || '')) throw new Error('Ikke et billede');
  const full = await shrink(file, 2048, 0.85);
  const th = await shrink(file, 400, 0.75);
  const id = newId();
  const q = new URLSearchParams({ id, kind: 'full', w: full.w, h: full.h, by: by || '', taken: file.lastModified || '' });
  const r = await (await workerFetch('/photos/upload?' + q, { method: 'POST', body: full.blob, headers: { 'Content-Type': 'image/jpeg' } })).json();
  await workerFetch(`/photos/upload?id=${id}&kind=thumb`, { method: 'POST', body: th.blob, headers: { 'Content-Type': 'image/jpeg' } });
  if (r.photo) state.list = [r.photo, ...state.list.filter((p) => p.id !== id)];
  return r.photo;
}

export async function remove(id) {
  await workerFetch('/photos/delete', { method: 'POST', body: JSON.stringify({ id }) });
  state.list = state.list.filter((p) => p.id !== id);
}

// Rækkefølge til diasshow: blandet, men samme rækkefølge på alle skærme i løbet af en dag
// Hvilke billeder vises: 'all' (begge), 'up' (kun uploadede) eller 'album' (kun fra delte album)
export function shown(src0) { const c = settings.photos || {}; const src = src0 || c.src || 'all'; return state.list.filter((p) => (src === 'all' || (src === 'me' ? !!p.by && p.by === settings.me : src === 'up' ? !p.url : !!p.url)) && (c.video !== false || !p.video)); }
// Tilfældig rækkefølge (rigtig blanding): blandes på ny, når billederne ændrer sig, og ellers hver 3. time
const mix = new Map();
export function order(src) {
  const L = shown(src); const key = (src || '') + '|' + L.map((p) => p.id).join(',');
  const m = mix.get(src || ''); if (m && m.key === key && Date.now() - m.at < 3 * 3600000) return m.list;
  const shuf = (x) => { const a = x.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  // Begge kilder: uploadede og album-billeder skiftes til (så de få uploadede ikke drukner blandt hundredvis af album-billeder)
  const up = shuf(L.filter((p) => !p.url)); const al = shuf(L.filter((p) => !!p.url));
  let a;
  if (!up.length || !al.length) a = shuf(L);
  else { a = []; const n = Math.max(up.length, al.length); for (let k = 0; k < n; k++) a.push(up[k % up.length], al[k % al.length]); }
  mix.set(src || '', { key, at: Date.now(), list: a }); return a;
}

// Flyt et uploadet billede til en anden profil ('' = fælles)
export async function setOwner(id, by) {
  await workerFetch('/photos/owner', { method: 'POST', body: JSON.stringify({ id, by }) });
  const p = state.list.find((x) => x.id === id); if (p) p.by = by;
}

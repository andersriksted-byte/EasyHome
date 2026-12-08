// Familiens billeder: uploades fra telefonerne (formindskes først), gemmes hos workeren og vises som kort og pauseskærm
import { workerFetch, hasProxy } from './util.js';

export const state = { list: [], at: 0, err: '', loading: false };

export async function load(force = false, fresh = false) {
  if (!hasProxy() || state.loading) return state.list;
  if (!force && Date.now() - state.at < 10 * 60000) return state.list;
  state.loading = true;
  try { const j = await (await workerFetch('/photos/list' + (fresh ? '?fresh=1' : ''))).json(); state.list = j.photos || []; state.err = ''; }
  catch (e) { state.err = e.message; }
  state.at = Date.now(); state.loading = false;
  return state.list;
}

// Billeder hentes med nøglen og vises som blob-adresser; de seneste huskes, så diasshowet ikke henter igen og igen
const mem = new Map();
export async function url(id, thumb = false) {
  const k = (thumb ? 't:' : 'f:') + id;
  if (mem.has(k)) { const v = mem.get(k); mem.delete(k); mem.set(k, v); return v; }
  const b = await (await workerFetch(`/photos/img/${id}${thumb ? '?t=1' : ''}`)).blob();
  const u = URL.createObjectURL(b); mem.set(k, u);
  while (mem.size > 40) { const [ok, ov] = mem.entries().next().value; mem.delete(ok); URL.revokeObjectURL(ov); }
  return u;
}
export const cached = (id, thumb = false) => mem.get((thumb ? 't:' : 'f:') + id) || '';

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
export function order() {
  const seed = Math.floor(Date.now() / 86400000);
  const a = state.list.map((p, i) => ({ p, r: Math.sin(seed * 9301 + i * 49297) }));
  return a.sort((x, y) => x.r - y.r).map((x) => x.p);
}

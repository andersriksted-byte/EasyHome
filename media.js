// easyHome – billeder (fx til nedtællinger). Gemmes lokalt og i workeren, så alle skærme kan vise dem.
import { hasProxy, workerFetch } from './util.js';

const PREFIX = 'easyhome.media.';
const mem = {};
const pending = {};
let onLoaded = () => {};
export function onMediaLoaded(fn) { onLoaded = fn; }

export function getImage(id) {
  if (!id) return '';
  if (mem[id]) return mem[id];
  try { const v = localStorage.getItem(PREFIX + id); if (v) { mem[id] = v; return v; } } catch (e) { /* ignorer */ }
  fetchImage(id);
  return '';
}

async function fetchImage(id) {
  if (!hasProxy() || pending[id]) return;
  pending[id] = true;
  try {
    const r = await (await workerFetch('/media/' + encodeURIComponent(id))).json();
    if (r && r.data) { mem[id] = r.data; try { localStorage.setItem(PREFIX + id, r.data); } catch (e) { /* lokalt lager fuldt – bruges fra hukommelsen */ } onLoaded(id); }
  } catch (e) { /* prøv igen senere */ } finally { setTimeout(() => { delete pending[id]; }, 30000); }
}

export async function saveImage(file, maxPx = 1400) {
  // Billedet læses robust: createImageBitmap (hurtigst, retter rotation), ellers et almindeligt <img>
  let src = null; let w = 0; let h = 0; let url = '';
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); w = src.width; h = src.height; } catch (e) { src = null; }
  if (!src) {
    url = URL.createObjectURL(file);
    src = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(new Error('Billedformatet kan ikke læses – prøv et JPEG- eller PNG-billede')); i.src = url; });
    w = src.naturalWidth || src.width; h = src.naturalHeight || src.height;
  }
  if (!w || !h) throw new Error('Billedet er tomt');
  const scale = Math.min(1, maxPx / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  if (url) URL.revokeObjectURL(url); if (src.close) src.close();
  let data = c.toDataURL('image/jpeg', 0.82);
  if (data.length > 1500000) data = c.toDataURL('image/jpeg', 0.6);
  if (!/^data:image\/jpeg/.test(data)) throw new Error('Billedet kunne ikke omdannes');
  const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  mem[id] = data;
  try { localStorage.setItem(PREFIX + id, data); } catch (e) { /* ignorer */ }
  let shared = false;
  if (hasProxy()) { try { const r = await workerFetch('/media/' + id, { method: 'POST', body: JSON.stringify({ data }) }); shared = !r || r.ok !== false; } catch (e) { shared = false; } }
  return { id, shared };
}

export async function removeImage(id) {
  if (!id) return;
  delete mem[id];
  try { localStorage.removeItem(PREFIX + id); } catch (e) { /* ignorer */ }
  if (hasProxy()) { try { await workerFetch('/media/' + encodeURIComponent(id), { method: 'POST', body: JSON.stringify({ delete: true }) }); } catch (e) { /* ignorer */ } }
}

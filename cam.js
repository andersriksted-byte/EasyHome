// Kameraer: UniFi Protect (fx G5 Turret Ultra) via easyHome-appen på skærmen.
// Appen taler med NVR'en på det lokale net; API-nøglen ligger kun i appen og kommer aldrig tilbage til siden.
import { native, isHub } from './lys.js';

export const state = { checked: false, configured: false, host: '', cams: [], err: '', snaps: {}, snapAt: {}, busy: false, motionAt: (() => { try { return JSON.parse(localStorage.getItem('easyhome.camMotion') || '{}') || {}; } catch (e) { return {}; } })(),
  // Billedet fra seneste bevægelse pr. kamera (gemmes kun på denne skærm)
  motionSnap: (() => { try { return JSON.parse(localStorage.getItem('easyhome.camMotionSnap') || '{}') || {}; } catch (e) { return {}; } })(),
  // Hvad UniFi genkendte sidst pr. kamera: person, vehicle, animal, package, ring
  motionKind: (() => { try { return JSON.parse(localStorage.getItem('easyhome.camKind') || '{}') || {}; } catch (e) { return {}; } })() };
// Bevægelse: hvert nyt stillbillede sammenlignes med det forrige i lille størrelse (32×18 gråtoner) – en tydelig forskel tæller som bevægelse
const prevPix = {}; let cv = null;
function motionCheck(id, src, onMotion) {
  // Får appen UniFi's egne bevægelsesbeskeder, bruges kun dem: skærmens billedsammenligning giver falsk aktivitet i mørke, regn og ved julelys
  if (state.unifiOk || /^forbundet · [1-9]/.test(state.ws || '')) return; // UniFi's egne beskeder kommer igennem: brug kun dem
  const im = new Image(); im.onload = () => { try {
    cv = cv || Object.assign(document.createElement('canvas'), { width: 32, height: 18 }); const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; const px = new Uint8Array(576);
    for (let i = 0; i < 576; i++) px[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10;
    const p = prevPix[id]; prevPix[id] = px; if (!p) return;
    let changed = 0; for (let i = 0; i < 576; i++) if (Math.abs(px[i] - p[i]) > 28) changed++;
    if (changed > 576 * 0.03) { state.motionAt[id] = Date.now(); delete state.motionKind[id]; state.motionSnap[id] = src; try { localStorage.setItem('easyhome.camMotion', JSON.stringify(state.motionAt)); } catch (e) { /* */ }
      try { localStorage.setItem('easyhome.camMotionSnap', JSON.stringify(state.motionSnap)); } catch (e) { /* fuld: billedet bevares i hukommelsen */ } if (onMotion) onMotion(id); }
  } catch (e) { /* ignorer */ } }; im.src = src;
}
export let onMotion = null; export const setOnMotion = (f) => { onMotion = f; };
export const available = () => isHub();

export async function status() {
  if (!isHub()) { state.checked = true; return state; }
  try { const r = await native('camStatus'); state.configured = !!r.configured; state.host = r.host || ''; state.err = ''; }
  catch (e) { state.err = /Ukendt/.test(e.message) ? 'Opdatér easyHome-appen på skærmen' : e.message; }
  state.checked = true;
  if (state.configured && !state.cams.length) await list().catch(() => {});
  return state;
}
const old = (e) => (/Ukendt/.test(e.message) ? new Error('Opdatér easyHome-appen på skærmen (Indstillinger → Lys → Kopiér)') : e);
export async function setup(host, key) {
  const r = await native('camSetup', { host, key }, 20000).catch((e) => { throw old(e); });
  state.configured = true; state.host = host; state.cams = r.cameras || []; state.err = ''; return state.cams;
}
export async function forget() { await native('camForget'); state.configured = false; state.host = ''; state.cams = []; state.snaps = {}; }
// Protects egen "sidste bevægelse" (fra kameraet selv – også når skærmen sover). Er den nyere end det, skærmen selv har set,
// bruges den, og der hentes et billede med det samme som bevægelsesbillede
export function protectMotion() {
  let any = false;
  state.cams.forEach((c) => { const t = c.motionNow ? Date.now() : +c.lastMotion || 0; if (c.motionNow && Date.now() - (state.motionSnapAt?.[c.id] || 0) < 30000) { state.motionAt[c.id] = t; return; } if (t > (state.motionAt[c.id] || 0) + 1000) { state.motionAt[c.id] = t; state.motionNew = state.motionNew || {}; state.motionNew[c.id] = true; any = true; } });
  if (any) try { localStorage.setItem('easyhome.camMotion', JSON.stringify(state.motionAt)); } catch (e) { /* */ }
  return any;
}
// Bevægelse fra appens lytning på UniFi (billigt – ingen forespørgsel til NVR'en)
export async function motion() {
  try { const r = await native('camMotion', {}, 5000); state.ws = r.ws || state.ws;
    // Første gang UniFi's beskeder virker: glem de gamle (måske falske) tider fra billedsammenligningen
    if (state.unifiOk && !localStorage.getItem('easyhome.camMotionSrc')) { state.motionAt = {}; state.motionSnap = {}; try { localStorage.setItem('easyhome.camMotionSrc', 'unifi'); localStorage.setItem('easyhome.camMotion', '{}'); localStorage.setItem('easyhome.camMotionSnap', '{}'); } catch (e) { /* */ } } if (r.motion && Object.keys(r.motion).length) state.unifiOk = true; if (r.kind) { Object.assign(state.motionKind, r.kind); try { localStorage.setItem('easyhome.camKind', JSON.stringify(state.motionKind)); } catch (e) { /* */ } } (state.cams || []).forEach((c) => { const t = r.motion && r.motion[c.id]; if (t) c.lastMotion = Math.max(+c.lastMotion || 0, t); }); return protectMotion(); }
  catch (e) { if (/Ukendt/.test(e.message)) state.noMotionOp = true; throw e; }
}
export async function list() {
  try { const r = await native('camList', {}, 15000); state.cams = r.cameras || []; state.err = ''; state.listAt = Date.now(); state.ws = r.ws || ''; state.listN = (state.listN || 0) + 1; if (state.cams.some((c) => c.motionNow)) state.motionSeenAt = Date.now(); protectMotion(); }
  catch (e) { state.err = e.message; throw e; }
  return state.cams;
}
// Stillbillede (data-URL); højst ét ad gangen pr. kamera
const inflight = {};
export async function snap(id, hq = false) {
  if (inflight[id]) return state.snaps[id];
  inflight[id] = true;
  try { const r = await native('camSnap', { cid: id, hq }, 15000); if (r.img && r.img !== state.snaps[id]) motionCheck(id, r.img, onMotion); state.snaps[id] = r.img;
    if (r.img && state.motionNew && state.motionNew[id]) { delete state.motionNew[id]; state.motionSnap[id] = r.img; (state.motionSnapAt = state.motionSnapAt || {})[id] = Date.now(); try { localStorage.setItem('easyhome.camMotionSnap', JSON.stringify(state.motionSnap)); } catch (e) { /* */ } if (onMotion) onMotion(id); } state.snapAt[id] = Date.now(); state.err = ''; }
  catch (e) { state.err = e.message; }
  finally { inflight[id] = false; }
  return state.snaps[id];
}
export function live(ids, start = -1) {
  const names = ids.map((id) => (state.cams.find((c) => c.id === id) || {}).name || '');
  return native('camLive', { ids, names, start }, 20000);
}

// easyHome – deler indstillinger mellem alle skærme via jeres Cloudflare Worker.
// Den nyeste ændring vinder. En ny skærm henter altid de fælles indstillinger første gang.
import { settings, hasProxy, workerFetch, onSaved, applyShared, sharedSettings, save, LOCAL_ONLY } from './util.js';

const SYNCED_KEY = 'easyhome.syncedOnce';
let onRemoteChange = () => {};
let onFirst = () => {};
export const onFirstSync = (fn) => { onFirst = fn; };
let pushTimer = null;
let busy = false;
let lastSig = null, lastPushAt = 0;
export const syncState = { ok: null, last: null, msg: '' };

const syncedOnce = () => { try { return localStorage.getItem(SYNCED_KEY) === '1'; } catch (e) { return false; } };
const markSynced = () => { try { localStorage.setItem(SYNCED_KEY, '1'); } catch (e) { /* ignorer */ } };

async function push(force = false) {
  if (!hasProxy()) return;
  if (!force && !syncedOnce()) return; // en ny skærm må aldrig overskrive de fælles indstillinger, før den har hentet dem
  try {
    // Sikring: en skærm uden familiemedlemmer må aldrig overskrive fælles indstillinger, der har familiemedlemmer
    const mine = ((settings.family || {}).members || []).length;
    if (!mine) { const r = await (await workerFetch('/settings')).json().catch(() => null); const theirs = (((r && r.data) || {}).family || {}).members || []; if (theirs.length) { applyShared(r.data, r.updatedAt || Date.now()); markSynced(); onRemoteChange(); return; } }
    // Spar på serverens skrivninger (højst 1.000 om dagen): send kun, når de fælles indstillinger faktisk er ændret
    const data = sharedSettings(); const sig = JSON.stringify(data);
    if (sig === lastSig) { markSynced(); syncState.ok = true; return; }
    await workerFetch('/settings', { method: 'POST', body: JSON.stringify({ updatedAt: settings.updatedAt || Date.now(), data }) });
    lastSig = sig; lastPushAt = Date.now();
    markSynced(); syncState.ok = true; syncState.last = new Date(); syncState.msg = '';
  } catch (e) { syncState.ok = false; syncState.msg = e.message; }
}

export async function syncNow() {
  if (!hasProxy() || busy) return;
  busy = true;
  try {
    const r = await (await workerFetch('/settings')).json();
    const local = settings.updatedAt || 0;
    if (r && r.data && (!syncedOnce() || (r.updatedAt || 0) > local)) {
      /* Ændringer på denne skærm, der endnu ikke er sendt, må ikke forsvinde, fordi en anden skærm har gemt imens: de felter, kun denne skærm har ændret, lægges ovenpå igen */
      let mineNow = null; try { const base = lastSig ? JSON.parse(lastSig) : null; if (base) { const cur = sharedSettings(); mineNow = {}; Object.keys(cur).forEach((k) => { const c = JSON.stringify(cur[k]); if (c !== JSON.stringify(base[k]) && c !== JSON.stringify(r.data[k])) mineNow[k] = cur[k]; }); if (!Object.keys(mineNow).length) mineNow = null; } } catch (e) { mineNow = null; }
      applyShared(r.data, r.updatedAt || Date.now()); try { lastSig = JSON.stringify(sharedSettings()); } catch (e) { /* */ }
      if (mineNow) { Object.assign(settings, mineNow); save(); }
      markSynced(); syncState.ok = true; syncState.last = new Date(); syncState.msg = '';
      onRemoteChange();
    } else if (!r || !r.data || local > (r.updatedAt || 0)) {
      await push(true);
    } else { syncState.ok = true; syncState.last = new Date(); markSynced(); }
  } catch (e) {
    syncState.ok = false;
    syncState.msg = /501/.test(e.message) ? 'Workeren skal opdateres for at dele indstillinger' : e.message;
  } finally { busy = false; }
}

export function startSync(onChange) {
  onRemoteChange = onChange || onRemoteChange;
  screenId();
  onSaved(() => { clearTimeout(pushTimer); pushTimer = setTimeout(push, Math.max(4000, 30000 - (Date.now() - lastPushAt))); pushScreen(); }); // samler hurtige ændringer, højst ca. én skrivning pr. 30 sek.
  syncNow().then(() => { pushScreen(); onFirst(); });
  // Hvert minut – men ikke når siden ligger skjult i baggrunden (fx en fane på Mac'en); den henter med det samme, når den vises igen
  // Om natten (se app.js) kun hvert 10. minut
  let nn = 0; setInterval(() => { if (document.hidden) return; nn++; if (window.__ehNight && window.__ehNight() && nn % 10) return; syncNow(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
}

/* ---------- Skærm-profiler ----------
   Hver skærm gemmer sine egne valg (hvem bruger den, kortstørrelse, lys/mørk, skærm tændt …) i workeren.
   Slettes web-appen og sættes op igen, kan den nye skærm hente opsætningen fra den gamle. */
const SCREEN_KEYS = LOCAL_ONLY.filter((k) => !['proxy', 'personal', 'timers'].includes(k));
const ID_KEY = 'easyhome.screenId'; const ASK_KEY = 'easyhome.screenAsk'; const PUSHED_KEY = 'easyhome.screenPushed';
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignorer */ } }, del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignorer */ } } };
export function screenId() {
  let id = ls.get(ID_KEY);
  if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 36); ls.set(ID_KEY, id); if (!syncedOnce()) ls.set(ASK_KEY, '1'); }
  return id;
}
export const askRestore = () => ls.get(ASK_KEY) === '1';
export const doneAsking = () => { ls.del(ASK_KEY); pushScreen(); };
function device() { const u = navigator.userAgent; if (/iPad|Macintosh/.test(u) && navigator.maxTouchPoints > 1) return 'iPad'; if (/iPhone/.test(u)) return 'iPhone'; if (/Android/.test(u)) return /Mobile/.test(u) ? 'Android-telefon' : 'Android-tablet'; if (/Mac/.test(u)) return 'Mac'; if (/Windows/.test(u)) return 'PC'; return 'Skærm'; }
export const deviceLabel = () => `${device()} ${screen.width}×${screen.height}`;
export function screenName() { const m = ((settings.family || {}).members || []).find((x) => x.id === settings.me); return `${device()} ${screen.width}×${screen.height}${m ? ' · ' + m.name : ' · fælles'}`; }
const screenData = () => { const o = {}; SCREEN_KEYS.forEach((k) => { if (settings[k] !== undefined) o[k] = settings[k]; }); return o; };
let screenTimer = null;
export function pushScreen() {
  clearTimeout(screenTimer);
  screenTimer = setTimeout(async () => {
    if (!hasProxy() || !syncedOnce() || askRestore()) return;
    const body = { id: screenId(), name: screenName(), data: screenData() }; const sig = JSON.stringify(body);
    if (ls.get(PUSHED_KEY) === sig) return;
    try { const r = await workerFetch('/screens', { method: 'POST', body: sig }); if (r.ok) ls.set(PUSHED_KEY, sig); } catch (e) { /* prøver igen ved næste ændring */ }
  }, 3000);
}
export async function listScreens() {
  const r = await (await workerFetch('/screens')).json().catch(() => ({}));
  const me = screenId();
  return Object.entries((r && r.screens) || {}).filter(([id]) => id !== me).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.at - a.at);
}
export function restoreScreen(x) {
  SCREEN_KEYS.forEach((k) => { if (x.data && x.data[k] !== undefined) settings[k] = x.data[k]; });
  ls.del(ASK_KEY); save(); pushScreen(); onRemoteChange();
}
export async function forgetScreen(id) { await workerFetch('/screens', { method: 'POST', body: JSON.stringify({ id, remove: true }) }); }

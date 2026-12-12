// Brug af easyHome: hver skærm tæller selv (minutter pr. time, sider, kort, hvem) og sender en lille opsummering
// til serveren hver 3. time – højst 8 skrivninger pr. skærm i døgnet. Der gemmes kun tal, aldrig indhold.
import { settings, hasProxy, workerFetch } from './util.js';
import { screenId, screenName } from './sync.js';

const KEY = 'easyhome.usage'; const KEEP = 14; const SEND_EVERY = 3 * 3600000;
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* fuld eller privat */ } } };
const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const z24 = () => new Array(24).fill(0);
const blank = () => ({ a: z24(), i: z24(), s: z24(), d: z24(), p: {}, c: {}, w: {} });

let U = (() => { try { return JSON.parse(ls.get(KEY) || 'null') || { days: {}, sent: 0, dirty: [] }; } catch (e) { return { days: {}, sent: 0, dirty: [] }; } })();
if (!U.dirty) U.dirty = [];
const persist = () => { const ks = Object.keys(U.days).sort(); ks.slice(0, Math.max(0, ks.length - KEEP)).forEach((k) => delete U.days[k]); ls.set(KEY, JSON.stringify(U)); };
const today = () => { const k = dayKey(); if (!U.days[k]) U.days[k] = blank(); if (!U.dirty.includes(k)) U.dirty.push(k); return U.days[k]; };

let getState = () => ({});
export function startUsage(fn) {
  getState = fn;
  setInterval(tick, 60000);
  setTimeout(send, 2 * 60000);
  setInterval(() => { if (Date.now() - (U.sent || 0) > SEND_EVERY) send(); }, 10 * 60000);
}
// Hvert minut: hvad lavede skærmen? Skjult fane/app = slukket (tælles ikke)
function tick() {
  if (document.hidden) return;
  const st = getState(); const h = new Date().getHours(); const t = today();
  if (st.black) t.d[h]++;
  else if (st.saver) t.s[h]++;
  else if (Date.now() - (st.last || 0) < 90000) { t.a[h]++; const who = settings.me || '_'; const w = t.w[who] || (t.w[who] = {}); w[h] = (w[h] || 0) + 1; }
  else t.i[h]++;
  persist();
}
export function page(id) { if (!id) return; const t = today(); t.p[id] = (t.p[id] || 0) + 1; persist(); }
const lastCard = {};
export function card(id) { if (!id || Date.now() - (lastCard[id] || 0) < 5000) return; lastCard[id] = Date.now(); const t = today(); t.c[id] = (t.c[id] || 0) + 1; persist(); }

async function send() {
  if (!hasProxy() || !U.dirty.length) return;
  const days = {}; U.dirty.forEach((k) => { if (U.days[k]) days[k] = U.days[k]; });
  try {
    const r = await workerFetch('/usage', { method: 'POST', body: JSON.stringify({ id: screenId(), name: screenName(), days }) });
    if (r.ok) { U.sent = Date.now(); U.dirty = U.dirty.includes(dayKey()) ? [dayKey()] : []; persist(); }
  } catch (e) { /* prøver igen senere */ }
}

// Alle skærmes tal (hentes kun, når oversigten er åben – og højst hvert 10. minut). Denne skærms egne tal er altid friske.
let cache = null; let cacheAt = 0; let loading = null;
export function all(force) {
  if (!hasProxy()) return Promise.resolve(merge({}));
  if (!force && cache && Date.now() - cacheAt < 10 * 60000) return Promise.resolve(merge(cache));
  if (!loading) loading = workerFetch('/usage').then((r) => r.json()).then((j) => { cache = (j && j.screens) || {}; cacheAt = Date.now(); return merge(cache); })
    .catch(() => merge(cache || {})).finally(() => { loading = null; });
  return loading;
}
export const cached = () => (cache ? merge(cache) : null);
export const local = () => merge({});
function merge(srv) {
  const out = { ...srv }; const me = screenId();
  out[me] = { name: screenName(), at: Date.now(), me: true, days: { ...((srv[me] || {}).days || {}), ...U.days } };
  return out;
}

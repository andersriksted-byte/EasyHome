// easyHome – fælles hjælpefunktioner og indstillinger (gemmes i browserens localStorage på tabletten)

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = (n) => String(n).padStart(2, '0');
export const DAYS = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
export const DAYS_LONG = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
export const MONTHS = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export const longDate = (d) => `${cap(DAYS_LONG[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
export const uid = () => Math.random().toString(36).slice(2, 10);

export function relTime(date) {
  const min = Math.round((Date.now() - date.getTime()) / 60000);
  if (min < 1) return 'lige nu';
  if (min < 60) return `${min} min siden`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} t siden`;
  return `${date.getDate()}. ${MONTHS[date.getMonth()].slice(0, 3)}`;
}

const KEY = 'easyhome.v1';

export const DEFAULTS = {
  theme: 'auto', // 'auto' skifter mellem dagTema og natTema ved solop-/nedgang
  dayTheme: 'sand',
  nightTheme: 'aften',
  navOpen: false,
  proxy: { url: 'https://easyhome.andersriksted.workers.dev', key: '' },
  family: { name: 'Familien Riksted', members: [] }, // members: [{ id, name, color }]
  me: '', // valgt profil på denne skærm
  services: {}, // tjenester slået fra: { nyheder: false, … }
  layouts: {}, // egne forsider pr. familiemedlem: { <id>: [ … ] }
  location: { name: 'København', lat: 55.6761, lon: 12.5683 }, // ældre felt – flyttes ind i places ved start
  places: [], // [{ id, label, name, lat, lon }] – første sted er 'hjem'
  weather: { model: 'dmi_seamless', step: 60 }, // step: minutter mellem punkterne i vejrkortet
  news: { sources: ['dr-seneste', 'tv2', 'jp'], custom: [], publicProxyForTest: false, rotateSecs: 20 },
  calendars: [],
  football: { leagues: [], teams: [] },
  el: { area: 'auto', markup: '' },
  countdown: { name: 'Juleaften', date: '2026-12-24' }, // ældre felt – flyttes til countdowns ved start
  countdowns: undefined,
  sonos: { groupId: null },
  look: { bg: 'theme', url: '', imageId: '', alpha: 100, blur: true },
  tv: {
    channels: [
      { name: 'DR1', url: 'https://www.dr.dk/drtv/kanal/dr1_20875' },
      { name: 'DR2', url: 'https://www.dr.dk/drtv/kanal/dr2_20876' },
      { name: 'DR Ramasjang', url: 'https://www.dr.dk/drtv/ramasjang' },
      { name: 'TV-guide', url: 'https://www.dr.dk/drtv/tv-guide' }
    ]
  },
  layout: [
    { id: 'uge', w: 4, h: 1 },
    { id: 'vejr', w: 2, h: 1 },
    { id: 'nyheder', w: 2, h: 1 },
    { id: 'sonos', w: 1, h: 1 },
    { id: 'nedtaelling', w: 1, h: 1 }
  ]
};

function merge(base, over) {
  if (Array.isArray(base)) return Array.isArray(over) ? over : base;
  if (base && typeof base === 'object') {
    const out = { ...base };
    for (const k of Object.keys(over || {})) out[k] = k in base ? merge(base[k], over[k]) : over[k];
    return out;
  }
  return over === undefined ? base : over;
}

function load() {
  try { return merge(DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return structuredClone(DEFAULTS); }
}

export const settings = load();
// Felter der kun gælder for den enkelte skærm – alt andet deles mellem skærmene via workeren
export const LOCAL_ONLY = ['proxy', 'personal', 'navOpen', 'navPin', 'me', 'gridCols', 'gridColsBy', 'timers', 'keepAwake', 'themeForce', 'calHidden', 'calTodo', 'sonosRoom', 'sonosPrefer', 'screenOff', 'calViewLast']; // gridCols: kortstørrelse pr. skærm (iPad og Mac er forskellige)
let savedHook = null;
export function onSaved(fn) { savedHook = fn; }
function write() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* fx privat tilstand */ } }
export function save() { settings.updatedAt = Date.now(); write(); if (savedHook) savedHook(); }
// Login/log ud: gem kun denne skærms egne felter. Tidsstemplet nulstilles, så skærmen altid henter de fælles indstillinger først
// (ellers kunne gamle indstillinger fra en skærm, der har været logget ud længe, overskrive alle de andre skærmes)
export function saveLogin() { settings.updatedAt = 0; write(); try { localStorage.removeItem('easyhome.syncedOnce'); } catch (e) { /* ignorer */ } }
export function replaceSettings(obj) {
  const next = merge(DEFAULTS, obj);
  for (const k of Object.keys(settings)) delete settings[k];
  Object.assign(settings, next);
  save();
}
// Brug indstillinger fra en anden skærm, men behold denne skærms egne felter
export function applyShared(obj, updatedAt) {
  const keep = {}; LOCAL_ONLY.forEach((k) => { keep[k] = settings[k]; });
  const next = merge(DEFAULTS, obj);
  for (const k of Object.keys(settings)) delete settings[k];
  Object.assign(settings, next, keep, { updatedAt });
  write();
}
export function sharedSettings() {
  const out = {};
  for (const k of Object.keys(settings)) if (!LOCAL_ONLY.includes(k) && k !== 'updatedAt') out[k] = settings[k];
  return out;
}

export function setPath(path, value) {
  const keys = path.split('.');
  let o = settings;
  while (keys.length > 1) { const k = keys.shift(); if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k]; }
  o[keys[0]] = value;
  save();
}

export const hasProxy = () => !!(settings.proxy.url && settings.proxy.key);
const base = () => settings.proxy.url.replace(/\/+$/, '');

// Kalder Cloudflare-workeren (proxy + Sonos). Nøglen sendes i en header.
// Trafik til serveren fra denne skærm, talt pr. område (fx /aula, /settings) – vises under Indstillinger → Server og skærme
export const traffic = { since: Date.now(), by: {}, n: 0, bytes: 0 };
// Samlet hentning: GET-adresser til Aula, Holdsport, Claus Sloth og DBU huskes, og prefetchBatch() henter dem alle i én forespørgsel
// lige før de skal bruges. Svarene ligger klar i 30 sek. og bruges i stedet for en ny forespørgsel.
const BATCH_RE = /^\/(aula|holdsport|trainsoft|dbu)\//; const seenPaths = new Map(); const pre = new Map();
export async function prefetchBatch() {
  if (!hasProxy()) return; const now = Date.now();
  const paths = [...seenPaths.entries()].filter(([, t]) => now - t < 12 * 60000).map(([p]) => p).filter((p) => !/force=1/.test(p)).slice(0, 8);
  if (paths.length < 2) return;
  try { const r = await workerFetch('/batch', { method: 'POST', body: JSON.stringify({ paths }) }); const j = await r.json();
    Object.entries(j.results || {}).forEach(([p, v]) => pre.set(p, { ...v, at: Date.now() })); } catch (e) { /* så henter hver for sig som før */ }
}
export async function workerFetch(path, opts = {}) {
  if (!hasProxy()) throw new Error('NO_PROXY');
  if (!opts.method && BATCH_RE.test(path)) { seenPaths.set(path, Date.now()); const h = pre.get(path); if (h && Date.now() - h.at < 30000) { pre.delete(path);
    if (h.status === 200) { traffic.by['/batch-hit'] = (traffic.by['/batch-hit'] || 0) + 1; return new Response(h.body, { status: 200, headers: { 'Content-Type': 'application/json' } }); } } }
  { const k = '/' + String(path).split(/[/?]/)[1]; traffic.by[k] = (traffic.by[k] || 0) + 1; traffic.n++; }
  const res = await fetch(base() + path, {
    ...opts,
    headers: { 'X-Dash-Key': settings.proxy.key, ...(opts.body ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) }
  });
  // Kun når workeren afviser selve easyHome-login (fejlen "Forkert nøgle") – ikke når fx TrainSoft eller Holdsport afviser et login
  if (res.status === 401 && String(settings.proxy.key).startsWith('t1.') && authHook) { let j = null; try { j = await res.clone().json(); } catch (e) { /* ignorer */ } if (j && j.error === 'Forkert nøgle') authHook(); }
  if (!res.ok) {
    // Vis workerens egen forklaring (fx "Energi Data Service svarede 403") i stedet for kun et tal
    let msg = `HTTP ${res.status}`; try { const j = await res.clone().json(); if (j && j.error) msg = j.error; else if (j && j.errorCode) msg += ' ' + j.errorCode + (j.reason ? ' (' + j.reason + ')' : ''); } catch (e) { /* ikke JSON */ }
    throw new Error(msg);
  }
  return res;
}
let authHook = null;
// Kaldes når skærmens login ikke længere gælder (fx efter "Log alle skærme ud")
export function onAuthLost(fn) { authHook = fn; }

// Henter tekst (RSS, iCal) fra en anden side via workeren, fordi browseren ellers blokerer (CORS).
export async function fetchText(url, { allowPublic = false } = {}) {
  if (hasProxy()) return (await workerFetch('/proxy?url=' + encodeURIComponent(url))).text();
  if (allowPublic) {
    const res = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(url));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  }
  throw new Error('NO_PROXY');
}

// Udseende pr. bruger: er en person valgt på skærmen og har vedkommende eget udseende, bruges det (ellers familiens)
export const AP_KEYS = ['theme', 'dayTheme', 'nightTheme', 'look'];
export const apOwn = () => !!(settings.me && settings.lookBy && settings.lookBy[settings.me]);
export function ap(k) { const o = settings.me && settings.lookBy && settings.lookBy[settings.me]; return o && o[k] !== undefined ? o[k] : settings[k]; }
export function setAp(k, v) {
  if (apOwn()) { settings.lookBy[settings.me][k] = v; } else settings[k] = v;
  save();
}
// Giv den valgte person sit eget udseende (startende som en kopi af familiens) – eller gå tilbage til familiens
export function apMakeOwn(on) {
  if (!settings.me) return;
  settings.lookBy = settings.lookBy || {};
  if (on) settings.lookBy[settings.me] = Object.fromEntries(AP_KEYS.map((k) => [k, JSON.parse(JSON.stringify(settings[k] ?? null))]));
  else delete settings.lookBy[settings.me];
  save();
}

// Lys: WiZ-lamper.
// Skærmen med easyHome-appen ("styreskærmen") taler direkte med lamperne på det lokale net via appen.
// Andre skærme og telefoner ser lampernes tilstand og sender kommandoer gennem workeren, som styreskærmen henter.
import { workerFetch, hasProxy } from './util.js';

const NB = typeof window !== 'undefined' ? window.EasyHomeNative : null;
export const isHub = () => !!NB;
// Luk easyHome-appen (Android)
export function openDesktop() { try { NB && NB.postMessage(JSON.stringify({ id: 0, op: 'desktop' })); } catch (e) { /* intet */ } }
export function closeApp() { try { NB && NB.postMessage(JSON.stringify({ id: 0, op: 'close' })); } catch (e) { /* intet */ } }
export const state = { lamps: {}, at: 0, hubAt: 0, err: '', app: '', searching: false, loaded: false };
export const APK = 'https://github.com/andersriksted-byte/EasyHome/releases/download/app/easyHome.apk';

let seq = 0; const pend = {}; let changed = () => {}; let fast = () => false; let started = false;
let fastUntil = 0; let pushT = 0; let lastPush = ''; let lastPushAt = 0;

function listen() { if (NB && !NB.onmessage) NB.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } const p = pend[m.id]; if (p) { delete pend[m.id]; p(m); } }; }
// Fælles kanal til appen (bruges også af kameraerne)
export function native(op, args = {}, ms = 12000) { if (!NB) return Promise.reject(new Error('Kun på skærmen med easyHome-appen')); listen(); return nat(op, args, ms); }
function nat(op, args = {}, ms = 12000) {
  listen();
  return new Promise((res, rej) => {
    const id = ++seq; pend[id] = (m) => (m.ok ? res(m) : rej(new Error(m.error || 'Fejl i appen')));
    try { NB.postMessage(JSON.stringify({ id, op, ...args })); } catch (e) { delete pend[id]; rej(e); return; }
    setTimeout(() => { if (pend[id]) { delete pend[id]; rej(new Error('Appen svarer ikke')); } }, ms);
  });
}

// Lampens tilstand i en fast, lille form
function norm(x, old = {}) {
  const mod = x.module || old.module || '';
  const rgb = x.r !== undefined && !x.temp && (x.r || x.g || x.b) ? [x.r, x.g, x.b] : null;
  return { mac: String(x.mac || old.mac || '').toLowerCase(), ip: x.ip || old.ip, on: !!x.state, dim: x.dimming ?? old.dim ?? 100, temp: x.temp || 0, rgb, scene: x.sceneId || 0, module: mod,
    color: !mod || /RGB/i.test(mod), white: !mod || /RGB|TW/i.test(mod),
    // Laveste farvetemperatur: farvepærer kan gå ned til 2200 K (Hygge), rent hvide (TW) kun til 2700 K
    tmin: !mod || /RGB/i.test(mod) ? 2200 : 2700,
    // Stikkontakter (WiZ Smart Plug) kan kun tænde og slukke – ingen lysstyrke
    dimm: !/SOCKET|PLUG/i.test(mod), seen: Date.now(),
    // Twinkly-julelys: eget navn fra lyset, og "fx" når det kører sine egne effekter
    tw: /^TWINKLY/i.test(mod), name: x.name || old.name || '', fx: /^TWINKLY/i.test(mod) ? (x.twMode !== undefined ? /movie|effect|playlist/.test(x.twMode) : (x.fx ?? old.fx ?? false)) : false };
}
const compact = () => Object.values(state.lamps).map((l) => ({ mac: l.mac, on: l.on, dim: l.dim, temp: l.temp, rgb: l.rgb, scene: l.scene, module: l.module, color: l.color, white: l.white, dimm: l.dimm, gone: Date.now() - l.seen > 75000, ...(l.tw ? { tw: true, name: l.name, fx: l.fx } : {}) }));
export const list = () => Object.values(state.lamps).sort((a, b) => a.mac.localeCompare(b.mac));

function merge(arr) { (arr || []).forEach((x) => { const o = state.lamps[String(x.mac || '').toLowerCase()]; const n = norm(x, o); if (n.mac) state.lamps[n.mac] = n; }); state.at = Date.now(); state.loaded = true; saveKnown(); }
// Styreskærmen husker alle lamper, den har fundet (MAC, IP og sidste tilstand). Ellers forsvinder en lampe,
// der ikke svarer på søgningen lige når skærmen genstarter (fx efter en opdatering), indtil næste søgning.
const KNOWN = 'easyhome.lyKnown';
function saveKnown() { if (!NB) return; try { localStorage.setItem(KNOWN, JSON.stringify(Object.values(state.lamps).map((l) => ({ mac: l.mac, ip: l.ip, module: l.module, name: l.name, state: l.on, dimming: l.dim, temp: l.temp, ...(l.rgb ? { r: l.rgb[0], g: l.rgb[1], b: l.rgb[2] } : {}) })))); } catch (e) { /* fuld */ } }
function loadKnown() { try { (JSON.parse(localStorage.getItem(KNOWN) || '[]') || []).forEach((x) => { const n = norm(x); n.seen = 0; /* kendt fra sidst, men ikke set endnu: tæller ikke som tændt, før den svarer */ if (n.mac && n.ip && !state.lamps[n.mac]) state.lamps[n.mac] = n; }); if (Object.keys(state.lamps).length) state.loaded = true; } catch (e) { /* intet */ } }

// Styreskærmen: del tilstanden med de andre skærme (kun når den har ændret sig – sparer på serverens skrivninger)
function pushSoon() {
  if (!NB || !hasProxy()) return; clearTimeout(pushT);
  pushT = setTimeout(() => {
    const body = JSON.stringify(compact()); const beat = Date.now() - lastPushAt > 30 * 60000;
    if (body === lastPush && !beat) return; lastPush = body; lastPushAt = Date.now();
    workerFetch('/lys/state', { method: 'POST', body: JSON.stringify({ lamps: JSON.parse(body) }) }).catch(() => {});
  }, 1500);
}

export async function discover() {
  if (!NB) { if (hasProxy()) await workerFetch('/lys/cmd', { method: 'POST', body: JSON.stringify({ op: 'discover' }) }); fastUntil = Date.now() + 30000; return; }
  state.searching = true; changed();
  try { const r = await nat('discover', { ms: 3500 }); merge(r.lamps); state.err = ''; }
  catch (e) { state.err = e.message; }
  finally { state.searching = false; changed(); pushSoon(); }
}
async function refreshHub() {
  const ips = list().map((l) => l.ip).filter(Boolean); if (!ips.length) return;
  const tips = list().filter((l) => l.tw && l.ip).map((l) => l.ip);
  try { const r = await nat('get', { ips, tips }); const before = JSON.stringify(compact());
    // En lampe, der lige har fået en kommando, må ikke springe tilbage, fordi en aflæsning startede før kommandoen (så ser det ud, som om trykket ikke tog)
    const now = Date.now(); const hold = {}; Object.keys(hubPend).forEach((m) => { if (hubPend[m] > now && state.lamps[m]) hold[m] = pick(state.lamps[m]); else delete hubPend[m]; });
    merge(r.lamps); Object.keys(hold).forEach((m) => { if (state.lamps[m]) Object.assign(state.lamps[m], hold[m]); });
    state.err = ''; if (JSON.stringify(compact()) !== before) changed(); pushSoon(); }
  catch (e) { state.err = e.message; }
}
async function refreshRemote() {
  if (!hasProxy()) return;
  try { const j = await (await workerFetch('/lys/state')).json(); const before = JSON.stringify(compact());
    state.hubAt = j.at || 0; const keep = {}; (j.lamps || []).forEach((x) => { keep[x.mac] = { ...x, seen: x.gone ? 0 : Date.now() }; });
    // En kommando, der lige er sendt, vises med det samme – overskriv den ikke med en ældre tilstand
    if (Date.now() < pendingUntil) Object.keys(keep).forEach((m) => { if (state.lamps[m]) keep[m] = { ...keep[m], ...pick(state.lamps[m]) }; });
    state.lamps = keep; state.at = Date.now(); state.loaded = true; state.err = '';
    if (JSON.stringify(compact()) !== before) changed(); }
  catch (e) { state.err = e.message; }
}
const pick = (l) => ({ on: l.on, dim: l.dim, temp: l.temp, rgb: l.rgb });
let pendingUntil = 0;
const hubPend = {}; // mac → indtil hvornår den nye tilstand holdes på styreskærmen
let hotUntil = 0;
async function pollCmds() {
  if (!hasProxy()) return false;
  try { const j = await (await workerFetch('/lys/poll')).json();
    for (const c of j.cmds || []) { if (c.op === 'discover') { await discover(); lastPush = ''; pushSoon(); /* svar altid, så telefonen kan se, at tilstanden er frisk */ } else if (c.macs && c.params) await set(c.macs, c.params, true); }
    return !!(j.cmds && j.cmds.length); }
  catch (e) { return false; /* prøver igen om lidt */ }
}

function optimistic(macs, p) {
  macs.forEach((m) => { const l = state.lamps[m]; if (!l) return;
    if (p.state !== undefined) l.on = !!p.state;
    if (p.dimming !== undefined) { l.dim = p.dimming; l.on = true; }
    if (p.temp) { l.temp = p.temp; l.rgb = null; l.on = true; }
    if (p.r !== undefined) { l.rgb = [p.r, p.g, p.b]; l.temp = 0; l.on = true; }
    if (l.tw) { if (p.sceneId) { l.fx = true; l.rgb = null; l.temp = 0; l.on = true; } else if (p.r !== undefined || p.temp) l.fx = false; } });
  changed();
}

// Tænd/sluk/dæmp/farve for én eller flere lamper (efter MAC)
export async function set(macs, params, fromRemote) {
  macs = macs.map((m) => String(m).toLowerCase()).filter((m) => state.lamps[m]);
  if (!macs.length) return;
  optimistic(macs, params);
  if (NB) {
    const until = Date.now() + 2500; macs.forEach((m) => { hubPend[m] = until; });
    const ips = macs.map((m) => state.lamps[m].ip).filter(Boolean); const tips = macs.filter((m) => state.lamps[m].tw).map((m) => state.lamps[m].ip).filter(Boolean);
    const r = await nat('set', { ips, tips, params });
    setTimeout(refreshHub, 400);
    if ((r.done || []).length < ips.length && !fromRemote) throw new Error('En lampe svarede ikke');
    return;
  }
  if (!hasProxy()) throw new Error('Ingen forbindelse til serveren');
  pendingUntil = Date.now() + 8000; fastUntil = Date.now() + 20000;
  const r = await workerFetch('/lys/cmd', { method: 'POST', body: JSON.stringify({ op: 'set', macs, params }) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Kunne ikke sende');
}

/* Telefon/Mac: er tilstanden gammel (fx efter natten, hvor timerne har slukket lyset), beder vi vægskærmen om at se efter og melde tilbage */
let askAt = 0;
export function freshen() {
  if (NB || !hasProxy() || document.hidden) return; const now = Date.now();
  if (now - (state.hubAt || 0) < 3 * 60000 || now - askAt < 2 * 60000) return;
  askAt = now; state.asking = true; fastUntil = now + 70000; changed();
  workerFetch('/lys/cmd', { method: 'POST', body: JSON.stringify({ op: 'discover' }) }).catch(() => {});
  setTimeout(() => { state.asking = false; changed(); }, 70000);
}
export const noReply = () => !NB && askAt > 0 && !state.asking && (state.hubAt || 0) < askAt;
export function start(opts) {
  if (started) return; started = true;
  changed = opts.changed || changed; fast = opts.fast || fast;
  if (NB) {
    listen();
    nat('hello').then((r) => { state.app = r.app || ''; }).catch(() => {});
    loadKnown(); if (list().length) { changed(); refreshHub(); }
    discover();
    // Søg igen kort efter start – en lampe kan være for langsom til at svare første gang
    setTimeout(discover, 20000); setTimeout(discover, 90000);
    setInterval(discover, 10 * 60000);
    let n = 0; setInterval(() => { n++; if (fast() || n % 4 === 0) refreshHub(); }, 4000);
    // Kommandoer fra telefoner/andre skærme: hvert 30. sek. – og hvert 2. sek. i 2 minutter efter en kommando (den store skærm er det vigtigste; sparer serverens læsninger)
    const loop = async () => { const got = await pollCmds(); if (got) hotUntil = Date.now() + 120000; setTimeout(loop, Date.now() < hotUntil ? 2000 : (window.__ehNight && window.__ehNight()) ? 120000 : 30000); }; loop();
  } else {
    refreshRemote().then(freshen); document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshRemote().then(freshen); });
    let n = 0; setInterval(() => { n++; if (document.hidden) return; if (Date.now() < fastUntil ? n % 1 === 0 : fast() ? n % 3 === 0 : n % 30 === 0) refreshRemote(); }, 2000);
  }
}

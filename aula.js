// Aula (skole/institution) via workeren: kalender, beskeder og opslag.
// Login sker som Aula-appen: forælderen logger ind med MitID i browseren, og workeren gemmer nøglerne.
import { workerFetch, hasProxy } from './util.js';

export const state = { connected: null, kids: [], events: [], threads: [], posts: [], at: 0, err: '', busy: false, errors: [] };

async function call(path, body) {
  const r = await workerFetch('/aula/' + path, body !== undefined ? { method: 'POST', body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (j && j.error) throw new Error(j.error);
  return j;
}
const conv = (e) => ({ ...e, start: e.start ? new Date(e.start) : null, end: e.end ? new Date(e.end) : null, at: e.at ? new Date(e.at) : null });

export async function start() { return (await call('start', {})).url; }
export async function finish(url) { const j = await call('finish', { url }); state.connected = true; state.kids = j.kids || []; state.at = 0; return j; }
export async function disconnect() { await call('disconnect', {}); state.connected = false; state.events = []; state.threads = []; state.posts = []; }

// Hentes højst hvert 5. minut (workeren gemmer svaret i 5 minutter)
export async function load(force = false) {
  if (!hasProxy() || state.busy) return false;
  if (!force && state.at && Date.now() - state.at < 5 * 60000) return false;
  state.busy = true;
  try {
    const j = await call('data' + (force ? '?force=1' : ''));
    state.connected = j.connected !== false; state.expired = !!j.expired;
    if (state.connected) {
      state.kids = j.kids || []; state.events = (j.events || []).map(conv); state.threads = (j.threads || []).map(conv); state.posts = (j.posts || []).map(conv); state.errors = j.errors || [];
    }
    state.err = ''; state.at = Date.now(); return true;
  } catch (e) { state.err = e.message; state.at = Date.now() - 4 * 60000; return true; } finally { state.busy = false; }
}

// Hvornår har denne skærm sidst set Aulas opslag (så nye kan vises i Beskeder)
const SEEN = 'easyhome.aulaSeen';
export const seenAt = () => { try { return +localStorage.getItem(SEEN) || 0; } catch (e) { return 0; } };
export const markSeen = () => { try { localStorage.setItem(SEEN, String(Date.now())); } catch (e) { /* ignorer */ } };

// Hele tråden og "markér som læst" i Aula
export const threads = {}; // id → { msgs, err, busy }
// Tråde, der er hentet, huskes på skærmen (til der kommer noget nyt i dem) – så vises de med det samme og Aula spørges sjældnere
const TK = 'easyhome.aulaThreads'; const atKey = (t) => (t.at ? new Date(t.at).toISOString() : '');
let TC = {}; try { TC = JSON.parse(localStorage.getItem(TK) || '{}') || {}; } catch (e) { TC = {}; }
const tcSave = () => { try { const ks = Object.keys(TC).sort((a, b) => (TC[b].t || 0) - (TC[a].t || 0)).slice(0, 40); const o = {}; ks.forEach((k) => { o[k] = TC[k]; }); TC = o; localStorage.setItem(TK, JSON.stringify(o)); } catch (e) { /* fuld – ignorer */ } };
export function cachedThread(t) { const c = TC[t.id]; if (!c || c.at !== atKey(t)) return null; const st = threads[t.id] = threads[t.id] || {}; if (!st.msgs) { st.msgs = c.msgs.map(conv); st.subject = c.subject; } return st; }
export async function openThread(t) {
  if (cachedThread(t) && threads[t.id].msgs && !threads[t.id].err) return threads[t.id];
  const st = threads[t.id] = threads[t.id] || {}; if (st.busy) return st; st.busy = true; st.err = '';
  try {
    const j = await call('thread?id=' + t.id + '&at=' + encodeURIComponent(atKey(t))); st.msgs = (j.messages || []).map(conv); st.subject = j.subject;
    TC[t.id] = { at: atKey(t), t: Date.now(), subject: j.subject, msgs: j.messages || [] }; tcSave();
    const last = st.msgs[0]; // nyeste først
    if (!t.read && last) { await call('status', { sub: t.sub, read: true }).catch(() => call('read', { sub: t.sub, msg: last.id }).catch(() => {})); t.read = true; }
  } catch (e) { st.err = e.message; } finally { st.busy = false; }
  return st;
}
// Lektier og ugeplan (Meebook) pr. uge, fx "2026-W49"
export const homework = {};
export async function loadHomework(week, force = false) {
  const h = homework[week]; if (h && (h.busy || (!force && Date.now() - h.at < 30 * 60000))) return false;
  homework[week] = { ...(h || {}), busy: true, at: Date.now() };
  try { const j = await call('homework?week=' + week + (force ? '&force=1' : '')); homework[week] = { persons: j.persons || [], err: j.error || '', at: Date.now() }; }
  catch (e) { homework[week] = { persons: (h && h.persons) || [], err: e.message, at: Date.now() }; }
  return true;
}

// Markér en tråd som læst eller ulæst i Aula (vises med det samme)
export async function setRead(t, read) { const was = t.read; t.read = read; try { await call('status', { sub: t.sub, read }); return true; } catch (e) { t.read = was; throw e; } }
// Meld fravær (ny Aula-besked til lærerne)
export async function sendAbsence(recipients, subject, text) { await call('absence', { recipients, subject, text }); state.at = 0; }

// Slet en tråd i Aula
export async function deleteThread(t) { await deleteThreads([t]); }
// Slet flere tråde i Aula på én gang (når skraldespanden i easyHome tømmes)
export async function deleteThreads(list) { if (!list.length) return; await call('delete', { items: list.map((t) => ({ id: t.id, sub: t.sub || t.id })) }); const ids = list.map((t) => t.id); state.threads = state.threads.filter((x) => !ids.includes(x.id)); ids.forEach((id) => { delete threads[id]; }); }

// Skolens fravær i MinUddannelse (samme sted som Aulas "Meld fravær"): børn, registreret fravær, indmeld og slet
export const mu = { kids: [], groups: [], stats: {}, at: 0, err: '', busy: false };
export async function loadMu(force = false) {
  if (!hasProxy() || mu.busy) return false;
  if (!force && mu.at && Date.now() - mu.at < 5 * 60000) return false;
  mu.busy = true;
  try { const j = await call('mu' + (force ? '?force=1' : '')); mu.kids = j.kids || []; mu.groups = j.groups || []; mu.stats = j.stats || {}; mu.err = ''; mu.at = Date.now(); return true; }
  catch (e) { mu.err = e.message; mu.at = Date.now(); return true; } finally { mu.busy = false; }
}
export async function reportMu(o) { const j = await call('mu/report', o); mu.at = 0; await loadMu(true); return j; }
export async function deleteMu(guids) { await call('mu/delete', { guids }); mu.groups = mu.groups.filter((g) => !g.guids.some((x) => guids.includes(x))); mu.at = 0; loadMu(true); }

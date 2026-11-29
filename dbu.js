// DBU KampKlar (mit.dbu.dk): holdets aktiviteter, tilmeld/frameld og beskeder fra træner og klub via workeren.
// Forælderens DBU-login ligger kun i workeren.
import { workerFetch, hasProxy, settings } from './util.js';

export const state = { connected: null, teams: [], activities: [], messages: [], at: 0, err: '', busy: false, pending: {}, details: {}, msgs: {} };

async function call(path, body) {
  const r = await workerFetch('/dbu/' + path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (j && j.error) throw new Error(j.error);
  return j;
}
const conv = (a) => ({ ...a, start: a.start ? new Date(a.start) : null, end: a.end ? new Date(a.end) : null });

export async function connect(username, password) { await call('connect', { username, password }); state.connected = true; state.at = 0; }
export async function disconnect() { await call('disconnect', {}); state.connected = false; state.activities = []; state.messages = []; state.teams = []; }

// Hentes højst hvert 3. minut (workeren gemmer svaret i 3 minutter)
export async function load(force = false) {
  if (!hasProxy() || state.busy) return false;
  if (!force && state.at && Date.now() - state.at < 3 * 60000) return false;
  state.busy = true;
  try {
    const j = await call('data' + (force ? '?force=1' : ''));
    state.connected = j.connected !== false;
    if (state.connected) { state.teams = j.teams || []; state.activities = (j.activities || []).map(conv); state.messages = (j.messages || []).map((m) => ({ ...m, at: m.at ? new Date(m.at) : null })); }
    state.err = ''; state.at = Date.now(); return true;
  } catch (e) { state.err = e.message; state.at = Date.now() - 2 * 60000; return true; } finally { state.busy = false; }
}
export async function details(a) {
  const d = state.details[a.id]; if (d && (d.busy || Date.now() - d.at < 5 * 60000)) return false;
  state.details[a.id] = { ...(d || {}), busy: true, at: Date.now() };
  try { state.details[a.id] = { ...(await call('activity?id=' + a.id)), at: Date.now() }; } catch (e) { state.details[a.id] = { err: e.message, at: Date.now() }; }
  return true;
}
export async function message(m) {
  if (state.msgs[m.id]) return false;
  state.msgs[m.id] = { busy: true };
  try { state.msgs[m.id] = await call('message?id=' + m.id); } catch (e) { state.msgs[m.id] = { err: e.message }; }
  return true;
}
// Tilmeld / frameld – vises med det samme og hentes igen bagefter
export async function signup(a, action, comment = '') {
  state.pending[a.id] = action;
  try { const r = await call('signup', { id: a.id, action, comment }); a.state = action === 'Tilmeld' ? 'yes' : 'no'; a.my = action === 'Tilmeld' ? 'Tilmeldt' : 'Frameldt'; delete state.details[a.id]; return r; }
  finally { delete state.pending[a.id]; setTimeout(() => load(true), 1500); }
}

// Hvem i familien holdet hører til (Indstillinger → Forbindelse)
export const memberOf = (team) => ((settings.dbu || {}).map || {})[team] || '';
export const upcoming = () => state.activities.filter((a) => a.start && (a.end || a.start).getTime() > Date.now() - 2 * 3600000);

// Nyt siden sidst: beskeder og aktiviteter, der er lagt op, siden man så KampKlar på denne skærm
const SEEN = 'easyhome.dbuSeen'; const SEENA = 'easyhome.dbuSeenActs';
export const seenAt = () => { try { return +localStorage.getItem(SEEN) || 0; } catch (e) { return 0; } };
export const seenActs = () => { try { return JSON.parse(localStorage.getItem(SEENA) || 'null'); } catch (e) { return null; } };
export function markSeen() {
  try { localStorage.setItem(SEEN, String(Date.now())); localStorage.setItem(SEENA, JSON.stringify(state.activities.map((a) => a.id))); } catch (e) { /* ignorer */ }
}
// Første gang: alt, der allerede findes, regnes som set (så der ikke kommer en stak "nye" aktiviteter)
export function initSeen() { if (seenActs() === null && state.activities.length) { try { localStorage.setItem(SEENA, JSON.stringify(state.activities.map((a) => a.id))); if (!seenAt()) localStorage.setItem(SEEN, String(Date.now())); } catch (e) { /* ignorer */ } } }

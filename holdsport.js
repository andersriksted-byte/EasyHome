// Holdsport / SportMember: træning og kampe for familiens profiler (forælder og børn) via workeren.
// Login ligger kun i workeren; her hentes aktiviteterne og man kan melde til og fra.
import { workerFetch, hasProxy, settings } from './util.js';

export const state = { connected: null, profiles: [], items: null, messages: [], at: 0, err: '', busy: false, pending: {} };

async function call(path, body) {
  const r = await workerFetch('/holdsport/' + path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (j && j.error) throw new Error(j.error);
  return j;
}

export async function connect(username, password) {
  const j = await call('connect', { username, password });
  state.connected = true; state.profiles = j.profiles || []; state.items = null; state.at = 0;
  return j;
}
export async function disconnect() { await call('disconnect', {}); state.connected = false; state.profiles = []; state.items = []; }

// Hentes højst hvert 3. minut (workeren gemmer Holdsports svar i 4 minutter)
export async function load(force = false) {
  if (!hasProxy() || state.busy) return false;
  if (!force && state.at && Date.now() - state.at < 3 * 60000) return false;
  state.busy = true;
  try {
    const j = await call('feed');
    state.connected = j.connected !== false;
    if (!state.connected) { state.items = []; state.at = Date.now(); return true; }
    state.messages = (j.messages || []).map((m) => ({ ...m, at: m.at ? new Date(m.at) : null }));
    state.items = (j.items || []).map((x) => ({ ...x, start: x.start ? new Date(x.start) : null, end: x.end ? new Date(x.end) : null }));
    if (!state.profiles.length) { const st = await call('status').catch(() => null); if (st && st.profiles) state.profiles = st.profiles; }
    state.err = ''; state.at = Date.now();
    return true;
  } catch (e) { state.err = e.message; state.at = Date.now() - 2 * 60000; return true; } finally { state.busy = false; }
}

// Meld til/fra: js = 1 deltager, 2 afbud, 0 måske/kan. Vises med det samme, og hentes igen bagefter.
export async function answer(item, js) {
  state.pending[item.key] = js;
  try {
    await call('answer', { pid: item.pid, id: item.id, js });
    item.status = js === 1 ? 1 : js === 2 ? 2 : 3;
  } finally { delete state.pending[item.key]; }
  setTimeout(() => load(true), 1500);
}

// Hvem i familien en Holdsport-profil hører til (Indstillinger → Forbindelse)
export const memberOf = (pid) => ((settings.holdsport || {}).map || {})[pid] || '';
export const upcoming = (days = 14) => (state.items || []).filter((x) => x.start && x.start.getTime() > Date.now() - 2 * 3600000 && x.start.getTime() < Date.now() + days * 86400000);
export const STATUS = { 0: 'Ikke svaret', 1: 'Deltager', 2: 'Afbud', 3: 'Måske', 4: 'Udtaget', 5: 'Ukendt' };

// Nye beskeder: dem der er kommet siden sidst, man så Beskeder på denne skærm
const SEEN = 'easyhome.hsSeen';
export const seenAt = () => { try { return +localStorage.getItem(SEEN) || 0; } catch (e) { return 0; } };
export const markSeen = () => { try { localStorage.setItem(SEEN, String(Date.now())); } catch (e) { /* ignorer */ } };
export const unread = () => { const s = seenAt(); return state.messages.filter((m) => m.at && m.at.getTime() > s).length; };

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

// TrainSoft (fx Claus Sloth Fitness): holdplan, egne bookinger, book og afmeld – via workeren (login ligger kun dér)
import { workerFetch, hasProxy } from './util.js';

export const state = { connected: null, mine: null, mineAt: 0, days: {}, filters: null, cancellations: 0, cancellationsNext: 0, maxCancellations: 0, err: '', busy: {}, pending: {} };

async function call(path, body) {
  const r = await workerFetch('/trainsoft/' + path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (j && j.error) throw new Error(j.error);
  return j;
}
const conv = (e) => ({ ...e, start: e.start ? new Date(e.start) : null, end: e.end ? new Date(e.end) : null });

export async function connect(email, password, site) { const j = await call('connect', { email, password, site }); state.connected = true; state.mine = null; state.days = {}; return j; }
export async function disconnect() { await call('disconnect', {}); state.connected = false; state.mine = []; state.days = {}; }

function take(j) {
  state.connected = j.connected !== false;
  if (j.filters) state.filters = j.filters;
  if (j.maxCancellations !== undefined) { state.cancellations = j.cancellations; state.cancellationsNext = j.cancellationsNext; state.maxCancellations = j.maxCancellations; }
}
// Mine bookinger (alle sider – typisk få)
export async function loadMine(force = false) {
  if (!hasProxy() || state.busy.mine) return false;
  if (!force && state.mine && Date.now() - state.mineAt < 3 * 60000) return false;
  state.busy.mine = true;
  try {
    const out = []; let page = 1;
    for (;;) { const j = await call(`list?events=booked&page=${page}`); take(j); if (!state.connected) break; out.push(...(j.events || []).map(conv)); if (!j.pagination || !j.pagination.showNextPage || page >= 5) break; page++; }
    state.mine = out; state.mineAt = Date.now(); state.err = '';
    return true;
  } catch (e) { state.err = e.message; state.mineAt = Date.now() - 2 * 60000; if (!state.mine) state.mine = []; return true; } finally { state.busy.mine = false; }
}
// Holdplanen for én dag (eller alle kommende dage, når date er tom) med filtre { center, free, type, trainer }. Gemmes 3 minutter.
export const dayKey = (date, f = {}) => JSON.stringify([date, f.center || '', f.free ? 1 : 0, f.type || '', f.trainer || '']);
export async function loadDay(date, f = {}, force = false) {
  const k = dayKey(date, f); const d = state.days[k];
  if (!hasProxy() || state.busy[k]) return false;
  if (!force && d && Date.now() - d.at < 3 * 60000) return false;
  state.busy[k] = true;
  try {
    const out = []; let page = 1;
    const q = `events=${f.free ? 'no_waiting_list' : 'all'}&date=${date}${f.center ? '&center=' + f.center : ''}${f.type ? '&type=' + f.type : ''}${f.trainer ? '&trainer=' + f.trainer : ''}`;
    for (;;) { const j = await call(`list?${q}&page=${page}`); take(j); out.push(...(j.events || []).map(conv)); if (!j.pagination || !j.pagination.showNextPage || page >= (date ? 4 : 10)) break; page++; }
    state.days[k] = { at: Date.now(), events: out, err: '' };
    return true;
  } catch (e) { state.days[k] = { at: Date.now() - 2 * 60000, events: (d && d.events) || [], err: e.message }; return true; } finally { state.busy[k] = false; }
}
export async function book(ev) { state.pending[ev.id] = 'book'; try { const j = await call('book', { id: ev.id }); return j; } finally { delete state.pending[ev.id]; } }
export async function cancel(ev) { state.pending[ev.id] = 'cancel'; try { const j = await call('cancel', { id: ev.id }); return j; } finally { delete state.pending[ev.id]; } }
export function refreshAll() { state.mineAt = 0; Object.values(state.days).forEach((d) => { d.at = 0; }); }
// Målinger og tests (fremskridt) – hentes højst hver 30. minut
export async function loadProgress(force = false) {
  if (!hasProxy() || state.busy.prog) return false;
  if (!force && state.progress && Date.now() - state.progressAt < 30 * 60000) return false;
  state.busy.prog = true;
  try { const j = await call('progress' + (force ? '?force=1' : '')); take(j); state.progress = j.series || []; state.progressErr = ''; return true; }
  catch (e) { state.progressErr = e.message; if (!state.progress) state.progress = []; return true; }
  finally { state.progressAt = Date.now(); state.busy.prog = false; }
}
// Træningshistorik (tidligere hold) – hentes højst hver time
export async function loadHistory(force = false) {
  if (!hasProxy() || state.busy.hist) return false;
  if (!force && state.history && Date.now() - state.historyAt < 60 * 60000) return false;
  state.busy.hist = true;
  try { const j = await call('history' + (force ? '?force=1' : '')); take(j); state.history = (j.events || []).map(conv); state.stats = j.stats || null; return true; }
  catch (e) { if (!state.history) state.history = []; return true; }
  finally { state.historyAt = Date.now(); state.busy.hist = false; }
}

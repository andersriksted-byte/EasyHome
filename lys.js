// Lys (WiZ m.fl.) via SmartThings gennem workeren. Nøgler og login ligger kun i workeren.
import { workerFetch, hasProxy } from './util.js';

export const state = { status: null, list: [], at: 0, err: '', busy: false, pending: {} };

async function call(path, body) {
  const r = await workerFetch('/lys/' + path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (!r.ok && j.error) throw new Error(j.error);
  return j;
}
export async function status() { if (!hasProxy()) return null; state.status = await call('status'); return state.status; }
export async function saveApp(pat) { await call('app', { pat }); return status(); }
export async function startLogin() { const j = await call('login-url', { returnTo: location.href.split('#')[0] }); location.href = j.url; }
export async function logout(all) { await workerFetch('/lys/logout' + (all ? '?all=1' : ''), { method: 'POST', body: '{}' }); state.list = []; state.at = 0; return status(); }

export async function load(force = false) {
  if (!hasProxy() || state.busy) return false;
  if (!force && state.at && Date.now() - state.at < 30000) return false;
  state.busy = true;
  try { const j = await call('devices' + (force ? '?force=1' : '')); state.list = j.list || []; state.err = j.error || ''; state.connected = j.connected; state.at = Date.now(); return true; }
  catch (e) { state.err = e.message; state.at = Date.now(); return true; } finally { state.busy = false; }
}
// Kommando: opdaterer straks på skærmen (optimistisk), og henter så den rigtige status
export async function cmd(ids, c, v) {
  ids = [].concat(ids);
  ids.forEach((id) => { const d = state.list.find((x) => x.id === id); if (!d) return; if (c === 'on' || c === 'off') d.on = c === 'on'; if (c === 'level') { d.level = v; d.on = true; } if (c === 'temp') d.ct = v; });
  try { await call('cmd', { id: ids, cmd: c, v }); } catch (e) { state.err = e.message; }
  setTimeout(() => load(true), 1500);
}
export const lights = () => state.list.filter((d) => d.light);
export function rooms() {
  const m = new Map(); lights().forEach((d) => { const r = d.room || 'Andet'; if (!m.has(r)) m.set(r, []); m.get(r).push(d); });
  return [...m.entries()].map(([name, list]) => ({ name, list: list.sort((a, b) => a.name.localeCompare(b.name, 'da')) })).sort((a, b) => (a.name === 'Andet') - (b.name === 'Andet') || a.name.localeCompare(b.name, 'da'));
}

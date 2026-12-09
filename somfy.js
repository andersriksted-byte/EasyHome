// easyHome – Somfy (Connexoon/TaHoma). Styres via jeres worker, som logger ind hos Somfy med TaHoma-login'et.
import { hasProxy, settings } from './util.js';

export const state = { checked: false, configured: null, devices: [], error: '', busy: {}, moving: {} };
// Hvor lang tid en screen er om at køre helt op eller ned (ms) – bruges til at vise, hvor den er undervejs
export const TRAVEL = 45000;
// Hvor står screenen lige nu? Under kørsel regnes stillingen ud fra start, mål og tid (Somfy melder først stillingen, når den er færdig)
export function posNow(d) {
  const m = state.moving[d.url]; if (!m) return d.closure;
  const t = Math.min(1, (Date.now() - m.at) / Math.max(1500, (Math.abs(m.to - m.from) / 100) * TRAVEL));
  if (t >= 1) return m.to; return m.from + (m.to - m.from) * t;
}
export const anyMoving = () => Object.values(state.moving).some((m) => Date.now() - m.at < Math.max(1500, (Math.abs(m.to - m.from) / 100) * TRAVEL) + 2000);
let onChange = () => {};
export function onSomfyChange(fn) { onChange = fn; }


export async function refresh() {
  if (!hasProxy()) return;
  try {
    const st = await (await fetch(workerUrl('/somfy/devices'), { headers: hdr() })).json();
    if (st.configured === false) { state.configured = false; state.error = ''; }
    else if (st.error) { state.configured = true; state.error = st.error; }
    else { state.configured = true; state.error = ''; state.devices = (st.devices || []).sort((a, b) => a.label.localeCompare(b.label, 'da')); }
  } catch (e) { state.error = 'Kunne ikke nå Somfy'; }
  state.checked = true; onChange();
}
// Vi kalder workeren direkte for at kunne vise Somfys egen fejltekst
const workerUrl = (p) => settings.proxy.url.replace(/\/+$/, '') + p;
const hdr = () => ({ 'X-Dash-Key': settings.proxy.key });

export async function command(urls, cmd) { return send(urls, cmd); }

export function stateText(d) {
  const awning = d.ui === 'Awning' || d.ui === 'Pergola';
  if (d.moving) return 'Kører …';
  if (d.closure === null || d.closure === undefined) return d.rts ? '' : '';
  const v = Math.round(+d.closure);
  if (awning) return v <= 2 ? 'Inde' : v >= 98 ? 'Ude' : `Ude ${v} %`;
  return v <= 2 ? 'Oppe' : v >= 98 ? 'Nede' : `Nede ${v} %`;
}

// Forudindstillinger: v = 0–100 (hvor langt nede/ude) eller 'my' (motorens egen foretrukne stilling)
export const DEFAULT_PRESETS = [{ id: 'op', name: 'Op', v: 0 }, { id: 'halv', name: 'Halvt', v: 50 }, { id: 'ned', name: 'Ned', v: 100 }, { id: 'my', name: 'My', v: 'my' }];
const isAwning = (d) => d.ui === 'Awning' || d.ui === 'Pergola';
export async function preset(devs, v) {
  const groups = {}; const add = (cmd, val, url) => { const k = cmd + '|' + (val ?? ''); (groups[k] = groups[k] || { cmd, val, urls: [] }).urls.push(url); };
  let skipped = 0;
  devs.forEach((d) => {
    if (v === 'my') return add('my', undefined, d.url);
    const n = Math.max(0, Math.min(100, +v));
    // Husk start og mål, så kortet kan vise screenen køre (kun motorer, der kender deres stilling)
    if (d.closure !== null && d.closure !== undefined && (n === 0 || n === 100 || !d.rts)) { const from = posNow(d); if (Math.abs(from - n) > 1) state.moving[d.url] = { from, to: n, at: Date.now() }; }
    if (isAwning(d)) {
      if (n === 0) add('close', undefined, d.url); else if (n === 100) add('open', undefined, d.url);
      else if (!d.rts && d.commands.includes('setDeployment')) add('setDeployment', n, d.url); else skipped++;
    } else {
      if (n === 0) add('open', undefined, d.url); else if (n === 100) add('close', undefined, d.url);
      else if (!d.rts && d.commands.includes('setClosure')) add('setClosure', n, d.url); else skipped++;
    }
  });
  await Promise.all(Object.values(groups).map((g) => send(g.urls, g.cmd, g.val)));
  return skipped;
}
async function send(urls, cmd, value) {
  urls.forEach((u) => { state.busy[u] = cmd; }); onChange();
  try {
    const r = await fetch(workerUrl('/somfy/exec'), { method: 'POST', headers: { ...hdr(), 'Content-Type': 'application/json' }, body: JSON.stringify({ urls, command: cmd, value }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Fejl ' + r.status);
  } finally {
    setTimeout(() => { urls.forEach((u) => { delete state.busy[u]; }); onChange(); }, 1500);
    [3000, 20000, 50000].forEach((t) => setTimeout(refresh, t));
  }
}
// Står enheden på forudindstillingen? (kun io-motorer kender deres stilling)
export function atPreset(d, v) { if (v === 'my' || d.closure === null || d.closure === undefined) return false; return Math.abs(+d.closure - +v) <= 3; }

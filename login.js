// easyHome – login. Hver person logger ind med sin mail (samme konto som Madro).
// Fælles skærme (fx iPad'en på væggen) forbindes med en kode/QR fra en, der er logget ind.
import { esc, settings, saveLogin, LOCAL_ONLY } from './util.js';
import * as F from './fbauth.js';

const base = () => (settings.proxy.url || '').replace(/\/+$/, '');

export const needsLogin = () => !settings.proxy.key;

function box(html) {
  document.getElementById('app').hidden = true;
  let el = document.getElementById('login');
  if (!el) { el = document.createElement('div'); el.id = 'login'; el.className = 'login'; document.body.appendChild(el); }
  el.innerHTML = `<div class="loginbox"><div class="loginlogo">⌂</div>${html}</div>`;
  const f = el.querySelector('input:not([type=hidden])'); if (f && !f.value) setTimeout(() => f.focus(), 50);
  return el;
}
const say = (el, t, ok) => { const m = el.querySelector('.lmsg'); if (m) { m.textContent = t || ''; m.className = 'small lmsg' + (ok ? '' : ' err'); } };

export async function showLogin(msg = '') {
  let el = box('<h1>Velkommen hjem</h1><div class="small lmsg">Henter login …</div>');
  try { await F.init(); } catch (e) { /* uden Firebase: kun fælles skærm-kode og avanceret */ }
  if (F.isLink()) return linkFlow();
  if (F.state.user) return afterSignIn(); // allerede logget ind (fx i Madro)
  el = box(`<h1>Velkommen hjem</h1>
    <form id="lf" class="lform"><label class="f">Mail<input name="mail" type="email" autocomplete="email" inputmode="email" required value="${esc(F.linkMail())}"></label>
    <label class="f">Adgangskode<input name="pw" type="password" autocomplete="current-password"></label>
    <button class="btn primary big" type="submit">Log ind</button></form>
    <div class="lrow"><button class="linkbtn" type="button" id="lLink">Send login-link på mail</button><button class="linkbtn" type="button" id="lReset">Glemt adgangskode</button></div>
    <div class="small lmsg${msg ? ' err' : ''}" role="status">${esc(msg)}</div>
    <details class="lshared"><summary>Fælles skærm</summary>
      <div class="lrow"><input id="pairCode" type="text" autocomplete="off" autocapitalize="characters" placeholder="Kode fra anden skærm" aria-label="Kode fra anden skærm"><button class="btn" type="button" id="pairBtn">Forbind</button></div></details>
    <details class="small"><summary>Avanceret</summary>
      <label class="f">Worker-adresse<input id="lUrl" type="url" value="${esc(settings.proxy.url)}"></label>
      <form id="lfam" class="lform"><label class="f">Familienavn<input name="family" type="text" value="${esc((settings.family && settings.family.name) || '')}"></label>
      <label class="f">Familiekode<input name="code" type="password" autocomplete="off"></label><button class="btn" type="submit">Log ind med familiekode</button></form></details>`);
  const url = () => { const u = el.querySelector('#lUrl').value.trim(); if (u) settings.proxy.url = u; };
  const mail = () => el.querySelector('[name=mail]').value.trim();
  el.querySelector('#lf').addEventListener('submit', async (e) => {
    e.preventDefault(); url(); const pw = el.querySelector('[name=pw]').value;
    if (!pw) { say(el, 'Skriv din adgangskode – eller få et login-link på mail.'); return; }
    say(el, 'Logger ind …', true);
    try { await F.signIn(mail(), pw); await afterSignIn(); } catch (err) { say(el, F.errText(err)); }
  });
  el.querySelector('#lLink').addEventListener('click', async () => {
    url(); if (!mail()) { say(el, 'Skriv din mail først.'); return; }
    say(el, 'Sender …', true);
    try { await F.sendLink(mail()); box(`<h1>Tjek din mail</h1><p>Vi har sendt et login-link til <b>${esc(mail())}</b>. Åbn det på denne enhed.</p><button class="btn line" id="lBack">Tilbage</button>`).querySelector('#lBack').onclick = () => showLogin(); }
    catch (err) { say(el, F.errText(err)); }
  });
  el.querySelector('#lReset').addEventListener('click', async () => {
    if (!mail()) { say(el, 'Skriv din mail først.'); return; }
    try { await F.resetPw(mail()); say(el, 'Vi har sendt en mail, hvor du kan vælge en ny adgangskode.', true); } catch (err) { say(el, F.errText(err)); }
  });
  el.querySelector('#pairBtn').addEventListener('click', async () => {
    url(); const c = el.querySelector('#pairCode').value.replace(/[\s-]/g, '').toUpperCase(); if (!c) return;
    say(el, 'Forbinder …', true);
    try { await claimPair(c); location.reload(); } catch (err) { say(el, err.message); }
  });
  el.querySelector('#lfam').addEventListener('submit', async (e) => {
    e.preventDefault(); url(); const d = Object.fromEntries(new FormData(e.target));
    say(el, 'Logger ind …', true);
    try {
      const r = await fetch(base() + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ family: d.family, code: d.code, device: navigator.platform || 'skærm' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.token) throw new Error(j.error || 'Kunne ikke logge ind (' + r.status + ')');
      settings.proxy.key = j.token; saveLogin(); location.reload();
    } catch (err) { say(el, err.message === 'Failed to fetch' ? 'Kan ikke nå jeres server. Tjek internettet.' : err.message); }
  });
}

// Login-link fra mailen (også invitationer)
async function linkFlow() {
  const m = F.linkMail();
  if (m) { try { await F.finishLink(m); return choosePassword(); } catch (err) { return showLogin(F.errText(err)); } }
  const el = box(`<h1>Bekræft din mail</h1><form id="lf" class="lform"><label class="f">Den mail, linket blev sendt til<input name="mail" type="email" autocomplete="email" required></label><button class="btn primary big" type="submit">Log ind</button></form><div class="small lmsg" role="status"></div>`);
  el.querySelector('#lf').addEventListener('submit', async (e) => { e.preventDefault(); try { await F.finishLink(el.querySelector('[name=mail]').value); choosePassword(); } catch (err) { say(el, F.errText(err)); } });
}
function choosePassword() {
  const el = box(`<h1>Vælg en adgangskode</h1><form id="lf" class="lform"><input name="pw" type="password" autocomplete="new-password" placeholder="Mindst 6 tegn" aria-label="Ny adgangskode"><button class="btn primary big" type="submit">Gem kode</button></form><div class="small lmsg" role="status"></div><button class="linkbtn" type="button" id="lSkip">Spring over</button>`);
  el.querySelector('#lf').addEventListener('submit', async (e) => {
    e.preventDefault(); const pw = el.querySelector('[name=pw]').value; if (pw.length < 6) { say(el, 'Mindst 6 tegn.'); return; }
    try { await F.setPassword(pw); } catch (err) { try { await F.resetPw(F.state.user.email); say(el, 'Vi har sendt en mail, hvor du vælger koden.', true); } catch (e2) { /* ignorer */ } }
    afterSignIn();
  });
  el.querySelector('#lSkip').onclick = () => afterSignIn();
}
// Logget ind hos Firebase: bliv en del af familien (invitation), opret den, eller log ind i easyHome
async function afterSignIn() {
  let el = box('<h1>Logger ind …</h1><div class="small lmsg" role="status"></div>');
  try { const j = await F.session(); await whoScreen(j); return; }
  catch (err) {
    if (err.code2 !== 'nofamily') { el = box(`<h1>Kunne ikke logge ind</h1><div class="small lmsg err" role="status">${esc(err.message)}</div><button class="btn line" id="lOut">Log ud</button>`); el.querySelector('#lOut').onclick = async () => { await F.signOut(); showLogin(); }; return; }
  }
  const inv = await F.myInvite();
  if (inv) {
    el = box(`<h1>Velkommen</h1><p><b>${esc(inv.invitedByName || 'En fra familien')}</b> har inviteret dig til <b>${esc(inv.familyName || 'familien')}</b>.</p>
      <label class="f">Dit navn<input id="lName" value="${esc(inv.name || '')}"></label><button class="btn primary big" id="lJoin">Bliv en del af familien</button><div class="small lmsg" role="status"></div>`);
    el.querySelector('#lJoin').onclick = async () => { const nm = el.querySelector('#lName').value.trim(); if (!nm) { say(el, 'Skriv dit navn.'); return; } say(el, 'Melder dig ind …', true); try { await F.joinFamily(inv, nm); await whoScreen(await F.session()); } catch (e) { say(el, F.errText(e)); } };
    return;
  }
  el = box(`<h1>Opret jeres familie</h1><p class="small muted">${esc(F.state.user.email)}</p>
    <label class="f">Familiens navn<input id="lFam" placeholder="Fx Familien Riksted"></label><label class="f">Dit navn<input id="lName" placeholder="Fx Anders"></label>
    <button class="btn primary big" id="lCreate">Opret familie</button><div class="small lmsg" role="status"></div><button class="linkbtn" type="button" id="lOut">Log ud</button>`);
  el.querySelector('#lCreate').onclick = async () => { const fn = el.querySelector('#lFam').value.trim(); const nm = el.querySelector('#lName').value.trim(); if (!fn || !nm) { say(el, 'Skriv både familiens og dit navn.'); return; } say(el, 'Opretter …', true); try { await F.createFamily(fn, nm); await whoScreen(await F.session()); } catch (e) { say(el, F.errText(e)); } };
  el.querySelector('#lOut').onclick = async () => { await F.signOut(); showLogin(); };
}

// Ny skærm efter login med mail: hvem er skærmen til – dig, hele familien, eller samme opsætning som en tidligere skærm? (ét valg, ingen koder)
async function whoScreen(j) {
  let isNew = true; try { isNew = !localStorage.getItem('easyhome.screenId'); } catch (e) { /* ignorer */ }
  if (!isNew) { location.reload(); return; }
  let saved = [];
  try { const r = await fetch(base() + '/screens', { headers: { 'X-Dash-Key': settings.proxy.key } }); const d = await r.json(); saved = Object.entries((d && d.screens) || {}).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.at - a.at).slice(0, 5); } catch (e) { /* ingen gemte skærme */ }
  const myName = (j && j.name) || (F.state.user && F.state.user.email) || 'dig';
  const when = (t) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1} kl. ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const el = box(`<h1>Hvem bruger skærmen?</h1><div class="lwho">
    <button class="btn primary big" data-w="me">Mig${j && j.name ? ' · ' + esc(j.name) : ''}</button>
    <button class="btn line big" data-w="all">Fælles skærm · hele familien</button>
    ${saved.length ? `<div class="small muted lwho-h">Samme opsætning som</div>${saved.map((x) => `<button class="btn line" data-w="s:${esc(x.id)}">${esc(x.name)} <small>· ${esc(when(x.at))}</small></button>`).join('')}` : ''}</div>`);
  el.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => {
    const w = b.dataset.w;
    if (w === 'all') settings.me = '';
    else if (w.startsWith('s:')) { const x = saved.find((y) => y.id === w.slice(2)); const keys = LOCAL_ONLY.filter((k) => !['proxy', 'personal', 'timers'].includes(k)); if (x && x.data) keys.forEach((k) => { if (x.data[k] !== undefined) settings[k] = x.data[k]; }); }
    saveLogin(); // gemmer valget (og henter de fælles indstillinger ved genstart)
    try { localStorage.removeItem('easyhome.screenAsk'); localStorage.setItem('easyhome.screenId', 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10)); } catch (e) { /* ignorer */ }
    location.reload(); }; });
  void myName;
}

// Ny fælles skærm via QR-kode eller kode: byttes til et login hos workeren
export async function claimPair(code) {
  const r = await fetch(base() + '/auth/pair/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, device: navigator.platform || 'ny skærm' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.token) throw new Error(j.error || 'Kunne ikke forbinde (' + r.status + ')');
  settings.proxy.key = j.token; settings.personal = false; if (j.family && settings.family && !settings.family.name) settings.family.name = j.family;
  saveLogin();
}

export async function logout(msg) {
  settings.proxy.key = ''; if (settings.personal) { settings.personal = false; await F.signOut(); }
  saveLogin();
  showLogin(msg);
}

// Kaldes fra Indstillinger → Familie
export async function authCall(path, body) {
  const r = await fetch(base() + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dash-Key': settings.proxy.key }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Fejl ' + r.status);
  return j;
}

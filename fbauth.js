// easyHome – login med Firebase (samme konti og familie som Madro).
// Madro ligger på samme adresse, så et login her gælder også i Madro og omvendt.
// Familien (personer, logins, invitationer og administrator) ligger i Madros database.
import { settings, saveLogin, save } from './util.js';

const MADRO = new URL('../Madro/', location.href).href;
export const state = { ready: false, user: null, fid: null, family: null, persons: [], me: null, err: '' };
let auth = null; let fs = null; let unsub = null; let onFam = () => {};
const low = (e) => String(e || '').trim().toLowerCase();
const ikey = (e) => low(e).replace(/[.#$/[\]]/g, ',');
const rid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5);
const base = () => (settings.proxy.url || '').replace(/\/+$/, '');
export const linkURL = () => location.origin + location.pathname;

function loadScript(src) {
  return new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Kunne ikke hente login')); document.head.appendChild(s); });
}
// Henter Firebase (de samme filer som Madro bruger)
export async function init() {
  if (auth) return auth;
  if (!window.firebase) {
    await loadScript(MADRO + 'config.js');
    await loadScript(MADRO + 'lib/firebase-app-compat.js');
    await loadScript(MADRO + 'lib/firebase-auth-compat.js');
    await loadScript(MADRO + 'lib/firebase-firestore-compat.js');
  }
  const fb = window.firebase;
  if (!fb.apps.length) fb.initializeApp(window.FIREBASE_CONFIG);
  auth = fb.auth(); fs = fb.firestore();
  await new Promise((res) => { const u = auth.onAuthStateChanged((x) => { state.user = x; u(); res(); }); });
  state.ready = true;
  return auth;
}
export const fb = () => ({ auth, fs });

export function errText(e) {
  const c = (e && e.code) || '';
  if (c === 'auth/invalid-email') return 'Mailadressen ser forkert ud.';
  if (['auth/user-not-found', 'auth/wrong-password', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(c)) return 'Forkert mail eller adgangskode.';
  if (c === 'auth/too-many-requests') return 'For mange forsøg. Vent lidt, og prøv igen.';
  if (c === 'auth/weak-password') return 'Adgangskoden skal være mindst 6 tegn.';
  if (c === 'auth/invalid-action-code' || c === 'auth/expired-action-code') return 'Linket er udløbet eller allerede brugt. Bed om et nyt.';
  if (c === 'auth/network-request-failed' || c === 'unavailable') return 'Ingen forbindelse. Prøv igen.';
  if (c === 'permission-denied') return 'Du har ikke adgang til det.';
  return (e && e.message) || 'Noget gik galt.';
}

export const signIn = (mail, pw) => auth.signInWithEmailAndPassword(low(mail), pw);
export async function sendLink(mail) { await auth.sendSignInLinkToEmail(low(mail), { url: linkURL(), handleCodeInApp: true }); try { localStorage.setItem('mp_loginMail', low(mail)); } catch (e) { /* ignorer */ } }
export const resetPw = (mail) => auth.sendPasswordResetEmail(low(mail));
export const isLink = () => !!(auth && auth.isSignInWithEmailLink(location.href));
export const linkMail = () => { try { return localStorage.getItem('mp_loginMail') || ''; } catch (e) { return ''; } };
export async function finishLink(mail) {
  await auth.signInWithEmailLink(low(mail), location.href);
  try { localStorage.removeItem('mp_loginMail'); } catch (e) { /* ignorer */ }
  history.replaceState(null, '', linkURL());
  state.user = auth.currentUser;
}
export const setPassword = (pw) => auth.currentUser.updatePassword(pw);
export async function signOut() { try { if (auth) await auth.signOut(); } catch (e) { /* ignorer */ } state.user = null; }

// Bytter Firebase-login til et easyHome-login hos workeren (som tjekker, at man er med i familien)
export async function session() {
  const idToken = await auth.currentUser.getIdToken(true);
  const r = await fetch(base() + '/auth/fb', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken, device: navigator.platform || 'enhed' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.token) { const e = new Error(j.error || 'Kunne ikke logge ind (' + r.status + ')'); e.code2 = j.error; throw e; }
  settings.proxy.key = j.token; settings.me = j.personId || settings.me; settings.personal = true;
  saveLogin();
  return j;
}

// Invitation til den, der er logget ind (opslag på mail)
export async function myInvite() { try { const d = await fs.doc('invites/' + low(auth.currentUser.email)).get(); return d.exists ? d.data() : null; } catch (e) { return null; } }
export async function joinFamily(inv, myName) {
  const uid = auth.currentUser.uid; const fid = inv.familyId; const mail = low(auth.currentUser.email); const pid = inv.personId || 'p' + rid();
  await fs.doc('families/' + fid).update({ ['members.' + uid]: Object.assign({ name: myName, email: mail, role: 'member', personId: pid, joinedAt: Date.now() }, inv.perms ? { perms: inv.perms } : {}), ['invites.' + ikey(mail)]: window.firebase.firestore.FieldValue.delete() });
  await fs.doc('users/' + uid).set({ familyId: fid });
  const sref = fs.doc('families/' + fid + '/meta/settings');
  await fs.runTransaction(async (t) => { const d = await t.get(sref); const kids = ((d.exists && d.data().kids) || []).slice(); const k = kids.find((x) => x.id === pid); if (k) k.name = myName; else kids.push({ id: pid, name: myName }); t.set(sref, { kids }, { merge: true }); });
  try { await fs.doc('invites/' + mail).delete(); } catch (e) { /* ignorer */ }
}
export async function createFamily(famName, myName) {
  const uid = auth.currentUser.uid; const fid = 'f' + rid(); const pid = 'p' + rid();
  await fs.doc('families/' + fid).set({ name: famName, community: false, createdAt: Date.now(), createdBy: uid, members: { [uid]: { name: myName, email: low(auth.currentUser.email), role: 'admin', personId: pid, joinedAt: Date.now() } } });
  await fs.doc('families/' + fid + '/meta/settings').set({ kids: [{ id: pid, name: myName }], stores: ['Netto', 'Rema 1000'], primary: 'Netto', maxStores: 2 }, { merge: true });
  await fs.doc('users/' + uid).set({ familyId: fid });
}

/* ---------- Familien (følges live, når man er logget ind med sin mail) ---------- */
export async function watchFamily(cb) {
  onFam = cb || onFam;
  if (!auth || !auth.currentUser) return false;
  const u = await fs.doc('users/' + auth.currentUser.uid).get().catch(() => null);
  const fid = u && u.exists && u.data().familyId; if (!fid) return false;
  state.fid = fid;
  if (unsub) unsub.forEach((f) => f());
  unsub = [
    fs.doc('families/' + fid).onSnapshot((d) => { state.family = d.exists ? d.data() : null; state.me = state.family && (state.family.members || {})[auth.currentUser.uid]; syncMembers(); onFam(); }, () => {}),
    fs.doc('families/' + fid + '/meta/settings').onSnapshot((d) => { state.persons = (d.exists && d.data().kids) || []; syncMembers(); onFam(); }, () => {})
  ];
  return true;
}
export const isAdmin = () => !!(state.me && state.me.role === 'admin');
const COLORS = ['#D0563C', '#4C78D0', '#D9A400', '#2E9D5B', '#7A5AC8', '#C2407E', '#14B8A6', '#F59E0B'];
// Familiens personer kopieres ind i easyHomes fælles indstillinger (med easyHomes farver), så fælles skærme også kender dem
function syncMembers() {
  if (!state.family || !state.persons.length) return;
  const old = (settings.family && settings.family.members) || [];
  const next = state.persons.map((p, i) => { const o = old.find((m) => m.id === p.id) || old.find((m) => (m.name || '').toLowerCase() === (p.name || '').toLowerCase()); return { id: p.id, name: p.name, color: (o && o.color) || COLORS[i % COLORS.length] }; });
  const same = JSON.stringify(next) === JSON.stringify(old) && settings.family.name === state.family.name;
  if (same) return;
  settings.family = { ...(settings.family || {}), name: state.family.name || settings.family.name, members: next };
  save();
}
// Efter fælles indstillinger er hentet fra en anden skærm: læg familien fra Madro ind igen
export function resync() { syncMembers(); }
// Hele listen: personer, hvem der har login, og ventende invitationer
export function people() {
  const mem = Object.entries((state.family && state.family.members) || {}); const invs = Object.values((state.family && state.family.invites) || {});
  const rows = state.persons.map((p) => { const mm = mem.find(([, m]) => m.personId === p.id); return { id: p.id, name: p.name, uid: mm && mm[0], m: mm && mm[1], inv: invs.find((i) => i.personId === p.id) }; });
  mem.forEach(([uid, m]) => { if (!rows.some((r) => r.uid === uid)) rows.push({ id: m.personId || '', name: m.name, uid, m }); });
  invs.forEach((i) => { if (!rows.some((r) => r.inv === i)) rows.push({ id: i.personId || '', name: i.name || i.email, inv: i }); });
  return rows;
}
export async function addPerson(name) {
  const id = 'p' + rid(); const sref = fs.doc('families/' + state.fid + '/meta/settings');
  await fs.runTransaction(async (t) => { const d = await t.get(sref); const kids = ((d.exists && d.data().kids) || []).slice(); kids.push({ id, name }); t.set(sref, { kids }, { merge: true }); });
  return id;
}
export async function renamePerson(id, name) {
  const sref = fs.doc('families/' + state.fid + '/meta/settings');
  await fs.runTransaction(async (t) => { const d = await t.get(sref); const kids = ((d.exists && d.data().kids) || []).slice(); const k = kids.find((x) => x.id === id); if (k) k.name = name; t.set(sref, { kids }, { merge: true }); });
  const mm = Object.entries(state.family.members || {}).find(([, m]) => m.personId === id);
  if (mm && (isAdmin() || mm[0] === auth.currentUser.uid)) { try { await fs.doc('families/' + state.fid).update({ ['members.' + mm[0] + '.name']: name }); } catch (e) { /* ignorer */ } }
}
export async function removePerson(id) {
  const sref = fs.doc('families/' + state.fid + '/meta/settings');
  await fs.runTransaction(async (t) => { const d = await t.get(sref); const kids = ((d.exists && d.data().kids) || []).filter((x) => x.id !== id); t.set(sref, { kids }, { merge: true }); });
}
export async function invite(mail, personId, name) {
  mail = low(mail);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) throw new Error('Skriv en gyldig mail.');
  if (Object.values(state.family.members || {}).some((x) => x.email === mail)) throw new Error('Personen er allerede med i familien.');
  const inv = { email: mail, familyId: state.fid, familyName: state.family.name, invitedBy: auth.currentUser.uid, invitedByName: (state.me && state.me.name) || '', personId: personId || '', name, createdAt: Date.now(), perms: { recipe: true, del: true, plan: true, shop: true, pick: true } };
  await fs.doc('families/' + state.fid).update({ ['invites.' + ikey(mail)]: inv });
  await fs.doc('invites/' + mail).set(inv);
  let mailed = true; try { await auth.sendSignInLinkToEmail(mail, { url: linkURL(), handleCodeInApp: true }); } catch (e) { mailed = false; }
  return mailed;
}
export async function uninvite(mail) {
  mail = low(mail);
  await fs.doc('families/' + state.fid).update({ ['invites.' + ikey(mail)]: window.firebase.firestore.FieldValue.delete() });
  try { await fs.doc('invites/' + mail).delete(); } catch (e) { /* ignorer */ }
}
export async function removeMember(uid) { await fs.doc('families/' + state.fid).update({ ['members.' + uid]: window.firebase.firestore.FieldValue.delete() }); }
export async function setRole(uid, role) { await fs.doc('families/' + state.fid).update({ ['members.' + uid + '.role']: role }); }

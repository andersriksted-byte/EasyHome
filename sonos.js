// Sonos via Sonos' officielle Control API (cloud). Workeren holder login-nøglerne, så de aldrig ligger i browseren.
import { workerFetch, hasProxy, settings, save } from './util.js';
import { native as nat, isHub } from './lys.js';

// ---- Lokalt (kun vægskærmen med appen): status og styring direkte på husets net via UPnP – ingen trafik til serveren.
// Sonos' cloud bruges stadig til favoritter, grupper og coverbilleder, men meget sjældnere.
// Højttalernes adresser huskes på skærmen, så Søg (Apple Music), køen og covers virker med det samme – også hvis søgningen på nettet fejler en gang
const LOC = { ips: (() => { try { return JSON.parse(localStorage.getItem('easyhome.sonosIps') || '{}') || {}; } catch (e) { return {}; } })(), at: 0, finding: null, title: '', metaAt: 0, force: 0 };
// Efter et tryk (favorit, playliste …): hent titel og cover ved hver opdatering de næste 15 sek., så skiftet vises med det samme
export function justChanged() { LOC.force = Date.now() + 15000; LOC.metaAt = 0; }
function locFind() {
  if (!isHub() || LOC.finding || (Date.now() - LOC.at < (LOC.found ? 15 * 60000 : 30000))) return LOC.finding;
  LOC.finding = nat('sonosFind', { ms: 3500 }, 12000).then((r) => { const m = {}; (r.players || []).forEach((p) => { m[p.id] = p.ip; });
    if (Object.keys(m).length) { LOC.ips = { ...LOC.ips, ...m }; LOC.found = true; try { localStorage.setItem('easyhome.sonosIps', JSON.stringify(LOC.ips)); } catch (e) { /* */ } } })
    .catch(() => {}).finally(() => { LOC.at = Date.now(); LOC.finding = null; });
  return LOC.finding;
}
const locIp = () => { if (!isHub()) return ''; const g = currentGroup(); return (g && (LOC.ips[g.coordinatorId] || (g.playerIds || []).map((p) => LOC.ips[p]).find(Boolean))) || ''; };
export const localSonos = () => !!locIp();
// Cover fra højttaleren hentes gennem appen (de ligger på http i huset) og huskes
LOC.art = {};
function locArt(url) {
  if (!url || LOC.art[url] !== undefined) return;
  if (/^https:/.test(url)) { LOC.art[url] = url; return; }
  LOC.art[url] = ''; const ks = Object.keys(LOC.art); if (ks.length > 30) delete LOC.art[ks[0]];
  nat('sonosArt', { url }, 8000).then((r) => { if (r && r.data) { LOC.art[url] = r.data; if (state.localMeta) state.localMeta.art = r.data; } }).catch(() => {});
}
const AVT = ['/MediaRenderer/AVTransport/Control', 'AVTransport'], GRC = ['/MediaRenderer/GroupRenderingControl/Control', 'GroupRenderingControl'];
/* Almindelige kommandoer svarer hurtigt (2,5 sek.), så der hurtigt kan skiftes til Sonos' egen vej; store lister/køer får længere tid */
const LONG = /^(Browse|AddURIToQueue|ReorderTracksInQueue|RemoveAllTracksFromQueue)$/;
const soap = async (ip, [path, svc], action, args) => { const ms = LONG.test(action) ? 8000 : 2500; return (await nat('sonosSoap', { ip, path, svc, action, args, ms }, ms + 2500)).xml || ''; };
/* Højttaleren kan være længe om at svare på store lister/playlister – en timeout betyder ikke, at det ikke lykkedes */
const slow = (e) => /timed? ?out|timeout/i.test(String(e && e.message || e));
const xv = (x, t) => { const m = new RegExp('<' + t + '>([^<]*)</' + t + '>').exec(x || ''); return m ? m[1] : ''; };
const unesc = (v) => String(v || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const PB = { PLAYING: 'PLAYBACK_STATE_PLAYING', TRANSITIONING: 'PLAYBACK_STATE_BUFFERING', PAUSED_PLAYBACK: 'PLAYBACK_STATE_PAUSED', STOPPED: 'PLAYBACK_STATE_IDLE' };
async function locPoll(ip) {
  const [ti, pi, gv] = await Promise.all([soap(ip, AVT, 'GetTransportInfo', { InstanceID: 0 }), soap(ip, AVT, 'GetPositionInfo', { InstanceID: 0 }), soap(ip, GRC, 'GetGroupVolume', { InstanceID: 0 })]);
  const meta = unesc(xv(pi, 'TrackMetaData')); const tg = (x, t) => unesc((new RegExp('<' + t + '[^>]*>([^<]*)').exec(x) || [])[1] || '');
  const t = xv(pi, 'RelTime').split(':').map(Number); const pos = t.length === 3 && t.every((n) => !isNaN(n)) ? ((t[0] * 60 + t[1]) * 60 + t[2]) * 1000 : null;
  // Titel, kunstner og cover direkte fra højttaleren (bruges, hvis Sonos' server ikke giver noget)
  let tt = tg(meta, 'dc:title'); let ar = tg(meta, 'dc:creator'); const sc = tg(meta, 'r:streamContent'); let art = tg(meta, 'upnp:albumArtURI');
  if (/^x-|^$/.test(tt) || sc) {
    // Radio: stationens navn står i mediet, og "streamContent" er programmet/nummeret
    const uri = xv(pi, 'TrackURI');
    if (uri !== LOC.mUri) { LOC.mUri = uri; try { const mi = await soap(ip, AVT, 'GetMediaInfo', { InstanceID: 0 }); const mm = unesc(xv(mi, 'CurrentURIMetaData')); LOC.station = tg(mm, 'dc:title'); } catch (e) { LOC.station = ''; } }
    if (sc) { const p = sc.split(' - '); if (p.length > 1) { ar = p[0]; tt = p.slice(1).join(' - '); } else { tt = sc; ar = LOC.station || ar; } } else if (/^x-|^$/.test(tt)) { tt = LOC.station || ''; }
  }
  if (art && art.startsWith('/')) art = `http://${ip}:1400${art}`;
  return { st: PB[xv(ti, 'CurrentTransportState')] || 'PLAYBACK_STATE_IDLE', title: tt + '|' + ar, vol: +xv(gv, 'CurrentVolume'), pos, lm: { title: tt, artist: ar, art } };
}
// Kommandoer lokalt; lykkes det ikke, bruges cloud som før
async function locCmd(kind, v) {
  const ip = locIp(); if (!ip) return false;
  try {
    const pb = state.playback || {}; const playing = /PLAYING|BUFFERING/.test(pb.playbackState || '');
    if (kind === 'toggle') { await soap(ip, AVT, playing ? 'Pause' : 'Play', playing ? { InstanceID: 0 } : { InstanceID: 0, Speed: 1 }); state.playback = { ...pb, playbackState: playing ? 'PLAYBACK_STATE_PAUSED' : 'PLAYBACK_STATE_PLAYING' }; }
    else if (kind === 'next') await soap(ip, AVT, 'Next', { InstanceID: 0 });
    else if (kind === 'prev') await soap(ip, AVT, 'Previous', { InstanceID: 0 });
    else if (kind === 'vol') { await soap(ip, GRC, 'SetGroupVolume', { InstanceID: 0, DesiredVolume: v }); state.volume = { ...(state.volume || {}), volume: v }; }
    if (kind === 'next' || kind === 'prev') LOC.metaAt = 0;
    return true;
  } catch (e) { LOC.at = 0; return false; } // adressen kan have skiftet: søg igen
}

const rawApi = async (path, method = 'GET', body) => {
  const res = await workerFetch('/sonos/api' + path, { method, body: body ? JSON.stringify(body) : undefined });
  const t = await res.text();
  return t ? JSON.parse(t) : {};
};
// Når rum flyttes mellem grupper, får gruppen et nyt id, og det gamle svarer "væk" (HTTP 410/404).
// Så hentes grupperne igen, og kaldet prøves én gang til med den nye gruppe.
const api = async (path, method = 'GET', body) => {
  try { return await rawApi(path, method, body); } catch (e) {
    const m = /^\/groups\/([^/]+)(\/.*)?$/.exec(path);
    if (!m || !/HTTP 4(04|10)/.test(e.message)) throw e;
    // Hent grupperne igen og brug den gruppe, det samme rum nu er i
    const old = m[1]; const og = state.groups.find((g) => g.id === old);
    const room = og && !(og.playerIds || []).includes(anchor()) ? og.coordinatorId : anchor();
    await loadHousehold();
    const ng = groupOfPlayer(room); const nid = ng && ng.id;
    if (!nid || nid === old) throw e;
    return rawApi('/groups/' + nid + (m[2] || ''), method, body);
  }
};
// Den gruppe, denne skærm styrer, huskes som et RUM (Sonos giver grupper nye id'er, når rum flyttes – rummet er det samme).
// Det gemmes pr. skærm, så to skærme ikke skifter hinandens gruppe.
const anchor = () => settings.sonosRoom || '';
const setAnchor = (pid, auto = false) => { if (!auto) state.manualAt = Date.now(); if (pid && settings.sonosRoom !== pid) { settings.sonosRoom = pid; save(); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Coverbilleder: Sonos giver enten en almindelig https-adresse, en http-adresse eller en adresse på selve
// højttaleren i jeres net. https vises direkte; offentlige http-billeder hentes via workeren (ellers blokerer
// browseren dem); billeder på højttaleren kan ikke nås udefra, så der vises et nodeikon i stedet.
const artCache = {};
let onArt = () => {};
export function onArtLoaded(fn) { onArt = fn; }
const rawImg = (o) => (o && (o.imageUrl || (Array.isArray(o.images) && o.images.length && (o.images[0].url || o.images[0].uri)))) || '';
const isLocal = (h) => /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(h) || h.endsWith('.local');
export function art(o) {
  const url = rawImg(o);
  if (!url) return '';
  if (url.startsWith('https://')) return url;
  let u; try { u = new URL(url); } catch (e) { return ''; }
  if (u.protocol !== 'http:' || isLocal(u.hostname)) return '';
  if (artCache[url] !== undefined) return artCache[url];
  artCache[url] = '';
  workerFetch('/img?url=' + encodeURIComponent(url)).then((r) => r.blob()).then((b) => { artCache[url] = URL.createObjectURL(b); onArt(); }).catch(() => {});
  return '';
}

// Reserve: når Sonos kun har et billede på selve højttaleren (typisk Apple Music og Spotify), slås coveret op
// ud fra kunstner og titel via workeren (Apples offentlige musikkatalog).
const lookCache = {};
export function lookupArt(artist, title) {
  if (!title) return '';
  const q = ((artist || '') + ' ' + title).trim().toLowerCase();
  if (lookCache[q] !== undefined) return lookCache[q];
  lookCache[q] = '';
  workerFetch('/art?q=' + encodeURIComponent(q)).then((r) => r.json()).then((j) => { if (j && j.url) { lookCache[q] = j.url; onArt(); } }).catch(() => {});
  return '';
}

const keep = (k, v) => { try { localStorage.setItem('easyhome.sonos.' + k, JSON.stringify(v)); } catch (e) { /* ignorer */ } };
const kept = (k) => { try { return JSON.parse(localStorage.getItem('easyhome.sonos.' + k) || '[]'); } catch (e) { return []; } };
export const state = { manualAt: 0, idleSince: 0, groupMeta: {}, groupsAt: 0, connected: false, checked: false, household: null, groups: [], players: [], favorites: kept('fav'), playlists: kept('pl'), playerVol: {}, meta: null, playback: null, volume: null, error: null };

export async function status() {
  if (!hasProxy()) { state.connected = false; state.checked = true; return state; }
  try {
    const s = await (await workerFetch('/sonos/status')).json();
    state.connected = !!s.connected; state.error = s.error ? 'Sonos-login kunne ikke fornyes – prøv at forbinde igen' : null;
  } catch (e) { if (!state.checked) state.connected = false; state.error = state.connected ? null : e.message; } // et kort netværksbump smider ikke forbindelsen væk
  state.checked = true;
  return state;
}

export async function startLogin() {
  const r = await (await workerFetch('/sonos/login-url', { method: 'POST', body: JSON.stringify({ returnTo: location.href.split('#')[0] }) })).json();
  location.href = r.url;
}

export async function logout() { await workerFetch('/sonos/logout', { method: 'POST', body: '{}' }); state.connected = false; }

export async function loadHousehold() {
  const hh = await api('/households');
  state.household = hh.households && hh.households[0] ? hh.households[0].id : null;
  if (!state.household) throw new Error('Ingen Sonos-husstand fundet');
  const g = await api(`/households/${state.household}/groups`);
  state.groups = g.groups || []; state.players = g.players || [];
  state.groupsAt = 0; // hent også, hvad de andre grupper spiller
  if (!state.players.some((p) => p.id === anchor())) {
    // Første gang (eller rummet findes ikke mere): den gruppe, der var valgt før, ellers en der spiller, ellers den første
    const old = state.groups.find((x) => x.id === (settings.sonos || {}).groupId);
    const playing = state.groups.find((x) => x.playbackState === 'PLAYBACK_STATE_PLAYING');
    const g = old || playing || state.groups[0]; if (g) setAnchor(g.coordinatorId || (g.playerIds || [])[0], true);
  }
  await loadLib();
}
// Favoritter og playlister: fejler et hent, beholdes den sidst kendte liste (gemt på skærmen), så de ikke forsvinder.
// Hentes igen, når Musik åbnes (højst hvert 5. minut) og ellers hver halve time – så nye favoritter fra Sonos-appen kommer med.
let libAt = 0;
export async function maybeLib(maxAge) { if (!state.connected || !state.household || Date.now() - libAt < maxAge) return false; await loadLib(); return true; }
async function loadLib() {
  libAt = Date.now();
  try { const f = await api(`/households/${state.household}/favorites`); if ((f.items || []).length || !state.favorites.length) { state.favorites = f.items || []; keep('fav', state.favorites); } } catch (e) { /* behold */ }
  try { const pl = await api(`/households/${state.household}/playlists`); if ((pl.playlists || []).length || !state.playlists.length) { state.playlists = pl.playlists || []; keep('pl', state.playlists); } } catch (e) { /* behold */ }
}

// detail: Musik-siden er åben (lydstyrke pr. rum og de andre gruppers musik hentes kun der)
export async function refresh(detail = true) {
  if (!state.connected) return state;
  if (Date.now() < (state.pauseUntil || 0)) return state; // Sonos har bedt os vente (kvote)
  try {
    if (!state.household) await loadHousehold();
    const gid = curGid();
    if (!gid) return state;
    locFind();
    const ip = locIp(); let pb;
    let lp = null; if (ip) { try { lp = await locPoll(ip); } catch (e) { LOC.at = 0; } }
    // Er der valgt et andet rum, mens vi ventede på svar, så smid svaret væk (ellers springer skærmen tilbage til det gamle rum)
    if (curGid() !== gid) return refresh(detail);
    if (lp) {
      // Lokalt: tilstand, position og lydstyrke hver gang – titel/cover fra cloud kun når nummeret skifter (eller hvert 3. minut)
      state.localMeta = { title: lp.lm.title, artist: lp.lm.artist, art: LOC.art[lp.lm.art] || '' }; locArt(lp.lm.art);
      pb = { ...(state.playback || {}), playbackState: lp.st, positionMillis: lp.pos }; state.playback = pb; state.pbAt = Date.now(); state.volume = { ...(state.volume || {}), volume: lp.vol }; state.error = null;
      const playingNow = /PLAYING|BUFFERING/.test(lp.st); const m0 = state.meta || {}; const noInfo = playingNow && !(m0.currentItem || m0.container);
      // Hent titel/cover igen, når nummeret skifter, når der trykkes play/pause et andet sted (fx i Sonos-appen), når der spilles uden info (højst hvert 15. sek.) og ellers hvert 3. minut
      if (lp.title !== LOC.title || lp.st !== LOC.st || Date.now() < LOC.force || (noInfo && Date.now() - LOC.metaAt > 15000) || Date.now() - LOC.metaAt > 3 * 60000 || !state.meta) { // Nyt nummer, og det er det, der stod som næste: vis det (og dets cover) med det samme, mens resten hentes
        const nx0 = m0.nextItem && m0.nextItem.track; const lt = String((lp.lm && lp.lm.title) || '').trim().toLowerCase();
        if (lp.title !== LOC.title && nx0 && lt && String(nx0.name || '').trim().toLowerCase() === lt) { state.meta = { ...m0, currentItem: m0.nextItem, nextItem: null }; onArt(); }
        LOC.title = lp.title; LOC.st = lp.st; LOC.metaAt = Date.now(); const mt = await api(`/groups/${gid}/playbackMetadata`); if (curGid() !== gid) return refresh(detail); state.meta = mt;
        // Cloud'en har ikke fået det nye nummer endnu: spørg igen ved næste runde (højst i 20 sek.)
        { const ct = mt && mt.currentItem && mt.currentItem.track && mt.currentItem.track.name; const a = String(ct || '').toLowerCase().replace(/[^a-z0-9æøå]+/g, ''), b = String((lp.lm && lp.lm.title) || '').toLowerCase().replace(/[^a-z0-9æøå]+/g, ''); if (a && b && !a.includes(b) && !b.includes(a)) { if (!LOC.staleSince) LOC.staleSince = Date.now(); if (Date.now() - LOC.staleSince < 20000) LOC.force = Date.now() + 6000; } else LOC.staleSince = 0; } }
    } else {
      const [meta, pb0, vol] = await Promise.all([
        api(`/groups/${gid}/playbackMetadata`), api(`/groups/${gid}/playback`), api(`/groups/${gid}/groupVolume`)
      ]);
      if (curGid() !== gid) return refresh(detail);
      pb = pb0; state.meta = meta; state.playback = pb; state.pbAt = Date.now(); state.volume = vol; state.error = null;
    }
    const g = currentGroup();
    if (g && detail) {
      const vols = await Promise.all((g.playerIds || []).map((pid) => api(`/players/${pid}/playerVolume`).then((v) => [pid, v.volume]).catch(() => [pid, null])));
      state.playerVol = Object.fromEntries(vols);
    }
    // De andre grupper (fx kontoret, der spiller sit eget): hvad spiller de? Hentes hvert 10. sekund og lige efter hvert tryk.
    if (Date.now() - state.groupsAt > (detail ? 15000 : lp ? 5 * 60000 : 45000)) {
      state.groupsAt = Date.now();
      const gg = await api(`/households/${state.household}/groups`);
      state.groups = gg.groups || state.groups; state.players = gg.players || state.players;
      if (detail) await Promise.all(state.groups.filter((x) => x.id !== gid).map((o) => api(`/groups/${o.id}/playbackMetadata`).then((mm) => { state.groupMeta[o.id] = metaTitle(mm); }).catch(() => {})));
    }
    // Følg musikken: står denne skærms gruppe stille, mens en anden gruppe spiller, så vis den der spiller.
    // Ikke lige efter man selv har valgt et rum (så man kan nå at starte musik i et stille rum).
    const playingHere = /PLAYING|BUFFERING/.test((pb && pb.playbackState) || '');
    if (playingHere) state.idleSince = 0; else if (!state.idleSince) state.idleSince = Date.now();
    // Spiller flere rum, vises det rum, skærmen hænger i (fx Køkken) – ellers det næste på listen (fx Stue)
    const pref = prefGroup();
    if (pref && pref.id !== gid && Date.now() - (state.manualAt || 0) > 120000) { setAnchor(pref.coordinatorId || (pref.playerIds || [])[0], true); state.idleSince = 0; state.groupsAt = 0; return refresh(detail); }
    if (!playingHere && Date.now() - state.idleSince > 15000 && Date.now() - (state.manualAt || 0) > 120000) {
      const other = state.groups.find((x) => x.id !== gid && /PLAYING/.test(x.playbackState || ''));
      if (other) { setAnchor(other.coordinatorId || (other.playerIds || [])[0], true); state.idleSince = 0; state.groupsAt = 0; return refresh(); }
    }
  } catch (e) {
    if (/HTTP 4(04|10)/.test(e.message)) { state.household = null; state.error = null; } // grupper ændret: hentes igen næste gang
    else if (/429|kvote|Quota/i.test(e.message)) { state.pauseUntil = Date.now() + 60000; state.error = null; } // vent et minut, behold det vi har
    else state.error = e.message;
  }
  return state;
}

export function nowPlaying() {
  const m = state.meta || {};
  const item = m.currentItem && m.currentItem.track ? m.currentItem.track : null;
  const container = m.container || {};
  const L = (localSonos() && state.localMeta) || {};
  // Radio uden nummer: programmets navn (Sonos' "streamInfo" eller højttalerens streamContent) som titel, kanalen som kunstner – ikke tjenesten ("DR LYD")
  const station = !item || /station|radio|broadcast/i.test(container.type || '');
  const prog = station ? (m.streamInfo && m.streamInfo !== container.name ? m.streamInfo : (L.title && L.title !== container.name && L.title !== (container.service || {}).name ? L.title : '')) : '';
  // Højttaleren (lokalt) ved det først, når nummeret skifter – Sonos' cloud kan hænge nogle sekunder efter. Siger de noget forskelligt, vises højttalerens titel
  const nrm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9æøå]+/g, '');
  const stale = !!(item && !station && L.title && nrm(L.title) && nrm(item.name) && !nrm(L.title).includes(nrm(item.name)) && !nrm(item.name).includes(nrm(L.title)));
  const title = stale ? L.title : item ? item.name : (prog || container.name || m.streamInfo || L.title || '');
  const artist = stale ? (L.artist || '') : item && item.artist ? item.artist.name : prog && container.name ? container.name : (m.streamInfo && item ? m.streamInfo : (container.service ? container.service.name : (L.artist || '')));
  // Podcasts: vis seriens navn (fx "Formiddag med Simpson") i stedet for udgiveren ("DR LYD")
  const isPod = /podcast|show|program|episode/i.test((container.type || '') + ' ' + ((item && item.type) || ''));
  const show = isPod ? ((item && item.album && item.album.name) || (container.name && container.name !== (item && item.name) ? container.name : '') || L.album) : '';
  // Uden kunstner (typisk podcast/radio-program): seriens/kanalens navn frem for tjenestens navn ("DR LYD")
  const noArtist = !(item && item.artist && item.artist.name) && container.name && container.name !== title;
  const artistOut = show || (noArtist ? container.name : artist);
  // Intet cover? Så vises ikonet for den favorit, der spilles fra (fx radiokanalens logo)
  const favImg = () => { const id = currentFav(false); const f = id && state.favorites.find((x) => x.id === id); return f ? art(f) : ''; };
  // Nummerets eget cover først (fra Sonos, fra højttaleren eller slået op på kunstner + titel) – playlistens billede kun som reserve.
  // Radio og podcasts beholder kanalens/seriens billede (et opslag på et programnavn giver et tilfældigt cover)
  const music = item && !/station|album|podcast|program|show/i.test(container.type || '') && !!(item.artist && item.artist.name);
  const image = stale ? (L.art || lookupArt(L.artist, L.title) || art(container) || '') : art(item) || (music ? (L.art || lookupArt(item.artist.name, item.name)) : '') || art(container) || art(m.currentItem) || (item && !container.name ? lookupArt(item.artist && item.artist.name, item.name) : '') || favImg() || L.art || '';
  const playing = state.playback && /PLAYING|BUFFERING/.test(state.playback.playbackState || '');
  const group = currentGroup();
  const nx = m.nextItem && m.nextItem.track ? m.nextItem.track : null;
  const next = nx ? { title: nx.name || '', artist: nx.artist ? nx.artist.name : '', image: art(nx) || lookupArt(nx.artist && nx.artist.name, nx.name) } : null;
  const modes = (state.playback && state.playback.playModes) || {};
  // TV-lyd (soundbar/line-in) er ikke musik – fx skal pauseskærmen så vise billeder
  const tv = /linein|line_in|hometheater|home_theater|htastream|\btv\b/i.test([container.type, container.id && container.id.objectId, m.currentItem && m.currentItem.track && m.currentItem.track.type, L.uri].filter(Boolean).join(' ')) || /^\s*(tv|tv[ -]?(audio|lyd)|line[ -]?in|lydindgang)\s*$/i.test(title || '') || /^\s*tv[ -]?(audio|lyd)\s*$/i.test(artistOut || '') || /^RINCON_[0-9A-F]{8,}/i.test(title || '');
  /* TV-lyd har intet nummer: Sonos giver højttalerens eget id (RINCON_…) som titel og "TV Audio" som kunstner – vis "Fjernsyn" i stedet (brugerens billede 1. jan. 2027) */
  if (tv) return { tv, title: 'Fjernsyn', artist: 'Lyd fra tv', image: '', playing, group: group ? (group.playerIds || []).map(playerName).sort((a, b) => a.localeCompare(b, 'da')).join(' + ') : '', volume: state.volume ? state.volume.volume : null, next: null, source: '', modes };
  return { tv, title, artist: artistOut, image, playing, group: group ? (group.playerIds || []).map(playerName).sort((a, b) => a.localeCompare(b, 'da')).join(' + ') : '', volume: state.volume ? state.volume.volume : null, next, source: container.name && container.name !== title ? container.name : '', modes };
}

const gid = () => curGid();
// Står rummet helt stille (IDLE), eller svarer Sonos "væk" (410 – fx når radiokanalen er udløbet), startes den favorit, der spillede sidst, forfra
export const togglePlay = async () => {
  if (await locCmd('toggle')) return true;
  const fav = currentFav(false); const idle = /IDLE/.test((state.playback || {}).playbackState || '');
  if (idle && fav) return playFavorite(fav);
  try { return await api(`/groups/${gid()}/playback/togglePlayPause`, 'POST', {}); } catch (e) { if (fav && /HTTP 410/.test(e.message)) return playFavorite(fav); throw e; }
};
export const next = async () => (await locCmd('next')) || api(`/groups/${gid()}/playback/skipToNextTrack`, 'POST', {});
export const prev = async () => (await locCmd('prev')) || api(`/groups/${gid()}/playback/skipToPreviousTrack`, 'POST', {});
export const setVolume = async (v) => { const n = Math.max(0, Math.min(100, Math.round(v))); return (await locCmd('vol', n)) || api(`/groups/${gid()}/groupVolume`, 'POST', { volume: n }); };
// REPLACE: favoritten erstatter køen (standard hos Sonos er at lægge den bagest, så det gamle i køen bliver ved med at spille)
export const playFavorite = (id) => api(`/groups/${gid()}/favorites`, 'POST', { favoriteId: id, action: 'REPLACE', playOnCompletion: true });
// Podcast-serier: Sonos kan ikke starte en hel serie fra en favorit, så workeren finder seriens afsnit
// og lægger dem i kø (nyeste først) som en "cloud queue", højttalerne selv henter afsnittene fra.
const isSeries = (f) => favKind(f) === 'podcast' && !/EPISODE|TRACK/.test(String((f.resource && f.resource.type) || '').toUpperCase());
export async function playFav(id) {
  const f = state.favorites.find((x) => x.id === id);
  if (!f) return playFavorite(id);
  // Sonos' egen favorit først (den kender serien, fx fra DR LYD). Kun hvis Sonos afviser den, prøver vi at bygge køen selv
  try { return await playFavorite(id); } catch (e) {
    // 502/503/504: Sonos svarede ikke i tide – højttaleren er ofte bare langsom til at hente podcasten. Vent og se, om den spiller
    if (/HTTP 50[234]/.test(e.message)) {
      for (let i = 0; i < 4; i++) { await wait(1500); try { const pb = await api(`/groups/${gid()}/playback`); if (/PLAYING|BUFFERING/.test(pb.playbackState || '')) return; } catch (e2) { /* prøv igen */ } }
      try { return await playFavorite(id); } catch (e3) { if (!/HTTP 50[234]/.test(e3.message)) throw e3; throw new Error('Sonos svarer langsomt – prøv igen om lidt'); }
    }
    if (!isSeries(f) && favKind(f) !== 'other') throw e; return playSeries(f, e);
  }
}
// En podcast, familien selv har tilføjet under Indstillinger → Musik (fra Apples katalog/RSS): hele serien i kø, nyeste først
export function playPodcast(p) { return playSeries({ name: p.name, feed: p.feed, image: p.image }); }
// Find serien (én gang pr. navn – huskes, så serveren ikke skriver hver gang listen åbnes)
const SER = {};
async function resolveSeries(f) {
  const k = (f.feed || '') + '|' + f.name; if (SER[k] && Date.now() - SER[k].at < 6 * 3600000) return SER[k].pod;
  const pod = await (await workerFetch('/podcast/resolve', { method: 'POST', body: JSON.stringify(f.feed ? { name: f.name, link: f.feed } : { name: f.name }) })).json();
  if (pod && pod.id) SER[k] = { pod, at: Date.now() }; return pod;
}
// Afsnittene i en serie: til at vælge et bestemt afsnit
export async function seriesEps(f) {
  const pod = await resolveSeries(f); if (!pod || !pod.id) throw new Error((pod && pod.error) || 'Fandt ikke podcasten');
  const j = await (await workerFetch('/podcast/eps?id=' + pod.id)).json(); if (j.error) throw new Error(j.error);
  return { pod: { ...pod, queueBaseUrl: j.queueBaseUrl || pod.queueBaseUrl }, name: j.name || pod.name, image: j.image || '', eps: j.eps || [] };
}
export function playEpisode(f, pod, ep) { return playSeries(f, null, { pod, ...ep }); }
export const favById = (id) => state.favorites.find((x) => x.id === id);
export const isSeriesFav = (f) => !!f && isSeries(f);
// Køen på højttaleren (kun på vægskærmen, lokalt): sangene i den playliste, der spiller – tryk for at hoppe til en sang
const CD = ['/MediaServer/ContentDirectory/Control', 'ContentDirectory'];
export const canQueue = () => !!locIp();
export async function queueList() {
  const ip = locIp(); if (!ip) throw new Error('Kun på vægskærmen');
  const mi = await soap(ip, AVT, 'GetMediaInfo', { InstanceID: 0 }); if (!/^x-rincon-queue:/.test(unesc(xv(mi, 'CurrentURI')))) return { items: [], cur: 0, total: 0, noQueue: true };
  // Fra det nummer, der spiller, og frem (det er det, der vises) – i bidder af 25, højst 200 numre
  const pi = await soap(ip, AVT, 'GetPositionInfo', { InstanceID: 0 }); const tg = (it, t) => unesc((new RegExp('<' + t + '[^>]*>([^<]*)').exec(it) || [])[1] || '');
  const first = Math.max(0, (+xv(pi, 'Track') || 1) - 1); const items = []; let total = 0;
  for (let start = first; start < first + 200; start += 25) {
    let r; try { r = await soap(ip, CD, 'Browse', { ObjectID: 'Q:0', BrowseFlag: 'BrowseDirectChildren', Filter: 'dc:title,dc:creator', StartingIndex: start, RequestedCount: 25, SortCriteria: '' }); }
    catch (e) { if (items.length) break; try { r = await soap(ip, CD, 'Browse', { ObjectID: 'Q:0', BrowseFlag: 'BrowseDirectChildren', Filter: 'dc:title,dc:creator', StartingIndex: start, RequestedCount: 10, SortCriteria: '' }); } catch (e2) { throw e; } }
    total = +xv(r, 'TotalMatches') || total; const res = (/<Result>([^<]*)/.exec(r) || [])[1] || '';
    const got = [...unesc(res).matchAll(/<item\b[\s\S]*?<\/item>/g)].map((m) => ({ title: tg(m[0], 'dc:title'), artist: tg(m[0], 'dc:creator') }));
    got.forEach((x) => items.push({ n: first + items.length + 1, ...x }));
    if (got.length < 10 || (total && first + items.length >= total)) break;
  }
  return { items, cur: +xv(pi, 'Track') || 0, total: total || items.length };
}
export async function queueJump(n) {
  const ip = locIp(); if (!ip) throw new Error('Kun på vægskærmen');
  await soap(ip, AVT, 'Seek', { InstanceID: 0, Unit: 'TRACK_NR', Target: n }); await soap(ip, AVT, 'Play', { InstanceID: 0, Speed: 1 });
  LOC.metaAt = 0; state.playback = { ...(state.playback || {}), playbackState: 'PLAYBACK_STATE_PLAYING' };
}
// ---------- Sæt i kø: playlister/favoritter (fra højttalerens egne lister) og podcast-afsnit (lydfilen) ----------
// mode 'next' = lige efter det, der spiller · 'end' = sidst i køen. Spilles der ikke fra køen, startes det i stedet ('play')
const DIDL = (inner) => `<DIDL-Lite xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/" xmlns:r="urn:schemas-rinconnetworks-com:metadata-1-0/" xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/">${inner}</DIDL-Lite>`;
let LIB = { at: 0, items: [] };
async function localLib(ip) {
  if (Date.now() - LIB.at < 5 * 60000 && LIB.items.length) return LIB.items;
  const out = [];
  for (const obj of ['FV:2', 'SQ:']) {
    try { const x = await soap(ip, CD, 'Browse', { ObjectID: obj, BrowseFlag: 'BrowseDirectChildren', Filter: '*', StartingIndex: 0, RequestedCount: 200, SortCriteria: '' });
      const d = unesc(xv(x, 'Result'));
      for (const m of d.matchAll(/<(item|container)\b[\s\S]*?<\/\1>/g)) { const it = m[0];
        const title = unesc((/<dc:title>([^<]*)/.exec(it) || [])[1] || ''); const uri = unesc((/<res\b[^>]*>([^<]*)/.exec(it) || [])[1] || '');
        const rm = (/<r:resMD>([\s\S]*?)<\/r:resMD>/.exec(it) || [])[1]; out.push({ obj, title, uri, meta: rm ? unesc(rm) : obj === 'SQ:' ? DIDL(it) : '' }); }
    } catch (e) { /* prøv næste */ }
  }
  LIB = { at: Date.now(), items: out }; return out;
}
async function enqueueRaw(ip, uri, meta, mode) {
  const g = currentGroup(); if (!g) throw new Error('Vælg et rum');
  const [ti, pi, mi] = await Promise.all([soap(ip, AVT, 'GetTransportInfo', { InstanceID: 0 }).catch(() => ''), soap(ip, AVT, 'GetPositionInfo', { InstanceID: 0 }).catch(() => ''), soap(ip, AVT, 'GetMediaInfo', { InstanceID: 0 }).catch(() => '')]);
  const fromQueue = /^x-rincon-queue:/.test(unesc(xv(mi, 'CurrentURI'))); const playing = /PLAYING|TRANSITIONING|PAUSED/.test(xv(ti, 'CurrentTransportState'));
  if (fromQueue && playing) { const cur = +xv(pi, 'Track') || 0;
    await soap(ip, AVT, 'AddURIToQueue', { InstanceID: 0, EnqueuedURI: uri, EnqueuedURIMetaData: meta, DesiredFirstTrackNumberEnqueued: mode === 'end' ? 0 : cur + 1, EnqueueAsNext: mode === 'end' ? 0 : 1 }).catch((e) => { if (!slow(e)) throw e; }); LOC.metaAt = 0; return mode; }
  await soap(ip, AVT, 'RemoveAllTracksFromQueue', { InstanceID: 0 }).catch(() => {});
  await soap(ip, AVT, 'AddURIToQueue', { InstanceID: 0, EnqueuedURI: uri, EnqueuedURIMetaData: meta, DesiredFirstTrackNumberEnqueued: 0, EnqueueAsNext: 0 }).catch(async (e) => { if (!slow(e)) throw e; await wait(1500); });
  await soap(ip, AVT, 'SetAVTransportURI', { InstanceID: 0, CurrentURI: `x-rincon-queue:${g.coordinatorId}#0`, CurrentURIMetaData: '' });
  await wait(300); await soap(ip, AVT, 'Seek', { InstanceID: 0, Unit: 'TRACK_NR', Target: 1 }).catch(() => {}); await soap(ip, AVT, 'Play', { InstanceID: 0, Speed: 1 });
  LOC.metaAt = 0; return 'play';
}
const nrm = (x) => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
export async function enqueueByName(name, mode) {
  const ip = locIp(); if (!ip) throw new Error('Kun på vægskærmen');
  let lib = await localLib(ip); let it = lib.find((x) => nrm(x.title) === nrm(name) && x.uri);
  if (!it) { LIB.at = 0; lib = await localLib(ip); it = lib.find((x) => nrm(x.title) === nrm(name) && x.uri); }
  if (!it) throw new Error('Højttaleren kender ikke “' + name + '”');
  if (/^x-sonosapi-(stream|radio|hls)|x-rincon-mp3radio|aac:|x-sonosapi-hls-static/.test(it.uri) && !/hls-static/.test(it.uri)) throw new Error('Radio kan ikke sættes i kø');
  return enqueueRaw(ip, it.uri, it.meta, mode);
}
export async function enqueueUrl(url, title, artist, mode) {
  const ip = locIp(); if (!ip) throw new Error('Kun på vægskærmen'); if (!url) throw new Error('Afsnittet har ingen lydfil');
  const meta = DIDL(`<item id="eh-ep" parentID="eh" restricted="true"><dc:title>${xe(title)}</dc:title><dc:creator>${xe(artist || '')}</dc:creator><upnp:class>object.item.audioItem.musicTrack</upnp:class><res protocolInfo="http-get:*:audio/mpeg:*">${xe(url)}</res></item>`);
  return enqueueRaw(ip, url, meta, mode);
}
// Flyt et nummer i køen, så det spilles lige efter det, der spiller nu
export async function queueMoveNext(n) {
  const ip = locIp(); if (!ip) throw new Error('Kun på vægskærmen');
  const cur = +xv(await soap(ip, AVT, 'GetPositionInfo', { InstanceID: 0 }), 'Track') || 0; if (n === cur + 1 || n === cur) return;
  await soap(ip, AVT, 'ReorderTracksInQueue', { InstanceID: 0, StartingIndex: n, NumberOfTracks: 1, InsertBefore: cur + 1, UpdateID: 0 }); LOC.metaAt = 0;
}
// Flyt et nummer i køen (n = nuværende plads, before = pladsen det skal stå foran; sidst = antal + 1)
export async function queueMove(n, before) {
  const ip = locIp(); if (!ip) throw new Error('Kun på vægskærmen'); if (n === before || n + 1 === before) return;
  await soap(ip, AVT, 'ReorderTracksInQueue', { InstanceID: 0, StartingIndex: n, NumberOfTracks: 1, InsertBefore: before, UpdateID: 0 }); LOC.metaAt = 0;
}
// Fjern et nummer fra køen (n = plads i køen, 1 = første)
export async function queueRemove(n) {
  const ip = locIp(); if (!ip) throw new Error('Kun på vægskærmen');
  await soap(ip, AVT, 'RemoveTrackFromQueue', { InstanceID: 0, ObjectID: 'Q:0/' + n, UpdateID: 0 });
  LOC.metaAt = 0;
}
// Egen afspilningssession på gruppen. Spiller en anden app (fx Spotify eller Sonos-appen), svarer Sonos 499 SESSION_IN_PROGRESS –
// så overtager vi gruppen med en ny session (som når man starter noget andet i Sonos-appen), evt. efter at have sat på pause
async function ownSession() {
  const body = { appId: 'dk.easyhome.dashboard', appContext: 'easyhome' };
  try { const s = await api(`/groups/${gid()}/playbackSession/joinOrCreate`, 'POST', body); if (s.sessionId) return s; } catch (e) { if (!/499|SESSION_IN_PROGRESS/.test(e.message)) throw e; }
  try { const s = await api(`/groups/${gid()}/playbackSession`, 'POST', body); if (s.sessionId) return s; } catch (e) { if (!/499|SESSION_IN_PROGRESS/.test(e.message)) throw e; }
  try { await api(`/groups/${gid()}/playback/pause`, 'POST', {}); } catch (e) { /* spillede måske ikke */ }
  await wait(600);
  const s = await api(`/groups/${gid()}/playbackSession`, 'POST', body);
  if (!s.sessionId) throw new Error('Sonos gav ingen afspilning'); return s;
}
async function playSeries(f, firstErr, ep) {
  let pod = null; let why = '';
  if (ep && ep.pod) pod = { ...ep.pod }; // afsnittet er valgt på listen – serien kendes allerede
  else { try { pod = await resolveSeries(f); if (pod && pod.error) why = pod.error; } catch (e) { why = e.message; } }
  if (pod && pod.id && ep && ep.id) { pod.firstId = ep.id; pod.first = ep.title; pod.firstUrl = ep.url; }
  // Fandt vi ikke serien, så sig hvorfor – ellers starter Sonos bare det, der lå i køen i forvejen
  if (!pod || !pod.id) throw new Error('Podcasten kunne ikke sættes i kø' + (why === 'Ukendt' ? ' – workeren er ikke opdateret endnu' : why ? ': ' + why : '') + (firstErr ? ' · ' + firstErr.message : ''));
  const s = await ownSession();
  let cqErr = null;
  try { await rawApi(`/playbackSessions/${encodeURIComponent(s.sessionId)}/playbackSession/loadCloudQueue`, 'POST', { queueBaseUrl: pod.queueBaseUrl, itemId: pod.firstId, playOnCompletion: true,
    trackMetadata: { name: pod.first, artist: { name: pod.name }, imageUrl: S_img(f) } }); } catch (e) { cqErr = e; }
  // Spiller den ikke efter et par sekunder (fx hvis Sonos ikke kan hente køen), afspilles det nyeste afsnit direkte
  if (!cqErr) for (let i = 0; i < 5; i++) { await wait(1200); try { const pb = await api(`/groups/${gid()}/playback`); if (/PLAYING|BUFFERING/.test(pb.playbackState || '')) return pod; } catch (e) { /* prøv igen */ } }
  if (!pod.firstUrl) throw cqErr || new Error('Sonos startede ikke podcasten');
  const s2 = await ownSession();
  await rawApi(`/playbackSessions/${encodeURIComponent(s2.sessionId)}/playbackSession/loadStreamUrl`, 'POST', { streamUrl: pod.firstUrl, playOnCompletion: true, stationMetadata: { name: `${pod.name} · ${pod.first}` } });
  return { ...pod, count: 1, single: true };
}
const S_img = (f) => art(f) || f.image || '';
export const playerName = (pid) => (state.players.find((p) => p.id === pid) || {}).name || pid;

const metaTitle = (m) => { m = m || {}; const it = m.currentItem && m.currentItem.track;
  return { title: it ? [it.name, it.artist && it.artist.name].filter(Boolean).join(' · ') : (m.container && m.container.name) || m.streamInfo || '', image: art(it) || art(m.container) || art(m.currentItem) || '' }; };
// Gruppens navn ud fra rummene ("Stue + Køkken") og hvad den spiller
export function groupInfo(g) {
  const names = (g.playerIds || []).map(playerName).sort((a, b) => a.localeCompare(b, 'da'));
  const mine = (g.playerIds || []).includes(anchor());
  const np = mine ? nowPlaying() : null; const gm = state.groupMeta[g.id] || {};
  return { label: names.join(' + '), mine, title: np ? np.title : gm.title || '', image: np ? np.image : gm.image || '', playing: np ? np.playing : /PLAYING|BUFFERING/.test(g.playbackState || '') };
}
export const toggleGroupPlay = (id) => { const g = state.groups.find((x) => x.id === id); if (g) g.playbackState = /PLAYING/.test(g.playbackState || '') ? 'PLAYBACK_STATE_PAUSED' : 'PLAYBACK_STATE_PLAYING'; return api(`/groups/${id}/playback/togglePlayPause`, 'POST', {}); };
export const currentGroup = () => groupOfPlayer(anchor());
// Skærmens foretrukne rum (gemmes pr. skærm): det første af dem, der spiller, vises
export const prefRooms = () => (settings.sonosPrefer && settings.sonosPrefer.length ? settings.sonosPrefer : ['Køkken', 'Stue']);
function prefGroup() {
  for (const name of prefRooms()) {
    const pl = state.players.find((x) => (x.name || '').toLowerCase() === String(name).toLowerCase()); if (!pl) continue;
    const g = groupOfPlayer(pl.id); if (g && /PLAYING|BUFFERING/.test(g.playbackState || '')) return g;
  }
  return null;
}
function curGid() { const g = currentGroup(); return g ? g.id : null; }
// "Styr" en gruppe: husk et af dens rum (det, musikken styres fra)
export const anchorTo = (pid) => setAnchor(pid); // vis den gruppe, en bestemt afspiller er i
export function controlGroup(id) { const g = state.groups.find((x) => x.id === id); if (g) setAnchor(g.coordinatorId || (g.playerIds || [])[0]); }
// Efter en ændring af grupperne: hent dem igen, til Sonos har gjort ændringen færdig
async function settle(check = () => true) {
  for (let i = 0; i < 6; i++) { await wait(i ? 700 : 400); await loadHousehold(); if (check()) break; }
  state.groupsAt = 0;
}
export const groupOfPlayer = (pid) => state.groups.find((g) => (g.playerIds || []).includes(pid)) || null;

// Sæt hvilke rum der er i den valgte gruppe. Gruppens id kan ændre sig, så vi bruger svaret fra Sonos.
export async function setMembers(playerIds) {
  await api(`/groups/${gid()}/groups/setGroupMembers`, 'POST', { playerIds });
  if (!playerIds.includes(anchor())) setAnchor(playerIds[0]);
  const want = playerIds.slice().sort().join();
  await settle(() => ((currentGroup() || {}).playerIds || []).slice().sort().join() === want);
}
// Tag et rum ud af gruppen – også det rum, musikken startede i (gruppens "styrer").
// Sonos giver så styringen videre til et af de andre rum, og musikken fortsætter dér.
export async function removePlayer(pid) {
  const g = currentGroup(); if (!g) return;
  const rest = (g.playerIds || []).filter((x) => x !== pid); if (!rest.length) return;
  // Er det rummet, skærmen styrer fra, der tages ud, så styres der videre fra et af de andre rum
  if (pid === anchor()) setAnchor(rest[0]);
  // Vægskærmen: bed højttaleren selv om at forlade gruppen (lokalt – virker med det samme, også hvis gruppens id lige har skiftet)
  const ip = isHub() && pid !== g.coordinatorId && LOC.ips[pid]; // styreren selv tages ud via Sonos' cloud, så musikken flytter med til de andre rum
  let done = false;
  if (ip) done = await soap(ip, AVT, 'BecomeCoordinatorOfStandaloneGroup', { InstanceID: 0 }).then(() => true).catch(() => false);
  if (!done) { await loadHousehold(); const ng = groupOfPlayer(pid) || g; await api(`/groups/${ng.id}/groups/modifyGroupMembers`, 'POST', { playerIdsToRemove: [pid] }); }
  await settle(() => { const ng = currentGroup(); return ng && !(ng.playerIds || []).includes(pid); });
}
// Føj et rum til gruppen. Vægskærmen beder højttaleren selv om at følge gruppens styrer (lokalt – sker med det samme);
// ellers via Sonos' cloud. Der ventes kun kort på, at Sonos melder ændringen tilbage.
export async function addPlayer(pid) {
  const g = currentGroup(); if (!g) return;
  const ip = isHub() && LOC.ips[pid]; let done = false;
  if (ip && g.coordinatorId) done = await soap(ip, AVT, 'SetAVTransportURI', { InstanceID: 0, CurrentURI: 'x-rincon:' + g.coordinatorId, CurrentURIMetaData: '' }).then(() => true).catch(() => false);
  if (!done) await api(`/groups/${g.id}/groups/modifyGroupMembers`, 'POST', { playerIdsToAdd: [pid] });
  await settle(() => ((currentGroup() || {}).playerIds || []).includes(pid));
}
export async function soloPlayer(pid) {
  // Lav en gruppe med kun dette rum (tager det ud af den gruppe, det er i)
  const r = await api(`/households/${state.household}/groups/createGroup`, 'POST', { playerIds: [pid] });
  state.household = null;
  return r;
}
// Ét rums lydstyrke – lokalt på vægskærmen (RenderingControl på højttalerens egen adresse), ellers via Sonos
const RC = ['/MediaRenderer/RenderingControl/Control', 'RenderingControl'];
export async function playerVol(pid) { const ip = isHub() && LOC.ips[pid];
  if (ip) { try { const v = +xv(await soap(ip, RC, 'GetVolume', { InstanceID: 0, Channel: 'Master' }), 'CurrentVolume'); state.playerVol = { ...state.playerVol, [pid]: v }; return v; } catch (e) { /* prøv Sonos */ } }
  const v = (await api(`/players/${pid}/playerVolume`)).volume; state.playerVol = { ...state.playerVol, [pid]: v }; return v; }
export async function setRoomVol(pid, v) { const n = Math.max(0, Math.min(100, Math.round(v))); state.playerVol = { ...state.playerVol, [pid]: n }; const ip = isHub() && LOC.ips[pid];
  if (ip) { try { await soap(ip, RC, 'SetVolume', { InstanceID: 0, Channel: 'Master', DesiredVolume: n }); return; } catch (e) { /* prøv Sonos */ } }
  return setPlayerVolume(pid, n); }
export const setPlayerVolume = (pid, v) => api(`/players/${pid}/playerVolume`, 'POST', { volume: Math.max(0, Math.min(100, Math.round(v))) });
export const playPlaylist = (id) => api(`/groups/${gid()}/playlists`, 'POST', { playlistId: id, playOnCompletion: true });

// Bland (shuffle) og gentag (repeat). Gentag skifter: fra → hele listen → én sang → fra
export async function setPlayModes(patch) {
  const gid = curGid(); if (!gid) return;
  state.playback = { ...(state.playback || {}), playModes: { ...((state.playback && state.playback.playModes) || {}), ...patch } };
  await api(`/groups/${gid}/playback/playMode`, 'POST', { playModes: patch });
}

// Hvilken favorit spiller nu? Sammenlign det, der spilles fra, med favoritterne (id eller navn).
let lastFav = null;
export function markFav(id) { lastFav = { id, group: curGid(), at: Date.now() }; }
export function playingFavId() { return currentFav(true); }
function currentFav(onlyPlaying) {
  const m = state.meta || {}; const c = m.container || {};
  const playing = !onlyPlaying || (state.playback && /PLAYING|BUFFERING/.test(state.playback.playbackState || ''));
  const n = (x) => String(x || '').trim().toLowerCase();
  const cid = c.id && c.id.objectId; const names = [c.name, m.streamInfo, m.currentItem && m.currentItem.track && m.currentItem.track.name].map(n).filter(Boolean);
  const hit = state.favorites.find((f) => { const fid = f.resource && f.resource.id && f.resource.id.objectId; return (cid && fid && cid === fid) || names.includes(n(f.name)); });
  if (hit) return playing ? hit.id : null;
  if (lastFav && playing && lastFav.group === curGid() && Date.now() - lastFav.at < 6 * 3600000) return lastFav.id;
  return null;
}

// Favoritterne i jeres egen rækkefølge (vælges under Indstillinger → Musik). Skjulte favoritter udelades.
// Er favoritten en radiostation, en playliste eller andet (album, sang, podcast)? Kan rettes under Indstillinger → Musik.
export function favKind(f) {
  const own = ((settings.sonos || {}).favKind || {})[f.id]; if (own) return own;
  const t = String((f.resource && f.resource.type) || '').toUpperCase();
  const d = `${f.description || ''} ${(f.service && f.service.name) || ''} ${(f.resource && f.resource.id && f.resource.id.serviceId) || ''}`.toLowerCase();
  if (/PODCAST|SHOW|EPISODE/.test(t) || /podcast|afsnit|episode/.test(d)) return 'podcast';
  if (/STATION|STREAM|PROGRAM|RADIO/.test(t) || /radio|station|tunein|dr lyd|radioplay|stream/.test(d)) return 'radio';
  if (/PLAYLIST/.test(t) || /playlist|afspilningsliste|spilleliste/.test(d)) return 'playlist';
  return 'other';
}
export function favorites(all = false) {
  const order = settings.sonos.favOrder || []; const hidden = settings.sonos.favHidden || [];
  const pos = (f) => { const i = order.indexOf(f.id); return i < 0 ? 1000 + state.favorites.indexOf(f) : i; };
  return state.favorites.slice().sort((a, b) => pos(a) - pos(b)).filter((f) => all || !hidden.includes(f.id));
}

// Spoling i det, der spiller (podcast-afsnit, sange). Radio har ingen længde og kan ikke spoles.
// Sonos sender ikke altid længde/position med (fx lige efter pause) – så bruges det sidst kendte for samme afsnit,
// så afspilningstiden ikke forsvinder og kommer igen
let lastPos = null;
export function position() {
  const m = state.meta || {}; const t = m.currentItem && m.currentItem.track; const pb = state.playback;
  const key = t ? (t.id && (t.id.objectId || t.id)) || t.name || '' : '';
  const playing = !!pb && /PLAYING/.test(pb.playbackState || '');
  let dur = t && +t.durationMillis; let pos = pb && pb.positionMillis != null ? +pb.positionMillis : null; let at = state.pbAt || Date.now();
  if (lastPos && lastPos.key === key) { if (!dur) dur = lastPos.dur; if (pos === null) { pos = lastPos.pos; at = lastPos.at; } }
  if (!dur || pos === null || !key) return null;
  if (!lastPos || lastPos.key !== key || lastPos.raw !== pos || lastPos.dur !== dur) lastPos = { key, dur, pos, at, raw: pos };
  return { dur, pos: Math.max(0, Math.min(dur, pos + (playing ? Date.now() - at : 0))), playing };
}
const movedTo = (ms) => { if (state.playback) { state.playback.positionMillis = Math.max(0, ms); state.pbAt = Date.now(); } };
export async function seek(ms) { movedTo(ms); await api(`/groups/${gid()}/playback/seek`, 'POST', { positionMillis: Math.max(0, Math.round(ms)) }); }
export async function seekBy(delta) { const p = position(); if (p) movedTo(Math.min(p.dur, p.pos + delta)); await api(`/groups/${gid()}/playback/seekRelative`, 'POST', { deltaMillis: Math.round(delta) }); }

// ---------- Apple Music: søg i Apples katalog og spil direkte på højttaleren (kun vægskærmen, via husets net) ----------
// Sonos' cloud kan ikke spille et vilkårligt nummer, men højttaleren kan, når den får Apple Musics adresse for nummeret
// og jeres kontonummer hos Sonos (findes i en gemt Apple Music-favorit).
const AM_KEY = 'easyhome.amAcc2';
export const canApple = () => !!locIp();
// Jeres Apple Music-konto hos Sonos: kontonummer (sn) og kontonøgle (desc), aflæst i en gemt Apple Music-favorit/playliste
async function amAcc() {
  try { const c = JSON.parse(localStorage.getItem(AM_KEY) || 'null'); if (c && c.sn) return c; } catch (e) { /* */ }
  const ip = locIp(); if (!ip) throw new Error('Kun på vægskærmen');
  const CD = ['/MediaServer/ContentDirectory/Control', 'ContentDirectory'];
  for (const obj of ['FV:2', 'SQ:', 'R:0/0']) {
    try { const x = await soap(ip, CD, 'Browse', { ObjectID: obj, BrowseFlag: 'BrowseDirectChildren', Filter: '*', StartingIndex: 0, RequestedCount: 200, SortCriteria: '' });
      const d = unesc(unesc(unesc(xv(x, 'Result'))));
      const items = d.split(/<item |<container /).filter((it) => /sid=204\b/.test(it));
      for (const it of items) { const sn = (/sn=(\d+)/.exec(it) || [])[1]; if (!sn) continue;
        const tok = (/(SA_RINCON52231_[^<]+)/.exec(it) || [])[1] || '';
        const acc = { sn, tok }; try { localStorage.setItem(AM_KEY, JSON.stringify(acc)); } catch (e) { /* */ } return acc; }
    } catch (e) { /* prøv næste */ }
  }
  throw new Error('Gem et nummer fra Apple Music som favorit i Sonos-appen, så kan easyHome finde jeres konto');
}
const xe = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Spil et nummer (t = { id, title }) eller et album (t = { album: id, title }) – nu, eller sat bagerst i køen.
// Sonos-adresserne for Apple Music findes i flere udgaver; de prøves efter tur, til højttaleren tager imod
export async function playApple(t, add = false) {
  const g = currentGroup(); const ip = locIp(); if (!g || !ip) throw new Error('Kun på vægskærmen');
  const acc = await amAcc(); const isAlbum = !!t.album;
  const toks = [...new Set([acc.tok, 'SA_RINCON52231_X_#Svc52231-0-Token'].filter(Boolean))];
  const variants = [];
  toks.forEach((tok) => {
    if (isAlbum) ['0004206calbum%3a', '1004206calbum%3a'].forEach((pre) => variants.push({ tok, key: pre + t.album, uri: `x-rincon-cpcontainer:${pre}${t.album}?sid=204&flags=8300&sn=${acc.sn}`, cls: 'object.container.album.musicAlbum' }));
    else [8224, 8232].forEach((fl) => variants.push({ tok, key: `10032020song%3a${t.id}`, uri: `x-sonos-http:song%3a${t.id}.mp4?sid=204&flags=${fl}&sn=${acc.sn}`, cls: 'object.item.audioItem.musicTrack' }));
  });
  // "+": spilles som det næste i køen. Spiller højttaleren ikke fra køen (radio, podcast) eller er den stoppet, startes nummeret i stedet
  let pos = 0;
  if (add) {
    const [ti, pi, mi] = await Promise.all([soap(ip, AVT, 'GetTransportInfo', { InstanceID: 0 }).catch(() => ''), soap(ip, AVT, 'GetPositionInfo', { InstanceID: 0 }).catch(() => ''), soap(ip, AVT, 'GetMediaInfo', { InstanceID: 0 }).catch(() => '')]);
    const fromQueue = /^x-rincon-queue:/.test(unesc(xv(mi, 'CurrentURI'))); const playing = /PLAYING|TRANSITIONING|PAUSED/.test(xv(ti, 'CurrentTransportState'));
    const cur = +xv(pi, 'Track') || 0;
    if (!fromQueue || !playing) add = false; else if (typeof add === 'object') pos = Math.max(cur + 1, (add.after || 0) + 1); else pos = add === 'end' ? 0 : cur + 1;
  }
  if (!add) await soap(ip, AVT, 'RemoveAllTracksFromQueue', { InstanceID: 0 }).catch(() => {});
  let ok = false, last = null;
  for (const v of variants) {
    const meta = `<DIDL-Lite xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/" xmlns:r="urn:schemas-rinconnetworks-com:metadata-1-0/" xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/"><item id="${v.key}" parentID="" restricted="true"><dc:title>${xe(t.title)}</dc:title><upnp:class>${v.cls}</upnp:class><desc id="cdudn" nameSpace="urn:schemas-rinconnetworks-com:metadata-1-0/">${xe(v.tok)}</desc></item></DIDL-Lite>`;
    try { await soap(ip, AVT, 'AddURIToQueue', { InstanceID: 0, EnqueuedURI: v.uri, EnqueuedURIMetaData: meta, DesiredFirstTrackNumberEnqueued: add ? pos : 0, EnqueueAsNext: add && add !== 'end' && typeof add !== 'object' ? 1 : 0 }); ok = true; break; }
    catch (e) { last = e; }
  }
  if (!ok) { try { localStorage.removeItem(AM_KEY); } catch (e) { /* */ } throw new Error('Sonos ville ikke spille nummeret' + (last && /804/.test(last.message) ? ' (Apple Music svarer ikke på jeres konto)' : '')); }
  if (!add) {
    await soap(ip, AVT, 'SetAVTransportURI', { InstanceID: 0, CurrentURI: `x-rincon-queue:${g.coordinatorId}#0`, CurrentURIMetaData: '' });
    await wait(300); await soap(ip, AVT, 'Seek', { InstanceID: 0, Unit: 'TRACK_NR', Target: 1 }).catch(() => {});
    await soap(ip, AVT, 'Play', { InstanceID: 0, Speed: 1 });
    // Tjek efter et par sekunder, om højttaleren faktisk spiller – ellers vis, hvad den svarer (til fejlfinding)
    await wait(3500);
    const [ti, pi, mi] = await Promise.all([soap(ip, AVT, 'GetTransportInfo', { InstanceID: 0 }), soap(ip, AVT, 'GetPositionInfo', { InstanceID: 0 }), soap(ip, AVT, 'GetMediaInfo', { InstanceID: 0 }).catch(() => '')]);
    const st = xv(ti, 'CurrentTransportState'), stat = xv(ti, 'CurrentTransportStatus');
    if (!/PLAYING|TRANSITIONING/.test(st)) {
      const tu = unesc(xv(pi, 'TrackURI')).slice(0, 70), cu = unesc(xv(mi, 'CurrentURI')).slice(0, 50);
      throw new Error(`Højttaleren spiller ikke: ${st} · ${stat} · spor ${xv(pi, 'Track')} · ${tu || '–'} · ${cu || '–'} · ${ip}`);
    }
  }
  justChanged(); state.meta = null; if (typeof add === 'object' && add) return { pos }; return add === 'end' ? 'end' : add ? 'next' : 'play';
}
export async function searchApple(q) {
  const u = (e, n) => 'https://itunes.apple.com/search?' + new URLSearchParams({ term: q, media: 'music', entity: e, limit: String(n), country: 'dk' });
  const [a, b] = await Promise.all([fetch(u('song', 30)).then((r) => r.json()), fetch(u('album', 10)).then((r) => r.json()).catch(() => ({}))]);
  const big = (x) => String(x || '').replace(/\/\d+x\d+bb\./, '/300x300bb.');
  return { songs: (a.results || []).filter((x) => x.trackId).map((x) => ({ id: x.trackId, title: x.trackName, artist: x.artistName, albumName: x.collectionName, img: big(x.artworkUrl100), ms: x.trackTimeMillis || 0 })),
    albums: (b.results || []).filter((x) => x.collectionId).map((x) => ({ album: x.collectionId, title: x.collectionName, artist: x.artistName, img: big(x.artworkUrl100), n: x.trackCount || 0 })) };
}

// ---------- Radio: søg i TuneIn og spil stationen direkte på højttaleren (kun vægskærmen) ----------
export async function searchRadio(q) { const j = await (await workerFetch('/radio/search?q=' + encodeURIComponent(q))).json(); return j.results || []; }
export async function playRadio(st) {
  const g = currentGroup(); const ip = locIp(); if (!g || !ip) throw new Error('Kun på vægskærmen');
  const n = st.id.slice(1); const tries = [];
  // 1) TuneIn gennem Sonos (navn, logo og program vises som ved en favorit)
  tries.push({ uri: `x-sonosapi-stream:s${n}?sid=254&flags=8224&sn=0`, meta: `<DIDL-Lite xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/" xmlns:r="urn:schemas-rinconnetworks-com:metadata-1-0/" xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/"><item id="F00092020s${n}" parentID="L" restricted="true"><dc:title>${xe(st.name)}</dc:title><upnp:class>object.item.audioItem.audioBroadcast</upnp:class><desc id="cdudn" nameSpace="urn:schemas-rinconnetworks-com:metadata-1-0/">SA_RINCON65031_</desc></item></DIDL-Lite>` });
  let last = null;
  for (let i = 0; i < 2; i++) {
    let t = tries[i];
    if (!t) { // 2) Reserve: stationens egen stream direkte
      try { const j = await (await workerFetch('/radio/stream?id=' + st.id)).json(); if (!j.url) break; t = { uri: 'x-rincon-mp3radio://' + j.url.replace(/^https?:\/\//, ''), meta: `<DIDL-Lite xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/" xmlns:r="urn:schemas-rinconnetworks-com:metadata-1-0/" xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/"><item id="R:0/0/0" parentID="R:0/0" restricted="true"><dc:title>${xe(st.name)}</dc:title><upnp:class>object.item.audioItem.audioBroadcast</upnp:class><desc id="cdudn" nameSpace="urn:schemas-rinconnetworks-com:metadata-1-0/">SA_RINCON65031_</desc></item></DIDL-Lite>` }; } catch (e) { break; }
    }
    try {
      await soap(ip, AVT, 'SetAVTransportURI', { InstanceID: 0, CurrentURI: t.uri, CurrentURIMetaData: t.meta });
      await soap(ip, AVT, 'Play', { InstanceID: 0, Speed: 1 });
      await wait(3500);
      const st2 = xv(await soap(ip, AVT, 'GetTransportInfo', { InstanceID: 0 }), 'CurrentTransportState');
      if (/PLAYING|TRANSITIONING/.test(st2)) { justChanged(); state.meta = null; return; }
      last = new Error('Højttaleren spiller ikke stationen (' + st2 + ')');
    } catch (e) { last = e; }
  }
  throw last || new Error('Stationen kunne ikke spilles');
}

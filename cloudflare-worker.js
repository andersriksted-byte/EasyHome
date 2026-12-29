// easyHome – Cloudflare Worker
// 1) /proxy?url=…  henter RSS-feeds og iCal-kalendere for dashboardet (kun fra godkendte domæner)
// 2) /sonos/…      logger ind hos Sonos og videresender styring til Sonos Control API
//
// Variabler (Settings → Variables and Secrets):
//   DASH_KEY             (secret) – lang tilfældig tekst; bruges til at underskrive familie-login (og som reservenøgle)
//   APP_ORIGIN           – fx https://andersriksted-byte.github.io  (hvor dashboardet ligger)
//   SONOS_CLIENT_ID      – "Key" fra Sonos developer-portalen
//   SONOS_CLIENT_SECRET  (secret) – "Secret" fra Sonos developer-portalen
//   SOMFY_USER, SOMFY_PASSWORD (secrets) – login til Somfy-appen (TaHoma), bruges til at styre screens m.m.
//   TOMTOM_KEY (secret, valgfri) – giver køretid med trafik til "Næste i kalenderen". Uden den bruges OpenStreetMap uden trafik.
//   ELOVERBLIK_TOKEN (secret, valgfri) – token fra eloverblik.dk (Min profil → Datadeling) til elforbrug og nettariffer
//   EXTRA_HOSTS          – valgfrit: ekstra domæner til egne RSS-feeds, adskilt af komma
// KV-binding: DASH_KV (Storage & Databases → KV → opret "easyhome" → bind som DASH_KV)

const ALLOWED_HOSTS = [
  'www.dr.dk', 'dr.dk', 'feeds.services.tv2.dk', 'nyheder.tv2.dk',
  'newsletter-proxy.aws.jyllands-posten.dk', 'rss-feed-api.aws.jyllands-posten.dk',
  'politiken.dk', 'www.berlingske.dk', 'berlingske.dk', 'ekstrabladet.dk',
  'calendar.google.com', 'icloud.com', 'outlook.office365.com', 'outlook.live.com', 'outlook.office.com',
  'ical.dbu.dk' // DBU KampKlar: holdets kampe og træninger (Eksporter kalender på mit.dbu.dk)
];
const SONOS_AUTH = 'https://api.sonos.com/login/v3/oauth';
const SONOS_API = 'https://api.ws.sonos.com/control/api/v1';

/* ---------- Familiens billeder (gemmes i KV: ph:<id> = billede i skærmstørrelse med metadata, pt:<id> = miniature) ---------- */
const PH_LIST = 'https://easyhome.invalid/photos/list';
// Listen huskes også i hukommelsen (Cache API virker ikke på workers.dev) – KV-lister er begrænsede pr. dag
let PH_MEM = { at: 0, list: null };
async function photosList(env) {
  if (PH_MEM.list && Date.now() - PH_MEM.at < 5 * 60000) return PH_MEM.list;
  try { const c = await caches.default.match(PH_LIST); if (c) { PH_MEM = { at: Date.now(), list: await c.json() }; return PH_MEM.list; } } catch (e) { /* ingen cache */ }
  const out = []; let cursor;
  do { const r = await env.DASH_KV.list({ prefix: 'ph:', cursor }); r.keys.forEach((k) => out.push({ id: k.name.slice(3), ...(k.metadata || {}) })); cursor = r.list_complete ? null : r.cursor; } while (cursor);
  out.sort((a, b) => (b.at || 0) - (a.at || 0));
  PH_MEM = { at: Date.now(), list: out };
  try { await caches.default.put(PH_LIST, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=300' } })); } catch (e) { /* ignorer */ }
  return out;
}
// Delte album i det nye format (CloudKit): resolve giver zone, server og en anonym adgangsnøgle (ca. 20 min), query lister billederne
async function icloudCK(token) {
  const C = 'com.apple.photos.cloud'; const H = { Origin: 'https://photos.icloud.com', Referer: 'https://photos.icloud.com/', 'Content-Type': 'text/plain' };
  const post = async (url, body) => { const r = await fetch(url, { method: 'POST', headers: H, body: JSON.stringify(body) }); if (!r.ok) throw new Error('iCloud svarede ' + r.status); return r.json(); };
  const rs = await post(`https://ckdatabasews.icloud.com/database/1/${C}/production/public/records/resolve?remapEnums=true&sharing_url_key=${encodeURIComponent(token)}`, { shortGUIDs: [{ value: token }] });
  const res = (rs.results || [])[0];
  if (!res || !res.anonymousPublicAccess) throw new Error('Albummet er ikke offentligt eller findes ikke længere');
  const acc = res.anonymousPublicAccess; const part = String(acc.databasePartition || '').replace(':443', '');
  if (!/^https:\/\/[a-z0-9.-]+\.icloud\.com$/.test(part)) throw new Error('Ukendt iCloud-server');
  const name = (((res.share || {}).fields || {})['cloudkit.title'] || {}).value || 'iCloud-album';
  const q = `${part}/database/1/${C}/production/shared/records/query?remapEnums=true&sharing_url_key=${encodeURIComponent(token)}&publicAccessAuthToken=${encodeURIComponent(acc.token)}`;
  const recs = []; let marker = null;
  for (let i = 0; i < 30; i++) {
    const body = { query: { recordType: 'CPLAssetAndMasterByAssetDateWithoutHiddenOrDeleted', filterBy: [{ fieldName: 'startRank', comparator: 'EQUALS', fieldValue: { type: 'INT64', value: 0 } }, { fieldName: 'direction', comparator: 'EQUALS', fieldValue: { type: 'STRING', value: 'ASCENDING' } }] }, zoneID: res.zoneID, resultsLimit: 200 };
    if (marker) body.continuationMarker = marker;
    const d = await post(q, body); recs.push(...(d.records || [])); marker = d.continuationMarker; if (!marker) break;
  }
  const f = (r, k) => (((r || {}).fields || {})[k] || {}).value;
  const masters = Object.fromEntries(recs.filter((r) => r.recordType === 'CPLMaster').map((r) => [r.recordName, r]));
  const VIDEO = /quicktime|mpeg-4|movie|avi/;
  const photos = [];
  for (const a of recs) {
    if (a.recordType !== 'CPLAsset' || a.deleted) continue;
    const m = masters[(f(a, 'masterRef') || {}).recordName]; if (!m) continue;
    // Video: den mellemstore udgave (passer til skærmene) + et stillbillede som forside
    if (VIDEO.test(f(m, 'itemType') || '')) {
      let vv = null; for (const [o, k] of [[a, 'resVidMedRes'], [m, 'resVidMedRes'], [a, 'resVidSmallRes'], [m, 'resVidSmallRes'], [a, 'resVidFullRes'], [m, 'resVidFullRes']]) { const v = f(o, k); if (v && v.downloadURL) { vv = v; break; } }
      if (!vv) continue;
      const pj = f(a, 'resJPEGMedRes') || f(m, 'resJPEGMedRes') || f(a, 'resJPEGThumbRes') || f(m, 'resJPEGThumbRes');
      photos.push({ id: 'ck' + a.recordName.replace(/[^A-Za-z0-9]/g, '').slice(0, 30), video: true, url: vv.downloadURL.replace('${f}', 'video.mp4'), poster: pj && pj.downloadURL ? pj.downloadURL.replace('${f}', 'image.jpg') : '', w: +f(m, 'resOriginalWidth') || 0, h: +f(m, 'resOriginalHeight') || 0, at: f(a, 'assetDate') || f(m, 'originalCreationDate') || 0 });
      continue;
    }
    // Skærmstørrelse (ca. 2048 px, med ejerens redigeringer) foretrækkes – ellers den fulde størrelse
    let r = null; for (const [o, k] of [[a, 'resJPEGMedRes'], [m, 'resJPEGMedRes'], [a, 'resJPEGFullRes'], [m, 'resOriginalRes']]) { const v = f(o, k); if (v && v.downloadURL) { r = { v, o, k }; break; } }
    if (!r) continue;
    const w = f(r.o, r.k.replace('res', 'res').replace(/Res$/, 'Width')) || f(m, 'resOriginalWidth') || 0; const h = f(r.o, r.k.replace(/Res$/, 'Height')) || f(m, 'resOriginalHeight') || 0;
    photos.push({ id: 'ck' + a.recordName.replace(/[^A-Za-z0-9]/g, '').slice(0, 30), url: r.v.downloadURL.replace('${f}', 'image'), w: +w || 0, h: +h || 0, at: f(a, 'assetDate') || f(m, 'originalCreationDate') || 0 });
  }
  return { name, owner: '', photos };
}
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
async function icloudAlbum(token) {
  const b62 = (x) => [...x].reduce((n, ch) => n * 62 + B62.indexOf(ch), 0);
  const part = token[0] === 'A' ? b62(token[1]) : b62(token.slice(1, 3));
  let host = `p${String(part).padStart(2, '0')}-sharedstreams.icloud.com`;
  const post = async (what, body) => {
    for (let i = 0; i < 3; i++) {
      const r = await fetch(`https://${host}/${token}/sharedstreams/${what}`, { method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: 'https://www.icloud.com' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      // Albummet ligger på en anden server: Apple fortæller hvilken
      if (r.status === 330 || j['X-Apple-MMe-Host']) { const h = j['X-Apple-MMe-Host']; if (h && /^[a-z0-9.-]+\.icloud\.com$/.test(h)) { host = h; continue; } }
      if (!r.ok) throw new Error(r.status === 404 ? 'Albummet findes ikke eller er ikke offentligt' : 'iCloud svarede ' + r.status);
      return j;
    }
    throw new Error('iCloud svarede ikke');
  };
  const st = await post('webstream', { streamCtag: null });
  const vids = (st.photos || []).filter((p) => p.mediaAssetType === 'video' && p.derivatives);
  const photos = (st.photos || []).filter((p) => p.mediaAssetType !== 'video' && p.derivatives);
  // Vælg den største udgave op til ca. 2560 px (passer til skærmene uden at være unødigt tung)
  const pick = photos.map((p) => { const ds = Object.values(p.derivatives).filter((d) => d.checksum && +d.width); ds.sort((a, b) => +b.width - +a.width); const d = ds.find((x) => Math.max(+x.width, +x.height) <= 2600) || ds[ds.length - 1]; return d ? { p, d } : null; }).filter(Boolean);
  // Videoer: 720p (eller 360p) og forsidebilledet
  const vpick = vids.map((p) => { const D = p.derivatives; const v = D['720p'] || D['360p'] || Object.entries(D).filter(([k, d]) => k !== 'PosterFrame' && d.checksum).map(([, d]) => d)[0]; return v && v.checksum ? { p, v, pf: D.PosterFrame } : null; }).filter(Boolean);
  const urls = {};
  const all = [...pick.map((x) => x.p.photoGuid), ...vpick.map((x) => x.p.photoGuid)];
  for (let i = 0; i < all.length; i += 100) {
    const a = await post('webasseturls', { photoGuids: all.slice(i, i + 100) });
    Object.entries(a.items || {}).forEach(([ck, it]) => { urls[ck] = `https://${it.url_location}${it.url_path}`; });
  }
  return { name: st.streamName || 'iCloud-album', owner: [st.userFirstName, st.userLastName].filter(Boolean).join(' '),
    photos: [...pick.filter((x) => urls[x.d.checksum]).map((x) => ({ id: 'ic' + x.p.photoGuid.replace(/[^A-Za-z0-9]/g, '').slice(0, 30), url: urls[x.d.checksum], w: +x.d.width, h: +x.d.height, at: Date.parse(x.p.dateCreated || '') || 0 })),
      ...vpick.filter((x) => urls[x.v.checksum]).map((x) => ({ id: 'ic' + x.p.photoGuid.replace(/[^A-Za-z0-9]/g, '').slice(0, 30), video: true, url: urls[x.v.checksum], poster: x.pf && urls[x.pf.checksum] ? urls[x.pf.checksum] : '', w: +x.v.width || 0, h: +x.v.height || 0, at: Date.parse(x.p.dateCreated || '') || 0 }))] };
}
const photosDirty = () => { PH_MEM = { at: 0, list: null }; return caches.default.delete(PH_LIST).catch(() => {}); };
// Baren: bartenderens billede og video – private filer, som kun familiens skærme kan hente (ligger i KV, ikke i den offentlige kode)
const MEDIA_T = { 'bar-logo': ['image/jpeg', 'image/png', 'image/webp'], 'bar-photo': ['image/jpeg', 'image/png', 'image/webp'], 'bar-back': ['image/jpeg', 'image/png', 'image/webp'], 'bar-cab': ['image/jpeg', 'image/png', 'image/webp'], 'bar-b100': ['image/png', 'image/webp', 'image/jpeg'], 'bar-b75': ['image/png', 'image/webp', 'image/jpeg'], 'bar-b50': ['image/png', 'image/webp', 'image/jpeg'], 'bar-b25': ['image/png', 'image/webp', 'image/jpeg'], 'bar-b0': ['image/png', 'image/webp', 'image/jpeg'], 'bar-video': ['video/mp4', 'video/webm', 'video/quicktime'] };
async function media(req, env, path) {
  const m = /^\/media\/(bar-logo|bar-photo|bar-back|bar-cab|bar-video|bar-b100|bar-b75|bar-b50|bar-b25|bar-b0|bar-t-[a-z0-9_]{1,48})$/.exec(path); if (!m) return json(env, { error: 'Ukendt' }, 404);
  const name = m[1]; const key = 'media:' + name; const u = new URL(req.url);
  if (req.method === 'POST' && u.searchParams.get('del')) { await env.DASH_KV.delete(key); return json(env, { ok: true }); }
  if (req.method === 'POST') {
    const ct = (req.headers.get('Content-Type') || '').split(';')[0].trim();
    if (!(MEDIA_T[name] || ['image/jpeg', 'image/png', 'image/webp']).includes(ct)) return json(env, { error: 'Forkert filtype' }, 400);
    const buf = await req.arrayBuffer();
    if (/^bar-t-/.test(name) && buf.byteLength > 3_000_000) return json(env, { error: 'Billedet er for stort' }, 413); /* typebilleder (flaske/mærke) er små */
    if (!buf.byteLength || buf.byteLength > 24_000_000) return json(env, { error: 'Filen er for stor (højst 24 MB)' }, 413);
    const at = Date.now(); await env.DASH_KV.put(key, buf, { metadata: { ct, at, size: buf.byteLength } });
    return json(env, { ok: true, at, size: buf.byteLength });
  }
  const ck = `https://easyhome.invalid/media/${name}?v=${encodeURIComponent(u.searchParams.get('v') || '')}`;
  try { const c = await caches.default.match(ck); if (c) { const r = new Response(c.body, c); Object.entries(cors(env)).forEach(([k, v]) => r.headers.set(k, v)); return r; } } catch (e) { /* ingen cache */ }
  const r = await env.DASH_KV.getWithMetadata(key, 'arrayBuffer');
  if (!r || !r.value) return json(env, { error: 'Filen findes ikke' }, 404);
  const ct = (r.metadata && r.metadata.ct) || 'application/octet-stream';
  try { await caches.default.put(ck, new Response(r.value, { headers: { 'Content-Type': ct, 'Cache-Control': 'max-age=2592000' } })); } catch (e) { /* ignorer */ }
  return new Response(r.value, { headers: { 'Content-Type': ct, 'Cache-Control': 'private, max-age=2592000, immutable', ...cors(env) } });
}
async function photos(req, env, path) {
  const u = new URL(req.url);
  // Delte iCloud-album (med "Offentligt websted"): listen over billeder og deres adresser hentes her og huskes en time
  if (path === '/photos/icloud') {
    const t = (u.searchParams.get('t') || '').replace(/^.*#/, '').replace(/[;&?].*$/, '');
    if (!/^[A-Za-z0-9_-]{6,80}$/.test(t)) return json(env, { error: 'Ugyldigt album-link' }, 400);
    const ck = 'icloud:' + t; const force = u.searchParams.get('fresh');
    if (!force) { const c = await env.DASH_KV.get(ck, 'json'); if (c && Date.now() - c.at < 15 * 60000) return json(env, c); } // nye billeder i albummet kommer med inden for et kvarter
    // Nye links (photos.icloud.com/shared/album/…) ligger i CloudKit; gamle (#B0…) i sharedstreams
    const ck2 = u.searchParams.get('k') === 'ck' || !/^[AB]/.test(t);
    try { const r = ck2 ? await icloudCK(t) : await icloudAlbum(t); r.at = Date.now(); r.ck = ck2; await env.DASH_KV.put(ck, JSON.stringify(r), { expirationTtl: 7200 }); return json(env, r); }
    catch (e) { const c = await env.DASH_KV.get(ck, 'json'); if (c) return json(env, { ...c, stale: true }); return json(env, { error: e.message }, 502); }
  }
  // ?fresh=1: en anden skærm har lige uploadet – hent listen direkte fra KV
  if (path === '/photos/list') { if (u.searchParams.get('fresh')) await photosDirty(); return json(env, { photos: await photosList(env) }); }
  const img = /^\/photos\/img\/([A-Za-z0-9_-]{8,40})$/.exec(path);
  if (img && req.method === 'GET') {
    const thumb = u.searchParams.get('t') === '1';
    const ck = `https://easyhome.invalid/photos/${thumb ? 't' : 'f'}/${img[1]}`;
    try { const c = await caches.default.match(ck); if (c) { const r = new Response(c.body, c); Object.entries(cors(env)).forEach(([k, v]) => r.headers.set(k, v)); return r; } } catch (e) { /* ingen cache */ }
    const buf = await env.DASH_KV.get((thumb ? 'pt:' : 'ph:') + img[1], 'arrayBuffer');
    if (!buf) return json(env, { error: 'Billedet findes ikke' }, 404);
    try { await caches.default.put(ck, new Response(buf, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=2592000' } })); } catch (e) { /* ignorer */ }
    return new Response(buf, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=2592000, immutable', ...cors(env) } });
  }
  if (path === '/photos/upload' && req.method === 'POST') {
    const id = u.searchParams.get('id') || ''; const kind = u.searchParams.get('kind');
    if (!/^[A-Za-z0-9_-]{8,40}$/.test(id) || !['full', 'thumb'].includes(kind)) return json(env, { error: 'Ugyldigt billede' }, 400);
    if (!/^image\/jpeg/.test(req.headers.get('Content-Type') || '')) return json(env, { error: 'Kun JPEG' }, 400);
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > (kind === 'full' ? 4_000_000 : 300_000)) return json(env, { error: 'Billedet er for stort' }, 413);
    if (kind === 'thumb') { await env.DASH_KV.put('pt:' + id, buf); return json(env, { ok: true }); }
    const n = (k, max) => Math.max(0, Math.min(max, parseInt(u.searchParams.get(k) || '0', 10) || 0));
    const meta = { at: Date.now(), w: n('w', 10000), h: n('h', 10000), by: String(u.searchParams.get('by') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40), taken: n('taken', 4102444800000) };
    await env.DASH_KV.put('ph:' + id, buf, { metadata: meta });
    await photosDirty();
    return json(env, { ok: true, photo: { id, ...meta } });
  }
  // Skift ejer (profil) på et uploadet billede
  if (path === '/photos/owner' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); const id = String(b.id || ''); const by = String(b.by || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return json(env, { error: 'Ugyldigt billede' }, 400);
    const r = await env.DASH_KV.getWithMetadata('ph:' + id, 'arrayBuffer');
    if (!r || !r.value) return json(env, { error: 'Billedet findes ikke' }, 404);
    await env.DASH_KV.put('ph:' + id, r.value, { metadata: { ...(r.metadata || {}), by } }); await photosDirty();
    return json(env, { ok: true });
  }
  if (path === '/photos/delete' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); const id = String(b.id || '');
    if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return json(env, { error: 'Ugyldigt billede' }, 400);
    await env.DASH_KV.delete('ph:' + id); await env.DASH_KV.delete('pt:' + id); await photosDirty();
    await Promise.all(['t', 'f'].map((x) => caches.default.delete(`https://easyhome.invalid/photos/${x}/${id}`).catch(() => {})));
    return json(env, { ok: true });
  }
  return json(env, { error: 'Ukendt' }, 404);
}

function cors(env) {
  return {
    'Access-Control-Allow-Origin': env.APP_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Dash-Key',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}
const json = (env, obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(env) } });

// Sport: ESPN's kampdetaljer skåret ned til det, skærmen viser (mål, kort, statistik, opstillinger, stadion)
const athName = (a) => (a ? { displayName: a.displayName || a.fullName || '', shortName: a.shortName || '' } : null);
const subbed = (v) => v === true || !!(v && v.didSub);
function slimPlay(e) {
  return { type: e.type ? { type: e.type.type || '', text: e.type.text || '' } : null, clock: e.clock ? { displayValue: e.clock.displayValue || '' } : null,
    addedClock: e.addedClock ? { displayValue: e.addedClock.displayValue || '' } : null, team: e.team ? { id: String(e.team.id || '') } : null,
    participants: (e.participants || []).map((p) => ({ athlete: athName(p.athlete) })), athletesInvolved: (e.athletesInvolved || []).map((a) => athName(a)),
    text: e.text || '', shortText: e.shortText || '', scoringPlay: !!e.scoringPlay, penaltyKick: !!e.penaltyKick, ownGoal: !!e.ownGoal,
    redCard: !!e.redCard, yellowCard: !!e.yellowCard, shootout: !!e.shootout, period: e.period ? e.period.number || e.period : null };
}
function slimSummary(j) {
  const hc = ((j.header || {}).competitions || [])[0] || {};
  const g = j.gameInfo || {};
  return {
    header: { league: j.header && j.header.league ? { name: j.header.league.name || '' } : null,
      competitions: [{ date: hc.date, status: hc.status, details: (hc.details || []).map(slimPlay),
        competitors: (hc.competitors || []).map((c) => ({ id: c.id, homeAway: c.homeAway, score: c.score, winner: c.winner, shootoutScore: c.shootoutScore, linescores: c.linescores,
          record: (c.record || [])[0] ? c.record[0].summary || c.record[0].displayValue || '' : '',
          team: c.team ? { id: c.team.id, displayName: c.team.displayName, shortDisplayName: c.team.shortDisplayName, abbreviation: c.team.abbreviation, logo: (c.team.logos && c.team.logos[0] && c.team.logos[0].href) || c.team.logo || '' } : null })) }] },
    keyEvents: (j.keyEvents || []).map(slimPlay),
    boxscore: { teams: ((j.boxscore || {}).teams || []).map((t) => ({ homeAway: t.homeAway, team: { id: String((t.team || {}).id || '') }, statistics: (t.statistics || []).map((s) => ({ name: s.name, label: s.label, displayValue: s.displayValue })) })) },
    rosters: (j.rosters || []).map((r) => ({ homeAway: r.homeAway, team: { id: String((r.team || {}).id || '') }, formation: r.formation || '',
      roster: (r.roster || []).map((p) => ({ starter: !!p.starter, jersey: p.jersey || '', athlete: athName(p.athlete), position: p.position ? { abbreviation: p.position.abbreviation || '' } : null, subbedIn: subbed(p.subbedIn), subbedOut: subbed(p.subbedOut), formationPlace: p.formationPlace || '' })) })),
    gameInfo: { venue: g.venue ? { fullName: g.venue.fullName || '', city: (g.venue.address || {}).city || '' } : null, attendance: g.attendance || 0,
      officials: (g.officials || []).map((o) => ({ displayName: o.displayName || o.fullName || '', position: o.position ? o.position.displayName || '' : '' })) }
  };
}
// Golf: stillingen uden hul-for-hul-data (top 40)
function slimGolf(j) {
  return { events: (j.events || []).map((e) => { const c = (e.competitions || [])[0] || {};
    return { id: e.id, name: e.name, shortName: e.shortName, date: e.date, endDate: e.endDate, status: e.status || c.status || null,
      competitions: [{ status: c.status || null, competitors: (c.competitors || []).slice().sort((a, b) => (a.order || 999) - (b.order || 999)).slice(0, 40).map((p) => ({ order: p.order, score: typeof p.score === 'object' ? (p.score || {}).displayValue : p.score,
        athlete: p.athlete ? { displayName: p.athlete.displayName, shortName: p.athlete.shortName, flag: p.athlete.flag ? { href: p.athlete.flag.href } : null } : null,
        status: p.status ? { position: p.status.position ? { displayName: p.status.position.displayName } : null, thru: p.status.thru, displayValue: p.status.displayValue } : null,
        linescores: (p.linescores || []).map((l) => ({ period: l.period, value: l.value, displayValue: l.displayValue })) })) }] }; }) };
}

function hostAllowed(host, env) {
  const extra = (env.EXTRA_HOSTS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return ALLOWED_HOSTS.concat(extra).some((h) => host === h || host.endsWith('.' + h));
}

function keyOk(req, env) {
  const k = req.headers.get('X-Dash-Key') || '';
  if (!env.DASH_KEY || k.length !== env.DASH_KEY.length) return false;
  let diff = 0;
  for (let i = 0; i < k.length; i++) diff |= k.charCodeAt(i) ^ env.DASH_KEY.charCodeAt(i);
  return diff === 0;
}

/* ---------- Familie-login ----------
   Familien logger ind med familienavn + fælles kode. Skærmen får et underskrevet adgangsbevis (token),
   som bruges i stedet for DASH_KEY. "Log alle skærme ud" gør alle udstedte beviser ugyldige. */
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function hmac(env, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(env.DASH_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(text)));
}
async function hashCode(code, saltHex) {
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, k, 256));
}
const norm = (t) => String(t || '').trim().toLowerCase().replace(/^familien\s+/, '');
let epochCache = { v: null, at: 0 };
async function authEpoch(env) {
  if (epochCache.v !== null && Date.now() - epochCache.at < 60000) return epochCache.v;
  const v = env.DASH_KV ? (await env.DASH_KV.get('auth_epoch')) || '1' : '1';
  epochCache = { v, at: Date.now() };
  return v;
}
async function makeToken(env, device, who = {}) {
  const payload = b64u(enc.encode(JSON.stringify({ e: await authEpoch(env), t: Date.now(), d: String(device || '').slice(0, 40), ...who })));
  return 't1.' + payload + '.' + (await hmac(env, payload));
}
async function authOk(req, env) {
  if (keyOk(req, env)) return true;
  const k = req.headers.get('X-Dash-Key') || '';
  const m = /^t1\.([A-Za-z0-9_-]+)\.([0-9a-f]{64})$/.exec(k);
  if (!m || !env.DASH_KEY) return false;
  if ((await hmac(env, m[1])) !== m[2]) return false;
  let p; try { p = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { return false; }
  // Kan lageret ikke læses lige nu (fx dagens kvote er brugt), godtages et korrekt underskrevet bevis – så skærme ikke logges ud ved en fejl
  let ep; try { ep = await authEpoch(env); } catch (e) { return true; }
  return String(p.e) === String(ep);
}
// Hvem står på beviset? (bruger-id og rolle for personlige logins; tomt for fælles skærme)
function tokenWho(req) {
  const m = /^t1\.([A-Za-z0-9_-]+)\./.exec(req.headers.get('X-Dash-Key') || ''); if (!m) return {};
  try { const p = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); return { u: p.u || '', r: p.r || '', p: p.p || '' }; } catch (e) { return {}; }
}
/* ---------- Login med Firebase (samme konti og familie som Madro) ---------- */
const FB_PROJECT = 'madro-d166f';
let FB_KEYS = { keys: null, at: 0 };
const b64uDec = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
async function fbVerify(idToken) {
  const [h, pl, sig] = String(idToken || '').split('.'); if (!sig) throw new Error('Ugyldigt login');
  const head = JSON.parse(new TextDecoder().decode(b64uDec(h))); const p = JSON.parse(new TextDecoder().decode(b64uDec(pl)));
  if (head.alg !== 'RS256') throw new Error('Ugyldigt login');
  if (!FB_KEYS.keys || Date.now() - FB_KEYS.at > 3600000) { const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); FB_KEYS = { keys: (await r.json()).keys || [], at: Date.now() }; }
  const jwk = FB_KEYS.keys.find((k) => k.kid === head.kid); if (!jwk) throw new Error('Login-nøglen er ukendt – prøv igen');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64uDec(sig), new TextEncoder().encode(h + '.' + pl));
  const now = Date.now() / 1000;
  if (!ok || p.aud !== FB_PROJECT || p.iss !== 'https://securetoken.google.com/' + FB_PROJECT || !p.sub || p.exp < now || p.iat > now + 300) throw new Error('Login kunne ikke bekræftes');
  return p;
}
async function fbDoc(idToken, path) {
  const r = await fetch('https://firestore.googleapis.com/v1/projects/' + FB_PROJECT + '/databases/(default)/documents/' + path, { headers: { Authorization: 'Bearer ' + idToken } });
  if (r.status === 404) return null; if (!r.ok) throw new Error('Familien kunne ikke læses (' + r.status + ')');
  return (await r.json()).fields || {};
}
async function auth(req, env, path) {
  if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
  if (path === '/auth/info') return json(env, { configured: !!(await env.DASH_KV.get('auth_family')), firebase: !!(await env.DASH_KV.get('auth_fb_fid')) });
  if (path === '/auth/fb' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    try {
      const p = await fbVerify(body.idToken); const uid = p.sub;
      const u = await fbDoc(body.idToken, 'users/' + uid); const fid = u && u.familyId && u.familyId.stringValue;
      if (!fid) return json(env, { error: 'nofamily' }, 403);
      const fam = await fbDoc(body.idToken, 'families/' + fid);
      const mem = (((((fam || {}).members || {}).mapValue || {}).fields || {})[uid] || {}).mapValue;
      if (!mem) return json(env, { error: 'Du er ikke med i familien.' }, 403);
      const role = ((mem.fields || {}).role || {}).stringValue || 'member'; const pid = ((mem.fields || {}).personId || {}).stringValue || '';
      const bound = await env.DASH_KV.get('auth_fb_fid');
      if (!bound) { if (role !== 'admin') return json(env, { error: 'Familiens administrator skal logge ind først.' }, 403); await env.DASH_KV.put('auth_fb_fid', fid); }
      else if (bound !== fid) return json(env, { error: 'Din konto hører til en anden familie.' }, 403);
      const name = ((fam.name || {}).stringValue) || '';
      return json(env, { token: await makeToken(env, body.device, { u: uid, r: role, p: pid }), family: name, fid, role, personId: pid, name: ((mem.fields || {}).name || {}).stringValue || '' });
    } catch (e) { return json(env, { error: e.message }, 401); }
  }
  if (path === '/auth/login' && req.method === 'POST') {
    if (await env.DASH_KV.get('auth_fb_fid')) return json(env, { error: 'Log ind med din mail i stedet.' }, 409);
    const ip = req.headers.get('CF-Connecting-IP') || 'x';
    const fails = +(await env.DASH_KV.get('auth_fail_' + ip)) || 0;
    if (fails >= 8) return json(env, { error: 'For mange forsøg. Vent 15 minutter, og prøv igen.' }, 429);
    const body = await req.json().catch(() => ({}));
    const saved = JSON.parse((await env.DASH_KV.get('auth_family')) || 'null');
    if (!saved) return json(env, { error: 'Familiekoden er ikke oprettet endnu.' }, 409);
    const ok = norm(body.family) === norm(saved.family) && (await hashCode(String(body.code || ''), saved.salt)) === saved.hash;
    if (!ok) {
      await env.DASH_KV.put('auth_fail_' + ip, String(fails + 1), { expirationTtl: 900 });
      return json(env, { error: 'Forkert familienavn eller kode.' }, 401);
    }
    return json(env, { token: await makeToken(env, body.device), family: saved.family });
  }
  // Ny skærm via QR-kode: en logget-ind skærm laver en engangskode (5 min), som den nye skærm bytter til sit eget login
  if (path === '/auth/pair/claim' && req.method === 'POST') {
    const ip = req.headers.get('CF-Connecting-IP') || 'x';
    const fails = +(await env.DASH_KV.get('auth_fail_' + ip)) || 0;
    if (fails >= 8) return json(env, { error: 'For mange forsøg. Vent 15 minutter, og prøv igen.' }, 429);
    const body = await req.json().catch(() => ({}));
    const code = String(body.code || '').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 16);
    const hit = code && (await env.DASH_KV.get('pair_' + code));
    if (!hit) { await env.DASH_KV.put('auth_fail_' + ip, String(fails + 1), { expirationTtl: 900 }); return json(env, { error: 'QR-koden er udløbet eller allerede brugt. Lav en ny på den anden skærm.' }, 401); }
    await env.DASH_KV.delete('pair_' + code);
    const saved = JSON.parse((await env.DASH_KV.get('auth_family')) || 'null');
    return json(env, { token: await makeToken(env, body.device || 'ny skærm'), family: saved && saved.family });
  }
  if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401);
  if (path === '/auth/pair' && req.method === 'POST') {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint8Array(12));
    const code = [...r].map((b) => A[b % A.length]).join('');
    await env.DASH_KV.put('pair_' + code, '1', { expirationTtl: 300 });
    return json(env, { code, expires: Date.now() + 300000 });
  }
  if (path === '/auth/setup' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const family = String(body.family || '').trim().slice(0, 60);
    const code = String(body.code || '');
    if (!family) return json(env, { error: 'Skriv familiens navn.' }, 400);
    if (code.length < 6) return json(env, { error: 'Koden skal være mindst 6 tegn.' }, 400);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await env.DASH_KV.put('auth_family', JSON.stringify({ family, salt, hash: await hashCode(code, salt), at: Date.now() }));
    return json(env, { ok: true });
  }
  if (path === '/auth/logout-all' && req.method === 'POST') {
    const who = tokenWho(req); if (who.u && who.r !== 'admin') return json(env, { error: 'Kun administratoren kan logge alle skærme ud.' }, 403);
    const next = String((+(await authEpoch(env)) || 1) + 1);
    await env.DASH_KV.put('auth_epoch', next);
    epochCache = { v: next, at: Date.now() };
    const w2 = tokenWho(req); return json(env, { ok: true, token: await makeToken(env, 'denne skærm', w2.u ? { u: w2.u, r: w2.r, p: w2.p } : {}) });
  }
  return json(env, { error: 'Ukendt' }, 404);
}

async function proxy(req, env, ctx) {
  const target = new URL(req.url).searchParams.get('url');
  let u;
  try { u = new URL(target); } catch (e) { return json(env, { error: 'Ugyldig adresse' }, 400); }
  if (!/^https?:$/.test(u.protocol)) return json(env, { error: 'Kun http og https' }, 400);
  // Kendte kilder hentes altid. Andre adresser (egne feeds) hentes også, men kun feeds, kalendere og
  // almindelige websider (så easyHome kan finde sidens RSS-link) – og kun for den, der har nøglen.
  const known = hostAllowed(u.hostname, env);
  const cache = caches.default;
  const cacheKey = new Request('https://cache.easyhome/' + encodeURIComponent(u.toString()));
  let res = await cache.match(cacheKey);
  if (!res) {
    // Nogle nyhedssider (fx Fyens Stiftstidende) svarer langsomt eller afviser ukendte programmer – så hentes der som en almindelig browser,
    // med tidsgrænse og ét nyt forsøg
    const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
    const get = (ua) => fetch(u.toString(), { headers: { 'User-Agent': ua, Accept: 'application/rss+xml, application/xml, text/calendar, text/xml, text/html;q=0.9, */*;q=0.8', 'Accept-Language': 'da-DK,da;q=0.9,en;q=0.5' }, redirect: 'follow', signal: AbortSignal.timeout(12000) });
    let up;
    try { up = await get(BROWSER); } catch (e) { up = null; }
    if (!up || !up.ok) { try { up = await get('easyHome/1.0 (privat familie-dashboard)'); } catch (e) { return json(env, { error: 'Kilden svarede ikke i tide' }, 504); } }
    if (!up.ok) return json(env, { error: 'Kilden svarede ' + up.status }, 502);
    const body = await up.text();
    if (body.length > 3000000) return json(env, { error: 'Kilden er for stor' }, 413);
    // Ukendte adresser: kig på indholdet i stedet for filtypen – kalender, feed eller webside (til RSS-søgning)
    const head = body.slice(0, 2000).trimStart().replace(/^\uFEFF/, '');
    if (!known && !(/^BEGIN:VCALENDAR/i.test(head) || head.startsWith('<'))) return json(env, { error: 'Adressen er ikke et nyhedsfeed eller en kalender' }, 415);
    res = new Response(body, { headers: { 'Content-Type': up.headers.get('Content-Type') || 'text/plain; charset=utf-8', 'Cache-Control': 'max-age=300' } });
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
  }
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(cors(env))) out.headers.set(k, v);
  return out;
}

/* ---------- Trafik: Vejdirektoratets offentlige trafikmeldinger (samme data som trafikinfo.dk) ---------- */
const TRAFIK_SRC = 'https://storage.googleapis.com/trafikkort-data/geojson/';
const tStrip = (h) => String(h || '').replace(/<br\s*\/?>/gi, ' · ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
// "13-06-2026 kl. 00:12" → ISO
const tTime = (x) => { const m = /(\d{1,2})-(\d{1,2})-(\d{4})(?:\s*kl\.?\s*(\d{1,2})[:.](\d{2}))?/.exec(String(x || '')); if (!m) return ''; return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}T${(m[4] || '00').padStart(2, '0')}:${m[5] || '00'}:00`; };
function tKind(layer, type, text) {
  const s = `${layer} ${type} ${text}`.toLowerCase();
  if (/accident|uheld|ulykke|færdselsuheld/.test(s)) return 'uheld';
  if (/queue|kø\b|køkørsel|congestion/.test(s)) return 'koe';
  if (/roadblock|spærr|closure|lukket|closed/.test(s)) return 'spaerring';
  if (/roadwork|maintenance|vejarbejde|construction/.test(s)) return 'vejarbejde';
  if (/weather|glat|slippery|ice|sne|snow|wind|vind|fog|tåge|flood|oversvøm/.test(s)) return 'vejr';
  return 'haendelse';
}
// Vejdirektoratets meldinger (fælles for hele landet, gemmes 2 min)
async function trafikVD(ctx) {
  const ck = new Request('https://cache.easyhome/trafik/vd5');
  const hit = await caches.default.match(ck);
  if (hit) return hit.json();
  const get = async (f) => { try { const r = await fetch(TRAFIK_SRC + f + '?t=' + Math.floor(Date.now() / 60000), { signal: AbortSignal.timeout(10000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
  const [ev, ann, ice, slip, winter, wind, iceA, slipA, winterA, windA, windL] = await Promise.all(['big-screen-events.json', 'critical-announcements.json', 'current-ice-snow.point.json', 'current-slippery-road.point.json', 'current-winter-road.point.json', 'current-strong-wind-traffic-announcements.point.json',
    'current-ice-snow.area.json', 'current-slippery-road.area.json', 'current-winter-road.area.json', 'current-strong-wind-traffic-announcements.area.json', 'current-strong-wind-traffic-announcements.line.json'].map(get));
  // Områder/strækninger for vejrmeldinger (samme featureId som punktet) – koordinater afrundes, så svaret er lille
  const rnd = (c) => (Array.isArray(c[0]) ? c.map(rnd) : [Math.round(c[0] * 1e4) / 1e4, Math.round(c[1] * 1e4) / 1e4]);
  const shapes = new Map(); [iceA, slipA, winterA, windA, windL].forEach((fc) => ((fc && fc.features) || []).forEach((f) => { const id = String((f.properties || {}).featureId || ''); if (id && f.geometry && !shapes.has(id)) shapes.set(id, { type: f.geometry.type, coordinates: rnd(f.geometry.coordinates) }); }));
  if (!ev && !ann) return null;
  const items = [];
  const add = (f, layer) => {
    const p = f.properties || {}; const g = f.geometry || {};
    let c = g.coordinates; while (Array.isArray(c) && Array.isArray(c[0])) c = c[Math.floor(c.length / 2)];
    if (!Array.isArray(c) || c.length < 2) return;
    if (String(p.visible) === 'false' || String(p.suspended) === 'true') return;
    const title = tStrip(p.header || p.title); const text = tStrip(p.description);
    // Kun det, der gælder nu: sluttidspunkt i fortiden eller en akut melding uden sluttid, der er over 4 timer gammel, springes over.
    // (Vejdirektoratets fil indeholder ofte meldinger, der er dage gamle.)
    const now = Date.now(); const fromT = Date.parse(tTime(p.beginPeriod) + '+01:00') || Date.parse(p.validFrom || '') || 0; const toT = Date.parse(tTime(p.endPeriod) + '+01:00') || 0;
    if (toT && toT < now) return;
    if (layer !== 'announce' && !layer.startsWith('wx:') && !toT && fromT && now - fromT > 4 * 3600000) return;
    if (layer !== 'announce' && !layer.startsWith('wx:') && fromT && now - fromT > 2 * 86400000) return;
    const wx = layer.startsWith('wx:');
    if (wx) { const lm = Date.parse(p.lastModifiedString || '') || fromT; if (lm && now - lm > 24 * 3600000) return; } // vejrmeldinger: højst et døgn gamle
    const kind = wx ? 'vejr' : tKind(layer, p.TrafficMan2_Type || p.category || '', title + ' ' + text);
    // Kun det, der betyder noget for turen: uheld, kø, spærringer, vejarbejde og vejrforhold (glat føre, sne, vind)
    if (kind === 'haendelse' || (kind === 'vejr' && !wx)) return;
    items.push({ id: 'vd' + String(p.featureId || p.id || items.length), src: 'vd', kind, wx: wx ? layer.slice(3) : '', geo: wx ? shapes.get(String(p.featureId || '')) || null : null, title, text: text.slice(0, 600),
      lon: +c[0], lat: +c[1], from: tTime(p.beginPeriod) || p.validFrom || '', to: tTime(p.endPeriod) || '', kommune: p.kommune || '', future: String(p.future) === 'true' });
  };
  (Array.isArray(ev) ? ev : ev && ev.features ? [ev] : []).forEach((fc) => (fc.features || []).forEach((f) => add(f, fc.layerName || '')));
  ((ann && ann.features) || []).forEach((f) => add(f, 'announce'));
  [[ice, 'glat'], [slip, 'glat'], [winter, 'sne'], [wind, 'vind']].forEach(([fc, k]) => ((fc && fc.features) || []).forEach((f) => add(f, 'wx:' + k)));
  // Samme melding ligger ofte flere gange (fx én pr. kørselsretning eller strækning) – slå dem sammen
  const out = []; const seen = new Map();
  items.forEach((x) => { const k = x.kind + '|' + x.title; const o = seen.get(k); if (o && Math.abs(o.lat - x.lat) < 0.05 && Math.abs(o.lon - x.lon) < 0.08) return; seen.set(k, x); out.push(x); });
  ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=120' } })));
  return out;
}
// TomTom: aktuelle hændelser med forsinkelse (kun når TOMTOM_KEY er sat). Området deles i felter på højst ~90×90 km (TomToms grænse)
const TT_KIND = { 1: 'uheld', 2: 'vejr', 3: 'haendelse', 4: 'vejr', 5: 'vejr', 6: 'koe', 7: 'spaerring', 8: 'spaerring', 9: 'vejarbejde', 10: 'vejr', 11: 'vejr', 14: 'haendelse' };
async function trafikTT(env, ctx, bb) {
  if (!env.TOMTOM_KEY || !bb) return null;
  const [x1, y1, x2, y2] = bb;
  const kmX = (x2 - x1) * 111 * Math.cos(((y1 + y2) / 2) * Math.PI / 180); const kmY = (y2 - y1) * 111;
  const nx = Math.max(1, Math.ceil(kmX / 90)); const ny = Math.max(1, Math.ceil(kmY / 90));
  if (nx * ny > 6) return null; // for stort område – kun Vejdirektoratet
  const fields = '{incidents{type,geometry{type,coordinates},properties{id,iconCategory,magnitudeOfDelay,events{description},startTime,endTime,from,to,length,delay,roadNumbers,lastReportTime}}}';
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) cells.push([x1 + ((x2 - x1) * i) / nx, y1 + ((y2 - y1) * j) / ny, x1 + ((x2 - x1) * (i + 1)) / nx, y1 + ((y2 - y1) * (j + 1)) / ny].map((v) => v.toFixed(4)).join(','));
  const res = await Promise.all(cells.map(async (c) => {
    const ck = new Request('https://cache.easyhome/trafik/tt/' + c);
    const hit = await caches.default.match(ck); if (hit) return hit.json();
    try {
      const r = await fetch(`https://api.tomtom.com/traffic/services/5/incidentDetails?key=${env.TOMTOM_KEY}&bbox=${c}&fields=${encodeURIComponent(fields)}&language=da-DK&timeValidityFilter=present`, { signal: AbortSignal.timeout(10000) });
      const j = r.ok ? await r.json() : { incidents: [] };
      ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(j), { headers: { 'Cache-Control': 'max-age=180' } })));
      return j;
    } catch (e) { return { incidents: [] }; }
  }));
  const seen = new Set(); const out = [];
  res.forEach((j) => (j.incidents || []).forEach((f) => {
    const p = f.properties || {}; if (seen.has(p.id)) return; seen.add(p.id);
    let c = (f.geometry || {}).coordinates; if (Array.isArray(c) && Array.isArray(c[0])) c = c[Math.floor(c.length / 2)];
    if (!Array.isArray(c)) return;
    const kind = TT_KIND[p.iconCategory] || 'haendelse';
    if (kind === 'haendelse') return;
    if (kind === 'vejarbejde' && !(p.delay > 60)) return; // vejarbejde uden forsinkelse kommer fra Vejdirektoratet
    if (kind === 'koe' && (p.magnitudeOfDelay || 0) < 2 && (p.delay || 0) < 120) return; // kun mærkbar kø
    const road = (p.roadNumbers || []).join('/');
    const desc = (p.events || []).map((e) => e.description).filter(Boolean).join(', ');
    out.push({ id: 'tt' + p.id, src: 'tt', kind, wx: kind === 'vejr' ? ({ 2: 'taage', 4: 'regn', 5: 'glat', 10: 'vind', 11: 'vand' }[p.iconCategory] || '') : '', title: [road, p.from && p.to ? `${p.from} → ${p.to}` : p.from || p.to].filter(Boolean).join(' · ') || desc, text: desc,
      lon: +c[0], lat: +c[1], from: p.startTime || '', to: p.endTime || '', seen: p.lastReportTime || '', delay: Math.round((p.delay || 0) / 60), lengthKm: Math.round((p.length || 0) / 100) / 10, kommune: '', future: false });
  }));
  return out;
}
async function trafik(env, ctx, req) {
  const q = new URL(req.url).searchParams;
  const bb = (q.get('bbox') || '').split(',').map(Number);
  const bbox = bb.length === 4 && bb.every(isFinite) && bb[0] < bb[2] && bb[1] < bb[3] ? bb : null;
  const [vd, tt] = await Promise.all([trafikVD(ctx), trafikTT(env, ctx, bbox)]);
  if (!vd && !tt) return json(env, { error: 'Vejdirektoratet svarede ikke' }, 502);
  return new Response(JSON.stringify({ at: new Date().toISOString(), flow: !!env.TOMTOM_KEY, tt: !!tt, items: (vd || []).concat(tt || []) }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(env) } });
}
// Kortfliser: TomTom (baggrundskort dag/nat og trafiklag) – uden nøgle OpenStreetMap som baggrund
async function trafikTile(env, kind, z, x, y) {
  if (z < 3 || z > 18) return new Response(null, { status: 204, headers: cors(env) });
  let url; let ttl = 7 * 86400; const opts = {};
  if (kind === 'flow') {
    if (!env.TOMTOM_KEY) return json(env, { error: 'TOMTOM_KEY mangler' }, 501);
    url = `https://api.tomtom.com/traffic/map/4/tile/flow/relative0/${z}/${x}/${y}.png?key=${env.TOMTOM_KEY}&tileSize=256`; ttl = 120;
  } else if (env.TOMTOM_KEY) {
    url = `https://api.tomtom.com/map/1/tile/basic/${kind === 'night' ? 'night' : 'main'}/${z}/${x}/${y}.png?key=${env.TOMTOM_KEY}&tileSize=256`;
  } else {
    url = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`; opts.headers = { 'User-Agent': 'easyHome/1.0 (privat familie-dashboard)' };
  }
  const up = await fetch(url, { ...opts, cf: { cacheTtl: ttl, cacheEverything: true } });
  if (!up.ok) return new Response(null, { status: 204, headers: cors(env) });
  return new Response(up.body, { headers: { 'Content-Type': up.headers.get('Content-Type') || 'image/png', 'Cache-Control': 'max-age=' + ttl, ...cors(env) } });
}

/* ---------- Holdsport / SportMember (api.holdsport.dk v1, HTTP Basic) ----------
   Login gemmes kun i workeren (KV 'hs_cred') og sendes aldrig tilbage til skærmene.
   Børn (administrerede profiler) kaldes med profilens id som brugernavn og forælderens adgangskode. */
const HS = 'https://api.holdsport.dk';
async function hsGet(cred, user, path, ttl, ctx) {
  const ck = new Request('https://cache.easyhome/hs/' + (cred.v || 0) + '/' + encodeURIComponent(user + path));
  if (ttl) { const hit = await caches.default.match(ck); if (hit) return hit.json(); }
  const r = await fetch(HS + path, { headers: { Authorization: 'Basic ' + btoa(unescape(encodeURIComponent(user + ':' + cred.p))), Accept: 'application/json', 'User-Agent': 'easyHome/1.0 (familie-infoskærm)' }, signal: AbortSignal.timeout(12000) });
  if (r.status === 401) throw Object.assign(new Error('Holdsport afviste login'), { status: 401 });
  if (!r.ok) throw new Error('Holdsport svarede ' + r.status);
  const j = await r.json();
  if (ttl) ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(j), { headers: { 'Cache-Control': 'max-age=' + ttl } })));
  return j;
}
async function holdsport(req, env, ctx, path) {
  if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
  const cred = JSON.parse((await env.DASH_KV.get('hs_cred')) || 'null');
  if (path === '/holdsport/connect' && req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const c = { u: String(b.username || '').trim(), p: String(b.password || ''), v: Date.now() };
    if (!c.u || !c.p) return json(env, { error: 'Skriv brugernavn og adgangskode' }, 400);
    try { const prof = await hsGet(c, c.u, '/v1/profiles', 0, ctx); await env.DASH_KV.put('hs_cred', JSON.stringify(c)); return json(env, { ok: true, profiles: (prof || []).map((x) => ({ id: x.id, name: x.name })) }); }
    catch (e) { return json(env, { error: e.status === 401 ? 'Forkert brugernavn eller adgangskode' : e.message }, e.status === 401 ? 422 : 502); }
  }
  if (path === '/holdsport/disconnect' && req.method === 'POST') { await env.DASH_KV.delete('hs_cred'); return json(env, { ok: true }); }
  if (!cred) return json(env, { connected: false });
  try {
    const profiles = (await hsGet(cred, cred.u, '/v1/profiles', 3600, ctx)) || [];
    const userOf = (pid) => (profiles[0] && String(profiles[0].id) === String(pid) ? cred.u : String(pid));
    if (path === '/holdsport/status') return json(env, { connected: true, profiles: profiles.map((x) => ({ id: x.id, name: x.name })) });
    if (path === '/holdsport/feed') {
      const today = new Date(Date.now() + 3600000).toISOString().slice(0, 10);
      const out = []; const msgs = new Map();
      const txt = (h) => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
      await Promise.all(profiles.map(async (pr) => {
        const user = userOf(pr.id);
        const teams = (await hsGet(cred, user, '/v1/teams', 3600, ctx).catch(() => [])) || [];
        await Promise.all(teams.filter((t) => t.role !== 5).map(async (t) => {
          const acts = (await hsGet(cred, user, `/v1/teams/${t.id}/activities?date=${today}&per_page=40&locale=da`, 240, ctx).catch(() => [])) || [];
          // Beskeder: holdets opslagstavle (noter) og kommentarer på aktiviteterne
          const notes = (await hsGet(cred, user, `/v1/teams/${t.id}/notes`, 600, ctx).catch(() => [])) || [];
          notes.forEach((n) => { const k = 'n' + t.id + '|' + n.created_at + '|' + n.title; if (!msgs.has(k)) msgs.set(k, { key: k, kind: 'note', team: t.name, color: t.primary_color || '', title: String(n.title || '').trim(), text: txt(n.body).slice(0, 2000), by: n.created_by || '', at: n.created_at || '', file: !!n.attachment_path }); });
          acts.forEach((a) => (a.comments || []).forEach((c) => { const k = 'c' + c.id; if (!msgs.has(k)) msgs.set(k, { key: k, kind: 'comment', team: t.name, color: t.primary_color || '', title: String(a.name || '').trim(), actKey: pr.id + ':' + a.id, text: txt(c.comment).slice(0, 1000), by: c.name || '', at: c.created_at || '' }); }));
          acts.forEach((a) => {
            const users = a.activities_users || [];
            const payment = (a.action_method || '').toUpperCase() === 'GET';
            out.push({ key: pr.id + ':' + a.id, pid: pr.id, who: pr.name, team: t.name, color: t.primary_color || '', id: a.id, name: String(a.name || '').trim(), type: a.event_type || '',
              start: a.starttime || '', end: a.endtime || '', place: a.place || '', meet: a.pickup_time || '', meetPlace: a.pickup_place || '', status: a.status || 0,
              actions: payment ? [] : (a.actions || []).map((x) => ({ name: x.activities_user.name, js: x.activities_user.joined_status })), payment,
              attending: users.filter((u) => u.status_code === 1 || u.status_code === 4).length, declined: users.filter((u) => u.status_code === 2).length,
              // Navne: hvem deltager, har meldt afbud, måske, og hvem mangler at svare (Holdsport viser kun de første 20 uden svar)
              people: { yes: users.filter((u) => u.status_code === 1 || u.status_code === 4).map((u) => u.name || '').filter(Boolean).sort((p, q) => p.localeCompare(q, 'da')),
                no: users.filter((u) => u.status_code === 2).map((u) => u.name || '').filter(Boolean).sort((p, q) => p.localeCompare(q, 'da')),
                maybe: users.filter((u) => u.status_code === 3).map((u) => u.name || '').filter(Boolean).sort((p, q) => p.localeCompare(q, 'da')),
                none: (a.no_rsvp || []).map((u) => u.name || '').filter(Boolean) },
              noRsvp: a.no_rsvp_count || 0, max: a.max_attendees && a.max_attendees !== 999 ? a.max_attendees : 0, comment: String(a.comment || '').slice(0, 400) });
          });
        }));
      }));
      // Samme aktivitet for flere profiler (fx to børn på samme hold) vises hver for sig – de svarer hver for sig
      out.sort((x, y) => String(x.start).localeCompare(String(y.start)));
      const messages = [...msgs.values()].sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, 60);
      return json(env, { connected: true, at: new Date().toISOString(), items: out, messages });
    }
    if (path === '/holdsport/answer' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const pr = profiles.find((x) => String(x.id) === String(b.pid)); if (!pr) return json(env, { error: 'Ukendt profil' }, 400);
      const user = userOf(pr.id);
      const a = await hsGet(cred, user, `/v1/activities/${encodeURIComponent(b.id)}?locale=da`, 0, ctx);
      const act = (a.actions || []).find((x) => x.activities_user.joined_status === +b.js);
      const ap = String(a.action_path || '');
      if (!act || !/^\/v1\/activities\/\d+\/activities_users(\/\d+)?$/.test(ap)) return json(env, { error: 'Svaret kan ikke gives lige nu' }, 409);
      const r = await fetch(HS + ap, { method: (a.action_method || 'POST').toUpperCase() === 'PUT' ? 'PUT' : 'POST', headers: { Authorization: 'Basic ' + btoa(unescape(encodeURIComponent(user + ':' + cred.p))), 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ activities_user: act.activities_user }), signal: AbortSignal.timeout(12000) });
      if (!r.ok && r.status !== 422) return json(env, { error: 'Holdsport svarede ' + r.status }, 502);
      cred.v = Date.now(); await env.DASH_KV.put('hs_cred', JSON.stringify(cred)); // nyt versionsnr. = frisk data næste gang
      return json(env, { ok: true });
    }
    return json(env, { error: 'Ukendt' }, 404);
  } catch (e) { return json(env, { error: e.status === 401 ? 'Holdsport-login virker ikke længere – forbind igen' : e.message }, e.status === 401 ? 422 : 502); }
}

/* ---------- TrainSoft (fx Claus Sloth Fitness): holdbooking via sidens egen Laravel/Inertia-app ----------
   Login (e-mail + adgangskode) og sessionens cookies gemmes kun i workeren (KV 'ts_cred' / 'ts_sess'). */
const TS_MON = { januar: 1, februar: 2, marts: 3, april: 4, maj: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, december: 12 };
function tsCookies(res, jar) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : (res.headers.getAll ? res.headers.getAll('Set-Cookie') : [res.headers.get('Set-Cookie')].filter(Boolean));
  list.forEach((c) => { const [kv] = c.split(';'); const i = kv.indexOf('='); if (i > 0) jar[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); });
  return jar;
}
const tsCookieHdr = (jar) => Object.entries(jar).map(([k, v]) => k + '=' + v).join('; ');
async function tsRaw(base, sess, path, opt = {}) {
  const h = { 'User-Agent': 'Mozilla/5.0 (easyHome)', Accept: 'text/html, application/xhtml+xml', 'X-Requested-With': 'XMLHttpRequest', Cookie: tsCookieHdr(sess.jar), ...(opt.headers || {}) };
  if (opt.inertia) { h['X-Inertia'] = 'true'; if (sess.version) h['X-Inertia-Version'] = sess.version; }
  if (sess.jar['XSRF-TOKEN']) h['X-XSRF-TOKEN'] = decodeURIComponent(sess.jar['XSRF-TOKEN']);
  if (opt.body) h['Content-Type'] = 'application/json';
  const r = await fetch(base + path, { method: opt.method || 'GET', headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined, redirect: 'manual', signal: AbortSignal.timeout(15000) });
  tsCookies(r, sess.jar);
  return r;
}
// Sidens data fra TrainSoft-HTML: gammel form data-page="{…}" (HTML-escaped) eller ny form <script data-page="app" type="application/json">{…}</script>
function tsPageData(html) {
  const un = (x) => x.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const sc = /<script[^>]*data-page=["'][^"']*["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (sc) { try { return JSON.parse(sc[1]); } catch (e) { try { return JSON.parse(un(sc[1])); } catch (e2) { /* videre */ } } }
  const m = /data-page="([^"]+)"/.exec(html); if (m && m[1].length > 10) { try { return JSON.parse(un(m[1])); } catch (e) { /* ignorer */ } }
  const m2 = /data-page='([^']+)'/.exec(html); if (m2) { try { return JSON.parse(un(m2[1])); } catch (e) { /* ignorer */ } }
  return null;
}
async function tsLogin(env, cred) {
  const base = `https://${cred.site}.trainsoft.dk`;
  const sess = { jar: {}, version: '' };
  const r0 = await tsRaw(base, sess, '/login');
  const html = await r0.text();
  const pd0 = tsPageData(html); if (pd0) sess.version = pd0.version || '';
  let r1 = await tsRaw(base, sess, '/auth/authenticate', { method: 'POST', inertia: true, body: { email: cred.email, password: cred.password } });
  if (r1.status === 409) { // ny version af TrainSoft: hent versionen og prøv én gang til
    const pd = tsPageData(await (await tsRaw(base, sess, '/login')).text()); if (pd && pd.version) sess.version = pd.version;
    r1 = await tsRaw(base, sess, '/auth/authenticate', { method: 'POST', inertia: true, body: { email: cred.email, password: cred.password } }); }
  const loc = r1.headers.get('Location') || '';
  if (r1.status >= 400 || /\/login\b/.test(loc)) throw Object.assign(new Error('Forkert e-mail eller adgangskode'), { status: 401 });
  // Tjek at vi er logget ind
  const chk = await tsRaw(base, sess, '/booking/bctrain?events=booked&page=1', { inertia: true });
  if (chk.status === 409) sess.version = '';
  if (chk.status !== 200 && chk.status !== 409) throw Object.assign(new Error('Login virkede ikke'), { status: 401 });
  sess.at = Date.now();
  await tsSave(env, sess, true);
  return sess;
}
// Sessionen holdes i hukommelsen og gemmes højst hvert 20. minut i KV (gratis KV tillader kun 1.000 skrivninger pr. døgn).
// En fejl i KV må aldrig stoppe et opslag.
let TS_MEM = null;
async function tsSave(env, sess, force) {
  TS_MEM = sess;
  if (!force && Date.now() - (sess.saved || 0) < 20 * 60000) return;
  sess.saved = Date.now();
  try { await env.DASH_KV.put('ts_sess', JSON.stringify(sess)); } catch (e) { /* lageret er fyldt for i dag – sessionen lever videre i hukommelsen */ }
}
// Login igen med de gemte oplysninger: helt ny session, og en lille pause før andet forsøg. Det gemte login slettes aldrig af sig selv.
async function tsRelogin(env, cred, attempt) {
  TS_MEM = null; try { await env.DASH_KV.delete('ts_sess'); } catch (e) { /* ignorer */ }
  if (attempt > 0) await new Promise((r) => setTimeout(r, 1500));
  try { return await tsLogin(env, cred); }
  catch (e) { if (e.status === 401 && /Forkert/.test(e.message)) throw Object.assign(new Error('TrainSoft afviser adgangskoden – er den blevet ændret?'), { status: 401 }); throw e; }
}
// Inertia-side som JSON. Logger ind igen, hvis sessionen er udløbet; henter ny version ved 409.
async function tsPage(env, cred, path, opt = {}, retry = 0) {
  const base = `https://${cred.site}.trainsoft.dk`;
  let sess = TS_MEM || JSON.parse((await env.DASH_KV.get('ts_sess').catch(() => null)) || 'null');
  if (!sess || !sess.jar) sess = await tsLogin(env, cred);
  let r = await tsRaw(base, sess, path, { ...opt, inertia: true });
  if (r.status === 409) { // ny version af TrainSoft: hent siden som almindelig HTML – den indeholder både data og den nye version
    const loc409 = (r.headers.get('X-Inertia-Location') || base + path).replace(base, '');
    const r2 = await tsRaw(base, sess, loc409); const pd = tsPageData(await r2.text());
    if (pd && pd.version) sess.version = pd.version; await tsSave(env, sess, true);
    if (pd && pd.props && (!opt.method || opt.method === 'GET') && pd.component !== 'Login') return pd;
    if (retry < 2) return tsPage(env, cred, path, opt, retry + 1); }
  if (r.status >= 300 && r.status < 400) {
    const loc = r.headers.get('Location') || '';
    if (/\/login\b/.test(loc)) { if (retry < 2) { await tsRelogin(env, cred, retry); return tsPage(env, cred, path, opt, retry + 1); } throw Object.assign(new Error('TrainSoft svarer ikke som forventet – prøver igen om lidt'), { status: 503 }); }
    // Efter en booking/afmelding sender siden videre til holdlisten – hent den (med beskeden "flash")
    r = await tsRaw(base, sess, loc.replace(base, '') || '/booking/bctrain', { inertia: true });
  }
  await tsSave(env, sess);
  if (!r.ok) throw new Error('TrainSoft svarede ' + r.status);
  const j = await r.json().catch(() => null);
  if (!j || !j.props) throw new Error('Uventet svar fra TrainSoft');
  if (j.component === 'Login') { if (retry < 2) { await tsRelogin(env, cred, retry); return tsPage(env, cred, path, opt, retry + 1); } throw Object.assign(new Error('TrainSoft svarer ikke som forventet – prøver igen om lidt'), { status: 503 }); }
  return j;
}
const tsActive = (b) => !!b && !b.cancelled && !b.canceled && !b.cancelled_at && !b.canceled_at && !b.deleted_at && !/cancel|annul|afmeld/i.test(String(b.status || b.state || ''));
function tsEvent(e, base) {
  const t = String(e.time || '').replace(/<br\s*\/?>/gi, ' ');
  const d = /(\d{1,2})\.?\s+([a-zæøå]+)\s+(\d{4})/i.exec(t); const k = /(\d{1,2})[:.](\d{2})\s*-\s*(\d{1,2})[:.](\d{2})/.exec(t);
  const iso = (hh, mm) => d ? `${d[3]}-${String(TS_MON[d[2].toLowerCase()] || 1).padStart(2, '0')}-${d[1].padStart(2, '0')}T${hh.padStart(2, '0')}:${mm}:00` : '';
  const people = (e.bookings || []);
  const meta = e.meta || {};
  // Ny form: day (YYYY-MM-DD) + from/to (HH:MM); gammel form: én tekst i time
  const hm = (x) => { const m = /(\d{1,2})[:.](\d{2})/.exec(String(x || '')); return m ? `${m[1].padStart(2, '0')}:${m[2]}:00` : ''; };
  const dayIso = /^\d{4}-\d{2}-\d{2}/.test(String(e.day || '')) ? String(e.day).slice(0, 10) : '';
  const st = dayIso && hm(e.from) ? `${dayIso}T${hm(e.from)}` : k ? iso(k[1], k[2]) : '';
  const en = dayIso && hm(e.to) ? `${dayIso}T${hm(e.to)}` : k ? iso(k[3], k[4]) : '';
  return { id: e.id, title: String(e.title || '').trim(), start: st, end: en, trainer: (e.employee || {}).name || '', img: (e.employee || {}).image ? base + (e.employee || {}).image : '',
    center: e.center || '', room: e.resources || '', max: e.max_participants || 0,
    count: people.filter((p) => !p.waiting_list).length, waiting: people.filter((p) => p.waiting_list).length,
    people: people.map((p) => ({ n: p.name, w: !!p.waiting_list, me: !!p.me })),
    // Nummer på ventelisten: TrainSofts eget felt, hvis det findes – ellers ens plads blandt dem på venteliste (i listens rækkefølge)
    waitPos: (() => { const b = e.booking || {}; const n = +(b.waiting_list_position || b.waiting_list_number || b.position || 0); if (n > 0) return n; const w = people.filter((p) => p.waiting_list); const i = w.findIndex((p) => p.me); return i >= 0 ? i + 1 : 0; })(),
    // En afmeldt booking kan stadig ligge på holdet med en markering – den tæller ikke som booket
    booked: tsActive(e.booking) && !e.booking.waiting_list, onWait: tsActive(e.booking) && !!e.booking.waiting_list, price: e.price || 0,
    waitList: !!meta.has_waiting_list, inSpan: meta.is_in_time_span !== false, access: e.customer_can_access !== false, cancelLate: !!meta.cancellation_overdue,
    desc: String(e.comment_customer || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&aelig;/g, 'æ').replace(/&oslash;/g, 'ø').replace(/&aring;/g, 'å').replace(/&AElig;/g, 'Æ').replace(/&Oslash;/g, 'Ø').replace(/&Aring;/g, 'Å').replace(/&rsquo;/g, '’').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\n{2,}/g, '\n').trim().slice(0, 600) };
}
/* ---------- Aula (skole/institution) – logger ind som Aula-appen (OAuth + PKCE) ----------
   Forælderen logger selv ind med MitID i browseren; workeren bytter koden til nøgler og fornyer dem.
   Nøgler (aula_tok) ligger kun i KV og sendes aldrig til skærmene. Aulas API kræver også en session-cookie. */
const AULA_CLIENT = '_99949a54b8b65423862aac1bf629599ed64231607a';
const AULA_LOGIN = 'https://login.aula.dk/simplesaml/module.php/oidc/';
const AULA_REDIRECT = 'https://app-private.aula.dk';
let AULA_API = 'https://www.aula.dk/api/v25/';
const AULA_MEM = { tok: null, cookies: {}, ready: false };
async function aulaTokens(env, body) {
  const r = await fetch(AULA_LOGIN + 'token.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: new URLSearchParams({ client_id: AULA_CLIENT, ...body }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) { const e = new Error(j.error_description || j.error || 'Aula-login svarede ' + r.status); e.status = r.status; throw e; }
  const tok = { access: j.access_token, refresh: j.refresh_token || (AULA_MEM.tok || {}).refresh, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  AULA_MEM.tok = tok; AULA_MEM.cookies = {}; AULA_MEM.ready = false;
  await env.DASH_KV.put('aula_tok', JSON.stringify(tok)); // nøglen skifter ved hver fornyelse (ca. én gang i timen, når der hentes)
  return tok;
}
async function aulaTok(env) {
  let t = AULA_MEM.tok; if (!t) { t = JSON.parse((await env.DASH_KV.get('aula_tok')) || 'null'); AULA_MEM.tok = t; }
  if (!t) return null;
  if (t.exp - Date.now() < 90000) t = await aulaTokens(env, { grant_type: 'refresh_token', refresh_token: t.refresh });
  return t;
}
function aulaTakeCookies(r) {
  const list = r.headers.getSetCookie ? r.headers.getSetCookie() : (r.headers.get('set-cookie') || '').split(/,(?=\s*[\w-]+=)/);
  list.forEach((c) => { const m = /^\s*([^=;]+)=([^;]*)/.exec(c); if (m) AULA_MEM.cookies[m[1]] = m[2]; });
}
async function aulaCall(env, method, opts = {}, retry = 0) {
  const t = await aulaTok(env); if (!t) { const e = new Error('Aula er ikke forbundet'); e.status = 401; throw e; }
  const ck = Object.entries(AULA_MEM.cookies).map(([k, v]) => k + '=' + v).join('; ');
  const h = { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36' };
  if (ck) h.Cookie = ck;
  if (opts.body) { h['Content-Type'] = 'application/json'; if (AULA_MEM.cookies['Csrfp-Token']) h['csrfp-token'] = AULA_MEM.cookies['Csrfp-Token']; }
  const r = await fetch(AULA_API + '?method=' + method + '&access_token=' + encodeURIComponent(t.access), { method: opts.body ? 'POST' : 'GET', headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined });
  aulaTakeCookies(r);
  if (r.status === 429 && opts.wait429 && retry < 1) { await new Promise((ok) => setTimeout(ok, 1200 * (retry + 1))); return aulaCall(env, method, opts, retry + 1); } // Aula: for mange forespørgsler – vent lidt og prøv igen
  if (r.status === 410 && retry < 3) { const v = +/v(\d+)/.exec(AULA_API)[1] + 1; AULA_API = 'https://www.aula.dk/api/v' + v + '/'; return aulaCall(env, method, opts, retry + 1); }
  const j = await r.json().catch(() => null);
  if ((r.status === 401 || r.status === 403) && retry < 1 && !opts.noRetry) { AULA_MEM.ready = false; await aulaInit(env); return aulaCall(env, method, opts, retry + 1); }
  if (!j || (j.status && j.status.code !== 0)) { const e = new Error('Aula svarede ' + r.status + (j && j.status ? ' (' + j.status.code + '/' + (j.status.subCode || 0) + ')' : '')); e.status = r.status; throw e; }
  return j.data;
}
// Ny session: profiler og profilkontekst (giver Aulas session-cookie)
async function aulaInit(env) {
  AULA_MEM.cookies = {};
  const p = await aulaCall(env, 'profiles.getProfilesByLogin', { noRetry: true });
  const pc = await aulaCall(env, 'profiles.getProfileContext&portalrole=guardian', { noRetry: true });
  // Børnenes klasse (fx "8AM") – bruges til at finde ud af, hvilket barn en besked reelt handler om
  AULA_MEM.kidClass = {}; (((pc || {}).institutionProfile || {}).relations || []).forEach((r) => { if (r.profileId) AULA_MEM.kidClass[r.profileId] = String(r.metadata || r.mainGroupName || ''); });
  AULA_MEM.threadKids = AULA_MEM.threadKids || {};
  const prof = (p && p.profiles) || [];
  AULA_MEM.kids = prof.flatMap((x) => (x.children || []).map((c) => ({ id: c.id, pid: c.profileId, uid: c.userId, name: c.name, short: c.shortName || '', inst: (c.institutionProfile || {}).institutionName || '' })));
  AULA_MEM.me = prof.flatMap((x) => (x.institutionProfiles || []).map((i) => i.id));
  AULA_MEM.insts = [...new Set(prof.flatMap((x) => (x.institutionProfiles || []).map((i) => i.institutionCode)).concat(prof.flatMap((x) => (x.children || []).map((c) => c.institutionCode))).filter(Boolean))];
  AULA_MEM.ready = true; AULA_MEM.at = Date.now();
  // Sessionen gemmes i Cloudflares cache (ikke KV), så en ny kopi af workeren ikke logger ind i Aula igen – Aula bremser mange logins
  try { await caches.default.put(AULA_CK, new Response(JSON.stringify({ cookies: AULA_MEM.cookies, kids: AULA_MEM.kids, me: AULA_MEM.me, insts: AULA_MEM.insts, kidClass: AULA_MEM.kidClass, at: AULA_MEM.at }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=1500' } })); } catch (e) { /* ignorer */ }
}
const AULA_CK = new Request('https://cache.local/aula-sess');
async function aulaReady(env) {
  if (AULA_MEM.ready) return;
  try { const c = await caches.default.match(AULA_CK); if (c) { const s = await c.json(); if (s && s.kids && Date.now() - (s.at || 0) < 25 * 60000) { Object.assign(AULA_MEM, { cookies: s.cookies || {}, kids: s.kids, me: s.me || [], insts: s.insts || [], kidClass: s.kidClass || {}, threadKids: AULA_MEM.threadKids || {}, ready: true, at: s.at }); return; } } } catch (e) { /* ingen cache */ }
  await aulaInit(env);
}
const aulaText = (h) => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&aelig;/g, 'æ').replace(/&oslash;/g, 'ø').replace(/&aring;/g, 'å').replace(/&AElig;/g, 'Æ').replace(/&Oslash;/g, 'Ø').replace(/&Aring;/g, 'Å').replace(/\n{3,}/g, '\n\n').trim();
/* ---------- DBU KampKlar (mit.dbu.dk): holdets aktiviteter, tilmeld/frameld og beskeder ----------
   Forælderens DBU-login gemmes kun i workeren (KV 'dbu_cred'); sessionen holdes i hukommelsen og Cloudflares cache. */
const DBU = 'https://mit.dbu.dk';
let DBU_MEM = { jar: null, at: 0 };
const DBU_CK = new Request('https://cache.local/dbu-sess');
const dbuTxt = (h) => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/[ \t]+/g, ' ').replace(/\n /g, '\n').trim();
const dbuAttr = (tag, a) => { const m = new RegExp('\\s' + a + '="([^"]*)"', 'i').exec(tag); return m ? m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"') : null; };
function dbuHidden(html) { const out = {}; (html.match(/<input[^>]*>/gi) || []).forEach((t) => { if ((dbuAttr(t, 'type') || '').toLowerCase() === 'hidden' && dbuAttr(t, 'name')) out[dbuAttr(t, 'name')] = dbuAttr(t, 'value') || ''; }); return out; }
const dbuSpan = (html, idEnd) => { const m = new RegExp('<span[^>]*id="[^"]*' + idEnd + '"[^>]*>([\\s\\S]*?)</span>').exec(html); return m ? dbuTxt(m[1]) : ''; };
async function dbuFetch(url, jar, opt = {}) {
  let u = url; let method = opt.method || 'GET'; let body = opt.body; let r;
  for (let i = 0; i < 8; i++) {
    r = await fetch(u, { method, redirect: 'manual', body, headers: { 'User-Agent': 'Mozilla/5.0 (easyHome)', Accept: 'text/html,application/xhtml+xml', Cookie: tsCookieHdr(jar), ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded', Origin: DBU, Referer: opt.referer || u } : {}) } });
    tsCookies(r, jar); const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { u = new URL(loc, u).toString(); method = 'GET'; body = undefined; continue; }
    break;
  }
  return { status: r.status, url: u, text: await r.text() };
}
async function dbuLogin(cred) {
  const jar = {};
  const pg = await dbuFetch(DBU + '/login.aspx', jar);
  const f = { ...dbuHidden(pg.text), tbUserName: cred.u, tbPassword: cred.p, btnLogin: 'Log ind' };
  const r = await dbuFetch(DBU + '/login.aspx', jar, { method: 'POST', body: new URLSearchParams(f).toString(), referer: DBU + '/login.aspx' });
  if (/login\.aspx/i.test(r.url) && /tbPassword/.test(r.text)) throw new Error('DBU afviste brugernavn eller adgangskode');
  DBU_MEM = { jar, at: Date.now() };
  try { await caches.default.put(DBU_CK, new Response(JSON.stringify(DBU_MEM), { headers: { 'Cache-Control': 'max-age=21600' } })); } catch (e) { /* ignorer */ }
  return jar;
}
async function dbuSess(env, cred, fresh = false) {
  if (!fresh && DBU_MEM.jar && Date.now() - DBU_MEM.at < 6 * 3600000) return DBU_MEM.jar;
  if (!fresh) { try { const c = await caches.default.match(DBU_CK); if (c) { DBU_MEM = await c.json(); if (DBU_MEM.jar) return DBU_MEM.jar; } } catch (e) { /* ignorer */ } }
  return dbuLogin(cred);
}
// GET/POST med automatisk nyt login, hvis DBU har sendt os til login-siden
async function dbuPage(env, cred, path, opt = {}, retry = 0) {
  const jar = await dbuSess(env, cred, retry > 0);
  const r = await dbuFetch(DBU + path, jar, opt);
  if (/login\.aspx/i.test(r.url) && retry < 1) return dbuPage(env, cred, path, opt, retry + 1);
  if (r.status >= 400) throw new Error('DBU svarede ' + r.status);
  return r;
}
const DBU_MON = { jan: 0, feb: 1, mar: 2, apr: 3, maj: 4, jun: 5, jul: 6, aug: 7, sep: 8, okt: 9, nov: 10, dec: 11 };
const DBU_WD = { søndag: 0, mandag: 1, tirsdag: 2, onsdag: 3, torsdag: 4, fredag: 5, lørdag: 6 };
// Dansk tid → ISO med forskydning (workeren kører i UTC)
const dbuIso = (y, mo, d, h, mi) => muIso(`${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`);
function dbuActivities(html, team) {
  const now = new Date(); const out = [];
  html.split(/<div id="[^"]*divactivityItem_\d+" class="activityItem/).slice(1).forEach((c) => {
    const id = +((/PlayerActivity\.aspx\?activityid=(\d+)/.exec(c) || [])[1] || 0); if (!id) return;
    const mo = DBU_MON[(dbuSpan(c, '_lblMonth_\\d+') || '').toLowerCase().slice(0, 3)]; const d = +dbuSpan(c, '_lblDate_\\d+');
    let y = now.getFullYear(); if (mo !== undefined && mo < now.getMonth() - 2) y++;
    const when = dbuSpan(c, '_lblDatetime_\\d+'); const times = [...when.matchAll(/(\d{1,2})[:.](\d{2})/g)];
    const wds = [...when.toLowerCase().matchAll(/(søndag|mandag|tirsdag|onsdag|torsdag|fredag|lørdag)/g)].map((m) => DBU_WD[m[1]]);
    const st = times[0] ? [+times[0][1], +times[0][2]] : [0, 0]; const en = times[1] ? [+times[1][1], +times[1][2]] : null;
    let span = 0; if (wds.length === 2) span = (wds[1] - wds[0] + 7) % 7;
    const start = mo === undefined || !d ? null : dbuIso(y, mo, d, st[0], st[1]);
    let end = null; if (start && en) { const e = new Date(Date.UTC(y, mo, d + span)); end = dbuIso(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate(), en[0], en[1]); }
    const cnt = {}; [...c.matchAll(/<span title="([^"]+)" class="status help (\w+)">(\d+)<\/span>/g)].forEach((m) => { cnt[m[2]] = +m[3]; });
    const nm = /_hlName_\d+"[^>]*>([\s\S]*?)<\/a>/.exec(c);
    out.push({ id, team, name: nm ? dbuTxt(nm[1]) : '', type: dbuSpan(c, '_lblActivityName_\\d+'), when, start, end, allDay: !times.length, meet: dbuSpan(c, '_lblMeetingDateTime_\\d+'), pool: dbuSpan(c, '_lblRowAndPool_\\d+'),
      my: dbuSpan(c, '_lblSignUpStatus_\\d+'), locked: /_imgLocked_\d+/.test(c), yes: cnt.green || 0, no: cnt.red || 0, open: cnt.gray || 0, coaches: cnt.blue || 0 });
  });
  return out;
}
function dbuInbox(html) {
  const out = [];
  html.split(/<tr class="rg(?:Alt)?Row"/).slice(1).forEach((r) => {
    const a = /_hlType"[^>]*href="MessageDetails\.aspx\?id=(\d+)"[^>]*>([\s\S]*?)<\/a>/.exec(r); if (!a) return;
    const cr = /(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2})/.exec(dbuSpan(r, '_lblCreated'));
    out.push({ id: +a[1], subject: dbuTxt(a[2]), cat: dbuSpan(r, '_lblType'), kind: dbuSpan(r, '_Label1'), text: dbuSpan(r, '_lblMsg').slice(0, 400), from: dbuSpan(r, '_lblFrom'), at: cr ? dbuIso(+cr[3], +cr[2] - 1, +cr[1], +cr[4], +cr[5]) : null, unread: /Ny besked/.test(r) });
  });
  return out;
}
const dbuStatusKey = (t) => { const s = String(t || '').toLowerCase(); return /afmeldt|frameldt/.test(s) ? 'no' : /ikke svaret|ikke tilmeldt|afventer/.test(s) ? 'open' : /tilmeldt|udtaget|rådighed/.test(s) ? 'yes' : 'open'; };
async function dbu(req, env, ctx, path) {
  if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
  if (path === '/dbu/connect' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); const c = { u: String(b.username || '').trim(), p: String(b.password || '') };
    if (!c.u || !c.p) return json(env, { error: 'Skriv brugernavn og adgangskode' }, 400);
    try { await dbuLogin(c); await env.DASH_KV.put('dbu_cred', JSON.stringify(c)); ctx.waitUntil(caches.default.delete(new Request('https://cache.local/dbu-data'))); return json(env, { ok: true }); }
    catch (e) { return json(env, { error: e.message }, 422); }
  }
  if (path === '/dbu/disconnect' && req.method === 'POST') { await env.DASH_KV.delete('dbu_cred'); DBU_MEM = { jar: null, at: 0 }; ctx.waitUntil(caches.default.delete(DBU_CK)); ctx.waitUntil(caches.default.delete(new Request('https://cache.local/dbu-data'))); return json(env, { ok: true }); }
  const cred = JSON.parse((await env.DASH_KV.get('dbu_cred').catch(() => null)) || 'null');
  if (!cred) return json(env, { connected: false });
  try {
    if (path === '/dbu/data') {
      const ck = new Request('https://cache.local/dbu-data');
      if (!new URL(req.url).searchParams.get('force')) { const hit = await caches.default.match(ck); if (hit) return json(env, await hit.json()); }
      const first = await dbuPage(env, cred, '/MyTeam/MyTeams.aspx');
      const teams = [];
      if (/cphMain_lblTeam"/.test(first.text)) teams.push({ html: first.text });
      else { // flere børn/hold: vælg hvert hold i KampKlar-vælgeren
        const form = dbuHidden(first.text); const rows = [...first.text.matchAll(/__doPostBack\(&#39;([^&]+)&#39;|__doPostBack\('([^']+)'/g)].map((m) => m[1] || m[2]).filter((t) => /rgPlayerContact/.test(t));
        for (const t of [...new Set(rows)].slice(0, 6)) { const r = await dbuPage(env, cred, '/MyTeam/MyTeams.aspx', { method: 'POST', body: new URLSearchParams({ ...form, __EVENTTARGET: t, __EVENTARGUMENT: '' }).toString(), referer: DBU + '/MyTeam/MyTeams.aspx' }); teams.push({ html: r.text }); }
      }
      const out = { connected: true, teams: [], activities: [], messages: [], at: Date.now() };
      teams.forEach((t) => { const team = { team: dbuSpan(t.html, 'cphMain_lblTeam'), club: dbuSpan(t.html, 'cphMain_lblClubName') }; out.teams.push(team); out.activities.push(...dbuActivities(t.html, team.team)); });
      out.activities.forEach((a) => { a.state = dbuStatusKey(a.my); });
      try { out.messages = dbuInbox((await dbuPage(env, cred, '/Message/Inbox.aspx')).text).slice(0, 30); } catch (e) { out.msgErr = e.message; }
      ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=180' } })));
      return json(env, out);
    }
    if (path === '/dbu/activity') {
      const id = +new URL(req.url).searchParams.get('id'); if (!id) return json(env, { error: 'Mangler id' }, 400);
      const h = (await dbuPage(env, cred, '/MyTeam/PlayerActivity.aspx?activityid=' + id)).text;
      const btns = [...h.matchAll(/<button[^>]*id="cphMain_rptStatusButton_btn_\d+"[^>]*>(?:<img[^>]*>)?\s*([^<]+?)\s*<\/button>/g)].map((m) => dbuTxt(m[1]));
      const d = /id="cphMain_lblDescription"[^>]*>([\s\S]*?)<\/span>/.exec(h);
      return json(env, { id, desc: d ? dbuTxt(d[1]).slice(0, 2000) : '', type: dbuSpan(h, 'cphMain_lblType'), date: dbuSpan(h, 'cphMain_lblStartDateTime'), time: dbuSpan(h, 'cphMain_lblStartTime'), meet: dbuSpan(h, 'cphMain_lblMeetingTime') || dbuSpan(h, 'cphMain_lblMeeting'), place: dbuSpan(h, 'cphMain_lblAddress') || dbuSpan(h, 'cphMain_lblLocation') || dbuSpan(h, 'cphMain_lblPlace'), status: dbuSpan(h, 'cphMain_lblStatusInfo'), max: dbuSpan(h, 'cphMain_lblMaxParticipants'), actions: btns });
    }
    if (path === '/dbu/message') {
      const id = +new URL(req.url).searchParams.get('id'); if (!id) return json(env, { error: 'Mangler id' }, 400);
      const h = (await dbuPage(env, cred, '/Message/MessageDetails.aspx?id=' + id)).text;
      const b = /id="cphMain_lblMsg"[^>]*>([\s\S]*?)<\/span>/.exec(h);
      return json(env, { id, subject: dbuSpan(h, 'cphMain_lblSubject'), date: dbuSpan(h, 'cphMain_lblDate'), cat: dbuSpan(h, 'cphMain_lblCategory'), text: b ? dbuTxt(b[1]).slice(0, 6000) : '' });
    }
    // Tilmeld / frameld (samme knapper som på mit.dbu.dk) – status læses bagefter, så vi ved, at DBU tog imod det
    if (path === '/dbu/signup' && req.method === 'POST') {
      const b = await req.json().catch(() => ({})); const id = +b.id; const action = String(b.action || ''); const comment = String(b.comment || '').slice(0, 500);
      if (!id || !['Tilmeld', 'Frameld'].includes(action)) return json(env, { error: 'Ugyldig handling' }, 400);
      const url = '/MyTeam/PlayerActivity.aspx?activityid=' + id;
      const h = (await dbuPage(env, cred, url)).text;
      const btn = [...h.matchAll(/<button[^>]*id="cphMain_rptStatusButton_btn_\d+"[^>]*onclick="__doPostBack\('([^']+)','([^']*)'\)"[^>]*>(?:<img[^>]*>)?\s*([^<]+?)\s*<\/button>/g)].find((m) => dbuTxt(m[3]).toLowerCase() === action.toLowerCase());
      if (!btn) return json(env, { error: `"${action}" er ikke muligt for denne aktivitet` }, 409);
      const want = action === 'Tilmeld' ? 'yes' : 'no';
      await dbuPage(env, cred, url, { method: 'POST', body: new URLSearchParams({ ...dbuHidden(h), __EVENTTARGET: btn[1], __EVENTARGUMENT: btn[2], 'ctl00$cphMain$rtbComment': comment }).toString(), referer: DBU + url });
      let after = (await dbuPage(env, cred, url)).text; let st = dbuSpan(after, 'cphMain_lblStatusInfo');
      if (dbuStatusKey(st) !== want && action === 'Frameld') { // afbud går gennem DBU's lille kommentar-vindue
        const du = '/MyTeam/Dialog/PlayerActivityUnsubscribe.aspx?activityid=' + id; const dh = (await dbuPage(env, cred, du)).text;
        await dbuPage(env, cred, du, { method: 'POST', body: new URLSearchParams({ ...dbuHidden(dh), __EVENTTARGET: 'ctl00$cphBottom$butUnsubscribe', __EVENTARGUMENT: '', 'ctl00$ContentPlaceHolder1$rtbComment': comment }).toString(), referer: DBU + du });
        after = (await dbuPage(env, cred, url)).text; st = dbuSpan(after, 'cphMain_lblStatusInfo');
      }
      ctx.waitUntil(caches.default.delete(new Request('https://cache.local/dbu-data')));
      if (dbuStatusKey(st) !== want) return json(env, { error: 'DBU bekræftede ikke ændringen' + (st ? ' (' + st + ')' : '') }, 502);
      return json(env, { ok: true, status: st });
    }
  } catch (e) { return json(env, { error: e.message }, 502); }
  return json(env, { error: 'Ukendt' }, 404);
}
/* ---------- MinUddannelse (skolens fravær) – samme login som Aulas widget "MU Elev - fravær" (0072) ---------- */
const MU = 'https://www.minuddannelse.net';
let MU_MEM = { jar: {}, at: 0 };
// Dansk tid som ISO med forskydning, fx 2026-12-01T08:00:00+01:00 (sådan sender MinUddannelse selv tiderne)
function muIso(day, hm) {
  const [y, mo, d] = day.split('-').map(Number); const [h, mi] = String(hm || '00:00').split(':').map(Number);
  const guess = new Date(Date.UTC(y, mo - 1, d, h, mi));
  const loc = new Date(guess.toLocaleString('en-US', { timeZone: 'Europe/Copenhagen' })); const off = Math.round((loc - new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }))) / 60000);
  const p2 = (n) => String(n).padStart(2, '0');
  return `${y}-${p2(mo)}-${p2(d)}T${p2(h)}:${p2(mi)}:00${off >= 0 ? '+' : '-'}${p2(Math.floor(Math.abs(off) / 60))}:${p2(Math.abs(off) % 60)}`;
}
async function muLogin(env) {
  await aulaReady(env);
  const tok = await aulaCall(env, 'aulaToken.getAulaToken&widgetId=0072');
  const ctxd = await aulaCall(env, 'profiles.getProfileContext&portalrole=guardian');
  const q = new URLSearchParams({ sessionUUID: (ctxd && ctxd.userId) || '', placement: 'RightOfOverview', currentWeekNumber: '', isMobileApp: 'false', assuranceLevel: '3', userProfile: 'guardian', childFilter: AULA_MEM.kids.map((k) => k.uid).join(','), institutionFilter: AULA_MEM.insts.join(','), group: '', aulaToken: tok, widgetName: 'AbsenceRegistration' });
  const jar = {}; let url = 'https://api.minuddannelse.net/aula/redirect?' + q;
  for (let i = 0; i < 10 && url; i++) {
    const r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (easyHome)', Accept: 'text/html', Cookie: tsCookieHdr(jar) } });
    tsCookies(r, jar); const loc = r.headers.get('location'); url = loc ? new URL(loc, url).toString() : '';
  }
  if (!Object.keys(jar).length) throw new Error('MinUddannelse gav ikke adgang');
  MU_MEM = { jar, at: Date.now() };
}
async function muCall(env, path, body, retry = 0) {
  if (!MU_MEM.at || Date.now() - MU_MEM.at > 50 * 60000) await muLogin(env);
  const r = await fetch(MU + path, { method: body ? 'POST' : 'GET', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (easyHome)', Cookie: tsCookieHdr(MU_MEM.jar) }, body: body ? JSON.stringify(body) : undefined });
  tsCookies(r, MU_MEM.jar);
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) { /* login-side i stedet for JSON */ }
  if ((!j || r.status === 401 || r.status === 403) && retry < 1) { MU_MEM.at = 0; return muCall(env, path, body, retry + 1); }
  if (!r.ok || !j) throw new Error('MinUddannelse svarede ' + r.status);
  return j;
}
async function muAbsence(req, env, ctx, path) {
  const ck = new Request('https://cache.local/mu-absence');
  try {
    if (path === '/aula/mu' && req.method === 'GET') {
      if (!new URL(req.url).searchParams.get('force')) { const hit = await caches.default.match(ck); if (hit) return json(env, await hit.json()); }
      const b = await muCall(env, '/api/elev/foraelder/getBoern');
      const kids = (b.boern || []).map((k) => ({ guid: k.personGuid, name: String(k.fornavn || '').split(' ')[0], klasse: k.klasseNavn || '' })); // ingen cpr eller andet følsomt
      const now = new Date(); const sy = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
      const per = await muCall(env, '/api/elev/fravaer/hentfravaerforperiode', { personGuider: kids.map((k) => k.guid), fra: { dato: muIso(sy + '-08-01', '00:00') }, til: { dato: muIso((sy + 1) + '-07-31', '00:00') } });
      const groups = [];
      (per.elever || []).forEach((e) => { const by = {};
        (e.fravaerRegistreringer || []).forEach((x) => { const day = String(x.fravaersDato || '').slice(0, 10); const key = (x.grupperingsId || x.guid) + '|' + day;
          const g = by[key] || (by[key] = { kid: e.personGuid, day, why: x.aarsagTekst || '', whyId: x.aarsagId, cat: x.kategori, type: x.fravaerType || '', state: (x.tilstandBehavior || {}).tekst || x.tilstand || '', pending: !!(x.tilstandBehavior || {}).erAnmodningOmFri, by: x.oprettetAfRolleDisplay || '', byName: String(x.oprettetAfFornavn || '').split(' ')[0], at: x.oprettet || '', del: true, guids: [], lessons: [] });
          g.guids.push(x.guid); g.del = g.del && !!x.mayBeDeleted;
          if (x.lektion) g.lessons.push({ n: +x.lektion || x.lektion, fag: x.lektionFagbetegnelse || '', fra: x.lektionFraTid || '', til: x.lektionTilTid || '' }); });
        Object.values(by).forEach((g) => { g.lessons.sort((a, b) => a.n - b.n); groups.push(g); }); });
      groups.sort((a, b) => b.day.localeCompare(a.day));
      // Fraværsprocenter (som i MinUddannelse): kun tal, hvis navn handler om procent/lektioner – ingen personoplysninger
      const stats = {};
      const nums = (o, pre, out, depth) => { if (!o || typeof o !== 'object' || depth > 3) return; for (const [k, v] of Object.entries(o)) { if (k === 'fravaerRegistreringer') continue; const key = pre ? pre + '.' + k : k;
        if (typeof v === 'number' && /procent|pct|percent|lektion|antal|kategori|aarsag|total|samlet/i.test(key)) out[key] = v; else if (typeof v === 'string' && /^(aarsag|kategori)/i.test(k) && v.length < 60) out[key] = v; else if (v && typeof v === 'object') nums(v, key, out, depth + 1); } };
      (per.elever || []).forEach((e) => { const o = {}; nums(e, '', o, 0); stats[e.personGuid] = o; });
      try { const st = await muCall(env, '/api/elev/fravaer/hentfravaersstatistik', { personGuider: kids.map((k) => k.guid), fra: { dato: muIso(sy + '-08-01', '00:00') }, til: { dato: muIso(now.toISOString().slice(0, 10), '23:59') } });
        const list = Array.isArray(st) ? st : st.elever || st.statistik || [];
        (Array.isArray(list) ? list : []).forEach((e) => { const g = e.personGuid || e.elevGuid; if (!g) return; const o = stats[g] || (stats[g] = {}); nums(e, 'st', o, 0); });
      } catch (e) { /* ikke alle skoler har statistikken */ }
      const out = { kids, groups, stats, at: Date.now() };
      ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=300' } })));
      return json(env, out);
    }
    if (path === '/aula/mu/report' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const guids = (b.guids || []).map(String).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 6);
      const why = [1, 3].includes(+b.why) ? +b.why : 1; const day = /^\d{4}-\d\d-\d\d$/;
      if (!guids.length || !day.test(b.from || '') || !day.test(b.to || b.from || '')) return json(env, { error: 'Vælg barn og dato' }, 400);
      const tS = /^\d\d:\d\d$/.test(b.tStart || '') ? b.tStart : '00:00'; const tE = /^\d\d:\d\d$/.test(b.tEnd || '') ? b.tEnd : '00:00';
      const note = String(b.note || '').trim().slice(0, 500);
      const fravaer = guids.map((g) => ({ personGuid: g, aarsagId: why, fra: { dato: muIso(b.from, tS) }, til: { dato: muIso(b.to || b.from, tE) }, note, optimisticConcurrencyStamp: new Date().toISOString() }));
      const r = await muCall(env, '/api/elev/fravaer/opretfravaer', { fravaer });
      ctx.waitUntil(caches.default.delete(ck));
      return json(env, { ok: true, guids: r.fravaerGuider || [], lessons: (r.fravaer || []).reduce((n, x) => n + (x.lektionerIPerioden || 0), 0) });
    }
    if (path === '/aula/mu/delete' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const g = (b.guids || []).map(String).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 40);
      if (!g.length) return json(env, { error: 'Intet at slette' }, 400);
      await muCall(env, '/api/elev/fravaer/sletfravaer', { fravaerGuider: g });
      ctx.waitUntil(caches.default.delete(ck));
      return json(env, { ok: true });
    }
  } catch (e) { return json(env, { error: e.message }, 502); }
  return json(env, { error: 'Ukendt' }, 404);
}
async function aula(req, env, ctx, path) {
  if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
  // 1) Start: en login-adresse med PKCE (forælderen åbner den og logger ind med MitID)
  if (path === '/aula/start' && req.method === 'POST') {
    const v = b64u(crypto.getRandomValues(new Uint8Array(48))); const st = b64u(crypto.getRandomValues(new Uint8Array(12)));
    const ch = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    await env.DASH_KV.put('aula_pkce', JSON.stringify({ v, st, at: Date.now() }), { expirationTtl: 1800 });
    const u = AULA_LOGIN + 'authorize.php?' + new URLSearchParams({ response_type: 'code', client_id: AULA_CLIENT, scope: 'aula-sensitive', redirect_uri: AULA_REDIRECT, state: st, code_challenge: ch, code_challenge_method: 'S256' });
    return json(env, { url: u });
  }
  // 2) Afslut: adressen, browseren endte på (app-redirect.aula.dk/?returnUri=… eller app-private.aula.dk/?code=…)
  if (path === '/aula/finish' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); let u = String(b.url || '').trim();
    try { const x = new URL(u); const ru = x.searchParams.get('returnUri'); if (ru) u = atob(ru.replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { /* ikke en adresse */ }
    let code = '', st = ''; try { const x = new URL(u); code = x.searchParams.get('code') || ''; st = x.searchParams.get('state') || ''; } catch (e) { const m = /code=([^&\s]+)/.exec(u); code = m ? m[1] : ''; }
    if (!code) return json(env, { error: 'Fandt ingen kode i adressen' }, 400);
    const pk = JSON.parse((await env.DASH_KV.get('aula_pkce')) || 'null'); if (!pk) return json(env, { error: 'Login er udløbet – start forfra' }, 400);
    if (st && st !== pk.st) return json(env, { error: 'Adressen hører til et andet login – start forfra' }, 400);
    try { await aulaTokens(env, { grant_type: 'authorization_code', code, redirect_uri: AULA_REDIRECT, code_verifier: pk.v }); await env.DASH_KV.delete('aula_pkce'); await aulaInit(env); }
    catch (e) { return json(env, { error: e.message }, 502); }
    return json(env, { ok: true, kids: AULA_MEM.kids });
  }
  if (path === '/aula/disconnect' && req.method === 'POST') { AULA_MEM.tok = null; AULA_MEM.ready = false; await env.DASH_KV.delete('aula_tok'); return json(env, { ok: true }); }
  if (!AULA_MEM.tok && !(await env.DASH_KV.get('aula_tok'))) return json(env, { connected: false });
  // Hele tråden (beskeder i fuld længde)
  if (path === '/aula/thread') {
    try {
      await aulaReady(env);
      const qs = new URL(req.url).searchParams; const id = String(qs.get('id') || '').replace(/\D/g, ''); const at = String(qs.get('at') || '').replace(/[^0-9TZ:.\-+]/g, '');
      // Tråden gemmes i Cloudflares cache, til der kommer noget nyt i den (at = seneste besked) – Aula tåler kun få forespørgsler
      const ck = new Request('https://cache.easyhome/aula/thread?id=' + id + '&at=' + encodeURIComponent(at));
      if (at) { try { const c = await caches.default.match(ck); if (c) return json(env, await c.json()); } catch (e) { /* ingen cache */ } }
      const d = await aulaCall(env, 'messaging.getMessagesForThread&threadId=' + id + '&page=0', { wait429: true }); // kun her: vent og prøv igen, hvis Aula har travlt
      const msgs = (d.messages || []).filter((m) => m.messageType === 'Message' || m.messageType === 'MessageEdited' || m.messageType === 'AutoReply').map((m) => ({ id: m.id, at: m.sendDateTime, from: ((m.sender || {}).fullName) || '', text: aulaText((m.text || {}).html || ''), files: (m.attachments || []).map((a) => (a.name || (a.file || {}).name || '')).filter(Boolean), atts: aulaAtts(m.attachments) }));
      const out = { id: d.id, subject: d.subject || '', sensitive: !!d.sensitive, messages: msgs, more: !!d.moreMessagesExist };
      if (at) { try { await caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=604800' } })); } catch (e) { /* ignorer */ } }
      return json(env, out);
    } catch (e) { return json(env, { error: e.status === 429 ? 'Aula har travlt – prøv igen om lidt' : /\(10\//.test(e.message) ? 'Beskeden er følsom og kan kun læses i Aula med MitID' : e.message }, 502); }
  }
  // En vedhæftet fil hentes gennem workeren (så Word-filer kan vises i easyHome). Kun Aulas egne fillagre.
  if (path === '/aula/file') {
    let u; try { u = new URL(new URL(req.url).searchParams.get('u') || ''); } catch (e) { return json(env, { error: 'Ugyldig adresse' }, 400); }
    if (u.protocol !== 'https:' || !/(^|\.)(aula\.dk|amazonaws\.com|cloudfront\.net)$/i.test(u.hostname)) return json(env, { error: 'Ikke en Aula-fil' }, 400);
    const up = await fetch(u.toString(), { redirect: 'follow' });
    if (!up.ok) return json(env, { error: up.status === 403 ? 'Linket er udløbet – hent beskeden igen' : 'Aula svarede ' + up.status }, 502);
    const len = +up.headers.get('Content-Length') || 0; if (len > 25e6) return json(env, { error: 'Filen er for stor' }, 413);
    return new Response(up.body, { headers: { 'Content-Type': up.headers.get('Content-Type') || 'application/octet-stream', 'Cache-Control': 'private, max-age=600', ...cors(env) } });
  }
  // Markér som læst i Aula (samme kald som Aulas egen side)
  if (path === '/aula/read' && req.method === 'POST') {
    try {
      await aulaReady(env);
      const b = await req.json().catch(() => ({}));
      await aulaCall(env, 'messaging.setLastReadMessage', { body: { threadId: +b.sub, messageId: +b.msg, commonInboxId: null, otpInboxId: null } });
      ctx.waitUntil(caches.default.delete(new Request('https://cache.local/aula-data')));
      return json(env, { ok: true });
    } catch (e) { return json(env, { error: e.message }, 502); }
  }
  // Meld fravær: en ny Aula-besked fra forælderen til de valgte lærere (samme kald som Aulas egen side)
  if (path === '/aula/absence' && req.method === 'POST') {
    try {
      await aulaReady(env);
      const b = await req.json().catch(() => ({}));
      const to = (b.recipients || []).map((x) => +x).filter(Boolean).slice(0, 10);
      const subject = String(b.subject || '').trim().slice(0, 200); const text = String(b.text || '').trim().slice(0, 4000);
      if (!to.length || !subject || !text) return json(env, { error: 'Vælg modtager og skriv emne og besked' }, 400);
      const me = AULA_MEM.me[0]; if (!me) return json(env, { error: 'Din Aula-profil blev ikke fundet' }, 400);
      const html = text.split('\n').map((l) => l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')).join('<br />');
      await aulaCall(env, 'messaging.startNewThread', { body: { subject, recipients: to.map((id) => ({ id, mailBoxOwnerType: 'institutionProfile' })), bccRecipients: [], sensitive: false, creator: { id: me, mailBoxOwnerType: 'institutionProfile' }, message: { text: html, attachmentIds: [] }, forwardInfo: null } });
      ctx.waitUntil(caches.default.delete(new Request('https://cache.local/aula-data')));
      return json(env, { ok: true });
    } catch (e) { return json(env, { error: e.message }, 502); }
  }
  if (path.startsWith('/aula/mu')) return muAbsence(req, env, ctx, path);
  // Slet en tråd i Aula (samme kald som Aulas egen side)
  if (path === '/aula/delete' && req.method === 'POST') {
    try {
      await aulaReady(env);
      const b = await req.json().catch(() => ({}));
      // Aula sletter ud fra abonnementet (subscriptionId) – tråd-id sendes med som Aulas egen side gør
      const ids = (b.items || [{ id: b.id, sub: b.sub }]).filter((x) => x && x.id).slice(0, 50);
      await aulaCall(env, 'messaging.deleteThreads', { body: { threadIds: ids.map((x) => +x.id), subscriptionIds: ids.map((x) => +(x.sub || x.id)) } });
      ctx.waitUntil(caches.default.delete(new Request('https://cache.local/aula-data')));
      return json(env, { ok: true });
    } catch (e) { return json(env, { error: e.message }, 502); }
  }
  // Markér som læst eller ulæst (samme kald som Aulas egen side)
  if (path === '/aula/status' && req.method === 'POST') {
    try {
      await aulaReady(env);
      const b = await req.json().catch(() => ({}));
      await aulaCall(env, 'messaging.updateSubscriptionStatus', { body: { subscriptionIds: [+b.sub], status: b.read ? 'Read' : 'Unread' } });
      ctx.waitUntil(caches.default.delete(new Request('https://cache.local/aula-data')));
      return json(env, { ok: true });
    } catch (e) { return json(env, { error: e.message }, 502); }
  }
  // Lektier og ugeplan fra Meebook (Aula-widget 0004) for en uge, fx 2026-W49 – gemmes 30 min
  if (path === '/aula/homework') {
    const week = String(new URL(req.url).searchParams.get('week') || '').replace(/[^\dW-]/g, '');
    const ck = new Request('https://cache.local/aula-hw/' + week);
    const hit = await caches.default.match(ck); if (hit && !new URL(req.url).searchParams.get('force')) return json(env, await hit.json());
    try {
      await aulaReady(env);
      const tok = await aulaCall(env, 'aulaToken.getAulaToken&widgetId=0004');
      const ctxd = await aulaCall(env, 'profiles.getProfileContext&portalrole=guardian');
      const u = 'https://app.meebook.com/aulaapi/relatedweekplan/all?currentWeekNumber=' + week + '&userProfile=guardian&childFilter[]=' + AULA_MEM.kids.map((k) => k.uid).join('&childFilter[]=') + '&institutionFilter[]=' + AULA_MEM.insts.join('&institutionFilter[]=');
      const r = await fetch(u, { headers: { authorization: 'Bearer ' + tok, accept: 'application/json', sessionuuid: (ctxd && ctxd.userId) || '', 'x-version': '1.0', origin: 'https://www.aula.dk', referer: 'https://www.aula.dk/' } });
      const j = JSON.parse(await r.text());
      if (!Array.isArray(j)) return json(env, { error: 'Meebook svarede ikke som forventet', persons: [] });
      const persons = j.map((p) => { const first = String(p.name || '').split(' ')[0].toLowerCase(); const kid = AULA_MEM.kids.find((k) => String(k.short || k.name).split(' ')[0].toLowerCase() === first || String(k.name).split(' ')[0].toLowerCase() === first);
        return { kid: kid ? kid.id : null, name: p.name || '', days: (p.weekPlan || []).map((d) => ({ date: d.date || '', tasks: (d.tasks || []).map((t) => ({ type: t.type || '', subject: t.pill && t.pill !== 'Ingen fag tilknyttet' ? t.pill : '', group: t.group || '', author: t.author || '', text: aulaText(t.content || t.title || '').slice(0, 2000) })) })) }; });
      const out = { week, persons, at: Date.now() };
      ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=1800' } })));
      return json(env, out);
    } catch (e) { return json(env, { error: e.message, persons: [] }, 502); }
  }
  // 3) Data: børn, kalender, beskeder og opslag (gemmes 5 min i workerens cache)
  if (path === '/aula/data') {
    const ck = new Request('https://cache.local/aula-data');
    if (!new URL(req.url).searchParams.get('force')) { const hit = await caches.default.match(ck); if (hit) return json(env, await hit.json()); }
    try {
      await aulaReady(env);
      const kidIds = AULA_MEM.kids.map((k) => k.id); const ids = kidIds.concat(AULA_MEM.me);
      const day = (d) => d.toISOString().slice(0, 10) + ' 00:00:00.0000+0000';
      const from = new Date(Date.now() - 7 * 86400000); const errs = [];
      // Kalenderen hentes i bidder af 14 dage (Aula begrænser perioden), 8 uger frem
      const evs = []; for (let i = 0; i < 5; i++) { const a = new Date(from.getTime() + i * 14 * 86400000); const z = new Date(a.getTime() + 14 * 86400000);
        try { const d = await aulaCall(env, 'calendar.getEventsByProfileIdsAndResourceIds', { body: { instProfileIds: ids, resourceIds: [], start: day(a), end: day(z) } }); (d || []).forEach((e) => evs.push(e)); } catch (e) { errs.push('kalender: ' + e.message); break; } }
      const seen = new Set();
      const events = evs.filter((e) => { if (seen.has(e.id)) return false; seen.add(e.id); return true; }).map((e) => ({ id: e.id, type: e.type || '', title: e.title || '', start: e.startDateTime, end: e.endDateTime, allDay: !!e.allDay, place: ((e.primaryResource || {}).name) || e.primaryResourceText || '', kids: (e.belongsToProfiles || []).filter((x) => kidIds.includes(x)), inst: e.institutionName || '', creator: e.creatorName || '', response: e.responseRequired ? (e.responseStatus || 'waiting') : '',
        ...(e.type === 'lesson' && e.lesson ? { status: e.lesson.lessonStatus || '', teachers: (e.lesson.participants || []).map((p) => ({ id: p.teacherId || null, n: p.teacherName || p.teacherInitials || '', i: p.teacherInitials || '', sub: p.participantRole === 'substituteTeacher' })) } : {}) }));
      let threads = []; try { const t = await aulaCall(env, 'messaging.getThreads&sortOn=date&orderDirection=desc&page=0'); threads = ((t && t.threads) || []).slice(0, 20).map((x) => { const lm = x.latestMessage || {}; const kp = (x.regardingChildren || []).map((c) => c.profileId); return { id: x.id, sub: x.subscriptionId || x.id, subject: x.subject || '', read: !!x.read, kidIds: AULA_MEM.kids.filter((k) => kp.includes(k.pid)).map((k) => k.id), at: lm.sendDateTime || x.latestMessageDateTime || '', from: ((lm.sender || {}).fullName) || '', text: aulaText((lm.text || {}).html || lm.text || '').slice(0, 400), kids: (x.regardingChildren || []).map((c) => c.displayName || c.name || '').filter(Boolean) }; }); } catch (e) { errs.push('beskeder: ' + e.message); }
      // Aula sætter ofte begge børn på en besked, selv om den kun gælder den ene. Modtagerne står med deres børns klasser
      // (fx "Benjamin 8AM, Tobias 5BM"): et barn regnes kun med, hvis mindst én modtager KUN har børn på barnets årgang.
      const grade = (c) => { const m = /^(\d{1,2}|0)/.exec(String(c || '').trim()); return m ? m[1] : null; };
      const classesOf = (meta) => (String(meta || '').match(/\b(\d{1,2}[A-ZÆØÅ]{1,3}|0[A-ZÆØÅ]{1,2})\b/g) || []);
      await Promise.all(threads.filter((t) => t.kidIds.length > 1).slice(0, 20).map(async (t) => {
        if (AULA_MEM.threadKids[t.id]) { t.kidIds = AULA_MEM.threadKids[t.id]; return; }
        try {
          const d = await aulaCall(env, 'messaging.getMessagesForThread&threadId=' + t.id + '&page=0');
          const kids = AULA_MEM.kids.filter((k) => t.kidIds.includes(k.id)); const firsts = kids.map((k) => String(k.name).split(' ')[0].toLowerCase());
          const recs = (d.recipients || []).map((r) => String(r.metadata || '')).filter((m) => !firsts.every((f) => m.toLowerCase().includes(f))); // ikke jer selv
          const keep = kids.filter((k) => { const g = grade(AULA_MEM.kidClass[k.pid]); if (!g) return true; return recs.some((m) => { const cs = classesOf(m); return cs.length && cs.every((c) => grade(c) === g); }); }).map((k) => k.id);
          if (keep.length) { t.kidIds = keep; AULA_MEM.threadKids[t.id] = keep; }
        } catch (e) { /* behold Aulas egen angivelse */ }
      }));
      let posts = []; try { const p = await aulaCall(env, 'posts.getAllPosts&parent=profile&index=0&limit=10&' + ids.map((i) => 'institutionProfileIds[]=' + i).join('&')); posts = ((p && p.posts) || []).map((x) => ({ id: x.id, title: x.title || '', at: x.publishAt || x.timestamp || '', from: ((x.ownerProfile || {}).fullName) || '', text: aulaText((x.content || {}).html || '').slice(0, 4000), important: !!x.isImportant, files: ((x.attachments || []).length) || 0,
        // Vedhæftede filer: Aula giver tidsbegrænsede links (et par timer) – de vises i easyHome
        atts: aulaAtts(x.attachments) })); } catch (e) { errs.push('opslag: ' + e.message); }
      const out = { connected: true, kids: AULA_MEM.kids, events, threads, posts, errors: errs, at: Date.now() };
      ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=300' } })));
      return json(env, out);
    } catch (e) {
      if (e.status === 400 || e.status === 401) { await env.DASH_KV.delete('aula_tok'); AULA_MEM.tok = null; return json(env, { connected: false, expired: true }); }
      return json(env, { error: e.message }, 502);
    }
  }
  return json(env, { error: 'Ukendt' }, 404);
}
// Hvem trænede du med? TrainSoft viser kun deltagere på kommende hold, så listen på dine bookede hold gemmes
// løbende frem til holdstart (KV skrives sparsomt: højst hvert 15. min tæt på start, ellers hver 6. time).
const TS_PEOPLE = {};
async function tsPeopleSave(env, cred, evs) {
  const mine = evs.filter((e) => e.booked && e.start); if (!mine.length) return;
  const key = 'ts_people:' + cred.email.toLowerCase();
  let st = TS_PEOPLE[key]; if (!st) { try { st = JSON.parse((await env.DASH_KV.get(key)) || 'null'); } catch (e) { st = null; } st = st || { ev: {}, saved: 0 }; TS_PEOPLE[key] = st; }
  const now = Date.now(); let changed = false; let soon = false;
  mine.forEach((e) => { const t = Date.parse(e.start); if (t < now - 2 * 3600000) return; // holdet er i gang/slut – behold det gemte
    const names = (e.people || []).filter((p) => !p.me && !p.w).map((p) => p.n).filter(Boolean);
    const prev = st.ev[e.id]; if (!prev || prev.n.join('|') !== names.join('|')) { st.ev[e.id] = { n: names, t: now }; changed = true; if (t - now < 3 * 3600000) soon = true; } });
  if (!changed || now - (st.saved || 0) < (soon ? 15 * 60000 : 6 * 3600000)) return;
  const ids = Object.keys(st.ev); if (ids.length > 1500) ids.sort((a, b) => st.ev[a].t - st.ev[b].t).slice(0, ids.length - 1500).forEach((k) => delete st.ev[k]);
  st.saved = now;
  try { await env.DASH_KV.put(key, JSON.stringify(st)); } catch (e) { st.saved = 0; }
}
async function trainsoft(req, env, ctx, path) {
  if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
  const cred = JSON.parse((await env.DASH_KV.get('ts_cred')) || 'null');
  try {
    if (path === '/trainsoft/connect' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const c = { site: String(b.site || 'claussloth').toLowerCase().replace(/[^a-z0-9-]/g, ''), email: String(b.email || '').trim(), password: String(b.password || '') };
      if (!c.site || !c.email || !c.password) return json(env, { error: 'Udfyld e-mail og adgangskode' }, 400);
      await tsLogin(env, c); await env.DASH_KV.put('ts_cred', JSON.stringify(c));
      return json(env, { ok: true, site: c.site });
    }
    if (path === '/trainsoft/disconnect' && req.method === 'POST') { TS_MEM = null; await env.DASH_KV.delete('ts_cred'); await env.DASH_KV.delete('ts_sess'); return json(env, { ok: true }); }
    if (!cred) return json(env, { connected: false });
    if (path === '/trainsoft/status') return json(env, { connected: true, site: cred.site, email: cred.email });
    const base = `https://${cred.site}.trainsoft.dk`;
    if (path === '/trainsoft/list') {
      const q = new URL(req.url).searchParams; const p = new URLSearchParams();
      p.set('events', ['all', 'booked', 'no_waiting_list'].includes(q.get('events')) ? q.get('events') : 'all');
      ['date', 'center', 'type', 'trainer'].forEach((k) => { const v = q.get(k); if (v && /^[\w,-]{1,40}$/.test(v)) p.set(k, v); });
      p.set('page', String(Math.max(1, Math.min(30, +q.get('page') || 1))));
      const j = await tsPage(env, cred, '/booking/bctrain?' + p.toString());
      const P = j.props; const EV = P.events || {}; const evs = (EV.data || EV.events || []).map((e) => tsEvent(e, base)); // ny form: events.data + next_page_url
      ctx.waitUntil(tsPeopleSave(env, cred, evs).catch(() => {}));
      return json(env, { connected: true, site: cred.site, events: evs, pagination: EV.pagination || { showNextPage: !!EV.next_page_url, total: EV.total || evs.length },
        filters: { centers: (P.filters || {}).centers || [], types: (P.filters || {}).event_types || [], trainers: (P.filters || {}).trainers || [], dates: (P.filters || {}).dates || [] }, filter: P.filter || {},
        cancellations: P.cancellations || 0, cancellationsNext: P.cancellations_next_month || 0, maxCancellations: P.max_cancellations || 0, flash: P.flash || {} });
    }
    // Træningshistorik (tidligere hold) – gemmes 1 time i workerens cache (ikke KV)
    if (path === '/trainsoft/history') {
      const ck = new Request('https://cache.local/ts-history3/' + cred.site + '/' + encodeURIComponent(cred.email));
      if (!new URL(req.url).searchParams.get('force')) { const hit = await caches.default.match(ck); if (hit) return json(env, await hit.json()); }
      const [j, d] = await Promise.all([tsPage(env, cred, '/past-events'), tsPage(env, cred, '/').catch(() => ({}))]);
      const fresh = ((j.props || {}).events || []).filter((e) => !e.future && !e.cancelled && !e.canceled && !e.cancelled_at && !(e.booking && !tsActive(e.booking)) && !/cancel|annul|afmeld/i.test(String(e.status || ''))).map((e) => ({ id: e.id, start: e.start, end: e.end, title: (e.type || {}).title || e.title || '', trainer: (e.employees || [])[0] || '', center: e.center || '', wait: !!e.waiting_list }));
      // TrainSoft viser kun ca. 6 måneder tilbage – ældre hold gemmes i KV, så historikken vokser fremover (skrives højst hver 12. time)
      const hk = 'ts_hist:' + cred.email.toLowerCase();
      let old = { events: [], saved: 0 }; try { old = JSON.parse((await env.DASH_KV.get(hk)) || 'null') || old; } catch (e) { /* ignorer */ }
      const byId = new Map((old.events || []).map((e) => [e.id, e])); let added = 0;
      fresh.forEach((e) => { if (!byId.has(e.id)) added++; byId.set(e.id, e); });
      const events = [...byId.values()].sort((a, b) => (a.start < b.start ? -1 : 1));
      if (added && Date.now() - (old.saved || 0) > 12 * 3600000) { try { await env.DASH_KV.put(hk, JSON.stringify({ events, saved: Date.now() })); } catch (e) { /* lageret er fyldt – prøves igen senere */ } }
      let pp = TS_PEOPLE['ts_people:' + cred.email.toLowerCase()]; if (!pp) { try { pp = JSON.parse((await env.DASH_KV.get('ts_people:' + cred.email.toLowerCase())) || 'null'); } catch (e) { pp = null; } }
      if (pp && pp.ev) events.forEach((e) => { const x = pp.ev[e.id]; if (x) e.people = x.n; });
      const st = (d.props || {}).stats || {};
      const out = { connected: true, events, stats: { total: st.checkins_total, year: st.checkins_year, month: st.checkins_month, lastMonth: st.checkins_last_month, week: st.checkins_week, lastWeek: st.checkins_last_week, bookings: st.bc_train_bookings_total }, at: Date.now() };
      ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=900' } })));
      return json(env, out);
    }
    // Målinger (fremskridt). Ændrer sig sjældent – gemmes 30 min i workerens cache (ikke KV).
    if (path === '/trainsoft/progress') {
      const ck = new Request('https://cache.local/ts-progress2/' + cred.site + '/' + encodeURIComponent(cred.email));
      if (!new URL(req.url).searchParams.get('force')) { const hit = await caches.default.match(ck); if (hit) return json(env, await hit.json()); }
      const M = await tsPage(env, cred, '/measurements');
      const ser = new Map(); const day = (d) => String(d || '').slice(0, 10);
      const add = (key, title, unit, group, d, v, lower) => { if (typeof v !== 'number' || !d) return; if (!ser.has(key)) ser.set(key, { key, title, unit: unit || '', group, lower, points: [] }); ser.get(key).points.push({ d, v: Math.round(v) / 100 }); };
      Object.entries((M.props || {}).measurements || {}).forEach(([grp, list]) => (list || []).forEach((m) => (m.fields || []).forEach((f) => { if (f.type === 'number' && f.key !== 'height') add('m:' + f.key, f.title, f.unit, /cm/i.test(grp) ? 'cm' : 'krop', day(m.date), f.value); })));
      const out = { connected: true, series: [...ser.values()].map((x) => ({ ...x, points: x.points.sort((a, b) => (a.d < b.d ? -1 : 1)) })), at: Date.now() };
      ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=1800' } })));
      return json(env, out);
    }
    if ((path === '/trainsoft/book' || path === '/trainsoft/cancel') && req.method === 'POST') {
      const b = await req.json().catch(() => ({})); const id = +b.id; if (!id) return json(env, { error: 'Mangler hold' }, 400);
      const j = await tsPage(env, cred, '/booking/bctrain', { method: path.endsWith('book') ? 'POST' : 'DELETE', body: { event_id: id } });
      const f = (j.props || {}).flash || {}; const errs = Object.values((j.props || {}).errors || {}).flat().filter(Boolean);
      if (errs.length) return json(env, { error: String(errs[0]) }, 409);
      if (f['notify-type'] === 'error' || f['notify-type'] === 'danger') return json(env, { error: f['notify-message'] || 'TrainSoft afviste' }, 409);
      return json(env, { ok: true, message: f['notify-message'] || '' });
    }
    return json(env, { error: 'Ukendt' }, 404);
  } catch (e) { return json(env, { error: e.message }, e.status === 401 ? 422 : 502); }
}

/* ---------- Somfy (Connexoon/TaHoma via Somfys sky, samme login som TaHoma-appen) ---------- */
const SOMFY_AUTH = 'https://accounts.somfy.com/oauth/oauth/v2/token/jwt';
const SOMFY_CID = '0d8e920c-1478-11e7-a377-02dd59bd3041_1ewvaqmclfogo4kcsoo0c8k4kso884owg08sg8c40sk4go4ksg';
const SOMFY_CSEC = '12k73w1n540g8o4cokg0cw84cog840k84cwggscwg884004kgk'; // offentlig app-nøgle (samme som Somfys egen app)
const OVERKIZ = 'https://ha101-1.overkiz.com/enduser-mobile-web/enduserAPI/';
const COVER_CLASSES = ['ExteriorScreen', 'Screen', 'Awning', 'RollerShutter', 'Pergola', 'Curtain', 'VenetianBlind', 'ExteriorVenetianBlind', 'Window', 'GarageDoor', 'Gate', 'Shutter', 'SwingingShutter'];
const somfyReady = (env) => !!(env.SOMFY_USER && env.SOMFY_PASSWORD && env.DASH_KV);
async function somfyToken(env, force = false) {
  const saved = JSON.parse((await env.DASH_KV.get('somfy_token')) || 'null');
  if (!force && saved && saved.exp > Date.now() + 60000) return saved.access;
  const grant = async (form) => {
    const r = await fetch(SOMFY_AUTH, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: SOMFY_CID, client_secret: SOMFY_CSEC, ...form }) });
    const j = await r.json().catch(() => ({}));
    if (!j.access_token) throw new Error(j.message === 'error.invalid.grant' ? 'Forkert Somfy-login' : 'Somfy svarede ikke (' + r.status + ')');
    const t = { access: j.access_token, refresh: j.refresh_token || '', exp: Date.now() + (j.expires_in || 3600) * 1000 };
    await env.DASH_KV.put('somfy_token', JSON.stringify(t));
    return t.access;
  };
  if (!force && saved && saved.refresh) { try { return await grant({ grant_type: 'refresh_token', refresh_token: saved.refresh }); } catch (e) { /* log ind igen */ } }
  return grant({ grant_type: 'password', username: env.SOMFY_USER, password: env.SOMFY_PASSWORD });
}
async function overkiz(env, path, opts = {}) {
  let tok = await somfyToken(env);
  const call = (t) => fetch(OVERKIZ + path, { ...opts, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  let r = await call(tok);
  if (r.status === 401) { tok = await somfyToken(env, true); r = await call(tok); }
  const text = await r.text();
  if (!r.ok) throw new Error('Somfy-fejl ' + r.status + (text ? ': ' + text.slice(0, 120) : ''));
  return text ? JSON.parse(text) : {};
}
async function somfy(req, env, path) {
  if (!somfyReady(env)) return json(env, { configured: false, error: 'Somfy er ikke sat op i workeren (SOMFY_USER og SOMFY_PASSWORD)' }, path === '/somfy/status' ? 200 : 501);
  try {
    if (path === '/somfy/status') { await somfyToken(env); return json(env, { configured: true, ok: true }); }
    if (path === '/somfy/devices') {
      const list = await overkiz(env, 'setup/devices');
      const st = (d, n) => { const x = (d.states || []).find((s) => s.name === n); return x ? x.value : null; };
      const devices = list.filter((d) => COVER_CLASSES.includes(d.uiClass) || /Screen|Awning|Shutter|Blind/i.test(d.controllableName || '')).map((d) => ({
        url: d.deviceURL, label: d.label, ui: d.uiClass, rts: /^rts:/.test(d.deviceURL),
        commands: ((d.definition && d.definition.commands) || []).map((c) => c.commandName),
        closure: st(d, 'core:ClosureState') ?? st(d, 'core:DeploymentState'), moving: st(d, 'core:MovingState') === true,
        available: st(d, 'core:StatusState') !== 'unavailable'
      }));
      return json(env, { devices });
    }
    if (path === '/somfy/exec' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const cmds = { open: 'open', close: 'close', stop: 'stop', my: 'my', up: 'up', down: 'down', setClosure: 'setClosure', setDeployment: 'setDeployment' };
      const urls = (Array.isArray(b.urls) ? b.urls : [b.url]).filter((u) => typeof u === 'string' && /^(io|rts|ogp|zigbee|hue|enocean|internal):\/\//.test(u)).slice(0, 30);
      if (!urls.length || !cmds[b.command]) return json(env, { error: 'Ugyldig kommando' }, 400);
      const params = b.value === undefined ? [] : [Math.max(0, Math.min(100, Math.round(+b.value)))];
      const r = await overkiz(env, 'exec/apply', { method: 'POST', body: JSON.stringify({ label: 'easyHome', actions: urls.map((u) => ({ deviceURL: u, commands: [{ name: cmds[b.command], parameters: params }] })) }) });
      return json(env, { ok: true, execId: r.execId || null });
    }
    return json(env, { error: 'Ukendt' }, 404);
  } catch (e) { return json(env, { error: e.message }, 502); }
}

/* ---------- Køretid til næste aftale ---------- */
// Finder adressen (stedet i kalenderen) og beregner køretiden hjemmefra. Med TOMTOM_KEY: med trafik og ankomsttid.
const UA = { 'User-Agent': 'easyHome/1.0 (privat familie-dashboard)' };
// near = {lat, lon}: opslaget foretrækker steder tæt på (så fx "Pakhusgården" bliver den i Odense, ikke den i Struer)
// strict: kun et sikkert match på hele teksten (til kalenderaftaler) – ellers intet forslag
async function geocode(env, q, near, strict) {
  const key = 'geo_' + (strict ? 's|' : '') + (near ? Math.round(near.lat * 10) / 10 + ',' + Math.round(near.lon * 10) / 10 + '|' : '') + q.toLowerCase().slice(0, 200);
  const hit = env.DASH_KV && (await env.DASH_KV.get(key));
  if (hit) return JSON.parse(hit);
  const tries = strict ? [q.replace(/\n/g, ', ')] : [q, q.split(/\n|, /).slice(1).join(', ')].filter((x, i, a) => x && a.indexOf(x) === i);
  let found = null;
  for (const t of tries) {
    if (env.TOMTOM_KEY) {
      const r = await fetch(`https://api.tomtom.com/search/2/search/${encodeURIComponent(t)}.json?key=${env.TOMTOM_KEY}&countrySet=DK&limit=1&language=da-DK${near ? `&lat=${near.lat}&lon=${near.lon}` : ''}`).then((x) => x.json()).catch(() => null);
      const p = r && r.results && r.results[0]; if (p && strict && !((p.matchConfidence && p.matchConfidence.score >= 0.85) || (!p.matchConfidence && p.score >= 5))) break; if (p) { found = { lat: p.position.lat, lon: p.position.lon, name: (p.poi && p.poi.name) || (p.address && p.address.freeformAddress) || t }; break; }
    } else {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=dk&q=${encodeURIComponent(t)}${near ? `&viewbox=${near.lon - 1.2},${near.lat + 0.8},${near.lon + 1.2},${near.lat - 0.8}` : ''}`, { headers: UA }).then((x) => x.json()).catch(() => null);
      const p = r && r[0]; if (p && strict && !(+p.importance >= 0.2 || /house|building|amenity|shop|office|leisure|tourism|place|village|town|city|suburb|hamlet|road/.test(p.addresstype || p.type || ''))) break; if (p) { found = { lat: +p.lat, lon: +p.lon, name: p.name || t }; break; }
    }
  }
  if (env.DASH_KV) await env.DASH_KV.put(key, JSON.stringify(found), { expirationTtl: found ? 60 * 60 * 24 * 30 : 60 * 60 * 24 });
  return found;
}
// Forenkler en rute til et punkt ca. hver 150 m (højst 2000 punkter)
function thin(pts) {
  const out = []; let last = null;
  for (const p of pts) { if (!last || Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) > 0.0016) { out.push([+p[0].toFixed(5), +p[1].toFixed(5)]); last = p; } }
  if (pts.length && out[out.length - 1] !== pts[pts.length - 1]) out.push([+pts[pts.length - 1][0].toFixed(5), +pts[pts.length - 1][1].toFixed(5)]);
  const step = Math.ceil(out.length / 2000); return step > 1 ? out.filter((_, i) => i % step === 0) : out;
}
async function route(req, env, ctx) {
  const p = new URL(req.url).searchParams;
  const [flat, flon] = (p.get('from') || '').split(',').map(Number);
  const to = (p.get('to') || '').trim().slice(0, 300); const at = p.get('at') || '';
  if (!isFinite(flat) || !isFinite(flon) || !to) return json(env, { error: 'Mangler fra/til' }, 400);
  const ck = new Request('https://cache.easyhome/route5/' + encodeURIComponent([flat.toFixed(3), flon.toFixed(3), to, at.slice(0, 15), p.get('strict') || ''].join('|')));
  const hit = await caches.default.match(ck);
  if (hit) { const o = new Response(hit.body, hit); for (const [k, v] of Object.entries(cors(env))) o.headers.set(k, v); return o; }
  const ll = /^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/.exec(to);
  const dest = ll ? { lat: +ll[1], lon: +ll[2], name: '' } : await geocode(env, to, { lat: flat, lon: flon }, p.get('strict') === '1');
  let out = { found: !!dest };
  if (dest) {
    if (env.TOMTOM_KEY) {
      const arrive = at && new Date(at) > new Date(Date.now() + 10 * 60000) ? `&arriveAt=${encodeURIComponent(new Date(at).toISOString())}` : '';
      const r = await fetch(`https://api.tomtom.com/routing/1/calculateRoute/${flat},${flon}:${dest.lat},${dest.lon}/json?key=${env.TOMTOM_KEY}&traffic=true&travelMode=car&sectionType=traffic&instructionsType=coded&language=da-DK${arrive}`).then((x) => x.json()).catch(() => null);
      const s = r && r.routes && r.routes[0] && r.routes[0].summary;
      // Selve vejen (forenklet) og trafikken langs den (kø, uheld, vejarbejde, spærringer) – kun på ruten, ikke sideveje
      const pts = s ? ((r.routes[0].legs || [])[0] || {}).points || [] : [];
      const sections = ((s && r.routes[0].sections) || []).filter((x) => x.sectionType === 'TRAFFIC').map((x) => {
        const cause = ((x.tec || {}).causes || [])[0] || {}; const c = cause.mainCauseCode;
        const kind = c === 2 ? 'uheld' : c === 3 || c === 4 ? 'vejarbejde' : c === 5 || x.simpleCategory === 'ROAD_CLOSURE' ? 'spaerring' : x.simpleCategory === 'ROAD_WORK' ? 'vejarbejde' : x.simpleCategory === 'JAM' || c === 1 ? 'koe' : 'haendelse';
        const mid = pts[Math.floor(((x.startPointIndex || 0) + (x.endPointIndex || 0)) / 2)] || pts[0] || {};
        return { kind, delayMin: Math.round((x.delayInSeconds || 0) / 60), mag: x.magnitudeOfDelay || 0, lat: mid.latitude, lon: mid.longitude };
      }).filter((x) => x.lat && (x.kind !== 'haendelse' || x.delayMin >= 3) && (x.kind !== 'koe' || x.delayMin >= 2 || x.mag >= 2));
      out.points = thin(pts.map((q) => [q.latitude, q.longitude])); out.sections = sections;
      // Hvilke veje ruten kører på (vejnumre og navne fra vejvisningen) – så en spærring på en vej, der krydser under motorvejen, ikke tælles med
      out.roads = (((s && r.routes[0].guidance) || {}).instructions || []).map((g) => ({ lat: (g.point || {}).latitude, lon: (g.point || {}).longitude, nums: g.roadNumbers || [], street: g.street || '' })).filter((g) => g.lat && (g.nums.length || g.street));
      if (s) out = { ...out, found: true, place: dest.name, lat: dest.lat, lon: dest.lon, min: Math.round(s.travelTimeInSeconds / 60), km: Math.round(s.lengthInMeters / 100) / 10, delayMin: Math.round((s.trafficDelayInSeconds || 0) / 60), departAt: s.departureTime || null, traffic: true };
    } else {
      const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${flon},${flat};${dest.lon},${dest.lat}?overview=full&geometries=geojson`, { headers: UA }).then((x) => x.json()).catch(() => null);
      const rt = r && r.routes && r.routes[0];
      if (rt) out = { points: thin(((rt.geometry || {}).coordinates || []).map((c) => [c[1], c[0]])), sections: [], found: true, place: dest.name, lat: dest.lat, lon: dest.lon, min: Math.round(rt.duration / 60), km: Math.round(rt.distance / 100) / 10, traffic: false };
    }
  }
  const res = new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + (out.traffic ? 600 : 3600) } });
  ctx.waitUntil(caches.default.put(ck, res.clone()));
  const o = new Response(res.body, res); for (const [k, v] of Object.entries(cors(env))) o.headers.set(k, v); return o;
}

/* ---------- Sonos ---------- */
const sonosReady = (env) => !!(env.SONOS_CLIENT_ID && env.SONOS_CLIENT_SECRET && env.DASH_KV);
const basic = (env) => 'Basic ' + btoa(env.SONOS_CLIENT_ID + ':' + env.SONOS_CLIENT_SECRET);
const callbackUrl = (req) => new URL(req.url).origin + '/sonos/callback';

async function tokenRequest(env, params) {
  const r = await fetch(SONOS_AUTH + '/access', {
    method: 'POST',
    headers: { Authorization: basic(env), 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: new URLSearchParams(params).toString()
  });
  if (!r.ok) throw new Error('Sonos token-fejl ' + r.status + ': ' + (await r.text()).slice(0, 200));
  const t = await r.json();
  return { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: Date.now() + (t.expires_in || 86400) * 1000 };
}

// Sonos-login holdes i hukommelsen (og i Cloudflares cache) – lageret læses kun ved opstart og skrives kun ved fornyelse.
// Fejler lageret (fx når dagens kvote er brugt), kører Sonos videre på den kopi, workeren allerede har.
let SONOS_MEM = { t: null, err: '' };
const SONOS_CK = new Request('https://cache.local/sonos-tok');
async function sonosLoad(env) {
  if (SONOS_MEM.t) return SONOS_MEM.t;
  let raw = null; try { raw = await env.DASH_KV.get('sonos_tokens'); } catch (e) { /* lageret svarer ikke */ }
  if (!raw) { try { const c = await caches.default.match(SONOS_CK); if (c) raw = await c.text(); } catch (e) { /* ingen cache */ } }
  if (raw) SONOS_MEM.t = JSON.parse(raw);
  return SONOS_MEM.t;
}
async function sonosStore(env, t) {
  SONOS_MEM.t = t; const raw = JSON.stringify(t);
  try { await caches.default.put(SONOS_CK, new Response(raw, { headers: { 'Cache-Control': 'max-age=2592000' } })); } catch (e) { /* ignorer */ }
  try { await env.DASH_KV.put('sonos_tokens', raw); } catch (e) { /* cachen og hukommelsen bærer indtil næste gang */ }
}
let SONOS_REFRESH = null;
const SONOS_C = new Map(); let SONOS_BACKOFF = 0;
async function getToken(env) {
  let t = await sonosLoad(env);
  if (!t) return null;
  if (Date.now() > t.expires_at - 120000) {
    // Kun én fornyelse ad gangen, selv om flere skærme spørger samtidig
    SONOS_REFRESH = SONOS_REFRESH || (async () => {
      try { const n = await tokenRequest(env, { grant_type: 'refresh_token', refresh_token: t.refresh_token }); const nt = { ...n, refresh_token: n.refresh_token || t.refresh_token }; await sonosStore(env, nt); SONOS_MEM.err = ''; return nt; }
      catch (e) { SONOS_MEM.err = e.message; // Måske har en anden worker-instans allerede fornyet – læs lageret igen
        try { const raw = await env.DASH_KV.get('sonos_tokens'); const o = raw && JSON.parse(raw); if (o && o.refresh_token !== t.refresh_token) { SONOS_MEM.t = o; SONOS_MEM.err = ''; return o; } } catch (x) { /* ignorer */ }
        throw e; }
      finally { setTimeout(() => { SONOS_REFRESH = null; }, 0); }
    })();
    t = await SONOS_REFRESH;
  }
  return t.access_token;
}

async function sonos(req, env, path) {
  if (!sonosReady(env)) return json(env, { error: 'Sonos er ikke sat op i workeren (SONOS_CLIENT_ID, SONOS_CLIENT_SECRET, DASH_KV)' }, 501);

  if (path === '/sonos/callback') {
    const p = new URL(req.url).searchParams;
    const state = p.get('state') || '';
    const saved = await env.DASH_KV.get('sonos_state_' + state);
    if (!saved) return new Response('Login udløbet – start forfra fra dashboardet.', { status: 400 });
    await env.DASH_KV.delete('sonos_state_' + state);
    const back = JSON.parse(saved).returnTo;
    try {
      const t = await tokenRequest(env, { grant_type: 'authorization_code', code: p.get('code') || '', redirect_uri: callbackUrl(req) });
      SONOS_MEM.err = ''; await sonosStore(env, t);
      return Response.redirect(back + '?sonos=ok', 302);
    } catch (e) {
      return Response.redirect(back + '?sonos=fejl', 302);
    }
  }

  if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401);

  if (path === '/sonos/status') { const t = await sonosLoad(env).catch(() => null); return json(env, { connected: !!t, error: SONOS_MEM.err || undefined }); }
  if (path === '/sonos/logout' && req.method === 'POST') { SONOS_MEM = { t: null, err: '' }; try { await caches.default.delete(SONOS_CK); } catch (e) { /* ignorer */ } await env.DASH_KV.delete('sonos_tokens'); return json(env, { ok: true }); }
  if (path === '/sonos/login-url' && req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    let returnTo = String(body.returnTo || env.APP_ORIGIN || '');
    if (env.APP_ORIGIN && !returnTo.startsWith(env.APP_ORIGIN)) returnTo = env.APP_ORIGIN;
    returnTo = returnTo.split('?')[0];
    const state = crypto.randomUUID();
    await env.DASH_KV.put('sonos_state_' + state, JSON.stringify({ returnTo }), { expirationTtl: 600 });
    const q = new URLSearchParams({ client_id: env.SONOS_CLIENT_ID, response_type: 'code', state, scope: 'playback-control-all', redirect_uri: callbackUrl(req) });
    return json(env, { url: SONOS_AUTH + '?' + q.toString() });
  }
  if (path.startsWith('/sonos/api/')) {
    const sub = path.slice('/sonos/api'.length);
    if (!/^\/(households|groups|players|favorites|playlists|playbackSessions)[A-Za-z0-9_:.%/-]*$/.test(sub) || /%2f|\.\./i.test(sub)) return json(env, { error: 'Ugyldig Sonos-sti' }, 400);
    const out = (text, status, hit) => new Response(text || '{}', { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Sonos-Cache': hit || 'miss', ...cors(env) } }); // skærmene må ikke gemme Sonos-svar (en gemt 410 låste vægskærmen)
    // Alle skærme deler svarene: samme spørgsmål inden for få sekunder besvares fra cachen (Sonos har en kvote pr. minut)
    const ck = new Request('https://cache.local/sonos' + sub);
    const ttl = /favorites|playlists|^\/households$/.test(sub) ? 300 : /\/groups$/.test(sub) ? 20 : 6;
    if (req.method === 'GET') {
      const m = SONOS_C.get(sub);
      if (m && (Date.now() - m.at < ttl * 1000 || Date.now() < SONOS_BACKOFF)) return out(m.text, 200, 'mem');
      if (Date.now() >= SONOS_BACKOFF) { try { const c = await caches.default.match(ck); if (c) { const text = await c.text(); SONOS_C.set(sub, { text, at: Date.now() - 1000 }); return out(text, 200, 'cache'); } } catch (e) { /* ignorer */ } }
      if (Date.now() < SONOS_BACKOFF) return json(env, { error: 'Sonos beder os vente lidt (kvote) – prøver igen om ' + Math.ceil((SONOS_BACKOFF - Date.now()) / 1000) + ' sek.' }, 429);
    }
    let token = null; try { token = await getToken(env); } catch (e) { return json(env, { error: 'Sonos-login kunne ikke fornyes: ' + e.message }, 503); }
    if (!token) return json(env, { error: 'Sonos er ikke forbundet' }, 422);
    const up = await fetch(SONOS_API + sub, {
      method: req.method,
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: req.method === 'POST' ? await req.text() : undefined
    });
    const text = await up.text();
    if (up.status === 429 || /Quota violation/i.test(text)) {
      SONOS_BACKOFF = Date.now() + 60000; // hold igen et minut – svar fra det, vi allerede har
      const m = SONOS_C.get(sub); if (m && req.method === 'GET') return out(m.text, 200, 'stale');
      return json(env, { error: 'Sonos beder os vente lidt (kvote) – prøver igen om et minut' }, 429);
    }
    if (req.method === 'GET' && up.ok) { SONOS_C.set(sub, { text, at: Date.now() }); if (SONOS_C.size > 200) SONOS_C.clear(); try { await caches.default.put(ck, new Response(text, { headers: { 'Cache-Control': 'max-age=' + ttl } })); } catch (e) { /* ignorer */ } }
    if (req.method === 'POST') { // efter et tryk skal alle skærme se det nye med det samme
      SONOS_C.clear();
      const g = /^\/groups\/([^/]+)/.exec(sub); if (g) await Promise.all(['/playback', '/playbackMetadata', '/groupVolume'].map((x) => caches.default.delete(new Request('https://cache.local/sonos/groups/' + g[1] + x)).catch(() => {})));
    }
    return out(text, up.status);
  }
  return json(env, { error: 'Ukendt' }, 404);
}

// ---------- Strøm: elpriser fra Energi Data Service og forbrug/tariffer fra Eloverblik ----------
const ELO = 'https://api.eloverblik.dk/customerapi/api';
async function eloToken(env, fresh = false) {
  if (!fresh) { const t = await env.DASH_KV.get('elo_token'); if (t) return t; }
  const r = await fetch(ELO + '/token', { headers: { Authorization: 'Bearer ' + env.ELOVERBLIK_TOKEN } });
  if (!r.ok) throw new Error('Eloverblik afviste nøglen (' + r.status + ') – lav evt. en ny på eloverblik.dk');
  const j = await r.json(); const t = j.result || j.token;
  if (!t) throw new Error('Eloverblik gav ingen adgang');
  await env.DASH_KV.put('elo_token', t, { expirationTtl: 20 * 3600 }); // gyldig i 24 timer
  return t;
}
async function eloCall(env, path, body) {
  const go = async (t) => fetch(ELO + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let r = await go(await eloToken(env));
  if (r.status === 401) r = await go(await eloToken(env, true));
  if (r.status === 429 || r.status === 503) throw new Error('Eloverblik er travl lige nu – prøv igen om lidt');
  if (!r.ok) throw new Error('Eloverblik svarede ' + r.status);
  return r.json();
}
// Forbrug fra Eloverblik (gemt i KV: afsluttede perioder længe, perioder der rører i dag kort)
async function eloUsage(env, from, to, agg) {
  const ck = 'elo_usage_' + agg + '_' + from + '_' + to; const hit = await env.DASH_KV.get(ck); if (hit) return JSON.parse(hit);
  const meter = await eloMeter(env);
  const j = await eloCall(env, `/meterdata/gettimeseries/${from}/${to}/${agg}`, { meteringPoints: { meteringPoint: [meter.id] } });
  const out = [];
  (j.result || []).forEach((x) => { const doc = x.MyEnergyData_MarketDocument || {}; (doc.TimeSeries || []).forEach((ts) => (ts.Period || []).forEach((p) => {
    const start = Date.parse(p.timeInterval && p.timeInterval.start); const res = p.resolution || '';
    const step = /PT15M/.test(res) ? 900000 : /PT1H/.test(res) ? 3600000 : 0;
    const at = (n) => { if (step) return new Date(start + n * step); const d = new Date(start + 3 * 3600000); if (/P1M/.test(res)) d.setUTCMonth(d.getUTCMonth() + n); else d.setUTCDate(d.getUTCDate() + n); return d; };
    (p.Point || []).forEach((pt) => out.push({ t: at(+pt.position - 1).toISOString(), kwh: +pt['out_Quantity.quantity'] || 0 }));
  })); });
  const res = { meter: meter.id, points: out };
  const old = Date.parse(to) < Date.now() - 3 * 86400000;
  await env.DASH_KV.put(ck, JSON.stringify(res), { expirationTtl: old ? 400 * 86400 : 3 * 3600 });
  return res;
}
async function eloMeter(env) {
  const c = await env.DASH_KV.get('elo_meter'); if (c) return JSON.parse(c);
  const j = await eloCall(env, '/meteringpoints/meteringpoints?includeAll=false');
  const mps = (j.result || []).filter((m) => (m.typeOfMP || 'E17') === 'E17'); // E17 = forbrug
  const m = mps[0] || (j.result || [])[0];
  if (!m) throw new Error('Ingen målere fundet i Eloverblik');
  const meter = { id: m.meteringPointId, grid: m.balanceSupplierName || '', net: m.gridOperatorName || m.gridOperatorID || '', postcode: m.postcode || '' };
  await env.DASH_KV.put('elo_meter', JSON.stringify(meter), { expirationTtl: 7 * 86400 });
  return meter;
}
async function el(req, env, path, ctx) {
  const q = new URL(req.url).searchParams;
  // Elprisens udvikling: gennemsnitlig spotpris pr. dag (kr/kWh uden moms). To dele, så hvert kald holder sig inden for workerens tidsgrænse:
  // part=old: Elspotprices (timepriser, 3 år tilbage til 30/9-2025 – ændrer sig aldrig, gemmes 30 dage); part=new: DayAheadPrices (kvarterpriser fra 1/10-2025, gemmes 6 timer)
  if (path === '/el/history') {
    const area = q.get('area') === 'DK2' ? 'DK2' : 'DK1'; const part = q.get('part') === 'old' ? 'old' : 'new';
    const kk = 'el_hist_' + area + '_' + part;
    const kv = await env.DASH_KV.get(kk, 'json');
    if (kv && kv.days && kv.days.length && (part === 'old' || Date.now() - kv.at < 6 * 3600000)) return json(env, kv);
    const f = encodeURIComponent(JSON.stringify({ PriceArea: [area] }));
    const from = new Date(Date.now() - 3 * 366 * 86400000).toISOString().slice(0, 10);
    const u = part === 'old' ? `https://api.energidataservice.dk/dataset/Elspotprices?start=${from}&end=2025-10-01&filter=${f}&columns=HourDK,SpotPriceDKK&limit=0`
      : `https://api.energidataservice.dk/dataset/DayAheadPrices?start=2025-10-01&end=now%2BP2D&filter=${f}&columns=TimeDK,DayAheadPriceDKK&limit=0`;
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(25000) });
      if (!r.ok) { if (kv && kv.days) return json(env, { ...kv, stale: true }); return json(env, { error: r.status === 429 ? 'Energi Data Service har travlt – prøver igen senere' : 'Energi Data Service svarede ' + r.status, days: [] }, 502); }
      const recs = (await r.json()).records || []; const tk = part === 'old' ? 'HourDK' : 'TimeDK'; const vk = part === 'old' ? 'SpotPriceDKK' : 'DayAheadPriceDKK';
      const sums = {}; for (const x of recs) { const v = x[vk]; if (typeof v !== 'number') continue; const d = x[tk].slice(0, 10); const o = sums[d] || (sums[d] = [0, 0, Infinity, -Infinity]); o[0] += v; o[1]++; if (v < o[2]) o[2] = v; if (v > o[3]) o[3] = v; }
      const days = Object.keys(sums).sort().map((d) => { const o = sums[d]; return { d, v: Math.round(o[0] / o[1]) / 1000, lo: Math.round(o[2]) / 1000, hi: Math.round(o[3]) / 1000 }; });
      const out = { area, part, days, at: Date.now() };
      if (days.length) await env.DASH_KV.put(kk, JSON.stringify(out));
      return json(env, out);
    } catch (e) { if (kv && kv.days) return json(env, { ...kv, stale: true }); return json(env, { error: e.message, days: [] }, 502); }
  }
  if (path === '/el/yearhours') {
    // Timepriser (spot, kr/kWh uden moms) for et helt år – til at regne årets faktiske strømudgift ud time for time
    const area = q.get('area') === 'DK2' ? 'DK2' : 'DK1'; const yr = +q.get('year') || new Date().getFullYear();
    if (yr < 2025 || yr > new Date().getFullYear()) return json(env, { error: 'Kun fra 2025', h: [] }, 400);
    const ck = new Request('https://cache.local/el-yearhours/' + area + '/' + yr);
    const hit = await caches.default.match(ck); if (hit) return json(env, await hit.json());
    const f = encodeURIComponent(JSON.stringify({ PriceArea: [area] }));
    const parts = yr === 2025 ? [['Elspotprices', '2025-01-01', '2025-10-01', 'HourDK', 'SpotPriceDKK'], ['DayAheadPrices', '2025-10-01', '2026-01-01', 'TimeDK', 'DayAheadPriceDKK']] : [['DayAheadPrices', yr + '-01-01', yr + 1 + '-01-01', 'TimeDK', 'DayAheadPriceDKK']];
    try {
      const sums = {};
      for (const [ds, a, b, tk, vk] of parts) {
        const r = await fetch(`https://api.energidataservice.dk/dataset/${ds}?start=${a}&end=${b}&filter=${f}&columns=${tk},${vk}&limit=0`, { signal: AbortSignal.timeout(25000) });
        if (!r.ok) return json(env, { error: r.status === 429 ? 'Energi Data Service har travlt – prøver igen senere' : 'Energi Data Service svarede ' + r.status, h: [] }, 502);
        for (const x of (await r.json()).records || []) { const v = x[vk]; if (typeof v !== 'number') continue; const k = x[tk].slice(0, 13); const o2 = sums[k] || (sums[k] = [0, 0]); o2[0] += v; o2[1]++; }
      }
      const h = Object.keys(sums).sort().map((k) => [k, Math.round(sums[k][0] / sums[k][1]) / 1000]);
      const out = { area, year: yr, h, at: Date.now() };
      const done = yr < new Date().getFullYear();
      ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(out), { headers: { 'Cache-Control': 'max-age=' + (done ? 30 * 86400 : 21600) } })));
      return json(env, out);
    } catch (e) { return json(env, { error: e.message, h: [] }, 502); }
  }
  if (path === '/el/prices') {
    // Energi Data Service tillader kun 1 kald pr. minut pr. IP pr. datasæt. Derfor henter workeren priserne
    // højst hver 20. minut, gemmer dem (40 dage) og deler dem med alle skærme.
    const area = q.get('area') === 'DK2' ? 'DK2' : 'DK1';
    const key = 'el_prices_' + area;
    const saved = JSON.parse((await env.DASH_KV.get(key)) || 'null') || { at: 0, records: [] };
    if (req.method === 'POST') {
      // En skærm har selv hentet priserne (fra hjemmets egen adresse) og deler dem med de andre skærme
      const body = await req.json().catch(() => ({})); const m = new Map(saved.records.map((r) => [r.t, r]));
      (body.records || []).slice(0, 6000).forEach((r) => { const t = new Date(r.t); if (!isNaN(t) && typeof r.p === 'number') m.set(t.toISOString(), { t: t.toISOString(), p: r.p }); });
      const cut = Date.now() - 40 * 86400000;
      saved.records = [...m.values()].filter((r) => Date.parse(r.t) > cut).sort((a, b) => Date.parse(a.t) - Date.parse(b.t)); saved.at = Date.now();
      await env.DASH_KV.put(key, JSON.stringify(saved));
      return json(env, { ok: true, n: saved.records.length });
    }
    // Priserne hentes fra elprisenligenu.dk (én fil pr. dag, ingen strenge grænser). Kun manglende dage og i går–i morgen hentes.
    const lastT = saved.records.length ? Date.parse(saved.records[saved.records.length - 1].t) : 0;
    const needTomorrow = lastT < Date.now() + 12 * 3600000; // morgendagens priser kommer ved 13-tiden
    if (Date.now() - Math.max(saved.at, EL_MEM[key] || 0) > (needTomorrow ? 15 : 120) * 60000) {
      const have = new Set(saved.records.map((r) => r.t.slice(0, 10)));
      const dk = (d) => new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Copenhagen' }));
      const days = [];
      for (let k = -35; k <= 1; k++) { const d = dk(new Date(Date.now() + k * 86400000)); const key = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (k >= -1 || !have.has(key.replace('/', '-'))) days.push(key); }
      const m = new Map(saved.records.map((r) => [r.t, r]));
      const res = await Promise.all(days.slice(-40).map((d) => fetch(`https://www.elprisenligenu.dk/api/v1/prices/${d}_${area}.json`, { cf: { cacheTtl: 600 } }).then((r) => (r.ok ? r.json() : [])).catch(() => [])));
      res.flat().forEach((x) => { if (x && typeof x.DKK_per_kWh === 'number') { const t = new Date(x.time_start).toISOString(); m.set(t, { t, p: x.DKK_per_kWh * 1000 }); } });
      const cut = Date.now() - 40 * 86400000;
      const before = saved.records.length + '|' + (saved.records[saved.records.length - 1] || {}).t;
      saved.records = [...m.values()].filter((r) => Date.parse(r.t) > cut).sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
      saved.at = Date.now();
      // Skriv kun, når der er kommet nye priser (ellers stod den og skrev hvert kvarter hele formiddagen)
      if (!saved.records.length) return json(env, { error: 'Kunne ikke hente elpriser lige nu' }, 502);
      if (before !== saved.records.length + '|' + (saved.records[saved.records.length - 1] || {}).t) { try { await env.DASH_KV.put(key, JSON.stringify(saved)); } catch (e) { /* */ } }
      EL_MEM[key] = saved.at;
    }
    return json(env, { area, records: saved.records, at: saved.at });
  }
  if (path === '/el/status') return json(env, { configured: !!env.ELOVERBLIK_TOKEN });
  if (!env.ELOVERBLIK_TOKEN) return json(env, { configured: false, error: 'Eloverblik er ikke sat op (ELOVERBLIK_TOKEN)' }, 501);
  if (path === '/el/meter') return json(env, { configured: true, meter: await eloMeter(env) });
  if (path === '/el/usage') {
    const from = q.get('from'), to = q.get('to');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '')) return json(env, { error: 'Mangler datoer' }, 400);
    const agg = ['Hour', 'Day', 'Month'].includes(q.get('agg')) ? q.get('agg') : 'Hour';
    return json(env, await eloUsage(env, from, to, agg));
  }
  // Hele forbrugshistorikken dag for dag (op til 5 år tilbage) – gemt ét sted og bygget op løbende: kun de nyeste dage hentes fra Eloverblik
  if (path === '/el/alldays') {
    const ck = 'elo_days_all'; const cur = (await env.DASH_KV.get(ck, 'json')) || { at: 0, upto: '', pts: [] };
    if (Date.now() - cur.at < 3 * 3600000 && cur.pts.length && !q.get('fresh')) return json(env, cur);
    const ymdU = (d) => d.toISOString().slice(0, 10); const y = new Date().getFullYear(); const today = ymdU(new Date());
    const parts = [];
    if (cur.upto) { const f = ymdU(new Date(Date.parse(cur.upto) - 3 * 86400000)); parts.push([f, today]); }
    else for (let yr = y - 4; yr <= y; yr++) parts.push([`${yr}-01-01`, yr === y ? today : `${yr + 1}-01-01`]);
    try {
      const got = await Promise.all(parts.map(([a, b]) => eloUsage(env, a, b, 'Day').catch((e) => ({ points: [], error: e.message }))));
      const M = new Map(cur.pts);
      got.forEach((g) => (g.points || []).forEach((p) => { const d = new Date(Date.parse(p.t) + 3 * 3600000); M.set(ymdU(d), Math.round(p.kwh * 1000) / 1000); }));
      const pts = [...M].sort((a, b) => (a[0] < b[0] ? -1 : 1));
      if (!pts.length) { const er = got.map((g) => g.error).find(Boolean); return json(env, { error: er || 'Eloverblik sendte ingen dagstal', pts: [] }, 502); }
      // Senest afsluttede dag med tal (de sidste dage kan mangle hos Eloverblik i et døgn eller to)
      const upto = pts[pts.length - 1][0];
      const out = { at: Date.now(), upto, pts };
      await env.DASH_KV.put(ck, JSON.stringify(out));
      return json(env, out);
    } catch (e) { if (cur.pts.length) return json(env, { ...cur, stale: true, error: e.message }); return json(env, { error: e.message, pts: [] }, 502); }
  }
  // Årets forbrug time for time – gemt centralt og bygget op løbende: kun de nyeste dage hentes fra Eloverblik
  if (path === '/el/yearusage') {
    const y = +q.get('year') || new Date().getFullYear(); const ck = 'elo_yu_' + y;
    const cur = (await env.DASH_KV.get(ck, 'json')) || { at: 0, upto: '', pts: [] };
    if (Date.now() - cur.at < 3 * 3600000 && cur.pts.length && !q.get('fresh')) return json(env, cur);
    const ymdU = (d) => d.toISOString().slice(0, 10);
    let from = `${y}-01-01`; if (cur.upto) { const f = new Date(Date.parse(cur.upto) - 2 * 86400000); if (f.getUTCFullYear() === y) from = ymdU(f); }
    const end = y === new Date().getFullYear() ? ymdU(new Date()) : `${y + 1}-01-01`;
    try {
      // Eloverblik i bidder af højst en måned
      const parts = []; for (let a = new Date(from + 'T00:00:00Z'); ymdU(a) < end; ) { const b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 1)); parts.push([ymdU(a), ymdU(b) < end ? ymdU(b) : end]); a = b; }
      const got = await Promise.all(parts.map(([a, b]) => eloUsage(env, a, b, 'Hour')));
      const M = new Map(cur.pts); got.forEach((g) => (g.points || []).forEach((p) => { const t = Date.parse(p.t); if (new Date(t).getUTCFullYear() === y || new Date(t + 3600000).getUTCFullYear() === y) M.set(t, Math.round(p.kwh * 1000) / 1000); }));
      const pts = [...M].sort((a, b) => a[0] - b[0]);
      // Seneste hele døgn med tal (så næste gang kun hentes fra lidt før)
      const byDay = new Map(); pts.forEach(([t]) => { const k = ymdU(new Date(t + 3600000)); byDay.set(k, (byDay.get(k) || 0) + 1); });
      const full = [...byDay].filter(([, n]) => n >= 23).map(([k]) => k).sort(); const upto = full.length ? full[full.length - 1] : cur.upto;
      const out = { at: Date.now(), upto, pts };
      await env.DASH_KV.put(ck, JSON.stringify(out), { expirationTtl: 400 * 86400 });
      return json(env, out);
    } catch (e) { if (cur.pts.length) return json(env, { ...cur, stale: true, error: e.message }); return json(env, { error: e.message }, 502); }
  }
  if (path === '/el/charges') {
    const hit = await env.DASH_KV.get('elo_charges'); if (hit) return json(env, JSON.parse(hit));
    const meter = await eloMeter(env);
    const j = await eloCall(env, '/meteringpoints/meteringpoint/getcharges', { meteringPoints: { meteringPoint: [meter.id] } });
    const r0 = ((j.result || [])[0] || {}).result || {};
    const tariffs = (r0.tariffs || []).map((t) => ({ name: t.name, owner: t.owner, period: t.periodType, prices: (t.prices || []).sort((a, b) => +a.position - +b.position).map((p) => +p.price) }));
    const subs = (r0.subscriptions || []).map((t) => ({ name: t.name, price: +t.price, qty: +t.quantity || 1 }));
    const res = { tariffs, subscriptions: subs, net: meter.net };
    await env.DASH_KV.put('elo_charges', JSON.stringify(res), { expirationTtl: 86400 });
    return json(env, res);
  }
  return json(env, { error: 'Ukendt' }, 404);
}

// ---------- Podcast-serier på Sonos ----------
// Sonos kan ikke afspille en hel podcast-serie fra en favorit via Control API. I stedet finder workeren seriens
// RSS-feed (Apples offentlige katalog) og stiller sig selv til rådighed som "cloud queue": højttalerne henter
// afsnittene herfra én efter én (nyeste først), så hele serien ligger i kø.
const POD_UA = { 'User-Agent': 'easyHome/1.0 (+podcast)' };
const shortHash = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
const xmlText = (t) => String(t || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).trim();
const durSec = (d) => { d = String(d || '').trim(); if (!d) return 0; if (/^\d+$/.test(d)) return +d; return d.split(':').reduce((a, x) => a * 60 + (+x || 0), 0); };
async function parseFeed(feed) {
  const r = await fetch(feed, { headers: POD_UA, cf: { cacheTtl: 900 } });
  if (!r.ok) throw new Error('Podcastens feed svarede ' + r.status);
  const x = await r.text();
  const chanImg = (/<itunes:image[^>]*href="([^"]+)"/.exec(x.split('<item')[0]) || [])[1] || '';
  const eps = [];
  for (const m of x.matchAll(/<item[\s>][\s\S]*?<\/item>/g)) {
    const it = m[0];
    const enc = /<enclosure\b[^>]*>/.exec(it); if (!enc) continue;
    const url = (/url="([^"]+)"/.exec(enc[0]) || [])[1]; if (!url) continue;
    const type = (/type="([^"]+)"/.exec(enc[0]) || [])[1] || 'audio/mpeg';
    if (!/^audio\/|mpegurl/i.test(type) && !/\.(mp3|m4a|aac|m3u8)(\?|$)/i.test(url)) continue;
    const u = xmlText(url);
    eps.push({ id: await shortHash(u), url: u, type, title: xmlText((/<title>([\s\S]*?)<\/title>/.exec(it) || [])[1]) || 'Afsnit',
      dur: durSec(xmlText((/<itunes:duration>([\s\S]*?)<\/itunes:duration>/.exec(it) || [])[1])), image: (/<itunes:image[^>]*href="([^"]+)"/.exec(it) || [])[1] || chanImg,
      date: Date.parse(xmlText((/<pubDate>([\s\S]*?)<\/pubDate>/.exec(it) || [])[1])) || 0 });
    if (eps.length >= 300) break;
  }
  eps.sort((a, b) => b.date - a.date); // nyeste først
  return { eps, image: chanImg };
}
async function podcastEps(env, id) {
  const meta = JSON.parse((await env.DASH_KV.get('pod_' + id)) || 'null'); if (!meta) return null;
  let cached = JSON.parse((await env.DASH_KV.get('pod_eps_' + id)) || 'null');
  if (!cached) { cached = await parseFeed(meta.feed); await env.DASH_KV.put('pod_eps_' + id, JSON.stringify(cached), { expirationTtl: 3600 }); }
  return { meta, eps: cached.eps, qv: cached.eps.length + '-' + (cached.eps[0] ? cached.eps[0].id : '0') };
}
// DR LYD: DR's eget podcast-feed ud fra seriens navn ("Musikquizzen" → musikquizzen)
async function drFeed(slugOrName, name) {
  const slug = String(slugOrName).toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!slug) return null;
  const feedUrl = 'https://api.dr.dk/podcasts/v1/feeds/' + slug + '.xml?format=podcast&limit=500';
  try { const p = await parseFeed(feedUrl); if (p.eps.length) return { feedUrl, collectionName: name, artworkUrl600: p.image }; } catch (e) { /* findes ikke */ }
  return null;
}
// Find serien ud fra favorittens navn (kræver login)
async function podcastResolve(req, env) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').slice(0, 200).trim();
  if (!name) return json(env, { error: 'Mangler navn' }, 400);
  const link = String(body.link || '').trim().slice(0, 500);
  const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9æøå]+/g, '');
  let hit = null;
  if (link) {
    // Eget link: Apple Podcasts-side (id123…) eller seriens RSS-feed
    const aid = /[?&/]id(\d{5,})/.exec(link);
    if (aid) { const j = await (await fetch('https://itunes.apple.com/lookup?id=' + aid[1] + '&entity=podcast')).json().catch(() => ({})); hit = (j.results || []).find((x) => x.feedUrl) || null; if (!hit) return json(env, { error: 'Apple kender ikke det link' }, 404); }
    else if (/dr\.dk\/lyd\//.test(link)) hit = await drFeed(link.split('?')[0].replace(/\/+$/, '').split('/').pop().replace(/-\d{6,}$/, ''), name);
    else if (/^https:\/\//.test(link)) hit = { feedUrl: link, collectionName: name, artworkUrl600: '' };
    else return json(env, { error: 'Linket skal starte med https://' }, 400);
    if (!hit) return json(env, { error: 'Fandt ingen afsnit bag linket' }, 404);
  } else {
    // Søg i Apples katalog – også på kortere udgaver af navnet ("Musikquizzen" → "Musikquiz")
    const terms = [...new Set([name, name.replace(/(erne|zen|en|et|ne)$/i, ''), name.split(/\s+/)[0]].filter((t) => t.length >= 3))];
    const score = (x) => { const a = norm(x.collectionName); const b = norm(name); return a === b ? 3 : a.startsWith(b) || b.startsWith(a) ? 2 : a.includes(b) || b.includes(a) ? 1 : 0; };
    let best = null; let bs = 0;
    for (const term of terms) {
      const j = await (await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term, media: 'podcast', entity: 'podcast', limit: '15', country: 'dk' }))).json().catch(() => ({}));
      for (const x of (j.results || []).filter((y) => y.feedUrl)) { const sc = score(x); if (sc > bs) { bs = sc; best = x; } }
      if (bs === 3) break;
    }
    // Ikke et præcist navn hos Apple: prøv DR LYD's egne serier, før et lignende navn hos Apple bruges
    hit = bs === 3 ? best : (await drFeed(name, name)) || (bs > 0 ? best : null);
    if (!hit) return json(env, { error: 'Fandt ikke podcasten ' + name + ' – indsæt et link under Indstillinger → Musik' }, 404);
  }
  const id = await shortHash(hit.feedUrl);
  await env.DASH_KV.put('pod_' + id, JSON.stringify({ feed: hit.feedUrl, name: hit.collectionName || name, image: hit.artworkUrl600 || '' }));
  const p = await podcastEps(env, id);
  if (!p || !p.eps.length) return json(env, { error: 'Podcasten har ingen afsnit, der kan afspilles' }, 404);
  return json(env, { id, name: p.meta.name, count: p.eps.length, firstId: p.eps[0].id, first: p.eps[0].title, firstUrl: p.eps[0].url, queueBaseUrl: new URL(req.url).origin + '/cq/' + id + '/v2.3/' });
}
// Cloud queue, som højttalerne selv kalder (uden login – den giver kun adgang til serier, familien selv har valgt)
async function cloudQueue(req, env, id, op) {
  const p = await podcastEps(env, id);
  if (!p) return new Response('{}', { status: 404, headers: { 'Content-Type': 'application/json' } });
  const out = (o) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
  if (op === 'timePlayed') return new Response(null, { status: 204 });
  if (op === 'version') return out({ contextVersion: '1', queueVersion: p.qv });
  if (op === 'context') return out({ contextVersion: '1', queueVersion: p.qv, container: { type: 'playlist', name: p.meta.name, imageUrl: p.meta.image },
    playbackPolicies: { canSkip: true, canSkipBack: true, canSeek: true, canRepeat: true, canRepeatOne: true, canShuffle: false, canCrossfade: true, showNNextTracks: 10, showNPreviousTracks: 10 } });
  // itemWindow
  const q = new URL(req.url).searchParams;
  let i = p.eps.findIndex((e) => e.id === q.get('itemId')); if (i < 0) i = 0;
  const before = Math.min(20, Math.max(0, +(q.get('previousWindowSize') ?? 10)));
  const after = Math.min(40, Math.max(0, +(q.get('upcomingWindowSize') ?? 20)));
  const a = Math.max(0, i - before); const b = Math.min(p.eps.length, i + after + 1);
  return out({ includesBeginningOfQueue: a === 0, includesEndOfQueue: b === p.eps.length, contextVersion: '1', queueVersion: p.qv,
    items: p.eps.slice(a, b).map((e) => ({ id: e.id, track: { type: 'track', mediaUrl: e.url, contentType: e.type, name: e.title, imageUrl: e.image || p.meta.image,
      ...(e.dur ? { durationMillis: e.dur * 1000 } : {}), artist: { name: p.meta.name }, album: { name: p.meta.name }, canSkip: true, canSeek: true } })) });
}


/* ---------- Tesla (Fleet API): bilens opladning ----------
   Udvikler-appens Client ID og Client Secret indtastes i easyHome (Indstillinger → Forbindelse) og gemmes kun her i KV ('tesla_app').
   Workeren laver selv nøgleparret (KV 'tesla_key'); den offentlige del ligger på /.well-known/appspecific/com.tesla.3p.public-key.pem.
   Login-tokens gemmes i KV ('tesla_tok'). Bilens data hentes sparsomt, fordi Tesla tager betaling pr. kald:
   højst hvert 30. minut, når bilen holder stille – hvert 5. minut, mens den lader – og aldrig, mens den sover (vi vækker den ikke). */
const TESLA_AUTH = 'https://auth.tesla.com/oauth2/v3/authorize';
const TESLA_TOKEN = 'https://fleet-auth.prd.vn.cloud.tesla.com/oauth2/v3/token';
const TESLA_API = 'https://fleet-api.prd.eu.vn.cloud.tesla.com';
const TESLA_SCOPES = 'openid offline_access vehicle_device_data vehicle_location vehicle_cmds vehicle_charging_cmds';
const EL_MEM = {}; // hvornår elpriserne sidst blev tjekket (uden ændringer)
let TESLA_MEM = { tok: null, data: null, at: 0, err: '' };
const teslaHost = (req) => new URL(req.url).host;
async function teslaKey(env) {
  const k = await env.DASH_KV.get('tesla_key', 'json'); if (k) return k;
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey));
  const b64 = btoa(String.fromCharCode(...spki)).replace(/(.{64})/g, '$1\n').replace(/\n$/, '');
  const out = { jwk, pem: '-----BEGIN PUBLIC KEY-----\n' + b64 + '\n-----END PUBLIC KEY-----\n' };
  await env.DASH_KV.put('tesla_key', JSON.stringify(out)); return out;
}
async function teslaForm(body) {
  const r = await fetch(TESLA_TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error(j.error_description || j.error || ('Tesla-login fejlede (' + r.status + ')'));
  return j;
}
async function teslaStore(env, t) {
  const tok = { access: t.access_token, refresh: t.refresh_token, exp: Date.now() + ((t.expires_in || 28800) - 300) * 1000 };
  TESLA_MEM.tok = tok; await env.DASH_KV.put('tesla_tok', JSON.stringify(tok)); return tok;
}
async function teslaAccess(env) {
  const app = await env.DASH_KV.get('tesla_app', 'json'); if (!app) throw new Error('Tesla er ikke sat op');
  let tok = TESLA_MEM.tok || await env.DASH_KV.get('tesla_tok', 'json'); if (!tok) throw new Error('Ikke logget ind hos Tesla');
  if (Date.now() > tok.exp) tok = await teslaStore(env, await teslaForm({ grant_type: 'refresh_token', client_id: app.id, refresh_token: tok.refresh }));
  TESLA_MEM.tok = tok; return tok.access;
}
async function teslaApi(env, path, opt = {}) {
  const r = await fetch(TESLA_API + path, { ...opt, headers: { Authorization: 'Bearer ' + await teslaAccess(env), 'Content-Type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 408) return { asleep: true };
  if (!r.ok) throw new Error((j && (j.error_description || j.error)) || ('Tesla svarede ' + r.status));
  return j;
}
// Væk bilen og vent, til den er online (tjekker hvert 2,5 sek. i op til ca. 40 sek.). Er den allerede vågen, sker der intet.
async function teslaWakeWait(env, vin) {
  const state = async () => { try { const v = await teslaApi(env, '/api/1/vehicles/' + encodeURIComponent(vin), {}); return ((v && v.response) || {}).state || ''; } catch (e) { return ''; } };
  if ((await state()) === 'online') return true;
  try { await teslaApi(env, '/api/1/vehicles/' + encodeURIComponent(vin) + '/wake_up', { method: 'POST', body: '{}' }); } catch (e) { /* prøver alligevel at vente */ }
  for (let i = 0; i < 16; i++) { await new Promise((r) => setTimeout(r, 2500)); if ((await state()) === 'online') return true; }
  return false;
}
async function teslaRegister(env, req, app) {
  await teslaKey(env);
  const t = await teslaForm({ grant_type: 'client_credentials', client_id: app.id, client_secret: app.secret, audience: TESLA_API, scope: TESLA_SCOPES.replace('offline_access ', '') });
  const r = await fetch(TESLA_API + '/api/1/partner_accounts', { method: 'POST', headers: { Authorization: 'Bearer ' + t.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ domain: teslaHost(req) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j && (j.error_description || j.error)) || ('Registrering fejlede (' + r.status + ')'));
  await env.DASH_KV.put('tesla_app', JSON.stringify({ ...app, registered: teslaHost(req) }));
}
// Opladningen: kWh pr. time i den igangværende opladning (så prisen kan regnes ud med timeprisen) + de seneste afsluttede
async function teslaTrack(env, v) {
  const cs = v.charge_state || {}; const now = Date.now(); const hour = Math.floor(now / 3600000) * 3600000;
  const log = TESLA_MEM.sess || (await env.DASH_KV.get('tesla_sess', 'json')) || { cur: null, done: [] }; TESLA_MEM.sess = log; // hukommelsen først – lageret skrives kun af og til
  const added = +cs.charge_energy_added || 0; const charging = cs.charging_state === 'Charging';
  let cur = log.cur;
  if (cur && (added < cur.last - 0.05)) { log.done.unshift({ ...cur, end: cur.end || now }); cur = null; } // ny opladning
  if (charging || (cur && added > cur.last + 0.05)) {
    if (!cur) cur = { start: now, last: 0, kwh: 0, hours: {}, from: +cs.battery_level || null };
    cur.to = +cs.battery_level || cur.to || null;
    const d = Math.max(0, added - cur.last); cur.hours[hour] = +((cur.hours[hour] || 0) + d).toFixed(3); cur.last = added; cur.kwh = added; cur.end = charging ? 0 : now;
  } else if (cur && !charging && !cur.end) cur.end = now;
  log.cur = cur; log.done = log.done.slice(0, 30);
  // Skriv kun ved start/slut på en opladning eller højst hvert 30. minut undervejs (lageret tåler kun 1.000 skrivninger om dagen)
  const sig = JSON.stringify([!!log.cur, log.cur && log.cur.end, log.done.length]);
  if (sig !== TESLA_MEM.sessSig || now - (TESLA_MEM.sessAt || 0) > 30 * 60000) { try { await env.DASH_KV.put('tesla_sess', JSON.stringify(log)); TESLA_MEM.sessSig = sig; TESLA_MEM.sessAt = now; } catch (e) { /* prøves igen næste gang */ } }
  return log;
}
// Kørsel: kilometertæller og batteri ved hver måling → km og brugte % pr. dag (Tesla giver ikke selv et forbrugstal)
async function teslaDrive(env, car) {
  const odo = car.lock && (car.lock.odoKm || car.lock.odo); const lv = car.charge && car.charge.level; if (!odo || lv == null) return null;
  const d = TESLA_MEM.drive || (await env.DASH_KV.get('tesla_drive', 'json')) || { last: null, days: {}, since: null }; TESLA_MEM.drive = d;
  const day = new Date(Date.now() + 3600000).toISOString().slice(0, 10); // ca. dansk dato
  if (d.last) {
    const km = odo - d.last.odo; const used = d.last.level - lv;
    // km tæller altid med som kørt; til forbrug (ekm/pct) kun stykker uden opladning undervejs – ellers bliver km pr. % alt for højt
    if (km > 0 && km < 2000) { const x = d.days[day] || { km: 0, pct: 0, ekm: 0 }; x.km += km; if (used >= 0) { x.ekm = (x.ekm || 0) + km; x.pct += used; } d.days[day] = x; }
  }
  // Enkelte målinger (til "rækkevidde ud fra de seneste 15/150/300 km"): gemmes, når km-tæller eller batteri har ændret sig
  d.samples = d.samples || []; const ls = d.samples[d.samples.length - 1];
  if (!ls || Math.abs(ls.o - odo) >= 0.1 || lv < ls.l) { d.samples.push({ t: Date.now(), o: +odo.toFixed(1), l: lv }); if (d.samples.length > 600) d.samples = d.samples.slice(-600); }
  // Siden sidste opladning: nulstilles, når batteriet er steget
  if (!d.since || (d.last && lv > d.last.level + 1)) d.since = { at: Date.now(), odo, level: lv };
  d.last = { at: Date.now(), odo, level: lv };
  const keys = Object.keys(d.days).sort(); keys.slice(0, Math.max(0, keys.length - 120)).forEach((k) => delete d.days[k]);
  // Skriv kun, når der er kørt (km-tæller ændret) – eller højst hver 6. time
  if (!TESLA_MEM.driveOdo || Math.abs(TESLA_MEM.driveOdo - odo) >= 0.1 || Date.now() - (TESLA_MEM.driveAt || 0) > 6 * 3600000) { try { await env.DASH_KV.put('tesla_drive', JSON.stringify(d)); TESLA_MEM.driveOdo = odo; TESLA_MEM.driveAt = Date.now(); } catch (e) { /* */ } }
  return d;
}
async function teslaData(env, force) {
  const last = TESLA_MEM.data || await env.DASH_KV.get('tesla_last', 'json');
  const charging = last && last.car && last.car.charge && last.car.charge.state === 'Charging';
  const driving = last && last.car && last.car.loc && (last.car.loc.speed > 0 || /^[DR]$/.test(last.car.loc.shift || ''));
  const ttl = charging || driving ? 5 * 60000 : 30 * 60000; // oftere, mens bilen lader eller kører
  if (last && !force && Date.now() - last.at < ttl) return last;
  if (last && force && Date.now() - last.at < 60000) return last; // også "Opdatér" højst én gang i minuttet
  const list = await teslaApi(env, '/api/1/vehicles');
  const car = (list.response || [])[0];
  if (!car) { const out = { at: Date.now(), car: null }; TESLA_MEM.data = out; await env.DASH_KV.put('tesla_last', JSON.stringify(out)); return out; }
  const base = { id: car.id, vin: car.vin, name: car.display_name || 'Bilen', online: car.state === 'online', state: car.state };
  let prev = (last && last.car && last.car.vin === car.vin) ? last.car : null;
  let carOut = { ...(prev || {}), ...base };
  if (car.state === 'online') {
    const vd = await teslaApi(env, '/api/1/vehicles/' + encodeURIComponent(car.vin) + '/vehicle_data?endpoints=' + encodeURIComponent('charge_state;vehicle_state;climate_state;location_data;drive_state'));
    if (!vd.asleep) {
      const v = vd.response || {}; const cs = v.charge_state || {};
      carOut.charge = { level: cs.battery_level, range: (() => { const r = cs.battery_range || cs.est_battery_range || cs.ideal_battery_range; return r ? Math.round(r * 1.609344) : null; })(), state: cs.charging_state, kw: cs.charger_power, added: cs.charge_energy_added, toFull: cs.minutes_to_full_charge, limit: cs.charge_limit_soc, amps: cs.charge_current_request, ampsMax: cs.charge_current_request_max, port: cs.charge_port_door_open, cable: cs.conn_charge_cable, sched: cs.scheduled_charging_start_time ? cs.scheduled_charging_start_time * 1000 : null, at: Date.now() };
      const vs = v.vehicle_state || {}; const cl = v.climate_state || {}; const ds = v.drive_state || {};
      carOut.lock = { locked: vs.locked, sentry: vs.sentry_mode, odo: vs.odometer ? Math.round(vs.odometer * 1.609) : null, odoKm: vs.odometer ? vs.odometer * 1.609344 : null, open: !!(vs.df || vs.dr || vs.pf || vs.pr || vs.ft || vs.rt), windows: !!(vs.fd_window || vs.fp_window || vs.rd_window || vs.rp_window), users: vs.is_user_present };
      carOut.climate = { inside: cl.inside_temp, outside: cl.outside_temp, on: cl.is_climate_on, set: cl.driver_temp_setting };
      if (ds.latitude || ds.longitude) carOut.loc = { lat: ds.latitude, lon: ds.longitude, heading: ds.heading, speed: ds.speed ? Math.round(ds.speed * 1.609) : 0, shift: ds.shift_state || '', at: Date.now() };
      carOut.sess = await teslaTrack(env, v);
      carOut.drive = await teslaDrive(env, carOut);
    }
  }
  const out = { at: Date.now(), car: carOut };
  // tesla_last i lageret højst hvert 30. minut (hukommelsen bærer imellem) – ellers blev det op til 288 skrivninger på en lade-dag
  TESLA_MEM.data = out; if (Date.now() - (TESLA_MEM.lastKvAt || 0) > 30 * 60000) { try { await env.DASH_KV.put('tesla_last', JSON.stringify(out)); TESLA_MEM.lastKvAt = Date.now(); } catch (e) { /* */ } }
  return out;
}

/* ---------- Vand (Forsyning Online – fx Morud Vandværk) ----------
   Login (brugernavn + adgangskode fra regningen) gemmes kun her i KV ('water_cred').
   Portalen er "server-styret": efter login vælges forbrugsstedet, og siderne (menu, forbrug, aflæsninger) hentes
   som JSON via /relay/page. Forbruget findes ved at lede efter dato + tal i siderne. */
const FO_API = 'https://api-forsyningonline.azurewebsites.net/api';
const FO_MENU = '11111111-4ad4-431b-b678-d25c7124fe37'; const FO_HOME = '00000000-4ad4-431b-b678-d25c7124fe37';
let WATER_MEM = { data: null, at: 0 };
function foClient() {
  const jar = {}; let tok = '';
  const call = async (path, body, method) => {
    const h = { 'Content-Type': 'application/json', Accept: 'application/json, text/plain, */*', Origin: 'https://forsyningonline.dk', Referer: 'https://forsyningonline.dk/' };
    if (tok) h.Authorization = 'Bearer ' + tok; const ck = Object.entries(jar).map(([k, v]) => k + '=' + v).join('; '); if (ck) h.Cookie = ck;
    const r = await fetch(FO_API + path, { method: method || (body === undefined ? 'GET' : 'POST'), headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : (r.headers.get('set-cookie') ? [r.headers.get('set-cookie')] : []);
    sc.forEach((c) => { const m = /^([^=;]+)=([^;]*)/.exec(c); if (m) jar[m[1].trim()] = m[2]; });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = t; }
    return { status: r.status, ok: r.ok, j };
  };
  return { call, setTok: (t) => { tok = t; } };
}
const foTokenOf = (j) => (j && (j.token || j.accessToken || j.access_token || j.jwt)) || (typeof j === 'string' && j.split('.').length === 3 ? j : '');
async function foLogin(cred) {
  const c = foClient();
  const r = await c.call('/auth/token', { username: cred.username, password: cred.password });
  const tok = foTokenOf(r.j);
  if (!r.ok || !tok) {
    const said = typeof r.j === 'string' ? r.j.slice(0, 120) : r.j && (r.j.message || r.j.error || r.j.title) || '';
    const da = /unknown user/i.test(said) ? 'Ukendt brugernavn' : /password|adgangskode/i.test(said) ? 'Forkert adgangskode' : /locked|spærret/i.test(said) ? 'Brugeren er spærret' : '';
    const bad = r.status === 400 || r.status === 401 || r.status === 403;
    throw Object.assign(new Error(`${da || (bad ? 'Login afvist' : 'Forsyning Online svarede ' + r.status)}${said && !da ? ` (${said})` : ''}${r.ok && !tok ? ' – intet login i svaret' : ''}`), { status: bad ? 401 : 502 });
  }
  c.setTok(tok); return c;
}
// Gå igennem JSON og find sider (pageId + titel) – menuen
function foPages(x, out = [], depth = 0) {
  if (!x || depth > 12) return out;
  if (Array.isArray(x)) { x.forEach((y) => foPages(y, out, depth + 1)); return out; }
  if (typeof x === 'object') {
    const id = x.pageId || x.PageId || (x.pageRequest && x.pageRequest.pageId) || (x.request && x.request.pageId);
    const title = x.title || x.text || x.name || x.label || x.caption || x.header || '';
    if (id && typeof id === 'string') out.push({ pageId: id, title: String(title || ''), req: x.pageRequest || x.request || null });
    Object.values(x).forEach((y) => { if (y && typeof y === 'object') foPages(y, out, depth + 1); });
  }
  return out;
}
const foNum = (v) => { if (typeof v === 'number' && isFinite(v)) return v; if (typeof v !== 'string') return null; const t = v.replace(/\s|m³|m3|liter|l\b/gi, ''); if (!/^-?[\d.,]+$/.test(t)) return null;
  const n = /,\d{1,3}$/.test(t) ? +t.replace(/\./g, '').replace(',', '.') : +t.replace(/,/g, ''); return isFinite(n) ? n : null; };
const foDate = (v) => { if (typeof v === 'number' && v > 9e11 && v < 3e12) return new Date(v); if (typeof v !== 'string') return null; let m;
  if ((m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(v))) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0) - (m[4] ? 0 : 0));
  const w = v.trim();
  if ((m = /^(\d{1,2})[-./](\d{1,2})[-./](\d{4})(?:\s+(?:kl\.?\s*)?(\d{1,2})[:.](\d{2}))?$/.exec(w))) return new Date(+m[3], +m[2] - 1, +m[1], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  // Perioder ("01-01-2024 - 31-12-2024"): slutdatoen
  if ((m = /(\d{1,2})[-./](\d{1,2})[-./](\d{4})\s*(?:-|–|til)\s*(\d{1,2})[-./](\d{1,2})[-./](\d{4})/.exec(w))) return new Date(+m[6], +m[5] - 1, +m[4]);
  // År ("2024", "År 2024") og måned ("januar 2025", "jan. 25")
  if ((m = /^(?:år\s*)?((?:19|20)\d{2})(?:\s*\/\s*\d{2,4})?$/i.exec(w))) return new Date(+m[1], 0, 1);
  const MON = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  if ((m = /^([a-zæøå]{3})[a-zæøå.]*\s+'?(\d{2}|\d{4})$/i.exec(w)) && MON.includes(m[1].toLowerCase())) return new Date(m[2].length === 2 ? 2000 + +m[2] : +m[2], MON.indexOf(m[1].toLowerCase()), 1);
  return null; };
// Find tidsserier: chart-data (labels + datasets) eller rækker med en dato og et tal
function foSeries(x, path = '', out = [], depth = 0) {
  if (!x || depth > 14) return out;
  if (Array.isArray(x)) {
    const rows = x.map((r) => { const vals = Array.isArray(r) ? r : r && typeof r === 'object' ? Object.values(r).map((v) => (v && typeof v === 'object' && !Array.isArray(v) ? v.value ?? v.text ?? v.y ?? v.x ?? null : v)) : null; if (!vals) return null;
      const d = vals.map(foDate).find(Boolean); const nums = vals.map((v) => (foDate(v) ? null : foNum(v))); return d ? { t: d, nums } : null; }).filter(Boolean);
    if (rows.length >= 2 && rows.length >= x.length * 0.6) {
      const cols = Math.max(...rows.map((r) => r.nums.length));
      for (let k = 0; k < cols; k++) { const pts = rows.map((r) => ({ t: r.t, v: r.nums[k] })).filter((p) => p.v != null); if (pts.length >= 2) out.push({ path: path + '[' + k + ']', pts, unit: '' }); }
    }
    x.forEach((y, i) => { if (y && typeof y === 'object') foSeries(y, path + '.' + i, out, depth + 1); });
    return out;
  }
  if (typeof x === 'object') {
    const labels = x.labels || x.categories || (x.xAxis && x.xAxis.categories);
    const ds = x.datasets || x.series; const before = out.length;
    if (Array.isArray(labels) && Array.isArray(ds)) ds.forEach((d, i) => { const data = d.data || d.values || []; const pts = labels.map((l, k) => ({ t: foDate(l) || foDate(String(l)), v: foNum(data[k] && typeof data[k] === 'object' ? data[k].y : data[k]), l })).filter((p) => p.v != null);
      if (pts.length >= 2) out.push({ path: path + '.ds' + i, pts, labels: true, name: d.label || d.name || '', unit: '' }); });
    const unit = Object.values(x).find((v) => typeof v === 'string' && /^(m³|m3|liter|l)$/i.test(v.trim()));
    Object.entries(x).forEach(([k, y]) => { if (y && typeof y === 'object') foSeries(y, path + '.' + k, out, depth + 1); });
    if (unit) out.slice(before).forEach((s) => { s.unit = s.unit || unit; });
  }
  return out;
}
// Overblik over en side uden personlige tekster (kun struktur, datoer og tal) – til fejlfinding i Indstillinger
function foProbe(x, depth = 0) {
  if (x == null) return null; if (depth > 6) return '…';
  if (Array.isArray(x)) return x.length ? [x.length + ' stk', foProbe(x[0], depth + 1)] : [];
  if (typeof x === 'object') { const o = {}; Object.entries(x).slice(0, 25).forEach(([k, v]) => { o[k] = foProbe(v, depth + 1); }); return o; }
  if (typeof x === 'string') return foDate(x) || foNum(x) != null ? x.slice(0, 25) : /^(m³|m3|liter|l)$/i.test(x.trim()) ? x : `tekst(${x.length})`;
  return x;
}
// Forbrugssiden svarer med et diagram: data = [{ name, value }] for den valgte periode (år: 5 år ad gangen,
// måned: 12 måneder, dag: dagene i måneden, time: døgnets timer). Morud Vandværk lægger kun én aflæsning ind om året.
function foChart(j) { let found = null; (function walk(x, d) { if (found || !x || d > 14) return; if (Array.isArray(x)) { x.forEach((y) => walk(y, d + 1)); return; }
  if (typeof x === 'object') { if (Array.isArray(x.data) && x.data.length && x.data.every((p) => p && typeof p === 'object' && 'name' in p && 'value' in p)) { found = x.data; return; } Object.values(x).forEach((y) => walk(y, d + 1)); } })(j, 0);
  return (found || []).map((p) => ({ name: String(p.name), v: foNum(p.value) || 0 })); }
const foD = (d) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
async function waterData(env, cred, force) {
  if (!force && WATER_MEM.data && Date.now() - WATER_MEM.at < 30 * 60000) return WATER_MEM.data;
  const c = await foLogin(cred);
  const L = await c.call('/Location/all'); const locs = Array.isArray(L.j) ? L.j : (L.j && (L.j.locations || L.j.items)) || [];
  const loc = locs.find((l) => cred.loc && l.locationGuid === cred.loc) || locs[0];
  if (loc) await c.call('/relay/Location/set', { locationGuid: loc.locationGuid, relationId: loc.relationId });
  const menu = await c.call('/relay/page', { pageId: FO_MENU });
  // Menuen: sektioner med links { title, pageRequests: [{ pageId }] } – forbrugssiden ligger under "Forbrug"
  const links = []; ((menu.j && menu.j.menuSections) || []).forEach((sec) => (sec.links || []).forEach((l) => { const pr = (l.pageRequests || [])[0]; if (pr && pr.pageId) links.push({ title: l.title || '', section: sec.title || '', pageId: pr.pageId, option: pr.option }); }));
  const page = links.find((l) => /forbrug/i.test(l.section) && /vand/i.test(l.title)) || links.find((l) => /forbrug/i.test(l.section)) || links.find((l) => /vand|forbrug/i.test(l.title));
  const out = { at: Date.now(), utility: loc ? loc.utilityName || '' : '', address: loc ? loc.description || '' : '', locations: locs.length, menu: links.map((l) => (l.section ? l.section + ' › ' : '') + l.title) };
  if (!page) { out.probe = [{ title: 'Menu', data: foProbe(menu.j) }]; WATER_MEM = { data: out, at: Date.now() }; return out; }
  out.source = page.title;
  const ask = async (date, scope) => foChart((await c.call('/relay/page', { pageId: page.pageId, option: { ...(page.option || {}), getAnswer: 'YES', form: { selectedMeter: 'total', selectedDate: foD(date), selectedViewscope: scope } } })).j);
  const now = new Date(); const Y = now.getFullYear();
  // År: 5 ad gangen bagud, til der ikke er mere
  const years = {};
  for (let k = 0; k < 4; k++) { const from = Y - 4 - 5 * k; const rows = await ask(new Date(from, 0, 1), 'year'); rows.forEach((r) => { const y = +r.name; if (y >= 1990 && y <= Y) years[y] = r.v; }); if (!rows.some((r) => r.v > 0)) break; }
  out.years = Object.entries(years).map(([y, v]) => ({ y: +y, v })).sort((a, b) => a.y - b.y);
  while (out.years.length && out.years[0].v === 0) out.years.shift();
  // Dag og time: kun hvis vandværket faktisk lægger dem ind (ellers er alt 0)
  const m0 = new Date(Y, now.getMonth(), 1); const mPrev = new Date(Y, now.getMonth() - 1, 1);
  const days = []; for (const m of [mPrev, m0]) (await ask(m, 'day')).forEach((r) => { const d = +r.name; if (d >= 1 && d <= 31) days.push({ t: new Date(m.getFullYear(), m.getMonth(), d).toISOString(), v: r.v }); });
  if (days.some((d) => d.v > 0)) {
    out.step = 'day'; out.daily = days.filter((d) => Date.parse(d.t) <= Date.now());
    const hourly = []; for (const off of [-1, 0]) { const d = new Date(Y, now.getMonth(), now.getDate() + off); (await ask(d, 'hour')).forEach((r) => { const h = parseInt(r.name, 10); if (h >= 0 && h <= 23) hourly.push({ t: new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).toISOString(), v: r.v }); }); }
    out.hourly = hourly.some((h) => h.v > 0) ? hourly.filter((h) => Date.parse(h.t) <= Date.now()) : [];
    if (out.hourly.length) out.step = 'hour';
  } else { out.step = out.years.length ? 'year' : ''; out.daily = []; out.hourly = []; }
  if (!out.step) out.probe = [{ title: page.title, data: foProbe((await c.call('/relay/page', { pageId: page.pageId })).j) }];
  WATER_MEM = { data: out, at: Date.now() }; return out;
}
async function water(req, env, path) {
  if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
  let cred = await env.DASH_KV.get('water_cred', 'json'); if (cred && !cred.username) cred = null; // gammel Smart Forbrug-opsætning
  if (path === '/vand/connect' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); const c = { username: String(b.username || '').trim(), password: String(b.password || '') };
    if (!c.username || !c.password) return json(env, { error: 'Skriv brugernavn og adgangskode' }, 400);
    try { WATER_MEM = { data: null, at: 0 }; await foLogin(c); await env.DASH_KV.put('water_cred', JSON.stringify(c)); }
    catch (e) { return json(env, { error: e.message }, e.status === 401 ? 422 : 502); }
    try { return json(env, { connected: true, username: c.username, ...(await waterData(env, c, true)) }); } catch (e) { return json(env, { connected: true, username: c.username, error: e.message }); }
  }
  if (path === '/vand/disconnect' && req.method === 'POST') { WATER_MEM = { data: null, at: 0 }; await Promise.all(['water_cred', 'water_tok'].map((k) => env.DASH_KV.delete(k))); return json(env, { connected: false }); }
  if (!cred) return json(env, { connected: false });
  if (path === '/vand/data') {
    try { return json(env, { connected: true, username: cred.username, ...(await waterData(env, cred, !!new URL(req.url).searchParams.get('force'))) }); }
    catch (e) { return json(env, { connected: true, username: cred.username, error: e.message, ...(WATER_MEM.data || {}) }, 200); }
  }
  return json(env, { error: 'Ukendt' }, 404);
}

// Vedhæftede filer i Aula (opslag og beskeder): Aula giver tidsbegrænsede links (et par timer)
function aulaAtts(list) {
  return (list || []).slice(0, 12).map((a) => { const f = a.file || (a.media && a.media.file) || a.document || null; const url = (f && f.url) || (a.link && a.link.url) || '';
    const name = a.name || (f && f.name) || (a.link && a.link.url) || 'Fil'; const type = a.link ? 'link' : /\.(jpe?g|png|gif|webp|heic)$/i.test(name) || a.media ? 'img' : /\.pdf$/i.test(name) ? 'pdf' : /\.docx$/i.test(name) ? 'docx' : 'file';
    return url && /^https:\/\//.test(url) ? { name, url, type } : null; }).filter(Boolean);
}
/* ---------- Denne dag i historien: fra dansk Wikipedias datoside (fx "3. december", afsnittet Begivenheder) ---------- */
const DA_MONTHS = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
const wikiPlain = (t) => t.replace(/<ref[^>]*\/>/g, '').replace(/<ref[\s\S]*?<\/ref>/g, '').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\/\/\S+\s([^\]]+)\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
async function historie(req, env, ctx) {
  const u = new URL(req.url); const m = /^(\d{1,2})-(\d{1,2})$/.exec(u.searchParams.get('md') || ''); if (!m) return json(env, { error: 'Mangler dato' }, 400);
  const mo = +m[1]; const d = +m[2]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return json(env, { error: 'Ugyldig dato' }, 400);
  const ck = new Request(`https://cache.local/historie1/${mo}-${d}`); const hit = await caches.default.match(ck);
  let items = hit ? await hit.json() : null;
  if (!items) {
    const title = `${d}. ${DA_MONTHS[mo - 1]}`;
    const r = await fetch(`https://da.wikipedia.org/w/api.php?action=parse&format=json&prop=wikitext&formatversion=2&page=${encodeURIComponent(title)}`, { headers: { 'User-Agent': 'easyHome/1.0 (privat familie-dashboard; kontakt via github.com/andersriksted-byte)' } });
    if (!r.ok) return json(env, { error: 'Wikipedia svarede ' + r.status }, 502);
    const wt = ((await r.json()).parse || {}).wikitext || '';
    const sec = /==\s*Begivenheder\s*==([\s\S]*?)\n==[^=]/.exec(wt + '\n==x');
    items = [];
    if (sec) sec[1].split('\n').forEach((l) => { const mm = /^\*+\s*(?:\[\[)?(\d{1,4})(?:\]\])?\s*[–—:-]\s*(.+)$/.exec(l.trim()); if (!mm) return; const text = wikiPlain(mm[2]); if (text.length > 15 && text.length < 400) items.push({ year: +mm[1], text }); });
    ctx.waitUntil(caches.default.put(ck, new Response(JSON.stringify(items), { headers: { 'Cache-Control': 'max-age=604800' } })));
  }
  if (!items.length) return json(env, { error: 'Ingen begivenheder fundet' }, 404);
  // Danske begivenheder foretrækkes; ét valg pr. dag (samme på alle skærme), "n" giver de næste
  const dk = items.filter((x) => /danmark|dansk|danske|københavn|aarhus|odense|jylland|fyn|sjælland|grønland|færø|kong|dronning/i.test(x.text));
  const pool = dk.length >= 2 ? dk.concat(items.filter((x) => !dk.includes(x))) : items;
  const y = new Date().getFullYear(); const n = Math.max(0, +u.searchParams.get('n') || 0);
  const pick = pool[(vitsHash(`${y}-${mo}-${d}`) % Math.min(pool.length, dk.length >= 2 ? dk.length : pool.length) + n) % pool.length];
  return json(env, { ...pick, day: d, month: DA_MONTHS[mo - 1], link: `https://da.wikipedia.org/wiki/${encodeURIComponent(`${d}._${DA_MONTHS[mo - 1]}`)}`, count: items.length });
}
/* ---------- Dagens vits: fra vitser-jokes.dk (WordPress) ----------
   Én vits pr. kategori og dag (samme på alle skærme); "n" = antal skridt frem. Racistiske kategorier springes altid over. */
const VITS_SITE = 'https://vitser-jokes.dk/wp-json/wp/v2/posts';
// Håndplukkede vitser fra vitser-jokes.dk (id'er på sidens indlæg) – kun de sjoveste, og intet racistisk, nedsættende eller noget med børn og sex.
// Teksten hentes fra siden, når den skal vises (vi gemmer ikke vitserne selv).
const VITS_PICK = {
  sjov: [42787, 42789, 42780, 42781, 42785, 42784, 42786, 42321, 42322, 42323, 42324, 42326, 42311, 42327, 42312, 42328, 42313, 42329, 42314, 42315, 42316, 42317, 42318, 42319, 42320, 42310, 42325, 42783, 861, 10642, 6075, 13230, 13231, 6034, 6030, 6038, 6043, 6032, 5958, 13024, 12976, 863, 5462, 4515, 5979, 902, 6129],
  sod: [42756, 42757, 42258, 42252, 42254, 42751, 42752, 42753, 42262, 42264, 42259, 34635, 34640, 6135, 9346, 8465, 5968, 5966, 4678, 851, 850, 828, 6028, 12355, 849, 3985, 830],
  far: [13339, 13379, 13254, 12037, 13286, 6449, 6049, 5956, 6127, 6125, 6123, 904, 878, 865, 3172, 6133, 5153, 6062, 13235, 13597, 13612, 13528, 17458, 22925, 22949, 23070, 6054, 6058, 6051, 6768, 7787, 9976, 3450, 3447, 881, 882, 879, 853, 831, 6047],
  sort: [13376, 12101, 7595, 6503, 6736, 1738, 1956, 1365, 6483, 6479, 7697, 2247, 21278, 4317, 26505, 8267, 4877, 9348, 26480, 20808, 6495, 7796, 6045, 6847, 10377],
  fraek: [13598, 13486, 13353, 6257, 6196, 6117, 6073, 6217, 1714, 824, 12554, 2308, 6219, 11580, 15276, 900, 7784, 6828, 3416],
  klam: [6207, 6227, 6221, 6209, 6215, 3428, 4961, 6243, 13567, 852, 6049, 13249, 4508, 6131],
};
const VITS_BAN = [86, 87, 9];
// Springes altid over: racisme, skældsord, voldtægt – og alt der blander børn og sex. I de grove kategorier: ingen børn overhovedet.
const VITS_WORDS = /\bneger|\bnigger|\bjøde|\bperker|\bzigøjner|\bmuslim|\bhitler|\bholocaust|\bnazi|\bvoldt|\bspasser|\bmongol|\bretard|\bbøsserøv|\bpædo|\bmindreårig/i;
const VITS_KID = /\b(barn|børn|baby|babyer|pige|piger|dreng|drenge|teenager|skolepige|skoleelev|\d+\s*-?\s*årig\w*|\d+\s*år\b|alle børnene)/i;
const VITS_SEX = /\b(sex|luder|ludder|knep\w*|pik\w*|kusse|fisse|porno\w*|patter|bryster|nøgen|bolle\w*|onan\w*|sperm\w*|orgasme|liderlig|kondom|dildo|blowjob|anal)\b/i;
// HTML → tekst, også talkoder som &#8211; (–) og &#8217; (’)
const vitsText = (h) => aulaText(h).replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&hellip;/g, '…').replace(/&quot;/g, '"');
const rr0 = (u) => u.searchParams.get('r') || '-';
const vitsHash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
async function vits(req, env, ctx) {
  const u = new URL(req.url); const cat = u.searchParams.get('cat') || 'sjov'; const ids = VITS_PICK[cat]; if (!ids) return json(env, { error: 'Ukendt kategori' }, 400);
  const day = (u.searchParams.get('day') || '').replace(/[^0-9-]/g, '') || new Date().toISOString().slice(0, 10); const n = Math.max(0, Math.min(200, +u.searchParams.get('n') || 0));
  const ck = new Request(`https://cache.local/vits3/${cat}/${rr0(u)}/${day}/${n}`); const hit = await caches.default.match(ck); if (hit) return new Response(hit.body, { headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(env) } });
  const L = VITS_PICK[cat]; const rr = u.searchParams.get('r'); let k = rr !== null && rr !== '' ? (Math.abs(+rr) || 0) % L.length : (vitsHash(cat + day) + n * 7919) % L.length; let out = null;
  for (let tries = 0; tries < 5 && !out; tries++, k = (k + 1) % L.length) {
    const r = await fetch(`${VITS_SITE}/${L[k]}?_fields=id,title,content,link,categories`, { headers: { 'User-Agent': 'easyHome/1.0 (privat familie-dashboard)' } }); if (!r.ok) continue;
    const p = await r.json(); if (!p || (p.categories || []).some((c) => VITS_BAN.includes(c))) continue;
    const lines = vitsText((p.content && p.content.rendered) || '').split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const text = lines.join('\n'); if (!text || text.length > 700 || VITS_WORDS.test(text)) continue;
    out = { cat, lines: lines.map((l) => l.replace(/^[–—-]\s*/, '')), link: p.link || '', source: 'vitser-jokes.dk' };
  }
  if (!out) return json(env, { error: 'Fandt ingen vits i dag' }, 404);
  const body = JSON.stringify(out); ctx.waitUntil(caches.default.put(ck, new Response(body, { headers: { 'Cache-Control': 'max-age=86400' } })));
  return new Response(body, { headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(env) } });
}
/* ---------- Lys: WiZ-lamper styres af skærmen med easyHome-appen (lokalt net).
   Her ligger kun lampernes seneste tilstand ('lys_state') og en lille kø af kommandoer fra andre skærme ('lys_cmd'). ---------- */
async function lys(req, env, path) {
  if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
  if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401);
  const KV = env.DASH_KV; const fresh = (c) => Date.now() - (c.at || 0) < 2 * 60000;
  if (path === '/lys/state' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); const lamps = (Array.isArray(b.lamps) ? b.lamps : []).slice(0, 100);
    await KV.put('lys_state', JSON.stringify({ lamps, at: Date.now() })); return json(env, { ok: true });
  }
  if (path === '/lys/state') return json(env, JSON.parse((await KV.get('lys_state')) || '{"lamps":[],"at":0}'));
  if (path === '/lys/cmd' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); const op = b.op === 'discover' ? 'discover' : 'set';
    const cmd = { op, at: Date.now() };
    if (op === 'set') {
      cmd.macs = (Array.isArray(b.macs) ? b.macs : []).map((m) => String(m).toLowerCase()).filter((m) => /^[0-9a-f]{12}$/.test(m)).slice(0, 100);
      const p = b.params || {}; cmd.params = {};
      if (p.state !== undefined) cmd.params.state = !!p.state;
      for (const [k, lo, hi] of [['dimming', 10, 100], ['temp', 2200, 6500], ['r', 0, 255], ['g', 0, 255], ['b', 0, 255], ['sceneId', 1, 40]]) if (p[k] !== undefined && Number.isFinite(+p[k])) cmd.params[k] = Math.max(lo, Math.min(hi, Math.round(+p[k])));
      if (!cmd.macs.length || !Object.keys(cmd.params).length) return json(env, { error: 'Ugyldig kommando' }, 400);
    }
    const q = JSON.parse((await KV.get('lys_cmd')) || '[]').filter(fresh); q.push(cmd);
    await KV.put('lys_cmd', JSON.stringify(q.slice(-20))); return json(env, { ok: true });
  }
  if (path === '/lys/poll') {
    const v = await KV.get('lys_cmd'); if (!v) return json(env, { cmds: [] });
    await KV.delete('lys_cmd'); return json(env, { cmds: JSON.parse(v).filter(fresh) });
  }
  return json(env, { error: 'Ukendt' }, 404);
}
async function tesla(req, env, path, ctx) {
  if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
  if (path === '/.well-known/appspecific/com.tesla.3p.public-key.pem') return new Response((await teslaKey(env)).pem, { headers: { 'Content-Type': 'application/x-pem-file', 'Cache-Control': 'max-age=3600' } });
  if (path === '/tesla/callback') {
    const p = new URL(req.url).searchParams; const state = p.get('state') || '';
    const saved = await env.DASH_KV.get('tesla_state_' + state);
    if (!saved) return new Response('Login udløbet – start forfra fra easyHome.', { status: 400 });
    await env.DASH_KV.delete('tesla_state_' + state);
    const back = JSON.parse(saved).returnTo;
    try {
      const app = await env.DASH_KV.get('tesla_app', 'json');
      await teslaStore(env, await teslaForm({ grant_type: 'authorization_code', client_id: app.id, client_secret: app.secret, code: p.get('code') || '', audience: TESLA_API, redirect_uri: new URL(req.url).origin + '/tesla/callback' }));
      TESLA_MEM.err = ''; TESLA_MEM.data = null; await env.DASH_KV.delete('tesla_last');
      return Response.redirect(back + '?tesla=ok', 302);
    } catch (e) { return Response.redirect(back + '?tesla=fejl', 302); }
  }
  if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401);
  const app = await env.DASH_KV.get('tesla_app', 'json');
  if (path === '/tesla/status') {
    const tok = await env.DASH_KV.get('tesla_tok');
    return json(env, { app: !!app, registered: !!(app && app.registered === teslaHost(req)), connected: !!tok, domain: teslaHost(req), origin: new URL(req.url).origin, err: TESLA_MEM.err || undefined });
  }
  if (path === '/tesla/app' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); const id = String(b.id || '').trim(); const secret = String(b.secret || '').trim();
    if (!id || !secret) return json(env, { error: 'Skriv både Client ID og Client Secret' }, 400);
    const a = { id, secret }; await env.DASH_KV.put('tesla_app', JSON.stringify(a));
    try { await teslaRegister(env, req, a); return json(env, { ok: true }); } catch (e) { return json(env, { error: e.message }, 502); }
  }
  if (path === '/tesla/register' && req.method === 'POST') {
    if (!app) return json(env, { error: 'Tesla er ikke sat op' }, 400);
    try { await teslaRegister(env, req, app); return json(env, { ok: true }); } catch (e) { return json(env, { error: e.message }, 502); }
  }
  if (path === '/tesla/login-url' && req.method === 'POST') {
    if (!app) return json(env, { error: 'Tesla er ikke sat op' }, 400);
    const b = await req.json().catch(() => ({}));
    let returnTo = String(b.returnTo || env.APP_ORIGIN || ''); if (env.APP_ORIGIN && !returnTo.startsWith(env.APP_ORIGIN)) returnTo = env.APP_ORIGIN; returnTo = returnTo.split('?')[0];
    const state = crypto.randomUUID(); await env.DASH_KV.put('tesla_state_' + state, JSON.stringify({ returnTo }), { expirationTtl: 600 });
    const q = new URLSearchParams({ response_type: 'code', client_id: app.id, redirect_uri: new URL(req.url).origin + '/tesla/callback', scope: TESLA_SCOPES, state, locale: 'da-DK', prompt_missing_scopes: 'true' });
    return json(env, { url: TESLA_AUTH + '?' + q });
  }
  if (path === '/tesla/logout' && req.method === 'POST') {
    TESLA_MEM = { tok: null, data: null, at: 0, err: '' };
    await Promise.all(['tesla_tok', 'tesla_last', 'tesla_sess'].map((k) => env.DASH_KV.delete(k)));
    if (new URL(req.url).searchParams.get('all')) await env.DASH_KV.delete('tesla_app');
    return json(env, { ok: true });
  }
  if (path === '/tesla/data') {
    try { const d = await teslaData(env, !!new URL(req.url).searchParams.get('force')); TESLA_MEM.err = ''; return json(env, d); }
    catch (e) { TESLA_MEM.err = e.message; const last = TESLA_MEM.data || await env.DASH_KV.get('tesla_last', 'json'); return json(env, { ...(last || {}), error: e.message }); }
  }
  // Start/stop opladning og ladegrænse. Nyere biler kræver underskrevne kommandoer – så kommer der en fejl, som vises i appen.
  if (path === '/tesla/cmd' && req.method === 'POST') {
    const b = await req.json().catch(() => ({})); const d = TESLA_MEM.data || await env.DASH_KV.get('tesla_last', 'json');
    const vin = d && d.car && d.car.vin; if (!vin) return json(env, { error: 'Ingen bil fundet' }, 400);
    const cmd = { start: ['charge_start', {}], stop: ['charge_stop', {}], limit: ['set_charge_limit', { percent: Math.max(50, Math.min(100, +b.percent || 80)) }],
      lock: ['door_lock', {}], unlock: ['door_unlock', {}], climate_on: ['auto_conditioning_start', {}], climate_off: ['auto_conditioning_stop', {}], flash: ['flash_lights', {}], honk: ['honk_horn', {}] }[b.cmd];
    if (b.cmd === 'wake') { const ok = await teslaWakeWait(env, vin); TESLA_MEM.data = null; await env.DASH_KV.delete('tesla_last'); return ok ? json(env, { ok: true }) : json(env, { error: 'Bilen vågnede ikke – prøv igen om lidt' }, 504); }
    if (!cmd) return json(env, { error: 'Ukendt kommando' }, 400);
    // Sover bilen, vækkes den først (op til ca. 40 sek.), så låse op, klima og opladning virker med det samme
    if (!(await teslaWakeWait(env, vin))) return json(env, { error: 'Bilen vågnede ikke – prøv igen om lidt' }, 504);
    // Kører bilen, må intet forstyrre køreturen: dyt, blink, lås, klima osv. afvises (kun ladegrænsen må ændres).
    // Tjekkes både ud fra den gemte tilstand og – for de forstyrrende kommandoer – med et frisk opslag hos Tesla.
    if (b.cmd !== 'limit') {
      const isDriving = (car) => car && car.loc && (car.loc.speed > 0 || /^[DR]$/.test(car.loc.shift || ''));
      if (isDriving(d.car)) return json(env, { error: 'Bilen kører – knapperne virker kun, når den holder parkeret', driving: true }, 409);
      if (['honk', 'flash', 'unlock', 'lock', 'climate_on', 'climate_off'].includes(b.cmd)) {
        try { const v = await teslaApi(env, '/api/1/vehicles/' + encodeURIComponent(vin) + '/vehicle_data?endpoints=drive_state', {}); const ds = ((v && v.response) || {}).drive_state || {};
          if ((ds.speed || 0) > 0 || /^[DR]$/.test(ds.shift_state || '')) return json(env, { error: 'Bilen kører – knapperne virker kun, når den holder parkeret', driving: true }, 409);
        } catch (e) { /* sover bilen, kører den ikke */ }
      }
    }
    try {
      const r = await teslaApi(env, '/api/1/vehicles/' + encodeURIComponent(vin) + '/command/' + cmd[0], { method: 'POST', body: JSON.stringify(cmd[1]) });
      if (r.asleep) { // faldt i søvn igen undervejs: væk og prøv én gang til
        if (await teslaWakeWait(env, vin)) { const r2 = await teslaApi(env, '/api/1/vehicles/' + encodeURIComponent(vin) + '/command/' + cmd[0], { method: 'POST', body: JSON.stringify(cmd[1]) });
          if (!r2.asleep && !((r2.response || {}).result === false)) { TESLA_MEM.data = null; await env.DASH_KV.delete('tesla_last'); return json(env, { ok: true }); } }
        return json(env, { error: 'Bilen vågnede ikke – prøv igen om lidt' }, 504);
      }
      const res = r.response || {}; if (res.result === false) return json(env, { error: res.reason || 'Bilen afviste kommandoen' }, 409);
      TESLA_MEM.data = null; await env.DASH_KV.delete('tesla_last'); return json(env, { ok: true });
    } catch (e) { return json(env, { error: /command protocol|signed/i.test(e.message) ? 'signed' : e.message }, 502); }
  }
  return json(env, { error: 'Ukendt' }, 404);
}

const KV_MEM = new Map(); // se fetch: små nøgler huskes i hukommelsen
const APP = {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(env) });
    // Lageret (KV) har et dagligt loft for skrivninger. Er det nået, må det ikke vælte alt andet: skrivninger, der fejler, ignoreres
    // (læsning virker stadig, så tjenesterne kan svare). /kv/ping viser stadig den rigtige fejl.
    if (env.DASH_KV && !env.__kvSafe && new URL(req.url).pathname !== '/kv/ping') {
      const kv = env.DASH_KV;
      // Små nøgler, der læses ved næsten hver forespørgsel (login-oplysninger og opsætning), huskes i hukommelsen i 5 minutter
      // – det sparer tusindvis af KV-læsninger om dagen. Skriver/sletter workeren nøglen, glemmes kopien med det samme.
      const hot = (k) => typeof k === 'string' && /(_cred|^tesla_app|^tesla_key|^auth_family|^auth_fb_fid|^elo_meter)$/.test(k); // kun nøgler, der sjældent skifter (ikke tokens, der fornyes)
      const memGet = (k, t) => { const e = KV_MEM.get(k + '|' + (t || '')); return e && Date.now() - e.at < 5 * 60000 ? e : null; };
      const forget = (k) => { for (const key of [...KV_MEM.keys()]) if (key.startsWith(k + '|')) KV_MEM.delete(key); };
      env = { ...env, __kvSafe: true, DASH_KV: {
        get: async (k, o) => { const t = typeof o === 'string' ? o : (o && o.type) || ''; if (!hot(k) || (t && t !== 'json' && t !== 'text')) return kv.get(k, o);
          const m = memGet(k, t); if (m) return t === 'json' && m.v ? JSON.parse(JSON.stringify(m.v)) : m.v; const v = await kv.get(k, o); KV_MEM.set(k + '|' + t, { v, at: Date.now() }); return t === 'json' && v ? JSON.parse(JSON.stringify(v)) : v; },
        list: (...a) => kv.list(...a), getWithMetadata: (...a) => kv.getWithMetadata(...a),
        put: (k, ...a) => { forget(k); return kv.put(k, ...a).catch((e) => { console.log('KV-skrivning fejlede:', e && e.message); }); },
        delete: (k, ...a) => { forget(k); return kv.delete(k, ...a).catch((e) => { console.log('KV-sletning fejlede:', e && e.message); }); } } };
    }
    const path = new URL(req.url).pathname;
    try {
      // Fejlsøgning uden nøgle: kan workeren nå Forsyning Online? (prøver et login med en bruger, der ikke findes)
      // Kan lageret (KV) læses og skrives lige nu? (ingen data ud – kun ok/fejl, til fejlsøgning)
      // Samlet hentning: skærmen beder om flere GET-adresser på én gang (Aula, Holdsport, Claus Sloth, DBU) – én forespørgsel i stedet for fire
      if (path === '/batch' && req.method === 'POST') {
        if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401);
        const b = await req.json().catch(() => ({})); const base = new URL(req.url).origin;
        const paths = (Array.isArray(b.paths) ? b.paths : []).filter((x) => typeof x === 'string' && /^\/(aula|holdsport|trainsoft|dbu)\//.test(x)).slice(0, 8);
        const hdr = new Headers(); for (const k of ['X-Dash-Key', 'Authorization']) { const v = req.headers.get(k); if (v) hdr.set(k, v); }
        const out = {};
        await Promise.all(paths.map(async (x) => { try { const r = await APP.fetch(new Request(base + x, { headers: hdr }), env, ctx); out[x] = { status: r.status, body: await r.text() }; } catch (e) { out[x] = { status: 500, body: JSON.stringify({ error: e.message }) }; } }));
        return json(env, { results: out });
      }
      if (path === '/kv/ping') { const out = {}; try { await env.DASH_KV.get('auth_epoch'); out.read = 'ok'; } catch (e) { out.read = String(e.message).slice(0, 160); }
        try { await env.DASH_KV.put('kv_ping', String(Date.now())); out.write = 'ok'; } catch (e) { out.write = String(e.message).slice(0, 160); } return json(env, out); }
      if (path === '/vand/ping') { try { const c = foClient(); const r = await c.call('/auth/token', { username: 'easyhome-test-' + Date.now(), password: 'x' }); return json(env, { status: r.status, svar: typeof r.j === 'string' ? r.j.slice(0, 80) : r.j }); } catch (e) { return json(env, { fejl: e.message }, 502); } }
      if (path.startsWith('/media/')) { if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401); return await media(req, env, path); }
      if (path.startsWith('/photos/')) { if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401); return await photos(req, env, path); }
      if (path.startsWith('/vand/')) { if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401); return await water(req, env, path); }
      if (path.startsWith('/lys/')) return await lys(req, env, path);
      if (path.startsWith('/tesla/') || path === '/.well-known/appspecific/com.tesla.3p.public-key.pem') return await tesla(req, env, path, ctx);
      if (path.startsWith('/sonos/')) return await sonos(req, env, path);
      if (path.startsWith('/auth/')) return await auth(req, env, path);
      { const cq = /^\/cq\/([0-9a-f]{16})\/v2\.\d+\/+(context|version|itemWindow|timePlayed)$/.exec(path); if (cq) return await cloudQueue(req, env, cq[1], cq[2]); }
      if (!(await authOk(req, env))) return json(env, { error: 'Forkert nøgle' }, 401);
      if (path.startsWith('/somfy/')) return await somfy(req, env, path);
      if (path.startsWith('/el/')) return await el(req, env, path, ctx);
      if (path === '/podcast/resolve' && req.method === 'POST') return await podcastResolve(req, env);
      // Seriens afsnit (til at vælge et bestemt afsnit på Musik-siden)
      if (path === '/podcast/eps') { const id = new URL(req.url).searchParams.get('id') || ''; if (!/^[0-9a-f]{16}$/.test(id)) return json(env, { error: 'Ugyldig serie' }, 400);
        const p = await podcastEps(env, id); if (!p) return json(env, { error: 'Ukendt serie' }, 404);
        return json(env, { id, name: p.meta.name, image: p.meta.image, queueBaseUrl: new URL(req.url).origin + '/cq/' + id + '/v2.3/', eps: p.eps.slice(0, 150).map((e) => ({ id: e.id, title: e.title, date: e.date, dur: e.dur, url: e.url, image: e.image })) }); }
      // Søg efter en podcast i Apples offentlige katalog (alle podcasts med et åbent RSS-feed – fx Politiken, Radio4, Zetland)
      if (path === '/podcast/search') {
        const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 100); if (q.length < 2) return json(env, { results: [] });
        const j = await (await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term: q, media: 'podcast', entity: 'podcast', limit: '12', country: 'dk' }))).json().catch(() => ({}));
        return json(env, { results: (j.results || []).filter((x) => x.feedUrl).map((x) => ({ name: x.collectionName, author: x.artistName || '', image: x.artworkUrl600 || x.artworkUrl100 || '', feed: x.feedUrl })) });
      }
      // Radiostationer: søg i TuneIn (Sonos' indbyggede radio) og find en direkte stream-adresse som reserve
      if (path === '/radio/search') {
        const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 100); if (q.length < 2) return json(env, { results: [] });
        const j = await (await fetch('https://opml.radiotime.com/Search.ashx?' + new URLSearchParams({ query: q, render: 'json', types: 'station', formats: 'mp3,aac' }), { headers: { 'Accept-Language': 'da-DK,da;q=0.9' } })).json().catch(() => ({}));
        const out = []; const walk = (a) => (a || []).forEach((x) => { if (x.children) walk(x.children); else if (/^s\d+$/.test(x.guide_id || '') && (x.item === 'station' || x.type === 'audio')) out.push({ id: x.guide_id, name: x.text || '', sub: x.subtext || '', img: (x.image || '').replace(/^http:/, 'https:') }); });
        walk(j.body); return json(env, { results: out.slice(0, 30) });
      }
      if (path === '/radio/stream') {
        const id = (new URL(req.url).searchParams.get('id') || ''); if (!/^s\d+$/.test(id)) return json(env, { error: 'Ukendt station' }, 400);
        const j = await (await fetch('https://opml.radiotime.com/Tune.ashx?' + new URLSearchParams({ id, render: 'json', formats: 'mp3,aac' }))).json().catch(() => ({}));
        const u = ((j.body || []).find((x) => x.url && !/\.(m3u|pls)(\?|$)/i.test(x.url)) || (j.body || [])[0] || {}).url || '';
        return json(env, { url: u });
      }
      if (path === '/route') return await route(req, env, ctx);
      if (path === '/geocode') { const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 200); if (!q) return json(env, { error: 'Mangler adresse' }, 400); return json(env, { found: await geocode(env, q) }); }
      if (path === '/health') return json(env, { ok: true, sonosConfigured: sonosReady(env), version: 4, podcast: true });
      if (path === '/proxy') return await proxy(req, env, ctx);
      if (path === '/art') {
        // Find et coverbillede ud fra kunstner + titel i Apples offentlige katalog (bruges når Sonos ikke selv har et)
        const q = (new URL(req.url).searchParams.get('q') || '').slice(0, 200);
        if (!q) return json(env, { url: '' });
        const ck = new Request('https://cache.easyhome/art/' + encodeURIComponent(q));
        const hit = await caches.default.match(ck);
        if (hit) { const o = new Response(hit.body, hit); for (const [k, v] of Object.entries(cors(env))) o.headers.set(k, v); return o; }
        let url = '';
        try {
          const r = await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term: q, entity: 'song', limit: '1', country: 'dk' }));
          const j = await r.json();
          const a = j.results && j.results[0] && j.results[0].artworkUrl100;
          if (a) url = a.replace(/100x100bb/, '600x600bb');
        } catch (e) { url = ''; }
        const res = new Response(JSON.stringify({ url }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + (url ? 604800 : 3600) } });
        ctx.waitUntil(caches.default.put(ck, res.clone()));
        const o = new Response(res.body, res); for (const [k, v] of Object.entries(cors(env))) o.headers.set(k, v); return o;
      }
      if (path.startsWith('/espn/')) {
        // Sport: kampe og resultater fra ESPN's offentlige data (kun læsning, kort cache).
        // Fodbold: /espn/<liga>/... · andre sportsgrene: /espn/<sport>/<liga>/... (fx basketball/nba)
        let sub = path.slice(6); let sport = 'soccer';
        const first = sub.split('/')[0];
        if (['basketball', 'football', 'hockey', 'tennis', 'golf', 'baseball'].includes(first)) { sport = first; sub = sub.slice(first.length + 1); }
        if (!/^[a-z0-9._]+\/(scoreboard|standings|summary|teams|teams\/\d+\/schedule)$/.test(sub)) return json(env, { error: 'Ukendt' }, 404);
        const q = new URL(req.url).searchParams; const qs = new URLSearchParams();
        for (const k of ['dates', 'fixture', 'limit', 'event']) if (q.get(k)) qs.set(k, q.get(k).slice(0, 40));
        // Stillinger ligger under ESPN's v2-adresse, resten under site/v2
        const base = `https://site.api.espn.com/apis/${sub.endsWith('/standings') ? 'v2' : 'site/v2'}/sports/${sport}/`;
        const url = base + sub + (qs.toString() ? '?' + qs : '');
        const ttl = sub.endsWith('/teams') ? 86400 : sub.endsWith('/standings') ? 600 : sub.endsWith('/summary') ? 30 : 60;
        const up = await fetch(url, { cf: { cacheTtl: ttl, cacheEverything: true } });
        if (!up.ok) return json(env, { error: 'ESPN svarede ' + up.status }, 502);
        const hdr = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'max-age=' + ttl, ...cors(env) };
        // Kampdetaljer og golf-stillinger er meget store (op til 800 kB) – kun det, skærmen viser, sendes videre
        if (sub.endsWith('/summary') || (sport === 'golf' && sub.endsWith('/scoreboard'))) {
          const j = await up.json();
          return new Response(JSON.stringify(sub.endsWith('/summary') ? slimSummary(j) : slimGolf(j)), { headers: hdr });
        }
        return new Response(up.body, { headers: hdr });
      }
      if (path.startsWith('/holdsport/')) return await holdsport(req, env, ctx, path);
      if (path.startsWith('/trainsoft/')) return await trainsoft(req, env, ctx, path);
      if (path === '/vits') return await vits(req, env, ctx);
      if (path === '/historie') return await historie(req, env, ctx);
      if (path.startsWith('/aula/')) return await aula(req, env, ctx, path);
      if (path.startsWith('/dbu/')) return await dbu(req, env, ctx, path);
      if (path === '/trafik') return await trafik(env, ctx, req);
      { const fm = /^\/trafik\/(flow|base|night)\/(\d{1,2})\/(\d{1,6})\/(\d{1,6})$/.exec(path); if (fm) return await trafikTile(env, fm[1], +fm[2], +fm[3], +fm[4]); }
      if (path.startsWith('/f1/')) {
        // Formel 1: løbskalender, resultater og VM-stilling fra Jolpica (den åbne efterfølger til Ergast)
        const sub = path.slice(4);
        if (!/^current\/(races|driverStandings|constructorStandings|\d{1,2}\/(results|qualifying|sprint))$/.test(sub)) return json(env, { error: 'Ukendt' }, 404);
        const ttl = sub.endsWith('races') ? 21600 : 300;
        const up = await fetch('https://api.jolpi.ca/ergast/f1/' + sub + '.json', { cf: { cacheTtl: ttl, cacheEverything: true } });
        if (!up.ok) return json(env, { error: 'F1-data svarede ' + up.status }, 502);
        return new Response(up.body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'max-age=' + ttl, ...cors(env) } });
      }
      if (path === '/img') {
        // Coverbilleder fra Sonos, der kun findes på http (browseren blokerer dem på en https-side)
        let u; try { u = new URL(new URL(req.url).searchParams.get('url')); } catch (e) { return json(env, { error: 'Ugyldig adresse' }, 400); }
        if (!/^https?:$/.test(u.protocol)) return json(env, { error: 'Kun http og https' }, 400);
        const up = await fetch(u.toString(), { cf: { cacheTtl: 86400, cacheEverything: true } });
        const ct = up.headers.get('Content-Type') || '';
        if (!up.ok || !ct.startsWith('image/')) return json(env, { error: 'Ikke et billede' }, 415);
        return new Response(up.body, { headers: { 'Content-Type': ct, 'Cache-Control': 'max-age=86400', ...cors(env) } });
      }
      if (path.startsWith('/media/')) {
        if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
        const id = decodeURIComponent(path.slice(7));
        if (!/^[a-z0-9-]{1,40}$/i.test(id)) return json(env, { error: 'Ugyldigt id' }, 400);
        if (req.method === 'POST') {
          const body = await req.text();
          if (body.length > 3000000) return json(env, { error: 'Billedet er for stort' }, 413);
          const parsed = JSON.parse(body);
          if (parsed.delete) { await env.DASH_KV.delete('media_' + id); return json(env, { ok: true }); }
          if (!/^data:image\/(jpeg|png|webp);base64,/.test(parsed.data || '')) return json(env, { error: 'Ugyldigt billede' }, 400);
          await env.DASH_KV.put('media_' + id, parsed.data);
          return json(env, { ok: true });
        }
        const data = await env.DASH_KV.get('media_' + id);
        return json(env, { id, data: data || '' });
      }
      if (path === '/bg') {
        if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
        if (req.method === 'POST') {
          const body = await req.text();
          if (body.length > 4000000) return json(env, { error: 'Billedet er for stort' }, 413);
          const parsed = JSON.parse(body);
          if (!/^data:image\/(jpeg|png|webp);base64,/.test(parsed.data || '')) return json(env, { error: 'Ugyldigt billede' }, 400);
          await env.DASH_KV.put('bg_image', JSON.stringify({ id: String(parsed.id || ''), data: parsed.data }));
          return json(env, { ok: true });
        }
        const raw = await env.DASH_KV.get('bg_image');
        return json(env, raw ? JSON.parse(raw) : { id: '', data: '' });
      }
      // Skærm-profiler: hver skærms egne valg (hvem bruger den, kortstørrelse, lys/mørk …), så en skærm kan sættes op igen efter sletning
      // Hvornår kom en besked første gang (fælles for alle skærme, så beskederne står i samme rækkefølge overalt)
      if (path === '/msggot' && req.method === 'POST') {
        if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
        const b = await req.json().catch(() => ({})); const add = Array.isArray(b.add) ? b.add.slice(0, 2000) : [];
        const all = (await env.DASH_KV.get('msg_got', 'json')) || {}; const now = Date.now(); let ch = false; const got = {};
        add.forEach((x) => { if (!Array.isArray(x)) return; const k = String(x[0] || '').slice(0, 300); const tt = Math.min(+x[1] || now, now); if (!k) return;
          if (!all[k] || tt < all[k] - 5 * 60000) { all[k] = tt; ch = true; } got[k] = all[k]; });
        const lim = now - 200 * 86400000; if (ch) Object.keys(all).forEach((k) => { if (all[k] < lim) delete all[k]; });
        if (ch) await env.DASH_KV.put('msg_got', JSON.stringify(all));
        return json(env, { got });
      }
      if (path === '/usage') {
        // Brug pr. skærm: tal pr. time/dag (ingen indhold). Én nøgle pr. skærm + en lille liste over skærmene; 8 uger gemmes.
        if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
        const ids = (await env.DASH_KV.get('usage_ids', 'json')) || {};
        if (req.method === 'POST') {
          const raw = await req.text(); if (raw.length > 120000) return json(env, { error: 'For stor' }, 413);
          const b = JSON.parse(raw || '{}'); const id = String(b.id || '').slice(0, 40);
          if (!/^[a-z0-9-]{8,40}$/.test(id)) return json(env, { error: 'Ugyldig skærm' }, 400);
          const cur = (await env.DASH_KV.get('usage_' + id, 'json')) || { days: {} };
          Object.entries(b.days || {}).forEach(([k, v]) => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === 'object') cur.days[k] = v; });
          const ks = Object.keys(cur.days).sort(); ks.slice(0, Math.max(0, ks.length - 56)).forEach((k) => delete cur.days[k]); ks.slice(0, Math.max(0, ks.length - 14)).forEach((k) => { if (cur.days[k]) delete cur.days[k].e; }); // tidslinjen gemmes 14 dage
          cur.name = String(b.name || 'Skærm').slice(0, 60); cur.at = Date.now();
          await env.DASH_KV.put('usage_' + id, JSON.stringify(cur));
          if (ids[id] !== cur.name) { ids[id] = cur.name; const all = Object.keys(ids); all.slice(0, Math.max(0, all.length - 30)).forEach((k) => delete ids[k]); await env.DASH_KV.put('usage_ids', JSON.stringify(ids)); }
          return json(env, { ok: true });
        }
        const screens = {};
        await Promise.all(Object.keys(ids).map(async (id) => { const v = await env.DASH_KV.get('usage_' + id, 'json'); if (v) screens[id] = v; }));
        return json(env, { screens });
      }
      if (path === '/screens') {
        if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
        const all = (await env.DASH_KV.get('screens', 'json')) || {};
        if (req.method === 'POST') {
          const b = await req.json().catch(() => ({})); const id = String(b.id || '').slice(0, 40);
          if (!/^[a-z0-9-]{8,40}$/.test(id)) return json(env, { error: 'Ugyldig skærm' }, 400);
          if (b.remove) delete all[id]; else { const data = JSON.stringify(b.data || {}); if (data.length > 20000) return json(env, { error: 'For stor' }, 413); all[id] = { name: String(b.name || 'Skærm').slice(0, 60), at: Date.now(), data: b.data || {} }; }
          const ids = Object.keys(all).sort((a, c) => all[c].at - all[a].at); ids.slice(30).forEach((k) => delete all[k]);
          await env.DASH_KV.put('screens', JSON.stringify(all)); return json(env, { ok: true });
        }
        return json(env, { screens: all });
      }
      if (path === '/settings') {
        if (!env.DASH_KV) return json(env, { error: 'DASH_KV mangler' }, 501);
        if (req.method === 'POST') {
          const body = await req.text();
          if (body.length > 200000) return json(env, { error: 'For stor' }, 413);
          const parsed = JSON.parse(body);
          // Sikkerhedskopi: én om dagen, og altid før familiemedlemmer forsvinder (gemmes 60 dage)
          try {
            const oldRaw = await env.DASH_KV.get('shared_settings'); const old = oldRaw ? JSON.parse(oldRaw) : null;
            const n = (x) => (((x || {}).family || {}).members || []).length;
            const day = new Date().toISOString().slice(0, 10);
            if (old && old.data && (n(old.data) > n(parsed.data) || !(await env.DASH_KV.get('settings_bak_' + day)))) await env.DASH_KV.put('settings_bak_' + day + (n(old.data) > n(parsed.data) ? '_' + Date.now() : ''), oldRaw, { expirationTtl: 60 * 86400 });
          } catch (e) { /* sikkerhedskopi må aldrig stoppe en gemning */ }
          // Uændrede indstillinger skrives ikke igen (sparer af de 1.000 daglige skrivninger)
          try { const cur = await env.DASH_KV.get('shared_settings', 'json'); if (cur && JSON.stringify(cur.data || {}) === JSON.stringify(parsed.data || {})) return json(env, { ok: true, same: true }); } catch (e) { /* skriv alligevel */ }
          await env.DASH_KV.put('shared_settings', JSON.stringify({ updatedAt: parsed.updatedAt || Date.now(), data: parsed.data || {} }));
          return json(env, { ok: true });
        }
        const bq = new URL(req.url).searchParams;
        if (bq.get('backups') === '1') { const l = await env.DASH_KV.list({ prefix: 'settings_bak_' }); return json(env, { backups: l.keys.map((k) => k.name) }); }
        if (bq.get('backup')) { const raw = await env.DASH_KV.get(String(bq.get('backup')).replace(/[^\w-]/g, '')); return json(env, raw ? JSON.parse(raw) : { error: 'Findes ikke' }); }
        const raw = await env.DASH_KV.get('shared_settings');
        return json(env, raw ? JSON.parse(raw) : { updatedAt: 0, data: null });
      }
      return json(env, { error: 'Ukendt' }, 404);
    } catch (e) {
      return json(env, { error: e.message }, 500);
    }
  }
};
export default APP;

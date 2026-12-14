// easyHome – hovedprogram
import { esc, pad, DAYS, DAYS_LONG, MONTHS, cap, hhmm, startOfDay, addDays, sameDay, longDate, relTime, uid, settings, save, setPath, replaceSettings, hasProxy, workerFetch, traffic, prefetchBatch, ap, setAp, apOwn, apMakeOwn } from './util.js';
import * as W from './weather.js';
import * as N from './news.js';
import * as C from './calendar.js';
C.onOld(() => { if (ui.page === 'kalender' || ui.page === 'forside') softRender(); });
import * as S from './sonos.js';
import { startUpdater, APP_VERSION } from './updater.js';
import { startSync, syncNow, syncState } from './sync.js';
import * as SY from './sync.js';
import * as R from './reader.js';
import * as L from './look.js';
import * as M from './media.js';
import * as A from './login.js';
import * as MD from './madro.js';
import * as MC from './mcats.js';
import * as FB from './football.js';
import * as SP from './sport.js';
import * as TD from './todo.js';
import * as EL from './el.js';
import * as SF from './somfy.js';
import * as TM from './timer.js';
import * as TR from './trafik.js';
import * as TRM from './trmap.js';
import * as WXM from './wxmap.js';
import * as HS from './holdsport.js';
import * as TS from './trainsoft.js';
import * as AU from './aula.js';
import * as DB from './dbu.js';
import * as TE from './tesla.js';
import * as VA from './vand.js';
import * as VD from './viden.js';
import * as LY from './lys.js';
import * as CM from './cam.js';
import * as PH from './photos.js';
import * as HS2 from './house.js';
import * as FA from './fbauth.js';
import { onAuthLost } from './util.js';
import * as PL from './plan.js';
import * as US from './usage.js';
import * as WXS from './wxsaver.js';

const $ = (s, r = document) => r.querySelector(s);

/* ---------- Temaer ---------- */
const THEMES = {
  sand: { label: 'Sand', bg: '#F4F1EC', card: '#FFFFFF', text: '#1E1E1C', text2: '#3D3B37', muted: '#5E5B55', accent: '#2F6B5E', onAccent: '#FFFFFF', good: '#2F6B5E', line: '#E4DED4', track: '#E7E2DA', warn: '#C8662B', hot: '#B23A12', nav: '#1E1E1C', navFg: '#D8D3CA', navSoft: '#2C2B28', badge: '#E9A27A', inv: '#1E1E1C', invFg: '#F4F1EC', invSoft: '#3A3936', dayBg: '#FAF8F4' },
  nordisk: { label: 'Nordisk', bg: '#EEF1F5', card: '#FFFFFF', text: '#17202B', text2: '#334155', muted: '#526071', accent: '#2D5BD7', onAccent: '#FFFFFF', good: '#2E7D5B', line: '#DCE2EA', track: '#E2E7EE', warn: '#D9822B', hot: '#B4321C', nav: '#17202B', navFg: '#C9D3E0', navSoft: '#253141', badge: '#FFB088', inv: '#17202B', invFg: '#EEF1F5', invSoft: '#2E3B4D', dayBg: '#F6F8FB' },
  skov: { label: 'Skov', bg: '#EEF0E8', card: '#FFFFFF', text: '#1C2418', text2: '#38432F', muted: '#56614A', accent: '#3F7A3A', onAccent: '#FFFFFF', good: '#3F7A3A', line: '#DDE2D2', track: '#E1E5D8', warn: '#C2662D', hot: '#A8431C', nav: '#22301F', navFg: '#CBD5C2', navSoft: '#2F4029', badge: '#E6B36A', inv: '#22301F', invFg: '#EEF0E8', invSoft: '#3A4C33', dayBg: '#F7F8F3' },
  terracotta: { label: 'Terracotta', bg: '#FFF6EC', card: '#FFFFFF', text: '#2A211C', text2: '#4A3D34', muted: '#6B5D53', accent: '#B83A24', onAccent: '#FFFFFF', good: '#2E7D5B', line: '#F0E2D2', track: '#F2E6D8', warn: '#E08A2E', hot: '#B23A12', nav: '#2A211C', navFg: '#E8DCCF', navSoft: '#3A2E27', badge: '#F2B48A', inv: '#2A211C', invFg: '#FFF6EC', invSoft: '#4A3D34', dayBg: '#FFFBF6' },
  // Nyt udtryk (luftig mosaik): Lys, Mørk og Blå – samme kort og knapper, kun farverne skifter
  luft: { label: 'Lys', bg: '#ECEDEF', card: '#FFFFFF', text: '#16171A', text2: '#33363C', muted: '#5F636B', accent: '#16171A', onAccent: '#FFFFFF', good: '#1E8A5A', line: '#E1E3E7', track: '#F1F2F4', warn: '#D9822B', hot: '#C2410C', nav: '#ECEDEF', navFg: '#5F636B', navSoft: '#FFFFFF', badge: '#C9F3DE', inv: '#16171A', invFg: '#FFFFFF', invSoft: '#2A2C31', dayBg: '#F1F2F4', cardLine: 'transparent', pastel1: '#EEF7A8', pastel2: '#C9F3DE', pastel3: '#E3DDFB', pastel4: '#FFD4A8', pastel5: '#CDE5FF', line2: '#C9CCD2', navCur: '#16171A', navCurFg: '#FFFFFF', batt: '#16171A', musBg: '#16171A', musFg: '#FFFFFF', musMuted: '#A9ADB5', musSoft: '#2A2C31', musBtn: '#C9F3DE', musBtnFg: '#0E3B27' },
  nat: { label: 'Mørk', bg: '#0E1014', card: '#191C22', text: '#EEF0F3', text2: '#C9CDD4', muted: '#9AA0AA', accent: '#C9F3DE', onAccent: '#0E3B27', good: '#7FD3AC', line: '#2A2E35', track: '#262A31', warn: '#F6B48A', hot: '#FF8A65', nav: '#0E1014', navFg: '#9AA0AA', navSoft: '#191C22', badge: '#C9F3DE', inv: '#262A31', invFg: '#EEF0F3', invSoft: '#33373F', dayBg: '#15181D', cardLine: 'rgba(255,255,255,.06)', pastel1: '#EEF7A8', pastel2: '#C9F3DE', pastel3: '#E3DDFB', pastel4: '#FFD4A8', pastel5: '#9FD0FF', line2: 'rgba(238,240,243,.35)', navCur: '#EEF0F3', navCurFg: '#0E1014', batt: '#F3C36A', musBg: '#C9F3DE', musFg: '#0E3B27', musMuted: '#2F6A50', musSoft: '#B3E8CE', musBtn: '#0E3B27', musBtnFg: '#C9F3DE' },
  blaa: { label: 'Blå', bg: '#0A1426', card: '#111E36', text: '#EAF0FA', text2: '#C6D2E8', muted: '#8FA2C4', accent: '#3D7BFF', onAccent: '#FFFFFF', good: '#6FD6B0', line: '#1F2F50', track: '#1B2C4D', warn: '#F6B87E', hot: '#FF8A65', nav: '#0A1426', navFg: '#8FA2C4', navSoft: '#111E36', badge: '#FFD88A', inv: '#1B2C4D', invFg: '#EAF0FA', invSoft: '#24375C', dayBg: '#0E1A30', cardLine: 'rgba(140,175,255,.12)', pastel1: '#FFD88A', pastel2: '#8FB8FF', pastel3: '#C7D5F0', pastel4: '#FFD4A8', pastel5: '#8FD8FF', line2: 'rgba(234,240,250,.4)', navCur: '#3D7BFF', navCurFg: '#FFFFFF', batt: '#F3C36A', musBg: '#1B2C4D', musFg: '#EAF0FA', musMuted: '#8FA2C4', musSoft: '#24375C', musBtn: '#FFFFFF', musBtnFg: '#0A1426' },
  aften: { label: 'Aften', bg: '#121417', card: '#1C1F24', text: '#ECEDEE', text2: '#C4C8CE', muted: '#9AA1AB', accent: '#7CC4FF', onAccent: '#0B0D10', good: '#6FD3A0', line: '#2A2F37', track: '#2A2F37', warn: '#FFB454', hot: '#FF8A65', nav: '#0B0D10', navFg: '#A7ADB6', navSoft: '#1C1F24', badge: '#FFB454', inv: '#0B0D10', invFg: '#ECEDEE', invSoft: '#2A2F37', dayBg: '#181B20' }
};
const THEME_ORDER = ['auto', 'luft', 'nat', 'blaa'];
// De gamle temaer er afløst af det nye udtryk: lyse bliver til Lys, Aften til Mørk
const NEW_THEMES = ['luft', 'nat', 'blaa'];
const normTheme = (id, dark) => (NEW_THEMES.includes(id) ? id : id === 'aften' || dark ? 'nat' : 'luft');

function isNight() {
  const d = D.weather && D.weather.days[0];
  const now = new Date();
  if (d) return now < d.sunrise || now > d.sunset;
  return now.getHours() < 7 || now.getHours() >= 18;
}
function baseThemeId() {
  if (ap('theme') === 'auto') return isNight() ? normTheme(ap('nightTheme'), true) : normTheme(ap('dayTheme'));
  return normTheme(ap('theme'));
}
const isDarkTheme = (id) => id === 'aften' || id === 'nat' || id === 'blaa';
// Sol/måne i toppen: lys eller mørk skærm uanset standardvalget (pr. skærm). Når den automatiske skift når samme valg (fx ved solnedgang), følger skærmen standarden igen.
function currentThemeId() {
  const base = baseThemeId(); const f = settings.themeForce;
  if (!f) return base;
  if ((f === 'dark') === isDarkTheme(base)) { settings.themeForce = ''; save(); return base; }
  if (f === 'dark') return isDarkTheme(normTheme(ap('nightTheme'), true)) ? normTheme(ap('nightTheme'), true) : 'nat';
  return isDarkTheme(normTheme(ap('dayTheme'))) ? 'luft' : normTheme(ap('dayTheme'));
}
function applyTheme() {
  const T = THEMES[currentThemeId()];
  const r = document.documentElement.style;
  for (const [k, v] of Object.entries(T)) if (k !== 'label') r.setProperty('--' + k, v);
  document.documentElement.style.colorScheme = isDarkTheme(currentThemeId()) ? 'dark' : 'light';
  document.documentElement.classList.toggle('ds2', NEW_THEMES.includes(currentThemeId()));
  document.documentElement.classList.toggle('dark', isDarkTheme(currentThemeId()));
  document.documentElement.classList.toggle('hub', !!LY.isHub()); // vægskærmen: ingen tunge effekter på forsiden
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = T.nav;
  // Baggrundsfarven huskes, så skærmen ikke blinker hvidt, når den tændes eller siden genindlæses (vægskærmen får den også i appen)
  if (/^#[0-9a-f]{6}$/i.test(T.bg || '')) { try { localStorage.setItem('easyhome.bg', T.bg); } catch (e) { /* ingen lagring */ } document.documentElement.style.background = T.bg;
    if (LY.isHub() && ui.nativeBg !== T.bg) { ui.nativeBg = T.bg; LY.native('bg', { c: T.bg }, 3000).catch(() => {}); } }
  L.applyLook();
}
const themeLabel = (id) => (id === 'auto' ? 'Automatisk' : THEMES[normTheme(id)].label);

/* ---------- Ikoner ---------- */
const ICON = {
  traening: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12',
  holdsport: 'M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z',
  skole: 'M2 9l10-5 10 5-10 5-10-5zM6 11v5c3.5 2.5 8.5 2.5 12 0v-5M22 9v6',
  smil: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 14s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01',
  aula: 'M2 9l10-5 10 5-10 5-10-5zM6 11v5c3.5 2.5 8.5 2.5 12 0v-5M22 9v6',
  vand: 'M12 3s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11zM9 14.5a3 3 0 0 0 3 3',
  billede: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 16l5-5 4 4 3-3 6 6M15.5 9.5a1.5 1.5 0 1 0 0-.01',
  kamera: 'M3 8a2 2 0 0 1 2-2h3l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  huset: 'M3 3h18v18H3zM3 11h7M10 3v8M14 11h7M14 11v10M3 16h4',
  lys: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
  bilen: 'M5 17h14M6 17v2M18 17v2M3 13l2-5.5A2 2 0 0 1 6.9 6h10.2A2 2 0 0 1 19 7.5l2 5.5v4H3v-4zM3 13h18M7.5 15h.01M16.5 15h.01M12 2.5l-1.5 2.5h3L12 7.5',
  bil: 'M5 17h14M6 17v2M18 17v2M3 13l2-5.5A2 2 0 0 1 6.9 6h10.2A2 2 0 0 1 19 7.5l2 5.5v4H3v-4zM3 13h18M7.5 15h.01M16.5 15h.01M12 2.5l-1.5 2.5h3L12 7.5',
  kampklar: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5l3.8 2.8-1.5 4.4H9.7l-1.5-4.4L12 7.5zM12 3v4.5M15.8 10.3l4.3-1.4M14.3 14.7l2.7 3.7M9.7 14.7 7 18.4M8.2 10.3 3.9 8.9',
  trafik: 'M5 17h14M6 17v2M18 17v2M3 13l2-6a2 2 0 0 1 1.9-1.4h10.2A2 2 0 0 1 19 7l2 6v4H3v-4zM3 13h18M7.5 15h.01M16.5 15h.01',
  people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 3.1a4 4 0 0 1 0 7.8M22 21v-1a6 6 0 0 0-4-5.6', palette: 'M12 2a10 10 0 1 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A5.7 5.7 0 0 0 22 9.7C22 5.4 17.5 2 12 2zM6.5 12.5h.01M9.5 7.5h.01M14.5 7.5h.01M17.5 11.5h.01', link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  awakeon: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', awakeoff: 'M3 10c2 3.2 5 5 9 5s7-1.8 9-5M5.6 13.4 4 16M9.5 14.8 9 17.6M14.5 14.8l.5 2.8M18.4 13.4 20 16',
  sunon: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4', sunoff: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  stroem: 'M5 2.5v3.5M9 2.5v3.5M3 6h8v3a4 4 0 0 1-8 0V6zM7 13v8.5M17.5 9s-4 4.6-4 7.5a4 4 0 0 0 8 0c0-2.9-4-7.5-4-7.5z', /* forbrug: stik + vanddråbe */ stik: 'M9 2v5M15 2v5M5.5 7h13v4.5a6.5 6.5 0 0 1-13 0V7zM12 18v4', bolt: 'M13 2 4 14h7l-1 8 9-12h-7l1-8z', /* stik: stikkontakt (strøm); bolt bruges ikke til strøm */
  todo: 'M10 6h10M10 12h10M10 18h10M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5',
  sport: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5l3.8 2.8-1.5 4.4H9.7l-1.5-4.4L12 7.5zM12 3v4.5M15.8 10.3l4.3-1.4M14.3 14.7l2.7 3.7M9.7 14.7 7 18.4M8.2 10.3 3.9 8.9',
  ball: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5l3.8 2.8-1.5 4.4H9.7l-1.5-4.4L12 7.5zM12 3v4.5M15.8 10.3l4.3-1.4M14.3 14.7l2.7 3.7M9.7 14.7 7 18.4M8.2 10.3 3.9 8.9',
  timer: 'M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', pause: 'M7 5h4v14H7zM13 5h4v14h-4z',
  blinds: 'M4 4h16M5 4v9M19 4v9M5 13h14M7 7h10M7 10h10M12 13v4M10 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  somfy: 'M4 4h16M5 4v9M19 4v9M5 13h14M7 7h10M7 10h10M12 13v4M10 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', stop: 'M8 8h8v8H8z',
  shuffle: 'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5', repeat: 'M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3',
  madro: 'M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 11h20M9 7c0-1.2 1-1.8 1-3M14 7c0-1.2 1-1.8 1-3',
  cd: 'M12 8v5l3 2M9 2h6M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', store: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  menu: 'M4 7h16M4 12h16M4 17h16', back: 'M15 6l-6 6 6 6', pin: 'M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6zM12 15v6',
  forside: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  kalender: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4',
  vejr: 'M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.5 1.5A2.8 2.8 0 0 0 8 19zM9 3v1.5M3.5 8.5H2M5 5l1 1M14 5l-1 1',
  nyheder: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5',
  musik: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  tv: 'M3 6h18v12H3zM8 21h8M10 10l4 2-4 2z',
  indstillinger: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  grip: '', play: 'M8 5v14l11-7z', pause: 'M7 5h3v14H7zM14 5h3v14h-3z', next: 'M5 5l9.5 7L5 19zM16 5h2.6v14H16z', prev: 'M19 5l-9.5 7L19 19zM5.4 5H8v14H5.4z',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7'
};
// Menupunkter med tjenestens eget logo (hentet fra deres hjemmeside)
const NAV_LOGO = { lys: new URL('lys-logo.png', location.href).href, musik: new URL('sonos-logo.png', location.href).href, kamera: new URL('kamera-logo.png', location.href).href, madro: new URL('../Madro/img/icon-192.png?v=2', location.href).href, somfy: 'https://www.somfy.dk/common/img/b2c_v4/favicon.ico', bilen: 'https://www.tesla.com/themes/custom/tesla_frontend/assets/favicons/favicon-196x196.png', holdsport: 'https://www.holdsport.dk/favicon_64x64.png', kampklar: 'dbu.dk', traening: 'claussloth.dk', aula: 'https://www.aula.dk/portal/static/favicons/blue/apple-touch-icon-120x120.png' };
// På mørk skærm: Sonos-logoet i den lyse udgave (sort skrift på hvid bund)
const NAV_LOGO_DARK = { musik: new URL('sonos-logo-hvid.png', location.href).href };
// Trafik: advarselstrekant med en regnbyge ind over (streg-ikon som de andre)
const NAV_TILE = { trafik: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><defs><mask id="trwm"><rect width="24" height="24" fill="#fff"/><path d="M14.6 9.6h5.9a2.6 2.6 0 0 0 .2-5.2 3.7 3.7 0 0 0-7 1.1 2.1 2.1 0 0 0 .9 4.1z" fill="#000" stroke="#000" stroke-width="3.5"/></mask></defs><g mask="url(#trwm)"><path d="M8.3 4.6 1.5 17a2 2 0 0 0 1.8 3h13.4a2 2 0 0 0 1.8-3L11.7 4.6a2 2 0 0 0-3.4 0z"/><path d="M10 10v3.6M10 16.8h.01"/></g><path d="M14.6 9.6h5.9a2.6 2.6 0 0 0 .2-5.2 3.7 3.7 0 0 0-7 1.1 2.1 2.1 0 0 0 .9 4.1z"/><path d="M16.6 12.4l-.7 1.6M19.6 12.4l-.7 1.6M22.4 12.4l-.7 1.6"/></svg>' };
const NAV_SUB = { kampklar: 'DBU', traening: 'Claus Sloth' };
// Nogle tjenester vises bare med navnet som "ikon" (fx aula, DBU)
const TEXT_ICON = { aula: 'aula', kampklar: 'DBU' };
// Teksten strækkes til samme bredde som de tegnede ikoner (de går fra ca. 2 til 22 i 24-feltet)
const textIcon = (t, size) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24"><text x="2.1" y="12.5" dominant-baseline="central" fill="currentColor" font-family="Outfit,system-ui,sans-serif" font-weight="800" font-size="${t.length > 3 ? 10 : 11}" textLength="19.8" lengthAdjust="spacingAndGlyphs">${t}</text></svg>`;
const svg = (name, size = 24, extra = '') => TEXT_ICON[name] ? textIcon(TEXT_ICON[name], size) : `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}><path d="${ICON[name]}"/></svg>`;
// Nyhedskildens eget ikon (det logo, kilden selv viser i browserfanen) – hentes fra kildens domæne via Googles favicon-tjeneste
const favDomain = (u) => { try { return new URL(u).hostname.split('.').slice(-2).join('.'); } catch (e) { return ''; } };
// Kun logoet (navnet står i title/alt); kan logoet ikke hentes, vises navnet i stedet
const srcTag = (u, name) => { const d = favDomain(u); return d ? `<img class="srcico solo" src="https://www.google.com/s2/favicons?domain=${esc(d)}&sz=64" alt="${esc(name)}" title="${esc(name)}" loading="lazy" onerror="this.replaceWith(document.createTextNode(this.alt))">` : esc(name); };
const srcIco = (u, cls = 'srcico') => { const d = favDomain(u); return d ? `<img class="${cls}" src="https://www.google.com/s2/favicons?domain=${esc(d)}&sz=64" alt="" loading="lazy" onerror="this.remove()">` : ''; };
const fillSvg = (name, size = 20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor"><path d="${ICON[name]}"/></svg>`;
const GRIP = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';

const PAGES = [
  { id: 'forside', label: 'Forside' }, { id: 'kalender', label: 'Kalender' }, { id: 'todo', label: 'To do' }, { id: 'madro', label: 'Madro' }, { id: 'vejr', label: 'Vejret' },
  { id: 'nyheder', label: 'Nyheder' }, { id: 'musik', label: 'Musik' }, { id: 'somfy', label: 'Screens' }, { id: 'kamera', label: 'Kameraer' }, { id: 'stroem', label: 'Forbrug' }, { id: 'sport', label: 'Sport' }, { id: 'trafik', label: 'Trafik' }, { id: 'holdsport', label: 'Holdsport' }, { id: 'traening', label: 'Claus Sloth' }, { id: 'aula', label: 'Aula' }, { id: 'kampklar', label: 'KampKlar' }, { id: 'bilen', label: 'Bilen' }, { id: 'lys', label: 'Lys' }, { id: 'huset', label: 'Huset' }, { id: 'tv', label: 'DR TV' }
];
// Tjenester ("app store"): hver tjeneste kan slås til og fra under Indstillinger → Tjenester.
// Slås en tjeneste fra, skjules kun dens side i menuen. Kort og indstillinger er der stadig.
const SERVICES = [
  { id: 'madro', name: 'Madro', icon: 'madro', desc: 'Madplan, indkøbsliste og opskrifter.', pages: ['madro'], widgets: ['madplan', 'dagensret', 'indkob', 'inspiration'], tabs: [] },
  { id: 'somfy', name: 'Somfy', icon: 'blinds', desc: 'Styr screens, markiser og gardiner.', pages: ['somfy'], widgets: ['screens'], tabs: [] },
  { id: 'kalender', name: 'Kalender', icon: 'kalender', desc: 'Familiens aftaler fra iCloud m.fl.', pages: ['kalender'], widgets: ['uge', 'naeste'], tabs: [] },
  { id: 'vejr', name: 'Vejret', icon: 'vejr', desc: 'Prognoser fra DMI og andre kilder for jeres steder.', pages: ['vejr'], widgets: ['vejr', 'steder'], tabs: ['vejr'] },
  { id: 'nyheder', name: 'Nyheder', icon: 'nyheder', desc: 'Overskrifter fra DR, TV 2, JP og egne kilder.', pages: ['nyheder'], widgets: ['nyheder', 'nyhed1'], tabs: ['nyheder'] },
  { id: 'musik', name: 'Musik (Sonos)', icon: 'musik', desc: 'Styr Sonos: afspil, rum og lydstyrke.', pages: ['musik'], widgets: ['sonos'], tabs: [] },
  { id: 'tv', name: 'DR TV', icon: 'tv', desc: 'Genveje til DR\'s kanaler.', pages: ['tv'], widgets: ['tv'], tabs: ['tv'] },
  { id: 'timer', name: 'Timer nedtælling', icon: 'timer', desc: 'Køkkentimer med alarm – fx til madlavning.', pages: [], widgets: ['timer'], tabs: [] },
  { id: 'el', name: 'Strøm', icon: 'stik', desc: 'Elpriser time for time og jeres elforbrug.', pages: ['stroem'], widgets: ['elpris', 'elforbrug', 'vasketid'], tabs: ['el'] },
  { id: 'fodbold', name: 'Sport', icon: 'ball', desc: 'Fodbold, Formel 1, tennis m.m. – kampe, resultater og stillinger.', pages: ['sport'], widgets: ['fodbold', 'stilling'], tabs: ['fodbold'] },
  { id: 'traening', name: 'Træning (TrainSoft)', icon: 'traening', desc: 'Holdbooking i fitnesscentret via TrainSoft.', pages: ['traening'], widgets: ['traening'] },
  { id: 'holdsport', name: 'Holdsport', icon: 'holdsport', desc: 'Træning og kampe fra Holdsport – meld til og fra.', pages: ['holdsport'], widgets: ['holdsport'] },
  { id: 'aula', name: 'Aula', icon: 'aula', desc: 'Skolens kalender, beskeder og opslag.', pages: ['aula'], widgets: ['auskema', 'aulektier'] },
  { id: 'kampklar', name: 'KampKlar (DBU)', icon: 'kampklar', desc: 'Fodbold fra DBU: holdets kampe og træning – tilmeld og frameld.', pages: ['kampklar'], widgets: [] },
  { id: 'billeder', name: 'Billeder', icon: 'billede', desc: 'Familiens billeder fra telefonerne – som kort og pauseskærm.', pages: [], widgets: ['billeder'], tabs: ['billeder'] },
  { id: 'kamera', name: 'Kameraer', icon: 'kamera', desc: 'UniFi Protect-kameraer: billeder og livevideo på skærmen med easyHome-appen.', pages: ['kamera'], widgets: ['kamera'], tabs: ['kamera'] },
  { id: 'huset', name: 'Huset (plantegning)', icon: 'huset', desc: 'Plantegning af huset med lamperne, hvor de hænger – tryk og styr.', pages: ['huset'], widgets: [], tabs: ['plan'] },
  { id: 'lys', name: 'Lys', icon: 'lys', desc: 'Styr WiZ-lamperne: tænd, sluk, dæmp og farver.', pages: ['lys'], widgets: ['lys'] },
  { id: 'vand', name: 'Vand', icon: 'vand', desc: 'Husets vandforbrug fra vandværkets portal (Forsyning Online) – som fane under Forbrug.', pages: [], widgets: ['vand'] },
  { id: 'tesla', name: 'Bilen (Tesla)', icon: 'bil', desc: 'Batteri og opladning fra jeres Tesla – start og stop.', pages: ['bilen'], widgets: ['bilen'] },
  { id: 'trafik', name: 'Trafik', icon: 'trafik', desc: 'Uheld, kø og vejarbejde nær jer fra Vejdirektoratet.', pages: ['trafik'], widgets: ['trafik'], tabs: ['trafik'] },
  { id: 'todo', name: 'To do', icon: 'todo', desc: 'Gøremål og faste pligter på skift.', pages: ['todo'], widgets: ['todo'], tabs: ['todo'] },
  { id: 'nedtaelling', name: 'Nedtællinger', icon: 'cd', desc: 'Dage til juleaften, ferie og fødselsdage.', pages: [], widgets: ['nedtaelling'], tabs: [] }
];
// Tjenester, der er fjernet helt (vises ikke under Tjenester og er altid slået fra)
const SVC_GONE = ['tv'];
const svcOn = (id) => !SVC_GONE.includes(id) && (!settings.services || settings.services[id] !== false);
const pageOn = (p) => SERVICES.every((x) => !x.pages.includes(p) || svcOn(x.id));
// En tjeneste, der er slået fra, er helt væk: hverken side i menuen, kort på forsiden eller beskeder.
// Kortene bliver liggende i opsætningen og kommer tilbage, når tjenesten slås til igen.
const widgetOn = (id) => SERVICES.every((x) => !x.widgets.includes(id) || (svcOn(x.id) && svcAllowed(x.id)));
// En fane i Indstillinger vises kun, når mindst én af de tjenester, den hører til, er slået til (faner uden tjeneste vises altid)
const tabOn = (id) => { const own = SERVICES.filter((x) => (x.tabs || []).includes(id) || x.id === id || (x.pages || []).includes(id)); return !own.length || own.some((x) => svcOn(x.id)); };
// Bruges tjenesten? Kun når den er slået til – så hentes dens data.
const svcUsed = (id) => svcOn(id);
const WIDGETS = { billeder: 'Billeder', kamera: 'Kameraer', lys: 'Lys', vits: 'Dagens vits', viden: 'Dagens viden', todo: 'To do', vasketid: 'Billig strøm', elpris: 'Elpris', elforbrug: 'Elforbrug', fodbold: 'Fodbold', stilling: 'Fodbold-stilling', naeste: 'Næste i kalenderen', dagensret: 'Dagens ret', nyhed1: 'Én nyhed ad gangen', timer: 'Timer nedtælling', screens: 'Screens (Somfy)', madplan: 'Madplan', indkob: 'Indkøbsliste', inspiration: 'Opskrift-inspiration', uge: 'Familiens uge', vejr: 'Vejret', steder: 'Vejret andre steder', nyheder: 'Nyheder', sonos: 'Musik (Sonos)', tv: 'DR TV', nedtaelling: 'Nedtælling', trafik: 'Trafik', holdsport: 'Holdsport', traening: 'Mine hold', beskeder: 'Beskeder', auskema: 'Skoleskema (Aula)', aulektier: 'Ugens lektier (Aula)', bilen: 'Bilen (Tesla)', vand: 'Vandforbrug' };
// Forsiden er et gitter af ens kvadrater. Et kort fylder w kvadrater i bredden og h i højden.
const SHAPES = [[1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [1, 3], [1, 4], [2, 2]];
// Telefon: egne størrelser (x.pw × x.ph), højst 2 i bredden – ændrer ikke vægskærmens forside
const PHONE_SHAPES = [[1, 1], [2, 1], [1, 2], [2, 2], [2, 3]];
const phoneShape = (x) => (x.pw && x.ph ? [x.pw, x.ph] : [2, 2]); // standard på telefonen: 2×2
const DEFAULT_SHAPE = { billeder: [2, 2], kamera: [2, 2], lys: [2, 1], vits: [2, 1], viden: [2, 1], todo: [1, 2], vasketid: [2, 1], elpris: [2, 1], elforbrug: [2, 1], stilling: [1, 2], fodbold: [2, 1], naeste: [1, 1], dagensret: [2, 1], nyhed1: [2, 1], timer: [1, 1], screens: [2, 1], madplan: [4, 1], indkob: [2, 1], inspiration: [2, 1], uge: [4, 1], vejr: [2, 1], steder: [2, 1], nyheder: [2, 1], sonos: [1, 1], tv: [1, 1], nedtaelling: [1, 1], trafik: [2, 1], holdsport: [2, 2], traening: [2, 1], beskeder: [2, 2], auskema: [2, 2], aulektier: [2, 2] };
const LEGACY = { S: [1, 1], M: [2, 1], L: [4, 1] };
// Smartphone (smal skærm): forsiden har 2 kolonner, og kortene højst 2 i bredden; man scroller på langs
const isPhone = () => window.matchMedia('(max-width:640px)').matches;
const shapeOf = (x) => (x.w && x.h ? [x.w, x.h] : LEGACY[x.size] || [1, 1]);
// Fri placering på forsiden: et kort med x,y (kolonne, række fra 1) står præcis der; kort uden placering fylder de ledige pladser
const freePos = (x, w) => (!isPhone() && x.x && x.y ? { c: Math.max(1, Math.min(x.x, gcols() - Math.min(w, gcols()) + 1)) } : null);
// Ingen kort må ligge oven i hinanden: kortet, der lige er flyttet (eller har fået ny størrelse), bliver liggende – de andre skubbes ned
function freeResolve(L, keepId) {
  const cols = gcols(); const rect = (x) => { const [w, h] = shapeOf(x); const ww = Math.min(w, cols); return { c: Math.max(1, Math.min(x.x || 1, cols - ww + 1)), r: x.y || 1, w: ww, h }; };
  const hit = (a, b) => a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h;
  const placed = []; const keep = L.find((x) => x.id === keepId);
  if (keep && keep.x && keep.y) placed.push(rect(keep));
  L.filter((x) => x !== keep && x.x && x.y).sort((a, b) => a.y - b.y || a.x - b.x).forEach((x) => { const R = rect(x); while (placed.some((p) => hit(p, R))) R.r++; x.y = R.r; x.x = R.c; placed.push(R); });
}
// Første gang et kort flyttes frit: alle kort får deres nuværende plads som fast placering
function freeFromDom(L) {
  const g = document.getElementById('grid'); if (!g) return; const gr = g.getBoundingClientRect(); const cols = gcols(); const cs = getComputedStyle(g);
  const k = gridZoom(); const gap = (parseFloat(cs.columnGap) || 16) * k; const cw = (gr.width - gap * (cols - 1)) / cols;
  const rh = (parseFloat(cs.gridAutoRows) || cw / k) * k;
  [...g.children].forEach((el) => { const x = L.find((y) => y.id === el.dataset.wid); if (!x || (x.x && x.y)) return; const r = el.getBoundingClientRect();
    x.x = Math.max(1, Math.round((r.left - gr.left) / (cw + gap)) + 1); x.y = Math.max(1, Math.round((r.top - gr.top) / (rh + gap)) + 1); });
}
const FIT = ['uge']; // kort der aldrig må skære indhold af – de bliver kompakte og vokser i højden ved behov
const sizeKey = (w) => (w >= 4 ? 'L' : w >= 2 ? 'M' : 'S');
const shapeIcon = (w, h) => `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26"><rect x="1" y="1" width="24" height="24" rx="3" fill="none" stroke="currentColor" stroke-opacity=".3"/><rect x="2" y="2" width="${w * 5.5}" height="${h * 5.5}" rx="1.5" fill="currentColor"/></svg>`;

/* ---------- Tilstand ---------- */
const D = { weather: null, weatherErr: null, wx: {}, wxErr: {}, compare: null, news: null, cal: null };
// Steder: det første sted er 'hjem' og bruges i header og tema
const home = () => settings.places[0];
// Udgangspunkt for ture og trafik: jeres præcise hjemmeadresse (Indstillinger → Trafik), ellers hjem-stedet fra vejret
const travelHome = () => (settings.homeAddr && settings.homeAddr.lat ? settings.homeAddr : settings.places[0]);
const placeLabel = (p) => p.label || p.name;
const placeById = (id) => settings.places.find((p) => p.id === id) || home();
const ui = { n1Idx: 0, n1At: Date.now(), sfMsg: '', inspIdx: 0, inspAt: Date.now(), calEdit: null, famMsg: null, cdIdx: 0, cdAt: Date.now(), cdMsg: null, bgMsg: null, sizeFor: null, newsIdx: 0, newsAt: Date.now(), feedMsg: null, feedDraft: null, page: pageFromHash(), setTab: 'familie', wPlace: null, fpPlace: 0, fpTouched: 0, editing: false, calWeek: 0, geo: null, geoMsg: '', tick: 0, connMsg: '' };
function pageFromHash() { const h = location.hash.slice(1); return [...PAGES.map((p) => p.id), 'indstillinger'].includes(h) && (h === 'indstillinger' || pageOn(h)) ? h : 'forside'; }

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }

/* ---------- Hjælpere ---------- */
function lighten(hex, amt = 0.72) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#E7E2DA';
  const n = parseInt(m[1], 16); const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * amt));
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
}
const evStyle = (e) => `background:${lighten(e.color)};border-left-color:${esc(e.color || '#888')};--c:${esc(e.color || '#888')}`;
// Forsiden pr. person: har den valgte person sin egen forside, vises den – ellers familiens
// iPhone: én fælles telefon-forside (settings.phoneLayout) – vægskærmen og Mac'en læser den aldrig.
// Indtil telefonen er tilpasset første gang, vises en kopi af familiens forside (kun læst, aldrig ændret herfra).
const curLayout = () => { if (isPhone()) return settings.phoneLayout || settings.layout; const own = settings.me && settings.layouts && settings.layouts[settings.me]; return own || settings.layout; };
// Tilpasses forsiden, mens en person er valgt, får personen sin egen forside (kopi af familiens første gang)
// Kortstørrelse (Store/Mellem/Små) pr. profil – og pr. skærm, da iPad og Mac er forskellige
// Store = 3, Mellem = 4, Små = 5 kort i bredden (et gammelt valg på 6 bliver til 5)
const gcols = () => Math.max(3, Math.min(5, (settings.gridColsBy || {})[settings.me || ''] || settings.gridCols || 4));
function editLayout() {
  if (isPhone()) { if (!settings.phoneLayout) settings.phoneLayout = JSON.parse(JSON.stringify(settings.layout)); return settings.phoneLayout; }
  if (!settings.me || !members().some((m) => m.id === settings.me)) return settings.layout;
  settings.layouts = settings.layouts || {};
  if (!settings.layouts[settings.me]) settings.layouts[settings.me] = JSON.parse(JSON.stringify(settings.layout));
  return settings.layouts[settings.me];
}
// Valgt profil: vis kun personens egne kalendere + fælles kalendere (uden ejer)
const members = () => (settings.family && settings.family.members) || [];
const meMember = () => members().find((m) => m.id === settings.me) || null;
function mineEvent(ev) {
  const me = meMember(); if (!me) return true;
  if (ev.hs || ev.ts || ev.db) return !ev.hsMember || ev.hsMember === me.id; // Holdsport/TrainSoft: den profil, aktiviteten hører til
  if (ev.au) { const k = aulaKidOf(me.id); return !k || (ev.auKids || []).includes(k.id); } // Aula: et barns profil ser kun sit eget
  const cal = settings.calendars.find((c) => c.id === ev.cal);
  return !cal || !cal.owner || cal.owner === me.id;
}
const initials = (n) => String(n || '?').trim().slice(0, 1).toUpperCase();
function eventsOn(day, page = false) {
  if (!D.cal) return [];
  const s = startOfDay(day); const e = addDays(s, 1); const hid = settings.calHidden || [];
  const evs = D.cal.events.filter((ev) => ev.start < e && ev.end > s && mineEvent(ev) && !hid.includes(ev.cal));
  // Længere tilbage end det halve år: hentes, når man bladrer derhen
  if (s < C.loadedFrom()) C.oldEvents(s).forEach((ev) => { if (ev.start < e && ev.end > s && mineEvent(ev) && !hid.includes(ev.cal)) evs.push(ev); });
  return evs;
}
// To do i kalenderen (kan slås til nederst i Kalender): gøremål på deres dato og faste pligter på deres dag
function todoEvents(s, e) {
  // Altid alle opgaver – også når kalenderen er filtreret på en person
  const name = (id) => (members().find((m) => m.id === id) || {}).name || '';
  const items = TD.items().filter((i) => i.due && !i.done && sameDay(TD.fromIso(i.due), s))
    .map((i) => ({ allDay: true, start: s, end: e, title: `✅ ${i.title}${TD.whoList(i.who).length ? ' · ' + TD.whoList(i.who).map(name).join(', ') : ''}`, color: '#2E9D5B', cal: '__todo', todo: true }));
  const ch = TD.choresOn(s).filter((x) => !x.late && (x.c.every === 'day' || sameDay(x.occ.due, s)))
    .map((x) => ({ allDay: true, start: s, end: e, title: `${x.done ? '✓ ' : ''}${x.c.icon || '✅'} ${x.c.title}${x.who ? ' · ' + name(x.who) : ''}`, color: '#8E5BD0', cal: '__todo', todo: true, done: !!x.done }));
  return ch.concat(items);
}
const evTime = (ev, day) => (ev.allDay ? 'Hele dagen' : (ev.start < startOfDay(day) ? 'Fortsat' : hhmm(ev.start)));
// Dagens menu fra Madro nederst i hver dag i kalenderen
function dayMenu(d) {
  if (MD.state.status !== 'ok') return '';
  const ms = MD.mealsOn(d); if (!ms.length) return '';
  return `<button class="daymenu" data-act="mdOpen" data-sub="madplan" title="${esc(ms.map((m) => m.title).join(', '))}"><span aria-hidden="true">🍽️</span><span>${esc(ms.map((m) => m.title).join(' · '))}</span></button>`;
}
function evHtml(ev, day, withWho = true) {
  return `<div class="ev" style="${evStyle(ev)}"><time>${esc(evTime(ev, day))}</time>${esc(ev.title)}${withWho && ev.who ? ` <span style="font-weight:600">· ${esc(ev.who)}</span>` : ''}</div>`;
}
function weekStart(offset = 0) { const t = startOfDay(new Date()); const dow = (t.getDay() + 6) % 7; return addDays(t, -dow + offset * 7); }
const cdDays = (c) => { const t = new Date((c.date || '') + 'T00:00'); return isNaN(t) ? null : Math.round((startOfDay(t) - startOfDay(new Date())) / 86400000); };
// Nedtællinger sorteret: kommende først (nærmeste øverst), overståede til sidst
// Nedtællingens billede: et af familiens billeder (uploadet eller fra iCloud-album) eller et billede, der er lagt direkte på nedtællingen
function cdImage(c) {
  if (c.photoId) { const p = PH.state.list.find((x) => x.id === c.photoId); if (p && p.url) return p.poster || p.url; const u = PH.cached(c.photoId); if (u) return u; if (p) PH.url(c.photoId).then(() => (ui.page === 'indstillinger' ? renderMain(false) : softRender())).catch(() => {}); return ''; }
  return M.getImage(c.imageId);
}
function cdPickRender() {
  let el = document.getElementById('cdPicker');
  if (ui.cdPick == null) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'cdPicker'; el.className = 'cdp-bg'; document.body.appendChild(el); }
  const L = PH.state.list; const own = (p) => { const m = memberOf(p.by); return m ? m.name : 'Fælles'; };
  const groups = {}; L.forEach((p) => { const k = p.url ? (PH.state.albums[p.album] || {}).name || 'iCloud-album' : 'Uploadede'; (groups[k] = groups[k] || []).push(p); });
  el.innerHTML = `<div class="cdp" role="dialog" aria-label="Vælg billede"><div class="cdp-h"><b>Vælg billede</b><button class="btn line" data-act="cdImgFile">Fra enheden …</button><button class="btn primary" data-act="cdPickClose">Luk</button></div>
    <div class="cdp-body">${L.length ? Object.entries(groups).map(([k, ps]) => `<div class="ph-sub">${esc(k)} · ${ps.length}</div><div class="cdp-grid">${ps.map((p) => `<button class="cdp-t" data-act="cdPickPhoto" data-id="${esc(p.id)}" title="${esc(own(p))}">${p.url ? `<img src="${esc(p.poster || p.url)}" alt="" loading="lazy">` : `<img data-pht="${esc(p.id)}" alt="">`}</button>`).join('')}</div>`).join('') : `<div class="empty">${PH.state.at ? 'Ingen billeder endnu – tilføj dem under Indstillinger → Billeder, eller vælg Fra enheden.' : 'Henter billeder …'}</div>`}</div></div>`;
}
function countdowns(where = 'card') {
  // Pr. person: en nedtælling med en ejer vises kun på den persons profil (fælles vises for alle)
  const list = (settings.countdowns || []).filter((c) => (where === 'all' || !c.owner || !settings.me || c.owner === settings.me)).filter((c) => (c.name || c.date) && (where === 'card' ? c.showCard !== false : where === 'top' ? c.showTop !== false : true)).map((c) => ({ ...c, days: cdDays(c) })).filter((c) => c.days !== null);
  return list.filter((c) => c.days >= 0).sort((a, b) => a.days - b.days).concat(list.filter((c) => c.days < 0).sort((a, b) => b.days - a.days));
}

const fmtTemp = (t) => (t === null || t === undefined ? '–' : `${Math.round(t)}°`);
const num = (v, d = 1) => (v === null || v === undefined ? '–' : v.toFixed(d).replace('.', ','));
const needProxyMsg = (what) => `<div class="empty">${esc(what)} kræver forbindelsen til jeres lille server (Cloudflare Worker). <button class="btn line" data-act="openSet" data-tab="forbindelse">Opsæt i Indstillinger</button></div>`;

/* ---------- Navigation ---------- */
// Sidemenuens rækkefølge (Indstillinger → Tjenester); sider uden plads i listen kommer bagest i standardrækkefølgen
const navPos = (id) => { const o = settings.navOrder || []; const i = o.indexOf(id); return i < 0 ? 1000 + PAGES.findIndex((p) => p.id === id) : i; };
// Alle sider, der er slået til under Tjenester – og dem den valgte person selv har valgt at vise i sin menu
const navAll = () => PAGES.filter((p) => pageOn(p.id)).sort((a, b) => navPos(a.id) - navPos(b.id));
// Børnenes adgang (styres af de voksne under Indstillinger → Familie): hvilke sider et familiemedlem må se, og om det må åbne Indstillinger
const accessOf = (id) => ((settings.access || {}).kids || {})[id || ''] || null;
const myAccess = () => accessOf(settings.me);
const pageAllowed = (id) => { const a = myAccess(); if (!a || id === 'forside') return true; if (id === 'indstillinger') return !!a.settings; return !(a.off || []).includes(id); };
const svcAllowed = (svcId) => { const a = myAccess(); if (!a) return true; const sv = SERVICES.find((x) => x.id === svcId); return !sv || !sv.pages.length || sv.pages.some((p) => pageAllowed(p)); };
const navHidden = () => ((settings.navHide || {})[settings.me || ''] || []);
const navPages = () => { const h = navHidden(); return navAll().filter((p) => p.id === 'forside' || (!h.includes(p.id) && pageAllowed(p.id))); };
function renderNav() {
  const nav = $('#nav');
  if (settings.navPin) settings.navOpen = true; // fastlåst menu er altid åben
  nav.classList.toggle('open', settings.navOpen);
  const was = document.body.classList.contains('navpinned'); const changed = was !== !!settings.navPin;
  // Menuen låses fast/op: forsiden glider over i den nye bredde (kortene flytter og skifter størrelse blødt)
  const name = () => document.querySelectorAll('#grid > .w').forEach((el, i) => { el.style.viewTransitionName = 'w' + i; });
  const apply = () => { document.body.classList.toggle('navpinned', !!settings.navPin); if (changed && ui.page === 'forside') { $('#main')._rest = null; renderMain(); name(); } };
  if (changed && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    name(); document.body.classList.add('vt');
    const t = document.startViewTransition(apply);
    t.finished.finally(() => { document.body.classList.remove('vt'); document.querySelectorAll('#grid > .w').forEach((el) => { el.style.viewTransitionName = ''; }); if (ui.page !== 'forside') window.dispatchEvent(new Event('resize')); });
  } else { apply(); if (changed) setTimeout(() => window.dispatchEvent(new Event('resize')), 320); }
  let shade = document.getElementById('navShade');
  if (!shade) { shade = document.createElement('div'); shade.id = 'navShade'; shade.className = 'navshade'; shade.dataset.act = 'toggleNav'; document.body.appendChild(shade); }
  shade.classList.toggle('show', settings.navOpen && !settings.navPin);
  // Holdsport vises med sit eget ikon og navnet under, så man kan se, at det er Holdsport
  // Vejret i menuen: ikonet viser vejret lige nu derhjemme
  const wxNow = D.weather && D.weather.now ? W.weatherIcon(D.weather.now.code, D.weather.now.isDay, 24) + `<b class="nav-wxt">${Math.round(D.weather.now.temp)}°</b>` : '';
  const item = (p) => { const img = p.id === 'musik' && isDarkTheme(currentThemeId()) ? NAV_LOGO_DARK.musik : NAV_LOGO[p.id]; const tile = p.id === 'vejr' && wxNow ? wxNow : NAV_TILE[p.id]; if (tile) return `<button data-act="nav" data-page="${p.id}" aria-label="${esc(p.label)}" ${ui.page === p.id ? 'aria-current="page"' : ''} class="logo"><span class="nav-logo tile">${tile}</span><span class="lbl">${esc(p.label)}</span></button>`;
    return `<button data-act="nav" data-page="${p.id}" aria-label="${esc(p.label)}" ${ui.page === p.id ? 'aria-current="page"' : ''}${img ? ' class="logo"' : ''}>${img ? `<span class="nav-logo"><img src="${/^https:/.test(img) ? img : `https://www.google.com/s2/favicons?domain=${img}&sz=64`}" alt=""${/^https:/.test(img) && !/github\.io$/.test(new URL(img).hostname) ? ` data-alt="https://www.google.com/s2/favicons?domain=${new URL(img).hostname.replace(/^www\./, '')}&sz=64"` : ''} onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.removeAttribute('data-alt')}else this.parentNode.outerHTML='${svg(p.id).replace(/"/g, '&quot;').replace(/'/g, '')}'"><small>${esc(NAV_SUB[p.id] || p.label)}</small></span>` : svg(p.id)}<span class="lbl">${esc(p.label)}</span></button>`; };
  nav.innerHTML = `<button class="toggle" data-act="toggleNav" aria-expanded="${settings.navOpen}" aria-label="${settings.navOpen ? 'Luk menu' : 'Åbn menu'}">${svg(settings.navOpen ? 'back' : 'menu', 22)}<span class="lbl">Luk menu</span></button>${settings.navOpen ? `<button class="pin" data-act="pinNav" aria-pressed="${!!settings.navPin}" aria-label="${settings.navPin ? 'Lås menuen op' : 'Lås menuen åben'}">${svg('pin', 20)}</button>` : ''}
    ${navPages().map(item).join('')}<div class="sp"></div>
    <div class="nav-foot">${navToolsHtml()}${item({ id: 'indstillinger', label: 'Indstillinger' })}</div>`;
  lyNavDot();
}

/* ---------- Hold skærmen tændt (Wake Lock) ---------- */
let wakeLock = null;
async function applyWakeLock() {
  if (LY.isHub()) { LY.native('keepOn', { on: true }, 4000).catch(() => {}); return; } // appen: easyHome slukker selv skærmen helt efter den valgte tid (øjet forhindrer det)
  try {
    if (settings.keepAwake && !document.hidden) {
      if (!('wakeLock' in navigator)) { toast('Denne skærm kan ikke holdes tændt fra appen – slå automatisk lås fra i enhedens indstillinger'); return; }
      if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    } else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
// Låsen slipper, når appen skjules – tag den igen, når den kommer frem
document.addEventListener('visibilitychange', applyWakeLock);

/* ---------- Header ---------- */
// Vejret i toppen: sted, nu, og hvordan det udvikler sig de næste timer
function wxTrend(w) {
  const now = Date.now();
  const next = w.hours.filter((h) => h.time.getTime() > now).slice(0, 6);
  if (!next.length) return null;
  const in3 = next[Math.min(2, next.length - 1)];
  const d = in3.temp - w.now.temp;
  const arrow = d >= 1 ? '↗' : d <= -1 ? '↘' : '→';
  const wet = (h) => h.rain >= 0.2 || [51, 53, 55, 61, 63, 65, 71, 73, 75, 80, 81, 82, 85, 86, 95, 96, 99].includes(h.code);
  const nowWet = w.now.rain > 0 || wet(next[0]);
  let msg = '';
  if (!nowWet) { const r = next.find(wet); if (r) msg = (r.code >= 71 && r.code <= 86 && r.code !== 80 && r.code !== 81 && r.code !== 82 ? 'sne' : 'regn') + ' fra kl. ' + pad(r.time.getHours()); }
  else { const dry = next.find((h) => !wet(h)); msg = dry ? 'tørt fra kl. ' + pad(dry.time.getHours()) : 'regn de næste timer'; }
  if (!msg) { const c = next.find((h) => W.codeText(h.code) !== W.codeText(w.now.code)); if (c) msg = W.codeText(c.code).toLowerCase() + ' fra kl. ' + pad(c.time.getHours()); }
  return { arrow, temp: in3.temp, at: in3.time, msg };
}
function wxChip(w) {
  const t = wxTrend(w);
  return `<button class="chip wxchip" data-act="nav" data-page="vejr" aria-label="Vejret">${W.weatherIcon(w.now.code, w.now.isDay, 24)}<span class="wxc-place">${esc(placeLabel(home()))}</span><b>${fmtTemp(w.now.temp)}</b>${t ? `<span class="wxc-trend" title="Om 3 timer">${t.arrow} ${fmtTemp(t.temp)}</span>${t.msg ? `<span class="wxc-msg">· ${esc(t.msg)}</span>` : ''}` : `<span class="wxc-msg">· ${esc(W.codeText(w.now.code).toLowerCase())}</span>`}</button>`;
}

// Værktøjer nederst i menuen (over Indstillinger): lys/mørk skærm, hold skærmen tændt og – på forsiden – tilpas forside
// Vægskærmen uden sidemenu: lys/mørk, øjet (dvale), pauseskærm, indstillinger og sluk ligger i bunden ved musikken
function ftrToolsHtml() {
  const dark = isDarkTheme(currentThemeId());
  return `<span class="ftools"><button class="ftool${settings.themeForce ? ' on' : ''}" data-act="themeFlip" aria-label="${dark ? 'Lys skærm' : 'Mørk skærm'}">${svg(dark ? 'sunon' : 'sunoff', 22)}</button><button class="ftool${settings.keepAwake ? ' on' : ''}" data-act="awake" aria-pressed="${!!settings.keepAwake}" aria-label="${settings.keepAwake ? 'Skærmen holdes tændt' : 'Skærmen må gå i dvale'}">${svg(settings.keepAwake ? 'awakeon' : 'awakeoff', 22)}</button>${svcUsed('billeder') && PH.shown().length ? `<button class="ftool" data-act="phSaverNow" aria-label="Start pauseskærm">${svg('billede', 22)}</button>` : ''}<button class="ftool${ui.page === 'indstillinger' ? ' on' : ''}" data-act="nav" data-page="indstillinger" data-direct="1" aria-label="Indstillinger">${svg('indstillinger', 22)}</button><button class="ftool nav-off" aria-label="Sluk skærmen – hold nede i 3 sekunder"><i class="off-ring"></i>${ico('power', 22)}</button></span>`;
}
function navToolsHtml() {
  return `<div class="nav-tools">${`<button class="nav-tool nav-theme${settings.themeForce ? ' on' : ''}" data-act="themeFlip" aria-label="${isDarkTheme(currentThemeId()) ? 'Lys skærm' : 'Mørk skærm'}" title="${isDarkTheme(currentThemeId()) ? 'Lys skærm' : 'Mørk skærm'}">${svg(isDarkTheme(currentThemeId()) ? 'sunon' : 'sunoff', 22)}</button><button class="nav-tool${settings.keepAwake ? ' on' : ''}" data-act="awake" aria-pressed="${!!settings.keepAwake}" aria-label="${settings.keepAwake ? 'Skærmen holdes tændt – tryk for at lade den slukke' : 'Hold skærmen tændt'}" title="${settings.keepAwake ? 'Skærmen holdes tændt' : 'Skærmen må slukke'}">${svg(settings.keepAwake ? 'awakeon' : 'awakeoff', 22)}</button>`}${ui.page === 'forside' ? `<button class="nav-tool nav-edit${ui.editing ? ' on' : ''}" data-act="edit" aria-pressed="${ui.editing}" aria-label="${ui.editing ? 'Færdig med at tilpasse forsiden' : 'Tilpas forside'}" title="${ui.editing ? 'Færdig' : 'Tilpas forside'}">${ui.editing ? ico('check', 22) : ico('edit', 22)}<span class="lbl">${ui.editing ? 'Færdig' : 'Tilpas forside'}</span></button>` : ''}${svcUsed('billeder') && PH.shown().length && !isPhone() ? `<button class="nav-tool" data-act="phSaverNow" aria-label="Start pauseskærm" title="Pauseskærm">${svg('billede', 22)}<span class="lbl">Pauseskærm</span></button>` : ''}${LY.isHub() ? `<button class="nav-tool nav-close nav-off" aria-label="Sluk skærmen – hold knappen nede i 3 sekunder" title="Hold nede for at slukke"><i class="off-ring"></i>${ico('power', 22)}<span class="lbl">Sluk</span></button>` : ''}</div>`;
}
function renderHeader() {
  const now = new Date();
  const w = D.weather;
  const next = settings.cdTop ? countdowns('all').find((c) => c.id === settings.cdTop && c.days >= 0) : null;
  $('#hdr').innerHTML = `
    ${soloMode() ? `<button class="hdr-home" data-act="chapShow" aria-label="Til startsiden">${svg('forside', 26)}</button>` : ''}<button class="hdr-menu" data-act="toggleNav" aria-label="Åbn menu">${svg('menu', 22)}</button>
    <div class="clock"><b id="clk">${hhmm(now)}</b><span>${(() => { const t = longDate(now); const i = t.indexOf(' '); return i > 0 ? `<i>${esc(t.slice(0, i))}</i> ${esc(t.slice(i + 1))}` : esc(t); })()}</span></div>
    ${LY.isHub() ? `<span class="chap-wx hdr-wx" id="hdrWx" data-act="nav" data-page="vejr" data-direct="1" role="button" aria-label="Vejret">${topWxHtml()}</span>` : w ? wxChip(w) : ''}
    ${next ? `<span class="chip accent">${next.days === 0 ? `I dag: ${esc(next.name)}` : `${next.days} ${next.days === 1 ? 'dag' : 'dage'} til ${esc(next.name.toLowerCase())}`}</span>` : ''}
    <div class="right"><span class="bell-wrap" id="bellWrap">${bellHtml()}</span>${TM.timers().some((t) => !t.done && !t.paused) ? `<button class="chip tmchip" id="tmChip" data-act="nav" data-page="forside" data-direct="1" aria-label="Timer">${svg('timer', 18)}<b>${TM.fmt(Math.min(...TM.timers().filter((t) => !t.done && !t.paused).map(TM.left)))}</b></button>` : ''}${members().length && !LY.isHub() ? `<div class="profiles${settings.me ? ' picked' : ''}" role="group" aria-label="Hvem bruger skærmen?">${members().map((m) => `<button class="avatar" data-act="pickMe" data-id="${esc(m.id)}" aria-pressed="${settings.me === m.id}" aria-label="${esc(m.name)}${settings.me === m.id ? ' (valgt – tryk for alle)' : ''}" style="--c:${esc(m.color)}">${esc(initials(m.name))}</button>`).join('')}</div>` : ''}</div>`;
}

/* ---------- Klokken i toppen: antal beskeder (samme som Beskeder-kortet) – tryk for at se dem ---------- */
function bellHtml() {
  let ms = []; let err = ''; try { ms = allMessages(); } catch (e) { ms = []; err = (e && e.message) || String(e); console.error('Beskeder', e); }
  const n = ms.length;
  const pop = ui.bellOpen ? `<div class="bell-pop" role="dialog" aria-label="Beskeder"><div class="bell-h"><b>Beskeder</b>${n ? `<span class="msw-n">${n}</span>` : ''}</div>${n ? `<div class="msw-list bell-list">${msgGroups(ms)}</div>` : (err ? `<div class="msw-none"><span class="err">Beskederne kunne ikke vises: ${esc(err)}</span></div>` : '<div class="msw-none"><b>✓</b><span>Ingen nye beskeder</span></div>')}</div>` : '';
  const ring = n > (ui.bellN ?? n); ui.bellN = n;
  return `<button class="bell${n ? ' has' : ''}${ring ? ' ring' : ''}${ui.bellOpen ? ' on' : ''}" data-act="bell" aria-label="Beskeder${n ? ': ' + n + ' nye' : ''}" aria-expanded="${!!ui.bellOpen}">${BELL_SVG}${n ? `<em>${n > 99 ? '99+' : n}</em>` : ''}</button>${pop}`;
}
const BELL_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
function renderBell() { const h = bellHtml(); ['bellWrap', 'bellWrapChap'].forEach((id) => { const el = document.getElementById(id); if (!el) return; const hh = id === 'bellWrapChap' || !document.getElementById('bellWrapChap') ? h : h.replace(/<div class="bell-pop"[\s\S]*$/, ''); if (el._h !== hh.replace(' ring', '')) { el.innerHTML = hh; el._h = hh.replace(' ring', ''); } }); } // startsiden har sin egen klokke øverst til højre
function bellRefresh() { if (!ui.bellOpen) renderBell(); } // er listen åben, opdateres den ikke under fingeren
// Luk listen ved tryk udenfor – eller når man har trykket på en besked
document.addEventListener('click', (e) => {
  if (ui.twOpen && !e.target.closest('.tw-pick')) { ui.twOpen = ''; setTimeout(() => renderMain(false), 0); } if (!ui.bellOpen) return; const w = e.target.closest && e.target.closest('#bellWrap,#bellWrapChap');
  if (!w || (e.target.closest('.bell-pop [data-act]') && !e.target.closest('[data-act="msgHide"],[data-act="msgMore"]'))) { ui.bellOpen = false; setTimeout(renderBell, 0); } else if (e.target.closest('[data-act="msgHide"],[data-act="msgMore"]')) setTimeout(renderBell, 0); });

/* ---------- Footer ---------- */
function renderFooter() {
  const np = S.nowPlaying();
  const items = D.news && D.news.items.length ? D.news.items.slice(0, 10) : [];
  const top = items.length ? items[ui.tick % items.length] : null;
  let music;
  if (S.state.connected) {
    music = `<span class="fctl"><button class="fbtn" data-act="sPrev" aria-label="Forrige nummer">${fillSvg('prev', 14)}</button><button class="pp" data-act="sPlay" aria-label="${np.playing ? 'Pause' : 'Afspil'}">${fillSvg(np.playing ? 'pause' : 'play', 18)}</button><button class="fbtn" data-act="sNext" aria-label="Næste nummer">${fillSvg('next', 14)}</button></span>
      ${np.image ? `<span class="npart" style="background-image:url('${esc(np.image)}')" aria-hidden="true"></span>` : ''}<button class="np" data-act="nav" data-page="musik" aria-label="Gå til Musik"><b>${esc(np.title || 'Intet spiller')}</b><span>${esc(np.artist || 'Sonos')} · ${esc(np.group || '')}</span></button>
      ${np.volume !== null ? `<span class="fvol"><button class="fbtn" data-act="sVol" data-d="-5" aria-label="Skru ned">−</button><b aria-live="polite" aria-label="Lydstyrke">${np.volume}</b><button class="fbtn" data-act="sVol" data-d="5" aria-label="Skru op">+</button></span>` : ''}`;
  } else {
    music = `<button class="pp" data-act="nav" data-page="musik" aria-label="Musik">${svg('musik', 20)}</button><button class="np" data-act="nav" data-page="musik" aria-label="Gå til Musik"><b>Sonos</b><span>Ikke forbundet endnu</span></button>`;
  }
  if (LY.isHub()) music += ftrToolsHtml();
  if ($('#ftr').hidden !== !music) { $('#ftr').hidden = !music; requestAnimationFrame(() => { if (ui.page === 'forside') scaleGrid(); }); }
  if ($('#ftr')._h !== music && !document.querySelector('#ftr .nav-off.holding')) { $('#ftr')._h = music; $('#ftr').innerHTML = music; }
  renderNews();
}
// Nyheder: en bjælke over bunden, hvor overskrifterne løber hen over skærmen (tryk på en overskrift for at læse den)
let newsKey = '';
function renderNews() {
  const el = $('#newsbar'); if (!el) return;
  const on = svcUsed('nyheder'); const items = on && D.news && D.news.items.length ? D.news.items.slice(0, 12) : [];
  // Bygges kun om, når overskrifterne skifter (eller hvert 10. minut for tiden) – ellers starter løbet forfra
  const key = !on ? 'off' : items.length ? items.map((x) => x.link).join('|') + Math.floor(Date.now() / 600000) : 'wait';
  if (key === newsKey) return; newsKey = key;
  // Kommer bjælken frem (eller forsvinder), ændres pladsen til forsiden: regn rækkerne om, så den nederste række ikke skæres over
  if (el.hidden !== !on) { el.hidden = !on; requestAnimationFrame(() => { if (ui.page === 'forside') scaleGrid(); }); }
  if (!on) { el.innerHTML = ''; return; }
  const lab = `<button class="nb-lab" data-act="nav" data-page="nyheder" aria-label="Gå til Nyheder">${svg('nyheder', 18)}</button>`;
  if (!items.length) { el.innerHTML = lab + `<div class="nb-win"><span class="nb-i">${hasProxy() || settings.news.publicProxyForTest ? 'Henter nyheder …' : 'Ingen forbindelse til serveren'}</span></div>`; return; }
  const one = (dup) => items.map((x) => `<a class="nb-i" href="${esc(x.link)}" data-read="${esc(x.source)}" target="_blank" rel="noopener"${dup ? ' tabindex="-1"' : ''}><b>${srcTag(x.link, x.source)}</b>${x.date ? `<time>${esc(relTime(x.date))}</time>` : ''}<span>${esc(x.title)}</span></a>`).join('');
  el.innerHTML = lab + `<div class="nb-win"><div class="nb-run">${one(false)}<span class="nb-dup" aria-hidden="true">${one(true)}</span></div></div>`;
  // Fast læsehastighed uanset hvor mange overskrifter der er
  requestAnimationFrame(() => { const run = el.querySelector('.nb-run'); if (run) run.style.animationDuration = Math.max(30, run.scrollWidth / 2 / 75) + 's'; });
}

/* ---------- Forside-widgets ---------- */
// Fælles overskrift for alle kort: altid én linje i samme højde. For lang tekst forkortes med …
const cardHead = (title, right = '') => `<div class="whead"><span class="lab" title="${esc(title)}">${esc(title)}</span>${right}</div>`;
// Kalenderkortet: et antal dage frem fra i dag. Antallet vælges under Tilpas forside (ellers efter kortets størrelse).
function wUge(size, h = 1, w = 1, x = null) {
  const today = startOfDay(new Date());
  const demo = D.cal && D.cal.demo ? '<span class="small muted">Eksempel</span>' : '';
  if (!D.cal) return cardHead('Kalender') + '<div class="empty">Henter kalender …</div>';
  const auto = w === 1 ? (h >= 2 ? h * 2 : 1) : h >= 2 ? Math.min(7, w * 3) : Math.min(7, [0, 0, 3, 4, 6][w] || 6);
  const n = Math.max(1, Math.min(7, +(x && x.days) || auto));
  
  const tag = (d) => (sameDay(d, today) ? 'I dag' : sameDay(d, addDays(today, 1)) ? 'I morgen' : cap(DAYS[d.getDay()]));
  const evRow = (e, d) => e.allDay ? `<div class="cw-ad" ${evRef(e)} style="--c:${esc(e.color || '#888')};--l:${lighten(e.color)}">${esc(e.title)}</div>`
    : `<div class="cw-ev" ${evRef(e)} style="--c:${esc(e.color || '#888')};--l:${lighten(e.color)}"><time>${esc(evTime(e, d))}</time><span>${esc(e.title)}</span></div>`;
  const sorted = (d) => { const now = Date.now(); const l = eventsOn(d).filter((e) => e.allDay || e.end.getTime() > now); /* overståede aftaler forsvinder */ return l.filter((e) => e.allDay).concat(l.filter((e) => !e.allDay)); };
  const list = (d) => { const l = sorted(d); return l.length ? l.map((e) => evRow(e, d)).join('') : '<span class="cw-none">Ingen aftaler</span>'; };
  // Når dagens sidste aftale er overstået, starter kortet med i morgen
  // (heldagsaktiviteter holder ikke dagen fast om aftenen – så vises morgendagen, også dens heldagsaktiviteter)
  const tl = sorted(today); const timedLeft = tl.some((e) => !e.allDay); const hadTimed = eventsOn(today).some((e) => !e.allDay);
  const start = timedLeft || (tl.length && !hadTimed && new Date().getHours() < 18) ? today : addDays(today, 1);
  const days = Array.from({ length: n }, (_, i) => addDays(start, i));
  const title = n === 1 ? (start === today ? 'I dag' : 'I morgen') : n === 2 && start === today ? 'I dag og i morgen' : 'Næste ' + n + ' dage';
  const cols = w >= 2 && n > 1 ? Math.min(n, h >= 2 ? Math.ceil(n / h) : w * 2) : 1;
  // Altid som tidslinje (uanset kortets bredde)
  return cardHead(title, demo) + calTimeline(days, today);
  if (cols === 1) {
    return `${cardHead(title, demo)}<div class="cw-list${h === 1 ? ' cw-low' : ''}">${days.map((d) => `<div class="cw-row${sameDay(d, today) ? ' today' : ''}"><div class="cw-date"><b>${d.getDate()}</b><span>${esc(tag(d))}</span></div><div class="cw-evs">${list(d)}</div></div>`).join('')}</div>`;
  }
  return `${cardHead(title, demo)}<div class="cw-cols days${h === 1 ? ' cw-low' : ''}" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-auto-rows:minmax(0,1fr)">${days.map((d) => `<div class="cw-day${sameDay(d, today) ? ' today' : ''}"><div class="cw-dh"><span>${esc(tag(d))}</span><b>${d.getDate()}.</b></div><div class="cw-evs">${list(d)}</div></div>`).join('')}</div>`;
}
// Kalenderkortet som tidslinje: heldagsaktiviteter øverst; til venstre en tidslinje med "nu".
// Aftaler i gang står over "nu" og toner ud, efterhånden som de er ved at være slut. Den næste aftale er størst,
// og de senere bliver større, jo nærmere de kommer.
function calTimeline(days, today) {
  const now = Date.now(); const first = days[0]; const lastEnd = addDays(days[days.length - 1], 1);
  const allDayOn = (d) => eventsOn(d).filter((e) => e.allDay || (e.start <= d && e.end >= addDays(d, 1)));
  const ad = allDayOn(first);
  const seen = new Set(); const evs = [];
  days.forEach((d) => eventsOn(d).forEach((e) => { if (seen.has(e) || ad.includes(e) || e.allDay || (e.start <= d && e.end >= addDays(d, 1)) || e.end.getTime() <= now || e.start >= lastEnd) return; seen.add(e); evs.push(e); }));
  evs.sort((a, b) => a.start - b.start);
  const on = evs.filter((e) => e.start.getTime() <= now); const up = evs.filter((e) => e.start.getTime() > now);
  const chips = ad.length ? `<div class="tl-ad">${ad.map((e) => `<span class="cw-ad" ${evRef(e)} style="--c:${esc(e.color || '#888')};--l:${lighten(e.color)}">${esc(e.title)}</span>`).join('')}</div>` : '';
  const dlabel = (d) => (sameDay(d, today) ? 'I dag' : sameDay(d, addDays(today, 1)) ? 'I morgen' : cap(DAYS_LONG[d.getDay()]) + ' ' + d.getDate() + '.');
  const row = (e, cls, style) => `<div class="tl-ev ${cls}" ${evRef(e)} style="--c:${esc(e.color || 'var(--accent)')};${style}"><time>${hhmm(e.start)}${cls === 'on' ? '–' + hhmm(e.end) : ''}</time><b>${esc(e.title)}</b>${cls === 'next' && e.location ? `<small>${esc(e.location.split(/\n|,/)[0])}</small>` : ''}</div>`;
  let html = '';
  on.forEach((e) => { const left = Math.max(0, Math.min(1, (e.end - now) / Math.max(1, e.end - e.start))); html += row(e, 'on', `--o:${(0.25 + 0.75 * left).toFixed(2)}`); });
  html += `<div class="tl-now"><i></i><b>${hhmm(new Date())}</b></div>`;
  let lastDay = startOfDay(new Date());
  up.forEach((e, i) => {
    const d0 = startOfDay(e.start);
    if (!sameDay(d0, lastDay)) { const dad = allDayOn(d0).filter((x) => !ad.includes(x)); html += `<div class="tl-day"><span>${esc(dlabel(d0))}</span>${dad.map((x) => `<em style="--l:${lighten(x.color)}">${esc(x.title)}</em>`).join('')}</div>`; lastDay = d0; }
    const hrs = (e.start.getTime() - now) / 3600000; const near = Math.max(0, Math.min(1, 1 - hrs / 36));
    html += i === 0 ? row(e, 'next', '') : row(e, 'later', `--s:${near.toFixed(2)}`);
  });
  if (!up.length) html += '<div class="tl-none">Ingen flere aftaler</div>';
  return `<div class="tl">${chips}<div class="tl-list" data-trim>${html}</div></div>`;
}
const i0 = (d, today) => (sameDay(d, today) ? 'I dag' : sameDay(d, addDays(today, 1)) ? 'I morgen' : cap(DAYS_LONG[d.getDay()]) + ' ' + d.getDate() + '.');
function pageArrows(scope, idx, n, what) {
  if (n < 2) return '';
  return `<span class="parrows"><button class="arr" data-act="wStep" data-scope="${scope}" data-dir="-1" aria-label="Forrige ${what}">‹</button>
    <span class="dots" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('')}</span>
    <button class="arr" data-act="wStep" data-scope="${scope}" data-dir="1" aria-label="Næste ${what}">›</button></span>`;
}
const placeArrows = (scope, idx) => pageArrows(scope, idx, settings.places.length, 'sted');
// Kortets form: lille (1×1), bred (≥2×1), høj (1×≥2) eller stor (≥2×≥2)
const shapeKind = (w, h) => (w >= 2 && h >= 2 ? 'big' : w >= 2 ? 'wide' : h >= 2 ? 'tall' : 'tiny');
// Levende vejr: en stille animation bag kortet efter vejret lige nu – regn der falder, sol der skinner, sne, skyer, tåge, torden, stjerner
function wxScene(code, isDay, windMs = 0) {
  const k = W.kindOf(code, isDay); const rnd = (i, m) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return (x - Math.floor(x)) * m; }; // faste "tilfældige" placeringer
  const drops = (n, cls) => Array.from({ length: n }, (_, i) => `<i class="${cls}" style="left:${rnd(i + 1, 100).toFixed(1)}%;animation-delay:-${rnd(i + 7, 2).toFixed(2)}s;animation-duration:${(0.7 + rnd(i + 3, 0.6)).toFixed(2)}s"></i>`).join('');
  const flakes = (n) => Array.from({ length: n }, (_, i) => `<i class="flake" style="left:${rnd(i + 1, 100).toFixed(1)}%;animation-delay:-${rnd(i + 5, 8).toFixed(2)}s;animation-duration:${(6 + rnd(i + 2, 5)).toFixed(2)}s;--s:${(0.6 + rnd(i + 9, 0.8)).toFixed(2)}"></i>`).join('');
  const stars = (n) => Array.from({ length: n }, (_, i) => `<i class="star" style="left:${rnd(i + 1, 100).toFixed(1)}%;top:${rnd(i + 11, 60).toFixed(1)}%;animation-delay:-${rnd(i + 3, 4).toFixed(2)}s"></i>`).join('');
  const clouds = (n, dark) => Array.from({ length: n }, (_, i) => `<i class="cl${dark ? ' dk' : ''}" style="top:${(6 + rnd(i + 2, 40)).toFixed(1)}%;animation-delay:-${rnd(i + 4, 60).toFixed(1)}s;animation-duration:${(45 + rnd(i + 6, 30) - Math.min(25, windMs * 2)).toFixed(0)}s;--s:${(0.8 + rnd(i + 8, 0.9)).toFixed(2)}"></i>`).join('');
  const inner = {
    sun: '<i class="sunglow"></i><i class="rays"></i>',
    moon: `<i class="moonglow"></i>${stars(18)}`,
    partly: `<i class="sunglow"></i><i class="rays"></i>${clouds(3)}`,
    partlyNight: `<i class="moonglow"></i>${stars(10)}${clouds(3, true)}`,
    cloud: clouds(5),
    fog: '<i class="fog f1"></i><i class="fog f2"></i><i class="fog f3"></i>',
    drizzle: `${clouds(3, true)}${drops(22, 'drop sm')}`,
    rain: `${clouds(4, true)}${drops(40, 'drop')}`,
    snow: `${clouds(2)}${flakes(30)}`,
    thunder: `${clouds(4, true)}${drops(40, 'drop')}<i class="flash"></i>`
  }[k] || '';
  return `<div class="wxscene k-${k}${isDay ? '' : ' night'}" aria-hidden="true">${inner}</div>`;
}
// Vejr-kortet i de nye temaer: et "himmelkort" med farve efter vejret, levende ikon, timer med regn-søjler og dage med temperatur-bjælker
function wVejr2(place, w, idx, kind, h, wd) {
  const k = W.kindOf(w.now.code, w.now.isDay); const t = w.days[0];
  const head = cardHead((wd > 1 ? 'Vejret · ' : '') + placeLabel(place), placeArrows('fp', idx));
  const now = `<div class="vx-now"><div class="vx-tw"><b class="vx-t" data-nocap>${fmtTemp(w.now.temp)}</b><span class="vx-c">${esc(W.codeText(w.now.code))}</span></div>${animIcon(w.now.code, w.now.isDay, 120)}</div>`;
  const sum = `<div class="vx-sum">${fmtTemp(t.max)} / ${fmtTemp(t.min)} · ${num(w.now.wind, 0)} m/s${t.rain > 0 ? ` · ${num(t.rain)} mm` : ''}</div>`;
  const hoursN = Math.min(8, { tiny: 3, tall: 4, wide: wd === 2 ? 4 : wd * 2 + 1, big: 5 }[kind]);
  const hs = wxSteps(w, hoursN); const maxR = Math.max(1, ...hs.map((x) => x.rain || 0));
  const hours = `<div class="vx-hours" style="--n:${hs.length}">${hs.map((x, i) => `<div class="vx-h${i === 0 ? ' cur' : ''}"><span>${i === 0 ? 'Nu' : (+settings.weather.step || 60) < 60 ? hhmm(x.time) : pad(x.time.getHours())}</span>${W.weatherIcon(x.code, x.isDay, 24)}<b>${fmtTemp(x.temp)}</b><i class="vx-r"><i style="height:${x.rain > 0 ? Math.max(12, (x.rain / maxR) * 100).toFixed(0) : 0}%"></i></i></div>`).join('')}</div>`;
  const lo = Math.min(...w.days.map((d) => d.min)); const hi = Math.max(...w.days.map((d) => d.max)); const span = Math.max(1, hi - lo);
  const dayRow = (d, i) => { const a = ((d.min - lo) / span) * 100; const b = ((d.max - lo) / span) * 100; const nw = i === 0 ? Math.max(0, Math.min(100, ((w.now.temp - lo) / span) * 100)) : null;
    return `<div class="vx-d"><b>${i === 0 ? 'I dag' : cap(DAYS[d.date.getDay()])}</b>${W.weatherIcon(d.code, 1, 24)}<span class="vx-lo">${fmtTemp(d.min)}</span><i class="vx-bar"><i style="left:${a.toFixed(1)}%;right:${(100 - b).toFixed(1)}%;--a:${a.toFixed(0)};--b:${b.toFixed(0)}"></i>${nw != null ? `<em style="left:${nw.toFixed(1)}%"></em>` : ''}</i><span class="vx-hi">${fmtTemp(d.max)}</span></div>`; };
  const days = (n) => `<div class="vx-days" data-trim>${w.days.slice(0, n).map(dayRow).join('')}</div>`;
  if (kind === 'big' && wd === 2) kind = 'tall'; // 2 brede: stablet, så temperaturen kan være stor
  const body = {
    tiny: `<div class="vx vx-tiny">${now}<div class="vx-sum">${fmtTemp(t.max)} / ${fmtTemp(t.min)}${t.rain > 0 ? ` · ${num(t.rain)} mm` : ''}</div></div>`,
    wide: `<div class="vx vx-wide${h === 1 ? ' low' : ''}"><div class="vx-l">${now}${h === 1 && wd < 3 ? '' : sum}</div><div class="vx-rt">${hours}</div></div>`,
    tall: `<div class="vx vx-tall${wd >= 2 ? ' w2' : ''}">${now}${sum}${hours}${days(h >= 3 ? 7 : wd >= 2 ? 3 : 2)}</div>`,
    big: `<div class="vx vx-big"><div class="vx-l">${now}${sum}${h >= 3 ? hours : ''}</div><div class="vx-rt">${days(h >= 3 ? 7 : 5)}</div></div>`
  }[kind];
  return `<div class="vx-sky k-${k}${w.now.isDay ? '' : ' night'}" aria-hidden="true"></div>` + head + body;
}
function wVejr(size, h = 1, wd = 1) {
  const n = settings.places.length;
  const idx = ((ui.fpPlace % n) + n) % n;
  const place = settings.places[idx];
  const w = D.wx[place.id];
  const title = cardHead((wd > 1 ? 'Vejret · ' : '') + placeLabel(place), placeArrows('fp', idx));
  if (!w) return `${title}<div class="empty">${D.wxErr[place.id] ? esc(D.wxErr[place.id]) : 'Henter vejret …'}</div>`;
  const kind = shapeKind(wd, h);
  if (document.documentElement.classList.contains('ds2')) return wVejr2(place, w, idx, kind, h, wd);
  const t = w.days[0];
  const now = `<div class="wxnow">${W.weatherIcon(w.now.code, w.now.isDay, 64)}<div><div class="t">${fmtTemp(w.now.temp)}</div><div class="wxtxt">${esc(W.codeText(w.now.code))}</div></div></div>
    <div class="wxsum"><span>↑ ${fmtTemp(t.max)}</span><span>↓ ${fmtTemp(t.min)}</span><span>${num(w.now.wind, 0)} m/s</span>${t.rain > 0 ? `<span class="rn">${num(t.rain)} mm</span>` : ''}</div>`;
  const hourTile = (x) => `<div class="hour"><span>${(+settings.weather.step || 60) < 60 ? hhmm(x.time) : pad(x.time.getHours())}</span>${W.weatherIcon(x.code, x.isDay, 26)}<b>${fmtTemp(x.temp)}</b><span class="r">${x.rain > 0 ? num(x.rain) + ' mm' : '&nbsp;'}</span></div>`;
  const dayRow = (d, i) => `<div class="wxday"><b>${i === 0 ? 'I dag' : cap(DAYS[d.date.getDay()])}</b>${W.weatherIcon(d.code, 1, 26)}<span class="mm">${d.rain > 0 ? num(d.rain) + ' mm' : ''}</span><span class="hl">${fmtTemp(d.min)} / <b>${fmtTemp(d.max)}</b></span></div>`;
  const hoursN = Math.min(12, { tiny: 3, tall: 4, wide: wd === 2 ? 4 : wd * 3, big: 6 }[kind]);
  const hcols = kind === 'big' ? 3 : hoursN;
  const hours = `<div class="wxhours" style="--n:${hcols}">${wxSteps(w, hoursN).map(hourTile).join('')}</div>`;
  const days = `<div class="wxdays" data-trim>${w.days.map(dayRow).join('')}</div>`;
  const body = {
    tiny: `<div class="wx wx-tiny">${now}${hours}</div>`,
    wide: `<div class="wx wx-wide${h === 1 ? ' wx-low' : ''}" style="grid-template-columns:minmax(0,1fr) minmax(0,${wd - 1}fr)"><div class="wxl">${now}</div><div class="wxr">${hours}${wd >= 3 ? `<div class="wxdrow">${w.days.slice(1, 1 + wd + 1).map((d) => `<div class="hour"><span>${cap(DAYS[d.date.getDay()])}</span>${W.weatherIcon(d.code, 1, 26)}<b>${fmtTemp(d.max)}</b><span class="r">${fmtTemp(d.min)}</span></div>`).join('')}</div>` : ''}</div></div>`,
    tall: `<div class="wx wx-tall">${now}${hours}${days}</div>`,
    big: `<div class="wx wx-big"><div class="wxl">${now}${hours}</div><div class="wxr">${days}</div></div>`
  }[kind];
  return wxScene(w.now.code, w.now.isDay, w.now.wind) + title + body;
}
function wSteder(size, h = 1, wd = 1) {
  const others = settings.places.slice(1);
  if (!others.length) return `${cardHead('Vejret andre steder')}<div class="empty">Steder tilføjes under Indstillinger → Vejret.</div>`;
  const cols = Math.min(others.length, h >= 2 && wd === 1 ? 1 : wd);
  const showDays = h >= 2; // høje kort: de næste dage under hvert sted
  const row = (p) => {
    const w = D.wx[p.id];
    if (!w) return `<div class="sted"><b class="sted-n">${esc(placeLabel(p))}</b><span class="small muted">${D.wxErr[p.id] ? esc(D.wxErr[p.id]) : 'Henter …'}</span></div>`;
    const d0 = w.days[0];
    const days = showDays ? `<span class="sted-days">${w.days.slice(1, 4).map((d) => `<span class="hour"><span>${cap(DAYS[d.date.getDay()])}</span>${W.weatherIcon(d.code, 1, 22)}<b>${fmtTemp(d.max)}</b><span>${fmtTemp(d.min)}</span></span>`).join('')}</span>` : '';
    return `<button class="sted" data-act="wPlace" data-id="${esc(p.id)}"><span class="sted-top">${W.weatherIcon(w.now.code, w.now.isDay, 34)}<span class="sted-mid"><b class="sted-n">${esc(placeLabel(p))}</b><span class="sted-d">${esc(W.codeText(w.now.code))}</span></span><b class="sted-t">${fmtTemp(w.now.temp)}</b></span>
      <span class="sted-hl">↑ ${fmtTemp(d0.max)} ↓ ${fmtTemp(d0.min)}${d0.rain > 0 ? ` · <em>${num(d0.rain)} mm</em>` : ''}</span>${days}</button>`;
  };
  return `${cardHead('Vejret andre steder')}<div class="steder" data-trim data-cols="${cols}" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${others.map(row).join('')}</div>`;
}
function newsList(n, big = false) {
  if (!hasProxy() && !settings.news.publicProxyForTest) return needProxyMsg('Nyheder');
  if (!D.news) return '<div class="empty">Henter nyheder …</div>';
  const items = D.news.items.slice(0, n);
  if (!items.length) return `<div class="empty">Ingen nyheder lige nu.${D.news.errors.length ? ' ' + esc(D.news.errors.map((e) => e.source + ': ' + e.msg).join(' · ')) : ''}</div>`;
  return `<div class="news ${big ? 'big-news' : ''}">${items.map((i) => `<a href="${esc(i.link)}" data-read="${esc(i.source)}" target="_blank" rel="noopener"><span class="meta"><span class="src">${srcTag(i.link, i.source)}</span>${i.date ? ' · ' + esc(relTime(i.date)) : ''}</span><b>${esc(i.title)}</b>${big && i.summary ? `<p>${esc(i.summary)}</p>` : ''}</a>`).join('')}</div>`;
}
const newsSecs = () => (settings.news.rotateSecs === undefined ? 20 : +settings.news.rotateSecs);
const newsLeft = () => Math.max(0, Math.ceil(newsSecs() - (Date.now() - ui.newsAt) / 1000));
// Nyheder fra alle valgte medier på skift (DR, TV 2, JP, DR …), så intet medie fylder det hele
function mixedNews() {
  const all = D.news ? D.news.items : []; const by = {};
  all.forEach((i) => { (by[i.sourceId] = by[i.sourceId] || []).push(i); });
  const ls = Object.values(by); const out = [];
  for (let r = 0; r < 40; r++) { let any = false; ls.forEach((l) => { if (l[r]) { out.push(l[r]); any = true; } }); if (!any) break; }
  return out;
}
// Én nyhed ad gangen – skifter selv og blander alle medier
function wNyhed1(size, h = 1, wd = 1) {
  if (!hasProxy() && !settings.news.publicProxyForTest) return cardHead('Nyheder') + needProxyMsg('Nyheder');
  const list = mixedNews();
  if (!list.length) return cardHead('Nyheder') + `<div class="empty">${D.news ? 'Ingen nyheder lige nu.' : 'Henter nyheder …'}</div>`;
  const n = list.length; const idx = ((ui.n1Idx % n) + n) % n; const it = list[idx];
  const secs = newsSecs() || 20;
  return `<a class="n1 ${it.image ? 'has-img' : ''}" href="${esc(it.link)}" data-read="${esc(it.source)}" target="_blank" rel="noopener" ${it.image ? `style="background-image:url('${esc(it.image)}')"` : ''}>
    <span class="n1-in"><span class="n1-top"><span class="n1-src">${srcTag(it.link, it.source)}</span><span class="parrows" data-noread><button class="arr" data-act="wStep" data-scope="n1" data-dir="-1" aria-label="Forrige nyhed">‹</button><button class="arr" data-act="wStep" data-scope="n1" data-dir="1" aria-label="Næste nyhed">›</button></span></span>
    <i class="n1-bar"><i id="n1Bar" style="width:${Math.max(0, 100 - ((Date.now() - ui.n1At) / (secs * 10)))}%"></i></i>
    <span class="n1-txt">${it.date ? `<span class="meta">${esc(relTime(it.date))}</span>` : ''}<b>${esc(it.title)}</b></span></span></a>`;
}
function newsSources() { return N.allSources().filter((src) => settings.news.sources.includes(src.id)); }
function wNyheder(size, h = 1, wd = 1) {
  const srcs = newsSources();
  if (!hasProxy() && !settings.news.publicProxyForTest) return `${cardHead('Nyheder')}${needProxyMsg('Nyheder')}`;
  if (!srcs.length) return cardHead('Nyheder') + '<div class="empty">Vælg nyhedskilder under Indstillinger → Nyheder.</div>';
  const n = srcs.length; const idx = ((ui.newsIdx % n) + n) % n; const src = srcs[idx];
  const left = n > 1 ? newsLeft() : 0;
  const head = `${cardHead(src.name, pageArrows('news', idx, n, 'nyhedskilde'))}
    ${n > 1 && newsSecs() > 0 ? `<div class="nbar" aria-hidden="true"><i id="newsBar" style="width:${(left / newsSecs()) * 100}%"></i></div>` : ''}`;
  if (!D.news) return head + '<div class="empty">Henter nyheder …</div>';
  const all = D.news.items.filter((i) => i.sourceId === src.id).slice(0, 30);
  const err = D.news.errors.find((e) => e.source === src.name);
  if (!all.length) return head + `<div class="empty">${err ? 'Kunne ikke hente lige nu: ' + esc(err.msg) : 'Ingen nyheder lige nu.'}</div>`;
  const kind = shapeKind(wd, h);
  const heroItem = kind !== 'tiny' ? all.find((i) => i.image) : null;
  const rest = heroItem ? all.filter((i) => i !== heroItem) : all;
  const link = (i, cls = '') => `<a class="${cls}" href="${esc(i.link)}" data-read="${esc(src.name)}" target="_blank" rel="noopener"><span class="meta">${i.date ? esc(relTime(i.date)) : ''}</span><b>${esc(i.title)}</b></a>`;
  const hero = heroItem ? `<a class="nhero" href="${esc(heroItem.link)}" data-read="${esc(src.name)}" target="_blank" rel="noopener"><span class="nimg" style="background-image:url('${esc(heroItem.image)}')"></span><span class="ntxt"><span class="meta">${heroItem.date ? esc(relTime(heroItem.date)) : ''}</span><b>${esc(heroItem.title)}</b></span></a>` : '';
  const cols = kind === 'big' || (kind === 'wide' && wd >= 3) ? 2 : 1;
  const list = `<div class="news nlist" data-trim style="--ncols:${heroItem && kind === 'wide' ? 1 : cols}">${rest.map((i) => link(i)).join('')}</div>`;
  return head + `<div class="nbody nb-${kind}${heroItem ? ' has-hero' : ''}">${hero}${list}</div>`;
}
const FAVK = { radio: ['📻', 'Radio'], playlist: ['🎵', 'Playlister'], podcast: ['🎙️', 'Podcasts'], other: ['💿', 'Andet'] };
// Favoritter som logoer: radiostationens logo eller playlistens cover. Uden billede laves et logo med navnet i en fast farve.
const LOGO_COLORS = ['#D0563C', '#4C78D0', '#2E9D5B', '#8E5BD0', '#C98A12', '#C2417A', '#1F8A99', '#5E6B7A'];
const logoColor = (t) => { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return LOGO_COLORS[h % LOGO_COLORS.length]; };
const favShowName = (id) => !!((settings.sonos || {}).favName || {})[id];
function favLogo(act, id, name, img, k, playing) {
  const nm = img && favShowName(id);
  return `<button class="mlogo${playing ? ' playing' : ''}${nm ? ' named' : ''}" data-act="${act}" data-id="${esc(id)}" aria-label="${esc(name)}" title="${esc(name)}"${playing ? ' aria-current="true"' : ''}>
    <i class="gen" style="--c:${logoColor(name)}"><span>${FAVK[k][0]}</span><b>${esc(name)}</b>${img && !BAD_IMG.has(img) ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="window.__badImg(this)">` : ''}</i>${nm ? `<span class="mlogo-n">${esc(name)}</span>` : ''}${playing ? '<em class="eq"><i></i><i></i><i></i></em>' : ''}</button>`;
}
// Afspilningsbar: træk for at spole, eller hop 15 sek. tilbage / 30 sek. frem
const fmtMs = (ms) => { const t = Math.floor(ms / 1000); const h = Math.floor(t / 3600); const m = Math.floor((t % 3600) / 60); const x = t % 60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${m}:${pad(x)}`; };
function seekBar(btns = true) {
  const p = S.position(); if (!p) return '';
  return `<div class="mseek">${btns ? `<button class="mskip" data-act="sSeekBy" data-d="-15000" aria-label="15 sekunder tilbage">−15</button>` : ''}<span class="mst" data-seekpos></span><input type="range" min="0" max="${p.dur}" step="1000" value="0" data-seekbar aria-label="Spol i afspilningen"><span class="mst" data-seekleft></span>${btns ? `<button class="mskip" data-act="sSeekBy" data-d="30000" aria-label="30 sekunder frem">+30</button>` : ''}</div>`;
}
// Fremdriftsring på Musik-kortet: ringen fyldes, og indeni tælles ned til slut. Radio uden længde: "Live"
const RING_C = 2 * Math.PI * 44;
function progRing() {
  const np = S.nowPlaying(); if (!np.title) return '';
  return `<button class="mwring" data-act="nav" data-page="musik" aria-label="Fremdrift"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="rt" cx="50" cy="50" r="44"/><circle class="rp" cx="50" cy="50" r="44" stroke-dasharray="${RING_C.toFixed(1)}" stroke-dashoffset="${RING_C.toFixed(1)}" data-ringp/></svg><span data-ringt></span></button>`;
}
function ringTick() {
  const p = S.position();
  document.querySelectorAll('.ex-prog').forEach((el) => { const i = el.firstElementChild; if (!i) return; el.classList.toggle('live', !p); i.style.width = p ? ((p.pos / p.dur) * 100).toFixed(1) + '%' : '100%'; });
  document.querySelectorAll('.mwring').forEach((el) => {
    const c = el.querySelector('[data-ringp]'); const t = el.querySelector('[data-ringt]');
    if (p) { c.setAttribute('stroke-dashoffset', (RING_C * (1 - p.pos / p.dur)).toFixed(1)); t.textContent = '−' + fmtMs(p.dur - p.pos); el.classList.remove('live'); el.classList.toggle('long', p.dur - p.pos >= 3600000); }
    else { c.setAttribute('stroke-dashoffset', '0'); t.textContent = 'LIVE'; el.classList.add('live'); }
    el.classList.toggle('paused', !S.nowPlaying().playing);
  });
}
function seekTick() {
  ringTick();
  const p = S.position();
  document.querySelectorAll('.mseek').forEach((el) => {
    const r = el.querySelector('[data-seekbar]'); if (!p || !r || r === document.activeElement && ui.seeking) return;
    r.max = p.dur; r.value = Math.round(p.pos);
    el.querySelector('[data-seekpos]').textContent = fmtMs(p.pos); el.querySelector('[data-seekleft]').textContent = '−' + fmtMs(p.dur - p.pos);
  });
}

// Drejehjul-afspiller: et alternativt udseende (Indstillinger → Musik). Hjulet drejes for lydstyrke – eller for at vælge i MENU
// Sonos-udseende: kortets eget valg (✎ Tilpas forside) → den valgte brugers valg → familiens valg (Indstillinger → Musik)
const userSkin = () => { const by = settings.sonosSkinBy || {}; return settings.me && by[settings.me] !== undefined ? by[settings.me] : (settings.sonos || {}).skin || ''; };
const ipSkin = (x) => ((x && x.skin) || userSkin()) === 'wheel';
function ipodHtml(compact = false) {
  const np = S.nowPlaying(); const p = S.position();
  const menu = ui.ipMode === 'menu'; const fl = S.favorites();
  const sel = Math.max(0, Math.min(fl.length - 1, ui.ipSel || 0));
  const head = `<div class="ip-bar"><span>${menu ? 'Favoritter' : esc(np.group || 'Musik')}</span><i class="ip-play-ico">${np.playing ? '▶' : '❚❚'}</i><i class="ip-batt"></i></div>`;
  const now = `<div class="ip-now"><div class="ip-art" style="${np.image ? `background-image:url('${esc(np.image)}')` : ''}"></div><div class="ip-txt"><b>${esc(np.title || 'Intet spiller')}</b><span>${esc(np.artist || '')}</span></div></div>
    <div class="ip-prog"${p ? '' : ' style="visibility:hidden"'}><i data-ipprog style="width:0%"></i></div><div class="ip-times"${p ? '' : ' style="visibility:hidden"'}><span data-seekpos></span><span data-seekleft></span></div>
    <div class="ip-vol${ui.ipVolShow ? ' on' : ''}"><span>🔈</span><div class="ip-prog"><i data-ipvol style="width:${np.volume || 0}%"></i></div><span>🔊</span></div>`;
  const list = `<div class="ip-list">${fl.map((f, i) => `<div class="ip-li${i === sel ? ' sel' : ''}" data-ipi="${i}">${esc(f.name)}<i>›</i></div>`).join('') || '<div class="ip-li">Ingen favoritter</div>'}</div>`;
  return `<div class="ipod${compact ? ' ip-compact' : ''}"><div class="ip-screen">${head}${menu ? list : now}</div>
    <div class="ip-wheel" data-wheel><button class="ip-k ip-menu" data-act="ipMenu" aria-label="Menu">MENU</button><button class="ip-k ip-prev" data-act="sPrev" aria-label="Forrige">${fillSvg('prev', 16)}</button><button class="ip-k ip-next" data-act="sNext" aria-label="Næste">${fillSvg('next', 16)}</button><button class="ip-k ip-pp" data-act="sPlay" aria-label="Afspil/pause">${fillSvg('play', 12)}${fillSvg('pause', 12)}</button><button class="ip-center" data-act="ipSelect" aria-label="${menu ? 'Vælg' : 'Afspil/pause'}"></button></div></div>`;
}
function ipTick() {
  const p = S.position();
  document.querySelectorAll('.ipod').forEach((el) => { const b = el.querySelector('[data-ipprog]'); if (b && p) b.style.width = (p.pos / p.dur) * 100 + '%';
    const a = el.querySelector('.ip-times [data-seekpos]'); if (a && p) { a.textContent = fmtMs(p.pos); el.querySelector('.ip-times [data-seekleft]').textContent = '−' + fmtMs(p.dur - p.pos); } });
}
// Drej på hjulet: hvert 18. grad er ét trin
let ipDrag = null; let ipVolTimer = null; let ipHideTimer = null;
function ipStep(dir) {
  if (ui.ipMode === 'menu') {
    const n = S.favorites().length; if (!n) return;
    ui.ipSel = Math.max(0, Math.min(n - 1, (ui.ipSel || 0) + dir));
    document.querySelectorAll('.ip-list').forEach((l) => { l.querySelectorAll('.ip-li').forEach((x) => x.classList.toggle('sel', +x.dataset.ipi === ui.ipSel)); const s2 = l.querySelector('.sel'); if (s2) s2.scrollIntoView({ block: 'nearest' }); });
    return;
  }
  const v0 = ui.ipVol ?? (S.state.volume ? S.state.volume.volume : 0); const v = Math.max(0, Math.min(100, v0 + dir * 2)); ui.ipVol = v;
  if (S.state.volume) S.state.volume.volume = v;
  ui.ipVolShow = true; document.querySelectorAll('.ip-vol').forEach((x) => { x.classList.add('on'); x.querySelector('[data-ipvol]').style.width = v + '%'; });
  clearTimeout(ipVolTimer); ipVolTimer = setTimeout(() => { ui.ipVol = null; sonosDo(() => S.setVolume(v)); }, 350);
  clearTimeout(ipHideTimer); ipHideTimer = setTimeout(() => { ui.ipVolShow = false; document.querySelectorAll('.ip-vol').forEach((x) => x.classList.remove('on')); }, 2000);
}
document.addEventListener('pointerdown', (e) => {
  const w = e.target.closest && e.target.closest('[data-wheel]'); if (!w || e.target.closest('.ip-center')) return;
  const r = w.getBoundingClientRect(); const cx = r.left + r.width / 2; const cy = r.top + r.height / 2;
  ipDrag = { cx, cy, a: Math.atan2(e.clientY - cy, e.clientX - cx), acc: 0, moved: false };
});
document.addEventListener('pointermove', (e) => {
  if (!ipDrag) return;
  const a = Math.atan2(e.clientY - ipDrag.cy, e.clientX - ipDrag.cx); let d = a - ipDrag.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
  ipDrag.a = a; ipDrag.acc += d; const step = Math.PI / 10;
  while (Math.abs(ipDrag.acc) >= step) { const dir = ipDrag.acc > 0 ? 1 : -1; ipDrag.acc -= dir * step; ipDrag.moved = true; ipStep(dir); }
  if (ipDrag.moved) e.preventDefault();
}, { passive: false });
document.addEventListener('pointerup', () => { if (ipDrag && ipDrag.moved) { ui.ipNoClick = Date.now(); } ipDrag = null; });
document.addEventListener('click', (e) => { if (ui.ipNoClick && Date.now() - ui.ipNoClick < 250 && e.target.closest && e.target.closest('[data-wheel]')) { e.stopImmediatePropagation(); e.preventDefault(); ui.ipNoClick = 0; } }, true);
const favBadge = (k) => `<em class="mkind k-${k}" aria-label="${FAVK[k][1]}">${FAVK[k][0]}</em>`;
function wSonos(size, h = 1, wd = 1, x = {}) {
  if (!S.state.connected && !S.state.checked) return `${cardHead('Musik')}<div class="empty">Henter …</div>`;
  if (!S.state.connected) return `${cardHead('Musik')}<div class="empty">Sonos er ikke forbundet endnu.</div><button class="btn line" data-act="nav" data-page="musik">Gå til Musik</button>`;
  // Hver bruger kan vælge, hvilken afspiller kortet viser (✎ Tilpas forside). Valget slår igennem, når brugeren vælges eller valget ændres –
  // skifter man bagefter rum på Musik-siden, får man lov at beholde det
  if (x.room) { const key = (settings.me || '') + '|' + x.room; if (ui.sonosApplied !== key) { ui.sonosApplied = key; const g = S.groupOfPlayer(x.room); if (g && (!S.currentGroup() || S.currentGroup().id !== g.id)) { S.anchorTo(x.room); S.refresh().then(() => { renderFooter(); softRender(); }).catch(() => {}); } } }
  const np = S.nowPlaying();
  const kind = shapeKind(wd, h);
  if (document.documentElement.classList.contains('ds2') && !(ipSkin(x) && (kind === 'tall' || kind === 'big'))) { // Mockup E: cover, titel, kunstner, afspil + fremdrift
    const p0 = S.position(); const cov = np.image ? `background-image:url('${esc(np.image)}')` : '';
    const play = `<button class="ex-play" data-act="sPlay" aria-label="${np.playing ? 'Pause' : 'Afspil'}">${fillSvg(np.playing ? 'pause' : 'play', 18)}</button>`;
    const nx = `<button class="ex-nx" data-act="sPrev" aria-label="Forrige">${fillSvg('prev', 14)}</button>`; const nn = `<button class="ex-nx" data-act="sNext" aria-label="Næste">${fillSvg('next', 14)}</button>`;
    const prog = `<div class="ex-prog${p0 ? '' : ' live'}"><i style="width:${p0 ? ((p0.pos / p0.dur) * 100).toFixed(1) : 100}%"></i></div>`;
    const txt = `<div class="ex-mt"><b>${esc(np.title || 'Intet spiller')}</b><span>${esc(np.artist || '')}</span></div>`;
    const bar = `<div class="ex-mbar">${play}${prog}${wd >= 2 ? nx + nn : ''}</div>`;
    const fl = S.favorites().filter((f) => !x.fav || S.favKind(f) === x.fav);
    const favs = fl.length && (h >= 3 || (kind === 'wide' && wd >= 3) || (kind === 'big' && wd >= 3)) ? `<div class="ex-favs mlogos" data-trim>${fl.map((f) => favLogo('sFav', f.id, f.name, S.art(f), S.favKind(f), f.id === S.playingFavId())).join('')}</div>` : '';
    const head = cardHead('Musik' + (np.group ? ' · ' + np.group : ''));
    const cover = cov ? `<button class="ex-cov disc${np.playing ? ' on' : ''}" data-act="nav" data-page="musik" aria-label="Åbn Musik"><i class="ex-disc" style="${cov}"></i></button>` : `<button class="ex-cov none" data-act="nav" data-page="musik" aria-label="Åbn Musik">${svg('musik', 28)}</button>`;
    if (kind === 'big' && wd > h) return head + `<div class="ex-mus ex-mw ex-mbig">${cover}<div class="ex-mr">${txt}${bar}${favs}</div></div>`;
    if (kind === 'wide') return head + `<div class="ex-mus ex-mw">${cover}<div class="ex-mr">${txt}${bar}</div>${favs ? `<div class="ex-mf">${favs}</div>` : ''}</div>`;
    if (kind === 'tiny') return head + `<div class="ex-mus ex-mtiny">${txt}${bar}</div>`;
    return head + `<div class="ex-mus ex-mtall">${cover}${txt}${bar}${favs}</div>`;
  }
  const art = np.image ? `background-image:url('${esc(np.image)}')` : '';
  const ctl = `<div class="mwctl"><button class="mwb" data-act="sPrev" aria-label="Forrige">${fillSvg('prev', 16)}</button><button class="mwb main" data-act="sPlay" aria-label="${np.playing ? 'Pause' : 'Afspil'}">${fillSvg(np.playing ? 'pause' : 'play', 20)}</button><button class="mwb" data-act="sNext" aria-label="Næste">${fillSvg('next', 16)}</button></div>`;
  const ctlR = `<div class="mwctlrow">${ctl}${progRing()}</div>`;
  const vol = np.volume !== null ? `<label class="vol mwvol"><span class="small">Lyd</span><input type="range" min="0" max="100" value="${np.volume}" data-vol aria-label="Lydstyrke"></label>` : '';
  const info = `<div class="mwinfo"><span class="mwgrp">${esc(np.group)}</span><b>${esc(np.title || 'Intet spiller')}</b><span>${esc(np.artist || '')}</span></div>`;
  const fl = S.favorites().filter((f) => !x.fav || S.favKind(f) === x.fav);
  const favs = fl.length ? `<div class="mwfavs mlogos" data-trim>${fl.map((f) => favLogo('sFav', f.id, f.name, S.art(f), S.favKind(f), f.id === S.playingFavId())).join('')}</div>` : '';
  if (kind === 'tiny') return `<div class="mw mw-tiny" style="${art}"><div class="mwshade">${info}${ctl}</div></div>`;
  if (kind === 'wide') return `<div class="mw mw-wide" style="grid-template-columns:auto minmax(0,1fr)${wd >= 3 ? ` minmax(0,${wd - 2}fr)` : ''}"><div class="mwart" style="${art}"></div><div class="mwside">${info}${ctlR}${vol}</div>${wd >= 3 ? `<div class="mwfavcol">${favs}</div>` : ''}</div>`;
  if (ipSkin(x) && (kind === 'tall' || kind === 'big')) return `<div class="mw mw-ip">${ipodHtml(true)}</div>`;
  if (kind === 'tall') return `<div class="mw mw-tall"><div class="mwart" style="${art}"></div><div class="mwinforow">${info}${progRing()}</div>${ctl}${vol}${favs}</div>`;
  return `<div class="mw mw-big"><div class="mwtop"><div class="mwart" style="${art}"></div><div class="mwside">${info}${ctlR}${vol}</div></div>${favs}</div>`;
}
function wTv(size, h = 1, wd = 1) {
  const ch = settings.tv.channels;
  const cols = Math.max(1, Math.min(ch.length, h >= 2 ? (wd === 1 && ch.length > h * 1.5 ? 2 : wd) : wd * 2)); const rows = Math.max(1, Math.min(Math.ceil(ch.length / cols), h * 2));
  return `${cardHead('DR TV')}<div class="tvw" style="--c:${cols};--r:${rows}">${ch.slice(0, cols * rows).map((c) => `<a class="tvtile" href="${esc(c.url)}" target="_blank" rel="noopener">${fillSvg('play', 28)}<span class="tvname">${esc(c.name)}</span></a>`).join('')}</div>`;
}
/* ---------- Madro: madplan og indkøbsliste ---------- */
function madroSettings() {
  const st = MD.state.status; const u = FA.state.user || (window.firebase && window.firebase.apps.length && window.firebase.auth().currentUser);
  if (st === 'ok') return `<section class="card"><div class="sechead2"><b>Forbundet ✓</b>${!settings.personal ? '<button class="btn line" data-act="mdLogout">Log ud</button>' : ''}</div><div class="small muted">${esc((u && u.email) || '')}</div></section>`;
  if (st === 'nologin') return `<section class="card"><b>Login</b>${madroLoginForm()}</section>`;
  return `<section class="card"><b>Login</b><div class="small muted">${st === 'nofamily' ? 'Kontoen er ikke med i en familie i Madro.' : st === 'error' ? esc(MD.state.error || 'Fejl') : 'Henter …'}</div></section>`;
}
const madroLoginForm = () => `<form class="md-login" data-mdlogin><input name="mail" type="email" autocomplete="email" inputmode="email" placeholder="Mail (Madro)" aria-label="Mail" required><input name="pw" type="password" autocomplete="current-password" placeholder="Adgangskode" aria-label="Adgangskode" required><button class="btn primary">Log ind i Madro</button>${ui.mdLoginErr ? `<small class="err">${esc(ui.mdLoginErr)}</small>` : ''}</form>`;
function madroStatus(title) {
  const st = MD.state;
  if (st.status === 'ok') return '';
  // Ikke logget ind (fx en fælles skærm forbundet med kode): log ind i Madro direkte her – samme mail og kode som i Madro
  if (st.status === 'nologin') return `${cardHead(title)}${madroLoginForm()}`;
  const msg = st.status === 'nologin' ? 'Log ind i Madro for at se den her.' : st.status === 'nofamily' ? 'Opret eller vælg familie i Madro.' : st.status === 'error' ? 'Kunne ikke hente fra Madro.' : 'Henter fra Madro …';
  return `${cardHead(title)}<button class="empty mdmsg" data-act="mdOpen" data-sub="">${esc(msg)}${['nologin', 'nofamily'].includes(st.status) ? ' <b>Åbn Madro ›</b>' : ''}</button>`;
}
function wMadplan(size, h = 1, wd = 1, x = {}) {
  const wait = madroStatus('Madplan'); if (wait) return wait;
  const kind = shapeKind(wd, h);
  const n = x.days === 1 || kind === 'tiny' ? 1 : 5;
  const today = startOfDay(new Date());
  const days = Array.from({ length: n }, (_, i) => addDays(today, i));
  const dayLabel = (d, i) => (i === 0 ? 'I dag' : i === 1 ? 'I morgen' : cap(DAYS[d.getDay()]) + ' ' + d.getDate() + '.');
  const bg = (m) => (m.image ? `style="background-image:url('${esc(m.image)}')"` : m.art ? `style="background-image:linear-gradient(135deg,${m.art[0]},${m.art[1]})"` : '');
  // Samme ikoner som i Madro: ✓ handlet, et tal = varer der mangler, 🛒 ikke handlet
  const badge = (m) => (m.status ? `<i class="mdst ${m.status.cls}" title="${esc(m.status.text)}" aria-label="Indkøb: ${esc(m.status.text)}">${m.status.cls === 'done' ? '✓' : m.status.cls === 'wait' ? m.status.n : '🛒'}</i>` : '');
  const meal = (m) => `<span class="mdmeal ${m.image || m.art ? 'has-img' : ''} ${m.note ? 'note' : ''}" ${bg(m)}>${badge(m)}<b>${esc(m.title)}</b></span>`;
  const cells = days.map((d, i) => { const ms = MD.mealsOn(d); return `<button class="mdday ${i === 0 ? 'today' : ''}" data-act="mdOpen" data-sub="madplan"><span class="mdlab">${dayLabel(d, i)}</span>${ms.length ? ms.slice(0, 2).map(meal).join('') : '<span class="mdnone">–</span>'}</button>`; }).join('');
  if (n === 1) {
    // Én dag: dagens retter fylder hele kortet med store billeder
    const ms = MD.mealsOn(today);
    const one = ms.length ? ms.map((m) => `<button class="mdbig ${m.image || m.art ? 'has-img' : ''}" data-act="mdOpen" data-sub="madplan" ${bg(m)}>${badge(m)}<b>${esc(m.title)}</b>${m.sub ? `<span>${esc(m.sub)}</span>` : ''}</button>`).join('') : '<button class="mdbig empty-day" data-act="mdOpen" data-sub="madplan"><b>Ingen ret planlagt</b><span>Tryk for at åbne madplanen</span></button>';
    return `${cardHead('Madplan · i dag')}<div class="mdone" style="grid-template-${wd >= h ? 'columns' : 'rows'}:repeat(${Math.max(1, Math.min(ms.length, 2))},minmax(0,1fr))">${one}</div>`;
  }
  const cols = kind === 'wide';
  const two = !cols && kind !== 'big' && MD.mealsOn(today).length > 1; // to retter i dag: den række får mere plads
  const layout = cols ? `style="grid-template-columns:repeat(${n},minmax(0,1fr))"` : `style="grid-template-rows:${two ? 'minmax(0,1.8fr) ' : ''}repeat(${two ? n - 1 : n},minmax(0,1fr))"`;
  return `${cardHead('Madplan · ' + n + ' dage')}<div class="mdplan md-${cols ? 'wide' : kind === 'big' ? 'list' : kind}${kind === 'tall' && h <= 2 ? ' md-short' : ''}" ${layout}>${cells}</div>`;
}
// Køretid hjemmefra til aftalens sted (hentes via workeren, gemmes 10 min)
const ROUTES = {};
const isPlace = (loc) => loc && !/^https?:|teams|zoom|meet\.google|online|virtuel/i.test(loc) && loc.trim().length > 2;
// Hvor skal man hen? Adressen i aftalen – eller, hvis den mangler, et bynavn i titlen ("Kursus i Ballerup")
const titlePlace = (t) => { const m = /\b(?:i|til)\s+([A-ZÆØÅ][a-zæøåé.-]+(?:[ -][A-ZÆØÅ][a-zæøåé.-]+)?)/.exec(t || ''); return m && isPlace(m[1]) ? m[1] : ''; };
const tripTo = (e) => (isPlace(e.routeTo || e.location) ? e.routeTo || e.location : titlePlace(e.title));
function routeFor(e) {
  const to = tripTo(e);
  if (!hasProxy() || !isPlace(to)) return null;
  const home = travelHome(); if (!home) return null;
  const key = 's|' + to + '|' + e.start.toISOString() + '|' + home.lat;
  const r = ROUTES[key];
  if (!r || Date.now() - r.at > 10 * 60000) {
    ROUTES[key] = { at: Date.now(), data: r && r.data };
    workerFetch(`/route?from=${home.lat},${home.lon}&to=${encodeURIComponent(to)}&at=${encodeURIComponent(e.start.toISOString())}${e.routeTo ? '' : '&strict=1'}`).then((x) => x.json()).then((d) => { ROUTES[key] = { at: Date.now(), data: d }; if (ui.page === 'forside') softRender(); }).catch(() => {});
  }
  return ROUTES[key].data || null;
}
// Rute fra hjem til en indtastet adresse (Trafik-siden: "Kør til …")
function routeToAddr(q) {
  if (!hasProxy() || !q) return null;
  const h = travelHome(); if (!h) return null; const key = 'a|' + q + '|' + h.lat;
  const r = ROUTES[key];
  if (!r || Date.now() - r.at > 10 * 60000) {
    ROUTES[key] = { at: Date.now(), data: r && r.data, busy: true };
    workerFetch(`/route?from=${h.lat},${h.lon}&to=${encodeURIComponent(q)}&at=${encodeURIComponent(new Date().toISOString())}`).then((x) => x.json()).then((d) => { ROUTES[key] = { at: Date.now(), data: d }; if (ui.page === 'trafik') softRender(); }).catch(() => { ROUTES[key] = { at: Date.now(), data: { found: false } }; if (ui.page === 'trafik') softRender(); });
  }
  return ROUTES[key].data || (ROUTES[key].busy ? { busy: true } : null);
}
// Rute fra hjem til et af jeres steder (til Trafik-siden)
function routeToPlace(p) {
  if (!hasProxy() || !p || !p.lat) return null;
  const h = travelHome(); const key = 'p|' + p.lat + ',' + p.lon + '|' + h.lat;
  const r = ROUTES[key];
  if (!r || Date.now() - r.at > 10 * 60000) {
    ROUTES[key] = { at: Date.now(), data: r && r.data };
    workerFetch(`/route?from=${h.lat},${h.lon}&to=${p.lat},${p.lon}&at=${encodeURIComponent(new Date().toISOString())}`).then((x) => x.json()).then((d) => { ROUTES[key] = { at: Date.now(), data: d }; if (ui.page === 'trafik' || ui.page === 'forside') softRender(); }).catch(() => {});
  }
  return ROUTES[key].data || null;
}
// Rute fra bilen hjem (til Bilen-siden): køretid med trafik lige nu
function routeCarHome(loc) {
  const h = travelHome(); if (!hasProxy() || !loc || !h) return null;
  const key = 'car|' + loc.lat.toFixed(3) + ',' + loc.lon.toFixed(3) + '|' + h.lat;
  const r = ROUTES[key];
  if (!r || Date.now() - r.at > 10 * 60000) {
    ROUTES[key] = { at: Date.now(), data: r && r.data };
    workerFetch(`/route?from=${loc.lat},${loc.lon}&to=${h.lat},${h.lon}&at=${encodeURIComponent(new Date().toISOString())}`).then((x) => x.json()).then((d) => { ROUTES[key] = { at: Date.now(), data: d }; if (ui.page === 'bilen') softRender(); }).catch(() => {});
  }
  return ROUTES[key].data || null;
}
const durTxt = (min) => (min >= 60 ? `${Math.floor(min / 60)} t${min % 60 ? ' ' + (min % 60) + ' min' : ''}` : `${Math.max(1, min)} min`);
// Næste i kalenderen: hvor lang tid der er til – og hvornår man skal køre, hvis aftalen er et andet sted
function wNaeste(size, h = 1, wd = 1, x = null) {
  if (!D.cal) return cardHead('Næste') + '<div class="empty">Henter kalender …</div>';
  const now = Date.now();
  if (document.documentElement.classList.contains('ds2')) { // Mockup E "Kommende": tid, titel, dag · hvem – den næste i lavendel
    const t0 = startOfDay(new Date()); const lim = addDays(t0, 14).getTime();
    const L = D.cal.events.filter((e) => e.end.getTime() > now && e.start.getTime() < lim && mineEvent(e) && !(settings.calHidden || []).includes(e.cal)).sort((a, b) => (a.allDay - b.allDay) || (a.start - b.start)).sort((a, b) => startOfDay(a.start) - startOfDay(b.start));
    if (!L.length) return cardHead('Kommende') + '<div class="empty">Ingen kommende aftaler.</div>';
    const dl = (d) => (sameDay(d, t0) ? 'I dag' : sameDay(d, addDays(t0, 1)) ? 'I morgen' : cap(DAYS[d.getDay()]));
    const cols = h === 1 ? Math.min(wd, 3) : wd >= 3 ? 2 : 1;
    const first = L.findIndex((e) => !e.allDay);
    let lastDay = '';
    return cardHead('Kommende') + `<div class="ex-cal" style="--c:${cols}" data-trim>${L.map((e, i) => { const sd = e.allDay ? startOfDay(e.start) : e.start; const run = !e.allDay && e.start.getTime() <= now;
      const dn = dl(sd < t0 ? t0 : sd); const dd = sd < t0 ? t0 : startOfDay(sd);
      const cnt = () => D.cal.events.filter((x) => mineEvent(x) && !(settings.calHidden || []).includes(x.cal) && x.start < addDays(dd, 1) && x.end > dd).length;
      const hd = h > 1 && dn !== lastDay ? `<div class="ex-day"><span>${esc(dn)}</span><button class="ex-dayn" data-act="calGoDay" data-v="${dd.getFullYear()}-${pad(dd.getMonth() + 1)}-${pad(dd.getDate())}" aria-label="Åbn kalenderen ${esc(dn.toLowerCase())}">${(() => { const n = cnt(); return n + (n === 1 ? ' aftale' : ' aftaler'); })()} ›</button></div>` : ''; lastDay = dn;
      const prog = run ? Math.max(0, Math.min(100, ((now - e.start.getTime()) / Math.max(1, e.end - e.start)) * 100)) : 0;
      return hd + `<div class="ex-ev${i === (first < 0 ? 0 : first) ? ' ex-evn' : ''}${run ? ' ex-run' : ''}"${run ? ` style="--p:${prog.toFixed(1)}%"` : ''} ${evRef(e)}><b class="num">${e.allDay ? 'Hele' : run ? 'Nu' : hhmm(e.start)}</b><span><b>${esc(e.title)}</b><small>${esc((h > 1 ? [e.who] : [dn, e.who]).filter(Boolean).join(' · '))}</small></span></div>`; }).join('')}</div>`;
  }
  // Kun aftaler, der ikke er begyndt endnu – en aftale i gang springes over
  // En aftale, der er i gang, bliver stående, til den er slut (vises som "I gang – til kl. …")
  const evs = D.cal.events.filter((e) => !e.allDay && e.end.getTime() > now && mineEvent(e) && !(settings.calHidden || []).includes(e.cal)).sort((a, b) => a.start - b.start);
  const evs0 = evs.slice(); // alle (før lange aftaler i gang sorteres fra) – til tidslinjen
  // Heldagsaktiviteter i dag (fx fødselsdage, ferie, fridage) står som små mærker øverst
  // – for den dag, kortet viser: er dagens aftaler overstået, er det i morgen (eller den dag, hvor den næste aftale er)
  const t0 = startOfDay(new Date()); const nxt = evs.find((y) => y.start.getTime() > now) || evs[0];
  const adDay = evs.some((y) => sameDay(y.start, t0) || y.start.getTime() <= now) ? t0 : nxt ? startOfDay(nxt.start) : addDays(t0, 1);
  const allDayOn = (d) => eventsOn(d).filter((y) => y.allDay || (y.start <= d && y.end >= addDays(d, 1)));
  const ads = allDayOn(adDay);
  const adHtml = ads.length ? `<div class="nx-ad">${ads.slice(0, 3).map((y) => `<span class="nx-adc" ${evRef(y)} style="--c:${esc(y.color || 'var(--accent)')}">${esc(y.title)}</span>`).join('')}${ads.length > 3 ? `<span class="nx-adc more">+${ads.length - 3}</span>` : ''}</div>` : '';
  if (!evs.length) return cardHead('Næste aftale', ads.length ? `<span class="small muted">${sameDay(adDay, t0) ? 'I dag' : 'I morgen'} · hele dagen</span>` : '') + adHtml + (ads.length ? '' : '<div class="empty">Ingen kommende aftaler.</div>');
  // En lang aftale i gang (over 2 timer, fx en arbejdsdag) må ikke skygge for de næste: så bliver den kommende aftale den store,
  // og den lange står som en smal "I gang"-linje ovenover
  const isLong = (y) => y.start.getTime() <= now && y.end - y.start > 2 * 3600000;
  const upcoming = evs.filter((y) => y.start.getTime() > now);
  const longs = evs.filter((y) => isLong(y) && !ads.includes(y));
  if (longs.length && upcoming.length && sameDay(upcoming[0].start, new Date(now))) { evs.splice(0, evs.length, ...upcoming); }
  const ongoing = longs.length && evs[0] && !isLong(evs[0]) ? `<div class="nx-on">${longs.slice(0, 2).map((y) => `<div class="nx-onr" style="--c:${esc(y.color || 'var(--accent)')}"><b>I gang</b><span>${esc(y.title)}</span><time>til ${hhmm(y.end)}</time></div>`).join('')}</div>` : '';
  const e = evs[0]; const running = e.start.getTime() <= now;
  const mins = Math.round((e.start.getTime() - now) / 60000);
  const kind = shapeKind(wd, h);
  // Ring: hvor meget af de sidste 3 timer før aftalen der er tilbage
  const frac = running ? 1 - (now - e.start) / Math.max(1, e.end - e.start) : Math.max(0, Math.min(1, mins / 180));
  const big = running ? 'Nu' : mins < 60 ? `${Math.max(1, mins)}` : mins < 24 * 60 ? `${Math.floor(mins / 60)}:${pad(mins % 60)}` : `${Math.round(mins / 1440)}`;
  const unit = running ? `til ${hhmm(e.end)}` : mins < 60 ? 'min' : mins < 24 * 60 ? 'timer' : Math.round(mins / 1440) === 1 ? 'dag' : 'dage';
  const ring = `<svg class="nx-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="bg"/><circle cx="50" cy="50" r="44" class="fg" style="stroke:${esc(e.color || 'var(--accent)')};stroke-dasharray:${(frac * 276.5).toFixed(1)} 276.5"/></svg>`;
  const day = sameDay(e.start, new Date()) ? 'I dag' : sameDay(e.start, addDays(new Date(), 1)) ? 'I morgen' : cap(DAYS_LONG[e.start.getDay()]);
  // Køreplan
  let drive = '';
  const rt = !running ? routeFor(e) : null;
  if (rt && rt.found && rt.min >= 3) {
    const leave = new Date(rt.departAt ? Date.parse(rt.departAt) - 5 * 60000 : e.start.getTime() - (rt.min + 5) * 60000);
    const lm = Math.round((leave - now) / 60000);
    const cls = lm <= 0 ? 'go' : lm <= 15 ? 'soon' : '';
    const traf = !rt.traffic ? '' : rt.delayMin <= 2 ? 'Trafikken er let' : rt.delayMin <= 9 ? 'Lidt trafik' : 'Tæt trafik';
    // Trafikmeldinger på vejen (Vejdirektoratet), når Trafik er slået til
    let warn = '';
    if (svcOn('trafik') && rt.lat && lm <= 180) { trafikLoad(); const on = TR.along(travelHome(), rt, rt).filter((y) => y.kind !== 'vejarbejde'); if (on.length) warn = `⚠ ${on.length} ${on.length === 1 ? 'melding' : 'meldinger'} på vejen`; }
    drive = `<div class="nx2-drive ${cls}"><b>${lm <= 0 ? 'Kør nu!' : 'Kør kl. ' + hhmm(leave)}</b><span>${[warn, traf, durTxt(rt.min) + ' i bil'].filter(Boolean).join(' · ')}</span></div>`;
  }
  const until = running ? `I gang – til ${hhmm(e.end)}` : mins < 60 ? `om ${Math.max(1, mins)} min` : sameDay(e.start, new Date()) ? `om ${durTxt(mins)}` : day.toLowerCase();
  // Tidslinje: aftaler i gang over "nu" (toner ud), den næste størst, de senere mindre (vokser, når de nærmer sig)
  const kindT = shapeKind(wd, h);
  const on = evs0.filter((y) => y.start.getTime() <= now && !ads.includes(y));
  const up = evs0.filter((y) => y.start.getTime() > now);
  const nx = up[0] || e; const nxRun = nx.start.getTime() <= now; const nmins = Math.round((nx.start.getTime() - now) / 60000);
  const nUntil = nxRun ? `I gang – til ${hhmm(nx.end)}` : nmins < 60 ? `om ${Math.max(1, nmins)} min` : sameDay(nx.start, new Date()) ? `om ${durTxt(nmins)}` : (sameDay(nx.start, addDays(new Date(), 1)) ? 'i morgen' : DAYS_LONG[nx.start.getDay()]);
  const rtN = !nxRun ? routeFor(nx) : null; let driveN = '';
  if (rtN && rtN.found && rtN.min >= 3) { const leave = new Date(rtN.departAt ? Date.parse(rtN.departAt) - 5 * 60000 : nx.start.getTime() - (rtN.min + 5) * 60000); const lm = Math.round((leave - now) / 60000); driveN = `<span class="tln-drive ${lm <= 0 ? 'go' : lm <= 15 ? 'soon' : ''}">${lm <= 0 ? 'Kør nu!' : 'Kør kl. ' + hhmm(leave)} · ${durTxt(rtN.min)} i bil</span>`; }
  const sub = [nx.location ? nx.location.split(/\n|,/)[0] : '', nx.who].filter(Boolean).join(' · ');
  const nextHtml = `<div class="tl-ev next tln-next" ${evRef(nx)} style="--c:${esc(nx.color || 'var(--accent)')}"><time><b>${hhmm(nx.start)}</b><span class="${!nxRun && nmins <= 15 ? 'soon' : ''}">${esc(nUntil)}</span></time><b>${esc(nx.title)}</b>${driveN || (sub ? `<small>${esc(sub)}</small>` : '')}</div>`;
  const onHtml = on.filter((y) => y !== nx).map((y) => { const left = Math.max(0, Math.min(1, (y.end - now) / Math.max(1, y.end - y.start))); return `<div class="tl-ev on" ${evRef(y)} style="--c:${esc(y.color || 'var(--accent)')};--o:${(0.3 + 0.7 * left).toFixed(2)}"><time>${hhmm(y.start)}–${hhmm(y.end)}</time><b>${esc(y.title)}</b></div>`; }).join('');
  const nowHtml = `<div class="tl-now"><i></i><b>${hhmm(new Date())}</b></div>`;
  let lastD = startOfDay(nx.start); let laterHtml = '';
  up.filter((y) => y !== nx).slice(0, 8).forEach((y) => {
    const d0 = startOfDay(y.start); if (!sameDay(d0, lastD)) { laterHtml += `<div class="tl-day"><span>${esc(sameDay(d0, addDays(startOfDay(new Date()), 1)) ? 'I morgen' : cap(DAYS_LONG[d0.getDay()]) + ' ' + d0.getDate() + '.')}</span></div>`; lastD = d0; }
    const near = Math.max(0, Math.min(1, 1 - (y.start.getTime() - now) / 3600000 / 12));
    laterHtml += `<div class="tl-ev later" ${evRef(y)} style="--c:${esc(y.color || 'var(--accent)')};--s:${near.toFixed(2)}"><time>${hhmm(y.start)}</time><b>${esc(y.title)}</b></div>`;
  });
  const head = cardHead('Næste aftale', `<span class="small muted">${day}</span>`);
  if (kindT === 'tiny') return head + `<div class="tln tln-tiny">${adHtml}<div class="tl-list">${nextHtml}</div></div>`;
  const rest = laterHtml || '<div class="tl-none">Ingen flere aftaler</div>';
  // Lav og bred: den næste stor til venstre; i gang og de senere til højre
  if (kindT === 'wide') {
    // Vandret tidslinje: fra en time siden og 10–14 timer frem, med "nu" som rød streg; den næste aftale står stort ovenover
    const span = (wd >= 3 ? 14 : 10) * 3600000; const a0 = now - 3600000; const a1 = a0 + span; const X = (t) => Math.max(0, Math.min(100, ((t - a0) / span) * 100));
    const inWin = evs0.filter((y) => y.end.getTime() > a0 && y.start.getTime() < a1);
    const lanes = []; const placed = inWin.map((y) => { let l = lanes.findIndex((end) => end <= y.start.getTime()); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = y.end.getTime(); return { y, l }; }).filter((p) => p.l < 2);
    const nl = Math.max(1, Math.min(2, lanes.length));
    const ticks = []; for (let t = Math.ceil(a0 / 3600000) * 3600000; t < a1; t += 3600000) { const hh = new Date(t).getHours(); ticks.push(`<i style="left:${X(t).toFixed(2)}%"${hh % (wd >= 3 ? 2 : 2) ? ' class="m"' : ''}>${hh % 2 ? '' : `<span>${pad(hh)}</span>`}</i>`); }
    const bars = placed.map(({ y, l }) => { const left = X(y.start.getTime()); const w = Math.max(1.5, X(y.end.getTime()) - left); const cls = y === nx ? ' next' : y.end.getTime() <= now ? ' done' : y.start.getTime() <= now ? ' on' : '';
      return `<div class="htl-bar${cls}" ${evRef(y)} style="--c:${esc(y.color || 'var(--accent)')};left:${left.toFixed(2)}%;width:${w.toFixed(2)}%;top:calc(${l} * (100% / ${nl}));height:calc(100% / ${nl} - 4px)"><b>${esc(y.title)}</b></div>`; }).join('');
    const nowX = X(now);
    return head + `<div class="htl"><div class="htl-track"><div class="htl-lanes">${bars}</div><div class="htl-now" style="left:${nowX.toFixed(2)}%"><span>${hhmm(new Date())}</span></div><div class="htl-axis">${ticks.join('')}</div></div><div class="htl-top"><div class="htl-next" ${evRef(nx)} style="--c:${esc(nx.color || 'var(--accent)')}"><b>${hhmm(nx.start)}</b><span class="htl-u${!nxRun && nmins <= 15 ? ' soon' : ''}">${esc(nUntil)}</span><span class="htl-t">${esc(nx.title)}</span>${driveN}</div>${adHtml}</div></div>`;
  }
  // Stor og bred (3 eller flere i bredden): tidslinjen med "nu" og den næste til venstre, de senere til højre
  if (wd >= 3) return head + `<div class="tln">${adHtml}<div class="tln-cols"><div class="tl-list" data-trim>${onHtml}${nowHtml}${nextHtml}</div><div class="tl-list tln-later" data-trim>${rest}</div></div></div>`;
  return head + `<div class="tln">${adHtml}<div class="tl-list" data-trim>${onHtml}${nowHtml}${nextHtml}${laterHtml}</div></div>`;
}
// Flere af dagens aftaler under den næste – antallet vælges under Tilpas forside
function later(evs, e, x) {
  // Standard: vis så mange af de følgende aftaler, som der er plads til (kortet fjerner dem, der ikke kan være der).
  // "Kun den næste" (1) viser stadig den efterfølgende aftale som et lille praj.
  const n = x && x.count ? Math.max(1, Math.min(6, +x.count)) - 1 : 5;
  let rest = evs.slice(1).filter((y) => sameDay(y.start, e.start)).slice(0, Math.max(n, 1));
  let lbl = 'Derefter';
  if (!rest.length && evs[1]) { rest = [evs[1]]; const d = startOfDay(evs[1].start); lbl = sameDay(d, addDays(startOfDay(new Date()), 1)) ? 'I morgen' : cap(DAYS_LONG[d.getDay()]); }
  if (!rest.length) return '';
  return `<div class="nx-later" data-trimcard><div class="nx-lbl">${esc(lbl)}</div>${rest.map((y) => `<div class="nx-li" ${evRef(y)} style="--c:${esc(y.color || 'var(--accent)')}"><time>${y.allDay ? 'Hele dagen' : hhmm(y.start)}</time><span>${esc(y.title)}</span></div>`).join('')}</div>`;
}
// Fodbold: én side pr. dag (i dag først). Dagens kampe fra de fulgte ligaer og favoritholdene, delt op i ligaer.
const dkey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
function fbDays() {
  const fb = settings.football || {};
  const seen = new Set(); const all = [];
  Object.entries(FB.state.leagues || {}).forEach(([lg, ms]) => { if ((fb.follow || []).includes(lg)) ms.forEach((m) => { if (!seen.has(m.id)) { seen.add(m.id); all.push(m); } }); });
  (FB.state.matches || []).forEach((m) => { if (!seen.has(m.id)) { seen.add(m.id); all.push(m); } });
  const today = startOfDay(new Date());
  const keys = new Map([[dkey(today), today]]);
  all.forEach((m) => { const d = startOfDay(m.date); keys.set(dkey(d), d); });
  const days = [...keys.values()].sort((a, b) => a - b);
  // Ligaernes rækkefølge: den foretrukne først, så de fulgte, så resten (fx favoritholdenes pokal- og Europa-kampe)
  const lgName = (id) => (FB.LEAGUES.find((L) => L.id === id) || {}).name || id;
  const order = [fb.pref, ...(fb.follow || [])].filter(Boolean).map(lgName);
  return { days, all, order, today };
}
// Fodbold-kortet kan vise: dagens kampe (standard), næste kamp for et favorithold (x.show = 't:<id>') eller næste runde i en liga ('r:<liga>')
function fbSeason(lg) {
  const now = new Date();
  if (!FB.monthLoaded(lg, now) || !FB.monthLoaded(lg, addDays(now, 31))) { FB.loadMonths(lg, [addDays(now, -20), now, addDays(now, 31), addDays(now, 62)]).then((n) => { if (n) setTimeout(softRender, 0); }); return false; }
  const live = FB.roundsOf(lg).flat().some((m) => m.state === 'in' || (m.state === 'pre' && Math.abs(m.date - now) < 15 * 60000));
  FB.loadMonths(lg, [now], live ? 60000 : 15 * 60000).then((n) => { if (n) setTimeout(softRender, 0); });
  return true;
}
const fbLogo = (t, big) => `<span class="fb-t${big ? ' big' : ''}" title="${esc(t.name)}">${t.logo ? `<img src="${esc(t.logo)}" alt="${esc(t.name)}" loading="lazy">` : `<b>${esc(t.abbr || t.name.slice(0, 3).toUpperCase())}</b>`}</span>`;
const fbWhen = (d) => { const t = startOfDay(new Date()); const k = Math.round((startOfDay(d) - t) / 86400000); return (k === 0 ? 'I dag' : k === 1 ? 'I morgen' : k < 7 ? cap(DAYS_LONG[d.getDay()]) : `${cap(DAYS[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`) + ' kl. ' + hhmm(d); };
function wFodboldTeam(id, h, wd) {
  const fb = settings.football || {}; const T = (fb.teams || []).find((t) => t.id === id);
  if (!T) return cardHead('Fodbold') + '<div class="empty">Holdet er ikke længere favorit.</div>';
  const lgs = T.lg && T.lg !== 'nat' ? [T.lg] : [];
  const ready = lgs.every(fbSeason);
  const ms = [...new Map(lgs.flatMap((lg) => FB.roundsOf(lg).flat()).concat(FB.state.matches || []).filter((m) => m.home.id === id || m.away.id === id).map((m) => [m.id, m])).values()].sort((a, b) => a.date - b.date);
  const live = ms.find((m) => m.state === 'in');
  const next = live || ms.find((m) => m.state === 'pre' && !FB.pending(m));
  const last = [...ms].reverse().find((m) => m.state === 'post');
  const head = cardHead(`Næste kamp · ${T.name}`);
  if (!next && !last) return head + `<div class="empty">${ready ? 'Ingen kampe fundet.' : 'Henter kampe …'}</div>`;
  const m = next || last;
  const mid = m.state === 'pre' ? `<div class="fbn-mid"><b>${hhmm(m.date)}</b></div>` : `<div class="fbn-mid score"><b>${esc(m.home.score)}–${esc(m.away.score)}</b>${m.state === 'in' ? `<span class="fb-live">● ${esc(m.clock || 'Live')}</span>` : '<span>Slut</span>'}</div>`;
  const nm = (t) => `<span class="fbn-nm${t.id === id ? ' fav' : ''}">${esc(t.short || t.name)}</span>`;
  const sub = m.state === 'pre' ? fbWhen(m.date) : m.state === 'in' ? 'Spilles nu' : 'Seneste kamp · ' + fbWhen(m.date).replace(/ kl\..*/, '');
  const prev = next && last && h >= 2 ? `<div class="fbn-last"><span>Sidst</span>${fbLogo(last.home)}<b>${esc(last.home.score)}–${esc(last.away.score)}</b>${fbLogo(last.away)}<small>${esc(fbWhen(last.date).replace(/ kl\..*/, ''))}</small></div>` : '';
  return head + `<div class="fbn ${m.state} ${wd >= 2 ? 'wide' : ''}" ${spRef({ kind: 'fb', m })}><div class="fbn-comp">${esc(m.comp || '')}</div>
    <div class="fbn-row"><div class="fbn-side">${fbLogo(m.home, true)}${nm(m.home)}</div>${mid}<div class="fbn-side">${fbLogo(m.away, true)}${nm(m.away)}</div></div>
    <div class="fbn-when">${esc(sub)}</div>${prev}</div>`;
}
function wFodboldRound(lg, h, wd, row) {
  const L = FB.LEAGUES.find((x) => x.id === lg) || { name: lg };
  if (!fbSeason(lg)) return cardHead(L.name) + '<div class="empty">Henter kampe …</div>';
  const rs = FB.roundsOf(lg); if (!rs.length) return cardHead(L.name) + '<div class="empty">Ingen kampe fundet.</div>';
  const rd = rs[FB.currentRound(rs)];
  const a = rd[0].date; const b = rd[rd.length - 1].date;
  const span = sameDay(a, b) ? `${a.getDate()}. ${MONTHS[a.getMonth()].slice(0, 3)}` : `${a.getDate()}.${a.getMonth() !== b.getMonth() ? ' ' + MONTHS[a.getMonth()].slice(0, 3) : ''}–${b.getDate()}. ${MONTHS[b.getMonth()].slice(0, 3)}`;
  // Kampene grupperet pr. dag
  const days = new Map(); rd.forEach((m) => { const k = ymd(m.date); if (!days.has(k)) days.set(k, []); days.get(k).push(m); });
  // Hele runden som ét gitter, der fylder kortet (dag og tidspunkt står i hver kamp) – så alle kampe kan ses
  if (h >= 2 || wd >= 2) {
    const cols = wd >= 4 ? (h >= 2 ? 3 : 6) : wd >= 3 ? 3 : wd >= 2 ? (h >= 2 ? 2 : 3) : 1;
    const dl = (d) => `${cap(DAYS_LONG[d.getDay()]).slice(0, 3)} ${d.getDate()}/${d.getMonth() + 1}`;
    const tiles = rd.map((m) => { const r = row(m); return r.replace('class="fb-row ', 'class="fbr-tile ').replace(/<span class="fb-when">([\s\S]*?)<\/span>/, (_, w) => `<span class="fb-when">${esc(dl(m.date))}${w ? ` · ${w}` : ''}</span>`); }).join('');
    return cardHead(L.name, `<span class="small muted">${esc(span)}</span>`) + `<div class="fbr-grid" style="--c:${cols};--r:${Math.ceil(rd.length / cols)}">${tiles}</div>`;
  }
  const body = [...days.values()].map((ms) => `<div class="fb-grp"><div class="fb-sub">${esc(cap(DAYS_LONG[ms[0].date.getDay()]))} ${ms[0].date.getDate()}. ${MONTHS[ms[0].date.getMonth()].slice(0, 3)}</div>${wd >= 2 ? `<div class="fb-tiles">${ms.map((m) => row(m).replace('class="fb-row ', 'class="fb-tile ')).join('')}</div>` : ms.map(row).join('')}</div>`).join('');
  return cardHead(L.name, `<span class="small muted">${esc(span)}</span>`) + `<div class="fb-days" data-trim>${body}</div>`;
}
function wFodbold(size, h = 1, wd = 1, x = {}) {
  const fb = settings.football || {};
  const show = String((x && x.show) || '');
  if (show.startsWith('t:')) return wFodboldTeam(show.slice(2), h, wd);
  if (!(fb.teams || []).length && !(fb.follow || []).length) return cardHead('Fodbold') + '<div class="empty">Vælg hold eller ligaer under Indstillinger → Fodbold.</div>';
  if (!FB.state.at) return cardHead('Fodbold') + '<div class="empty">Henter kampe …</div>';
  const { days, all, order, today } = fbDays();
  let idx = days.findIndex((d) => dkey(d) === ui.fbDay); if (idx < 0) idx = days.findIndex((d) => +d === +today);
  const day = days[idx];
  const dayTxt = sameDay(day, today) ? 'I dag' : sameDay(day, addDays(today, 1)) ? 'I morgen' : sameDay(day, addDays(today, -1)) ? 'I går' : cap(DAYS_LONG[day.getDay()]);
  const arrows = `<span class="parrows"><button class="arr" data-act="wStep" data-scope="fb" data-dir="-1" aria-label="Dagen før" ${idx <= 0 ? 'disabled' : ''}>‹</button><button class="arr" data-act="wStep" data-scope="fb" data-dir="1" aria-label="Dagen efter" ${idx >= days.length - 1 ? 'disabled' : ''}>›</button></span>`;
  const head = cardHead(`${dayTxt} · ${day.getDate()}. ${MONTHS[day.getMonth()].slice(0, 3)}`, arrows);
  // Kun klublogo (forkortelse hvis der ikke er et logo) – navnet står i logoets beskrivelse
  const side = (t, fav) => `<span class="fb-t${t.id === fav ? ' fb-fav' : ''}" title="${esc(t.name)}">${t.logo ? `<img src="${esc(t.logo)}" alt="${esc(t.name)}" loading="lazy">` : `<b>${esc(t.abbr || t.name.slice(0, 3).toUpperCase())}</b>`}</span>`;
  // Et hold fremhæves kun i den turnering, det følges i (landsholdet i alle)
  const lgOf = (id) => (FB.LEAGUES.find((L) => L.id === id) || {}).name;
  const favIn = (id, comp) => (fb.teams || []).some((t) => t.id === id && (t.lg === 'nat' || lgOf(t.lg) === comp));
  const row = (m) => {
    const pend = FB.pending(m); const fav = favIn(m.home.id, m.comp) ? m.home.id : favIn(m.away.id, m.comp) ? m.away.id : '';
    const mid = pend ? '<span class="fb-mid">–</span>' : m.state === 'pre' ? `<span class="fb-mid time">${hhmm(m.date)}</span>` : `<span class="fb-mid"><b class="${m.home.win ? 'won' : ''}">${esc(m.home.score)}</b>–<b class="${m.away.win ? 'won' : ''}">${esc(m.away.score)}</b></span>`;
    const when = m.state === 'in' ? `<span class="fb-live">● ${esc(m.clock || m.detail || 'Live')}</span>` : pend ? 'Afventer' : m.state === 'post' ? 'Slut' : '';
    return `<div class="fb-row ${m.state}" ${spRef({ kind: 'fb', m })}><span class="fb-when">${when}</span>${side(m.home, fav)}${mid}${side(m.away, fav)}</div>`;
  };
  if (show.startsWith('r:')) return wFodboldRound(show.slice(2), h, wd, row);
  const todays = all.filter((m) => sameDay(m.date, day)).sort((a, b) => a.date - b.date);
  if (!todays.length) return head + `<div class="empty">Ingen kampe ${sameDay(day, today) ? 'i dag' : 'denne dag'}.</div>`;
  const groups = new Map(); todays.forEach((m) => { const k = m.comp || 'Andre kampe'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); });
  const keys = [...groups.keys()].sort((a, b) => { const ia = order.indexOf(a), ib = order.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  // Brede kort: kampene står som fliser ved siden af hinanden; smalle kort: én kamp pr. linje
  if (wd >= 2) {
    const tile = (m) => { const r = row(m); return r.replace('class="fb-row ', 'class="fb-tile '); };
    return head + `<div class="fb-days">${keys.map((k) => `<div class="fb-grp"><div class="fb-sub">${esc(k)}</div><div class="fb-tiles">${groups.get(k).map(tile).join('')}</div></div>`).join('')}</div>`;
  }
  const blocks = keys.map((k) => `<div class="fb-grp"><div class="fb-sub">${esc(k)}</div>${groups.get(k).map(row).join('')}</div>`);
  return head + `<div class="fb-days">${blocks.join('')}</div>`;
}
// ---------- To do: gøremål og faste pligter på skift ----------
const memberOf = (id) => members().find((m) => m.id === id);
const tdAv = (id, big) => { if (Array.isArray(id)) { const l = id.filter(Boolean); if (l.length > 1) return `<span class="tdavs">${l.map((x) => tdAv(x, big)).join('')}</span>`; id = l[0] || ''; } const m = memberOf(id); return m ? `<span class="tdav${big ? ' big' : ''}" style="--c:${esc(m.color)}" title="${esc(m.name)}">${esc(initials(m.name))}</span>` : `<span class="tdav none${big ? ' big' : ''}" title="Alle">👪</span>`; };
const tdDue = (s) => { if (!s) return ''; const d = TD.fromIso(s); const t = startOfDay(new Date());
  const txt = d < t ? `Over tid · skulle være klaret ${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}` : sameDay(d, t) ? 'Senest i dag' : sameDay(d, addDays(t, 1)) ? 'Senest i morgen' : `Senest ${DAYS_LONG[d.getDay()]} ${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`;
  return `<span class="tddue${d < t ? ' late' : sameDay(d, t) ? ' today' : ''}">${d < t ? '⚠️ ' : ''}${esc(txt)}</span>`; };
const dayDiffTxt = (d) => { const n = Math.round((d - startOfDay(new Date())) / 86400000); return n < 7 ? cap(DAYS_LONG[d.getDay()]) : `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`; };
const choreWhen = (x) => { const d = x.occ.due; const dd = `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`; if (x.late) return `Fra ${DAYS_LONG[d.getDay()]} ${dd} – ikke klaret`; const e = x.c.every; if (e === 'day') return 'Senest i dag';
  if (e === 'month') { const m = new Date(d.getFullYear(), d.getMonth() + 1, 0); return `Senest ${m.getDate()}. ${MONTHS[m.getMonth()].slice(0, 3)}`; } return x.c.at === 'on' ? `Senest ${sameDay(d, new Date()) ? 'i dag' : DAYS_LONG[d.getDay()] + ' ' + dd}` : `Senest ${DAYS_LONG[d.getDay()]} ${dd}`; };
const tdCheck = (done, attrs, label) => `<button class="tdchk${done ? ' on' : ''}" ${attrs} aria-pressed="${!!done}" aria-label="${esc(label)}">${done ? '✓' : ''}</button>`;
function tdChoreRow(x) {
  return `<div class="tdrow chore${x.done ? ' done' : ''}${x.late ? ' late carried' : ''}">${tdCheck(x.done, `data-act="todoChore" data-id="${esc(x.c.id)}" data-key="${esc(x.occ.key)}" data-who="${esc(x.who)}"`, (x.done ? 'Fortryd: ' : 'Udført: ') + x.c.title)}
    <span class="tdico">${esc(x.c.icon || '✅')}</span><span class="tdtx"><b>${esc(x.c.title)}</b>${choreWhen(x) ? `<small>${esc(choreWhen(x))}</small>` : ''}</span>${tdAv(x.who)}</div>`;
}
function tdItemRow(i, del) {
  return `<div class="tdrow${i.done ? ' done' : ''}${TD.overdue(i) && !i.done ? ' late' : ''}">${tdCheck(i.done, `data-act="todoItem" data-id="${esc(i.id)}"`, (i.done ? 'Fortryd: ' : 'Udført: ') + i.title)}
    <span class="tdtx"><b>${esc(i.title)}</b>${i.due && !i.done ? tdDue(i.due) : ''}</span>${tdAv(i.who)}${del ? `<button class="tddel" data-act="todoRm" data-id="${esc(i.id)}" aria-label="Slet ${esc(i.title)}">×</button>` : ''}</div>`;
}
// Hvis man har valgt sig selv øverst, vises kun ens egne (og fælles) ting
const tdMine = (who) => (x) => !who || !x || x === who;
function wTodo(size, h = 1, wd = 1, x = {}) {
  // Hele familien som udgangspunkt; på kortet kan man vælge én person eller den, der er valgt på skærmen
  const who = (x && x.who) || ''; const me = who === 'me' ? settings.me || '' : who; const today = startOfDay(new Date());
  const ch = TD.choresOn(today).filter((x) => tdMine(me)(x.who)).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
  const its = TD.openItems(me); const hz = HS2.current(me);
  const open = ch.filter((x) => !x.done).length + its.length + hz.length;
  const mm = members().find((m) => m.id === me);
  const head = cardHead(mm ? `${gen(mm.name)} to do` : 'To do', open ? `<span class="small muted">${open}</span>` : '');
  if (!ch.length && !its.length && !hz.length) return head + `<div class="empty">${TD.chores().length || TD.items().length ? 'Alt er klaret ✓' : 'Ingen gøremål.'}</div>`;
  const chHtml = ch.map(tdChoreRow).join(''); const itHtml = its.map((i) => tdItemRow(i)).join('') + (hz.length ? `<div class="tdsub">Huset</div>${hz.map(houseRow).join('')}` : '');
  // Altid én kolonne (familiens ønske) – I dag øverst, derefter gøremål og huset
  if (false) return head + `<div class="tdcols${h === 1 ? ' tdlow' : ''}"><div class="tdlist" data-trimcard><div class="tdsub">I dag</div>${chHtml}</div><div class="tdlist" data-trimcard><div class="tdsub">Gøremål</div>${itHtml}</div></div>`;
  return head + `<div class="tdlist${h === 1 ? ' tdlow' : ''}" data-trimcard>${ch.length ? `<div class="tdsub">I dag</div>${chHtml}` : ''}${its.length ? `<div class="tdsub">Gøremål</div>` : ''}${itHtml}</div>`;
}
// Hvem krydsede af: den valgte bruger på skærmen – ellers den eneste, opgaven står på
const doneByDefault = (w) => settings.me ? [settings.me] : (TD.whoList(w).length === 1 ? TD.whoList(w) : []);
const tdDate = (d) => `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
// Vælg en eller flere til en opgave (tryk for at slå til/fra; ingen valgt = alle)
const tdWhoPick = (kind, id, w) => { const l = TD.whoList(w); return `<span class="tdwho" role="group" aria-label="Hvem">${members().map((m) => `<button class="tdav pick${l.includes(m.id) ? ' on' : ''}" style="--c:${esc(m.color)}" data-act="tdWho" data-kind="${kind}" data-id="${esc(id)}" data-m="${esc(m.id)}" aria-pressed="${l.includes(m.id)}" title="${esc(m.name)}">${esc(initials(m.name))}</button>`).join('')}</span>`; };
// Måneder i To do-listen kan klappes sammen: forsinkede, uden dato og denne måned er åbne fra start
const tdMonthOpen = (k, m0) => { const o = (ui.tdMonths || {})[k]; return o !== undefined ? o : k <= m0; };
function pageTodo() {
  const who = ui.tdWho === undefined ? settings.me || '' : ui.tdWho;
  const today = startOfDay(new Date());
  const chips = members().length ? `<div class="nfilter">${[{ id: '', name: 'Alle' }].concat(members()).map((m) => `<button class="chipbtn" data-act="todoWho" data-id="${esc(m.id)}" aria-pressed="${who === m.id}"><span class="cbt">${esc(m.name)}</span></button>`).join('')}</div>` : '';
  const top = `<div class="ptitle"><h1>To do</h1>${chips}</div>`;
  // Dagens faste pligter øverst (de skifter hver dag, så de står ikke i månedslisten)
  const ch = TD.choresOn(today).filter((x) => tdMine(who)(x.who)).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
  const todayStrip = ch.length ? `<section class="card td-today"><b>I dag</b><div class="td-chores">${ch.map(tdChoreRow).join('')}</div></section>` : '';
  const opts = `<option value="">Alle</option>${members().map((m) => `<option value="${esc(m.id)}"${(ui.tdNewWho ?? who) === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}`;
  const add = `<form class="tdadd" data-todoadd><input type="text" name="t" placeholder="Nyt gøremål" aria-label="Nyt gøremål" autocomplete="off" enterkeyhint="done"><select name="w" aria-label="Hvem">${opts}</select><input type="date" name="d" aria-label="Hvornår"><button class="btn primary" aria-label="Tilføj">+</button></form>`;
  // Alle opgaver i én liste: gøremål og husets opgaver, sorteret efter måned (forsinkede øverst)
  const rows = [];
  TD.openItems(who).forEach((it) => rows.push({ key: 'i:' + it.id, kind: 'item', id: it.id, title: it.title, icon: '📝', who: it.who, due: it.due ? TD.fromIso(it.due) : null, late: TD.overdue(it), act: true }));
  HS2.chosen().filter((t) => TD.forWho(t.who, who)).forEach((t) => HS2.occurrences(t).forEach((o, n) => rows.push({ key: 'h:' + t.id + ':' + n, kind: 'house', id: t.id, title: HS2.nameOf(t), icon: t.icon, who: t.who, last: o.first && t.last ? TD.fromIso(t.last) : null, due: o.due, end: o.end, late: !!o.late, act: o.first, now: o.first && o.now, planned: !o.first, freq: HS2.freqLabel(t.every), every: t.every })));
  const mk = (d) => d.getFullYear() * 12 + d.getMonth(); const m0 = mk(today);
  const groups = new Map(); const put = (k, label, r) => { if (!groups.has(k)) groups.set(k, { label, rows: [] }); groups.get(k).rows.push(r); };
  rows.forEach((r) => { if (r.late) put(-2, '⚠️ Forsinket', r); else if (!r.due) put(-1, 'Uden dato', r); else { const k = Math.max(m0, mk(r.due)); const d = new Date(Math.floor(k / 12), k % 12, 1); put(k, k === m0 ? `Denne måned · ${cap(MONTHS[d.getMonth()])}` : `${cap(MONTHS[d.getMonth()])}${d.getFullYear() !== today.getFullYear() ? ' ' + d.getFullYear() : ''}`, r); } });
  const when = (r) => { if (!r.due) return ''; if (r.kind === 'house' && r.late) return hsWhen({ s: { late: true, daysLate: Math.round((today - r.end) / 86400000), end: r.end } }); if (r.kind === 'house' && r.now && r.end) return `Senest ${r.end.getDate()}. ${MONTHS[r.end.getMonth()].slice(0, 3)}`; const d = r.due; return sameDay(d, today) ? 'I dag' : `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`; };
  const when2 = (r) => when(r) + (r.last ? ` · sidst ${tdDate(r.last)}` : '');
  const row = (r) => { const ed = ui.tdEdit === r.key;
    const chk = r.act ? tdCheck(false, r.kind === 'item' ? `data-act="todoItem" data-id="${esc(r.id)}"` : `data-act="houseDone" data-id="${esc(r.id)}"`, 'Udført: ' + r.title) : '<span class="tdchk ghost" aria-hidden="true"></span>';
    const tag = r.kind === 'house' ? `<span class="td-tag house">Huset · ${esc(r.freq.toLowerCase())}</span>` : '<span class="td-tag">Gøremål</span>';
    const editor = !ed ? '' : `<div class="td-ed">${r.kind === 'item' ? `<input type="text" value="${esc(r.title)}" data-tdf="title" data-kind="item" data-id="${esc(r.id)}" aria-label="Tekst">` : ''}
      <input type="date" value="${r.due && !r.planned ? TD.iso(r.due) : ''}" data-tdf="${r.kind === 'item' ? 'due' : 'nextAt'}" data-kind="${r.kind}" data-id="${esc(r.id)}" aria-label="Hvornår">
      ${tdWhoPick(r.kind, r.id, r.who)}
      ${r.kind === 'item' ? `<button class="btn line" data-act="todoRm" data-id="${esc(r.id)}">Slet</button>` : `<button class="btn line" data-act="houseOn" data-id="${esc(r.id)}">Fjern fra huset</button>`}<button class="btn primary" data-act="tdEdit" data-k="">Færdig</button></div>`;
    return `<div class="td-r${r.late ? ' late' : ''}${r.planned ? ' planned' : ''}${ed ? ' editing' : ''}">${chk}<span class="tdico">${esc(r.icon)}</span>
      <button class="td-main" data-act="tdEdit" data-k="${esc(r.planned ? r.key.replace(/:\d+$/, ':0') : r.key)}"><b>${esc(r.title)}</b><small>${esc(when2(r))}${tag}</small></button>${tdAv(r.who)}${editor}</div>`; };
  const order = [...groups.keys()].sort((a, b) => a - b);
  const list = order.length ? order.map((k) => { const g = groups.get(k); g.rows.sort((a, b) => (a.due ? +a.due : 0) - (b.due ? +b.due : 0)); const open = tdMonthOpen(k, m0) || g.rows.some((r) => r.key === ui.tdEdit); return `<details class="td-month${k === -2 ? ' late' : ''}"${open ? ' open' : ''}><summary class="td-mh" data-act="tdMonth" data-k="${k}">${esc(g.label)}<span>${g.rows.length}</span></summary>${open ? g.rows.map(row).join('') : ''}</details>`; }).join('') : '<div class="empty">Ingen opgaver.</div>';
  const dn = TD.doneItems(who);
  const undo = ui.houseUndo ? `<button class="linkbtn" data-act="houseUndo" data-id="${esc(ui.houseUndo)}">Fortryd</button>` : '';
  const main = `<section class="card td-all"><div class="sechead2"><b>Opgaver</b>${undo}</div>${add}<div class="td-list">${list}</div>
</section>`;
  // Arkiv: alt der er klaret (gøremål og husets opgaver), nyeste først, pr. måned – så man kan se, hvornår noget sidst blev gjort
  const arch = [...HS2.history().filter((x) => TD.forWho(x.t.who, who)).map((x) => ({ key: `h:${x.t.id}:${x.n}`, icon: x.t.icon, title: HS2.nameOf(x.t), d: x.d, by: x.by, sort: +x.d + (x.at % 86400000) })),
    ...dn.map((i) => ({ key: 'i:' + i.id, icon: '📝', title: i.title, d: new Date(i.doneAt), by: i.doneBy, sort: i.doneAt, id: i.id }))].sort((a, b) => b.sort - a.sort);
  // Hvem gjorde det: vises med navn; mangler det (eller trykker man på rækken), kan man vælge en eller flere
  const byPick = (x) => { const l = TD.whoList(x.by); return `<span class="tdwho" role="group" aria-label="Hvem gjorde det">${members().map((m) => `<button class="tdav pick${l.includes(m.id) ? ' on' : ''}" style="--c:${esc(m.color)}" data-act="tdBy" data-k="${esc(x.key)}" data-m="${esc(m.id)}" aria-pressed="${l.includes(m.id)}" title="${esc(m.name)}">${esc(initials(m.name))}</button>`).join('')}</span>`; };
  let am = ''; const archRows = arch.slice(0, 200).map((x) => { const m = `${cap(MONTHS[x.d.getMonth()])} ${x.d.getFullYear()}`; const h = m !== am ? `<div class="td-ah">${esc(m)}</div>` : ''; am = m;
    const names = TD.whoList(x.by).map((id) => (memberOf(id) || {}).name).filter(Boolean); const ed = ui.tdArchEdit === x.key || (!names.length && members().length);
    return h + `<div class="td-ar${ed ? ' ed' : ''}">${x.id ? tdCheck(true, `data-act="todoItem" data-id="${esc(x.id)}"`, 'Fortryd: ' + x.title) : '<span class="tdchk on ghost" aria-hidden="true">✓</span>'}<span class="tdico">${esc(x.icon)}</span><button class="td-at" data-act="tdArchEdit" data-k="${esc(x.key)}"><b>${esc(x.title)}</b><small>${esc(tdDate(x.d))}${names.length ? ' · ' + esc(names.join(' og ')) : ''}</small></button>${ed ? byPick(x) : tdAv(TD.whoList(x.by))}</div>`; }).join('');
  const archive = arch.length ? `<details class="card td-arch"${ui.tdArch ? ' open' : ''}><summary data-act="tdArch"><b>Arkiv</b><span class="small muted">${arch.length} udført</span></summary>${ui.tdArch ? `<div class="td-alist">${archRows}</div>` : ''}</details>` : '';
  // Turnus for de faste pligter – foldet sammen nederst
  const ws = addDays(TD.monday(today), (ui.tdWeek || 0) * 7); const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const dayRow = (d) => {
    const xs = TD.chores().map((c) => { const occ = TD.occurrence(c, d); if (!occ) return null; if (c.every !== 'day' && !sameDay(d, occ.due)) return null;
      const st = TD.choresOn(d).find((x) => x.c.id === c.id && x.occ.key === occ.key); return { c, w: TD.whoFor(c, occ), done: !!(st && st.done) }; }).filter(Boolean);
    return `<div class="tdl-r${sameDay(d, today) ? ' today' : ''}"><span class="tdl-d"><b>${cap(DAYS[d.getDay()])}</b>${d.getDate()}/${d.getMonth() + 1}</span><span class="tdl-cs">${xs.length ? xs.map((x) => `<span class="tdl-c${x.done ? ' done' : ''}" title="${esc(x.c.title)}"><i>${esc(x.c.icon || '✅')}</i>${tdAv(x.w)}</span>`).join('') : '<span class="tdl-none">–</span>'}</span></div>`;
  };
  const weekCard = TD.chores().length ? `<details class="card td-turnus"${ui.tdTurnus ? ' open' : ''}><summary data-act="tdTurnus"><b>Turnus · uge ${isoWeek(ws)}</b></summary><div class="sechead2"><span></span><span class="parrows"><button class="arr" data-act="todoWeek" data-dir="-1" aria-label="Ugen før">‹</button><button class="arr" data-act="todoWeek" data-dir="1" aria-label="Ugen efter">›</button></span></div>
    <div class="tdl-legend">${TD.chores().map((c) => `<span>${esc(c.icon || '✅')} ${esc(c.title)}</span>`).join('')}</div><div class="tdl">${days.map(dayRow).join('')}</div></details>` : '';
  if (kalGroupOn()) return tdHub(who, rows, when2, archive, weekCard);
  return top + `<div class="td-page">${todayStrip}${main}${archive}${weekCard}</div>`;
}
// ===== To do på vægskærmen: en indskrivningsside – "Ny to do" øverst (én gang eller gentages), og to overskuelige lister =====
const TDC_FREQ = [['day', 'Hver dag'], ['week', 'Hver uge'], ['2weeks', 'Hver 2. uge'], ['3weeks', 'Hver 3. uge'], ['month', 'Hver måned'], ['m3', 'Hver 3. måned'], ['m6', 'Hvert halve år'], ['m12', 'Hvert år'], ['m24', 'Hvert 2. år']];
const tdcLong = (e) => /^m\d/.test(e || '');
const TDC_ICONS = ['✅', '🐕', '🍽️', '🧹', '🪣', '🗑️', '🧺', '🛏️', '🌱', '🚗', '🛒', '📚'];
function tdHouseRemove(id) { const t = HS2.catalog().find((x) => x.id === id); if (t && t.own) HS2.removeCustom(id); else HS2.set(id, { on: false }); if (t) toast(`${t.title} er fjernet`); bellRefresh(); }
const tdcState = () => (ui.tdc = ui.tdc || { t: '', mode: 'once', due: '', who: [], every: 'week', day: 6, icon: '✅' });
function tdMigrateRep() { // to do'er, der kort blev lagt i husets liste fra To do-siden (14. dec. 2026), bliver til gentagne gøremål med fast dato
  const t = settings.todo = settings.todo || {}; if (t.migRep) return; t.migRep = 1; const from = Date.UTC(2026, 11, 14, 22, 0);
  const mv = HS2.custom().filter((c) => c.own && parseInt(String(c.id).slice(1), 36) >= from); if (!mv.length) { save(); return; }
  mv.forEach((c) => { const H = (settings.house || {})[c.id] || {}; TD.addItem({ title: c.title, who: H.who || '', due: H.nextAt || TD.iso(new Date()), rep: TD.REP.some(([v]) => v === c.every) ? c.every : 'm6', icon: c.icon && c.icon !== '🏠' ? c.icon : '🔁' }); HS2.removeCustom(c.id); });
  save();
}
function tdHub(who, rows, when2, archive, weekCard) {
  tdMigrateRep();
  const c = tdcState(); const today = startOfDay(new Date());
  const iso = (d) => TD.iso(d); const sat = addDays(today, (6 - today.getDay() + 7) % 7 || 7); const mon = addDays(TD.monday(today), 7);
  const chip = (act, v, on, label, extra = '') => `<button class="tdc-chip${on ? ' on' : ''}" data-act="${act}" data-v="${esc(v)}" aria-pressed="${on}"${extra}>${label}</button>`;
  const whoChips = members().map((m) => { const on = c.who.includes(m.id); const n = c.who.indexOf(m.id); return `<button class="tdc-who${on ? ' on' : ''}" data-act="tdcWho" data-v="${esc(m.id)}" aria-pressed="${on}" style="--c:${esc(m.color)}"><i>${esc(initials(m.name))}</i>${esc(m.name)}${on && c.mode === 'rep' && c.who.length > 1 ? `<em>${n + 1}</em>` : ''}</button>`; }).join('');
  const dueOpts = [['', 'Ingen dato'], [iso(today), 'I dag'], [iso(addDays(today, 1)), 'I morgen'], [iso(sat), 'Weekend'], [iso(mon), 'Næste uge']];
  const custom = c.due && !dueOpts.some(([v]) => v === c.due);
  const once = `<div class="tdc-row"><span class="tdc-l">Hvornår</span><div class="tdc-chips">${dueOpts.map(([v, l]) => chip('tdcDue', v, c.due === v, l)).join('')}<label class="tdc-chip tdc-date${custom ? ' on' : ''}">${custom ? esc(`${TD.fromIso(c.due).getDate()}. ${MONTHS[TD.fromIso(c.due).getMonth()].slice(0, 3)}`) : 'Vælg dato'}<input type="date" data-tdcdate value="${esc(c.due)}" aria-label="Vælg dato"></label></div></div>`;
  const wk = ['week', '2weeks', '3weeks'].includes(c.every);
  const lng = tdcLong(c.every); const nx = c.next || '';
  const rep = `<div class="tdc-row"><span class="tdc-l">Hvor tit</span><div class="tdc-chips">${TDC_FREQ.map(([v, l]) => chip('tdcEvery', v, c.every === v, l)).join('')}</div></div>
    ${lng ? `<div class="tdc-row"><span class="tdc-l">Første gang</span><div class="tdc-chips">${chip('tdcNext', '', !nx, 'I dag')}${chip('tdcNext', TD.iso(new Date(today.getFullYear(), today.getMonth() + 1, 1)), nx === TD.iso(new Date(today.getFullYear(), today.getMonth() + 1, 1)), 'Næste måned')}<label class="tdc-chip tdc-date${nx && nx !== TD.iso(new Date(today.getFullYear(), today.getMonth() + 1, 1)) ? ' on' : ''}">${nx && nx !== TD.iso(new Date(today.getFullYear(), today.getMonth() + 1, 1)) ? esc(`${TD.fromIso(nx).getDate()}. ${MONTHS[TD.fromIso(nx).getMonth()].slice(0, 3)}`) : 'Vælg dato'}<input type="date" data-tdcnext value="${esc(nx)}" aria-label="Første gang"></label></div></div>` : ''}
    ${wk && !lng ? `<div class="tdc-row"><span class="tdc-l">Senest</span><div class="tdc-chips">${[1, 2, 3, 4, 5, 6, 0].map((d) => chip('tdcDay', d, +c.day === d, cap(DAYS[d]).slice(0, 3))).join('')}</div></div>` : ''}
    <div class="tdc-row"><span class="tdc-l">Ikon</span><div class="tdc-chips tdc-ics">${TDC_ICONS.map((ic) => chip('tdcIcon', ic, c.icon === ic, ic)).join('')}</div></div>`;
  const presets = c.mode !== 'rep' ? '' : tdcLong(c.every)
    ? `<div class="tdc-pre"><span class="tdc-l">Forslag til huset</span>${HS2.catalog().filter((t) => !t.own && !(((settings.house || {})[t.id]) || {}).on).slice(0, 12).map((t) => `<button class="tdc-chip ghost" data-act="tdcHouse" data-v="${esc(t.id)}">${esc(t.icon)} ${esc(t.title)}</button>`).join('')}</div>`
    : `<div class="tdc-pre">${TD.PRESETS.filter((p) => !TD.chores().some((x) => x.title === p.title)).map((p) => `<button class="tdc-chip ghost" data-act="tdcPreset" data-v="${TD.PRESETS.indexOf(p)}">${esc(p.icon)} ${esc(p.title)}</button>`).join('')}</div>`;
  const whoLbl = c.mode === 'rep' ? (c.who.length > 1 ? 'På skift' : 'Hvem') : 'Hvem';
  const composer = `<section class="card tdc">
    <div class="tdc-top"><small class="tdc-k">Ny to do</small></div>
    <div class="tdc-in"><span class="tdc-ic">${esc(c.mode === 'rep' ? c.icon : '📝')}</span><input type="text" data-tdctitle value="${esc(c.t)}" placeholder="${c.mode === 'rep' ? 'Fx Tømme opvaskemaskine' : 'Fx Ring til tandlægen'}" autocomplete="off" enterkeyhint="done" aria-label="Hvad skal gøres"><button class="tdc-add" data-act="tdcAdd"${c.t.trim() ? '' : ' disabled'}>Tilføj</button></div>
    ${presets}
    ${c.mode === 'rep' ? rep : once}
    <div class="tdc-row"><span class="tdc-l">${whoLbl}</span><div class="tdc-chips">${whoChips}${chip('tdcWho', '', !c.who.length, 'Alle')}</div></div>
  </section>`;
  // Enkeltstående: grupperet efter hvornår
  const items = rows.filter((r) => r.kind === 'item');
  const repIds = new Set(TD.repItems().map((i) => i.id));
  const wEnd = addDays(TD.monday(today), 7);
  const grp = [['Forsinket', (r) => r.late], ['I dag', (r) => !r.late && r.due && sameDay(r.due, today)], ['Denne uge', (r) => !r.late && r.due && r.due > today && r.due < wEnd], ['Senere', (r) => !r.late && r.due && r.due >= wEnd], ['Uden dato', (r) => !r.due]];
  const sw = (kind, id, html) => `<div class="tdh-sw${ui.tdSw === kind + ':' + id ? ' open' : ''}" data-swk="${kind}" data-swid="${esc(id)}"><span class="tdh-swed" aria-hidden="true">Ret</span><button class="tdh-swdel" data-act="tdSwDel" data-k="${kind}" data-id="${esc(id)}" tabindex="-1">Slet</button>${html}</div>`;
  const iRow = (r) => { const ed = ui.tdEdit === r.key; return sw('item', r.id, `<div class="tdh-r${r.late ? ' late' : ''}${ed ? ' ed' : ''}">${tdCheck(false, `data-act="todoItem" data-id="${esc(r.id)}"`, 'Udført: ' + r.title)}<button class="tdh-m" data-act="${repIds.has(r.id) ? 'tdREdit' : 'tdEdit'}" data-${repIds.has(r.id) ? 'v' : 'k'}="${esc(repIds.has(r.id) ? r.id : r.key)}"><b>${repIds.has(r.id) ? '🔁 ' : ''}${esc(r.title)}</b>${r.due ? `<small>${esc(when2(r))}</small>` : ''}</button>${tdAv(r.who)}
    ${ed ? `<div class="tdh-ed"><input type="text" value="${esc(r.title)}" data-tdf="title" data-kind="item" data-id="${esc(r.id)}" aria-label="Tekst"><input type="date" value="${r.due ? TD.iso(r.due) : ''}" data-tdf="due" data-kind="item" data-id="${esc(r.id)}" aria-label="Hvornår">${tdWhoPick('item', r.id, r.who)}<button class="tdh-del" data-act="todoRm" data-id="${esc(r.id)}">Slet</button><button class="tdh-ok" data-act="tdEdit" data-k="">Færdig</button></div>` : ''}</div>`); };
  const oneList = items.length ? grp.map(([l, f]) => { const xs = items.filter(f); return xs.length ? `<div class="tdh-g"><div class="tdh-gh${l === 'Forsinket' ? ' late' : ''}">${l}<span>${xs.length}</span></div>${xs.map(iRow).join('')}</div>` : ''; }).join('') : '<div class="tdh-none">Ingen enkeltstående to do</div>';
  // Gentagne: faste pligter (og husets opgaver)
  const everyL = (e) => (TD.EVERY.find(([v]) => v === e) || [, ''])[1];
  const cRow = (ch) => { const ed = ui.tdChEdit === ch.id; const occ = TD.occurrence(ch, today); const nowWho = occ ? TD.whoFor(ch, occ) : ''; const ppl = (ch.people || []).filter(Boolean); const wkc = ['week', '2weeks', '3weeks'].includes(ch.every);
    const sub = [everyL(ch.every) + (wkc ? ` · senest ${DAYS[ch.day ?? 6]}` : ''), ppl.length > 1 ? 'på skift' : ''].filter(Boolean).join(' · ');
    return sw('chore', ch.id, `<div class="tdh-r rep${ed ? ' ed' : ''}"><span class="tdh-ic">${esc(ch.icon || '✅')}</span><button class="tdh-m" data-act="tdChEdit" data-v="${esc(ch.id)}"><b>${esc(ch.title)}</b><small>${esc(sub)}</small></button>${nowWho ? tdAv(nowWho) : ppl.length ? tdAv(ppl) : ''}
    ${ed ? `<div class="tdh-ed col"><input type="text" value="${esc(ch.title)}" data-tdch="title" data-id="${esc(ch.id)}" aria-label="Tekst">
      <div class="tdc-chips">${TD.EVERY.map(([v, l]) => chip('tdChSet', v, ch.every === v, l, ` data-id="${esc(ch.id)}" data-k="every"`)).join('')}</div>
      ${wkc ? `<div class="tdc-chips">${[1, 2, 3, 4, 5, 6, 0].map((d) => chip('tdChSet', d, +(ch.day ?? 6) === d, cap(DAYS[d]).slice(0, 3), ` data-id="${esc(ch.id)}" data-k="day"`)).join('')}</div>` : ''}
      <div class="tdc-chips">${members().map((m) => { const on = ppl.includes(m.id); return `<button class="tdc-who${on ? ' on' : ''}" data-act="tdChWho" data-id="${esc(ch.id)}" data-v="${esc(m.id)}" aria-pressed="${on}" style="--c:${esc(m.color)}"><i>${esc(initials(m.name))}</i>${esc(m.name)}${on && ppl.length > 1 ? `<em>${ppl.indexOf(m.id) + 1}</em>` : ''}</button>`; }).join('')}</div>
      <div class="tdh-btns"><button class="tdh-del${ui.tdChRm === ch.id ? ' ask' : ''}" data-act="tdChRm" data-id="${esc(ch.id)}">${ui.tdChRm === ch.id ? 'Slet – sikker?' : 'Slet'}</button><button class="tdh-ok" data-act="tdChEdit" data-v="">Færdig</button></div></div>` : ''}</div>`); };
  const house = rows.filter((r) => r.kind === 'house' && r.act);
  const hRow = (r) => { const ed = ui.tdHEdit === r.id; const H = (settings.house || {})[r.id] || {}; const wl = TD.whoList(r.who);
    return sw('house', r.id, `<div class="tdh-r rep${ed ? ' ed' : ''}">${tdCheck(false, `data-act="houseDone" data-id="${esc(r.id)}"`, 'Udført: ' + r.title)}<button class="tdh-m" data-act="tdHEdit" data-v="${esc(r.id)}"><b>${esc(r.icon)} ${esc(r.title)}</b><small>${esc(r.freq)}${r.due ? ' · ' + esc(when2(r)) : ''}</small></button>${tdAv(r.who)}
    ${ed ? `<div class="tdh-ed col"><input type="text" value="${esc(r.title)}" data-tdhs="title" data-id="${esc(r.id)}" aria-label="Tekst">
      <div class="tdc-chips">${TDC_FREQ.filter(([v]) => tdcLong(v) || v === 'month' || v === 'week' || v === '2weeks').map(([v, l]) => { const hv = v === 'week' ? 'w1' : v === '2weeks' ? 'w2' : v === 'month' ? 'm1' : v; return chip('tdHSet', hv, (H.every || r.every) === hv, l, ` data-id="${esc(r.id)}" data-k="every"`); }).join('')}</div>
      <div class="tdc-row"><span class="tdc-l">Næste gang</span><input type="date" value="${esc(H.nextAt || '')}" data-tdhs="nextAt" data-id="${esc(r.id)}" aria-label="Næste gang"></div>
      <div class="tdc-chips">${members().map((m) => { const on = wl.includes(m.id); return `<button class="tdc-who${on ? ' on' : ''}" data-act="tdHWho" data-id="${esc(r.id)}" data-v="${esc(m.id)}" aria-pressed="${on}" style="--c:${esc(m.color)}"><i>${esc(initials(m.name))}</i>${esc(m.name)}</button>`; }).join('')}</div>
      <div class="tdh-btns"><button class="tdh-del${ui.tdHRm === r.id ? ' ask' : ''}" data-act="tdHRm" data-id="${esc(r.id)}">${ui.tdHRm === r.id ? 'Fjern – sikker?' : 'Fjern'}</button><button class="tdh-ok" data-act="tdHEdit" data-v="">Færdig</button></div></div>` : ''}</div>`); };
  const reps = TD.repItems().filter((i) => TD.forWho(i.who, who)).sort((a, b) => String(a.due).localeCompare(String(b.due)));
  const rRow = (it) => { const ed = ui.tdREdit === it.id; const d = TD.fromIso(it.due); const late = d < today; const now = !late && sameDay(d, today);
    return sw('item', it.id, `<div class="tdh-r rep${late ? ' late' : ''}${ed ? ' ed' : ''}"><span class="tdh-ic">${esc(it.icon || '🔁')}</span><button class="tdh-m" data-act="tdREdit" data-v="${esc(it.id)}"><b>${esc(it.title)}</b><small>${esc(HS2.freqLabel(it.rep))} · ${late ? 'skulle være gjort ' : now ? 'i dag · ' : 'næste '}${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() !== today.getFullYear() ? ' ' + d.getFullYear() : ''}</small></button>${tdAv(it.who)}
    ${ed ? `<div class="tdh-ed col"><input type="text" value="${esc(it.title)}" data-tdf="title" data-kind="item" data-id="${esc(it.id)}" aria-label="Tekst">
      <div class="tdc-chips">${TD.REP.map(([v, l]) => chip('tdRSet', v, it.rep === v, l, ` data-id="${esc(it.id)}"`)).join('')}</div>
      <div class="tdc-row"><span class="tdc-l">Næste gang</span><input type="date" value="${esc(it.due)}" data-tdf="due" data-kind="item" data-id="${esc(it.id)}" aria-label="Næste gang"></div>
      ${tdWhoPick('item', it.id, it.who)}
      <div class="tdh-btns"><button class="tdh-del" data-act="todoRm" data-id="${esc(it.id)}">Slet</button><button class="tdh-ok" data-act="tdREdit" data-v="">Færdig</button></div></div>` : ''}</div>`); };
  const repList = (TD.chores().length || reps.length ? TD.chores().map(cRow).join('') + reps.map(rRow).join('') : '<div class="tdh-none">Ingen gentagne to do</div>') + (house.length ? `<div class="tdh-gh">Huset<span>${house.length}</span></div>${house.map(hRow).join('')}` : '');
  const undo = ui.houseUndo ? `<button class="linkbtn" data-act="houseUndo" data-id="${esc(ui.houseUndo)}">Fortryd</button>` : '';
  const tabs = `<div class="ts-tabsbar"><div class="seg tdc-seg"><button class="${c.mode === 'once' ? 'on' : ''}" data-act="tdcMode" data-v="once">Én gang</button><button class="${c.mode === 'rep' ? 'on' : ''}" data-act="tdcMode" data-v="rep">Gentages</button></div></div>`;
  return `<div class="tdh">${tabs}${composer}<div class="tdh-cols"><section class="card tdh-col"><div class="tdh-k">Enkeltstående<span>${items.length}</span>${undo}</div>${oneList}</section><section class="card tdh-col"><div class="tdh-k">Gentagne<span>${TD.chores().length + reps.length}</span></div>${repList}</section></div>${archive}${weekCard}</div>`;
}
// Husets kalender: vedligehold, der skal gøres nu (forsinkede bliver hængende) – og hvad der kommer
const hsWhen = (x) => { const d = x.s.end; if (x.s.late) return `⚠️ ${x.s.daysLate < 7 ? x.s.daysLate + ' dage' : Math.round(x.s.daysLate / 7) + ' uger'} over tid`; return `Senest ${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`; };
function houseRow(x) {
  return `<div class="tdrow house${x.s.late ? ' late carried' : ''}">${tdCheck(false, `data-act="houseDone" data-id="${esc(x.t.id)}"`, 'Udført: ' + HS2.nameOf(x.t))}<span class="tdico">${esc(x.t.icon)}</span>
    <span class="tdtx"><b>${esc(HS2.nameOf(x.t))}</b><small>${esc(hsWhen(x))} · ${esc(HS2.freqLabel(x.t.every).toLowerCase())}</small></span>${tdAv(x.t.who)}</div>`;
}
function houseCard(who) {
  const ch = HS2.chosen(); if (!ch.length) return `<section class="card"><b>🏡 Huset</b><div class="empty">Vælg opgaver under Indstillinger → To do.</div></section>`;
  const cur = HS2.current(who); const up = HS2.upcoming(60, who);
  const undo = ui.houseUndo ? `<button class="linkbtn" data-act="houseUndo" data-id="${esc(ui.houseUndo)}">Fortryd</button>` : '';
  return `<section class="card"><div class="sechead2"><b>🏡 Huset</b>${undo}</div>${cur.length ? `<div class="tdlist">${cur.map(houseRow).join('')}</div>` : '<div class="empty">Intet at gøre lige nu ✓</div>'}
    ${up.length ? `<details class="mx-fold"><summary>Kommende (${up.length})</summary><div class="hk-up">${up.map((x) => `<div class="hk-upr"><span>${esc(x.t.icon)} ${esc(x.t.title)}</span><small>${(x.s.show || x.s.due).getDate()}. ${MONTHS[(x.s.show || x.s.due).getMonth()].slice(0, 3)}</small>${tdAv(x.t.who)}</div>`).join('')}</div></details>` : ''}</section>`;
}
// Indstillinger: bruttolisten – vælg opgaver, frekvens (anbefalet er markeret) og ansvarlig
function houseSettings() {
  const H = settings.house || {}; const ms = members(); const f = ui.houseCat || 'inde';
  const tabs = `<div class="choices">${Object.entries(HS2.CATS).map(([k, [ic, l]]) => { const n = HS2.catalog().filter((t) => t.cat === k && (H[t.id] || {}).on).length; return `<button class="pill" data-act="houseCat" data-v="${k}" aria-pressed="${f === k}">${ic} ${esc(l)}${n ? ` · ${n}` : ''}</button>`; }).join('')}</div>`;
  const row = (t) => { const c = H[t.id] || {}; const on = !!c.on; const ev = c.every || t.every;
    const months = t.win ? ' · ' + t.win.map((m) => MONTHS[m - 1].slice(0, 3)).join(', ') : '';
    return `<div class="hk-set${on ? ' on' : ''}"><button class="tdchk${on ? ' on' : ''}" data-act="houseOn" data-id="${t.id}" aria-pressed="${on}" aria-label="${on ? 'Fravælg' : 'Vælg'} ${esc(t.title)}">${on ? '✓' : ''}</button>
      <span class="hk-st">${on ? `<input type="text" class="hk-name" value="${esc(c.title || t.title)}" placeholder="${esc(t.title)}" data-house="${t.id}" data-k="title" aria-label="Tekst">` : `<b>${esc(t.icon)} ${esc(t.title)}</b>`}<small>${t.own ? 'Egen opgave' : `Anbefalet: ${esc(HS2.freqLabel(t.every).toLowerCase())}${esc(months)}`}${on && c.last ? ` · sidst ${esc(tdDate(TD.fromIso(c.last)))}` : ''}</small></span>
      ${on ? `<select data-house="${t.id}" data-k="every" aria-label="Hvor ofte">${HS2.FREQ.map(([v, l]) => `<option value="${v}"${ev === v ? ' selected' : ''}>${l}${v === t.every ? ' ★' : ''}</option>`).join('')}</select>
      ${tdWhoPick('house', t.id, c.who)}` : ''}${t.own ? `<button class="tddel" data-act="houseRm" data-id="${esc(t.id)}" aria-label="Slet ${esc(t.title)}">×</button>` : ''}</div>`; };
  const addForm = `<form class="hk-add" data-houseadd data-cat="${f}"><input type="text" name="t" placeholder="Ny opgave" aria-label="Ny opgave" autocomplete="off" enterkeyhint="done"><select name="e" aria-label="Hvor ofte">${HS2.FREQ.map(([v, l]) => `<option value="${v}"${v === 'm12' ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="btn primary" aria-label="Tilføj">+</button></form>`;
  return `<section class="card wide"><div class="sechead2"><b>🏡 Husets kalender</b><span class="small muted">${HS2.chosen().length} valgt</span></div>${tabs}<div class="hk-list">${HS2.catalog().filter((t) => t.cat === f).sort((a, b) => !!b.own - !!a.own).map(row).join('')}</div>${addForm}</section>`;
}
// Turnussens rækkefølge: nummereret liste med pile, og hvem der har den nu og næste gang
function tdNextWho(c) {
  const t = startOfDay(new Date()); const cur = TD.occurrence(c, t);
  for (let i = cur ? 1 : 0; i < 400; i++) { const d = addDays(t, i); const o = TD.occurrence(c, d); if (o && (!cur || o.key !== cur.key)) return { who: TD.whoFor(c, o), occ: o, cur: cur ? TD.whoFor(c, cur) : '' }; }
  return { who: '', cur: cur ? TD.whoFor(c, cur) : '' };
}
function tdOrder(c) {
  const ppl = c.people || []; if (!ppl.length) return '';
  const nx = tdNextWho(c); const period = c.every === 'day' ? 'dag' : c.every === 'month' ? 'måned' : 'gang';
  return `<div class="tdord">${ppl.map((id, i) => { const m = memberOf(id) || { name: '?' };
    const tag = nx.cur === id ? '<em class="now">Har den nu</em>' : nx.who === id ? `<em>Næste ${period}</em>` : '';
    return `<div class="tdord-r${nx.cur === id ? ' now' : ''}"><span class="tdord-n">${i + 1}</span>${tdAv(id)}<span class="tdord-x"><b>${esc(m.name)}</b>${tag}</span>
      <button class="fobtn" data-act="choreNow" data-id="${esc(c.id)}" data-m="${esc(id)}" aria-label="${esc(m.name)} har den nu" ${nx.cur === id ? 'disabled' : ''}>▶</button>
      <button class="fobtn" data-act="chorePos" data-id="${esc(c.id)}" data-m="${esc(id)}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Flyt ${esc(m.name)} op">${svg('up', 18)}</button>
      <button class="fobtn" data-act="chorePos" data-id="${esc(c.id)}" data-m="${esc(id)}" data-d="1" ${i === ppl.length - 1 ? 'disabled' : ''} aria-label="Flyt ${esc(m.name)} ned">${svg('down', 18)}</button>
      <button class="fobtn" data-act="chorePerson" data-id="${esc(c.id)}" data-m="${esc(id)}" aria-label="Fjern ${esc(m.name)}">×</button></div>`; }).join('')}</div>`;
}
function todoSettings() {
  const ms = members();
  const pre = `<div class="choices">${TD.PRESETS.map((p, i) => `<button class="pill" data-act="choreAdd" data-i="${i}">+ ${p.icon} ${esc(p.title)}</button>`).join('')}<button class="pill" data-act="choreAdd" data-i="">+ Egen pligt</button></div>`;
  const one = (c) => {
    const dayChip = (d) => `<button class="pill sm" data-act="choreDay" data-id="${esc(c.id)}" data-d="${d}" aria-pressed="${!c.days || !c.days.length || c.days.includes(d)}">${DAYS[d]}</button>`;
    const order = [1, 2, 3, 4, 5, 6, 0];
    const when = c.every === 'day' ? `<div class="choices">${order.map(dayChip).join('')}</div>`
      : c.every === 'month' ? '' : `<span class="wseg">${[['on', 'På dagen'], ['by', 'Senest']].map(([v, l]) => `<button data-act="choreAt" data-id="${esc(c.id)}" data-v="${v}" aria-pressed="${(c.at || 'by') === v}"><span>${l}</span></button>`).join('')}</span><label class="inl"><select data-chore="${esc(c.id)}" data-k="day" aria-label="Dag">${order.map((d) => `<option value="${d}"${(c.day ?? 6) === d ? ' selected' : ''}>${DAYS_LONG[d]}</option>`).join('')}</select></label>`;
    const mode = c.every === 'day' ? `<div class="wseg">${[['turnus', 'På skift'], ['fast', 'Fast pr. ugedag']].map(([v, l]) => `<button data-act="choreMode" data-id="${esc(c.id)}" data-v="${v}" aria-pressed="${(c.mode || 'turnus') === v}"><span>${l}</span></button>`).join('')}</div>` : '';
    const carry = `<label class="check small tdcarry"><input type="checkbox" data-chorecarry="${esc(c.id)}"${c.carry ? ' checked' : ''}>Flyt til næste dag, hvis den ikke er klaret</label>`;
    const fast = c.every === 'day' && c.mode === 'fast';
    const who = fast ? `<div class="tdplan">${order.filter((d) => !c.days || !c.days.length || c.days.includes(d)).map((d) => `<label class="f">${DAYS_LONG[d]}<select data-chore="${esc(c.id)}" data-k="plan" data-wd="${d}"><option value="">–</option>${ms.map((m) => `<option value="${esc(m.id)}"${(c.plan || {})[d] === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`).join('')}</div>`
      : `<div class="choices">${ms.filter((m) => !(c.people || []).includes(m.id)).map((m) => `<button class="pill sm" data-act="chorePerson" data-id="${esc(c.id)}" data-m="${esc(m.id)}">+ ${esc(m.name)}</button>`).join('')}</div>${tdOrder(c)}`;
    // Lukket: én linje med det vigtigste. Åben: redigering
    const everyL = (TD.EVERY.find(([v]) => v === c.every) || [, ''])[1];
    const whenL = c.every === 'day' ? (c.days && c.days.length && c.days.length < 7 ? order.filter((d) => c.days.includes(d)).map((d) => DAYS[d]).join(' ') : '') : c.every === 'month' ? '' : `${c.at === 'on' ? '' : 'senest '}${DAYS_LONG[c.day ?? 6]}`;
    const ppl = fast ? 'Fast pr. ugedag' : (c.people || []).map((id) => (ms.find((m) => m.id === id) || {}).name).filter(Boolean).join(' → ');
    if (ui.tdOpen !== c.id) return `<button class="tds-row" data-act="tdsOpen" data-id="${esc(c.id)}"><span class="tds-ico">${esc(c.icon || '✅')}</span><span class="tds-t"><b>${esc(c.title || 'Ny pligt')}</b><small>${esc([everyL, whenL].filter(Boolean).join(' · '))}${ppl ? ' · ' + esc(ppl) : ''}${c.carry ? ' · flyttes' : ''}</small></span><span class="tds-who">${tdAv(TD.whoFor(c, TD.occurrence(c, new Date()) || { key: '', due: new Date(), n: 0 }) || '')}</span><span class="tds-chev">›</span></button>`;
    return `<section class="tds-open"><button class="tds-close" data-act="tdsOpen" data-id="" aria-label="Luk">‹ Faste pligter</button><div class="tdset-h"><input class="tdicon" type="text" data-chore="${esc(c.id)}" data-k="icon" value="${esc(c.icon || '')}" aria-label="Ikon" maxlength="4"><input type="text" data-chore="${esc(c.id)}" data-k="title" value="${esc(c.title)}" placeholder="Navn" aria-label="Navn"><button class="btn" data-act="choreRm" data-id="${esc(c.id)}" aria-label="Fjern ${esc(c.title)}">Fjern</button></div>
      <div class="row"><select data-chore="${esc(c.id)}" data-k="every" aria-label="Hvor ofte">${TD.EVERY.map(([v, l]) => `<option value="${v}"${c.every === v ? ' selected' : ''}>${l}</option>`).join('')}</select>${mode}</div>
      ${when}${carry}${ms.length ? who : '<span class="small muted">Tilføj familiemedlemmer under Familie</span>'}</section>`;
  };
  if (ui.tdOpen && TD.chores().some((c) => c.id === ui.tdOpen)) return `<section class="card wide tds">${one(TD.chores().find((c) => c.id === ui.tdOpen))}</section>`;
  return `<section class="card wide tds"><b>Faste pligter</b><div class="tds-list">${TD.chores().map(one).join('') || '<span class="muted small">Ingen faste pligter endnu</span>'}</div><details class="mx-fold"><summary>+ Tilføj pligt</summary>${pre}</details></section>`;
}
// Klubnavne deles kun mellem ord: er et ord for langt, bliver skriften mindre – og ellers bruges forkortelsen (aldrig halve navne)
function spFitNames() {
  document.querySelectorAll('.sp-t b').forEach((b) => {
    const over = () => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1;
    if (!over()) return; b.style.fontSize = '13px';
    if (over() && b.dataset.abbr) { b.style.fontSize = ''; b.textContent = b.dataset.abbr; }
  });
}
// ---------- Sport-siden: dagens kampe i alle fulgte sportsgrene, og detaljer om den enkelte kamp ----------
let spRefs = [];
// Faste numre pr. kamp/aftale (samme kamp får samme nummer ved hver tegning, så uændrede kort ikke tegnes om)
const refIdx = (arr, map, key, it) => { let i = map.get(key); if (i === undefined) { i = arr.length; arr.push(it); map.set(key, i); } else arr[i] = it; return i; };
const spMap = new Map();
const spRef = (it) => { const k = [it.id, it.lg, it.sp, it.title, it.name, it.date && +new Date(it.date)].join('|'); const key = k.replace(/\|/g, '') ? k : JSON.stringify(it).slice(0, 300); return `data-act="spOpen" data-i="${refIdx(spRefs, spMap, key, it)}" role="button" tabindex="0"`; };
const spDay = () => addDays(startOfDay(new Date()), ui.spOff || 0);
const dayWord = (day) => { const t = startOfDay(new Date()); return sameDay(day, t) ? 'I dag' : sameDay(day, addDays(t, 1)) ? 'I morgen' : sameDay(day, addDays(t, -1)) ? 'I går' : cap(DAYS_LONG[day.getDay()]); };
function spLoad(day = spDay(), force = false) {
  if (!hasProxy() || !svcUsed('fodbold')) return;
  SP.followed().forEach((sp) => { const before = (SP.dayData(sp.id, day) || {}).at;
    SP.loadDay(sp, day, force).then((c) => { if (c && c.at !== before && ui.page === 'sport') softRender(); spModalRefresh(); }); });
}
const spLogo = (t) => (t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : `<i class="sp-ab">${esc(t.abbr || t.name.slice(0, 3).toUpperCase())}</i>`);
const flag = (u) => (u ? `<img class="sp-flag" src="${esc(u)}" alt="" loading="lazy">` : '<i class="sp-flag"></i>');
// ESPN's statustekster på dansk (fx "5:21 - 3rd" → "5:21 · 3.", "Halftime" → "Pause")
const liveDa = (t) => String(t || '').replace(/in progress/i, 'I gang').replace(/half ?time/i, 'Pause').replace(/end of (\d)(st|nd|rd|th)/i, 'Efter $1.').replace(/(\d)(st|nd|rd|th)( quarter| period)?/gi, '$1.').replace(/\s-\s/, ' · ').replace(/round (\d)/i, 'Runde $1').replace(/overtime|\bOT\b/i, 'Forl.').replace(/final/i, 'Slut').replace(/delayed/i, 'Forsinket').replace(/suspended/i, 'Afbrudt');
function spWhen(it) {
  if (it.kind === 'fb' && FB.pending(it.m)) return '<span class="sp-when">Afventer</span>';
  const x = it.m || it;
  if (x.state === 'in') return `<span class="sp-when live">● ${esc(x.clock && !x.kind ? x.clock : liveDa(x.detail) || x.clock || 'Live')}</span>`;
  if (x.state === 'post') return `<span class="sp-when">Slut</span>`;
  return `<span class="sp-when time">${hhmm(x.date)}</span>`;
}
// Holdsport (fodbold, NBA, NFL, NHL): holdene under hinanden med resultatet ud for – samme opbygning som tennis
function spTeamRow(it, favId = '') {
  const m = it.m || it;
  const pre = m.state === 'pre' || (it.kind === 'fb' && FB.pending(m));
  const line = (t, o) => `<div class="tm-l${!pre && t.win ? ' win' : ''}${t.id && t.id === favId ? ' mine' : ''}">${spLogo(t)}<b data-abbr="${esc(t.abbr || '')}">${esc(t.name)}</b>${pre ? '' : `<span class="tm-s">${esc(t.score)}</span>`}</div>`;
  const mine = favId && (m.home.id === favId || m.away.id === favId);
  return `<div class="sp-row ${m.state}${mine ? ' has-mine' : ''}" ${spRef(it)}>${spWhen(it)}<div class="tm-ls">${line(m.home)}${line(m.away)}</div></div>`;
}
// Stor resultattavle til "Live nu"
function spLiveTile(it, key) {
  if (it.p1) { const p = (a, o) => `<div class="lv-l${a.win ? ' win' : ''}">${flag(a.flag)}<b>${esc(a.name)}</b><span class="lv-sets">${setCells(a, o)}</span></div>`;
    return `<div class="lv k-${key}" ${spRef(it)}><div class="lv-top"><span class="lv-dot"></span><span>${esc(liveDa(it.detail) || 'I gang')}</span><em>${esc(it.tour || '')}</em></div>${p(it.p1, it.p2)}${p(it.p2, it.p1)}</div>`; }
  const m = it.m || it;
  const side = (t) => `<div class="lv-team">${spLogo(t)}<b data-abbr="${esc(t.abbr || '')}">${esc(t.name)}</b></div>`;
  return `<div class="lv k-${key}${spIsFav(m) ? ' mine' : ''}" ${spRef(it)}><div class="lv-top"><span class="lv-dot"></span>${spIsFav(m) ? '<span class="lv-mine">★ Jeres hold</span>' : ''}<span>${esc(m.clock && it.kind === 'fb' ? m.clock : liveDa(m.detail) || m.clock || 'Live')}</span><em>${esc(m.comp || '')}</em></div>
    <div class="lv-mid">${side(m.home)}<div class="lv-score"><b class="${m.home.win ? 'won' : ''}">${esc(m.home.score)}</b><i>–</i><b class="${m.away.win ? 'won' : ''}">${esc(m.away.score)}</b></div>${side(m.away)}</div></div>`;
}
const setCells = (p, o) => p.sets.map((s, i) => `<i class="${s.w ? 'won' : ''}">${esc(s.v)}${s.tb != null && o.sets[i] && !s.w ? `<sup>${esc(s.tb)}</sup>` : ''}</i>`).join('');
function spTennisRow(it) {
  const p = (a, b) => `<div class="tn-p${a.win ? ' win' : ''}">${flag(a.flag)}<b>${esc(a.name)}</b>${a.rank ? `<small>${a.rank}</small>` : ''}<span class="tn-sets">${setCells(a, b)}</span></div>`;
  return `<div class="sp-tn ${it.state}" ${spRef(it)}>${spWhen(it)}<div class="tn-ps">${p(it.p1, it.p2)}${p(it.p2, it.p1)}</div>${it.round ? `<span class="tn-rd">${esc(it.round)}</span>` : ''}</div>`;
}
function spGolfRows(it, n) {
  return `<div class="gf-rows">${it.rows.slice(0, n).map((r) => `<div class="gf-row"><span class="gf-pos">${esc(r.pos)}</span>${flag(r.flag)}<b>${esc(r.name)}</b><span class="gf-sc ${/^-/.test(r.score) ? 'under' : ''}">${esc(r.score)}</span><small>${r.thru && r.thru < 18 && it.state === 'in' ? `${r.thru} huller` : esc(r.today)}</small></div>`).join('')}</div>`;
}
function spF1Row(it) {
  const r = SP.f1Result(it);
  if (it.state === 'post' && !r) SP.loadF1Result(it).then((x) => { if (x && x.rows.length && ui.page === 'sport') softRender(); });
  const pod = r && r.rows.length ? `<span class="f1-pod">${r.rows.slice(0, 3).map((x, i) => `<i class="p${i + 1}">${esc(x.code || x.name.split(' ').pop())}</i>`).join('')}</span>` : '';
  return `<div class="sp-f1 ${it.state}" ${spRef(it)}>${spWhen(it)}<b>${esc(it.label)}</b>${pod}</div>`;
}
const SP_COL = { fb: '#2E9D5B', tennis: '#B79B00', golf: '#1F7A45', f1: '#E10600', nba: '#E46A1C', nfl: '#3D63C9', nhl: '#5E6B7A' };
const SP_NAME = { fb: 'Fodbold', tennis: 'Tennis', golf: 'Golf', f1: 'Formel 1', nba: 'NBA', nfl: 'NFL', nhl: 'NHL' };
const SP_ICO = { fb: '⚽', tennis: '🎾', golf: '⛳', f1: '🏎️', nba: '🏀', nfl: '🏈', nhl: '🏒' };
const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const spColKey = (k) => (/^fb/.test(k) ? 'fb' : /^(atp|wta)$/.test(k) ? 'tennis' : k);
function spCard(ico, title, sub, body, live, key = '') {
  return `<section class="card sp-card k-${key}${live ? ' has-live' : ''}" style="--sc:${SP_COL[spColKey(key)] || 'var(--accent)'}"><div class="sp-h"><span class="sp-ico">${ico}</span><b>${esc(title)}</b>${live ? '<span class="sp-livetag">Live</span>' : ''}${sub ? `<small>${esc(sub)}</small>` : ''}</div>${body}</section>`;
}
// Kampprogram: alle fastlagte kampe frem i tiden for jeres hold (hele sæsonen, så langt kampene er fastlagt), måned for måned
function spProgram() {
  const fb = settings.football || {}; const ids = (fb.teams || []).map((t) => t.id);
  if (!FB.state.at) return '<div class="sp-cgw sp-allw"><div class="empty">Henter …</div></div>';
  const ms = FB.state.matches.filter((m) => (m.state === 'pre' && !FB.pending(m)) || m.state === 'in').filter((m) => ids.includes(m.home.id) || ids.includes(m.away.id)).sort((a, b) => a.date - b.date);
  if (!ms.length) return '<div class="sp-cgw sp-allw"><div class="empty">Ingen fastlagte kampe endnu</div></div>';
  const by = new Map(); ms.forEach((m) => { const k = m.date.getFullYear() * 12 + m.date.getMonth(); if (!by.has(k)) by.set(k, []); by.get(k).push(m); });
  const fav = (m) => (ids.includes(m.home.id) ? m.home.id : ids.includes(m.away.id) ? m.away.id : '');
  return `<div class="sp-prog">${[...by.values()].map((xs) => `<section class="card sp-pmon"><div class="sp-sec">${cap(MONTHS[xs[0].date.getMonth()])} ${xs[0].date.getFullYear()}<small>${xs.length} ${xs.length === 1 ? 'kamp' : 'kampe'}</small></div>
    <div class="sp-plist">${xs.map((m) => `<div class="sp-prow"><div class="sp-pd"><b>${m.date.getDate()}.</b><span>${esc(cap(DAYS[m.date.getDay()]))}</span></div><div class="sp-pm"><small>${esc(m.comp || '')}</small>${spTeamRow({ kind: 'fb', m }, fav(m))}</div></div>`).join('')}</div></section>`).join('')}</div>`;
}
function spComps() {
  const fb = settings.football || {}; const out = [];
  // Alle valgte ligaer – både dem, man følger helt, og dem, man har valgt hold i
  const lgs = [...new Set([...(fb.leagues || []), ...(fb.follow || []), ...(fb.teams || []).map((t) => t.lg)])].filter((lg) => lg && lg !== 'nat' && FB.LEAGUES.some((L) => L.id === lg));
  lgs.sort((a, b) => FB.LEAGUES.findIndex((L) => L.id === a) - FB.LEAGUES.findIndex((L) => L.id === b));
  lgs.forEach((lg) => out.push({ key: 'fb:' + lg, kind: 'fb', lg, name: (FB.LEAGUES.find((L) => L.id === lg) || {}).name || lg, ico: '⚽', col: 'fb' }));
  SP.followed().forEach((sp) => out.push({ key: sp.id, kind: sp.kind, sp, name: sp.kind === 'tennis' ? (sp.id === 'wta' ? 'Tennis damer' : 'Tennis herrer') : sp.kind === 'golf' ? 'Golf' : sp.kind === 'f1' ? 'Formel 1' : sp.id.toUpperCase(), ico: sp.ico, col: sp.kind === 'tennis' ? 'tennis' : sp.kind === 'golf' ? 'golf' : sp.id }));
  return out;
}
// Én turnering: dagens kampe (eller de næste) til venstre, stillingen til højre
function spCompView(c, day, cards, live, dnav = '') {
  const col = SP_COL[c.col] || 'var(--accent)';
  let games = cards.map((x) => x.html).join('');
  if (!games && c.kind === 'fb') {
    const ms = ((FB.state.leagues || {})[c.lg] || []).filter((m) => m.date >= day).slice(0, 10);
    const byDay = new Map(); ms.forEach((m) => { const k = ymd(m.date); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(m); });
    games = ms.length ? spCard('⚽', 'Næste kampe', '', `<div class="sp-list">${[...byDay.values()].map((xs) => `<div class="sp-dayhd">${cap(DAYS_LONG[xs[0].date.getDay()])} ${xs[0].date.getDate()}. ${MONTHS[xs[0].date.getMonth()]}</div>${xs.map((m) => spTeamRow({ kind: 'fb', m })).join('')}`).join('')}</div>`, false, c.col) : '';
  }
  if (!games) games = `<section class="card sp-card" style="--sc:${col}"><div class="empty">Ingen kampe denne dag</div></section>`;
  return `${live.length ? `<section class="sp-live"><div class="sp-lvrow">${live.map((x) => x.html).join('')}</div></section>` : ''}<div class="sp-comp${c.kind === 'tennis' ? ' one' : ''}"><div class="sp-cg"><div class="sp-cgw" style="--sc:${SP_COL[c.col] || 'var(--accent)'}">${dnav}${games}</div></div>${c.kind === 'tennis' ? '' : `<div class="sp-cs">${spStandings(c)}</div>`}</div>`;
}
// Fodboldliga: bladr mellem runderne (den kommende vises først), stillingen ved siden af
function spRoundView(c, live) {
  const rs = FB.roundsOf(c.lg); ui.spRd = ui.spRd || {};
  const now = new Date();
  if (!FB.monthLoaded(c.lg, now)) FB.loadMonths(c.lg, [addDays(now, -35), now, addDays(now, 35)]).then(() => { if (ui.page === 'sport') softRender(); });
  else { const liveNow = rs.some((rd) => rd.some((m) => m.state === 'in' || (m.state === 'pre' && Math.abs(m.date - now) < 15 * 60000))); FB.loadMonths(c.lg, [now], liveNow ? 60000 : 10 * 60000).then((n) => { if (n && ui.page === 'sport') softRender(); }); }
  if (!rs.length) return { label: c.name, cnav: '', body: `<div class="sp-comp"><div class="sp-cg"><section class="card sp-card"><div class="empty">Henter kampprogrammet …</div></section></div><div class="sp-cs">${spStandings(c)}</div></div>` };
  const cur = FB.currentRound(rs);
  // Valgt runde huskes ved sin første kamps tidspunkt (så den ikke flytter sig, når flere måneder hentes)
  const key = ui.spRd[c.lg]; let i = cur;
  if (key) { i = rs.findIndex((rd) => +rd[0].date >= key); if (i < 0) i = rs.length - 1; }
  const rd = rs[i];
  // Ved kanten af det hentede: hent måneden før/efter, så man kan bladre videre
  if (i === 0) { const d = addDays(rd[0].date, -20); if (!FB.monthLoaded(c.lg, d)) FB.loadMonths(c.lg, [d]).then((n) => { if (n && ui.page === 'sport') softRender(); }); }
  // Sidste hentede runde: kig op til fire måneder frem (fx vinterpausen i Superligaen), så alle fastlagte runder kan ses
  if (i === rs.length - 1) { const ds = [20, 50, 80, 110, 140].map((n) => addDays(rd[rd.length - 1].date, n)).filter((d) => !FB.monthLoaded(c.lg, d)); if (ds.length) FB.loadMonths(c.lg, ds).then((n) => { if (n && ui.page === 'sport') softRender(); }); }
  const a = rd[0].date; const b = rd[rd.length - 1].date;
  const range = sameDay(a, b) ? `${cap(DAYS_LONG[a.getDay()])} ${a.getDate()}. ${MONTHS[a.getMonth()]}` : a.getMonth() === b.getMonth() ? `${a.getDate()}.–${b.getDate()}. ${MONTHS[a.getMonth()]}` : `${a.getDate()}. ${MONTHS[a.getMonth()].slice(0, 3)} – ${b.getDate()}. ${MONTHS[b.getMonth()].slice(0, 3)}`;
  const tag = i === cur ? (rd.some((m) => m.state === 'in') ? 'Spilles nu' : rd.every((m) => m.state === 'post') ? 'Seneste runde' : 'Næste runde') : i < cur ? 'Tidligere runde' : 'Kommende runde';
  const nav = spCnav('spRound', `data-dir="-1" ${i <= 0 ? 'disabled' : ''}`, `data-dir="1" ${i >= rs.length - 1 ? 'disabled' : ''}`, range, tag, `data-act="spRound" data-dir="0"`, i === cur);
  const favIds = ((settings.football || {}).teams || []).filter((t) => t.lg === c.lg).map((t) => t.id);
  const byDay = new Map(); rd.forEach((m) => { const k = ymd(m.date); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(m); });
  byDay.forEach((xs) => xs.sort((a, b) => (spIsFav(b) ? 1 : 0) - (spIsFav(a) ? 1 : 0) || a.date - b.date));
  const list = [...byDay.values()].map((xs) => `<div class="sp-dayhd">${cap(DAYS_LONG[xs[0].date.getDay()])} ${xs[0].date.getDate()}. ${MONTHS[xs[0].date.getMonth()]}</div>${xs.map((m) => spTeamRow({ kind: 'fb', m }, favIds.includes(m.home.id) ? m.home.id : favIds.includes(m.away.id) ? m.away.id : '')).join('')}`).join('');
  const games = spCard('⚽', c.name, `${rd.length} kampe`, `<div class="sp-list">${list}</div>`, rd.some((m) => m.state === 'in'), c.key);
  return { label: c.name, cnav: nav, body: `${live.length ? `<section class="sp-live"><div class="sp-lvrow">${live.map((x) => x.html).join('')}</div></section>` : ''}<div class="sp-comp"><div class="sp-cg"><div class="sp-cgw" style="--sc:${SP_COL[c.col] || 'var(--accent)'}">${games}</div></div><div class="sp-cs">${spStandings(c)}</div></div>` };
}
function spStandings(c) {
  const col = SP_COL[c.col] || 'var(--accent)';
  const card = (title, body) => `<section class="card sp-card sp-stand" style="--sc:${col}"><div class="sp-h"><span class="sp-ico">${c.ico}</span><b>${esc(title)}</b></div><div class="sp-list st-scroll">${body}</div></section>`;
  const wait = (t) => card('Stilling', `<div class="empty">${t}</div>`);
  if (c.kind === 'fb') {
    const T = FB.tables[c.lg];
    // Den officielle stilling hentes igen hvert 10. minut; imens regnes kampene i gang med (live-stilling)
    { const at0 = T && T.at; FB.loadTable(c.lg).then(() => { const T2 = FB.tables[c.lg]; if (T2 && T2.at !== at0 && ui.page === 'sport') softRender(); }); }
    if (!T || !T.at) return wait('Henter stillingen …');
    if (!T.groups.length) return wait('Ingen stilling for turneringen.');
    const favIds = ((settings.football || {}).teams || []).filter((t) => t.lg === c.lg).map((t) => t.id);
    const n = (v) => (v === null || v === undefined ? '' : v);
    const hdr = '<div class="st-row st-h wide"><span>#</span><span></span><span>K</span><span>V</span><span>U</span><span>T</span><span>+/-</span><span>P</span></div>';
    const mv = (t) => (t.move > 0 ? `<i class="st-mv up">▲${t.move}</i>` : t.move < 0 ? `<i class="st-mv dn">▼${-t.move}</i>` : '');
    const row = (t) => `<div class="st-row wide${favIds.includes(t.id) ? ' st-fav' : ''}${t.note ? ' noted' : ''}${t.live ? ' is-live' : ''}"${t.note ? ` style="--nc:${esc(t.note.color)}"` : ''}><span class="st-rk">${n(t.rank)}</span><span class="st-tm">${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : ''}<b>${esc(t.name)}</b>${t.live ? `<span class="st-live ${t.live.res}${t.live.state === 'in' ? ' on' : ''}">${t.live.state === 'in' ? '<i class="lv-dot"></i>' : ''}${esc(t.live.score)}</span>` : ''}${mv(t)}</span><span>${n(t.gp)}</span><span>${n(t.w)}</span><span>${n(t.d)}</span><span>${n(t.l)}</span><span>${t.gd > 0 ? '+' : ''}${n(t.gd)}</span><span class="st-p">${n(t.pts)}</span></div>`;
    const notes = new Map(); T.groups.forEach((g) => g.rows.forEach((t) => { if (t.note && !notes.has(t.note.text)) notes.set(t.note.text, t.note.color); }));
    const LG = FB.liveGroups(c.lg); const isLive = LG.some((g) => g.live);
    return card(isLive ? 'Stilling · live' : 'Stilling', LG.map((g) => `${T.groups.length > 1 && g.name ? `<div class="sp-dayhd">${esc(g.name)}</div>` : ''}${hdr}${g.rows.map(row).join('')}`).join('') + (notes.size ? `<div class="st-legend">${[...notes].map(([t, k]) => `<span style="--nc:${esc(k)}"><i></i>${esc(t)}</span>`).join('')}</div>` : ''));
  }
  if (c.kind === 'team') {
    const S2 = SP.standingsOf(c.sp.id);
    if (!S2 || !S2.at) { if (!S2) SP.loadStandings(c.sp).then(() => { if (ui.page === 'sport') softRender(); }); return wait('Henter stillingen …'); }
    if (!S2.groups.length) return wait('Ingen stilling lige nu.');
    const pts = S2.groups.some((g) => g.rows.some((r) => r.pts));
    const hdr = `<div class="st-row st-h us"><span>#</span><span></span><span>V</span><span>T</span><span>${pts ? 'P' : '%'}</span></div>`;
    return card('Stilling', S2.groups.map((g) => `${g.name ? `<div class="sp-dayhd">${esc(g.name.replace(/Conference/, 'konference'))}</div>` : ''}${hdr}${g.rows.map((r, i) => `<div class="st-row us"><span class="st-rk">${i + 1}</span><span class="st-tm">${r.logo ? `<img src="${esc(r.logo)}" alt="" loading="lazy">` : ''}<b>${esc(r.name)}</b></span><span>${esc(r.w)}</span><span>${esc(r.l)}</span><span class="st-p">${esc(pts ? r.pts : r.pct)}</span></div>`).join('')}`).join(''));
  }
  if (c.kind === 'f1') {
    if (!SP.f1Standings.cache) { if (!ui.f1StLoading) { ui.f1StLoading = true; SP.f1Standings().then((x) => { SP.f1Standings.cache = x; if (ui.page === 'sport') softRender(); }).catch(() => { SP.f1Standings.cache = []; }).finally(() => { ui.f1StLoading = false; }); } return wait('Henter stillingen …'); }
    const rows = SP.f1Standings.cache;
    return card('Kørere', rows.length ? `<div class="st-row st-h f1s"><span>#</span><span>Kører</span><span>P</span></div>${rows.map((r) => `<div class="st-row f1s"><span class="st-rk">${esc(r.pos)}</span><span class="st-tm"><b>${esc(r.name)}</b><small>${esc(r.team)}</small></span><span class="st-p">${esc(r.pts)}</span></div>`).join('')}` : '<div class="empty">Ingen stilling endnu.</div>');
  }
  if (c.kind === 'golf') {
    const d = SP.dayData(c.sp.id, spDay()); const ev = d && d.items && d.items[0];
    return card(ev ? ev.name : 'Leaderboard', ev ? spGolfRows(ev, 60) : '<div class="empty">Ingen turnering denne dag.</div>');
  }
  return '';
}
// Kan runden ikke være der, sættes kampene på én linje (hjemme – ude), så hele runden kan ses uden at scrolle
// Kampe med et hold, I følger, står altid først
const spFavIds = () => new Set(((settings.football || {}).teams || []).map((t) => t.id));
const spIsFav = (m) => { const f = spFavIds(); const x = (m && (m.m || m)) || {}; return !!((x.home && f.has(x.home.id)) || (x.away && f.has(x.away.id))); };
// Favoritter: et kort pr. favorithold med kampen lige nu, næste kamp eller seneste resultat
function spTeamCards() {
  const teams = ((settings.football || {}).teams || []); if (!teams.length) return '';
  const now = Date.now(); const ms = (FB.state.matches || []);
  const cards = teams.map((t) => {
    const mine = ms.filter((m) => m.home.id === t.id || m.away.id === t.id);
    const live = mine.find((m) => m.state === 'in');
    const next = mine.find((m) => m.state === 'pre' && !FB.pending(m) && +m.date > now - 3 * 3600000);
    const last = mine.filter((m) => m.state === 'post').pop();
    const m = live || next || last; if (!m) return '';
    const home = m.home.id === t.id; const me = home ? m.home : m.away; const op = home ? m.away : m.home;
    const d = m.date; const when = sameDay(d, new Date()) ? 'I dag' : sameDay(d, addDays(new Date(), 1)) ? 'I morgen' : `${cap(DAYS[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`;
    const res = m.state !== 'pre' ? `<span class="ft-score">${esc(me.score)}<i>–</i>${esc(op.score)}</span>` : '';
    const out = m.state === 'post' ? (me.win ? 'Sejr' : op.win ? 'Nederlag' : 'Uafgjort') : '';
    const status = live ? `<span class="ft-live"><i class="lv-dot"></i>${esc(m.clock || 'Live')}</span>` : next && m === next ? `<span class="ft-next">${when} · ${hhmm(d)}</span>` : `<span class="ft-last ${me.win ? 'w' : op.win ? 'l' : 'd'}">${out}</span>`;
    return `<div class="ft${live ? ' is-live' : ''}" ${spRef({ kind: 'fb', m })}><div class="ft-me">${spLogo(me)}<b>${esc(t.short || me.name)}</b></div><div class="ft-mid">${status}${res}<em class="ft-comp">${esc(m.comp || '')}</em></div><div class="ft-op"><small>${home ? 'hjemme mod' : 'ude mod'}</small><span><b>${esc(op.name)}</b>${spLogo(op)}</span></div></div>`;
  }).filter(Boolean);
  return cards.length ? `<section class="sp-teams">${cards.join('')}</section>` : '';
}
// Stjernemarkerede kampe (ud over favoritholdenes) står i favoritrækken øverst på Live
const spStarred = (id) => !!id && (settings.spStar || []).includes(String(id));
const spItemId = (it) => { const m = it && (it.m || it); return m && m.id ? String(m.id) : ''; };
const spStarBtn = (it, on) => { const id = spItemId(it); return id ? `<button class="bx-star${on ? ' on' : ''}" data-act="spStar" data-id="${esc(id)}" aria-pressed="${on}" aria-label="${on ? 'Fjern fra favoritter' : 'Sæt i favoritter'}">${on ? '★' : '☆'}</button>` : ''; };
// Favoritrækken: en kamp pr. kort (hjemme til venstre, ude til højre)
function spFavCard(x) {
  const it = x.it; const m = it && (it.m || it);
  if (!m || !m.home) return spBox(x);
  const goal = spGoalCheck(m); const pre = m.state === 'pre' || (it.kind === 'fb' && FB.pending(m)); const favs = spFavIds();
  const res = pre ? '' : `<span class="ft-score">${esc(m.home.score)}<i>–</i>${esc(m.away.score)}</span>`;
  const status = m.state === 'in' ? `<span class="ft-live"><i class="lv-dot"></i>${esc(it.kind === 'fb' ? m.clock || 'Live' : liveDa(m.detail) || m.clock || 'Live')}</span>` : m.state === 'post' ? '<span class="ft-last">Slut</span>' : `<span class="ft-next">${hhmm(m.date)}</span>`;
  const t = (x2, cls) => `<div class="${cls}${favs.has(x2.id) ? ' mine' : ''}">${cls === 'ft-me' ? spLogo(x2) + `<b>${esc(x2.name)}</b>` : `<span><b>${esc(x2.name)}</b>${spLogo(x2)}</span>`}</div>`;
  return `<div class="ft${m.state === 'in' ? ' is-live' : ''}${goal ? ' goal' : ''}" ${spRef(it)}>${t(m.home, 'ft-me')}${t(m.away, 'ft-op')}<div class="ft-mid">${status}${res}${goal ? '<span class="bx-goalt">MÅL!</span>' : ''}<em class="ft-comp">${esc(x.label || m.comp || '')}</em>${x.fav ? '' : spStarBtn(it, true)}</div></div>`;
}
// Mål: når stillingen i en kamp stiger, lyser kampens boks op i et minut
const spScore = {}; const spGoal = {};
function spGoalCheck(m) {
  if (!m || !m.id || m.state === 'pre') return false;
  const tot = (+m.home.score || 0) + (+m.away.score || 0); const prev = spScore[m.id];
  if (prev !== undefined && tot > prev) spGoal[m.id] = Date.now() + 60000;
  spScore[m.id] = tot;
  return (spGoal[m.id] || 0) > Date.now();
}
function spBox(x) {
  const col = SP_COL[x.key] || 'var(--accent)';
  const tag = `<span class="bx-tag">${x.ico} ${esc(x.label)}</span>`;
  const it = x.it; const m = it && (it.m || it);
  if (m && m.home && m.away) {
    const goal = spGoalCheck(m); const pre = m.state === 'pre' || (it.kind === 'fb' && FB.pending(m));
    const favs = spFavIds(); const side = (t) => `<div class="bx-t${!pre && t.win ? ' win' : ''}${favs.has(t.id) ? ' mine' : ''}">${spLogo(t)}<b>${esc(t.name)}</b>${pre ? '' : `<span class="bx-s">${esc(t.score)}</span>`}</div>`;
    const st = m.state === 'in' ? `<span class="bx-live"><i class="lv-dot"></i>${esc(it.kind === 'fb' ? m.clock || 'Live' : liveDa(m.detail) || m.clock || 'Live')}</span>` : m.state === 'post' ? '<span class="bx-end">Slut</span>' : `<span class="bx-time">${hhmm(m.date)}</span>`;
    return `<div class="bx${m.state === 'in' ? ' in' : ''}${x.fav ? ' is-fav' : ''}${goal ? ' goal' : ''}" style="--sc:${col}" ${spRef(it)}><div class="bx-h">${tag}${goal ? '<span class="bx-goalt">MÅL!</span>' : ''}${st}${x.fav ? '' : spStarBtn(it, spStarred(spItemId(it)))}</div>${side(m.home)}${side(m.away)}</div>`;
  }
  return `<div class="bx${x.live ? ' in' : ''}" style="--sc:${col}"><div class="bx-h">${tag}${spStarBtn(it, spStarred(spItemId(it)))}</div><div class="bx-body">${x.html.replace(/^<div class="sp-ent"[^>]*><span class="sp-tag">[^<]*<\/span>/, '').replace(/<\/div>$/, '')}</div></div>`;
}
function spFitRound() {
  document.querySelectorAll('.sp-cgw:not(.sp-allw)').forEach((w) => { w.classList.remove('tight'); const l = w.querySelector('.sp-list'); if (l && l.scrollHeight > l.clientHeight + 1) w.classList.add('tight'); });
}
function spCnav(act, prevA, nextA, label, sub, todayA, atToday) {
  return `<div class="sp-cnav"><button class="arr" data-act="${act}" ${prevA} aria-label="Før">‹</button><span class="sp-cl"><b>${esc(label)}</b>${sub && sub !== label ? `<small>${esc(sub)}</small>` : ''}</span><button class="arr" data-act="${act}" ${nextA} aria-label="Efter">›</button><button class="sp-today${atToday ? ' at' : ''}" ${todayA}>I dag</button></div>`;
}
function spPicker() {
  const fb = settings.football || {};
  const fbL = (fb.leagues || []); const spOn = (settings.sport && settings.sport.on) || [];
  return ui.spPick ? `<div class="sp-pick"><div class="sp-pick-h"><b>Ligaer og sportsgrene</b><button class="btn primary" data-act="spPick">Færdig</button></div><div class="choices">${[{ id: 'nat', name: 'Landsholdet' }].concat(FB.LEAGUES).map((L) => `<button class="pill" data-act="fbLeague" data-id="${L.id}" aria-pressed="${fbL.includes(L.id)}">${fbL.includes(L.id) ? '✓' : '+'} ⚽ ${esc(L.name)}</button>`).join('')}${SP.SPORTS.map((x) => `<button class="pill" data-act="spToggle" data-id="${x.id}" aria-pressed="${spOn.includes(x.id)}">${spOn.includes(x.id) ? '✓' : '+'} ${x.ico} ${esc(x.name)}</button>`).join('')}</div></div>` : '';
}
function pageSport() {
  const day = spDay(); const off = ui.spOff || 0; const today = startOfDay(new Date());
  // Dagsliste: syv dage omkring den valgte
  const first = Math.max(-7, Math.min(365 - 6, off - 3));
  const days = Array.from({ length: 7 }, (_, i) => first + i).map((o) => { const d = addDays(today, o);
    return `<button class="sp-dchip${o === off ? ' on' : ''}${o === 0 ? ' today' : ''}" data-act="spDayTo" data-off="${o}"><span>${o === 0 ? 'I dag' : o === 1 ? 'I morgen' : o === -1 ? 'I går' : cap(DAYS[d.getDay()])}</span><b>${d.getDate()}.</b></button>`; }).join('');
  const nav = `<div class="sp-days"><button class="arr" data-act="spDay" data-dir="-1" ${off <= -7 ? 'disabled' : ''} aria-label="Dagen før">‹</button>${days}<button class="arr" data-act="spDay" data-dir="1" ${off >= 365 ? 'disabled' : ''} aria-label="Dagen efter">›</button><button class="sp-today${off ? '' : ' at'}" data-act="spDay" data-dir="0">I dag</button></div>`;
  const fb = settings.football || {}; const hasFb = (fb.teams || []).length || (fb.leagues || []).filter((x) => x !== 'nat').length;
  const sps = SP.followed();
  // Lille datovælger i hjørnet: ‹ dag › og I dag
  const dLab = off === 0 ? 'I dag' : off === 1 ? 'I morgen' : off === -1 ? 'I går' : `${cap(DAYS[day.getDay()])} ${day.getDate()}. ${MONTHS[day.getMonth()].slice(0, 3)}`;
  const dcnav = spCnav('spDay', `data-dir="-1" ${off <= -7 ? 'disabled' : ''}`, `data-dir="1" ${off >= 365 ? 'disabled' : ''}`, dLab, off ? `${day.getDate()}. ${MONTHS[day.getMonth()].slice(0, 3)}` : `${day.getDate()}. ${MONTHS[day.getMonth()].slice(0, 3)}`, `data-act="spDay" data-dir="0"`, !off);
  const head = (chips = '', alt = null) => `<div class="sp-top"><div class="sp-title"><h1>Sport</h1><span class="muted">${alt ? esc(alt.label) : ''}</span>${alt && alt.cnav !== undefined ? alt.cnav : dcnav}<button class="btn line sp-ref" data-act="spRefresh" aria-label="Opdater">${svg('refresh', 18)}</button></div>${chips}</div>`;
  if (!hasFb && !sps.length) { ui.spPick = true; return `<div class="sp-page">${head()}${spPicker()}</div>`; }
  if (!hasProxy()) return head() + `<section class="card">${needProxyMsg('Sport')}</section>`;
  const cards = []; const live = []; let waiting = false; const errs = [];
  const add = (key, ico, title, sub, body, isLive) => cards.push({ key, html: spCard(ico, title, sub, body, isLive, key), live: isLive });
  const ents = []; // alle kampe i én liste (til "Alle")
  const ent = (key, ico, label, t, html, fav = false, it = null) => ents.push({ it, label, live: !!(it && (it.m || it).state === 'in'), key: spColKey(key), ico, fav, t: +t || 0, html: `<div class="sp-ent" style="--sc:${SP_COL[spColKey(key)] || 'var(--accent)'}"><span class="sp-tag">${ico} ${esc(label)}</span>${html}</div>` });
  if (hasFb) {
    if (!FB.state.at) waiting = true;
    const { all: favAll, order } = fbDays();
    // Live: alle dagens kampe fra jeres valgte ligaer (hentes løbende) + favoritholdenes kampe i andre turneringer
    const seenM = new Set(); const all = [];
    const dayLgs = [...new Set([...(fb.leagues || []), ...(fb.teams || []).map((t) => t.lg)])].filter((lg) => lg && lg !== 'nat' && FB.LEAGUES.some((L) => L.id === lg));
    dayLgs.forEach((lg) => {
      const ms = FB.matchesOn(lg, day); const liveNow = ms.some((m) => m.state === 'in' || (m.state === 'pre' && Math.abs(m.date - Date.now()) < 15 * 60000));
      FB.loadMonths(lg, [day], liveNow ? 60000 : 10 * 60000).then((n) => { if (n && ui.page === 'sport') softRender(); });
      ms.forEach((m) => { if (!seenM.has(m.id)) { seenM.add(m.id); all.push(m); } });
    });
    favAll.forEach((m) => { if (!seenM.has(m.id)) { seenM.add(m.id); all.push(m); } else { const i = all.findIndex((x) => x.id === m.id); if (i >= 0 && (m.state !== 'pre' || all[i].state === 'pre')) all[i] = m; } });
    const lgOf = (id) => (FB.LEAGUES.find((L) => L.id === id) || {}).name;
    const favIn = (id, comp) => (fb.teams || []).some((t) => t.id === id && (t.lg === 'nat' || lgOf(t.lg) === comp));
    const groups = new Map(); all.filter((m) => sameDay(m.date, day)).sort((a, b) => a.date - b.date).forEach((m) => { const k = m.comp || 'Andre kampe'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); });
    [...groups.keys()].sort((a, b) => { const ia = order.indexOf(a), ib = order.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); }).forEach((k) => {
      const ms = groups.get(k).slice().sort((a, b) => (spIsFav(b) ? 1 : 0) - (spIsFav(a) ? 1 : 0) || a.date - b.date);
      ms.filter((m) => m.state === 'in').forEach((m) => live.push({ key: 'fb:' + (m.lg || 'x'), fav: spIsFav(m), html: spLiveTile({ kind: 'fb', m }, 'fb') }));
      ms.forEach((m) => ent('fb', '⚽', k, m.date, spTeamRow({ kind: 'fb', m }, favIn(m.home.id, m.comp) ? m.home.id : favIn(m.away.id, m.comp) ? m.away.id : ''), favIn(m.home.id, m.comp) || favIn(m.away.id, m.comp), { kind: 'fb', m }));
      add('fb:' + ((ms[0] && ms[0].lg) || 'x'), '⚽', k, '', `<div class="sp-list">${ms.map((m) => spTeamRow({ kind: 'fb', m }, favIn(m.home.id, m.comp) ? m.home.id : favIn(m.away.id, m.comp) ? m.away.id : '')).join('')}</div>`, ms.some((m) => m.state === 'in'));
    });
  }
  sps.forEach((sp) => {
    const key = sp.id;
    const c = SP.dayData(sp.id, day);
    if (!c) { waiting = true; SP.loadDay(sp, day).then(() => { if (ui.page === 'sport') softRender(); }); return; }
    if (!c.at) { waiting = true; return; }
    if (c.error && !c.items.length) errs.push(sp.name);
    const items = c.items.slice().sort((a, b) => (a.state === 'in' ? 0 : 1) - (b.state === 'in' ? 0 : 1) || a.date - b.date);
    if (!items.length) return;
    if (sp.kind === 'team' || sp.kind === 'tennis') items.filter((x) => x.state === 'in').forEach((x) => live.push({ key, html: spLiveTile(x, key) }));
    if (sp.kind === 'team') items.forEach((x) => ent(key, sp.ico, sp.id.toUpperCase(), x.date, spTeamRow(x), false, x));
    if (sp.kind === 'tennis') items.forEach((x) => ent(key, sp.ico, x.tour || sp.name, x.date, spTennisRow(x), false, x));
    if (sp.kind === 'f1') items.forEach((x) => ent(key, sp.ico, x.race || 'Formel 1', x.date, spF1Row(x)));
    if (sp.kind === 'golf') items.forEach((x) => ent(key, sp.ico, x.name, 0, `<div ${spRef(x)} class="gf-open gf-mini">${spGolfRows(x, 3)}</div>`));
    if (sp.kind === 'team') add(key, sp.ico, sp.name.replace(/^.*· /, ''), '', `<div class="sp-list">${items.map((x) => spTeamRow(x)).join('')}</div>`, items.some((x) => x.state === 'in'));
    if (sp.kind === 'tennis') { const by = new Map(); items.forEach((x) => { if (!by.has(x.tour)) by.set(x.tour, []); by.get(x.tour).push(x); });
      by.forEach((xs, tour) => add(key, sp.ico, tour, sp.id === 'wta' ? 'Damer' : 'Herrer', `<div class="sp-list">${xs.map(spTennisRow).join('')}</div>`, xs.some((x) => x.state === 'in'))); }
    if (sp.kind === 'golf') items.forEach((x) => add(key, sp.ico, x.name, x.round ? `Runde ${x.round}` : '', `<div ${spRef(x)} class="gf-open">${spGolfRows(x, 6)}</div>`, x.state === 'in'));
    if (sp.kind === 'f1') { const by = new Map(); items.forEach((x) => { if (!by.has(x.round)) by.set(x.round, []); by.get(x.round).push(x); });
      by.forEach((xs) => add(key, sp.ico, xs[0].race, xs[0].place, `<div class="sp-list">${xs.map(spF1Row).join('')}</div>`, xs.some((x) => x.state === 'in'))); }
  });
  // Turneringer, man følger: vælg én for at se dens kampprogram og stilling
  const comps = spComps();
  if (ui.spFilter && ui.spFilter !== 'prog' && !comps.some((c) => c.key === ui.spFilter)) ui.spFilter = '';
  const f = ui.spFilter || '';
  // Vælg ligaer og sportsgrene direkte her (samme valg som under Indstillinger → Sport)
  const picker = spPicker();
  const chips = (comps.length ? `<div class="sp-filter"><button class="sp-fchip${f ? '' : ' on'}" data-act="spFilter" data-k=""><i class="lv-dot"></i> Live</button>${comps.map((c) => `<button class="sp-fchip${f === c.key ? ' on' : ''}" data-act="spFilter" data-k="${c.key}" style="--sc:${SP_COL[c.col] || 'var(--accent)'}">${c.ico} ${esc(c.name)}${cards.some((x) => x.key === c.key && x.live) ? '<i class="lv-dot"></i>' : ''}</button>`).join('')}${(fb.teams || []).length ? `<button class="sp-fchip${f === 'prog' ? ' on' : ''}" data-act="spFilter" data-k="prog" style="--sc:${SP_COL.fb || 'var(--accent)'}">📅 Kampprogram</button>` : ''}<button class="sp-fchip sp-edit${ui.spPick ? ' on' : ''}" data-act="spPick" aria-label="Vælg ligaer">✎ Ligaer</button></div>` : `<div class="sp-filter"><button class="sp-fchip sp-edit" data-act="spPick">✎ Vælg ligaer</button></div>`) + picker;
  const dnav = `<div class="sp-rnav"><button class="arr" data-act="spDay" data-dir="-1" ${off <= -7 ? 'disabled' : ''} aria-label="Dagen før">‹</button><div class="sp-rlab${off ? '' : ' cur'}"><span>${off === 0 ? 'I dag' : off === 1 ? 'I morgen' : off === -1 ? 'I går' : cap(DAYS[day.getDay()])}</span><b>${cap(DAYS_LONG[day.getDay()])} ${day.getDate()}. ${MONTHS[day.getMonth()]}</b></div><button class="arr" data-act="spDay" data-dir="1" ${off >= 365 ? 'disabled' : ''} aria-label="Dagen efter">›</button><button class="sp-today${off ? '' : ' at'}" data-act="spDay" data-dir="0">I dag</button></div>`;
  live.sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0));
  if (f === 'prog') return `<div class="sp-page">${head(chips, { label: 'Kampprogram', cnav: '' })}${spProgram()}</div>`;
  if (f) { const c = comps.find((x) => x.key === f);
    if (c.kind === 'fb') { const r = spRoundView(c, live.filter((x) => x.key === f)); return `<div class="sp-page">${head(chips, r)}${r.body}</div>`; }
    return `<div class="sp-page">${head(chips, { label: c.name })}${spCompView(c, day, cards.filter((x) => x.key === f), live.filter((x) => x.key === f), '')}</div>`; }
  const err = errs.length ? `<div class="small err">Kunne ikke hente: ${esc(errs.join(', '))}</div>` : '';
  const alt = { label: '' };
  if (!cards.length) return `<div class="sp-page">${head(chips, alt)}${err}<div class="sp-cgw sp-allw"><div class="empty">${waiting ? 'Henter …' : `Ingen kampe ${sameDay(day, today) ? 'i dag' : 'denne dag'}`}</div></div></div>`;
  const shown = cards.slice().sort((a, b) => (b.live ? 1 : 0) - (a.live ? 1 : 0));
  live.sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0));
  const lv = live;
  const liveRow = lv.length ? `<section class="sp-live"><div class="sp-sec"><span class="lv-dot"></span>Live nu <small>${lv.length}</small></div><div class="sp-lvrow">${lv.map((x) => x.html).join('')}</div></section>` : '';
  // Alle: alle kampe i én liste efter tidspunkt
  ents.sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.t - b.t);
  // Grupperet pr. sportsgren (fodbold først), og inden for hver gruppe efter tid
  const order = ['fb', 'f1', 'tennis', 'golf', 'nba', 'nfl', 'nhl'];
  const grp = new Map(); ents.forEach((x) => { if (!grp.has(x.key)) grp.set(x.key, []); grp.get(x.key).push(x); });
  const secs = [...grp.keys()].sort((a, b) => order.indexOf(a) - order.indexOf(b)).map((k) => `<section class="sp-fsec" style="--sc:${SP_COL[k] || 'var(--accent)'}"><div class="sp-fsh"><span class="sp-ico">${SP_ICO[k] || ''}</span><b>${SP_NAME[k] || k}</b><small>${grp.get(k).length}</small></div><div class="sp-list">${grp.get(k).map((x) => x.html).join('')}</div></section>`).join('');
  // Dagens kampe: én boks pr. kamp – jeres hold først, så kampe i gang, så efter tid
  const isTop = (x) => x.fav || spStarred(spItemId(x.it));
  const top = ents.filter(isTop).sort((a, b) => (b.live ? 1 : 0) - (a.live ? 1 : 0) || a.t - b.t);
  const rest = ents.filter((x) => !isTop(x)).sort((a, b) => a.t - b.t);
  const favRow = top.length ? `<section class="sp-cgw sp-favrow"><div class="sp-sec">★ Favoritter</div><div class="sp-boxes">${top.map(spBox).join('')}</div></section>` : '';
  return `<div class="sp-page">${head(chips, alt)}${err}${favRow}<div class="sp-cgw sp-allw"><div class="sp-boxes">${rest.map(spBox).join('') || '<div class="empty">Ingen andre kampe denne dag</div>'}</div></div></div>`;
}

/* Detaljer om en kamp (vindue, der opdateres hvert halve minut, mens kampen spilles) */
let spOpenIt = null;
function spFresh(it) {
  // Find den nyeste udgave af kampen i de seneste data
  if (it.kind === 'fb') { const { all } = fbDays(); const m = all.find((x) => x.id === it.m.id); return m ? { kind: 'fb', m } : it; }
  const sp = SP.SPORTS.find((s) => s.id === it.sport); const c = sp && SP.dayData(sp.id, startOfDay(it.date));
  return (c && c.items.find((x) => x.id === it.id)) || it;
}
const LEAD_DA = { Points: 'Point', Rebounds: 'Returbolde', Assists: 'Assists', 'Passing Yards': 'Kast (yards)', 'Rushing Yards': 'Løb (yards)', 'Receiving Yards': 'Grib (yards)', Goals: 'Mål', 'Goals Against Average': 'Mål imod i snit', Saves: 'Redninger' };
const EV_ICO = { goal: '⚽', pen: '⚽', og: '⚽', yellow: '<i class="mx-card y"></i>', red: '<i class="mx-card r"></i>', sub: '🔁' };
function spDetailHtml(it) {
  const when = (d) => `${cap(DAYS_LONG[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()]} kl. ${hhmm(d)}`;
  const status = (x) => (x.state === 'in' ? `<span class="mx-live">● ${esc(x.clock && !x.kind ? x.clock : liveDa(x.detail) || 'Live')}</span>` : x.state === 'post' ? '<span class="mx-st">Slut</span>' : `<span class="mx-st">${when(x.date)}</span>`);
  const info = (rows) => rows.filter((r) => r[1]).map(([ico, t]) => `<div class="evi-row"><span>${ico}</span><span>${esc(t)}</span></div>`).join('');
  if (it.kind === 'fb' || it.kind === 'team') {
    const m = it.m || it; const D2 = it.kind === 'fb' ? SP.detailOf(m) : null;
    const sc = D2 && D2.score && D2.score.home != null && m.state !== 'pre' ? D2.score : { home: m.home.score, away: m.away.score };
    const head = `<div class="mx-top"><span>${esc(it.kind === 'fb' ? m.comp : (SP.SPORTS.find((s) => s.id === m.sport) || {}).name || '')}</span><button class="mx-x" data-close aria-label="Luk">×</button></div>
      <div class="mx-score"><div class="mx-tm">${spLogo(m.home)}<b>${esc(m.home.full || m.home.name)}</b>${m.home.record ? `<small>${esc(m.home.record)}</small>` : ''}</div>
      <div class="mx-res">${m.state === 'pre' ? `<b class="mx-time">${hhmm(m.date)}</b>` : `<b>${esc(sc.home)}<i>–</i>${esc(sc.away)}</b>`}${status(m)}</div>
      <div class="mx-tm">${spLogo(m.away)}<b>${esc(m.away.full || m.away.name)}</b>${m.away.record ? `<small>${esc(m.away.record)}</small>` : ''}</div></div>`;
    if (it.kind === 'team') {
      const n = Math.max(m.home.lines.length, m.away.lines.length);
      const lab = (i) => (m.sport === 'nba' || m.sport === 'nfl' ? (i < 4 ? `${i + 1}.` : 'OT') : i < 3 ? `${i + 1}.` : 'OT');
      const tbl = n ? `<div class="mx-lines" style="--n:${n}"><span></span>${[...Array(n)].map((_, i) => `<span>${lab(i)}</span>`).join('')}<span>I alt</span>${[m.home, m.away].map((t) => `<b>${esc(t.abbr || t.name)}</b>${[...Array(n)].map((_, i) => `<span>${esc(t.lines[i] || '')}</span>`).join('')}<b>${esc(t.score)}</b>`).join('')}</div>` : '';
      const lead = m.leaders && m.leaders.length ? `<div class="mx-sec">Bedst i kampen</div>${m.leaders.map((l) => `<div class="mx-lead"><span>${esc(LEAD_DA[l.name] || l.name)}</span><b>${esc(l.who)}</b><span>${esc(l.val)}</span></div>`).join('')}` : '';
      return head + tbl + lead + info([['📍', m.venue]]);
    }
    if (!D2 || (D2.loading && !D2.at)) return head + '<div class="empty">Henter kampens detaljer …</div>' + info([['📍', m.venue]]);
    const evs = (D2.events || []).filter((e) => e.k !== 'ht' || m.state !== 'pre');
    const tl = evs.length ? `<div class="mx-sec">Kampens forløb</div><div class="mx-tl">${evs.map((e) => e.k === 'ht' ? '<div class="mx-ht">Pause</div>'
      : (() => { const who = `<span class="mx-who"><span class="mx-ico">${EV_ICO[e.k] || ''}</span><span><b>${esc(e.who || (e.k === 'sub' ? 'Udskiftning' : ''))}</b>${e.k === 'pen' ? '<small>Straffe</small>' : e.k === 'og' ? '<small>Selvmål</small>' : e.k === 'sub' && e.other ? `<small>ud: ${esc(e.other)}</small>` : ''}</span></span>`;
        return `<div class="mx-ev k-${e.k}"><span class="mx-l">${e.side === 'home' ? who : ''}</span><span class="mx-clk">${esc(e.clock)}</span><span class="mx-r">${e.side === 'away' ? who : ''}</span></div>`; })()).join('')}</div>` : m.state === 'pre' ? '' : '<div class="mx-sec">Kampens forløb</div><div class="small muted">Ingen mål eller kort endnu.</div>';
    const st = (D2.stats || []).length ? `<div class="mx-sec">Statistik</div><div class="mx-stats">${D2.stats.map((x) => { const h = parseFloat(x.h) || 0, a = parseFloat(x.a) || 0, t = h + a || 1;
      return `<div class="mx-stat"><b>${esc(x.h)}${x.unit}</b><span>${esc(x.label)}</span><b>${esc(x.a)}${x.unit}</b><div class="mx-bar"><i style="width:${(h / t) * 100}%"></i><i style="width:${(a / t) * 100}%"></i></div></div>`; }).join('')}</div>` : '';
    const L = D2.lineups; const hasL = L && (L.home.starters.length || L.away.starters.length);
    const col = (x, t) => `<div class="mx-lu"><div class="mx-luh">${spLogo(t)}<b>${esc(x.formation || '')}</b></div>${x.starters.map((p) => `<div class="mx-pl${p.out ? ' out' : ''}"><span>${esc(p.n)}</span><b>${esc(p.name)}</b>${p.out ? '<i>🔁</i>' : ''}</div>`).join('')}
      ${x.subs.filter((p) => p.in).length ? `<div class="mx-sub">Kom ind</div>${x.subs.filter((p) => p.in).map((p) => `<div class="mx-pl in"><span>${esc(p.n)}</span><b>${esc(p.name)}</b></div>`).join('')}` : ''}</div>`;
    const lu = hasL ? `<details class="mx-fold"${m.state === 'pre' ? ' open' : ''}><summary>Opstillinger</summary><div class="mx-lus">${col(L.home, m.home)}${col(L.away, m.away)}</div></details>` : '';
    return head + tl + st + lu + info([['📍', D2.venue], ['👥', D2.attendance ? `${D2.attendance.toLocaleString('da-DK')} tilskuere` : ''], ['🟢', D2.referee ? `Dommer: ${D2.referee}` : '']]);
  }
  if (it.kind === 'tennis') {
    const n = Math.max(it.p1.sets.length, it.p2.sets.length);
    const rowP = (a, b) => `<div class="mx-tnr${a.win ? ' win' : ''}">${flag(a.flag)}<b>${esc(a.full || a.name)}</b>${a.rank ? `<small>nr. ${a.rank}</small>` : ''}<span class="tn-sets">${setCells(a, b)}</span></div>`;
    return `<div class="mx-top"><span>${esc(it.tour)}</span><button class="mx-x" data-close aria-label="Luk">×</button></div><div class="mx-tn">${rowP(it.p1, it.p2)}${rowP(it.p2, it.p1)}</div><div class="mx-res solo">${status(it)}</div>${n ? '' : ''}${info([['🏆', it.round], ['📍', it.court]])}`;
  }
  if (it.kind === 'golf') return `<div class="mx-top"><span>${esc(it.name)}${it.round ? ` · runde ${it.round}` : ''}</span><button class="mx-x" data-close aria-label="Luk">×</button></div><div class="mx-res solo">${status(it)}</div>${spGolfRows(it, 40)}`;
  if (it.kind === 'f1') {
    const r = SP.f1Result(it); const st = SP.f1Standings.cache;
    const res = r && r.rows.length ? `<div class="mx-sec">Resultat</div><div class="f1-tbl">${r.rows.slice(0, 20).map((x) => `<div class="f1-r"><span>${esc(x.pos)}</span><b>${esc(x.name)}</b><small>${esc(x.team)}</small><span>${esc(x.time)}</span>${x.pts ? `<span class="f1-pt">${esc(x.pts)} p</span>` : '<span></span>'}</div>`).join('')}</div>` : it.state === 'post' ? '<div class="small muted">Resultatet er ikke kommet endnu.</div>' : '';
    const stand = st && st.length ? `<details class="mx-fold"><summary>VM-stilling</summary><div class="f1-tbl">${st.slice(0, 20).map((x) => `<div class="f1-r"><span>${esc(x.pos)}</span><b>${esc(x.name)}</b><small>${esc(x.team)}</small><span></span><span class="f1-pt">${esc(x.pts)} p</span></div>`).join('')}</div></details>` : '';
    return `<div class="mx-top"><span>${esc(it.race)}</span><button class="mx-x" data-close aria-label="Luk">×</button></div><div class="mx-res solo"><b class="mx-time">${esc(it.label)}</b>${status(it)}</div>${res}${stand}${info([['📍', [it.circuit, it.place].filter(Boolean).join(' · ')]])}`;
  }
  return '';
}
function spDetailLoad(it, force = false) {
  const redraw = () => { if (spOpenIt === it) spModalRefresh(); };
  if (it.kind === 'fb') SP.loadDetail(it.m, force).then(redraw);
  if (it.kind === 'f1') { SP.loadF1Result(it).then(redraw); if (!SP.f1Standings.cache) SP.f1Standings().then((x) => { SP.f1Standings.cache = x; redraw(); }).catch(() => {}); }
}
function showSport(it) {
  document.getElementById('spModal')?.remove();
  spOpenIt = it;
  const m = document.createElement('div'); m.className = 'upd-modal'; m.id = 'spModal';
  m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="upd-box mx">${spDetailHtml(it)}</div>`;
  document.body.appendChild(m);
  m.addEventListener('click', (ev) => { if (ev.target === m || ev.target.closest('[data-close]')) { m.remove(); spOpenIt = null; } });
  spDetailLoad(it);
}
// Tegn vinduet igen med de nyeste data (og hent kampens detaljer igen, hvis den er i gang)
function spModalRefresh(reload = false) {
  const box = document.querySelector('#spModal .upd-box'); if (!box || !spOpenIt) return;
  const it = spFresh(spOpenIt); spOpenIt = it;
  if (reload) { const x = it.m || it; if (x.state === 'in' || (x.state === 'pre' && x.date - Date.now() < 3600000)) { spDetailLoad(it, true); if (it.kind !== 'fb') spLoad(startOfDay(x.date), true); else loadFootball(true); } return; }
  const open = [...box.querySelectorAll('details')].map((d) => d.open); const y = box.scrollTop;
  box.innerHTML = spDetailHtml(it);
  box.querySelectorAll('details').forEach((d, i) => { if (open[i] != null) d.open = open[i]; });
  box.scrollTop = y;
}
// ---------- Strøm ----------
const kr = (v, d = 2) => (v === null || v === undefined ? '–' : v.toFixed(d).replace('.', ','));
// Farve efter pris i forhold til dagens niveau: grøn = billig, gul = mellem, rød = dyr
function priceLevel(v, list) {
  const s = list.map((x) => x.price).sort((a, b) => a - b); if (!s.length) return 'mid';
  const lo = s[Math.floor(s.length / 3)], hi = s[Math.floor((s.length * 2) / 3)];
  return v <= lo ? 'lo' : v >= hi ? 'hi' : 'mid';
}
function priceBars(hs, opts = {}) {
  if (!hs.length) return '';
  const max = Math.max(...hs.map((h) => h.price)) * 1.05; const min = Math.min(0, ...hs.map((h) => h.price));
  const nowH = new Date(); nowH.setMinutes(0, 0, 0);
  return `<div class="elbars${opts.big ? ' big' : ''}">${hs.map((h) => { const pct = Math.max(3, ((h.price - min) / (max - min || 1)) * 100); const cur = +h.t === +nowH;
    // Ved midnat: en lodret streg og "I morgen" over søjlerne
    const mid = opts.split && h.t.getHours() === 0 && !sameDay(h.t, nowH) ? `<em class="elmid">I morgen</em>` : opts.split && h === hs[0] && hs.some((x) => !sameDay(x.t, nowH)) ? `<em class="elmid first">I dag</em>` : '';
    return `<div class="elbar ${priceLevel(h.price, hs)}${h.est ? ' est' : ''}${cur ? ' now' : ''}${h.t < nowH ? ' past' : ''}${mid && h.t.getHours() === 0 ? ' midn' : ''}" title="${sameDay(h.t, nowH) ? 'I dag' : 'I morgen'} kl. ${pad(h.t.getHours())}: ${kr(h.price)} kr">${mid}${opts.vals ? `<b class="elbv" style="bottom:calc(${pct}% + 4px)">${kr(h.price)}</b>` : ''}<i style="height:${pct}%"></i>${opts.labels && h.t.getHours() % (opts.every || 3) === 0 ? `<span>${pad(h.t.getHours())}</span>` : ''}</div>`; }).join('')}</div>`;
}
function elWait(title) {
  if (!hasProxy()) return cardHead(title) + '<div class="empty">Kræver forbindelsen til jeres server.</div>';
  if (EL.state.error && !EL.state.prices.length) return cardHead(title) + `<div class="empty">${esc(EL.state.error)}</div>`;
  if (!EL.state.prices.length) return cardHead(title) + '<div class="empty">Henter elpriser …</div>';
  return '';
}
const LVL_TXT = { lo: 'Billig', mid: 'Middel', hi: 'Dyr' };
// Halvcirkel-måler: hvor ligger prisen nu mellem dagens laveste og højeste
function priceGauge(p, lo, hi, lvl) {
  const f = hi > lo ? Math.max(0, Math.min(1, (p - lo) / (hi - lo))) : 0.5; const a = Math.PI * (1 - f);
  const x = 60 + 46 * Math.cos(a), y = 60 - 46 * Math.sin(a);
  const gid = 'gg' + (priceGauge.n = (priceGauge.n || 0) + 1); // eget id pr. måler (ellers forsvinder farven, hvis en anden måler er skjult)
  return `<svg class="elgauge" viewBox="0 0 120 70" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="#16A34A"/><stop offset=".5" stop-color="#F59E0B"/><stop offset="1" stop-color="#DC2626"/></linearGradient></defs>
    <path d="M14 60 A46 46 0 0 1 106 60" fill="none" stroke="url(#${gid})" stroke-width="10" stroke-linecap="round"/>
    <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" class="gknob ${lvl}"/></svg>`;
}
// Anbefaling i et sprog man kan handle på
function priceAdvice(p, lvl) {
  const cw = EL.cheapestBetween(new Date(), new Date(Date.now() + 18 * 3600000), 2, [6, 23]);
  if (lvl === 'lo' || !cw || cw.from <= new Date()) return { ico: '✅', txt: 'Godt tidspunkt at bruge strøm' };
  const pct = p ? Math.round(((p - cw.avg) / p) * 100) : 0;
  return lvl === 'hi' ? { ico: '⏳', txt: `Vent til kl. ${pad(cw.from.getHours())} hvis du kan – ${pct} % billigere` } : { ico: '💡', txt: `Billigere kl. ${pad(cw.from.getHours())}–${pad(cw.to.getHours())} (−${pct} %)` };
}
function wElpris(size, h = 1, wd = 1) {
  const w = elWait('Elpris'); if (w) return w;
  const p = EL.now(); const nx = EL.nextHour(); const today = EL.hours(new Date()); const tom = EL.hours(addDays(new Date(), 1));
  const lvl = p !== null ? priceLevel(p, today) : 'mid';
  const lo = today.length ? today.reduce((a, b) => (b.price < a.price ? b : a)) : null; const hi = today.length ? today.reduce((a, b) => (b.price > a.price ? b : a)) : null;
  const head = cardHead('Elpris'); // ingen ekstra tekst i hjørnet – pladsen går til søjlerne
  const trend = nx !== null && p !== null ? (nx > p + 0.05 ? '↗' : nx < p - 0.05 ? '↘' : '→') : '';
  const adv = priceAdvice(p, lvl);
  // Måleren øverst, prisen og mærket nedenunder
  const big = `<div class="elhero ${lvl}">${lo && hi ? priceGauge(p, lo.price, hi.price, lvl) : ''}<div class="elhero-row"><div class="elhero-n"><b>${kr(p)}</b><span>kr/kWh ${trend}</span></div><span class="elbadge ${lvl}">${LVL_TXT[lvl]}</span></div></div>`;
  const advice = `<div class="eladv ${lvl}"><i>${adv.ico}</i><span>${esc(adv.txt)}</span></div>`;
  const mm = lo && hi ? `<div class="elmm"><div><span class="dot lo"></span>Lavest <b>${kr(lo.price)}</b> kl. ${pad(lo.t.getHours())}</div><div><span class="dot hi"></span>Højest <b>${kr(hi.price)}</b> kl. ${pad(hi.t.getHours())}</div></div>` : '';
  if (wd === 1 && h === 1) return head + big + advice;
  // Fra den nuværende time og 24 timer frem – overståede timer er ikke relevante
  const n0 = new Date(); n0.setMinutes(0, 0, 0); const n24 = n0.getTime() + 24 * 3600000;
  const ahead = today.concat(tom).filter((x) => x.t >= n0 && x.t.getTime() < n24);
  // Kendes priserne ikke så langt frem endnu (morgendagens kommer ved 13-tiden), fyldes resten ud med anslåede priser ud fra den seneste uge
  for (let t = ahead.length ? ahead[ahead.length - 1].t.getTime() + 3600000 : n0.getTime(); t < n24; t += 3600000) { const e = EL.estimate(new Date(t)); if (e !== null) ahead.push({ t: new Date(t), price: e, est: true }); }
  if (wd === 1) { const hs1 = ahead; return head + `<div class="elv">${big}${advice}${mm}${priceBars(hs1, { labels: true, split: true, every: 6 })}</div>`; }
  const hs = ahead;
  return head + `<div class="elw"><div class="elleft">${big}${advice}${h >= 2 ? mm : ''}${ahead.some((x) => x.est) ? '<div class="small muted">Stiplet = anslået · priserne kommer ved 13-tiden</div>' : ''}</div>${priceBars(hs, { labels: true, split: true, every: hs.length > 12 ? 3 : 2 })}</div>`;
}
// Billig strøm: anbefalede starttider for husets store strømslugere de næste 24 timer + en tidslinje
const APPLIANCES = [
  { id: 'vask', ico: '🧺', name: 'Vaskemaskine', short: 'Vask', n: 2, win: [7, 22], kwh: 1 },
  { id: 'opvask', ico: '🍽️', name: 'Opvasker', short: 'Opvask', n: 3, win: [0, 24], kwh: 1.2 },
  { id: 'tumbler', ico: '🌀', name: 'Tørretumbler', short: 'Tumbler', n: 2, win: [7, 22], kwh: 2.5 },
  { id: 'elbil', ico: '🚗', name: 'Elbil', short: 'Elbil', n: 4, win: [22, 7], kwh: 30 },
  // Madlavning: ovn og komfur i en time (ca. 1 kWh ovn + 1,5 kWh kogeplader) – viser hvad det koster
  { id: 'mad', ico: '🍳', name: 'Ovn + komfur', short: 'Madlavning', n: 1, win: [16, 20], kwh: 2.5 },
  // 10 min varmt brusebad: ca. 80 l vand varmet ca. 30 grader med elvandvarmer ≈ 2,8 kWh (med varmepumpe ca. 1 kWh)
  { id: 'bad', ico: '🚿', name: 'Brusebad 10 min', short: 'Bad 10 min', n: 1, win: [6, 23], kwh: 2.8 }
];
// Apparaterne med familiens egne valg (Indstillinger → Strøm): til/fra, tidsrum, varighed og forbrug
function elApps() {
  const own = (settings.el && settings.el.apps) || {};
  return APPLIANCES.map((a) => { const o = own[a.id] || {}; const x = { ...a, on: o.on !== false, win: [o.from ?? a.win[0], o.to ?? a.win[1]].map(Number), n: +(o.n ?? a.n), kwh: +String(o.kwh ?? a.kwh).replace(',', '.') || a.kwh };
    // Brusebad: forbruget angives pr. 10 min og ganges med det valgte antal minutter
    if (a.id === 'bad') { x.min = Math.max(0, Math.min(60, +(o.min ?? 10))); x.kwh10 = x.kwh; x.kwh = (x.kwh10 * x.min) / 10; x.name = `Brusebad ${x.min} min`; x.short = `Bad ${x.min} min`; }
    return x; }).sort((p, q) => elPos(p.id) - elPos(q.id));
}
// Egen rækkefølge (Indstillinger → Strøm); apparater uden plads kommer bagest i standardrækkefølgen
const elPos = (id) => { const o = (settings.el && settings.el.order) || []; const i = o.indexOf(id); return i < 0 ? 1000 + APPLIANCES.findIndex((a) => a.id === id) : i; };
function wVasketid(size, h = 1, wd = 1, x = null) {
  const w = elWait('Billig strøm'); if (w) return w;
  const now = new Date(); const end = new Date(+now + 24 * 3600000); const cur = EL.now();
  const until = (t) => { const m = Math.round((t - now) / 60000); return m < 60 ? `om ${m} min` : `om ${Math.floor(m / 60)} t${m % 60 >= 5 ? ' ' + (m % 60) + ' m' : ''}`; };
  // For hvert apparat: billigste tidsrum inden for jeres egne tider, sammenlignet med at starte ved første mulighed (nu, eller når tidsrummet begynder)
  const list = elApps().filter((a) => a.on).map((a) => ({ a, b: EL.cheapestBetween(now, end, a.n, a.win), w: null })).filter((r) => r.b);
  // Tidslinje: de næste 24 timer farvet efter pris, med de anbefalede tidsrum markeret
  const t0 = new Date(); t0.setMinutes(0, 0, 0);
  const hs = EL.hours(new Date()).concat(EL.hours(addDays(new Date(), 1))).filter((x2) => x2.t >= t0).slice(0, 24);
  // Rammen markerer døgnets billigste 3 timer i træk (uanset apparater), og ★ står under
  const best = EL.cheapestBetween(now, end, 3, [0, 24]);
  const isBest = (t) => best && t >= best.from && t < best.to;
  const line = hs.length ? `<div class="vt-line">${hs.map((x2) => `<i class="${priceLevel(x2.price, hs)}${isBest(x2.t) ? ' pick' : ''}" title="kl. ${pad(x2.t.getHours())}: ${kr(x2.price)} kr"></i>`).join('')}</div><div class="vt-ticks">${hs.map((x2, k) => (k % 6 === 0 ? `<span style="left:${((k + 0.5) / hs.length) * 100}%">${pad(x2.t.getHours())}</span>` : '')).join('')}${best ? `<span class="vt-star" style="left:${(((hs.findIndex((x2) => isBest(x2.t)) + 1.5) / hs.length) * 100)}%">★ billigst ${pad(best.from.getHours())}–${pad(best.to.getHours())}</span>` : ''}</div>` : '';
  // Ens for alle: hvornår I bør starte (billigste tidspunkt i jeres tidsrum) og hvad det så koster
  let tight = false; let narrow = false;
  const card = (r) => { const go = r.b.from <= now; const c = r.b.avg * r.a.kwh;
    return `<div class="vt-app${go ? ' go' : ''}"><div class="vt-ico">${r.a.ico}</div><div class="vt-txt"><span>${tight ? esc(r.a.short) : `${esc(narrow ? r.a.short : r.a.name)} · ${go ? 'nu' : until(r.b.from)}`}</span><b>${go ? 'Start nu' : `kl. ${pad(r.b.from.getHours())}`}</b><em class="vt-save">💰 ${kr(c, c >= 10 ? 0 : 2)} kr</em></div></div>`; };
  const head = cardHead('🔌 Billig strøm', h === 1 && best ? `<span class="small vt-headstar">★ billigst ${pad(best.from.getHours())}–${pad(best.to.getHours())}</span>` : '<span class="small muted">næste 24 timer</span>');
  if (!list.length) return head + '<div class="empty">Priserne for i morgen kommer ved 13-tiden.</div>';
  const cols = Math.min(list.length, wd >= 4 ? 6 : wd === 3 ? 4 : wd); tight = cols >= 5;
  // Smalle, lave kort: tætte rækker (ikon · navn og starttid · pris). Alle apparater tegnes; dem der ikke kan være, fjernes hele rækker ad gangen
  const compact = wd === 1 && h <= 2; narrow = compact || cols >= 3;
  return head + `<div class="vt2${h === 1 ? ' low' : ''}">${line}<div class="vt-apps${compact ? ' compact' : ''}" data-trim data-cols="${cols}" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${list.map(card).join('')}</div></div>`;
}
function wElforbrug(size, h = 1, wd = 1) {
  const head = cardHead('🏠 Elforbrug');
  if (!hasProxy()) return head + '<div class="empty">Kræver forbindelsen til jeres server.</div>';
  if (EL.state.status && !EL.state.status.configured) return head + '<div class="empty">Forbind Eloverblik under Indstillinger → Strøm.</div>';
  if (EL.state.usageError && !EL.state.usage.length) return head + `<div class="empty">${esc(EL.state.usageError)}</div>`;
  const ds = EL.days(30); if (!ds.length) return head + '<div class="empty">Henter forbrug …</div>';
  const last = ds[ds.length - 1]; const m = EL.monthSoFar();
  const avg7 = ds.slice(-8, -1).reduce((s, d) => s + d.kwh, 0) / Math.max(1, ds.slice(-8, -1).length);
  const vs = avg7 ? Math.round(((last.kwh - avg7) / avg7) * 100) : null;
  const dayLbl = sameDay(last.t, addDays(new Date(), -1)) ? 'I går' : `${cap(DAYS[last.t.getDay()])} ${last.t.getDate()}/${last.t.getMonth() + 1}`;
  const stats = `<div class="elstats"><div><span>${esc(dayLbl)}</span><b>${kr(last.kwh, 1)} <i>kWh</i></b><small>${last.cost !== null ? kr(last.cost) + ' kr' : ''}${vs !== null ? ` · <em class="${vs > 0 ? 'up' : 'down'}">${vs > 0 ? '+' : ''}${vs} %</em> mod ugen før` : ''}</small></div><div><span>${esc(cap(MONTHS[new Date().getMonth()]))} indtil nu</span><b>${kr(m.kwh, 0)} <i>kWh</i></b>${m.cost !== null ? `<small>${kr(m.cost, 0)} kr${m.days ? ` · 📈 ca. ${kr((m.cost / m.days) * new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate(), 0)} kr i alt` : ''}</small>` : ''}</div></div>`;
  if (wd === 1 && h === 1) return head + stats;
  const shown = ds.slice(-(wd >= 3 ? 14 : 7)); const max = Math.max(...shown.map((d) => d.kwh)) * 1.12 || 1;
  const bars = `<div class="eldays val">${shown.map((d, i) => `<div class="elday${i === shown.length - 1 ? ' last' : ''}" title="${d.t.getDate()}/${d.t.getMonth() + 1}: ${kr(d.kwh, 1)} kWh"><i style="height:${Math.max(3, (d.kwh / max) * 100)}%"><b>${kr(d.kwh, 0)}<small>kWh</small></b>${d.cost !== null ? `<em>${kr(d.cost, 0)} kr</em>` : ''}</i><span>${cap(DAYS[d.t.getDay()]).slice(0, 2)}${wd >= 3 ? ' ' + d.t.getDate() : ''}</span></div>`).join('')}</div>`;
  // Prognose for måneden og et lille "badge" der fortæller om forbruget går op eller ned
  const dim = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const prog = h >= 2 && m.cost !== null && m.days ? `<div class="elprog"><i>${vs !== null && vs > 5 ? '📈' : vs !== null && vs < -5 ? '📉' : '📊'}</i><span>Prognose ${esc(MONTHS[new Date().getMonth()])}: <b>ca. ${kr((m.cost / m.days) * dim, 0)} kr</b></span></div>` : '';
  return head + `<div class="${wd === 1 ? 'elv' : 'elw'}"><div class="elcol">${stats}${prog}</div>${bars}</div>`;
}
// Forbrug: faner for strøm (forbrug og pris, billige og dyre timer) og vand
const forbrugSeg = () => `<div class="seg el-pseg"><button class="${!ui.elPage ? 'on' : ''}" data-act="elPage" data-v="">Strøm</button><button class="${ui.elPage === 'dist' ? 'on' : ''}" data-act="elPage" data-v="dist">Billige og dyre timer</button>${svcUsed('vand') ? `<button class="${ui.elPage === 'vand' ? 'on' : ''}" data-act="elPage" data-v="vand">Vand</button>` : ''}</div>`;
function pageStroem() {
  if (ui.elPage === 'vand' && svcUsed('vand')) return `<div class="elpage fit vafit">${forbrugSeg()}${vandBody()}</div>`;
  if (ui.elPage === 'vand') ui.elPage = '';
  const w = elWait('Strøm'); if (w) return `${forbrugSeg()}<section class="card">${w}</section>`;
  const today = EL.hours(new Date()); const tom = EL.hours(addDays(new Date(), 1)); const p = EL.now(); const cw = EL.cheapest(3);
  const avg = (l) => (l.length ? l.reduce((s, x) => s + x.price, 0) / l.length : null);
  // Lille, kompakt prisstrimmel: prisen nu, billigste 3 timer og dagens/morgendagens søjler
  const lvl = p !== null ? priceLevel(p, today) : 'mid';
  const prices = `<section class="card wide elprice">
    <div class="elp-now ${lvl}"><span>Elpris nu</span><b>${kr(p)}</b><small>kr/kWh · ${EL.hasTariffs() ? 'inkl. alt' : 'spot + moms'}</small></div>
    <div class="elp-info"><div><span>Billigst</span><b>${cw ? `kl. ${pad(cw.from.getHours())}–${pad(cw.to.getHours())}` : '–'}</b></div><div><span>Snit i dag</span><b>${kr(avg(today))} kr</b></div>${tom.length ? `<div><span>Snit i morgen</span><b>${kr(avg(tom))} kr</b></div>` : ''}${(() => { const all = today.concat(tom).filter((x) => x.t >= new Date(Date.now() - 3600000)); if (!all.length) return ''; const lo = all.reduce((a, b) => (b.price < a.price ? b : a)); const hi = all.reduce((a, b) => (b.price > a.price ? b : a)); const lab = (x) => `${sameDay(x.t, new Date()) ? '' : 'i morgen '}kl. ${pad(x.t.getHours())}`;
      return `<div class="elp-x"><span>Lavest</span><b class="lo">${kr(lo.price)} kr · ${lab(lo)}</b></div><div class="elp-x"><span>Højest</span><b class="hi">${kr(hi.price)} kr · ${lab(hi)}</b></div>`; })()}</div>
    <div class="elp-bars">${priceBars(tom.length ? today.concat(tom) : today, { labels: true, every: matchMedia('(orientation: portrait)').matches ? 2 : 6, split: true, vals: true })}</div><button class="btn line elp-ref" data-act="elRefresh" aria-label="Opdater">${svg('refresh', 18)}</button></section>`;
  let usage = '';
  if (EL.state.status && !EL.state.status.configured) usage = `<section class="card wide"><b>Elforbrug</b><div class="empty">Forbind Eloverblik under Indstillinger → Strøm.</div></section>`;
  else if (EL.state.usageError && !EL.state.usage.length) usage = `<section class="card wide"><b>Elforbrug</b><div class="err">${esc(EL.state.usageError)}</div></section>`;
  else {
    const ds = EL.days(40);
    if (!ds.length) usage = `<section class="card wide"><b>Elforbrug</b><div class="empty">Henter forbrug …</div></section>`;
    else {
      const last = ds[ds.length - 1]; const m = EL.monthSoFar(); const y = new Date().getFullYear(); const ap = EL.avgPrice();
      const ytd = EL.years().includes(y) ? EL.ytd(y) : null; const ytdPrev = EL.years().includes(y - 1) ? EL.ytd(y - 1) : null;
      const avgDay = ds.slice(-30).reduce((s, d) => s + d.kwh, 0) / Math.min(30, ds.length);
      const dayLbl = sameDay(last.t, addDays(new Date(), -1)) ? 'I går' : `${cap(DAYS_LONG[last.t.getDay()])} ${last.t.getDate()}/${last.t.getMonth() + 1}`;
      const dim = new Date(y, new Date().getMonth() + 1, 0).getDate();
      // Måneden mod samme måned sidste år – de samme dage (1. til og med seneste dag med data)
      const mo = new Date().getMonth(); let curM = 0, prevM = 0, nd = 0;
      for (let k = 1; k <= dim; k++) { const a = EL.dayKwh(y, mo, k); const b = EL.dayKwh(y - 1, mo, k); if (a !== null && b !== null) { curM += a; prevM += b; nd++; } }
      const mDiff = nd && prevM ? Math.round(((curM - prevM) / prevM) * 100) : null;
      const mPrevAll = EL.monthKwh(y - 1, mo);
      const mCmp = mDiff === null ? '' : '<br><b class="' + (mDiff > 0 ? 'up' : 'down') + '">' + (mDiff > 0 ? '+' : '') + mDiff + ' % mod ' + esc(MONTHS[mo].slice(0, 3)) + '. ' + (y - 1) + '</b> <span class="muted">(samme dage)</span>';
      const tile = (cls, lab, big, unit, sub) => `<div class="elt ${cls}"><span>${lab}</span><div><b>${big}</b><i>${unit}</i></div>${sub ? `<small>${sub}</small>` : ''}</div>`;
      const tiles = `<div class="eltiles">
        ${tile('t1', esc(dayLbl), kr(last.kwh, 1), 'kWh', last.cost !== null ? kr(last.cost) + ' kr' : '')}
        ${tile('t2', esc(cap(MONTHS[new Date().getMonth()])) + ' indtil nu', kr(m.kwh, 0), 'kWh', (m.cost !== null ? kr(m.cost, 0) + ' kr' + (m.days ? ` · ca. ${kr((m.cost / m.days) * dim, 0)} kr hele måneden` : '') : '') + mCmp)}
        ${tile('t3', 'I år indtil nu', ytd !== null ? kr(ytd, 0) : '–', 'kWh', ytd !== null && (ap || EL.costYear(y) !== null) ? `${EL.costYear(y) !== null ? kr(EL.costYear(y), 0) : 'ca. ' + kr(ytd * ap, 0)} kr${ytdPrev ? ` · <b class="${ytd > ytdPrev ? 'up' : 'down'}">${ytd > ytdPrev ? '+' : ''}${Math.round(((ytd - ytdPrev) / ytdPrev) * 100)} % mod ${y - 1}</b>` : ''}` : '')}
        ${tile('t4', 'Snit pr. dag', kr(avgDay, 1), 'kWh', ap ? `ca. ${kr(avgDay * ap)} kr · ${kr(ap)} kr/kWh` : '')}
      </div>`;
      usage = `<section class="card wide eluse"><div class="sechead2"><b>Elforbrug</b><span class="small muted">Fra Eloverblik · kommer dagen efter</span></div>${tiles}${elExplorer()}</section>`;
    }
  }
  // Hele siden skal kunne ses uden at scrolle: forbruget fylder resten af højden, priserne en smal stribe
  const elSeg = forbrugSeg();
  if (ui.elPage === 'dist') return `<div class="elpage fit">${elSeg}${elDistribution()}</div>`;
  return `<div class="elpage fit">${elSeg}${usage}${prices}</div>`;
}
// Billige og dyre timer: hvor stor en del af forbruget lå i billige, normale og dyre timer – og hvordan timerne er vurderet
function elDistribution() {
  if (!EL.state.usage.length) return '<section class="card"><div class="empty">Kræver forbrug time for time fra Eloverblik.</div></section>';
  const last = startOfDay(EL.state.usage[EL.state.usage.length - 1].t); const first = startOfDay(EL.state.usage[0].t);
  const PER = [['1', 'Seneste dag', last], ['7', '7 dage', addDays(last, -6)], ['30', '30 dage', addDays(last, -29)], ['all', 'Alt', first]];
  const per = PER.find((x) => x[0] === (ui.elDistPer || '30')) || PER[2];
  const pc = (t) => { const tot = t.cheap + t.mid + t.dear; if (!t.days || tot <= 0) return null; const c = Math.round((t.cheap / tot) * 100), d = Math.round((t.dear / tot) * 100); return { c, m: 100 - c - d, d, kwh: tot, days: t.days }; };
  const bar = (x, cls = '') => `<div class="el3-bar ${cls}"><i class="c" style="width:${x.c}%">${x.c >= 7 ? x.c + ' %' : ''}</i><i class="m" style="width:${x.m}%">${x.m >= 7 ? x.m + ' %' : ''}</i><i class="d" style="width:${x.d}%">${x.d >= 7 ? x.d + ' %' : ''}</i></div>`;
  const x = pc(EL.priceBands(per[2], last));
  const verdict = !x ? '' : x.c >= x.d + 10 ? '👍 Mest i de billige timer' : x.d >= x.c + 10 ? '⚠️ Mest i de dyre timer' : 'Jævnt fordelt';
  const main = x ? `<section class="card el3-main"><div class="el3-top"><div class="seg">${PER.map(([k, l]) => `<button class="${per[0] === k ? 'on' : ''}" data-act="elDistPer" data-v="${k}">${l}</button>`).join('')}</div><b class="el3-v">${verdict}</b></div>
    ${bar(x, 'big')}<div class="el3-legend"><span><i class="c"></i>Billige timer · ${x.c} %</span><span><i class="m"></i>Normale · ${x.m} %</span><span><i class="d"></i>Dyre timer · ${x.d} %</span><span class="muted">${kr(x.kwh, 0)} kWh · ${x.days} ${x.days === 1 ? 'dag' : 'dage'}</span></div></section>`
    : '<section class="card"><div class="empty">Ingen dage med både forbrug og priser i perioden.</div></section>';
  // Uge for uge (kort)
  const weeks = []; for (let w = 3; w >= 0; w--) { const to = addDays(last, -7 * w); const from = addDays(to, -6); const y = pc(EL.priceBands(from, to)); if (y) weeks.push({ lab: `${from.getDate()}/${from.getMonth() + 1}–${to.getDate()}/${to.getMonth() + 1}`, y }); }
  const wk = weeks.length ? `<section class="card el3-wk"><div class="el3-sub">Uge for uge</div>${weeks.map((r) => `<div class="el3-row"><span class="el3-rl">${esc(r.lab)}</span>${bar(r.y)}<span class="el3-rk">${r.y.c} % billigt</span></div>`).join('')}</section>` : '';
  // Sådan er timerne vurderet: et døgn, time for time (vælg dag med pilene)
  const dd = ui.elDistDay ? new Date(ui.elDistDay) : last; const B = EL.dayBands(dd);
  const how = `<section class="card el3-how"><div class="el3-howh"><button class="arr" data-act="elDistDay" data-d="-1" aria-label="Dagen før">‹</button><b>${cap(DAYS_LONG[dd.getDay()])} ${dd.getDate()}. ${MONTHS[dd.getMonth()]}</b><button class="arr" data-act="elDistDay" data-d="1" aria-label="Dagen efter" ${+startOfDay(dd) >= +last ? 'disabled' : ''}>›</button>
      ${B ? `<span class="el3-th"><span>Snit <b>${kr(B.avg, 2)} kr</b></span><span class="c">Billig ≤ <b>${kr(B.lo, 2)}</b></span><span class="d">Dyr ≥ <b>${kr(B.hi, 2)}</b></span></span>` : ''}</div>
    ${B ? `<div class="el3-hours">${B.hours.map((h) => `<div class="el3-hr ${h.cls}" title="kl. ${pad(h.h)}: ${kr(h.p, 2)} kr/kWh · ${kr(h.kwh, 2)} kWh"><span class="el3-hp" style="height:${Math.max(8, (h.p / B.max) * 100)}%"></span><b>${kr(h.p, 2)}</b><small>${pad(h.h)}</small><em style="height:${Math.min(100, (h.kwh / Math.max(...B.hours.map((q) => q.kwh))) * 100)}%"></em></div>`).join('')}</div>
      <div class="el3-legend sm"><span><i class="c"></i>Billig: mindst 10 % under dagens snit</span><span><i class="m"></i>Normal</span><span><i class="d"></i>Dyr: mindst 10 % over</span><span><i class="u"></i>Jeres forbrug</span></div>` : '<div class="empty">Ingen priser eller forbrug for denne dag.</div>'}</section>`;
  return `<div class="el3-page">${main}<div class="el3-grid">${how}${wk}</div></div>`;
}
// Elprisens udvikling over tid (spotpris inkl. moms) – kurve og måneder, ligesom Fremskridt under Træning
function elHistory() {
  if (!EL.hist.days || (!EL.hist.days.length && EL.hist.busy)) { EL.loadPriceHistory().then((ch) => { if (ch && ui.page === 'stroem') softRender(); }); return '<section class="card wide el-hist"><div class="empty">Henter elpriser tilbage i tiden …</div></section>'; }
  EL.loadPriceHistory().then((ch) => { if (ch && ui.page === 'stroem') softRender(); });
  if (!EL.hist.days.length) return `<section class="card wide el-hist"><div class="empty">${esc(EL.hist.err || 'Ingen priser')}</div></section>`;
  const PER = [[92, '3 mdr.'], [183, '6 mdr.'], [365, '1 år'], [730, '2 år'], [0, 'Alt']]; const per = ui.elHistPer ?? 365;
  const today = isoDay(new Date()); const fromD = per ? isoDay(addDays(new Date(), -per)) : '0';
  const days = EL.hist.days.filter((d) => d.d >= fromD && d.d <= today).map((d) => ({ d: d.d, v: d.v * 1.25, lo: d.lo * 1.25, hi: d.hi * 1.25 }));
  if (!days.length) return '<section class="card wide el-hist"><div class="empty">Ingen priser i perioden</div></section>';
  // Lange perioder: ugegennemsnit, så kurven er til at læse
  const pts = days.length > 140 ? (() => { const m = new Map(); days.forEach((d) => { const k = tsWeekKey(new Date(d.d + 'T12:00')); const o = m.get(k) || { s: 0, n: 0 }; o.s += d.v; o.n++; m.set(k, o); }); return [...m].map(([k, o]) => ({ d: k, v: o.s / o.n })); })() : days.map((d) => ({ d: d.d, v: d.v }));
  const avg = days.reduce((s, d) => s + d.v, 0) / days.length;
  const months = new Map(); days.forEach((d) => { const k = d.d.slice(0, 7); const o = months.get(k) || { s: 0, n: 0 }; o.s += d.v; o.n++; months.set(k, o); });
  const ml = [...months].map(([k, o]) => ({ k, v: o.s / o.n }));
  const lo = ml.reduce((m, x) => (x.v < m.v ? x : m), ml[0]); const hi = ml.reduce((m, x) => (x.v > m.v ? x : m), ml[0]);
  const mName = (k) => `${MONTHS[+k.slice(5) - 1].slice(0, 3)} ${k.slice(2, 4)}`;
  // Samme periode året før
  const prev = EL.hist.days.filter((d) => per && d.d >= isoDay(addDays(new Date(), -per - 365)) && d.d <= isoDay(addDays(new Date(), -365)));
  const pAvg = prev.length > days.length * 0.6 ? prev.reduce((s, d) => s + d.v * 1.25, 0) / prev.length : null;
  const chg = pAvg ? ((avg - pAvg) / pAvg) * 100 : null;
  const last = days[days.length - 1];
  const mx = Math.max(...ml.map((x) => x.v));
  const bars = `<div class="elh-bars">${ml.map((x) => `<div class="elh-b${x === lo ? ' lo' : x === hi ? ' hi' : ''}" title="${esc(mName(x.k))}: ${kr(x.v)} kr/kWh"><span><i style="height:${((x.v / mx) * 100).toFixed(0)}%"></i></span><b>${kr(x.v)}</b><small>${esc(mName(x.k))}</small></div>`).join('')}</div>`;
  return `<section class="card wide el-hist">
    <div class="elh-top"><div class="seg">${PER.map(([d, l]) => `<button class="${per === d ? 'on' : ''}" data-act="elHistPer" data-v="${d}">${l}</button>`).join('')}</div><span class="small muted">Spotpris inkl. moms · ${EL.area() === 'DK1' ? 'Vestdanmark' : 'Østdanmark'}</span></div>
    <div class="tp-stats elh-stats"><div><small>Snit i perioden</small><b>${kr(avg)} kr</b></div><div><small>Seneste dag · ${esc(last.d.split('-').reverse().slice(0, 2).join('/'))}</small><b>${kr(last.v)} kr</b></div>${chg !== null ? `<div><small>Mod året før</small><span class="tp-d ${chg < 0 ? 'good' : 'bad'}">${chg > 0 ? '▲ +' : '▼ '}${tpNum(chg, 0)}%</span></div>` : ''}<div><small>Billigste måned</small><b>${esc(mName(lo.k))}</b><span class="muted">${kr(lo.v)} kr</span></div><div><small>Dyreste måned</small><b>${esc(mName(hi.k))}</b><span class="muted">${kr(hi.v)} kr</span></div></div>
    <div class="tp-cw">${tpChart({ title: 'Elpris', unit: 'kr', dec: 2, noDots: pts.length > 40, points: pts })}</div>
    ${bars}
    ${EL.hist.err ? `<div class="small muted">${esc(EL.hist.err)}</div>` : ''}
  </section>`;
}
// Forbrug over tid: time, dag, måned, kvartal, år og akkumuleret – med sammenligning med tidligere år
const YEAR_COL = ['var(--accent)', '#F59E0B', '#A855F7', '#10B981', '#EF4444'];
function groupBars(labels, series, opts = {}) {
  if (opts.conv) series = series.map((x) => ({ ...x, values: x.values.map(opts.conv) }));
  const max = Math.max(0.001, ...series.flatMap((x) => x.values.filter((v) => v !== null))) * 1.08;
  // Tallet står på hver søjle: vandret når der er plads, ellers lodret (mange søjler eller flere år ved siden af hinanden)
  const vert = series.length > 1 || labels.length > 16;
  const fmt = (v) => (v >= 100 ? kr(v, 0) : v >= 10 ? kr(v, v >= 1000 ? 0 : 0) : kr(v, 1));
  return `<div class="elg${opts.dense ? ' dense' : ''}${vert ? ' vert' : ''}">${labels.map((lab, i) => `<div class="elg-c"><div class="elg-b">${series.map((x) => { const v = x.values[i]; return `<i style="height:${v === null ? 0 : Math.max(1.5, (v / max) * 100)}%;background:${x.color}${x.faded ? ';opacity:.55' : ''}" title="${esc(x.name)} · ${esc(lab)}: ${v === null ? '–' : kr(v, v < 10 ? 2 : 0)} kWh">${v === null ? '' : `<b>${fmt(v)}</b>`}</i>`; }).join('')}</div><span>${esc(opts.showLab ? opts.showLab(lab, i) : lab)}</span></div>`).join('')}</div>`;
}
function lineChart(series, xmax, ticks) {
  const W = 1000, H = 260, P = 60; const ymax = Math.max(1, ...series.flatMap((x) => x.points.map((p) => p.y))) * 1.05;
  const X = (x) => P + (x / xmax) * (W - P - 6), Y = (y) => H - 22 - (y / ymax) * (H - 34);
  const grid = [0.25, 0.5, 0.75, 1].map((f) => `<line x1="${P}" x2="${W - 6}" y1="${Y(ymax * f)}" y2="${Y(ymax * f)}" class="elgrid"/><text x="${P - 6}" y="${Y(ymax * f) + 4}" text-anchor="end" class="elax">${Math.round(ymax * f)}</text>`).join('');
  const tk = ticks.map((t) => `<text x="${X(t.x)}" y="${H - 4}" text-anchor="middle" class="elax">${esc(t.label)}</text>`).join('');
  const lines = series.map((x) => `<polyline fill="none" stroke="${x.color}" stroke-width="${x.faded ? 2 : 3.5}" stroke-linejoin="round" ${x.faded ? 'opacity=".7"' : ''} points="${x.points.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ')}"/>`).join('');
  return `<svg class="elline" viewBox="0 0 ${W} ${H}" role="img" aria-label="Akkumuleret forbrug">${grid}${tk}${lines}</svg>`;
}
// Stablede søjler: forbrug (eller kr) i billige, mellem og dyre timer – én søjle pr. periode
function stackBars(labs, rng, unitKr) {
  const rows = rng.map(([a, b]) => EL.bandsRange(a, b));
  const val = (r, k) => (r ? (unitKr ? r['k' + k] : r[k]) : 0);
  const max = Math.max(0.001, ...rows.map((r) => (r ? val(r, 'c') + val(r, 'm') + val(r, 'd') : 0))) * 1.08;
  const BC = { c: '#16A34A', m: '#F59E0B', d: '#E5484D' }; const BL = { c: 'Billige timer', m: 'Mellem', d: 'Dyre timer' };
  const fmt = (x) => (x >= 100 ? kr(x, 0) : kr(x, 1));
  const many = labs.length > 16;
  const bars = `<div class="elg elstk${many ? ' dense' : ''}">${labs.map((lab, i) => { const r = rows[i]; const t = r ? val(r, 'c') + val(r, 'm') + val(r, 'd') : 0;
    return `<div class="elg-c"><div class="elg-b">${t && !many ? `<span class="elstk-t">${fmt(t)}</span>` : ''}<div class="elstk-col" style="height:${t ? Math.max(1.5, (t / max) * 100) : 0}%">${['d', 'm', 'c'].map((k) => { const x = val(r, k); return x > 0 ? `<i style="flex:${x};background:${BC[k]}">${!many && x / max > 0.06 ? `<em>${fmt(x)}</em>` : ''}</i>` : ''; }).join('')}</div></div><span class="elg-l">${many && i % 2 ? '' : esc(lab)}</span></div>`; }).join('')}</div>`;
  const tot = rows.reduce((o, r) => { if (r) ['c', 'm', 'd'].forEach((k) => { o[k] += val(r, k); }); return o; }, { c: 0, m: 0, d: 0 }); const T = tot.c + tot.m + tot.d;
  if (!T) return `<div class="empty">${EL.bandsYear() ? 'Billige og dyre timer kan kun vises for i år.' : 'Henter timepriser og forbrug for i år …'}</div>`;
  return bars + `<div class="st-legend">${['c', 'm', 'd'].map((k) => `<span style="--nc:${BC[k]}"><i></i>${BL[k]} · ${Math.round((tot[k] / T) * 100)} %</span>`).join('')}</div>`;
}
function elExplorer() {
  const v = ui.elView || 'maaned'; const now = new Date();
  // Kroner: præcis pris hvor timepriserne kendes (de seneste ca. 35 dage), ellers et skøn ud fra gennemsnitsprisen
  const unitKr = ui.elUnit === 'kr'; const ap = EL.avgPrice() || 0; const U = unitKr ? 'kr' : 'kWh';
  const conv = (v) => (v === null || v === undefined ? null : unitKr ? v * ap : v);
  const ys = EL.years(); const ref = ui.elRef ? new Date(ui.elRef) : now;
  const views = [['time', 'Time'], ['dag', 'Dag'], ['maaned', 'Måned'], ['kvartal', 'Kvartal'], ['aar', 'År'], ['akk', 'Akkumuleret']];
  const seg = `<div class="seg">${views.map(([id, l]) => `<button data-act="elView" data-v="${id}" aria-pressed="${v === id}">${l}</button>`).join('')}</div>${['dag', 'maaned', 'kvartal', 'aar'].includes(v) ? `<button class="pill elbandbtn" data-act="elStack" aria-pressed="${!!ui.elStack}">${ui.elStack ? '✓ ' : ''}Billige / dyre timer</button>` : ''}<div class="seg"><button data-act="elUnit" data-v="kwh" aria-pressed="${!unitKr}">kWh</button><button data-act="elUnit" data-v="kr" aria-pressed="${unitKr}">kr</button></div>`;
  // Vælg selv, hvilke år der sammenlignes med (tryk på årstallene)
  const refY = v === 'time' ? now.getFullYear() : ref.getFullYear(); const picked = ui.elYears || [];
  const cmpYears = ys.filter((y) => y !== refY);
  const cmpBtn = v === 'time' || v === 'aar' || v === 'fordeling' || v === 'band' || !cmpYears.length ? '' : `<div class="elyrs"><span class="small muted">Sammenlign med</span>${cmpYears.map((y) => `<button class="pill" data-act="elYear" data-y="${y}" aria-pressed="${(v === 'akk' ? picked.length ? picked.includes(y) : y >= refY - 3 : picked.includes(y))}">${y}</button>`).join('')}</div>`;
  const nav = (label) => `<div class="elnav"><button class="arr" data-act="elNav" data-dir="-1" aria-label="Forrige">‹</button><b>${esc(label)}</b><button class="arr" data-act="elNav" data-dir="1" aria-label="Næste">›</button></div>`;
  const prevYears = (y) => picked.filter((x) => x !== y && ys.includes(x)).sort((a, b) => a - b);
  const legend = (list) => (list.length > 1 ? `<div class="st-legend">${list.map((x) => `<span style="--nc:${x.color}"><i></i>${esc(x.name)}</span>`).join('')}</div>` : '');
  // I år: faktisk pris time for time (forbrug × timens pris + abonnement). Tidligere år: skøn ud fra gennemsnitsprisen
  EL.loadYearCost().then((ch) => { if (ch) softRender(); });
  const K = (kwh, real) => { if (!unitKr) return kwh ?? null; const r = real(); return r !== null && r !== undefined ? r : conv(kwh); };
  const tot = (val, label, real = null) => { const ok = unitKr && real !== null; const x = ok ? real : conv(val); return `<div class="eltot"><span>${esc(label)}</span><b>${x === null ? '–' : (unitKr && !ok ? 'ca. ' : '') + kr(x, x < 100 ? 1 : 0)} ${U}</b></div>`; };
  const diff = (a, b, y) => (a !== null && b ? `<div class="eltot"><span>Mod ${y}</span><b class="${a > b ? 'up' : 'down'}">${a > b ? '+' : ''}${Math.round(((a - b) / b) * 100)} %</b></div>` : '');
  let body = '', head = '';
  if (!ys.length && v !== 'time') body = `<div class="empty">${EL.state.histError ? 'Historik: ' + esc(EL.state.histError) + ' – prøver igen om lidt' : 'Henter historik fra Eloverblik …'}</div>`;
  else if (v === 'time') {
    // Uden valgt dag: den seneste dag, Eloverblik har timer for (i dag og ofte i går mangler endnu)
    const lastU = EL.state.usage.length ? EL.state.usage[EL.state.usage.length - 1].t : null;
    const d = startOfDay(ui.elRef ? ref : lastU || ref); const hs = EL.hourly(d);
    head = nav(`${cap(DAYS_LONG[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()]}`);
    let acc = 0; const cum = hs.map((x) => (acc += x.kwh));
    // Strømprisen i samme time som en linje oven på søjlerne (egen skala til højre)
    const pr = hs.map((x) => EL.priceAt(x.t)); const havePr = pr.filter((v) => v !== null);
    const pmax = havePr.length ? Math.max(...havePr) * 1.12 : 1;
    const PX = (i) => ((i + 0.5) / hs.length) * 1000, PY = (v) => 100 - (v / pmax) * 100;
    const segs = []; let cur = []; pr.forEach((v, i) => { if (v === null) { if (cur.length) segs.push(cur); cur = []; } else cur.push(`${PX(i).toFixed(1)},${PY(v).toFixed(1)}`); }); if (cur.length) segs.push(cur);
    const overlay = havePr.length ? `<div class="elpo"><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${segs.map((sg) => `<polyline points="${sg.join(' ')}" fill="none" stroke="#F59E0B" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
      ${pr.map((v, i) => (v === null ? '' : `<i class="elpd" style="left:${(PX(i) / 10).toFixed(2)}%;bottom:${(100 - PY(v)).toFixed(2)}%" title="kl. ${pad(i)}: ${kr(v, 2)} kr/kWh"></i>`)).join('')}
      <span class="elpax t">${kr(pmax, 2)}</span><span class="elpax m">${kr(pmax / 2, 2)}</span><span class="elpax b">0 kr</span></div>` : '';
    const usedPr = hs.map((x, i) => ({ h: i, p: pr[i], kwh: x.kwh })).filter((x) => x.p !== null);
    const wavg = usedPr.length ? usedPr.reduce((a2, x) => a2 + x.p * x.kwh, 0) / Math.max(0.001, usedPr.reduce((a2, x) => a2 + x.kwh, 0)) : null;
    const hi = usedPr.slice().sort((a2, b2) => b2.p - a2.p)[0]; const lo = usedPr.slice().sort((a2, b2) => a2.p - b2.p)[0];
    const prInfo = usedPr.length ? `<div class="elpleg"><span><span class="elsw bar"></span>Forbrug (${U})</span><span><span class="elsw line"></span>Strømpris (kr/kWh)</span><span>Dyreste: kl. ${pad(hi.h)} · ${kr(hi.p, 2)} kr</span><span>Billigste: kl. ${pad(lo.h)} · ${kr(lo.p, 2)} kr</span>${wavg !== null ? `<span><b>Jeres pris i snit: ${kr(wavg, 2)} kr/kWh</b></span>` : ''}</div>` : '<div class="small muted">Strømpriserne for denne dag er ikke hentet endnu.</div>';
    body = hs.length ? `<div class="elpwrap">${groupBars(hs.map((x) => pad(x.t.getHours())), [{ name: 'Forbrug', color: YEAR_COL[0], values: hs.map((x) => (unitKr ? EL.hourCost(x) : x.kwh)) }], { showLab: (l, i) => (i % 3 === 0 ? l : '') })}${overlay}</div>` + prInfo + `<div class="eltots">${tot(acc, 'I alt')}${tot(Math.max(...hs.map((x) => x.kwh)), 'Højeste time')}</div><div class="small muted">Akkumuleret: ${cum.filter((_, i) => i % 6 === 5).map((c, i) => `kl. ${pad(i * 6 + 6)}: ${kr(c, 1)}`).join(' · ')} kWh</div>` : '<div class="empty">Ingen timedata for denne dag (Eloverblik har kun de seneste ca. 30 dage time for time).</div>';
  } else if (v === 'dag') {
    const y = ref.getFullYear(), m = ref.getMonth(); const dim = new Date(y, m + 1, 0).getDate();
    head = nav(`${cap(MONTHS[m])} ${y}`);
    const mk = (yy, i) => ({ name: String(yy), color: YEAR_COL[i], faded: i > 0, values: Array.from({ length: dim }, (_, k) => K(EL.dayKwh(yy, m, k + 1), () => EL.costDay(yy, m, k + 1))) });
    const ser = [mk(y, 0)].concat(prevYears(y).reverse().map((yy, i) => mk(yy, i + 1)));
    body = (ui.elStack ? stackBars(Array.from({ length: dim }, (_, k) => String(k + 1)), Array.from({ length: dim }, (_, k) => [new Date(y, m, k + 1), new Date(y, m, k + 2)]), unitKr) : groupBars(Array.from({ length: dim }, (_, k) => String(k + 1)), ser, { dense: true, showLab: (l, i) => (i % 2 === 0 ? l : '') }) + legend(ser)) + `<div class="eltots">${(() => { const curM = y === now.getFullYear() && m === now.getMonth(); const upto = (yy) => { let t = 0; for (let k = 1; k <= (curM ? dim : dim); k++) { const v = EL.dayKwh(yy, m, k); if (v !== null && (!curM || EL.dayKwh(y, m, k) !== null)) t += v; } return t; };
      // Indeværende måned sammenlignes med de samme dage i de tidligere år (ikke hele måneden)
      return tot(EL.monthKwh(y, m), curM ? 'Indtil nu' : 'I alt', EL.costMonth(y, m)) + ser.slice(1).map((x) => diff(upto(y), upto(+x.name), x.name + (curM ? ' (samme dage)' : ''))).join(''); })()}</div>`;
  } else if (v === 'maaned' || v === 'kvartal') {
    const y = ref.getFullYear(); head = nav(String(y));
    const n = v === 'maaned' ? 12 : 4; const fn = v === 'maaned' ? EL.monthKwh : EL.quarterKwh;
    const labs = v === 'maaned' ? MONTHS.map((x) => cap(x).slice(0, 3)) : ['1. kvt', '2. kvt', '3. kvt', '4. kvt'];
    // Den igangværende måned/kvartal: sammenligningsårene tæller kun til samme dato (seneste dag med tal), så det er periode til dato mod periode til dato
    const DL = EL.state.daily || []; const last = DL.length ? DL[DL.length - 1].t : now; const cur = y === now.getFullYear();
    const curK = cur ? (v === 'maaned' ? last.getMonth() : Math.floor(last.getMonth() / 3)) : -1;
    const toDate = (yy, k) => { const a = v === 'maaned' ? new Date(yy, k, 1) : new Date(yy, k * 3, 1); const e = new Date(yy, last.getMonth(), last.getDate(), 23, 59); let t = 0; let c = 0; DL.forEach((x) => { if (x.t >= a && x.t <= e) { t += x.kwh; c++; } }); return c ? t : null; };
    const mk = (yy, i) => ({ name: String(yy), color: YEAR_COL[i], faded: i > 0, values: Array.from({ length: n }, (_, k) => (i > 0 && k === curK ? K(toDate(yy, k), () => null) : K(fn(yy, k), () => (v === 'maaned' ? EL.costMonth(yy, k) : EL.costQuarter(yy, k))))) });
    const ser = [mk(y, 0)].concat(prevYears(y).reverse().map((yy, i) => mk(yy, i + 1)));
    const pName = curK >= 0 ? (v === 'maaned' ? cap(MONTHS[curK]) : (curK + 1) + '. kvartal') + ` til d. ${last.getDate()}. ${MONTHS[last.getMonth()].slice(0, 3)}.` : '';
    const curCmp = curK >= 0 && ser.length > 1 ? `<div class="small muted">${esc(pName)} sammenlignes med samme dage i ${esc(ser.slice(1).map((x) => x.name).join(', '))}</div>` + ser.slice(1).map((x) => diff(ser[0].values[curK], x.values[curK], `${x.name} · ${pName}`)).join('') : '';
    body = (ui.elStack ? stackBars(labs, labs.map((_, k) => (v === 'maaned' ? [new Date(y, k, 1), new Date(y, k + 1, 1)] : [new Date(y, k * 3, 1), new Date(y, k * 3 + 3, 1)])), unitKr) : groupBars(labs, ser) + legend(ser)) + `<div class="eltots">${curCmp}${tot(EL.yearKwh(y), cur ? 'I år indtil nu' : 'Hele året', EL.costYear(y))}${ser.slice(1).map((x) => diff(cur ? EL.ytd(y) : EL.yearKwh(y), cur ? EL.ytd(+x.name) : EL.yearKwh(+x.name), x.name + (cur ? ' (samme dato)' : ''))).join('')}</div>`;
  } else if (v === 'aar') {
    const ser = [{ name: 'Hele året', color: YEAR_COL[0], values: ys.map((y) => K(EL.yearKwh(y), () => EL.costYear(y))) }, { name: 'Til samme dato', color: YEAR_COL[1], faded: true, values: ys.map((y) => K(EL.ytd(y), () => EL.costYear(y))) }];
    body = (ui.elStack ? stackBars(ys.map(String), ys.map((y) => [new Date(y, 0, 1), new Date(y + 1, 0, 1)]), unitKr) : groupBars(ys.map(String), ser) + legend(ser)) + `<div class="eltots">${ys.slice(-2).length === 2 ? diff(EL.ytd(ys[ys.length - 1]), EL.ytd(ys[ys.length - 2]), ys[ys.length - 2] + ' (samme dato)') : ''}</div>`;
  } else {
    // Akkumuleret i søjler: hver søjle er summen fra 1. januar til og med periodens slutning (dag, måned, kvartal eller år)
    const y = now.getFullYear(); const sub = ui.elAkk || 'maaned';
    const list = [y].concat(picked.length ? prevYears(y).reverse() : ys.filter((x) => x < y).slice(-3).reverse());
    const today = startOfDay(now); const lastD = (EL.state.daily || []).length ? EL.state.daily[EL.state.daily.length - 1].t : today;
    // Summen for år yy til samme dato som `end` (i indeværende år: højst til seneste dag med tal)
    const cum = (yy, end, start) => {
      if (yy === y && start > lastD) return null;
      const e = yy === y && end > lastD ? lastD : new Date(yy, end.getMonth(), end.getDate());
      if (EL.yearKwh(yy) === null) return null;
      return K(EL.ytd(yy, e), () => (yy === y ? EL.costUpto(y, e) : null));
    };
    const segA = `<div class="seg">${[['dag', 'Dag'], ['maaned', 'Måned'], ['kvartal', 'Kvartal'], ['aar', 'År']].map(([id, l]) => `<button data-act="elAkk" data-v="${id}" aria-pressed="${sub === id}">${l}</button>`).join('')}</div>`;
    let labs = [], periods = [], opts = {};
    if (sub === 'dag') {
      const r = ui.elRef ? new Date(ui.elRef) : now; const m = r.getFullYear() === y ? r.getMonth() : now.getMonth(); const dim = new Date(y, m + 1, 0).getDate();
      head = nav(`${cap(MONTHS[m])} ${y}`); labs = Array.from({ length: dim }, (_, k) => String(k + 1));
      periods = labs.map((_, k) => [new Date(y, m, k + 1), new Date(y, m, k + 1)]); opts = { dense: true, showLab: (l, i) => (i % 2 === 0 ? l : '') };
    } else if (sub === 'kvartal') {
      labs = ['1. kvt', '2. kvt', '3. kvt', '4. kvt']; periods = [0, 1, 2, 3].map((q) => [new Date(y, q * 3, 1), new Date(y, q * 3 + 3, 0)]);
    } else if (sub === 'aar') {
      labs = ys.map(String);
    } else {
      labs = MONTHS.map((x) => cap(x).slice(0, 3)); periods = MONTHS.map((_, k) => [new Date(y, k, 1), new Date(y, k + 1, 0)]);
    }
    let ser;
    if (sub === 'aar') ser = [{ name: 'Hele året', color: YEAR_COL[0], values: ys.map((yy) => (yy === y ? cum(y, lastD, new Date(y, 0, 1)) : K(EL.yearKwh(yy), () => null))) }, { name: 'Til samme dato', color: YEAR_COL[1], faded: true, values: ys.map((yy) => cum(yy, lastD, new Date(y, 0, 1))) }];
    else ser = list.map((yy, i) => ({ name: String(yy), color: YEAR_COL[i], faded: i > 0, values: periods.map(([a2, e]) => cum(yy, e, a2)) })).filter((x) => x.values.some((v2) => v2 !== null));
    head = segA + head;
    body = groupBars(labs, ser, opts) + legend(ser) + `<div class="eltots">${tot(EL.ytd(y), 'I år indtil nu', EL.costUpto(y, lastD))}${list.slice(1).map((yy) => diff(EL.ytd(y), EL.ytd(yy), yy + ' (samme dato)')).join('')}</div>`;
  }
  return `<div class="elx"><div class="elx-head">${seg}${head}${cmpBtn}</div>${body}</div>`;
}
function elSettings() {
  const e = settings.el || {}; const st = EL.state.status; const ch = e.change || {};
  const hrs = (sel, k, id) => `<select data-elapp="${id}" data-k="${k}" aria-label="${k === 'from' ? 'Fra' : 'Til'} kl.">${Array.from({ length: 25 }, (_, i) => `<option value="${i}"${+sel === i ? ' selected' : ''}>${pad(i % 24)}</option>`).join('')}</select>`;
  const num = (attr, val, unit, label) => `<label class="el-num"><span>${label}</span><span class="el-in"><input type="text" inputmode="decimal" ${attr} value="${esc(String(val ?? '').replace('.', ','))}" placeholder="0" aria-label="${esc(label)}"><em>${unit}</em></span></label>`;
  const area = e.area || 'auto';
  const conn = !hasProxy() ? ['off', 'Kræver serveren'] : !st ? ['wait', 'Tjekker …'] : st.configured ? (EL.state.usageError ? ['err', 'Fejl'] : ['ok', 'Forbundet']) : ['off', 'Ikke forbundet'];
  const price = `<section class="card el-card"><div class="el-h"><i class="el-ic" style="--c:#EAB308">${svg('stik', 20)}</i><b>Elpris</b></div>
      <div class="el-lab">Prisområde</div>
      <div class="seg el-seg">${[['auto', `Automatisk (${EL.area() === 'DK1' ? 'Vest' : 'Øst'})`], ['DK1', 'Vest'], ['DK2', 'Øst']].map(([v, l]) => `<label class="${area === v ? 'on' : ''}"><input type="radio" name="elarea" data-set="el.area" value="${v}"${area === v ? ' checked' : ''}>${l}</label>`).join('')}</div>
      <div class="el-lab">Dit elselskab${e.supplier ? ` · ${esc(e.supplier)}` : ''}</div>
      <div class="el-grid">${num('data-set="el.markup"', e.markup, 'øre/kWh', 'Tillæg')}${num('data-set="el.sub"', e.sub, 'kr./md.', 'Abonnement')}</div>
      <details class="el-fold"${ch.from ? ' open' : ''}><summary>📅 Prisen ændres${ch.from ? ' ' + esc(ch.from.split('-').reverse().join('/')) : ''}</summary>
        <div class="el-grid"><label class="el-num"><span>Fra dato</span><input type="date" data-set="el.change.from" value="${esc(ch.from || '')}" aria-label="Ny pris fra dato"></label><span></span>${num('data-set="el.change.markup"', ch.markup, 'øre/kWh', 'Nyt tillæg')}${num('data-set="el.change.sub"', ch.sub, 'kr./md.', 'Nyt abonnement')}</div></details>
    </section>`;
  const elo = `<section class="card el-card"><div class="el-h"><i class="el-ic" style="--c:#0EA5E9">${svg('kalender', 20)}</i><b>Eloverblik</b><span class="el-pill ${conn[0]}">${conn[1]}</span></div>
      <div class="el-chips"><span class="el-chip${st && st.configured ? ' on' : ''}">Forbrug</span><span class="el-chip${EL.hasTariffs() ? ' on' : ''}">Nettarif</span></div>
      ${EL.state.usageError ? `<div class="small err">${esc(EL.state.usageError)}</div>` : ''}
      <details class="el-fold"><summary>Sådan forbinder du</summary><ol class="el-steps"><li>eloverblik.dk → Min profil → Datadeling → Opret token.</li><li>Cloudflare → Workers &amp; Pages → easyhome → Settings → Variables and Secrets → Add: <b>Secret</b> med navnet <b>ELOVERBLIK_TOKEN</b>.</li><li>Deploy og vent et minut.</li></ol></details>
    </section>`;
  const apps = `<section class="card wide el-card"><div class="el-h"><i class="el-ic" style="--c:#2E9D5B">${svg('stik', 20)}</i><b>Billig strøm</b></div>
    <div class="el-apps">${elApps().map((a, i, all) => `<div class="el-app${a.on ? '' : ' off'}">
      <div class="el-app-h"><span class="vt-ico">${a.ico}</span><b>${esc(a.name)}</b>
        <span class="el-mv"><button class="fobtn" data-act="elAppMove" data-id="${a.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Flyt ${esc(a.name)} op">${svg('up', 16)}</button><button class="fobtn" data-act="elAppMove" data-id="${a.id}" data-d="1" ${i === all.length - 1 ? 'disabled' : ''} aria-label="Flyt ${esc(a.name)} ned">${svg('down', 16)}</button></span>
        <label class="el-sw" aria-label="Vis ${esc(a.name)}"><input type="checkbox" data-elapp="${a.id}" data-k="on"${a.on ? ' checked' : ''}><i></i></label></div>
      ${a.on ? `<div class="el-app-b"><label class="el-num"><span>Tidsrum</span><span class="el-in el-time">${hrs(a.win[0], 'from', a.id)}<em>–</em>${hrs(a.win[1], 'to', a.id)}</span></label>
        ${a.id === 'bad' ? `<label class="el-num"><span>Varighed</span><select data-elapp="bad" data-k="min">${Array.from({ length: 61 }, (_, v) => v).map((v) => `<option value="${v}"${a.min === v ? ' selected' : ''}>${v} min</option>`).join('')}</select></label>${num('data-elapp="bad" data-k="kwh"', a.kwh10, 'kWh/10 min', 'Forbrug')}`
        : `<label class="el-num"><span>Varighed</span><select data-elapp="${a.id}" data-k="n">${[1, 2, 3, 4, 5, 6, 8].map((v) => `<option value="${v}"${a.n === v ? ' selected' : ''}>${v} ${v === 1 ? 'time' : 'timer'}</option>`).join('')}</select></label>${num(`data-elapp="${a.id}" data-k="kwh"`, a.kwh, 'kWh', 'Forbrug')}`}</div>` : ''}
    </div>`).join('')}</div></section>`;
  return price + elo + apps;
}
// Stilling: én liga ad gangen (den foretrukne først) – swipe eller pile skifter liga
function stLeagues() {
  const fb = settings.football || {};
  const ids = [...new Set([fb.pref, ...(fb.follow || []), ...(fb.leagues || [])])].filter((id) => id && id !== 'nat' && FB.LEAGUES.some((L) => L.id === id));
  return ids.map((id) => FB.LEAGUES.find((L) => L.id === id));
}
function wStilling(size, h = 1, wd = 1) {
  const lgs = stLeagues();
  if (!lgs.length) return cardHead('Stilling') + '<div class="empty">Vælg ligaer under Indstillinger → Fodbold.</div>';
  const n = lgs.length; const idx = (((ui.stIdx || 0) % n) + n) % n; const L = lgs[idx];
  const head = cardHead(L.name, pageArrows('st', idx, n, 'liga'));
  const T = FB.tables[L.id];
  // Live: officiel stilling (hentes hvert 10. min) + dagens kampe i gang
  if (hasProxy()) { const at0 = T && T.at; FB.loadTable(L.id).then(() => { const T2 = FB.tables[L.id]; if (T2 && T2.at !== at0) setTimeout(softRender, 0); });
    const ms = FB.matchesOn(L.id, new Date()); const liveNow = ms.some((m) => m.state === 'in' || (m.state === 'pre' && Math.abs(m.date - Date.now()) < 15 * 60000));
    FB.loadMonths(L.id, [new Date()], liveNow ? 60000 : 30 * 60000).then((x) => { if (x) setTimeout(softRender, 0); }); }
  if (!T || !T.at) return head + '<div class="empty">Henter stillingen …</div>';
  const LG = FB.liveGroups(L.id);
  if (!LG.length) return head + '<div class="empty">Ingen stilling lige nu.</div>';
  const favIds = ((settings.football || {}).teams || []).filter((t) => t.lg === L.id).map((t) => t.id); // kun hold, der følges i netop denne liga
  const wide = wd >= 2; const num = (v) => (v === null || v === undefined ? '' : v);
  const hdr = `<div class="st-row st-h${wide ? ' wide' : ''}"><span>#</span><span></span>${wide ? '<span>K</span><span>V</span><span>U</span><span>T</span>' : ''}<span>+/-</span><span>P</span></div>`;
  const row = (t) => `<div class="st-row${wide ? ' wide' : ''}${favIds.includes(t.id) ? ' st-fav' : ''}${t.note ? ' noted' : ''}"${t.note ? ` style="--nc:${esc(t.note.color)}" title="${esc(t.note.text)}"` : ''}><span class="st-rk">${num(t.rank)}</span><span class="st-tm">${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : ''}<b data-abbr="${esc(t.abbr || t.name)}">${esc(t.name)}</b>${t.live ? `<span class="st-live ${t.live.res}${t.live.state === 'in' ? ' on' : ''}">${esc(t.live.score)}</span>` : ''}</span>${wide ? `<span>${num(t.gp)}</span><span>${num(t.w)}</span><span>${num(t.d)}</span><span>${num(t.l)}</span>` : ''}<span>${t.gd > 0 ? '+' : ''}${num(t.gd)}</span><span class="st-p">${num(t.pts)}</span></div>`;
  // Forklaring på farverne (mesterskab, Europa, op- og nedrykning)
  const notes = new Map(); LG.forEach((g) => g.rows.forEach((t) => { if (t.note && !notes.has(t.note.text)) notes.set(t.note.text, t.note.color); }));
  const legend = notes.size ? `<div class="st-legend">${[...notes].map(([t, c]) => `<span style="--nc:${esc(c)}"><i></i>${esc(t)}</span>`).join('')}</div>` : '';
  // Lave kort: start ved holdet I følger (én plads over), så det altid kan ses. Kun hele rækker vises
  const from = (g) => { if (h > 1 || LG.length > 1) return 0; const i = g.rows.findIndex((t) => favIds.includes(t.id)); return Math.max(0, i - 1); };
  return head + `<div class="st-wrap${h === 1 ? ' low' : ''}" data-trim>${LG.map((g) => `${LG.length > 1 && g.name ? `<div class="fb-sub">${esc(g.name)}</div>` : ''}${hdr}${g.rows.slice(from(g)).map(row).join('')}`).join('')}${legend}</div>`;
}
function fodboldSettings() {
  const fb = settings.football || { leagues: [], teams: [] };
  const lgs = fb.leagues || []; const favKeys = (fb.teams || []).map((t) => t.id + '|' + t.lg);
  const chip = (t) => `<button class="fbchip" data-act="fbTeam" data-lg="${esc(t.lg)}" data-id="${esc(t.id)}" aria-pressed="${favKeys.includes(t.id + '|' + t.lg)}">${t.logo ? `<img src="${esc(t.logo)}" alt="" loading="lazy">` : ''}<span>${esc(t.short || t.name)}</span></button>`;
  const leagueSec = (L) => { const on = lgs.includes(L.id); const teams = ui.fbTeams && ui.fbTeams[L.id];
    if (on && !teams && hasProxy()) FB.teamsOf(L.id).then((ts) => { ui.fbTeams = { ...(ui.fbTeams || {}), [L.id]: ts }; if (ui.page === 'indstillinger') renderMain(); }).catch(() => { ui.fbTeams = { ...(ui.fbTeams || {}), [L.id]: [] }; if (ui.page === 'indstillinger') renderMain(); });
    const fol = (fb.follow || []).includes(L.id);
    return on ? `<div class="fblg"><b>${esc(L.name)}</b><div class="fbchips">${teams ? (teams.length ? teams.map(chip).join('') : '<span class="small muted">Kunne ikke hente holdene</span>') : '<span class="small muted">Henter hold …</span>'}</div></div>` : ''; };
  const prefOpts = [].concat((fb.follow || []).map((id) => ({ id, name: (FB.LEAGUES.find((L) => L.id === id) || {}).name || id }))).filter(Boolean);
  const prefSel = prefOpts.length > 1 ? `<label class="inl">Står øverst<select data-set="football.pref" aria-label="Foretrukken liga">${prefOpts.map((o) => `<option value="${o.id}"${(fb.pref || prefOpts[0].id) === o.id ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>` : '';
  const on = (settings.sport && settings.sport.on) || [];
  const sports = `<section class="card"><b>Sportsgrene</b><div class="choices">${SP.SPORTS.map((x) => `<button class="pill" data-act="spToggle" data-id="${x.id}" aria-pressed="${on.includes(x.id)}">${on.includes(x.id) ? '✓' : '+'} ${x.ico} ${esc(x.name)}</button>`).join('')}</div></section>`;
  return sports + `<section class="card"><b>Fodbold · ligaer</b><div class="choices">${[{ id: 'nat', name: 'Landsholdet' }].concat(FB.LEAGUES).map((L) => `<button class="pill" data-act="fbLeague" data-id="${L.id}" aria-pressed="${lgs.includes(L.id)}">${lgs.includes(L.id) ? '✓' : '+'} ${esc(L.name)}</button>`).join('')}</div></section>
    <section class="card"><b>Favorithold</b>${!hasProxy() ? needProxyMsg('Fodbold') : ''}
      ${lgs.includes('nat') ? `<div class="fblg"><b>Landsholdet</b><div class="fbchips">${FB.NATIONAL.map(chip).join('')}</div></div>` : ''}
      ${FB.LEAGUES.map(leagueSec).join('') || ''}${!lgs.length ? '<span class="small muted">Vælg en liga først</span>' : ''}</section>`;
}
// Dagens ret: stort billede, navn, tid og om der er handlet ind. Efter kl. 20 vises morgendagens ret.
function wDagensRet(size, h = 1, wd = 1) {
  const wait = madroStatus('Dagens ret'); if (wait) return wait;
  const now = new Date(); const tomorrow = now.getHours() >= 20;
  const day = tomorrow ? addDays(startOfDay(now), 1) : startOfDay(now);
  const ms = MD.mealsOn(day); const m = ms.find((x) => !x.note) || ms[0];
  const label = tomorrow ? 'I morgen' : 'Dagens ret';
  if (!m) return `<button class="dret empty-day" data-act="mdOpen" data-sub="madplan"><span class="dret-in"><span class="dret-top"><span class="dret-lab">${label}</span></span><span class="dret-txt"><b>Ingen ret planlagt</b><span>Tryk for at åbne madplanen</span></span></span></button>`;
  const bg = m.image ? `background-image:url('${esc(m.image)}')` : m.art ? `background-image:linear-gradient(135deg,${m.art[0]},${m.art[1]})` : '';
  const st = m.status ? `<i class="mdst ${m.status.cls}" title="${esc(m.status.text)}">${m.status.cls === 'done' ? '✓' : m.status.cls === 'wait' ? m.status.n : '🛒'}</i><span class="dret-st">${esc(m.status.text)}</span>` : '';
  const kick = [m.theme, m.time, m.servings ? m.servings + ' pers.' : ''].filter(Boolean).join(' · ');
  return `<button class="dret" style="${bg}" ${m.id ? `data-act="mdRecipe" data-id="${esc(m.id)}"` : 'data-act="mdOpen" data-sub="madplan"'}>
    <span class="dret-in"><span class="dret-top"><span class="dret-lab">${label}</span><span class="dret-stw">${st}</span></span>
    <span class="dret-txt">${kick ? `<span class="dret-kick">${esc(kick)}</span>` : ''}<b>${esc(m.title)}</b>${m.note && m.sub ? `<span class="dret-intro dret-sub">${esc(m.sub)}</span>` : ''}${m.intro && shapeKind(wd, h) !== 'tiny' ? `<span class="dret-intro">${esc(m.intro)}</span>` : ''}${ms.length > 1 ? `<span class="dret-more">+ ${esc(ms.filter((x) => x !== m).map((x) => x.title).join(', '))}</span>` : ''}</span></span></button>`;
}
function wIndkob(size, h = 1, wd = 1) {
  const wait = madroStatus('Indkøbsliste'); if (wait) return wait;
  const items = MD.openItems();
  const head = cardHead('Indkøbsliste', `<span class="small muted">${items.length ? items.length + (items.length === 1 ? ' vare' : ' varer') : ''}</span>`);
  const add = `<form class="shopadd" data-shopadd><input type="text" name="v" placeholder="Tilføj vare, fx 2 l mælk" aria-label="Tilføj vare til indkøbslisten" enterkeyhint="done" autocomplete="off"><button class="btn primary" aria-label="Tilføj">+</button></form>`;
  if (!items.length) return head + '<div class="empty">Listen er tom.</div>' + add;
  const cols = Math.min(3, wd, shapeKind(wd, h) === 'big' ? 2 : 3);
  const amt0 = (x) => [x.amount != null && x.amount !== '' ? String(x.amount).replace('.', ',') : '', x.unit || ''].join(' ').trim();
  // Lave kort: varerne som små brikker i butikkens rækkefølge (farve = kategori)
  if (h === 1) {
    const sortedItems = items.slice().sort((p, q) => MC.CATS.indexOf(MC.catOf(p)) - MC.CATS.indexOf(MC.catOf(q)));
    return head + `<div class="shopchips" data-trim>${sortedItems.map((x) => `<span class="shopchip" style="--cc:${MC.catColor(MC.catOf(x))}"><i aria-hidden="true"></i>${esc(x.name)}${amt0(x) ? ` <em>${esc(amt0(x))}</em>` : ''}</span>`).join('')}</div>` + add;
  }
  const amt = (x) => [x.amount != null && x.amount !== '' ? String(x.amount).replace('.', ',') : '', x.unit || ''].join(' ').trim();
  // Opdelt i kategorier i samme rækkefølge som i Madro (gangen gennem butikken)
  const groups = new Map(); items.forEach((x) => { const c = MC.catOf(x); if (!groups.has(c)) groups.set(c, []); groups.get(c).push(x); });
  const order = [...groups.keys()].sort((p, q) => MC.CATS.indexOf(p) - MC.CATS.indexOf(q));
  const block = (c) => `<div class="scat" style="--cc:${MC.catColor(c)}"><div class="scat-h"><span aria-hidden="true">${MC.CAT_EMO[c] || '🛒'}</span><b>${esc(c)}</b><span class="scat-n">${groups.get(c).length}</span></div>${groups.get(c).map((x) => `<div class="shopitem"><i aria-hidden="true"></i><span class="si-name">${esc(x.name)}</span>${amt(x) ? `<span class="si-amt">${esc(amt(x))}</span>` : ''}</div>`).join('')}</div>`;
  // Kategorierne fordeles i rækkefølge ned gennem spalterne, så de bliver nogenlunde lige lange
  const colsArr = Array.from({ length: cols }, () => ({ n: 0, c: [] }));
  const total = order.reduce((n, c) => n + groups.get(c).length + 1, 0); let k = 0;
  order.forEach((c) => { const sz = groups.get(c).length + 1; if (k < cols - 1 && colsArr[k].n && colsArr[k].n + sz / 2 > total / cols) k++; colsArr[k].c.push(c); colsArr[k].n += sz; });
  return head + `<div class="shoplist cats" style="--cols:${cols}">${colsArr.map((x) => `<div class="scol">${x.c.map(block).join('')}</div>`).join('')}</div>` + add;
}

// Køkkentimer: tryk på en tid for at starte. Flere timere kan køre samtidig.
const TM_PRESETS = [1, 3, 5, 10, 15, 20, 30, 45, 60];
function wTimer(size, h = 1, wd = 1) {
  const ts = TM.timers();
  const presets = (n) => `<div class="tmp" style="--c:${n}">${TM_PRESETS.slice(0, n * 3 - 1).map((m) => `<button data-act="tmStart" data-m="${m}">${m >= 60 ? m / 60 + ' t' : m + ' min'}</button>`).join('')}<button class="tm-any" data-act="tmPickOpen" aria-label="Vælg en anden tid">${svg('timer', 18)}<span>Andet</span></button></div>`;
  if (!ts.length) return cardHead('Timer nedtælling') + presets(wd >= 2 && h === 1 ? 5 : 3);
  const row = (t) => {
    const l = TM.left(t); const pct = t.total ? Math.max(0, Math.min(100, (l / t.total) * 100)) : 0;
    return `<div class="tmr${t.done ? ' done' : ''}${t.paused ? ' paused' : ''}">
      <div class="tmr-top"><span class="tmr-l">${esc(t.label)}</span><b data-tleft="${t.id}">${t.done ? 'Færdig!' : TM.fmt(l)}</b></div>
      <i class="tmr-bar"><i data-tbar="${t.id}" style="width:${pct}%"></i></i>
      <div class="tmr-btns">${t.done ? `<button class="tm-stop" data-act="tmRm" data-id="${t.id}">Stop</button><button data-act="tmAdd" data-id="${t.id}" data-m="1">+1 min</button>` : `<button data-act="tmToggle" data-id="${t.id}" aria-label="${t.paused ? 'Fortsæt' : 'Pause'}">${t.paused ? fillSvg('play', 16) : fillSvg('pause', 16)}</button><button data-act="tmAdd" data-id="${t.id}" data-m="1">+1 min</button><button data-act="tmRm" data-id="${t.id}" aria-label="Slet timer">✕</button>`}</div>
    </div>`;
  };
  return cardHead('Timer nedtælling') + `<div class="tmlist">${ts.map(row).join('')}<div class="tmmore">${presets(Math.min(5, Math.max(3, wd * 3)))}</div></div>`;
}
// Vælg en vilkårlig tid: tast cifre som på et telefon-ur (fx 1-2-3-0 = 12 min 30 sek)
function tmPickDigits() { return (ui.tmPick || '').replace(/^0+/, '').slice(-6); }
function tmPickParts() { const d = tmPickDigits().padStart(6, '0'); return { h: +d.slice(0, 2), m: +d.slice(2, 4), s: +d.slice(4, 6) }; }
function renderTmPicker() {
  let el = document.getElementById('tmPicker');
  if (ui.tmPick === undefined || ui.tmPick === null) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'tmPicker'; el.className = 'tmpick-shade'; el.addEventListener('click', (e) => { if (e.target === el) { ui.tmPick = null; renderTmPicker(); } }); document.body.appendChild(el); }
  const p = tmPickParts(); const any = p.h || p.m || p.s;
  const seg = (v, l) => `<span class="tps"><b>${String(v).padStart(2, '0')}</b><small>${l}</small></span>`;
  el.innerHTML = `<div class="tmpick" role="dialog" aria-modal="true" aria-label="Vælg tid til timeren">
    <div class="tp-disp ${any ? '' : 'empty'}">${seg(p.h, 'timer')}<i>:</i>${seg(p.m, 'min')}<i>:</i>${seg(p.s, 'sek')}</div>
    <div class="tp-quick">${[[5, '+5 min'], [10, '+10 min'], [30, '+30 min'], [60, '+1 t']].map(([m, l]) => `<button data-act="tmPickAdd" data-m="${m}">${l}</button>`).join('')}</div>
    <div class="tp-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<button data-act="tmKey" data-k="${k}">${k}</button>`).join('')}<button data-act="tmKey" data-k="00">00</button><button data-act="tmKey" data-k="0">0</button><button data-act="tmBack" aria-label="Slet sidste ciffer">⌫</button></div>
    <div class="tp-foot"><button class="btn line" data-act="tmPickClose">Annuller</button><button class="btn primary" data-act="tmPickStart" ${any ? '' : 'disabled'}>Start</button></div>
  </div>`;
}
function timerTick() {
  TM.tick(); seekTick(); ipTick();
  TM.timers().forEach((t) => {
    const el = document.querySelector(`[data-tleft="${t.id}"]`); if (el) el.textContent = t.done ? 'Færdig!' : TM.fmt(TM.left(t));
    const bar = document.querySelector(`[data-tbar="${t.id}"]`); if (bar && t.total) bar.style.width = Math.max(0, Math.min(100, (TM.left(t) / t.total) * 100)) + '%';
  });
  const chip = document.getElementById('tmChip'); const run = TM.timers().filter((t) => !t.done && !t.paused);
  if (chip && run.length) chip.querySelector('b').textContent = TM.fmt(Math.min(...run.map(TM.left)));
  // Alarm-boks, der kan ses på alle sider
  const done = TM.timers().filter((t) => t.done);
  let box = document.getElementById('tmAlarm');
  if (!done.length) { if (box) box.remove(); return; }
  if (!box) { box = document.createElement('div'); box.id = 'tmAlarm'; box.className = 'tmalarm'; box.setAttribute('role', 'alert'); document.body.appendChild(box); }
  const txt = `⏰ ${done.map((t) => t.label).join(', ')} – tiden er gået!`;
  if (box.dataset.txt !== txt) { box.dataset.txt = txt; box.innerHTML = `<span>${esc(txt)}</span><button data-act="tmStopAll">Stop</button>`; }
}

// Somfy: screens udenfor – op, stop, "my" og ned for hver, og for alle på én gang
function wScreens(size, h = 1, wd = 1, x = {}) {
  const st = SF.state;
  if (!hasProxy()) return cardHead('Screens') + needProxyMsg('Somfy');
  if (!st.checked) return cardHead('Screens') + '<div class="empty">Henter fra Somfy …</div>';
  if (st.configured === false) return cardHead('Screens') + '<div class="empty">Somfy er ikke sat op endnu (Indstillinger → Forbindelse).</div>';
  if (st.error && !st.devices.length) return cardHead('Screens') + `<div class="empty">${esc(st.error)}</div>`;
  if (!st.devices.length) return cardHead('Screens') + '<div class="empty">Ingen screens fundet i Somfy.</div>';
  // En screen, der kan trækkes ned (alle screens på én gang), og to knapper: Helt oppe / Helt nede
  {
    const urls = st.devices.map((d) => d.url).join('|'); const cs = st.devices.map((d) => SF.posNow(d)).filter((v) => v !== null && v !== undefined);
    const v = ui.sfDragV ?? (cs.length ? Math.round(cs.reduce((a, b) => a + +b, 0) / cs.length / 5) * 5 : 0); const busy = st.devices.some((d) => st.busy[d.url]);
    const lbl = v <= 2 ? 'Helt oppe' : v >= 98 ? 'Helt nede' : `${v}% nede`;
    return cardHead('Screens', `<span class="small muted">${st.devices.length > 1 ? st.devices.length + ' stk.' : esc(st.devices[0].label)}</span>`) + `<div class="sfw2${busy ? ' busy' : ''}">
      <div class="sfw2-scr" data-sfdrag="1" style="--v:${v}" role="slider" aria-label="Træk screens ned" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}">
        <span class="sfw2-box"></span><span class="sfw2-win"><span class="sfw2-fab"><i class="sfw2-bar"></i></span></span><b class="sfw2-lbl">${esc(lbl)}</b></div>
      <div class="sfw2-btns"><button class="btn line" data-act="sfPreset" data-urls="${esc(urls)}" data-v="0" aria-pressed="${v <= 2}">Helt oppe</button><button class="btn line" data-act="sfPreset" data-urls="${esc(urls)}" data-v="100" aria-pressed="${v >= 98}">Helt nede</button></div></div>`;
  }
  // eslint-disable-next-line no-unreachable
  const presets = (settings.somfyPresets && settings.somfyPresets.length ? settings.somfyPresets : SF.DEFAULT_PRESETS);
  const btns = (urls, d, all = false) => {
    const k = urls.join('|'); const busy = urls.some((u) => st.busy[u]);
    const devs = st.devices.filter((x) => urls.includes(x.url));
    return `<span class="sfb sfp${busy ? ' busy' : ''}">${presets.map((p) => `<button data-act="sfPreset" data-urls="${esc(k)}" data-v="${esc(String(p.v))}" aria-pressed="${devs.length > 0 && devs.every((x) => SF.atPreset(x, p.v))}">${esc(p.name)}</button>`).join('')}<button class="sfstop" data-act="sfCmd" data-urls="${esc(k)}" data-cmd="stop" aria-label="Stop">${fillSvg('stop', 12)}</button></span>`;
  };
  const rows = st.devices.map((d) => `<div class="sfrow${d.available ? '' : ' off'}"><span class="sfname"><b title="${esc(d.label)}">${esc(d.label)}</b>${SF.stateText(d) ? `<small>${esc(SF.stateText(d))}</small>` : ''}</span>${btns([d.url], d)}</div>`).join('');
  const mode = x.mode || 3; // 1 = kun alle samlet, 2 = kun hver for sig, 3 = begge
  if (mode === 1) {
    const sts = st.devices.map(SF.stateText).filter(Boolean); const same = sts.length && sts.every((t) => t === sts[0]);
    return cardHead('Screens', `<span class="small muted">${st.devices.length} stk.</span>`) + `<div class="sfone ${wd >= 2 * h ? 'one-row' : 'grid2'}" style="--cols:${wd >= 2 * h ? presets.length : Math.min(3, Math.max(2, Math.ceil(presets.length / 2)))};--prow:${wd >= 2 * h ? 1 : Math.ceil(presets.length / Math.min(3, Math.max(2, Math.ceil(presets.length / 2))))}"><span class="sfname"><b>Alle screens</b>${same ? `<small>${esc(sts[0])}</small>` : ''}</span>${st.devices.some((d) => !d.rts && d.commands.includes('setClosure')) ? `<input class="sfslider sfh sfw" type="range" min="0" max="100" step="5" value="${(() => { const p = st.devices.filter((d) => d.closure != null); return p.length ? Math.round(p.reduce((a, d) => a + +d.closure, 0) / p.length / 5) * 5 : 0; })()}" data-sfposall="1" aria-label="Hvor langt nede – alle screens">` : ''}${btns(st.devices.map((d) => d.url), null, true)}</div>`;
  }
  const all = mode === 3 && st.devices.length > 1 ? `<div class="sfrow sfall"><span class="sfname"><b>Alle</b></span>${btns(st.devices.map((d) => d.url), null, true)}</div>` : '';
  return cardHead('Screens') + `<div class="sflist${wd < 2 ? ' sfstack' : ''}${h < 2 ? ' sflow' : ''}">${all}${rows}</div>`;
}

// Inspiration: en ret fra kogebogen ad gangen, skifter hvert 20. sekund
function wInspiration(size, h = 1, wd = 1, x = null) {
  const wait = madroStatus('Inspiration'); if (wait) return wait;
  const meal = (x && x.meal) || '';
  const list = MD.state.all.filter((r) => MD.mealMatch(r, meal));
  if (!list.length) return cardHead('Inspiration') + `<div class="empty">${MD.state.all.length ? 'Ingen opskrifter med ' + esc(meal.toLowerCase()) + '.' : 'Henter opskrifter …'}</div>`;
  const n = list.length; const idx = ((ui.inspIdx % n) + n) % n; const r = list[idx];
  const kind = shapeKind(wd, h);
  const bg = r.image ? `background-image:url('${esc(r.image)}')` : `background-image:linear-gradient(135deg,${r.art[0]},${r.art[1]})`;
  const kick = [r.theme, r.time].filter(Boolean).join(' · ');
  return `<div class="insp" style="${bg}"><div class="insp-in">
    <div class="whead"><span class="lab">Prøv noget nyt${meal ? ' · ' + esc(meal.toLowerCase()) : ''}</span><span class="parrows"><button class="arr" data-act="wStep" data-scope="insp" data-dir="-1" aria-label="Forrige opskrift">‹</button><button class="arr" data-act="wStep" data-scope="insp" data-dir="1" aria-label="Næste opskrift">›</button></span></div>
    <div class="nbar insp-bar" aria-hidden="true"><i id="inspBar" style="width:${Math.max(0, 100 - ((Date.now() - ui.inspAt) / 200))}%"></i></div>
    <button class="insp-go" data-act="mdRecipe" data-id="${esc(r.id)}">${kick ? `<span class="insp-kick">${esc(kick)}</span>` : ''}<b>${esc(r.title)}</b>${r.intro && kind !== 'tiny' ? `<span class="insp-intro">${esc(r.intro)}</span>` : ''}</button>
  </div></div>`;
}

function wNed(size, h = 1, wd = 1) {
  const list = countdowns();
  if (!list.length) return '<div class="cdcard"><div class="cdinner">' + cardHead('Nedtælling') + '<div class="empty">Vælg nedtællinger under Indstillinger → Nedtælling.</div></div></div>';
  const n = list.length; const idx = ((ui.cdIdx % n) + n) % n; const c = list[idx];
  // Brede, lave kort: flere nedtællinger ved siden af hinanden
  const k = h === 1 && wd >= 2 ? Math.min(n, wd + (wd >= 3 ? 1 : 0)) : 1;
  if (k > 1) {
    const show = Array.from({ length: k }, (_, i) => list[(idx + i) % n]);
    return `<div class="cdcard"><div class="cdinner cd-bare"><div class="cdmulti" style="--k:${k}">${show.map((x) => { const im = cdImage(x); return `<div class="cdm${im ? ' img' : ''}"${im ? ` style="background-image:url('${esc(im)}')"` : ''}><div class="cdm-n">${x.days < 0 ? '✓' : x.days}</div><div class="cdl">${cdLabel(x)}</div></div>`; }).join('')}</div></div></div>`;
  }
  const img = cdImage(c);
  if (document.documentElement.classList.contains('ds2')) // Mockup E: hele kortet i pastel – navnet øverst, tallet stort, "dage" under; med billede fylder billedet kortet og teksten står hvid
    return `<div class="ex-cd${img ? ' img' : ''}">${img ? `<i class="ex-cdi" style="background-image:url('${esc(img)}')"></i>` : ''}<span class="ex-cdl">${esc(c.name)}</span><div><b class="ex-cdn">${c.days < 0 ? '✓' : c.days}</b><span class="ex-cdu">${c.days < 0 ? 'overstået' : c.days === 0 ? 'i dag!' : c.days === 1 ? 'dag' : 'dage'}</span></div></div>`;
  // Kun tallet og "dage til …" – intet andet
  return `<div class="cdcard ${img ? 'has-img' : ''}" ${img ? `style="background-image:url('${img}')"` : ''}>
    <div class="cdinner cd-bare"><div class="cdw"><div class="cdn">${c.days < 0 ? '✓' : c.days}</div><div class="cdl">${cdLabel(c)}</div></div></div></div>`;
}
const cdLabel = (c) => c.days < 0 ? esc(c.name) + ' er overstået' : c.days === 0 ? esc(c.name) + ' – i dag!' : (c.days === 1 ? 'dag til ' : 'dage til ') + esc(c.name.toLowerCase());

const WRENDER = { billeder: wBilleder, kamera: wKamera, lys: wLys, vits: wVits, viden: wViden, vand: wVand, bilen: wBilen, auskema: wAuSkema, aulektier: wAuLektier, beskeder: wBeskeder, traening: wTraening, holdsport: wHoldsport, trafik: wTrafik, todo: wTodo, vasketid: wVasketid, elpris: wElpris, elforbrug: wElforbrug, stilling: wStilling, fodbold: wFodbold, naeste: wNaeste, dagensret: wDagensRet, nyhed1: wNyhed1, timer: wTimer, screens: wScreens, madplan: wMadplan, indkob: wIndkob, inspiration: wInspiration, uge: wUge, vejr: wVejr, steder: wSteder, nyheder: wNyheder, sonos: wSonos, tv: wTv, nedtaelling: wNed };

function pageForside() {
  const inLayout = (id) => curLayout().some((x) => x.id === id);
  const edit = ui.editing ? `<section class="card editpanel">
      <div class="row" style="justify-content:space-between"><span class="lab">${isPhone() ? `Telefonens forside${settings.phoneLayout ? ` · <button class="linkbtn" data-act="resetMyLayout">start forfra</button>` : ''}` : meMember() ? `${esc(gen(meMember().name))} forside${settings.layouts && settings.layouts[settings.me] ? ` · <button class="linkbtn" data-act="resetMyLayout">brug familiens forside</button>` : ''}` : 'Familiens forside'}</span><span class="wopt" role="group" aria-label="Størrelse på kortene">${[[3, 'Store'], [4, 'Mellem'], [5, 'Små']].map(([v, l]) => `<button data-act="gridCols" data-v="${v}" aria-pressed="${gcols() === v}">${l}</button>`).join('')}</span></div>
      ${!isPhone() && curLayout().some((x) => x.x && x.y) ? `<div class="row" style="gap:8px"><button class="btn line" data-act="freeReset">Saml kortene</button></div>` : ''}
      <div class="choices">${Object.entries(WIDGETS).filter(([id]) => widgetOn(id)).map(([id, name]) => `<button class="pill" data-act="toggleW" data-id="${id}" aria-pressed="${inLayout(id)}">${inLayout(id) ? '✓' : '+'} ${esc(name)}</button>`).join('')}</div>
    </section>` : '';
  const cards = curLayout().filter((x) => WIDGETS[x.id] && widgetOn(x.id)).map((x) => {
    const [w, h] = isPhone() ? phoneShape(x) : shapeOf(x);
    // Størrelse: telefon har faste former; ellers et gitter på op til 5 i bredden og 4 i højden – tryk på feltet for den ønskede størrelse
    const picker = ui.editing && ui.sizeFor === x.id ? (isPhone() ? `<div class="shapes" role="group" aria-label="Størrelse på ${esc(WIDGETS[x.id])}">${PHONE_SHAPES.map(([sw, sh]) => `<button class="shape" data-act="shape" data-id="${x.id}" data-w="${sw}" data-h="${sh}" aria-pressed="${sw === w && sh === h}" aria-label="${sw} gange ${sh} kvadrater">${shapeIcon(sw, sh)}<span>${sw}×${sh}</span></button>`).join('')}</div>`
      : `<div class="shapegrid" role="group" aria-label="Størrelse på ${esc(WIDGETS[x.id])}"><div class="sg-cells">${[1, 2, 3, 4].map((sh) => [1, 2, 3, 4, 5].map((sw) => `<button class="sg-c${sw <= w && sh <= h ? ' in' : ''}${sw === w && sh === h ? ' on' : ''}${sw > gcols() ? ' over' : ''}" data-act="shape" data-id="${x.id}" data-w="${sw}" data-h="${sh}" aria-label="${sw} gange ${sh}" aria-pressed="${sw === w && sh === h}"></button>`).join('')).join('')}</div><b class="sg-l">${w}×${h}</b></div>`) : '';
    return `
    <section class="card w" data-wid="${x.id}" ${FIT.includes(x.id) ? `data-fit data-h="${h}"` : ''} style="--w:${w};--h:${h}${freePos(x, w) ? `;grid-column:${freePos(x, w).c} / span ${Math.min(w, gcols())};grid-row:${x.y} / span ${h}` : ''}">
      ${ui.editing ? `<div class="wbar"><button class="handle" aria-label="Træk for at flytte ${esc(WIDGETS[x.id])}">${GRIP}Flyt</button><span class="nm">${esc(WIDGETS[x.id])}</span>
        ${x.id === 'screens' ? `<span class="wopt" role="group" aria-label="Betjening">${[[1, 'Alle samlet'], [2, 'Hver for sig'], [3, 'Begge']].map(([v, l]) => `<button data-act="wOpt" data-id="screens" data-k="mode" data-v="${v}" aria-pressed="${(x.mode || 3) === v}">${l}</button>`).join('')}</span>` : ''}
        ${x.id === 'naeste' ? `<select class="wsel" data-wsel="naeste" data-k="count" aria-label="Antal aftaler">${[['', 'Så mange som muligt'], ...[1, 2, 3, 4, 5, 6].map((v) => [String(v), v === 1 ? 'Den næste + én til' : v + ' aftaler'])].map(([v, l]) => `<option value="${v}"${String(x.count || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>` : ''}
        ${x.id === 'uge' ? `<select class="wsel" data-wsel="uge" data-k="days" aria-label="Antal dage">${[['', 'Automatisk'], ...[1, 2, 3, 4, 5, 6, 7].map((v) => [String(v), v === 1 ? '1 dag' : v + ' dage'])].map(([v, l]) => `<option value="${v}"${String(x.days || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>` : ''}
        ${x.id === 'sonos' && S.state.players.length ? `<select class="wsel" data-wsel="sonos" data-k="room" aria-label="Afspiller">${[['', 'Afspiller: som på Musik'], ...S.state.players.map((p) => [p.id, 'Afspiller: ' + p.name])].map(([v, l]) => `<option value="${esc(v)}"${(x.room || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
        ${x.id === 'billeder' ? `<select class="wsel" data-wsel="billeder" data-k="src" aria-label="Billeder">${[['', 'Alle billeder'], ['me', meMember() ? meMember().name + 's billeder' : 'Profilens billeder'], ['up', 'Uploadede'], ['album', 'iCloud-album']].map(([v, l]) => `<option value="${v}"${(x.src || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>` : ''}
        ${x.id === 'kamera' && CM.state.cams.length ? `<select class="wsel" data-wsel="kamera" data-k="cam" aria-label="Kamera">${[['', 'Alle kameraer'], ...CM.state.cams.map((c) => [c.id, c.name])].map(([v, l]) => `<option value="${esc(v)}"${(x.cam || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
        ${x.id === 'sonos' ? `<select class="wsel" data-wsel="sonos" data-k="skin" aria-label="Udseende">${[['', 'Udseende: som i Indstillinger'], ['std', 'Sonos-afspiller'], ['wheel', 'iPod-afspiller']].map(([v, l]) => `<option value="${v}"${(x.skin || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>` : ''}
        ${x.id === 'lys' && LY.list().length ? `<select class="wsel" data-wsel="lys" data-k="room" aria-label="Rum"><option value="">Alle rum</option>${lyRooms().map((r) => `<option value="${esc(r.name)}"${(x.room || '') === r.name ? ' selected' : ''}>${esc(r.name)} (hjul)</option>`).join('')}</select>` : ''}
        ${x.id === 'sonos' ? `<select class="wsel" data-wsel="sonos" data-k="fav" aria-label="Favoritter">${[['', 'Alle favoritter'], ['radio', 'Kun radio'], ['playlist', 'Kun playlister'], ['podcast', 'Kun podcasts']].map(([v, l]) => `<option value="${v}"${(x.fav || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>` : ''}
        ${x.id === 'todo' ? `<select class="wsel" data-wsel="todo" data-k="who" aria-label="Hvis opgaver">${[['', 'Hele familien'], ['me', 'Den valgte på skærmen'], ...members().map((m) => [m.id, m.name])].map(([v, l]) => `<option value="${esc(v)}"${(x.who || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
        ${x.id === 'fodbold' ? `<select class="wsel" data-wsel="fodbold" data-k="show" aria-label="Vis">${[['', 'Dagens kampe'], ...((settings.football || {}).teams || []).map((t) => ['t:' + t.id, 'Næste kamp: ' + t.name]), ...((settings.football || {}).leagues || []).map((lg) => ['r:' + lg, 'Næste runde: ' + ((FB.LEAGUES.find((L) => L.id === lg) || {}).name || lg)])].map(([v, l]) => `<option value="${esc(v)}"${(x.show || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
        ${x.id === 'inspiration' ? `<select class="wsel" data-wsel="inspiration" data-k="meal" aria-label="Måltid">${['', ...MD.MEALS].map((m) => `<option value="${m}"${(x.meal || '') === m ? ' selected' : ''}>${m || 'Alle måltider'}</option>`).join('')}</select>` : ''}
        ${(x.id === 'auskema' || x.id === 'aulektier') && AU.state.kids.length > 1 ? `<select class="wsel" data-wsel="${x.id}" data-k="kid" aria-label="Barn">${[['', 'Begge børn'], ...AU.state.kids.map((k) => [String(k.id), auFirst(k)])].map(([v, l]) => `<option value="${esc(v)}"${String(x.kid || '') === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
        ${x.id === 'madplan' ? `<span class="wopt" role="group" aria-label="Antal dage">${[[1, '1 dag'], [5, '5 dage']].map(([v, l]) => `<button data-act="wOpt" data-id="madplan" data-k="days" data-v="${v}" aria-pressed="${(x.days || 5) === v}">${l}</button>`).join('')}</span>` : ''}
        <button class="sz" data-act="sizeFor" data-id="${x.id}" aria-expanded="${ui.sizeFor === x.id}" aria-label="Vælg størrelse (nu ${w} gange ${h})">${shapeIcon(w, h)}<span>${w}×${h}</span></button>
        <button class="x" data-act="toggleW" data-id="${x.id}" aria-label="Fjern ${esc(WIDGETS[x.id])}">×</button>${picker}</div>` : ''}
      ${WRENDER[x.id](sizeKey(w), h, w, x)}
    </section>`;
  }).join('');
  const me = meMember();
  // Tilpas forside: tomme felter vises stiplet, så man kan se, hvor et kort kan lægges (også under de nuværende kort)
  let slots = '';
  if (ui.editing && !isPhone()) { const L = curLayout().filter((x) => WIDGETS[x.id] && widgetOn(x.id)); const cols = gcols(); const area = L.reduce((n, x) => { const [w, h] = shapeOf(x); return n + Math.min(w, cols) * h; }, 0);
    const maxR = L.reduce((m, x) => Math.max(m, (x.y || 0) + shapeOf(x)[1] - 1), Math.ceil(area / cols)); slots = '<div class="gslot" aria-hidden="true"></div>'.repeat(Math.max(0, cols * (maxR + 2) - area)); }
  return `${edit}<div class="gridwrap"><div class="grid ${ui.editing ? 'editing' : ''}" id="grid" style="--gcols:${gcols()}">${cards ? cards + slots : '<div class="empty">Forsiden er tom. Tryk "Tilpas forside" og vælg kort.</div>'}</div></div>`;
}
function themePicker() {
  return `<div class="themes">${THEME_ORDER.map((id) => {
    const t = id === 'auto' ? null : THEMES[id];
    const dT = THEMES[normTheme(ap('dayTheme'))]; const nT = THEMES[normTheme(ap('nightTheme'), true)];
    const sw = t ? [t.bg, t.card, t.accent, t.pastel1] : [dT.bg, dT.card, nT.bg, nT.card];
    const cur = ap('theme') === 'auto' ? 'auto' : normTheme(ap('theme'));
    return `<button class="theme" data-act="setTheme" data-theme="${id}" aria-pressed="${cur === id}"><span class="sw">${sw.map((c) => `<i style="background:${c}"></i>`).join('')}</span>${esc(themeLabel(id))}</button>`;
  }).join('')}</div>`;
}

/* ---------- Kalender ---------- */
function pageKalenderUge(seg) {
  const today = startOfDay(new Date());
  // Telefon: 3 dage ad gangen fra i dag; ellers hele ugen
  const ph = isPhone(); const ws = ph ? addDays(today, ui.calWeek * 3) : weekStart(ui.calWeek);
  const days = (ph ? [0, 1, 2] : [0, 1, 2, 3, 4, 5, 6]).map((i) => addDays(ws, i));
  const we = days[days.length - 1];
  const title = ph ? `${ws.getDate()}. ${MONTHS[ws.getMonth()].slice(0, 3)} – ${we.getDate()}. ${MONTHS[we.getMonth()].slice(0, 3)}` : `Uge ${isoWeek(ws)} · ${ws.getDate()}. ${MONTHS[ws.getMonth()].slice(0, 3)} – ${we.getDate()}. ${MONTHS[we.getMonth()].slice(0, 3)}`;
  const meK0 = meMember(); const cals = settings.calendars.filter((c) => c.url && (!meK0 || !c.owner || c.owner === meK0.id));
  const meK = meMember();
  return `<div class="ptitle"><h1>Kalender</h1><span class="muted" style="font-weight:700">${esc(title)}</span>
      <div class="tools">${seg}<button class="btn" data-act="calPrev" aria-label="Forrige uge">‹</button><button class="btn" data-act="calToday">I dag</button><button class="btn" data-act="calNext" aria-label="Næste uge">›</button><button class="btn line" data-act="calRefresh" aria-label="Hent kalenderen nu">${svg('refresh', 18)}</button></div></div>
    ${D.cal && D.cal.demo ? '<div class="empty">Viser eksempler. Tilføj jeres kalendere under Indstillinger → Kalendere.</div>' : ''}
    ${D.cal && D.cal.errors.length ? `<div class="err">${esc(D.cal.errors.map((e) => e.cal + ': ' + e.msg).join(' · '))}</div>` : ''}
    ${calTimeGrid(days, today)}
    ${calFilter(cals)}`;
}
// Ugen flyttes: den valgte dag og månedsvisningen følger med
function calWkSync(dir) {
  if (isPhone()) return;
  const d = addDays(ui.calDay ? new Date(ui.calDay + 'T00:00') : startOfDay(new Date()), 7 * dir); ui.calDay = isoDay(d);
  const t = new Date(); const md = (d.getFullYear() - t.getFullYear()) * 12 + d.getMonth() - t.getMonth(); const off = ui.calMon || 0;
  if (md < off) ui.calMon = md; else if (md > off + 1) ui.calMon = md - 1;
}
// Knapperne til at vælge kalendere (og To do) til og fra
// Vægskærmen: alle kalenderfiltre samlet i ét "Filter", der folder ud – vælg til og fra
function calFilter(cals) {
  const inner = calLegend(cals); if (!kalGroupOn()) return inner;
  const n = (inner.match(/aria-pressed="true"/g) || []).length; const all = (inner.match(/aria-pressed=/g) || []).length;
  return `<div class="cal-flt${ui.calFlt ? ' open' : ''}"><button class="cal-fltb" data-act="calFlt" aria-expanded="${!!ui.calFlt}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filter<em>${n}/${all}</em></button>${ui.calFlt ? `<div class="cal-fltpop">${inner}</div>` : ''}</div>`;
}
function calLegend(cals) {
  return `<div class="legend"><button class="caltd-btn" data-act="calTodo" aria-pressed="${!!settings.calTodo}">✅ To do</button>${cals.length ? calGroups(cals).map((g) => { const on = g.ids.some((id) => !(settings.calHidden || []).includes(id)); return `<button class="lchip${on ? '' : ' off'}" data-act="calShow" data-id="${esc(g.ids.join(','))}" aria-pressed="${on}" style="--c:${esc(g.color)};--l:${lighten(g.color)}"><i></i>${esc(g.name)}</button>`; }).join('') : ''}${[['ts', 'Træning', '#EF4444'], ['hs', 'Holdsport', '#0EA5E9'], ['aula', 'Aula', '#6366F1']].filter(([id]) => D.cal && D.cal.events.some((e) => e.cal === id)).map(([id, name, c]) => { const on = !(settings.calHidden || []).includes(id); return `<button class="lchip${on ? '' : ' off'}" data-act="calShow" data-id="${id}" aria-pressed="${on}" style="--c:${c};--l:${lighten(c)}"><i></i>${name}</button>`; }).join('')}</div>`;
}
// Kalender: måned til venstre (prikker = aftaler) og den valgte dags aftaler som liste til højre – som Træning
function pageKalender() {
  if (ui.calView === undefined) ui.calView = settings.calViewLast || 'uge'; // sidste valg huskes pr. skærm
  const seg = `<div class="seg cal-seg">${[['dag', 'Dag'], ['arb', 'Man–fre'], ['uge', 'Uge']].map(([v, l]) => `<button class="${(ui.calView || 'uge') === v ? 'on' : ''}" data-act="calView" data-v="${v}">${l}</button>`).join('')}</div>`;
  const today = startOfDay(new Date());
  const week = ui.calView !== 'dag'; const ph = isPhone(); // ugevisning er standard
  const ws0 = weekStart(ui.calWeek || 0);
  // Ugevisning: den valgte dag følger ugen (pile/swipe flytter ugen)
  let day = ui.calDay ? new Date(ui.calDay + 'T00:00') : today;
  if (week && !ph && (day < ws0 || day >= addDays(ws0, 7))) day = ws0 <= today && today < addDays(ws0, 7) ? today : ws0;
  const meK0 = meMember(); const cals = settings.calendars.filter((c) => c.url && (!meK0 || !c.owner || c.owner === meK0.id));
  // Måneder: den viste måned og den næste
  const off = ui.calMon || 0; const m0 = new Date(today.getFullYear(), today.getMonth() + off, 1);
  const wsSel = addDays(day, -((day.getDay() + 6) % 7));
  const monthHtml = (mm) => {
    const lead = (mm.getDay() + 6) % 7; const dim = new Date(mm.getFullYear(), mm.getMonth() + 1, 0).getDate();
    const cells = []; let wd = 0;
    const wkCell = (dt) => { const mon = addDays(dt, -((dt.getDay() + 6) % 7)); return `<button class="cal-wk${week && sameDay(mon, wsSel) ? ' on' : ''}" data-act="calWeekPick" data-v="${isoDay(mon)}" aria-label="Uge ${isoWeek(mon)}">${isoWeek(mon)}</button>`; };
    cells.push(wkCell(mm)); for (let i = 0; i < lead; i++) cells.push('<span></span>'); wd = lead;
    for (let d = 1; d <= dim; d++) { const dt = new Date(mm.getFullYear(), mm.getMonth(), d); const evs = eventsOn(dt, true);
      if (wd === 7) { cells.push(wkCell(dt)); wd = 0; } wd++;
      const cols = [...new Set(evs.map((e) => e.color || '#888'))].slice(0, 3); const inWk = week && dt >= wsSel && dt < addDays(wsSel, ui.calView === 'arb' ? 5 : 7);
      cells.push(`<button class="ts-cd cal-cd${(!week && sameDay(dt, day)) ? ' on' : ''}${inWk ? ' wk' : ''}${sameDay(dt, today) ? ' today' : ''}${dt < today ? ' past' : ''}" data-act="calDay" data-v="${isoDay(dt)}" aria-label="${d}. ${MONTHS[dt.getMonth()]}${evs.length ? ` – ${evs.length} aftaler` : ''}">${d}${cols.length ? `<span class="cal-dots">${cols.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</span>` : ''}</button>`); }
    return `<div class="ts-mon"><div class="ts-mh">${esc(cap(MONTHS[mm.getMonth()]))} ${mm.getFullYear()}</div><div class="ts-mg cal-mg"><small>Uge</small>${['M', 'T', 'O', 'T', 'F', 'L', 'S'].map((w) => `<small>${w}</small>`).join('')}${cells.join('')}</div></div>`;
  };
  const mnav = `<div class="ts-mnav"><button class="arr" data-act="calMon" data-dir="-1" aria-label="Forrige måned">‹</button>${off || !sameDay(day, today) ? '<button class="linkbtn" data-act="calMon" data-dir="0">I dag</button>' : '<span></span>'}<button class="arr" data-act="calMon" data-dir="1" aria-label="Næste måned">›</button></div>`;
  // Kommende aftaler (de næste 7 dage)
  const now = new Date(); const up = []; for (let i = 0; i < 7 && up.length < 12; i++) { const d = addDays(today, i); eventsOn(d, true).filter((e) => e.end > now && sameDay(e.start < startOfDay(d) ? d : e.start, d)).sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start)).forEach((e) => { if (up.length < 12) up.push([d, e]); }); }
  // Kommende – delt op pr. person (og Fælles): hver får sin kolonne med de næste aftaler
  const evOwner = (ev) => { if (ev.hs || ev.ts || ev.db) return ev.hsMember || ''; if (ev.au) { const m = members().find((mm) => { const k = aulaKidOf(mm.id); return k && (ev.auKids || []).includes(k.id); }); return m ? m.id : ''; } const c = settings.calendars.find((x) => x.id === ev.cal); return (c && c.owner) || ''; };
  const upAll = []; for (let i = 0; i < 14; i++) { const d = addDays(today, i); eventsOn(d, true).filter((e) => e.end > now && sameDay(e.start < startOfDay(d) ? d : e.start, d)).sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start)).forEach((e) => upAll.push([d, e])); }
  const whoCols = [...(meK0 ? [meK0] : members()), { id: '', name: 'Fælles', color: '#64748B' }];
  const upItem = ([d, e]) => `<button class="ts-mi cal-mi${sameDay(d, day) ? ' on' : ''}" ${evRef(e)} style="--c:${esc(e.color || '#888')}"><b>${esc(sameDay(d, today) ? 'I dag' : sameDay(d, addDays(today, 1)) ? 'I morgen' : cap(DAYS[d.getDay()]).slice(0, 3) + ' ' + d.getDate() + '/' + (d.getMonth() + 1))} ${e.allDay ? '' : hhmm(e.start)}</b><span>${esc(e.title)}</span></button>`;
  // Kommende – én liste pr. dag: tiden stort til venstre, titel og kilde, den næste aftale fremhævet
  const upMine = upAll.filter(([, ev]) => !meK0 || [meK0.id, ''].includes(evOwner(ev)));
  const upDays = []; upMine.forEach(([d, e]) => { let g = upDays.find((x) => sameDay(x.d, d)); if (!g) { if (upDays.length >= 7) return; g = { d, es: [] }; upDays.push(g); } g.es.push(e); });
  const upNext = (upMine.find(([, e]) => !e.allDay && e.start > now) || [])[1];
  const upWho = (e) => ((e.hs || e.ts || e.db || e.au) ? (evWho(e) || evSrc(e)) : evSrc(e));
  const upLbl = (d) => (sameDay(d, today) ? 'I dag' : sameDay(d, addDays(today, 1)) ? 'I morgen' : `${DAYS_LONG[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`);
  const upRow = (e) => { const run = e.start <= now && !e.allDay; return `<button class="cu-r${e === upNext ? ' next' : ''}${run ? ' run' : ''}" ${evRef(e)} style="--c:${esc(e.color || '#888')}${run ? `;--p:${Math.max(0, Math.min(100, (now - e.start) / Math.max(1, e.end - e.start) * 100)).toFixed(1)}%` : ''}"><span class="cu-t">${e.allDay ? '<small>Hele<br>dagen</small>' : hhmm(e.start)}</span><span class="cu-m"><b>${esc(e.title)}</b><small>${esc(run ? `${upWho(e)} · til ${hhmm(e.end)}` : upWho(e))}</small></span></button>`; };
  const upHtml = `<div class="hs-dh">Kommende</div>${upDays.length ? `<div class="cu-days">${upDays.map((g) => `<div class="cu-day"><div class="cu-dh"><span>${esc(upLbl(g.d))}</span><button class="cu-n" data-act="calDay" data-v="${TD.iso(g.d)}">${g.es.length} ${g.es.length === 1 ? 'aftale' : 'aftaler'} ›</button></div>${g.es.slice(0, 8).map(upRow).join('')}</div>`).join('')}</div>` : '<div class="small muted cal-upn">Intet de næste 14 dage</div>'}`;
  // Den valgte dag
  const evs = eventsOn(day, true).sort((a, b) => a.start - b.start);
  const allDay = evs.filter((e) => e.allDay || (e.start <= day && e.end >= addDays(day, 1)));
  const timed = evs.filter((e) => !allDay.includes(e));
  const parts = [['Morgen', 0, 12], ['Middag', 12, 17], ['Aften', 17, 24]];
  const row = (e) => `<div class="cal-row${e.end < now ? ' past' : ''}${e.start <= now && e.end > now ? ' now' : ''}" ${evRef(e)} style="--c:${esc(e.color || '#888')}"><span class="ts-rt"><b>${e.start < day ? 'Fortsat' : hhmm(e.start)}</b><small>${e.end > addDays(day, 1) ? '' : hhmm(e.end)}</small></span><span class="ts-rm"><b>${esc(e.title)}</b><small>${esc([e.who, e.location].filter(Boolean).join(' · '))}</small></span></div>`;
  // I dag: tidslinje som på kalenderkortet (overståede små og blege, i gang toner ud, "nu", den næste størst, senere vokser, når de nærmer sig)
  const tlRow = (e, cls, style) => `<div class="tl-ev ${cls}" ${evRef(e)} style="--c:${esc(e.color || 'var(--accent)')};${style}"><time>${e.start < day ? 'Fortsat' : hhmm(e.start)}${e.end > addDays(day, 1) ? '' : '–' + hhmm(e.end)}</time><b>${esc(e.title)}</b>${(e.location || e.who) ? `<small>${esc([e.location ? e.location.split(/\n|,/)[0] : '', e.who].filter(Boolean).join(' · '))}</small>` : ''}</div>`;
  const dayTl = () => {
    const nowMs = now.getTime(); const done = timed.filter((e) => e.end.getTime() <= nowMs); const on = timed.filter((e) => e.start.getTime() <= nowMs && e.end.getTime() > nowMs); const up = timed.filter((e) => e.start.getTime() > nowMs);
    let h = done.map((e) => tlRow(e, 'done', '')).join('');
    h += on.map((e) => tlRow(e, 'on', `--o:${(0.3 + 0.7 * Math.max(0, Math.min(1, (e.end - nowMs) / Math.max(1, e.end - e.start)))).toFixed(2)}`)).join('');
    h += `<div class="tl-now"><i></i><b>${hhmm(now)}</b></div>`;
    h += up.map((e, i) => (i === 0 ? tlRow(e, 'next', '') : tlRow(e, 'later', `--s:${Math.max(0, Math.min(1, 1 - (e.start.getTime() - nowMs) / 3600000 / 12)).toFixed(2)}`))).join('') || '<div class="tl-none">Ingen flere aftaler i dag</div>';
    return `<div class="tl-list cal-tl">${h}</div>`;
  };
  const list = !ph && kalGroupOn() ? calTimeGrid([day], today) : timed.length && sameDay(day, today) ? dayTl() : timed.length ? parts.map(([l, a, b]) => { const xs = timed.filter((e) => { const h = e.start < day ? 0 : e.start.getHours(); return h >= a && h < b; }); return xs.length ? `<div class="ts-part"><div class="hs-dh">${l}</div>${xs.map(row).join('')}</div>` : ''; }).join('') : '';
  const tds = settings.calTodo ? todoEvents(day, addDays(day, 1)) : [];
  const menu = settings.calMenu === false ? '' : dayMenu(day);
  const dayTitle = sameDay(day, today) ? 'I dag' : sameDay(day, addDays(today, 1)) ? 'I morgen' : sameDay(day, addDays(today, -1)) ? 'I går' : cap(DAYS_LONG[day.getDay()]);
  return `<div class="ts-page2 cal-page">
    <aside class="card ts-left cal-top"><div class="cal-ctl">${mnav}</div><div class="ts-lsc">${monthHtml(m0)}${monthHtml(new Date(m0.getFullYear(), m0.getMonth() + 1, 1))}${ph ? '' : monthHtml(new Date(m0.getFullYear(), m0.getMonth() + 2, 1))}${ph ? upHtml : ''}</div></aside>
    ${week ? (() => { const days = (ph ? [0, 1, 2].map((i) => addDays(today, (ui.calWeek || 0) * 3 + i)) : (ui.calView === 'arb' ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6]).map((i) => addDays(ws0, i))); const a0 = days[0]; const z = days[days.length - 1];
      return `<section class="card ts-right cal-right cal-wkv${ui.calSlide ? (ui.calSlide > 0 ? ' slidel' : ' slider') : ''}" data-swipe="cal">
      <div class="ts-rh"><b>Uge ${isoWeek(a0)} <span class="muted">${a0.getDate()}. ${esc(MONTHS[a0.getMonth()].slice(0, 3))} – ${z.getDate()}. ${esc(MONTHS[z.getMonth()].slice(0, 3))}</span></b>${seg}<span class="parrows"><button class="arr" data-act="calPrev" aria-label="Forrige uge">‹</button><button class="arr" data-act="calNext" aria-label="Næste uge">›</button></span><button class="btn line" data-act="calRefresh" aria-label="Hent kalenderen nu">${svg('refresh', 18)}</button></div>
      ${D.cal && D.cal.errors.length ? `<div class="err">${esc(D.cal.errors.map((e) => e.cal + ': ' + e.msg).join(' · '))}</div>` : ''}
      ${calTimeGrid(days, today)}
      ${calFilter(cals)}
    </section>`; })() : `<section class="card ts-right cal-right${ui.calSlide ? (ui.calSlide > 0 ? ' slidel' : ' slider') : ''}" data-swipe="cal">
      <div class="ts-rh"><b>${esc(dayTitle)} <span class="muted">${day.getDate()}. ${esc(MONTHS[day.getMonth()])}${day.getFullYear() !== today.getFullYear() ? ' ' + day.getFullYear() : ''}</span></b>${seg}<span class="parrows"><button class="arr" data-act="calStep" data-dir="-1" aria-label="Dagen før">‹</button><button class="arr" data-act="calStep" data-dir="1" aria-label="Dagen efter">›</button></span><button class="btn line" data-act="calRefresh" aria-label="Hent kalenderen nu">${svg('refresh', 18)}</button></div>
      ${D.cal && D.cal.errors.length ? `<div class="err">${esc(D.cal.errors.map((e) => e.cal + ': ' + e.msg).join(' · '))}</div>` : ''}
      <div class="ts-list cal-list">
        ${allDay.length || tds.length ? `<div class="cal-all">${allDay.concat(tds).map((e) => `<div class="ev${e.todo ? ' tdev' : ''}${e.done ? ' done' : ''}" ${evRef(e)} style="${evStyle(e)}">${esc(e.title)}${e.who ? ` <span class="cal-who">· ${esc(e.who)}</span>` : ''}</div>`).join('')}</div>` : ''}
        ${list || (allDay.length || tds.length ? '' : '<div class="empty">Ingen aftaler denne dag.</div>')}
        ${menu ? `<div class="cal-menu">${menu}</div>` : ''}
      </div>
      ${calFilter(cals)}
    </section>`}${ph || kalGroupOn() ? '' : `<section class="card cal-up">${upHtml}</section>`}</div>`;
}
// Ugen som timegitter: heldagsaftaler øverst, aftaler placeret efter klokkeslæt, dagens menu nederst
const CAL_HH0 = 52; // højde pr. time i px (udgangspunkt)
// Timehøjden tilpasses, så kl. 7–22 fylder kalenderens synlige højde (tidligere/senere kan ses ved at scrolle)
const calHH = () => ui.calHH || (kalGroupOn() ? 76 : CAL_HH0); // vægskærmen: højere timer, så kasserne kan læses
let calRefs = [];
const calMap = new Map();
const evRef = (e) => `data-act="calEv" data-i="${refIdx(calRefs, calMap, [e.uid || e.id || '', e.title, e.start && +e.start, e.end && +e.end, e.calId || e.cal || ''].join('|'), e)}" role="button" tabindex="0"`;
// Kalenderen som kasser (i stedet for tidsgitter): én kolonne pr. dag, tiden stort til venstre,
// en aftale i gang fyldes op efterhånden som tiden løber, den næste lyser lavendel
function calBoxCols(days, today, timedOnly = false) {
  const now = new Date(); const nx = CAL_NEXT();
  const isNx = (e) => nx && nx.title === e.title && +nx.start === +e.start;
  const box = (e, d) => { const run = !e.allDay && e.start <= now && e.end > now; const p = run ? Math.max(0, Math.min(100, (now - e.start) / Math.max(1, e.end - e.start) * 100)) : 0;
    const who = (e.hs || e.ts || e.db || e.au) ? (evWho(e) || evSrc(e)) : evSrc(e);
    return `<button class="cu-r cb-r${run ? ' run' : isNx(e) ? ' next' : ''}${e.end <= now ? ' past' : ''}${e.todo ? ' tdev' : ''}" ${evRef(e)} style="--c:${esc(e.color || '#888')}${run ? `;--p:${p.toFixed(1)}%` : ''}"><span class="cu-t">${e.allDay || e.todo ? '<small>Hele<br>dagen</small>' : e.start < d ? '<small>Fortsat</small>' : hhmm(e.start)}</span><span class="cu-m"><b>${esc(e.title)}</b><small>${esc(run ? `til ${hhmm(e.end)} · ${who}` : [e.allDay || e.start < d ? '' : `til ${hhmm(e.end)}`, who].filter(Boolean).join(' · '))}</small></span></button>`; };
  const col = (d) => { const all = eventsOn(d, true).filter((e) => !e.todo || !timedOnly).sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start)); const es = timedOnly ? all.filter((e) => !e.allDay && !(e.start <= d && e.end >= addDays(d, 1))) : all;
    const lbl = sameDay(d, today) ? 'I dag' : sameDay(d, addDays(today, 1)) ? 'I morgen' : DAYS[d.getDay()];
    return `<div class="cb-col${sameDay(d, today) ? ' today' : ''}${d < today ? ' old' : ''}${d.getDay() % 6 === 0 ? ' we' : ''}">${timedOnly ? '' : `<div class="cb-h"><small>${esc(lbl)}</small><b>${d.getDate()}.</b></div>`}<div class="cb-list">${es.map((e) => box(e, d)).join('') || '<div class="cb-none">Fri</div>'}</div></div>`; };
  return `<div class="cb-grid${timedOnly ? ' one' : ''}" style="--n:${days.length}">${days.map(col).join('')}</div>`;
}
// Filteret lukker, når man trykker uden for det
document.addEventListener('click', (e) => { if (ui.calFlt && !(e.target.closest && e.target.closest('.cal-flt'))) { ui.calFlt = false; renderMain(false); } });
// Urstregen løber ned over kalenderen (opdateres hvert halve minut uden at tegne siden om)
setInterval(() => { const hh = calHH(); const n = new Date(); document.querySelectorAll('.tg-now[data-s0],.tg-nowall[data-s0]').forEach((el) => { el.style.top = ((n - +el.dataset.s0) / 3600000) * hh + 'px'; const sp = el.querySelector('span'); if (sp) sp.textContent = hhmm(n); }); }, 30000);
function calTimeGrid(days, today) {
  const CAL_HH = calHH();
  const now0 = Date.now(); const keepPast = kalGroupOn(); const evs = days.map((d) => eventsOn(d, true).filter((e) => keepPast || !sameDay(d, today) || e.allDay || e.end.getTime() > now0)); // i dag: overståede aftaler vises ikke (på vægskærmen vises de blege)
  const allDay = evs.map((l, i) => l.filter((e) => e.allDay || (e.start <= startOfDay(days[i]) && e.end >= addDays(startOfDay(days[i]), 1))));
  const timed = evs.map((l, i) => l.filter((e) => !allDay[i].includes(e)));
  const cols = `grid-template-columns:52px repeat(${days.length},minmax(0,1fr))`;
  const head = `<div class="tg-row tg-head" style="${cols}"><span></span>${days.map((d) => `<div class="${sameDay(d, today) ? 'today' : ''}${d.getDay() === 0 || d.getDay() === 6 ? ' we' : ''}"><small>${cap(DAYS[d.getDay()]).slice(0, 3)}</small> <b>${d.getDate()}.</b></div>`).join('')}</div>`;
  const ad = allDay.some((l) => l.length) ? `<div class="tg-row tg-all" style="${cols}"><span class="tg-lab">Hele<br>dagen</span>${allDay.map((l) => `<div>${l.map((e) => `<div class="ev" ${evRef(e)} style="${evStyle(e)}">${esc(e.title)}</div>`).join('')}</div>`).join('')}</div>` : '';
  const hours = Array.from({ length: 24 }, (_, h) => `<span class="tg-h" style="top:${h * CAL_HH}px">${h ? pad(h) + ':00' : ''}</span>`).join('');
  const now = new Date();
  const body = days.map((d, i) => {
    const s0 = startOfDay(d).getTime();
    const items = timed[i].map((e) => ({ e, a: Math.max(0, (e.start - s0) / 3600000), b: Math.min(24, (e.end - s0) / 3600000) })).sort((x, y) => x.a - y.a || y.b - x.b);
    // Overlappende aftaler: en aftale, der starter senere, lægges oven på den forrige og rykkes lidt ind (så begge kan læses).
    // Kun aftaler, der starter på samme tid, står ved siden af hinanden og deler bredden.
    const IND = 18; const SAME = 10 / 60; const placed = [];
    for (let x = 0; x < items.length;) {
      let y = x + 1; while (y < items.length && items[y].a - items[x].a < SAME) y++;
      const grp = items.slice(x, y); const a0 = grp[0].a;
      const over = placed.filter((p) => p.b > a0 + 0.01); const par = over.length ? over.reduce((m, p) => (p.a > m.a || (p.a === m.a && p.z > m.z) ? p : m)) : null;
      const reg = par ? { l: par.rl, w: par.rw, d: Math.min(4, par.rd + 1) } : { l: 0, w: 1, d: 0 };
      grp.forEach((it, gi) => { const n = grp.length; it.rl = reg.l; it.rw = reg.w; it.rd = reg.d; it.gi = gi; it.gn = n; it.z = placed.length + 1;
        it.left = `calc(${reg.l * 100}% + ${reg.d * IND + 2}px + ${gi} * (${reg.w * 100}% - ${reg.d * IND}px) / ${n})`;
        it.width = `calc((${reg.w * 100}% - ${reg.d * IND}px) / ${n} - 4px)`; placed.push(it); });
      x = y;
    }
    const html = items.map(({ e, a, b, left, width, z, rd }) => { const h = Math.max(0.5, b - a) * CAL_HH - 2; const nowT = Date.now(); const run = !e.allDay && e.start.getTime() <= nowT && e.end.getTime() > nowT; const pg = run ? Math.max(0, Math.min(100, (nowT - e.start.getTime()) / Math.max(1, e.end - e.start) * 100)) : 0;
      return `<div class="ev tg-ev${h < 40 ? ' short' : ''}${rd ? ' ontop' : ''}${run ? ' run' : ''}${e.end.getTime() <= nowT ? ' done' : ''}${(() => { const n = CAL_NEXT(); return n && n.title === e.title && +n.start === +e.start ? ' nxt' : ''; })()}" ${evRef(e)} style="${evStyle(e)};${run ? `--p:${pg.toFixed(1)}%;` : ''}top:${a * CAL_HH}px;height:${h}px;left:${left};width:${width};z-index:${z}" title="${esc(e.title)}"><time>${esc(evTime(e, d))}</time><span>${esc(e.title)}</span>${h >= 70 && (e.who || e.location) ? `<small class="tg-who">${esc([e.who, e.location].filter(Boolean).join(' · '))}</small>` : ''}</div>`; }).join('');
    const nowLine = sameDay(d, today) ? `<i class="tg-now" data-s0="${s0}" style="top:${((now - s0) / 3600000) * CAL_HH}px"></i>` : '';
    return `<div class="tg-day${sameDay(d, today) ? ' today' : ''}">${html}${nowLine}</div>`;
  }).join('');
  const menus = days.map((d) => (settings.calMenu === false ? '' : dayMenu(d)));
  const menu = menus.some(Boolean) ? `<div class="tg-row tg-menu" style="${cols}"><span></span>${menus.map((m) => `<div>${m}</div>`).join('')}</div>` : '';
  // To do nederst i kalenderen (slås til med knappen under kalenderen)
  const tds = settings.calTodo ? days.map((d) => todoEvents(startOfDay(d), addDays(startOfDay(d), 1))) : [];
  const todoRow = tds.some((l) => l.length) ? `<div class="tg-row tg-todo" style="${cols}"><span class="tg-lab">To do</span>${tds.map((l) => `<div>${l.map((e) => `<div class="ev tdev${e.done ? ' done' : ''}" ${evRef(e)} style="${evStyle(e)}">${esc(e.title)}</div>`).join('')}</div>`).join('')}</div>` : '';
  requestAnimationFrame(calScroll);
  return `<div class="tgrid" data-swipe="cal" data-n="${days.length}">${head}${ad}<div class="tg-body" id="tgBody"><div class="tg-inner" style="${cols};height:${24 * CAL_HH}px;--hh:${CAL_HH}px"><div class="tg-hours">${hours}</div>${body}${days.some((d) => sameDay(d, today)) ? `<i class="tg-nowall" data-s0="${startOfDay(today).getTime()}" style="top:${((now - startOfDay(today)) / 3600000) * CAL_HH}px"><span>${hhmm(now)}</span></i>` : ''}</div></div>${todoRow}${menu}</div>`;
}
// Info om en aftale
// Holdsport i kalenderens begivenhedsvindue: status og hvem der kommer. Til- og afmelding sker kun på Holdsport-siden (mindre risiko for fejltryk)
function hsEvBlock(x) {
  const st = hsStatus(x); const needs = st === 0 && x.actions.length;
  return `<div class="evi-hs">
    <div class="evi-hs-st ${needs ? 'need' : HS_CLS[st] || 'none'}">${needs ? '❗ Du mangler at svare' : hsIcon(st) + ' ' + esc(HS.STATUS[st] || '')}${x.meet ? `<span>Mødetid ${esc(x.meet)}</span>` : ''}</div>
    ${x.comment ? `<div class="evi-notes">${esc(x.comment)}</div>` : ''}
    <div class="evi-hs-people">${hsPeople(x, true)}</div>
    <button class="btn primary evi-hs-go" data-act="hsSelGo" data-k="${esc(x.key)}" data-close>${needs ? 'Svar på Holdsport-siden ›' : 'Til- eller afmeld på Holdsport-siden ›'}</button>
  </div>`;
}
function refreshEvModal() { const m = document.getElementById('evModal'); if (m && m._ev && m._ev.hs) { const e = (D.cal && D.cal.events || []).find((y) => y.hsKey === m._ev.hsKey) || m._ev; showEvent(e); } }
function showEvent(e) {
  const sd = startOfDay(e.start), ed = startOfDay(new Date(e.end - 1));
  const dt = (d) => `${cap(DAYS_LONG[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
  const when = e.allDay ? (sameDay(sd, ed) ? dt(sd) + ' · hele dagen' : `${dt(sd)} – ${dt(ed)}`) : sameDay(sd, ed) ? `${dt(sd)} · ${hhmm(e.start)}–${hhmm(e.end)}` : `${dt(sd)} ${hhmm(e.start)} – ${dt(ed)} ${hhmm(e.end)}`;
  const mins = Math.round((e.end - e.start) / 60000);
  const dur = e.allDay ? '' : mins < 60 ? `${mins} min` : `${num(mins / 60, mins % 60 ? 1 : 0)} t`;
  const cal = settings.calendars.find((c) => c.id === e.cal);
  const notes = String(e.notes || '').trim();
  const hx = e.hs && (HS.state.items || []).find((y) => y.key === e.hsKey);
  const old = document.getElementById('evModal'); if (old) old.remove();
  const m = document.createElement('div'); m.className = 'upd-modal'; m.id = 'evModal'; m._ev = e;
  m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = `<div class="upd-box evinfo" style="--c:${esc(e.color || '#888')}"><h2>${esc(e.title)}</h2>
    <div class="evi-row"><span>🕒</span><span>${esc(when)}${dur ? ` <span class="muted">· ${dur}</span>` : ''}</span></div>
    ${e.location ? `<div class="evi-row"><span>📍</span><span>${esc(e.location)}</span></div>` : ''}
    <div class="evi-row"><span><i class="evi-dot"></i></span><span>${esc((cal && cal.name) || e.who || 'Kalender')}</span></div>
    ${hx ? hsEvBlock(hx) : notes ? `<div class="evi-notes">${esc(notes)}</div>` : ''}
    <button class="btn ${hx ? 'line' : 'primary'} big" data-close>Luk</button></div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.addEventListener('click', (ev) => { if (ev.target === m || ev.target.closest('[data-close]')) close(); });
}
// Start ved kl. 7 (eller lige før nu i dag), og behold placeringen ved opdateringer
// Denne uge: kalenderen følger klokken, så den røde nu-streg står øverst og man ser det, der kommer.
// Har man selv scrollet, bliver visningen stående i 2 minutter og følger så klokken igen. Andre uger starter kl. 7.
function calScroll() {
  const el = document.getElementById('tgBody'); if (!el) return;
  const key = String(ui.calWeek || 0); const now = new Date();
  const follow = !ui.calWeek && !(ui.calUserAt && Date.now() - ui.calUserAt < 120000);
  // Er dagens sidste aftale overstået, vises fra kl. 7 (i morgen tidlig) i stedet for den tomme aften
  const restToday = D.cal && D.cal.events.some((e) => !e.allDay && sameDay(e.start, now) && e.end > now && mineEvent(e) && !(settings.calHidden || []).includes(e.cal));
  // Mål den synlige højde: kl. 7–22 (15 timer) skal kunne ses uden at scrolle
  const want = Math.max(40, Math.floor((el.clientHeight - 6) / 15)); if (el.clientHeight > 120 && Math.abs(want - calHH()) > 2) { ui.calHH = want; ui.calForce = true; setTimeout(() => softRender(), 0); return; }
  const CAL_HH = calHH(); const nowH = now.getHours() + now.getMinutes() / 60;
  if (follow) ui.calScrollTop = restToday && nowH > 21 ? Math.max(0, (nowH - 1) * CAL_HH) : 7 * CAL_HH - 4;
  else if (ui.calScrollKey !== key || ui.calForce) ui.calScrollTop = 7 * CAL_HH - 4;
  ui.calForce = false;
  ui.calScrollKey = key;
  ui.calProg = true; el.scrollTop = ui.calScrollTop;
  requestAnimationFrame(() => { ui.calProg = false; });
  el.onscroll = () => { if (!el.clientHeight) return; ui.calScrollTop = el.scrollTop; if (!ui.calProg) ui.calUserAt = Date.now(); };
}
// Kalendere med samme navn og farve vises og skjules samlet
function calGroups(cals) {
  const m = new Map();
  cals.forEach((c) => { const k = (c.name || '').trim().toLowerCase() + '|' + String(c.color || '').toLowerCase(); if (!m.has(k)) m.set(k, { name: c.name, color: c.color, ids: [] }); m.get(k).ids.push(c.id); });
  return [...m.values()];
}
function isoWeek(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 86400000 + 1) / 7); }

/* ---------- Vejr ---------- */
// Vejrsiden: stort "lige nu"-kort, de næste 24 timer som kurve og 7 dage – alt på én skærm
function wxTheme(code, isDay) {
  if (!isDay) return 'night';
  if ([95, 96, 99].includes(code)) return 'storm';
  if (code >= 71 && code <= 86 && ![80, 81, 82].includes(code)) return 'snow';
  if ((code >= 51 && code <= 67) || [80, 81, 82].includes(code)) return 'rain';
  if (code >= 2) return 'cloud';
  return 'sun';
}
// Udviklingen de næste 24 timer i hele sætninger: temperatur, regn, sol og vind
// Timerne for en valgt dag: i dag = de næste 24 timer fra nu, ellers hele dagen 00–23
function wxHours(w, day) {
  if (!day) return w.hours.filter((h) => h.time.getTime() > Date.now() - 3600000).slice(0, 24);
  const d = addDays(startOfDay(new Date()), day).toDateString();
  return w.hours.filter((h) => h.time.toDateString() === d);
}
function wxStory(w, day = 0) {
  const H = wxHours(w, day); if (!H.length) return [];
  const today = !day;
  const hh = (h) => 'kl. ' + pad(h.time.getHours());
  const out = [];
  const mx = H.reduce((a, b) => (b.temp > a.temp ? b : a)); const mn = H.reduce((a, b) => (b.temp < a.temp ? b : a));
  out.push({ k: 'temp', t: `${today ? fmtTemp(w.now.temp) + ' nu · ' : ''}højst ${fmtTemp(mx.temp)} ${hh(mx)} · lavest ${fmtTemp(mn.temp)} ${hh(mn)}` });
  const wet = H.filter((h) => h.rain >= 0.1);
  if (!wet.length) out.push({ k: 'rain', t: today ? 'Tørt det næste døgn' : 'Tørt hele dagen' });
  else { const tot = wet.reduce((a, h) => a + h.rain, 0); const first = wet[0], last = wet[wet.length - 1]; out.push({ k: 'rain', t: `Regn ${first === H[0] && today ? 'nu' : 'fra ' + hh(first)} til kl. ${pad((last.time.getHours() + 1) % 24)} · i alt ${num(tot)} mm` }); }
  const d0 = (H.find((h) => h.isDay) || H[0]).time.toDateString(); const sunH = H.filter((h) => h.isDay && h.time.toDateString() === d0); const sunMin = sunH.reduce((a, h) => a + (h.sun || 0), 0);
  if (sunH.length && H[0].sun !== null) {
    if (sunMin < 20) { const cl = Math.round(sunH.reduce((a, h) => a + (h.cloud || 0), 0) / sunH.length); out.push({ k: 'sun', t: cl > 80 ? 'Overskyet – ingen sol i sigte' : 'Næsten ingen sol' }); }
    else { const best = sunH.filter((h) => (h.sun || 0) >= 30); out.push({ k: 'sun', t: `${!today ? 'Sol' : d0 === new Date().toDateString() ? 'I dag sol' : 'I morgen sol'} i ca. ${num(sunMin / 60)} timer${best.length ? `, mest kl. ${pad(best[0].time.getHours())}–${pad((best[best.length - 1].time.getHours() + 1) % 24)}` : ''}` }); }
  }
  if (H[0].wind !== null) {
    const wmax = H.reduce((a, b) => (b.wind > a.wind ? b : a)); const g = Math.max(...H.map((h) => h.gust || 0));
    const now = today ? w.now.wind : H[0].wind; const dir = W.windDirText(today ? w.now.windDir : wmax.windDir);
    if (!today) { out.push({ k: 'wind', t: `Op til ${num(wmax.wind, 0)} m/s fra ${dir} ${hh(wmax)}${g >= 10 ? ` · stød op til ${num(g, 0)} m/s` : ''}` }); return out; }
    const change = wmax.wind - now >= 3 ? `, tager til ${num(wmax.wind, 0)} m/s ${hh(wmax)}` : wmax.wind - now <= -3 ? ', aftager' : '';
    out.push({ k: 'wind', t: `${num(now, 0)} m/s fra ${dir}${change}${g >= 10 ? ` · stød op til ${num(g, 0)} m/s` : ''}` });
  }
  return out;
}
const STORY_ICON = { temp: '🌡️', rain: '🌧️', sun: '☀️', wind: '💨' };
function hourChart(H, today = true) {
  if (H.length < 2) return '';
  const n = H.length; const Wd = 960, Ht = 110;
  const ts = H.map((h) => h.temp); const mx = Math.max(...ts), mn = Math.min(...ts); const span = Math.max(4, mx - mn);
  const x = (i) => ((i + 0.5) * Wd) / n; const y = (t) => 26 + (1 - (t - mn) / span) * (Ht - 40);
  const pts = H.map((h, i) => [x(i), y(h.temp)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[Math.max(0, i - 1)], [x1, y1] = pts[i], [x2, y2] = pts[i + 1], [x3, y3] = pts[Math.min(pts.length - 1, i + 2)]; d += ` C${x1 + (x2 - x0) / 6},${y1 + (y2 - y0) / 6} ${x2 - (x3 - x1) / 6},${y2 - (y3 - y1) / 6} ${x2},${y2}`; }
  // Tal og prikker lægges som HTML ovenpå, så de ikke bliver trukket skæve, når kurven strækkes i bredden
  const labels = H.map((h, i) => (i % 3 === 0 ? `<span class="mg-pt" style="left:${(x(i) / Wd) * 100}%;top:${(y(h.temp) / Ht) * 100}%"><b>${Math.round(h.temp)}°</b><i></i></span>` : '')).join('');
  const maxRain = Math.max(1, ...H.map((h) => h.rain || 0));
  const col = (i, span = 3) => `grid-column:${i + 1} / span ${span}`;
  const every3 = (f) => H.map((h, i) => (i % 3 === 0 ? f(h, i) : '')).join('');
  return `<div class="mg" style="--n:${n}">
    <div class="mg-row mg-time">${every3((h, i) => `<span style="${col(i)}">${i === 0 && today ? 'Nu' : pad(h.time.getHours())}</span>`)}</div>
    <div class="mg-row mg-ico">${every3((h, i) => `<span style="${col(i)}">${W.weatherIcon(h.code, h.isDay, 28)}</span>`)}</div>
    <div class="mg-tw"><svg class="mg-temp" viewBox="0 0 ${Wd} ${Ht}" preserveAspectRatio="none" aria-label="Temperatur"><defs><linearGradient id="tfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".25"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} L${pts[n - 1][0]},${Ht} L${pts[0][0]},${Ht} Z" fill="url(#tfill)"/><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>${labels}</div>
    <div class="mg-lab">Sol og skyer</div>
    <div class="mg-row mg-sky">${H.map((h) => `<i title="${h.sun || 0} min sol · ${h.cloud ?? '–'} % skyer" style="--sun:${h.isDay ? Math.min(1, (h.sun || 0) / 60) : 0};--cloud:${(h.cloud || 0) / 100}" class="${h.isDay ? '' : 'night'}"></i>`).join('')}</div>
    <div class="mg-lab">Regn (mm pr. time)</div>
    <div class="mg-row mg-rain">${H.map((h) => `<i style="--r:${Math.min(1, (h.rain || 0) / maxRain)}" title="${num(h.rain || 0)} mm">${(h.rain || 0) >= 0.1 ? `<em>${num(h.rain)}</em>` : ''}</i>`).join('')}</div>
    <div class="mg-lab">Vind (m/s)</div>
    <div class="mg-row mg-wind">${every3((h, i) => `<span style="${col(i)}"><svg width="18" height="18" viewBox="0 0 24 24" style="transform:rotate(${(h.windDir || 0) + 180}deg)"><path d="M12 3l6 16-6-4-6 4z" fill="currentColor"/></svg><b>${num(h.wind, 0)}</b>${h.gust ? `<small>(${num(h.gust, 0)})</small>` : ''}</span>`)}</div>
  </div>`;
}
function pageVejr() {
  const place = placeById(ui.wPlace);
  const w = D.wx[place.id];
  const idx = settings.places.indexOf(place);
  const model = W.MODELS.find((m) => m.id === settings.weather.model) || W.MODELS[0];
  const seg = settings.places.length > 1 ? `<div class="wseg">${settings.places.map((p, i) => `<button data-act="wPlace" data-id="${esc(p.id)}" aria-pressed="${p.id === place.id}">${i === 0 ? ico('home', 14) : ''}<span>${esc(placeLabel(p))}</span></button>`).join('')}</div>` : '';
  let body = `<div class="empty">${D.wxErr[place.id] ? esc(D.wxErr[place.id]) : 'Henter vejret …'}</div>`;
  if (w) {
    const dsel = Math.min(ui.wxDay || 0, w.days.length - 1);
    const t0 = w.days[0];
    const maxT = Math.max(...w.days.map((d) => d.max)); const minT = Math.min(...w.days.map((d) => d.min)); const span = Math.max(1, maxT - minT);
    const trend = wxTrend(w);
    const stat = (label, val, extra = '') => `<div class="wstat"><span>${label}</span><b>${val}</b>${extra}</div>`;
    const arrow = `<svg width="16" height="16" viewBox="0 0 24 24" style="transform:rotate(${(w.now.windDir || 0) + 180}deg)"><path d="M12 3l6 16-6-4-6 4z" fill="currentColor"/></svg>`;
    body = `<div class="wxpage">
      <section class="wxhero wx-${wxTheme(w.now.code, w.now.isDay)}">
        <div class="wxh-top"><span>${esc(placeLabel(place))}${place.label && place.label !== place.name ? ` · ${esc(place.name)}` : ''}</span><span>${esc(model.name)} · ${hhmm(w.fetched)}</span></div>
        <div class="wxh-main">${W.weatherIcon(w.now.code, w.now.isDay, 96)}<div><div class="wxh-t">${fmtTemp(w.now.temp)}</div><div class="wxh-c">${esc(W.codeText(w.now.code))}</div></div></div>
        <div class="wxh-sub">Føles som ${fmtTemp(w.now.feels)} · ↑ ${fmtTemp(t0.max)} ↓ ${fmtTemp(t0.min)}${trend && trend.msg ? ` · ${esc(trend.msg)}` : ''}</div>
        <div class="wstats">
          ${stat('Vind', `${arrow} ${num(w.now.wind, 0)} m/s`, `<small>fra ${W.windDirText(w.now.windDir)}</small>`)}
          ${stat('Fugt', (w.now.humidity ?? '–') + ' %')}
          ${stat('Sol', `${hhmm(t0.sunrise)}`, `<small>ned ${hhmm(t0.sunset)}</small>`)}
        </div>
      </section>
      <section class="card wxmap"><div class="wxmap-h"><b>Regn · nu og de næste 3 timer</b><span class="small muted" id="wxRadarT"></span></div><div class="wxmap-box" id="wxMap" data-keep="1"></div></section>
      <section class="card wx24"><div class="wx24head"><b>${dsel ? cap(DAYS_LONG[addDays(startOfDay(new Date()), dsel).getDay()]) + ' ' + addDays(startOfDay(new Date()), dsel).getDate() + '. ' + MONTHS[addDays(startOfDay(new Date()), dsel).getMonth()] : 'De næste 24 timer'}</b>${dsel ? '<button class="linkbtn" data-act="wxDay" data-i="0">Tilbage til i dag</button>' : ''}</div><div class="wxstory">${wxStory(w, dsel).map((x) => `<div class="ws ws-${x.k}"><span aria-hidden="true">${STORY_ICON[x.k]}</span>${esc(cap(x.t))}</div>`).join('')}</div>${hourChart(wxHours(w, dsel), !dsel)}</section>
      <section class="card wx7"><div class="lab">7 dage</div><div class="w7">${w.days.map((d, i) => `<button class="w7r ${i === 0 ? 'today' : ''} ${i === dsel ? 'sel' : ''}" data-act="wxDay" data-i="${i}" aria-pressed="${i === dsel}"><b>${i === 0 ? 'I dag' : cap(DAYS[d.date.getDay()])}</b>${W.weatherIcon(d.code, 1, 28)}
        <span class="w7rain">${d.rain > 0.05 ? num(d.rain) + ' mm' : ''}</span><span class="w7sun">${d.sunH != null && d.sunH >= 0.1 ? '☀ ' + num(d.sunH) + ' t' : ''}</span><span class="w7wind">${d.windDir != null ? `<svg width="12" height="12" viewBox="0 0 24 24" style="transform:rotate(${d.windDir + 180}deg)"><path d="M12 3l6 16-6-4-6 4z" fill="currentColor"/></svg>` : ''}${num(d.wind, 0)}</span><span class="w7min">${fmtTemp(d.min)}</span>
        <div class="rng"><i style="left:${((d.min - minT) / span) * 100}%;right:${100 - ((d.max - minT) / span) * 100}%"></i></div><span class="w7max">${fmtTemp(d.max)}</span></button>`).join('')}</div></section>
    </div>`;
  }
  const cmp = D.compare ? `<section class="card"><div class="lab">Sammenligning af kilder · ${esc(placeLabel(place))} · i dag og i morgen</div>
    <div style="overflow-x:auto"><table class="cmp"><thead><tr><th>Kilde</th><th>Nu</th><th class="n">I dag maks/min</th><th class="n">Nedbør i dag</th><th class="n">I morgen maks/min</th><th class="n">Nedbør i morgen</th></tr></thead><tbody>
    ${D.compare.map((r) => r.err ? `<tr><td>${esc(r.name)}</td><td colspan="5" class="err">${esc(r.err)}</td></tr>` : `<tr class="${r.id === settings.weather.model ? 'sel' : ''}"><td>${esc(r.name)}</td><td>${fmtTemp(r.d.now.temp)} ${esc(W.codeText(r.d.now.code).toLowerCase())}</td><td class="n">${fmtTemp(r.d.days[0].max)} / ${fmtTemp(r.d.days[0].min)}</td><td class="n">${num(r.d.days[0].rain)} mm</td><td class="n">${fmtTemp(r.d.days[1].max)} / ${fmtTemp(r.d.days[1].min)}</td><td class="n">${num(r.d.days[1].rain)} mm</td></tr>`).join('')}
    </tbody></table></div></section>` : '';
  if (w) setTimeout(() => { const el = document.getElementById('wxMap'); if (!el) return;
    const pls = settings.places.map((p, i) => { const x = D.wx[p.id]; return { lat: p.lat, lon: p.lon, name: placeLabel(p), home: i === 0, temp: x ? x.now.temp : null, icon: x ? W.weatherIcon(x.now.code, x.now.isDay, 22) : '' }; }).filter((p) => p.lat != null);
    WXM.sync(el, { center: { lat: place.lat, lon: place.lon }, places: pls, dark: document.documentElement.style.colorScheme === 'dark', onTime: (t, last) => { const e = document.getElementById('wxRadarT'); if (e) { e.textContent = t ? (last ? 'Radar · nu' : 'Prognose · kl. ' + hhmm(new Date(t))) : ''; e.classList.toggle('now', !!last); } } }); }, 0);
  return `<div class="ptitle"><h1>Vejret</h1>${seg}<div class="tools"><button class="btn line" data-act="compare" aria-pressed="${!!D.compare}">${D.compare ? 'Luk sammenligning' : 'Sammenlign kilder'}</button></div></div>
    ${cmp}${body}`;
}

/* ---------- Screens (Somfy) ---------- */
function pageSomfy() {
  const st = SF.state;
  const head = '<div class="ptitle"><h1>Screens</h1></div>';
  if (!st.checked) return head + '<div class="empty">Henter fra Somfy …</div>';
  if (st.configured === false) return head + '<div class="empty">Somfy er ikke sat op endnu (Indstillinger → Forbindelse).</div>';
  if (!st.devices.length) return head + `<div class="empty">${esc(st.error || 'Ingen screens fundet i Somfy.')}</div>`;
  const presets = settings.somfyPresets && settings.somfyPresets.length ? settings.somfyPresets : SF.DEFAULT_PRESETS;
  const pbtns = (devs) => { const k = devs.map((d) => d.url).join('|'); return `${presets.map((p) => `<button data-act="sfPreset" data-urls="${esc(k)}" data-v="${esc(String(p.v))}" aria-pressed="${devs.every((x) => SF.atPreset(x, p.v))}">${esc(p.name)}</button>`).join('')}<button class="sfstop" data-act="sfCmd" data-urls="${esc(k)}" data-cmd="stop" aria-label="Stop">${fillSvg('stop', 12)}</button>`; };
  const awn = (d) => d.ui === 'Awning' || d.ui === 'Pergola';
  const card = (d) => {
    const v = d.closure === null || d.closure === undefined ? null : Math.round(+d.closure);
    const busy = !!st.busy[d.url];
    return `<section class="card sfcard${d.available ? '' : ' off'}${busy ? ' busy' : ''}">
      <div class="sfc-head"><b title="${esc(d.label)}">${esc(d.label)}</b><span>${esc(SF.stateText(d) || (d.rts ? 'RTS' : ''))}</span></div>
      <div class="sfc-body">
        <div class="sfwin ${awn(d) ? 'awning' : ''}" aria-hidden="true"><i style="height:${v === null ? 50 : Math.max(4, v)}%;${v === null ? 'opacity:.35' : ''}"></i></div>
        ${v !== null && !d.rts && d.commands.some((c) => c === 'setClosure' || c === 'setDeployment') ? `<input class="sfslider" type="range" min="0" max="100" step="5" value="${v}" data-sfpos="${esc(d.url)}" aria-label="${awn(d) ? 'Hvor langt ude' : 'Hvor langt nede'} – ${esc(d.label)}" orient="vertical">` : ''}
      </div>
      <div class="sfc-btns sfp">${pbtns([d])}</div>
    </section>`;
  };
  // Alle screens på én gang – også med skyder, ligesom den enkelte screen
  const pos = st.devices.filter((d) => d.closure !== null && d.closure !== undefined && !awn(d));
  const avg = pos.length ? Math.round(pos.reduce((a, d) => a + +d.closure, 0) / pos.length / 5) * 5 : null;
  const canSlide = st.devices.some((d) => !d.rts && d.commands.some((c) => c === 'setClosure' || c === 'setDeployment'));
  const all = st.devices.length > 1 ? `<section class="card sfallcard"><div class="sfall-l"><b>Alle screens</b><span>${avg === null ? '' : avg <= 2 ? 'Oppe' : avg >= 98 ? 'Nede' : `I gennemsnit ${avg} % nede`}</span></div>
    ${canSlide ? `<div class="sfall-win"><div class="sfwin" aria-hidden="true"><i style="height:${avg === null ? 50 : Math.max(4, avg)}%"></i></div><input class="sfslider sfh" type="range" min="0" max="100" step="5" value="${avg ?? 0}" data-sfposall="1" aria-label="Hvor langt nede – alle screens"></div>` : ''}
    <div class="sfp">${pbtns(st.devices)}</div></section>` : '';
  return head + all + `<div class="sfgrid" style="--n:${st.devices.length}">${st.devices.map(card).join('')}</div>`;
}

/* ---------- Nyheder ---------- */
function pageNyheder() {
  const srcs = newsSources();
  const all = D.news ? D.news.items : [];
  // Blandet: alle kilder sammen, nyeste først. Én kilde: kun den.
  const mixed = () => all.slice().sort((x, y) => (y.date ? y.date.getTime() : 0) - (x.date ? x.date.getTime() : 0));
  const items = (ui.newsFilter ? all.filter((i) => i.sourceId === ui.newsFilter) : mixed()).slice(0, 60);
  const view = settings.newsView || 'read';
  if (!items.find((i) => i.link === ui.newsSel)) ui.newsSel = items[0] ? items[0].link : null;
  const sel = items.find((i) => i.link === ui.newsSel);
  const views = `<div class="wseg">${[['read', 'Læs'], ['grid', 'Overblik'], ['list', 'Liste']].map(([v, l]) => `<button data-act="newsView" data-v="${v}" aria-pressed="${view === v}"><span>${l}</span></button>`).join('')}</div>`;
  const chips = `<div class="nfilter">${[{ id: '', name: 'Blandet' }].concat(srcs).map((x) => `<button class="chipbtn" data-act="newsFilter" data-id="${esc(x.id)}" aria-pressed="${(ui.newsFilter || '') === x.id}"><span class="cbt">${esc(x.name)}</span></button>`).join('')}</div>`;
  const list = items.map((i) => `<button class="nrow ${i.link === ui.newsSel ? 'on' : ''}" data-act="newsPick" data-url="${esc(i.link)}">${i.image ? `<span class="nthumb" style="background-image:url('${esc(i.image)}')"></span>` : ''}<span class="ntx"><span class="meta">${srcTag(i.link, i.source)}${i.date ? ' · ' + esc(relTime(i.date)) : ''}</span><b>${esc(i.title)}</b></span></button>`).join('');
  const top = `<div class="ptitle"><h1>Nyheder</h1>${views}${chips}<div class="tools"><button class="btn line" data-act="newsRefresh" aria-label="Opdater nyhederne">${svg('refresh', 18)}</button></div></div>`;
  const none = `<div class="empty">${D.news ? 'Ingen nyheder lige nu.' : 'Henter nyheder …'}</div>`;
  // Overblik: lige store fliser i faste rækker. Med billede: billedet fylder flisen og teksten står ovenpå. Uden: ren tekst
  if (view === 'grid') { let hero = false;
    return top + (items.length ? `<div class="ngrid2">${items.map((i) => { const img = i.image && !BAD_IMG.has(i.image); const big = img && !hero && (hero = true);
      return `<a class="nt${img ? ' has-img' : ''}${big ? ' hero' : ''}" href="${esc(i.link)}" data-read="${esc(i.source)}" target="_blank" rel="noopener">${img ? `<img src="${esc(i.image)}" alt="" loading="lazy" onerror="window.__badImg(this)">` : ''}<span class="nt-tx"><span class="nt-src">${srcTag(i.link, i.source)}</span><b>${esc(i.title)}</b><span class="nt-time">${i.date ? esc(relTime(i.date)) : ''}</span></span></a>`; }).join('')}</div>` : none); }
  if (view === 'list') return top + (items.length ? `<section class="card nlist2">${items.map((i) => `<a class="nl" href="${esc(i.link)}" data-read="${esc(i.source)}" target="_blank" rel="noopener"><span class="nlsrc">${srcTag(i.link, i.source)}</span><b>${esc(i.title)}</b><span class="nltime">${i.date ? esc(relTime(i.date)) : ''}</span></a>`).join('')}</section>` : none);
  let pane = '<div class="empty">Vælg en nyhed.</div>';
  if (sel) {
    const a = R.cachedArticle(sel.link);
    pane = a ? R.articleFrame(a) : ui.newsErr === sel.link ? `<div class="npfail">${sel.image ? `<img src="${esc(sel.image)}" alt="">` : ''}<h2>${esc(sel.title)}</h2><a class="btn line" href="${esc(sel.link)}" target="_blank" rel="noopener">Læs på mediets egen side</a></div>` : '<div class="empty">Henter artiklen …</div>';
    if (!a && ui.newsErr !== sel.link) R.loadArticle(sel.link, sel.source, sel.image).then(() => { if (ui.page === 'nyheder') renderMain(); }).catch(() => { ui.newsErr = sel.link; if (ui.page === 'nyheder') renderMain(); });
  }
  return `${top}
    <div class="newspage"><section class="card nside">${list || `<div class="empty">${D.news ? 'Ingen nyheder lige nu.' : 'Henter nyheder …'}</div>`}</section><section class="card npane">${pane}</section></div>`;
}

/* ---------- Musik ---------- */
function sonosRooms() {
  // Grupperne som fliser: tryk på en flise for at styre den. Den valgte gruppe viser sine rum med lydstyrke, og ledige rum kan lægges til.
  const cg = S.currentGroup(); const members = cg ? cg.playerIds || [] : [];
  const byName = (a, b) => S.playerName(a).localeCompare(S.playerName(b), 'da');
  const groups = [...S.state.groups].sort((a, b) => (b === cg) - (a === cg) || S.groupInfo(a).label.localeCompare(S.groupInfo(b).label, 'da'));
  const tile = (g) => { const gi = S.groupInfo(g); const mine = g === cg;
    const head = `<button class="sgt-main" ${mine ? 'disabled' : `data-act="sGroup" data-id="${esc(g.id)}"`} aria-label="${mine ? esc(gi.label) : 'Styr ' + esc(gi.label)}">
        <span class="sgt-art" style="${gi.image ? `background-image:url('${esc(gi.image)}')` : ''}">${gi.image ? '' : svg('musik', 20)}</span>
        <span class="sgt-tx"><b>${esc(gi.label)}</b><span>${gi.playing ? '<i class="eq"><i></i><i></i><i></i></i>' : ''}${esc(gi.title || (gi.playing ? 'Spiller' : 'Intet spiller'))}</span></span></button>
      ${!mine && (gi.title || gi.playing) ? `<button class="sgt-play" data-act="sGroupPlay" data-id="${esc(g.id)}" aria-label="${gi.playing ? 'Pause' : 'Afspil'} i ${esc(gi.label)}">${fillSvg(gi.playing ? 'pause' : 'play', 16)}</button>` : ''}`;
    if (!mine) return `<div class="sgt">${head}</div>`;
    const rows = members.slice().sort(byName).map((pid) => { const vol = S.state.playerVol[pid];
      return `<div class="sgr"><b>${esc(S.playerName(pid))}</b>${vol !== undefined && vol !== null ? `<input class="rslider" type="range" min="0" max="100" value="${vol}" data-pvol="${esc(pid)}" aria-label="Lydstyrke i ${esc(S.playerName(pid))}">` : '<span></span>'}
        ${members.length > 1 ? `<button class="sgr-x" data-act="sMember" data-pid="${esc(pid)}" aria-label="Tag ${esc(S.playerName(pid))} ud af gruppen">×</button>` : '<span></span>'}</div>`; }).join('');
    const free = S.state.players.filter((pl) => !members.includes(pl.id)).sort((a, b) => byName(a.id, b.id));
    const add = free.length ? `<div class="sgadd">${free.map((pl) => `<button class="sgadd-b" data-act="sMember" data-pid="${esc(pl.id)}" aria-label="Føj ${esc(pl.name)} til">+ ${esc(pl.name)}</button>`).join('')}</div>` : '';
    return `<div class="sgt on">${head}<div class="sgt-rooms">${rows}</div>${add}</div>`; };
  return `<section class="card mcol mrooms"><div class="mhead"><span class="lab">Rum</span></div><div class="mscroll sgts">${groups.length ? groups.map(tile).join('') : `<div class="empty">${esc(S.state.error || 'Henter rum …')}<button class="btn line" data-act="sReload">Prøv igen</button></div>`}</div></section>`;
}
// Vælg et afsnit i en podcast-serie, eller en sang i den playliste, der spiller (køen på højttaleren – kun vægskærmen)
function mxClose() { document.getElementById('mxModal')?.remove(); ui.mx = null; }
function mxShow(html) {
  let m = document.getElementById('mxModal');
  if (!m) { m = document.createElement('div'); m.className = 'upd-modal'; m.id = 'mxModal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m);
    m.addEventListener('click', (ev) => { if (ev.target === m || ev.target.closest('[data-close]')) mxClose(); }); }
  m.innerHTML = `<div class="upd-box mx-box">${html}</div>`;
}
const mxHead = (img, kick, title) => `<div class="mx-head"><i class="mx-art" style="${img ? `background-image:url('${esc(img)}')` : ''}"></i><div class="mx-ht"><small>${esc(kick)}</small><b>${esc(title)}</b></div><button class="mx-x" data-close aria-label="Luk">×</button></div>`;
const mxDate = (t) => { if (!t) return ''; const d = new Date(t); const now = new Date(); return sameDay(d, now) ? 'I dag' : sameDay(d, addDays(now, -1)) ? 'I går' : `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}${d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : ''}`; };
const mxDur = (s) => (s ? (s >= 3600 ? `${Math.floor(s / 3600)} t ${Math.round((s % 3600) / 60)} min` : `${Math.max(1, Math.round(s / 60))} min`) : '');
async function mxEpisodes(f, favId) {
  ui.mx = { f, fav: favId }; const tok = ui.mx;
  mxShow(mxHead(f.image, 'Podcast', f.name) + `<button class="btn primary mx-new" data-act="sEpNew">${fillSvg('play', 16)} Afspil nyeste</button><div class="mx-list"><div class="empty">Henter afsnit …</div></div>`);
  try {
    const r = await S.seriesEps(f); if (ui.mx !== tok) return;
    Object.assign(ui.mx, { pod: r.pod, eps: r.eps });
    mxShow(mxHead(r.image || f.image, 'Podcast · ' + r.eps.length + ' afsnit', r.name || f.name) + `<button class="btn primary mx-new" data-act="sEpNew">${fillSvg('play', 16)} Afspil nyeste</button>
      <div class="mx-list">${r.eps.map((e, i) => `<button class="mx-row" data-act="sEp" data-i="${i}"><span class="mx-n">${fillSvg('play', 12)}</span><span class="mx-t"><b>${esc(e.title)}</b><span>${[mxDate(e.date), mxDur(e.dur)].filter(Boolean).join(' · ')}</span></span></button>`).join('') || '<div class="empty">Ingen afsnit</div>'}</div>`);
  } catch (e) { if (ui.mx === tok) mxShow(mxHead(f.image, 'Podcast', f.name) + `<button class="btn primary mx-new" data-act="sEpNew">${fillSvg('play', 16)} Afspil</button><div class="small muted">Ingen afsnitsliste</div>`); }
}
async function mxQueue() {
  const np = S.nowPlaying(); ui.mx = { q: true }; const tok = ui.mx;
  mxShow(mxHead(np.image, 'Kø', np.source || np.group || 'Sonos') + '<div class="mx-list"><div class="empty">Henter kø …</div></div>');
  try {
    const q = await S.queueList(); if (ui.mx !== tok) return;
    // Er titlerne datoer (fx DR-programmer: "Mandag 21. september 2026"), vises de med nyeste først – numrene i køen er de samme
    const MN = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
    const dOf = (t) => { const m = /(\d{1,2})\.\s*([a-zæøå]+)\s+(\d{4})/i.exec(t || ''); const mi = m ? MN.indexOf(m[2].toLowerCase()) : -1; return mi >= 0 ? new Date(+m[3], mi, +m[1]).getTime() : null; };
    if (q.items.length > 2 && q.items.filter((t) => dOf(t.title) !== null).length >= q.items.length * 0.8) q.items.sort((a, b) => (dOf(b.title) || 0) - (dOf(a.title) || 0));
    mxShow(mxHead(np.image, q.noQueue ? 'Kø' : 'Kø · ' + q.total + ' numre', np.source || np.group || 'Sonos') + `<div class="mx-list">${q.noQueue ? '<div class="empty">Der spiller ingen playliste</div>' : q.items.map((t) => `<button class="mx-row${t.n === q.cur ? ' on' : ''}" data-act="sQJump" data-n="${t.n}"><span class="mx-n">${t.n === q.cur ? '<i class="eq"><i></i><i></i><i></i></i>' : t.n}</span><span class="mx-t"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></span></button>`).join('')}</div>`);
    const on = document.querySelector('#mxModal .mx-row.on'); if (on) on.scrollIntoView({ block: 'center' });
  } catch (e) { if (ui.mx === tok) mxShow(mxHead(np.image, 'Kø', np.source || 'Sonos') + `<div class="empty">${esc(e.message)}</div>`); }
}
function pageMusik() {
  if (!hasProxy()) return `<div class="ptitle"><h1>Musik</h1></div>${needProxyMsg('Sonos')}`;
  if (!S.state.connected && !S.state.checked) return `<div class="ptitle"><h1>Musik</h1></div><section class="card"><div class="empty">Henter Sonos …</div></section>`;
  if (!S.state.connected) return `<div class="ptitle"><h1>Musik</h1></div><section class="card"><b style="font-size:18px">Forbind jeres Sonos</b>
    <div><button class="btn primary big" data-act="sConnect">Forbind Sonos</button></div>${S.state.error ? `<div class="err">${esc(S.state.error)}</div>` : ''}</section>`;
  const np = S.nowPlaying();
  const nowFav = S.playingFavId();
  const tile = (act, id, name, img, k) => `<button class="mtile${act === 'sFav' && id === nowFav ? ' playing' : ''}" data-act="${act}" data-id="${esc(id)}" ${act === 'sFav' && id === nowFav ? 'aria-current="true"' : ''}><i style="${img ? `background-image:url('${esc(img)}')` : ''}">${favBadge(k)}</i><span>${esc(name)}</span></button>`;
  // Favoritterne delt op: radiostationer, playlister (også Sonos' egne) og andet
  const grp = { radio: [], playlist: [], podcast: [], other: [] };
  S.favorites().forEach((f) => { const k = S.favKind(f); grp[k].push(favLogo('sFav', f.id, f.name, S.art(f), k, f.id === nowFav)); });
  S.state.playlists.forEach((pl) => grp.playlist.push(favLogo('sPlaylist', pl.id, pl.name, S.art(pl), 'playlist', false)));
  // Egne podcasts (tilføjet under Indstillinger → Musik) – også dem, Sonos ikke selv viser som favorit
  ((settings.sonos || {}).podcasts || []).forEach((pc) => grp.podcast.push(favLogo('sPod', pc.feed, pc.name, pc.image, 'podcast', false)));
  // Hver gruppe (radio, playlister, andet) ruller for sig, når der er flere favoritter, end der er plads til
  const sec = (k) => (grp[k].length ? `<div class="mgrp-sec"><div class="mgrp-h">${FAVK[k][0]} ${FAVK[k][1]}</div><div class="mlogos mgrp-list">${grp[k].join('')}</div></div>` : '');
  const favs = sec('radio') + sec('playlist') + sec('podcast') + sec('other');
  return `<div class="music">
    ${ipSkin() ? `<section class="player mplayer ip-host">${ipodHtml()}</section>` : ''}<section class="player mplayer${ipSkin() ? ' ip-off' : ''}">
      <div class="art" style="${np.image ? `background-image:url('${esc(np.image)}')` : ''}"></div>
      <div class="mnow"><b>${esc(np.title || 'Intet spiller')}</b><span>${esc(np.artist || '')}</span><span class="mgrp">${esc(np.group)}</span></div>
      ${seekBar()}
      <div class="ctl"><button class="mode" data-act="sShuffle" aria-pressed="${!!np.modes.shuffle}" aria-label="Bland sangene">${svg('shuffle', 20)}</button><button data-act="sPrev" aria-label="Forrige">${fillSvg('prev', 18)}</button><button class="pbig" data-act="sPlay" aria-label="${np.playing ? 'Pause' : 'Afspil'}">${fillSvg(np.playing ? 'pause' : 'play', 22)}</button><button data-act="sNext" aria-label="Næste">${fillSvg('next', 18)}</button><button class="mode" data-act="sRepeat" aria-pressed="${!!(np.modes.repeat || np.modes.repeatOne)}" aria-label="${np.modes.repeatOne ? 'Gentag én sang' : np.modes.repeat ? 'Gentag hele listen' : 'Gentag fra'}">${svg('repeat', 20)}${np.modes.repeatOne ? '<i>1</i>' : ''}</button></div>
      <div class="mqueue">${S.canQueue() ? `<button class="mq-btn" data-act="sQueue">${svg('todo', 16)}<span>Kø</span></button>` : ''}${np.source ? `<div class="mq-src" title="${esc(np.source)}">Fra ${esc(np.source)}</div>` : ''}${np.next ? `<div class="mq-lab">Næste</div><div class="mq-row"><span class="mq-art" style="${np.next.image ? `background-image:url('${esc(np.next.image)}')` : ''}"></span><span class="mq-txt"><b>${esc(np.next.title)}</b><span>${esc(np.next.artist)}</span></span></div>` : ''}</div>
      ${np.volume !== null ? `<label class="vol"><span class="small">Lyd</span><input type="range" min="0" max="100" value="${np.volume}" data-vol aria-label="Lydstyrke for hele gruppen"></label>` : ''}
    </section>
    ${sonosRooms()}
    <section class="card mcol mfavs">
      <div class="mhead"><span class="lab">Favoritter</span><button class="chipbtn" data-act="sReload" aria-label="Opdater rum og favoritter">${svg('refresh', 16)}</button></div>
      <div class="mfavsecs">${favs || '<span class="muted small">Ingen favoritter endnu.</span>'}</div>
      
    </section>
    ${S.state.error ? `<div class="err" style="grid-column:1/-1">${esc(S.state.error)}</div>` : ''}
  </div>`;
}

/* ---------- Træning (TrainSoft) ---------- */
const tsShort = (t) => String(t || '').replace(/^Small Group - /i, '').replace(/ - \d+ deltagere$/i, '');
const tsDayLbl = (d) => { const k = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000); return k === 0 ? 'I dag' : k === 1 ? 'I morgen' : `${cap(DAYS[d.getDay()])} ${d.getDate()}/${d.getMonth() + 1}`; };
// Abonnement (fx Train Plus: 12 bookinger pr. måned). Bookinger ud over det koster ekstra.
const tsQuota = () => +((settings.trainsoft || {}).quota) || 12;
const tsMonthKey = (d) => `${d.getFullYear()}-${d.getMonth()}`;
// Brugte bookinger i måneden: kommende bookinger + hold, der allerede er trænet i samme måned (de tæller stadig)
// Big Group-hold er ikke en del af de 12 bookinger om måneden
const tsBig = (x) => /big\s*group/i.test(String((x && (x.title || x.name)) || ''));
// Egne bookinger/afmeldinger de seneste 10 minutter – lægges oven på TrainSofts liste, indtil den har fulgt med
const TS_LOCAL = {};
function tsMineNow() {
  const now = Date.now(); let mine = (TS.state.mine || []).slice();
  Object.entries(TS_LOCAL).forEach(([id, o]) => { if (now - o.at > 10 * 60000) { delete TS_LOCAL[id]; return; }
    mine = mine.filter((x) => String(x.id) !== String(id)); if (o.kind === 'book') mine.push(o.ev); });
  return mine;
}
function tsUsedParts(d) {
  if (!TS.state.history && TS.state.connected) TS.loadHistory().then((ch) => { if (ch) softRender(); });
  const k = tsMonthKey(d); const now = new Date(); const ids = new Set(); let up = 0, done = 0;
  // Kommende bookinger (kun dem, der ikke er startet endnu – startede hold tælles fra historikken)
  // Venteliste tæller også som en booking (Claus Sloths regel) – indtil holdet er gået i gang uden at man kom med; så frigives den
  let wait = 0;
  tsMineNow().forEach((x) => { if ((x.booked || x.onWait) && !tsBig(x) && x.start && x.start >= now && tsMonthKey(x.start) === k && !ids.has(String(x.id))) { if (x.onWait) wait++; else up++; ids.add(String(x.id)); } });
  (TS.state.history || []).forEach((x) => { if (!x.wait && !tsBig(x) && x.start && x.start < now && tsMonthKey(x.start) === k && !ids.has(String(x.id))) { done++; ids.add(String(x.id)); } });
  return { up, done, wait, n: up + done + wait };
}
function tsUsed(d) { return tsUsedParts(d).n; }
// Koster det ekstra at booke dette hold? Afgøres af vores optælling af månedens bookinger
// TrainSoft angiver prisen i øre (6900 = 69,00 kr)
const tsKr = (ore) => (ore / 100).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kr';
// TrainSoft sender kun en pris på hold, der koster ekstra for dig (fx hold i et andet center end dit abonnement dækker) – den går forud.
// Ellers afgør vores optælling af månedens bookinger, om du er over dine hold i måneden.
function tsExtra(x) { if (x.price > 0) return { price: x.price, text: `Ikke med i dit abonnement – ${tsKr(x.price)}` }; if (x.start && !tsBig(x) && tsUsed(x.start) >= tsQuota()) return { price: 0, text: `Over dine ${tsQuota()} bookinger i ${MONTHS[x.start.getMonth()]} – ekstra betaling` }; return null; }
function tsBtn(x) {
  const busy = TS.state.pending[x.id]; const ask = ui.tsConfirm === x.id;
  if (busy) return `<button class="ts-btn wait" disabled>${busy === 'book' ? 'Booker …' : 'Afmelder …'}</button>`;
  if (x.booked) return `<button class="ts-btn yes${ask ? ' ask' : ''}" data-act="tsCancel" data-id="${x.id}">${ask ? (x.cancelLate ? 'Sen afmelding – tryk igen' : 'Tryk igen for at afmelde') : '✓ Booket'}</button>`;
  if (x.onWait) return `<button class="ts-btn waitl${ask ? ' ask' : ''}" data-act="tsCancel" data-id="${x.id}">${ask ? 'Tryk igen for at gå af ventelisten' : x.waitPos ? `⏳ Nr. ${x.waitPos} på venteliste` : '⏳ På venteliste'}</button>`;
  if (!x.inSpan || !x.access) return '<button class="ts-btn" disabled>Kan ikke bookes endnu</button>';
  const full = x.max && x.count >= x.max;
  if (full && !x.waitList) return '<button class="ts-btn" disabled>Fuldt</button>';
  const ex = tsExtra(x);
  return `<button class="ts-btn ${full ? 'waitl' : ex ? 'pay' : 'go'}${ask ? ' ask' : ''}" data-act="tsBook" data-id="${x.id}" ${ex ? `title="${esc(ex.text)}"` : ''}>${ask ? (ex ? esc(ex.text) + ' – tryk igen' : 'Tryk igen for at ' + (full ? 'skrive dig på venteliste' : 'booke')) : full ? 'Skriv på venteliste' : ex ? `Book · ${ex.price ? tsKr(ex.price) : 'ekstra betaling'}` : 'Book'}</button>`;
}
function tsCard(x) {
  const open = ui.tsOpen === x.id; const pct = x.max ? Math.min(100, (x.count / x.max) * 100) : 0; const full = x.max && x.count >= x.max;
  return `<section class="card ts-card${x.booked ? ' booked' : x.onWait ? ' onwait' : ''}">
    <div class="ts-top"><span class="ts-time"><b>${hhmm(x.start)}</b><small>–${x.end ? hhmm(x.end) : ''}</small></span>${x.img ? `<img class="ts-tr" src="${esc(x.img)}" alt="" loading="lazy">` : ''}</div>
    <b class="ts-title">${esc(tsShort(x.title))}</b>
    <div class="ts-sub">${esc(x.trainer)}${x.center ? ' · ' + esc(x.center) : ''}${x.room ? ' · ' + esc(x.room) : ''}</div>
    <button class="ts-cap${full ? ' full' : ''}" data-act="tsOpen" data-id="${x.id}" aria-expanded="${open}"><span class="ts-bar"><i style="width:${pct.toFixed(0)}%"></i></span><span>${x.count}/${x.max || '–'}${x.waiting ? ` · ${x.waiting} på venteliste` : ''}</span><em>${open ? 'Skjul' : 'Hvem?'}</em></button>
    ${open ? `<div class="ts-people">${x.people.map((p) => `<span class="${p.me ? 'me' : ''}${p.w ? ' w' : ''}">${esc(p.n)}${p.w ? ' ⏳' : ''}</span>`).join('') || '<span class="muted">Ingen endnu</span>'}</div>${x.desc ? `<p class="ts-desc">${esc(x.desc)}</p>` : ''}` : ''}
    ${tsBtn(x)}</section>`;
}
function wTraening(size, h = 1, wd = 1) {
  const head = (r) => cardHead('Mine hold', r);
  if (!hasProxy()) return head('') + '<div class="empty">Kræver forbindelsen.</div>';
  if (TS.state.connected === false) return head('') + '<div class="empty">TrainSoft er ikke forbundet.</div>';
  if (!TS.state.mine) { loadTS(); return head('') + '<div class="empty">Henter dine hold …</div>'; }
  const list = TS.state.mine.filter((x) => x.end && x.end > new Date()).sort((a, b) => a.start - b.start);
  if (!list.length) return head('') + '<button class="ts-none" data-act="nav" data-page="traening">Ingen hold booket · <b>Book hold</b></button>';
  const kind = shapeKind(wd, h);
  if (kind === 'tiny') { const x = list[0]; return head('') + `<button class="ts-tiny" data-act="nav" data-page="traening"><small>${esc(tsDayLbl(x.start))}</small><b>${hhmm(x.start)}</b><span>${esc(tsShort(x.title))}</span></button>`; }
  return head(`<span class="small muted">${list.length} booket</span>`) + `<div class="ts-wl scroll">${list.map((x) => `<button class="ts-wr${x.onWait ? ' onwait' : ''}" data-act="nav" data-page="traening"><span class="ts-wt"><b>${hhmm(x.start)}</b><small>${esc(tsDayLbl(x.start))}</small></span><span class="ts-wm"><b>${esc(tsShort(x.title))}</b><small>${esc(x.trainer)}${x.center ? ' · ' + esc(x.center) : ''}</small></span>${x.onWait ? '<span class="hsw-p maybe"><i>⏳</i><span class="t">Venteliste</span></span>' : `<span class="ts-n">${x.count}/${x.max}</span>`}</button>`).join('')}</div>`;
}
// Træning: kalender over alle bookbare dage til venstre (grøn prik = du har et hold), dagens hold som kompakt liste til højre
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Clash med de kalendere, der er udpeget under Indstillinger → Claus Sloth ("Tjek om jeg er ledig i"); 15 min. luft før og efter
function tsClash(x) {
  const ids = new Set(tsWishCals()); if (!ids.size || !D_cal() || !x.start) return null; const end = x.end || new Date(+x.start + 3600000); const pad = 15 * 60000;
  const hit = D_cal().events.filter((e) => ids.has(e.cal) && !e.ts && !e.allDay && e.start < new Date(+end + pad) && e.end > new Date(+x.start - pad)).sort((a, b) => a.start - b.start)[0];
  if (!hit) return null; const over = hit.start < end && hit.end > x.start;
  return { over, txt: `${over ? 'Overlapper med' : 'Lige op ad'} ${hit.title} ${hhmm(hit.start)}–${hhmm(hit.end)}` };
}
function tsRow(x) {
  const open = ui.tsOpen === x.id; const full = x.max && x.count >= x.max; const left = x.max ? x.max - x.count : 0;
  const cap = full ? `<span class="ts-capp full">Fuldt${x.waiting ? ` · ${x.waiting} venter` : ''}</span>` : `<span class="ts-capp${left <= 2 ? ' low' : ''}">${left} ${left === 1 ? 'plads' : 'pladser'}</span>`;
  return `<div class="ts-row${x.booked ? ' booked' : x.onWait ? ' onwait' : ''}${open ? ' open' : ''}">
    <button class="ts-rmain" data-act="tsOpen" data-id="${x.id}" aria-expanded="${open}">
      <span class="ts-rt"><b>${hhmm(x.start)}</b><small>${x.end ? hhmm(x.end) : ''}</small></span>
      <span class="ts-rm"><b>${x.booked ? '<i class="ts-ok">✓</i>' : x.onWait ? '<i class="ts-wt2">⏳</i>' : ''}${esc(tsShort(x.title))}${!x.booked && !x.onWait && tsExtra(x) ? ' <i class="ts-pay">kr</i>' : ''}</b><small>${esc(x.trainer.split(' ')[0])}${x.center ? ' · ' + esc(x.center) : ''}${x.room ? ' · ' + esc(x.room) : ''}</small>${(() => { const c = tsClash(x); return c ? `<small class="ts-clash${c.over ? ' over' : ''}">⚠ ${esc(c.txt)}</small>` : ''; })()}</span>
      ${cap}</button>
    <span class="ts-ract">${tsBtn(x)}</span>
    ${open ? `<div class="ts-rdet">${x.img ? `<img class="ts-tr" src="${esc(x.img)}" alt="">` : ''}<div><div class="ts-sub">${esc(x.trainer)} · ${x.count}/${x.max} tilmeldt</div><div class="ts-people">${x.people.map((p) => `<span class="${p.me ? 'me' : ''}${p.w ? ' w' : ''}">${esc(p.n)}${p.w ? ' ⏳' : ''}</span>`).join('') || '<span class="muted">Ingen endnu</span>'}</div>${x.desc ? `<p class="ts-desc">${esc(x.desc)}</p>` : ''}</div></div>` : ''}
  </div>`;
}
function tsMonthCal(dates, date, hits) {
  const have = new Set(dates); const hit = hits ? new Set(hits) : null; const today = startOfDay(new Date());
  const mineDays = new Map(); (TS.state.mine || []).forEach((x) => { if (x.start) { const k = isoDay(x.start); mineDays.set(k, (mineDays.get(k) || 0) + 1); } });
  const doneDays = new Map(); (TS.state.history || []).forEach((x) => { if (x.start && !x.wait && x.start < new Date()) { const k = isoDay(x.start); doneDays.set(k, (doneDays.get(k) || 0) + 1); } });
  const last = dates.length ? new Date(dates[dates.length - 1] + 'T12:00') : addDays(today, 30);
  const off = Math.min(0, ui.tsMonOff || 0);
  const firstH = [...doneDays.keys()].sort()[0]; const minOff = firstH ? (new Date(firstH + 'T12:00').getFullYear() - today.getFullYear()) * 12 + new Date(firstH + 'T12:00').getMonth() - today.getMonth() : 0;
  const months = []; let m = new Date(today.getFullYear(), today.getMonth() + off, 1);
  if (off < 0) { months.push(new Date(m), new Date(m.getFullYear(), m.getMonth() + 1, 1)); }
  else while (m <= last) { months.push(new Date(m)); m = new Date(m.getFullYear(), m.getMonth() + 1, 1); }
  const navBar = `<div class="ts-mnav"><button class="arr" data-act="tsMon" data-dir="-1" aria-label="Tidligere måned" ${off <= minOff ? 'disabled' : ''}>‹</button>${off < 0 ? '<button class="linkbtn" data-act="tsMon" data-dir="0">I dag</button>' : '<span></span>'}<button class="arr" data-act="tsMon" data-dir="1" aria-label="Senere måned" ${off >= 0 ? 'disabled' : ''}>›</button></div>`;
  return navBar + months.map((m0) => {
    const first = new Date(m0); const lead = (first.getDay() + 6) % 7; const dim = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate();
    const cells = []; for (let i = 0; i < lead; i++) cells.push('<span></span>');
    for (let d = 1; d <= dim; d++) { const dt = new Date(m0.getFullYear(), m0.getMonth(), d); const k = isoDay(dt); const ok = have.has(k); const n = mineDays.get(k) || 0; const dn = !ok && dt < today ? doneDays.get(k) || 0 : 0;
      if (dn) { cells.push(`<button class="ts-cd done${k === date ? ' on' : ''}" data-act="tsDate" data-v="${k}" aria-label="${d}. ${MONTHS[dt.getMonth()]} – ${dn} trænet">${d}<i></i></button>`); continue; }
      cells.push(ok ? `<button class="ts-cd${k === date ? ' on' : ''}${sameDay(dt, today) ? ' today' : ''}${n ? ' mine' : ''}${hit ? (hit.has(k) ? ' hit' : ' dim') : ''}" data-act="tsDate" data-v="${k}" aria-label="${d}. ${MONTHS[dt.getMonth()]}${n ? ` – ${n} booket` : ''}">${d}${n ? '<i></i>' : ''}</button>` : `<span class="ts-cd off">${d}</span>`); }
    return `<div class="ts-mon"><div class="ts-mh">${esc(cap(MONTHS[m0.getMonth()]))} ${m0.getFullYear()}</div><div class="ts-mg">${['M', 'T', 'O', 'T', 'F', 'L', 'S'].map((w) => `<small>${w}</small>`).join('')}${cells.join('')}</div></div>`;
  }).join('');
}
/* ---------- Træning: vaner (seneste 3 mdr.) og påmindelser om booking ---------- */
const TS_PARTS = [['morgen', 0, 12], ['middag', 12, 17], ['aften', 17, 24]];
// Tendenser ud fra de hold, du har været på de seneste 13 uger (venteliste tæller ikke)
function tsTrends(days = 91) {
  const H = TS.state.history; if (!H) return null;
  const now = new Date(); const done = H.filter((x) => !x.wait && x.start && x.start < now);
  const first = done.reduce((m, x) => (x.start < m ? x.start : m), now);
  const from = days ? addDays(startOfDay(now), -days) : startOfDay(first);
  const evs = done.filter((x) => x.start >= from);
  const weeks = Math.max(1, (now - Math.max(from, startOfDay(first))) / (7 * 86400000)); const perWeek = evs.length / weeks;
  const minN = Math.max(2, Math.round(weeks * 0.3));
  const byDay = Array.from({ length: 7 }, () => []); evs.forEach((x) => byDay[x.start.getDay()].push(x));
  const mode = (arr) => { const m = new Map(); arr.forEach((v) => m.set(v, (m.get(v) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]); };
  // Faste dage: mindst hver 3. uge (4 af 13), med det mest almindelige klokkeslæt
  const habits = byDay.map((xs, wd) => ({ wd, n: xs.length, hour: xs.length ? mode(xs.map((x) => x.start.getHours()))[0][0] : 0 })).filter((h) => h.n >= minN).sort((a, b) => b.n - a.n);
  const top = (f) => mode(evs.map(f).filter(Boolean)).slice(0, 10);
  return { evs, perWeek, byDay: byDay.map((x) => x.length), habits, types: top((x) => tsShort(x.title)), trainers: top((x) => x.trainer), hours: mode(evs.map((x) => x.start.getHours())) };
}
const tsWeekKey = (d) => { const t = startOfDay(d); const k = (t.getDay() + 6) % 7; return isoDay(addDays(t, -k)); };
// Påmindelser: faste træningsdage uden booking (i de næste 14 dage og på dage, der lige er åbnet for booking)
// Ønsketider (Indstillinger → Træning): find konkrete hold hos TrainSoft, der ligger inden for et ønsket tidsrum,
// når der er det valgte antal dage (eller færre) til holdet – og tjek evt. udvalgte kalendere for, om tiden er ledig.
// Ingen hold = ingen besked.
// Trænere/holdtyper pr. ønsketid: liste (tom = alle). Ældre opsætning havde ét valg (trainer/type).
const twList = (w, k) => (Array.isArray(w[k]) ? w[k] : (w[k === 'trainers' ? 'trainer' : 'type'] ? [w[k === 'trainers' ? 'trainer' : 'type']] : []));
const tsHm = (x) => { const m = /(\d{1,2})[:.](\d{2})/.exec(String(x || '')); return m ? +m[1] * 60 + +m[2] : null; };
function tsWishMatches() {
  // En ønsketid er dage og/eller tidsrum og/eller en bestemt træner eller holdtype ("søg efter"). Tomt felt = alle.
  const set = settings.trainsoft || {}; const W = (set.wishes || []).filter((w) => (w.days || []).length || twList(w, 'trainers').length || twList(w, 'types').length);
  if (!W.length || !TS.state.connected) return [];
  const lead = Math.max(1, Math.min(90, +set.days || 30)); /* "Kan booke dage frem" */ const now = new Date(); const today = startOfDay(now); const center = set.center || '';
  const mine = new Set((TS.state.mine || []).filter((x) => x.booked || x.onWait).map((x) => String(x.id)));
  const bookedDays = new Set((TS.state.mine || []).filter((x) => x.start && (x.booked || x.onWait)).map((x) => isoDay(x.start)));
  const calIds = new Set(tsWishCals());
  const out = []; const need = [];
  // Kun den dag, der netop er åbnet for booking (i dag + "Kan booke dage frem") – så man når at komme på holdet, før det bliver fyldt
  for (let i = lead; i <= lead; i++) {
    const d = addDays(today, i); const wl = W.filter((w) => !(w.days || []).length || w.days.includes(d.getDay())); if (!wl.length) continue;
    const date = isoDay(d); if (bookedDays.has(date)) continue; // der er allerede booket et hold den dag
    need.push(date);
    const Dd = TS.state.days[TS.dayKey(date, { center })]; if (!Dd) continue;
    Dd.events.filter((x) => x.start && x.end && x.start > now && !mine.has(String(x.id)) && x.inSpan !== false && x.access !== false).forEach((x) => {
      const a = x.start.getHours() * 60 + x.start.getMinutes(); const b = x.end.getHours() * 60 + x.end.getMinutes();
      const fits = (w) => (tsHm(w.from) === null || a >= tsHm(w.from)) && (tsHm(w.to) === null || b <= tsHm(w.to))
        && (!twList(w, 'trainers').length || twList(w, 'trainers').some((n) => String(x.trainer || '').toLowerCase() === n.toLowerCase()))
        && (!twList(w, 'types').length || twList(w, 'types').some((n) => String(x.title || '').toLowerCase().includes(n.toLowerCase())));
      if (!wl.some(fits)) return;
      const free = x.max ? x.max - x.count : 0; if (free <= 0 && !x.waitList) return; // fyldt og ingen venteliste
      let cal = null;
      if (calIds.size && D_cal()) { const pad = 15 * 60000; const clash = D_cal().events.filter((e) => calIds.has(e.cal) && !e.ts && !e.allDay && e.start < new Date(+x.end + pad) && e.end > new Date(+x.start - pad));
        cal = clash.length ? { ok: false, what: clash[0].title } : { ok: true }; }
      out.push({ ev: x, date, free, cal });
    });
  }
  tsWishScan(need, center);
  return out.sort((p, q) => p.ev.start - q.ev.start).slice(0, 12);
}
// Hent dagene i bookingvinduet én ad gangen i baggrunden (højst hvert 15. minut) – ikke 30 kald på én gang ved hver opdatering
let TW_SCAN = { busy: false, at: 0 };
function tsWishScan(dates, center) {
  if (TW_SCAN.busy || Date.now() - TW_SCAN.at < 15 * 60000 || !dates.length) return;
  TW_SCAN.busy = true;
  (async () => { let ch = false; for (const d of dates) { const k = TS.dayKey(d, { center }); const old = TS.state.days[k]; if (old && Date.now() - old.at < 15 * 60000) continue;
      try { ch = (await TS.loadDay(d, { center })) || ch; } catch (e) { /* prøv igen næste gang */ } }
    TW_SCAN = { busy: false, at: Date.now() }; if (ch) { bellRefresh(); if (['forside', 'traening'].includes(ui.page)) softRender(); } })();
}
const D_cal = () => (D && D.cal && D.cal.events ? D.cal : null);
// Kalendere, der tjekkes for ledig tid: dem du har valgt (tom liste = intet tjek). Ældre opsætning: "tjek" slået til = dine egne kalendere.
const tsWishCalAll = () => [...settings.calendars.map((c) => ({ id: c.id, name: c.name || 'Kalender' })),
  ...(svcUsed('holdsport') ? [{ id: 'hs', name: 'Holdsport' }] : []), ...(svcUsed('kampklar') ? [{ id: 'db', name: 'KampKlar' }] : []), ...(svcUsed('aula') ? [{ id: 'aula', name: 'Aula' }] : [])];
const tsWishCals = () => { const t = settings.trainsoft || {}; if (Array.isArray(t.calIds)) return t.calIds; return t.calCheck ? settings.calendars.filter((c) => c.url).map((c) => c.id) : []; };
/* ---------- Aula på forsiden: dagens skoleskema og ugens lektier (filtreres pr. barn med knapperne i hovedet) ---------- */
function auWKids(x) {
  const lock = aulaMeKid(); if (lock) return { who: [lock], chips: '' };
  const kids = AU.state.kids; const sel = kids.find((k) => String(k.id) === String((x && x.kid) || ''));
  const color = (k) => { const m = aulaMember(k); return (m && m.color) || '#6366F1'; };
  const chips = kids.length > 1 ? `<span class="auw-kids">${kids.map((k) => `<button class="auw-k${sel && sel.id === k.id ? ' on' : ''}" style="--c:${esc(color(k))}" data-act="auWKid" data-id="${x.id}" data-v="${sel && sel.id === k.id ? '' : k.id}" aria-label="${esc(auFirst(k))}">${esc(auFirst(k).slice(0, 1))}</button>`).join('')}</span>` : '';
  return { who: sel ? [sel] : kids, chips, color };
}
function auWGate(title) {
  if (!hasProxy()) return cardHead(title) + '<div class="empty">Kræver forbindelsen til jeres server.</div>';
  if (AU.state.connected === false) return cardHead(title) + '<div class="empty">Aula er ikke forbundet.</div>';
  if (!AU.state.at) { loadAula(); return cardHead(title) + '<div class="empty">Henter fra Aula …</div>'; }
  return '';
}
function wAuSkema(size, h = 1, wd = 1, x = {}) {
  const g = auWGate('Skoleskema'); if (g) return g;
  const { who, chips } = auWKids(x); const color = (k) => { const m = aulaMember(k); return (m && m.color) || '#6366F1'; };
  const now = new Date();
  const lessonsOn = (k, d) => AU.state.events.filter((e) => e.type === 'lesson' && e.start && sameDay(e.start, d) && (e.kids || []).includes(k.id)).sort((a, b) => a.start - b.start);
  // I dag, hvis der stadig er timer – ellers næste skoledag
  let day = startOfDay(now);
  for (let i = 0; i < 10; i++) { const d = addDays(startOfDay(now), i); const ls = who.flatMap((k) => lessonsOn(k, d)); if (ls.length && (i > 0 || ls.some((e) => e.end > now))) { day = d; break; } }
  const isToday = sameDay(day, now);
  const dn = isToday ? 'i dag' : sameDay(day, addDays(startOfDay(now), 1)) ? 'i morgen' : DAYS_LONG[day.getDay()];
  const kind = shapeKind(wd, h);
  if (kind === 'tiny') { const col = (k) => { const ls = lessonsOn(k, day); const next = isToday && ls.find((e) => e.start > now); const cur = isToday && ls.find((e) => e.start <= now && e.end > now); const z = ls.length && (ls[ls.length - 1].end || ls[ls.length - 1].start);
      return `<div class="auw-tiny" style="--c:${esc(color(k))}"><b>${esc(auFirst(k))}</b><span>${esc(!ls.length ? 'Ingen timer' : cur ? cur.title + ' nu' : next ? next.title + ' ' + hhmm(next.start) : 'Fri')}</span>${z ? `<small>Fri ${hhmm(z)}</small>` : ''}</div>`; };
    return cardHead('Skoleskema · ' + dn, chips) + `<div class="auw-cols tiny">${who.map(col).join('')}</div>`; }
  // Samme tidslinje som på Aula-siden – hele dagen; skriften tilpasses kortet (data-fit). Ét barn i et bredt kort: dagen deles i to kolonner.
  const row = (x) => { const st = !isToday ? '' : x.end <= now ? ' done' : x.start <= now ? ' now' : ''; const sub = (x.teachers || []).find((t) => t.sub); const canc = /cancel|aflys/i.test(x.status || '');
    const pr = st === ' now' && x.end ? Math.max(0, Math.min(100, ((now - x.start) / Math.max(1, x.end - x.start)) * 100)) : null;
    return `<div class="ao-l${st}${sub ? ' sub' : ''}${canc ? ' canc' : ''}"${pr !== null ? ` style="--p:${pr.toFixed(1)}%"` : ''}><span class="ao-t">${hhmm(x.start)}${x.end ? `<small>${hhmm(x.end)}</small>` : ''}</span><span class="ao-bar"></span><div><b>${esc(x.title)}</b><small>${esc([x.place, sub ? 'Vikar: ' + sub.n : (x.teachers || []).map((t) => t.i || t.n).join(', ')].filter(Boolean).join(' · '))}${canc ? ' · Aflyst' : ''}</small></div></div>`; };
  const tl = (k, ls, name) => `<div class="ao-tl" style="--c:${esc(color(k))}">${name ? `<div class="ao-tln">${esc(name)}</div>` : ''}${ls.map(row).join('') || '<div class="small muted">Ingen timer</div>'}${(() => { const L = lessonsOn(k, day).filter((e) => !/cancel|aflys/i.test(e.status || '')); const z = L.length && (L[L.length - 1].end || L[L.length - 1].start); return z && ls.length && ls[ls.length - 1] === lessonsOn(k, day)[lessonsOn(k, day).length - 1] ? `<div class="ao-fri">Fri kl. ${hhmm(z)}</div>` : ''; })()}</div>`;
  const wide = wd > h;
  let cols;
  if (who.length === 1 && wide) { const ls = lessonsOn(who[0], day); const half = Math.ceil(ls.length / 2); cols = [tl(who[0], ls.slice(0, half), ''), tl(who[0], ls.slice(half), '')]; }
  else cols = who.map((k) => tl(k, lessonsOn(k, day), who.length > 1 ? auFirst(k) : ''));
  const side = cols.length > 1 && (wide || wd >= 2);
  return cardHead('Skoleskema · ' + dn, chips) + `<div class="auw-tl${side ? ' two' : ''}" data-fit data-dense>${cols.join('')}</div>`;
}
function wAuLektier(size, h = 1, wd = 1, x = {}) {
  const g = auWGate('Ugens lektier'); if (g) return g;
  const { who, chips } = auWKids(x); const color = (k) => { const m = aulaMember(k); return (m && m.color) || '#6366F1'; };
  const now = new Date(); const today0 = startOfDay(now);
  // Ugen for den kommende skoledag (i weekenden: næste uge)
  const base = now.getDay() === 6 ? addDays(today0, 2) : now.getDay() === 0 ? addDays(today0, 1) : today0;
  const mon = addDays(base, -((base.getDay() + 6) % 7)); const wk = isoWeekKey(mon); const H = AU.homework[wk];
  if (!H || (!H.busy && Date.now() - H.at > 30 * 60000)) AU.loadHomework(wk).then((ch) => { if (ch && ui.page === 'forside') softRender(); });
  const head = cardHead('Lektier · uge ' + isoWeek(mon), chips);
  if (!H || (H.busy && !H.persons)) return head + '<div class="empty">Henter lektier …</div>';
  const person = (k) => (H.persons || []).find((p) => p.kid === k.id || auFirst({ name: p.name }).toLowerCase() === auFirst(k).toLowerCase());
  const TYPE = { task: ['Lektie', '#E5484D'], assignment: ['Opgave', '#F59E0B'], comment: ['Note', '#64748B'] };
  const rows = [0, 1, 2, 3, 4].map((i) => { const d = addDays(mon, i); if (d < today0) return '';
    const items = who.flatMap((k) => { const P = person(k); const D = P && P.days[i]; return D ? D.tasks.filter((t) => t.type !== 'comment' || !(settings.aula || {}).hideNotes).map((t) => ({ k, t })) : []; });
    if (!items.length) return '';
    const lbl = sameDay(d, today0) ? 'I dag' : sameDay(d, addDays(today0, 1)) ? 'I morgen' : cap(DAYS_LONG[d.getDay()]);
    return `<div class="auw-hd"><div class="auw-hl">${esc(lbl)}</div>${items.map(({ k, t }) => { const T = TYPE[t.type] || ['Info', '#64748B']; return `<div class="auw-hw" style="--tc:${T[1]}"><span class="auw-ty">${t.subject ? esc(t.subject) : T[0]}</span>${who.length > 1 ? `<span class="auw-tag" style="--c:${esc(color(k))}">${esc(auFirst(k).slice(0, 1))}</span>` : ''}<p>${esc(t.text)}</p></div>`; }).join('')}</div>`; }).join('');
  return head + (rows ? `<div class="auw-hws" data-trim>${rows}</div>` : '<div class="msw-none"><b>✓</b><span>Ingen lektier resten af ugen</span></div>');
}
// Lektier → To do: hver lektie/opgave fra Aula bliver et gøremål til barnet med lektiedagen som frist (kan slås fra under Indstillinger → Aula)
const hwHash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
// Lektier oprettes ikke længere som gøremål i To do (de ses under Aula → Lektier). Gamle lektie-gøremål ryddes væk.
function syncHomeworkTodos() {
  if (!svcUsed('todo')) return;
  const old = TD.items().filter((i) => i.src === 'aula'); if (!old.length) return;
  old.forEach((i) => TD.removeItem(i.id)); bellRefresh(); if (['todo', 'forside'].includes(ui.page)) softRender();
}
/* ---------- Beskeder: samler beskeder og påmindelser fra appens tjenester ---------- */
// Tjenester, der er holdt op med at virke: vises i Beskeder, når problemet har varet i 5 minutter (enkelte fejlede kald giver ingen besked).
// Kun tjenester, der har virket på denne skærm før – så en tjeneste, der aldrig er sat op, ikke giver besked.
const SVC_OK_KEY = 'easyhome.svcOk';
const svcOkSet = () => { try { return new Set(JSON.parse(localStorage.getItem(SVC_OK_KEY) || '[]')); } catch (e) { return new Set(); } };
const svcDownSince = {};
let SVC_LAST = [];
// Indstillinger → Server og skærme: kort over, hvordan easyHome hænger sammen. Tryk på en boks for status og trafik.
const SM_PFX = { aula: '/aula', holdsport: '/holdsport', kampklar: '/dbu', traening: '/trainsoft', tesla: '/tesla', musik: '/sonos', somfy: '/somfy', kalender: '/proxy', el: '/el', vand: '/vand', madro: '' };
const SM_EVERY = { aula: 'hvert 3. minut', holdsport: 'hvert 3. minut', kampklar: 'hvert 3. minut', traening: 'hvert 3. minut', tesla: 'når siden eller kortet vises', musik: 'hvert par sekunder, mens der spilles', somfy: 'hvert minut, når gardinerne vises', kalender: 'hvert 5. minut', el: 'hvert 5. minut', vejr: 'hvert 15. minut', madro: 'når siden vises', vand: 'hver time' };
function smInfo(k) {
  const mins = Math.max(1, (Date.now() - traffic.since) / 60000); const rate = (n) => (mins < 10 ? '–' : (n / mins * 60).toFixed(n / mins * 60 < 10 ? 1 : 0));
  const row = (a, b) => `<div class="sm-ir"><span>${a}</span><b>${b}</b></div>`;
  const ls = LY.list(); const svc = SVC_LAST.find((c) => c.id === k);
  if (svc) { let bad = '', good = false; try { bad = svc.bad(); good = svc.good(); } catch (e) { /* */ } const px = SM_PFX[k]; const n = px ? traffic.by[px] || 0 : 0;
    return `<b>${esc(svc.name)}</b>${row('Status', bad ? esc(bad) : good ? 'Forbundet ✓' : 'Venter …')}${row('Henter', SM_EVERY[k] || '–')}${px ? row('Forespørgsler fra denne skærm', `${n} (≈ ${rate(n)} i timen)`) : row('Vej', 'Direkte fra skærmen')}`; }
  if (k === 'wall') return `<b>Vægskærmen</b>${row('Udgave', APP_VERSION + (LY.state.app ? ' · app ' + esc(LY.state.app) : ''))}${row('Lys', `${ls.length} lamper styres direkte på husets net`)}${row('Kameraer', `${(CM.state.cams || []).length} vises direkte på husets net`)}${row('Spørger serveren', 'indstillinger hvert minut · lys fra telefoner hvert 30. sek.')}`;
  if (k === 'wiz') return `<b>WiZ-lamper</b>${row('Lamper', ls.length)}${row('Tændt', ls.filter((l) => l.on).length)}${row('Svarer ikke', ls.filter(lyGone).length)}${row('Vej', 'Vægskærmen ↔ lamperne på husets net')}`;
  if (k === 'cam') return `<b>Kameraer</b>${row('Kameraer', (CM.state.cams || []).length)}${row('Vej', 'Vægskærmen ↔ UniFi på husets net')}`;
  if (k === 'dev') return `<b>Mac og telefoner</b>${row('Denne skærm', LY.isHub() ? 'Vægskærmen' : 'Browser')}${row('Prioritet', 'Sekundære – vægskærmen går forud')}${row('Skjult fane', 'Spørger ikke serveren')}`;
  if (k === 'worker') { const top = Object.entries(traffic.by).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return `<b>Cloudflare Worker</b>${row('Forbindelse', syncState.ok === false ? esc(syncState.msg || 'Ingen forbindelse') : 'OK ✓')}${row('Fra denne skærm', `${traffic.n} forespørgsler på ${Math.round(mins)} min (≈ ${rate(traffic.n)} i timen)`)}<div class="sm-tr">${top.map(([p, n]) => `<div class="sm-ur"><span>${esc(p.slice(1) || '–')}</span><div class="sm-bar"><i style="width:${Math.max(3, (n / top[0][1]) * 100)}%"></i></div><span class="small muted">${n}</span></div>`).join('')}</div>`; }
  if (k === 'kv') return `<b>Cloudflare KV</b>${row('Gemmer', 'fælles indstillinger, login-nøgler, cache')}${row('Læsninger', '≈ 9.000 af 100.000 om dagen (skøn)')}${row('Skrivninger', '≈ 300 af 1.000 om dagen (skøn)')}${row('Senest delt', syncState.last ? relTime(new Date(syncState.last)) : '–')}`;
  if (k === 'pages') return `<b>GitHub Pages</b>${row('Leverer', 'appens filer til alle skærme')}${row('Udgave', APP_VERSION)}`;
  if (k === 'actions') return `<b>GitHub Actions</b>${row('Bygger', 'vægskærmens Android-app, når den ændres')}${row('Tid', 'ca. 1 minut pr. udgave')}`;
  if (k === 'radar') return `<b>Regnradar</b>${row('Kilde', 'RainViewer (nu) + Open-Meteo (prognose)')}${row('Henter', 'kun når Vejret vises · prognose højst hver halve time')}`;
  return '';
}
/* ---------- Tidslinje: dagen minut for minut pr. skærm, og hvem der brugte hvad ---------- */
function timelineView() {
  if (!ui.tlOpen) return `<details class="card sm us"><summary data-act="tlOpen"><b>Tidslinje</b></summary></details>`;
  const data = US.cached() || US.local(); if (!US.cached()) US.all().then(usRender);
  const off = ui.tlDay || 0; const dt = addDays(new Date(), -off); const k = US.dayKey(dt);
  const ids = Object.keys(data).filter((id) => ((data[id].days || {})[k] || {}).e).sort((a, b) => (data[b].me ? 1 : 0) - (data[a].me ? 1 : 0) || String(data[a].name).localeCompare(String(data[b].name)));
  const who = ui.usWho || '';
  const nm = (id) => String(data[id].name || 'Skærm').replace(/ \d+×\d+/, '').replace(/ · .*/, '') + (data[id].me ? ' (denne)' : '');
  const mName = (m) => (m === '_' ? 'Fælles' : ((members().find((x) => x.id === m) || {}).name || 'Tidligere profil'));
  const pName = (p) => (PAGES.find((x) => x.id === p) || {}).label || p;
  const end = off === 0 ? (new Date().getHours() * 60 + new Date().getMinutes()) : 1440;
  // Fra hændelser til stykker [fra, til, tilstand] og "sessioner" (sammenhængende brug, pauser under 5 min lægges sammen)
  const sessions = []; const lanes = ids.map((id) => {
    const e = data[id].days[k].e; const seg = []; let cur = { t: 0, s: 'o' }; let w = '_';
    let ss = null; const flush = () => { if (ss) { sessions.push(ss); ss = null; } };
    e.forEach(([t, ty, v]) => {
      if (ty === 'w') { w = v; if (ss && !ss.who.includes(v)) ss.who.push(v); }
      else if (ty === 's') { if (t > cur.t) seg.push([cur.t, t, cur.s]); cur = { t, s: v }; if (v === 'a') { if (ss && t - ss.to <= 5) ss.to = t; else { flush(); ss = { id, from: t, to: t, who: [w], pages: [] }; } } else if (ss) ss.to = t; }
      else if (ty === 'p') { if (!ss) ss = { id, from: t, to: t, who: [w], pages: [] }; ss.to = Math.max(ss.to, t); if (ss.pages[ss.pages.length - 1] !== v) ss.pages.push(v); }
    });
    if (end > cur.t) seg.push([cur.t, end, cur.s]); if (ss && cur.s === 'a') ss.to = end; flush();
    const pg = e.filter((x) => x[1] === 'p');
    return `<div class="tl-l"><span>${esc(nm(id))}</span><div class="tl-bar">${seg.filter((x) => x[2] !== 'o').map(([a, b, st]) => `<i class="${st}" style="left:${(a / 14.4).toFixed(2)}%;width:${Math.max(0.15, (b - a) / 14.4).toFixed(2)}%"></i>`).join('')}${pg.map(([t, , v]) => `<b style="left:${(t / 14.4).toFixed(2)}%" title="${pad(Math.floor(t / 60))}:${pad(t % 60)} ${esc(pName(v))}"></b>`).join('')}${off === 0 ? `<em style="left:${(end / 14.4).toFixed(2)}%"></em>` : ''}</div></div>`;
  }).join('');
  const hm = (t) => `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
  const list = sessions.filter((x) => (x.to - x.from >= 1 || x.pages.length) && (!who || x.who.includes(who))).sort((a, b) => b.from - a.from).slice(0, 80);
  const dayLbl = off === 0 ? 'I dag' : off === 1 ? 'I går' : cap(DAYS_LONG[dt.getDay()]) + ' ' + dt.getDate() + '/' + (dt.getMonth() + 1);
  const pill = (v, l) => `<button class="pill" data-act="usWho" data-v="${esc(v)}" aria-pressed="${who === v}">${esc(l)}</button>`;
  return `<details class="card sm us" open><summary data-act="tlOpen"><b>Tidslinje</b></summary>
  <div class="us-f"><button class="pill" data-act="tlDay" data-v="1" aria-label="Dagen før"${off >= 13 ? ' disabled' : ''}>‹</button><b class="tl-d">${esc(dayLbl)}</b><button class="pill" data-act="tlDay" data-v="-1" aria-label="Dagen efter"${off === 0 ? ' disabled' : ''}>›</button><i></i>${pill('', 'Alle')}${members().map((m) => pill(m.id, m.name)).join('')}${pill('_', 'Fælles')}</div>
  ${ids.length ? `<div class="tl-ax"><span></span><div>${[0, 3, 6, 9, 12, 15, 18, 21].map((h) => `<em style="left:${h / 0.24}%">${pad(h)}</em>`).join('')}</div></div>${lanes}
  <div class="us-lg"><span><i class="a"></i>I brug</span><span><i class="i"></i>Tændt</span><span><i class="s"></i>Pauseskærm</span><span><i class="d"></i>Sort</span><span><i class="pg"></i>Side åbnet</span></div>
  <div class="us-h">Forløb</div>${list.length ? `<div class="tl-list">${list.map((x) => `<div class="tl-r"><b>${hm(x.from)}${x.to - x.from >= 1 ? '–' + hm(x.to) : ''}</b><span>${esc(nm(x.id))}</span><span class="tl-who">${x.who.map((m) => `<i style="background:${esc(m === '_' ? '#8A8F98' : ((members().find((y) => y.id === m) || {}).color || '#8A8F98'))}"></i>${esc(mName(m))}`).join(' ')}</span><span class="tl-pg">${esc(x.pages.map(pName).join(' → ') || 'Forsiden')}</span></div>`).join('')}</div>` : '<div class="small muted">Ingen endnu</div>'}`
  : `<div class="small muted" style="margin-top:12px">Ingen tidslinje for ${esc(dayLbl.toLowerCase())} endnu</div>`}
  </details>`;
}
/* ---------- Brug: hvornår, hvilke skærme og hvem ---------- */
function usRender() { if (!ui.usOpen || ui.page !== 'indstillinger') return; const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; renderMain(false); }
function usageView() {
  if (!ui.usOpen) return `<details class="card sm us"><summary data-act="usOpen"><b>Brug</b></summary></details>`;
  const all = US.cached(); if (!all) { US.all().then(usRender); }
  const data = all || US.local(); const ids = Object.keys(data).sort((a, b) => (data[b].me ? 1 : 0) - (data[a].me ? 1 : 0) || String(data[a].name).localeCompare(String(data[b].name)));
  const N = ui.usN || 7; const scr = ui.usScr && data[ui.usScr] ? ui.usScr : ''; const who = ui.usWho || '';
  const keys = []; for (let i = N - 1; i >= 0; i--) keys.push(US.dayKey(addDays(new Date(), -i)));
  const tk = US.dayKey(); const use = scr ? [scr] : ids;
  const day = (id, k) => ((data[id] || {}).days || {})[k];
  const act = (d) => { if (!d) return null; if (!who) return d.a || []; const w = (d.w || {})[who] || {}; return Array.from({ length: 24 }, (_, h) => w[h] || 0); };
  // Aktive minutter pr. dag og time (summeret over de valgte skærme)
  const grid = keys.map((k) => { const r = new Array(24).fill(0); use.forEach((id) => { const a = act(day(id, k)); if (a) a.forEach((v, h) => { r[h] += v || 0; }); }); return r; });
  const sum = (a) => a.reduce((x, y) => x + y, 0); const perDay = grid.map(sum);
  const hrs = new Array(24).fill(0); grid.forEach((r) => r.forEach((v, h) => { hrs[h] += v; }));
  const withData = perDay.filter((v) => v > 0).length;
  const mins = (m) => (m >= 60 ? `${Math.floor(m / 60)} t ${pad(Math.round(m % 60))} min` : `${Math.round(m)} min`);
  const busiest = sum(hrs) ? hrs.indexOf(Math.max(...hrs)) : -1;
  // Stille tidsrum: længste række af timer (rundt om midnat) helt uden brug
  let quiet = null; if (withData >= 3) { let best = [0, 0]; for (let st = 0; st < 24; st++) { let n = 0; while (n < 24 && hrs[(st + n) % 24] === 0) n++; if (n > best[1]) best = [st, n]; } if (best[1] >= 3 && best[1] < 24) quiet = `${pad(best[0])}–${pad((best[0] + best[1]) % 24)}`; }
  const kpi = (l, v) => `<div class="us-k"><small>${l}</small><b>${v}</b></div>`;
  // Varmekort: 7 dage = hver dag; 28 dage = gennemsnit pr. ugedag
  let rows;
  if (N === 7) rows = keys.map((k, i) => [DAYS[new Date(k + 'T12:00').getDay()], grid[i]]);
  else { const wd = [1, 2, 3, 4, 5, 6, 0]; rows = wd.map((d) => { const r = new Array(24).fill(0); let c = 0; keys.forEach((k, i) => { if (new Date(k + 'T12:00').getDay() === d) { c++; grid[i].forEach((v, h) => { r[h] += v; }); } }); return [DAYS[d], r.map((v) => (c ? v / c : 0))]; }); }
  const mx = Math.max(1, ...rows.map((r) => Math.max(...r[1])));
  const lvl = (v) => (v <= 0 ? 0 : Math.min(4, 1 + Math.floor((v / mx) * 3.999)));
  const heat = `<div class="us-hm">${rows.map(([l, r]) => `<span>${esc(cap(l))}</span>${r.map((v, h) => `<i class="l${lvl(v)}" title="${esc(cap(l))} kl. ${pad(h)}: ${Math.round(v)} min"></i>`).join('')}`).join('')}<span></span>${[0, 6, 12, 18].map((h) => `<em style="grid-column:span 6">${pad(h)}</em>`).join('')}</div>`;
  // I dag pr. skærm: hver time farves efter det, skærmen mest lavede
  const stOf = (d, h) => { if (!d) return ''; const c = [['a', d.a[h]], ['i', d.i[h]], ['s', d.s[h]], ['d', d.d[h]]].sort((x, y) => y[1] - x[1])[0]; return c[1] > 0 ? c[0] : ''; };
  const nowH = new Date().getHours();
  const tl = ids.filter((id) => !scr || id === scr).map((id) => { const d = day(id, tk); return `<div class="us-tl"><span>${esc(String(data[id].name || 'Skærm').replace(/ \d+×\d+/, '').replace(/ · .*/, ''))}${data[id].me ? ' (denne)' : ''}</span><div>${Array.from({ length: 24 }, (_, h) => `<i class="${stOf(d, h)}${h === nowH ? ' now' : ''}"></i>`).join('')}</div><small>${data[id].me ? 'nu' : data[id].at ? hhmm(new Date(data[id].at)) : ''}</small></div>`; }).join('');
  // Sider og kort
  const cnt = (f) => { const o = {}; use.forEach((id) => keys.forEach((k) => { const d = day(id, k); if (d && d[f]) Object.entries(d[f]).forEach(([x, n]) => { o[x] = (o[x] || 0) + n; }); })); return o; };
  const bars = (o, label, max = 8) => { const e = Object.entries(o).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, max); const top = Math.max(1, ...e.map((x) => x[1])); return e.length ? e.map(([k, n]) => `<div class="us-bar"><span>${esc(label(k))}</span><div><i style="width:${(n / top) * 100}%"></i></div><b>${n}</b></div>`).join('') : '<div class="small muted">Ingen endnu</div>'; };
  const pages = cnt('p'); const cards = cnt('c');
  const placed = [...new Set((curLayout() || []).map((x) => x.id || x))].filter((id) => WIDGETS[id] && !cards[id]);
  // Hvem
  const wsum = {}; use.forEach((id) => keys.forEach((k) => { const d = day(id, k); if (d && d.w) Object.entries(d.w).forEach(([m, hs]) => { wsum[m] = (wsum[m] || 0) + sum(Object.values(hs)); }); }));
  const wTot = sum(Object.values(wsum)); const COLS = ['#2F7BE0', '#F47230', '#00A884', '#E8A10C', '#E2558B', '#6A4CE2', '#13A10E', '#E5484D'];
  const mName = (m) => (m === '_' ? 'Fælles' : ((members().find((x) => x.id === m) || {}).name || 'Tidligere profil'));
  const mCol = (m) => (m === '_' ? '#8A8F98' : (members().find((x) => x.id === m) || {}).color || COLS[Object.keys(wsum).indexOf(m) % COLS.length]);
  const whoE = Object.entries(wsum).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const pill = (actn, v, cur, l) => `<button class="pill" data-act="${actn}" data-v="${esc(v)}" aria-pressed="${cur === v}">${esc(l)}</button>`;
  return `<details class="card sm us" open><summary data-act="usOpen"><b>Brug</b><span class="small muted">${all ? '' : 'Henter …'}</span></summary>
  <div class="us-f">${pill('usN', '7', String(N), '7 dage')}${pill('usN', '28', String(N), '4 uger')}<i></i>${pill('usScr', '', scr, 'Alle skærme')}${ids.map((id) => pill('usScr', id, scr, String(data[id].name || 'Skærm').replace(/ \d+×\d+/, '').replace(/ · .*/, '') + (data[id].me ? ' (denne)' : ''))).join('')}</div>
  <div class="us-f">${pill('usWho', '', who, 'Alle')}${members().map((m) => pill('usWho', m.id, who, m.name)).join('')}${pill('usWho', '_', who, 'Fælles')}</div>
  <div class="us-ks">${kpi('Aktiv i dag', mins(perDay[perDay.length - 1]))}${kpi('Gns. pr. dag', withData ? mins(sum(perDay) / withData) : '–')}${kpi('Travleste time', busiest < 0 ? '–' : `${pad(busiest)}–${pad((busiest + 1) % 24)}`)}${kpi('Stille tidsrum', quiet || '–')}</div>
  <div class="us-h">${N === 7 ? 'Ugen time for time' : 'Gennemsnit pr. ugedag'}</div>${heat}
  <div class="us-h">I dag</div>${tl}
  <div class="us-lg"><span><i class="a"></i>I brug</span><span><i class="i"></i>Tændt</span><span><i class="s"></i>Pauseskærm</span><span><i class="d"></i>Sort</span></div>
  <div class="us-2"><div><div class="us-h">Sider</div>${bars(pages, (k) => (PAGES.find((x) => x.id === k) || {}).label || k)}</div>
  <div><div class="us-h">Kort på forsiden</div>${bars(cards, (k) => WIDGETS[k] || k)}${placed.length && withData >= 7 ? `<div class="us-h">Ikke trykket på</div><div class="us-chips">${placed.map((id) => `<span>${esc(WIDGETS[id])}</span>`).join('')}</div>` : ''}</div></div>
  <div class="us-h">Hvem</div>${wTot ? `<div class="us-who">${whoE.map(([m, v]) => `<i style="flex:${v};background:${esc(mCol(m))}"></i>`).join('')}</div><div class="us-lg">${whoE.map(([m, v]) => `<span><i style="background:${esc(mCol(m))}"></i>${esc(mName(m))} ${Math.round((v / wTot) * 100)}%</span>`).join('')}</div>` : '<div class="small muted">Ingen endnu</div>'}
  </details>`;
}
function sysMap() {
  svcProblems();
  const st = (c) => { if (!c.on) return ''; let bad = '', good = false; try { bad = c.bad(); good = c.good(); } catch (e) { /* */ } return bad ? 'bad' : good ? 'ok' : 'wait'; };
  const via = SVC_LAST.filter((c) => c.on && !['server', 'el', 'vejr', 'madro'].includes(c.id));
  const direct = SVC_LAST.filter((c) => c.on && ['el', 'vejr', 'madro'].includes(c.id));
  const sel = ui.smSel || '';
  const box = (k, cls, t, sub) => `<button class="sm-b ${cls}${sel === k ? ' on' : ''}" data-act="smSel" data-k="${k}"><b>${t}</b><small>${sub}</small></button>`;
  const item = (c) => `<li><button class="sm-li sm-${st(c)}${sel === c.id ? ' on' : ''}" data-act="smSel" data-k="${c.id}"><i></i>${esc(c.name)}</button></li>`;
  const U = [['Cloudflare Worker', 15, '~15.000 / 100.000 dagl.'], ['Cloudflare KV – læsninger', 9, '~9.000 / 100.000 dagl.'], ['Cloudflare KV – skrivninger', 30, '~300 / 1.000 dagl.'], ['Open-Meteo (vejr)', 12, '~1.200 / 10.000 dagl.'], ['GitHub Actions', 3, '~60 / 2.000 min/md.'], ['GitHub Pages', 2, '~2 / 100 GB/md.']];
  const info = sel ? smInfo(sel) : '';
  return `<details class="card sm"${ui.smOpen ? ' open' : ''}><summary data-act="smOpen"><b>Sådan hænger det sammen</b></summary>
  <div class="sm-g">
    <div class="sm-col"><div class="sm-h">Hjemme</div>${box('wall', 'wall', 'Vægskærmen', 'Android-app · prioritet 1')}<div class="sm-row">${box('wiz', '', 'WiZ-lamper', 'Lokalt net')}${box('cam', '', 'Kameraer', 'Lokalt net')}</div>${box('dev', '', 'Mac og telefoner', 'Sekundære')}</div>
    <div class="sm-ar">→</div>
    <div class="sm-col"><div class="sm-h">Server</div>${box('worker', 'cf', 'Cloudflare Worker', 'Mellemmand · login-nøgler')}${box('kv', 'cf', 'Cloudflare KV', 'Fælles indstillinger · cache')}<div class="sm-row">${box('pages', '', 'GitHub Pages', 'Appens filer')}${box('actions', '', 'GitHub Actions', 'Bygger appen')}</div></div>
    <div class="sm-ar">→</div>
    <div class="sm-col"><div class="sm-h">Tjenester</div><div class="sm-b sm-list"><b>Via serveren</b><ul>${via.map(item).join('') || '<li>–</li>'}</ul></div><div class="sm-b sm-list"><b>Direkte fra skærmen</b><ul>${direct.map(item).join('')}<li><button class="sm-li sm-ok${sel === 'radar' ? ' on' : ''}" data-act="smSel" data-k="radar"><i></i>Regnradar</button></li></ul></div></div>
  </div>
  ${info ? `<div class="sm-info">${info}</div>` : ''}
  <div class="sm-u"><div class="sm-h">Forbrug af de gratis grænser <span class="small muted">· skøn</span></div>${U.map(([n, p, t]) => `<div class="sm-ur"><span>${n}</span><div class="sm-bar"><i class="${p >= 25 ? 'w' : ''}" style="width:${Math.max(2, p)}%"></i></div><span class="small muted">${t}</span></div>`).join('')}</div>
</details>`;
}
function svcProblems() {
  const C = [
    { id: 'server', name: 'Forbindelsen til serveren', page: 'indstillinger', on: hasProxy(), bad: () => (syncState.ok === false ? syncState.msg || 'Ingen forbindelse' : ''), good: () => syncState.ok === true },
    { id: 'aula', name: 'Aula', on: svcUsed('aula') && hasProxy(), bad: () => (AU.state.connected === false ? 'Ikke logget ind længere' : AU.state.err || ''), good: () => AU.state.connected === true && !AU.state.err },
    { id: 'holdsport', name: 'Holdsport', on: svcUsed('holdsport') && hasProxy(), bad: () => (HS.state.connected === false ? 'Ikke logget ind længere' : HS.state.err || ''), good: () => HS.state.connected === true && !HS.state.err },
    { id: 'kampklar', name: 'KampKlar (DBU)', on: svcUsed('kampklar') && hasProxy(), bad: () => (DB.state.connected === false ? 'Ikke logget ind længere' : DB.state.err || ''), good: () => DB.state.connected === true && !DB.state.err },
    { id: 'traening', name: 'Claus Sloth (TrainSoft)', on: svcUsed('traening') && hasProxy(), bad: () => (TS.state.connected === false ? 'Ikke logget ind længere' : TS.state.err || ''), good: () => TS.state.connected === true && !TS.state.err },
    { id: 'tesla', name: 'Tesla', page: 'bilen', on: svcUsed('tesla') && hasProxy(), bad: () => (TE.state.status && TE.state.status.app && !TE.state.status.connected ? 'Ikke logget ind længere' : TE.state.err || ''), good: () => !!(TE.state.status && TE.state.status.connected && TE.state.car && !TE.state.err) },
    { id: 'musik', name: 'Sonos', page: 'musik', on: svcUsed('musik') && hasProxy(), bad: () => (S.state.checked && !S.state.connected ? 'Ikke forbundet' : ''), good: () => S.state.connected },
    { id: 'somfy', name: 'Somfy', page: 'somfy', on: svcUsed('somfy') && hasProxy(), bad: () => SF.state.error || '', good: () => SF.state.checked && !SF.state.error && SF.state.devices.length > 0 },
    { id: 'madro', name: 'Madro', page: 'madro', on: svcUsed('madro'), bad: () => (MD.state.status === 'nologin' ? 'Ikke logget ind i Madro' : MD.state.status === 'error' ? MD.state.error || 'Fejl' : ''), good: () => MD.state.status === 'ok' },
    { id: 'kalender', name: 'Kalenderen', page: 'kalender', on: svcUsed('kalender') && hasProxy(), bad: () => (D.cal && D.cal.errors && D.cal.errors.length ? D.cal.errors.map((e) => e.cal).join(', ') + ' kan ikke hentes' : ''), good: () => !!(D.cal && D.cal.errors && !D.cal.errors.length) },
    { id: 'el', name: 'Strøm', page: 'stroem', on: svcUsed('el'), bad: () => EL.state.error || '', good: () => EL.state.prices.length > 0 && !EL.state.error },
    { id: 'vejr', name: 'Vejret', page: 'vejr', on: svcUsed('vejr'), bad: () => D.weatherErr || '', good: () => !!D.weather && !D.weatherErr }
  ];
  SVC_LAST = C;
  const okSet = svcOkSet(); let changed = false; const now = Date.now(); const out = [];
  C.forEach((c) => {
    if (!c.on) { delete svcDownSince[c.id]; return; }
    let bad = ''; let good = false; try { bad = c.bad(); good = c.good(); } catch (e) { return; }
    if (good && !bad) { delete svcDownSince[c.id]; if (!okSet.has(c.id)) { okSet.add(c.id); changed = true; } return; }
    if (!bad || !okSet.has(c.id)) return;
    if (!svcDownSince[c.id]) svcDownSince[c.id] = now;
    if (now - svcDownSince[c.id] >= 5 * 60000) out.push({ ...c, text: String(bad).slice(0, 160), since: svcDownSince[c.id] });
  });
  if (changed) { try { localStorage.setItem(SVC_OK_KEY, JSON.stringify([...okSet])); } catch (e) { /* ignorer */ } }
  return out;
}
function allMessages() {
  const out = []; const hid = settings.msgHidden || {};
  // Træning: hold inden for dine ønsketider (erstatter de gamle påmindelser om faste dage)
  if (svcUsed('traening') && hasProxy() && TS.state.connected !== false) {
    if (!TS.state.mine) loadTS();
    if (!TS.state.history) TS.loadHistory().then((ch) => { if (ch && ui.page === 'forside') softRender(); });
    // Ønsketider: konkrete hold, der passer
    const mineTs = !settings.me || !(settings.trainsoft || {}).member || settings.me === (settings.trainsoft || {}).member;
    if (mineTs && (settings.trainsoft || {}).wishNotify !== false) tsWishMatches().forEach((m) => { const x = m.ev; const day = tsDayLbl(x.start);
      out.push({ key: 'tsw:' + x.id, app: 'traening', color: '#EF4444', icon: 'traening', title: `Hold der passer: ${tsShort(x.title)} ${day.toLowerCase().startsWith('i ') ? day.toLowerCase() : day} kl. ${hhmm(x.start)}`,
        text: [m.free > 0 ? `${m.free} ledige pladser` : 'Venteliste', m.cal ? (m.cal.ok ? '✓ Passer i kalenderen' : `✗ Kolliderer med ${m.cal.what}`) : ''].filter(Boolean).join(' · '),
        at: x.start, urgent: !!(m.cal && m.cal.ok && m.free > 0 && m.free <= 2), act: `data-act="msgTs" data-v="${m.date}" data-h="${x.start.getHours()}"` }); });
    // Har du brugt alle månedens bookinger og derefter afmeldt et hold, kan du igen booke uden ekstra betaling – det skal du vide
    if (mineTs && TS.state.mine) { const now = new Date(); const mk = tsMonthKey(now); const u = tsUsed(now); const qq = tsQuota(); let full = ''; try { full = localStorage.getItem('easyhome.tsFull') || ''; } catch (e) { /* */ }
      if (u >= qq) { try { localStorage.setItem('easyhome.tsFull', mk); } catch (e) { /* */ } }
      else if (full === mk) out.push({ key: 'tsfree:' + mk + ':' + u, app: 'traening', color: '#16A34A', icon: 'traening', title: `Du kan igen booke uden ekstra betaling`, text: `${qq - u} ${qq - u === 1 ? 'hold' : 'hold'} mere i ${MONTHS[now.getMonth()]} er med i dit abonnement`, at: now, urgent: true, act: 'data-act="nav" data-page="traening"' }); }
  }
  // Holdsport: nye beskeder og aktiviteter, der mangler svar
  if (svcUsed('holdsport') && hasProxy() && HS.state.connected !== false) {
    if (!HS.state.items) loadHS();
    const seen = HS.seenAt();
    (HS.state.messages || []).filter((m) => m.at && m.at.getTime() > seen).forEach((m) => out.push({ key: 'hm:' + m.key, app: 'holdsport', color: m.color || '#0EA5E9', icon: 'holdsport', title: m.title || (m.kind === 'note' ? 'Nyt opslag' : 'Ny kommentar'), text: `${m.team}${m.by ? ' · ' + m.by : ''}: ${m.text.replace(/\s+/g, ' ')}`, at: m.at, urgent: false, act: 'data-act="msgHs"' }));
    hsVisible().filter((x) => hsStatus(x) === 0 && x.actions.length && x.start < addDays(new Date(), 14)).forEach((x) => out.push({ key: 'ha:' + x.key, app: 'holdsport', color: x.color || '#0EA5E9', icon: 'holdsport', title: `Svar på ${x.name || x.type}`, text: `${hsShortDay(x.start)} kl. ${hhmm(x.start)} · ${x.team}`, at: x.start, urgent: x.start < addDays(new Date(), 2), act: `data-act="hsSelGo" data-k="${esc(x.key)}"` }));
  }
  // Trafik: ture i dag/i morgen med vejr, uheld eller forsinkelse – kommer igen, hvis forholdene ændrer sig
  if (svcUsed('trafik') && hasProxy()) {
    if (!TR.state.items) trafikLoad();
    tripInfo(4).filter((t) => t.st !== 'ok').forEach((t) => out.push({ key: 'tr:' + t.e.title + '|' + t.e.start.getTime() + '|' + t.sig, app: 'trafik', color: '#F43F5E', icon: 'trafik', title: `Turen ${t.when.toLowerCase().startsWith('i ') ? t.when.toLowerCase() : 'kl. ' + t.when} · ${t.name}`, text: t.line + (t.e.allDay ? '' : ` · kør senest ${hhmm(new Date(t.e.start - ((t.rt.min || 0) + (t.vd || 0) + 5) * 60000))}`), at: t.e.start, urgent: t.st === 'bad' || (t.wx.length && t.e.start - Date.now() < 24 * 3600000), act: 'data-act="nav" data-page="trafik"' }));
  }
  // KampKlar (DBU): nye beskeder, nye aktiviteter og aktiviteter, der mangler svar
  if (svcUsed('kampklar') && hasProxy() && DB.state.connected) {
    DB.initSeen(); const seen = DB.seenAt(); const sa = DB.seenActs() || []; const DBC = '#16A34A';
    DB.state.messages.filter((m) => m.at && m.at.getTime() > seen).forEach((m) => out.push({ key: 'dm:' + m.id, app: 'kampklar', color: DBC, icon: 'kampklar', title: m.subject || 'Ny besked fra DBU', text: [m.from, m.text].filter(Boolean).join(': '), at: m.at, urgent: false, act: `data-act="dbGo" data-m="${m.id}"` }));
    DB.upcoming().forEach((a) => { const isNew = !sa.includes(a.id); const need = a.state === 'open' && !a.locked;
      if (!isNew && !need) return;
      out.push({ key: 'da:' + a.id + (need ? ':n' : ''), app: 'kampklar', color: DBC, icon: 'kampklar', title: `${need ? 'Svar på' : 'Ny aktivitet:'} ${a.name || a.type}`, text: `${tsDayLbl(a.start)}${a.allDay ? '' : ' kl. ' + hhmm(a.start)} · ${a.type}${a.team ? ' · ' + a.team : ''}`, at: a.start, urgent: need && a.start < addDays(new Date(), 3), act: `data-act="dbGo" data-a="${a.id}"` }); });
  }
  // To do: opgaver, der står på en eller flere personer (husets opgaver i deres måned, gøremål med frist inden for en uge eller uden frist) – for den valgte bruger, ellers for alle navngivne
  if (svcUsed('todo')) {
    const me = settings.me || ''; const TDC = '#22A35A'; const today = startOfDay(new Date()); const lim = addDays(today, 7);
    const forMe = (w) => { const l = TD.whoList(w); return me ? l.includes(me) : l.length > 0; };
    const names = (w) => TD.whoList(w).map((id) => (memberOf(id) || {}).name).filter(Boolean).join(' og ');
    TD.openItems().filter((i) => forMe(i.who) && (!i.due || TD.fromIso(i.due) <= lim)).forEach((i) => { const d = i.due ? TD.fromIso(i.due) : null; const late = TD.overdue(i);
      out.push({ key: 'td:' + i.id + ':' + (i.due || ''), ...(i.src === 'aula' ? { app: 'aula', svc: 'todo', color: AULA_C, icon: 'aula' } : { app: 'todo', color: TDC, icon: 'todo' }), title: i.title, text: [me ? '' : names(i.who), d ? (late ? 'Over tid · ' : 'Senest ') + tdDate(d) : 'Gøremål'].filter(Boolean).join(' · '), at: d || new Date(i.created || Date.now()), got: i.created ? new Date(i.created) : null, urgent: late, act: i.src === 'aula' && svcAllowed('aula') ? 'data-act="auLektier"' : 'data-act="nav" data-page="todo"' }); });
    HS2.current().filter((x) => forMe(x.t.who)).forEach((x) => out.push({ key: 'th:' + x.t.id + ':' + TD.iso(x.s.due), app: 'todo', color: TDC, icon: 'todo', title: HS2.nameOf(x.t), text: [me ? '' : names(x.t.who), hsWhen(x)].filter(Boolean).join(' · '), at: x.s.end, got: x.s.show || x.s.due, urgent: x.s.late, act: 'data-act="nav" data-page="todo"' }));
  }
  // Aula: ulæste beskeder, nye opslag og begivenheder, der venter på svar – kun for de voksne (et barns skærm får ingen Aula-beskeder)
  if (svcUsed('aula') && hasProxy() && AU.state.connected && !aulaMeKid()) {
    const seen = AU.seenAt();
    const mk = aulaMeKid(); const mine = (ids) => !mk || (ids || []).includes(mk.id);
    const mb = auMBinIds(); auGroups(AU.state.threads.filter((t) => mine(t.kidIds) && !mb.includes(t.id))).filter((t) => !t.read).forEach((t) => out.push({ key: 'at:' + t.id + ':' + (t.at ? t.at.getTime() : ''), app: 'aula', color: AULA_C, icon: 'aula', title: (t.subject || 'Ny besked i Aula') + (t.n > 1 ? ` (${t.n})` : ''), text: [t.from, t.text.replace(/\s+/g, ' ')].filter(Boolean).join(': '), at: t.at, urgent: false, act: `data-act="msgAulaT" data-id="${t.id}"` }));
    const pb = auBin(); AU.state.posts.filter((p) => p.at && p.at.getTime() > seen && !pb.bin.includes(p.id) && !pb.gone.includes(p.id)).forEach((p) => out.push({ key: 'ap:' + p.id, app: 'aula', color: AULA_C, icon: 'aula', title: p.title || 'Nyt opslag i Aula', text: [p.from, p.text.replace(/\s+/g, ' ')].filter(Boolean).join(': '), at: p.at, urgent: !!p.important, act: 'data-act="msgAula"' }));
    AU.state.events.filter((x) => x.response === 'waiting' && x.start && x.start > new Date() && mine(x.kids)).forEach((x) => out.push({ key: 'ae:' + x.id, app: 'aula', color: AULA_C, icon: 'aula', title: 'Svar på: ' + x.title, text: `${tsDayLbl(x.start)}${x.allDay ? '' : ' kl. ' + hhmm(x.start)} · ${aulaKids(x.kids).map((k) => k.name.split(' ')[0]).join(', ')}`, at: x.start, urgent: x.start < addDays(new Date(), 3), act: 'data-act="msgAula"' }));
  }
  // Tjenester, der ikke virker
  // Ny udgave af appen på vægskærmen: tryk for at opdatere
  if (LY.isHub()) { apkCheck(); const me = appBuild(); if (ui.apkLatest && me && me < ui.apkLatest) out.push({ key: 'app:' + ui.apkLatest, app: 'system', color: '#64748B', icon: 'indstillinger', title: `Ny app til skærmen: build ${ui.apkLatest}`, text: `Skærmen har build ${me} · tryk for at opdatere`, at: new Date(), act: 'data-act="appUpdate"' }); }
  if (svcUsed('traening')) Object.entries(tsPromo()).forEach(([id, p]) => out.push({ key: 'tsup:' + id, app: 'traening', color: '#16A34A', icon: 'traening', title: `Du er kommet med på ${p.title}`, text: `Fra ventelisten · ${tsDayLbl(new Date(p.start))} kl. ${hhmm(new Date(p.start))}`, at: new Date(p.t), act: 'data-act="nav" data-page="traening"' }));
  svcProblems().forEach((p) => out.push({ key: 'sv:' + p.id + ':' + p.text, app: 'system', page: ((SERVICES.find((x) => x.id === p.id) || {}).pages || [])[0] || '', color: '#64748B', icon: (SERVICES.find((x) => x.id === p.id) || {}).icon || 'indstillinger', title: `${p.name} virker ikke`, text: `${p.text} · siden ${hhmm(new Date(p.since))}`, at: new Date(p.since), urgent: p.id === 'server', act: p.page ? `data-act="nav" data-page="${p.page}"` : `data-act="setTabGo" data-tab="${tabOfSvc(p.id)}"` }));
  // Hvornår kom beskeden? Beskeder og opslag har selv et tidspunkt – ellers det øjeblik, skærmen første gang så den
  const ARRIVE = /^(hm|dm|at|ap|sv):/;
  const res = out.filter((m) => !hid[m.key] && svcAllowed(m.svc || (m.app === 'stroem' ? 'el' : m.app)));
  res.forEach((m) => { if (ARRIVE.test(m.key)) { m.got = m.at; m.about = null; } else { const g = m.got && !isNaN(m.got) && m.got <= new Date() ? m.got : null; m.got = g || msgGot(m.key); m.about = m.at; } });
  msgGotPrune(res);
  return res.sort((a, b) => (b.urgent - a.urgent) || (a.at - b.at));
}
let MSG_GOT = null; const MSG_C = {}; let msgCT = null; let msgCAt = 0;
function msgGot(k) { if (!MSG_GOT) { try { MSG_GOT = JSON.parse(localStorage.getItem('easyhome.msgGot') || '{}'); } catch (e) { MSG_GOT = {}; } }
  if (!MSG_GOT[k]) { MSG_GOT[k] = Date.now(); try { localStorage.setItem('easyhome.msgGot', JSON.stringify(MSG_GOT)); } catch (e) { /* fuld */ } }
  if (!(k in MSG_C)) msgCentral(); // ny besked: spørg serveren, hvornår den første skærm så den
  return new Date(Math.min(MSG_GOT[k], MSG_C[k] || Infinity)); }
// Hvornår en besked kom, er fælles for alle skærme (gemt i workeren: den skærm, der så den først, bestemmer) – så står beskederne i samme rækkefølge overalt
function msgCentral(force = false) {
  if (!hasProxy() || msgCT) return; if (!force && Date.now() - msgCAt < 20000) { msgCT = setTimeout(() => { msgCT = null; msgCentral(true); }, 20000); return; }
  msgCT = setTimeout(async () => {
    msgCT = null; msgCAt = Date.now(); if (!MSG_GOT) return;
    const add = Object.entries(MSG_GOT).filter(([, t]) => t > Date.now() - 180 * 86400000).map(([k, t]) => [k, t]);
    try {
      const r = await (await workerFetch('/msggot', { method: 'POST', body: JSON.stringify({ add }) })).json();
      let ch = false; Object.entries((r && r.got) || {}).forEach(([k, t]) => { if (MSG_C[k] !== t) { MSG_C[k] = t; ch = true; } });
      add.forEach(([k]) => { if (!(k in MSG_C)) MSG_C[k] = 0; }); // ingen fælles tid (ældre worker): brug skærmens egen
      if (ch) { bellRefresh(); if (ui.page === 'forside') softRender(); }
    } catch (e) { add.forEach(([k]) => { if (!(k in MSG_C)) MSG_C[k] = 0; }); }
  }, 1500);
}
setInterval(() => { if (!(window.__ehNight && window.__ehNight())) msgCentral(true); }, 5 * 60000);
function msgGotPrune(list) { if (!MSG_GOT) return; const keep = new Set(list.map((m) => m.key)); const lim = Date.now() - 60 * 86400000; let ch = false;
  Object.keys(MSG_GOT).forEach((k) => { if (!keep.has(k) && MSG_GOT[k] < lim) { delete MSG_GOT[k]; ch = true; } }); if (ch) try { localStorage.setItem('easyhome.msgGot', JSON.stringify(MSG_GOT)); } catch (e) { /* */ } }
// Hvornår kom den (lille, grå) – og hvilken dag handler den om (fed)
const msgGotTxt = (d) => { if (!d) return ''; const k = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000); return 'kom ' + (k <= 0 ? 'kl. ' + hhmm(d) : k === 1 ? 'i går ' + hhmm(d) : `${d.getDate()}/${d.getMonth() + 1}`); };
const msgAboutTxt = (d) => { if (!d) return ''; const k = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000); const t = d.getHours() || d.getMinutes() ? ' ' + hhmm(d) : '';
  return (k === 0 ? 'I dag' : k === 1 ? 'I morgen' : k === -1 ? 'I går' : `${cap(DAYS[d.getDay()])} ${d.getDate()}/${d.getMonth() + 1}`) + t; };
const msgWhenHtml = (m) => `<span class="msw-w">${m.about ? `<b>${esc(msgAboutTxt(m.about))}</b>` : ''}<small>${esc(msgGotTxt(m.got))}</small></span>`;
// Beskeder samlet pr. tjeneste (samme logo som i menuen). I hver gruppe står de i den rækkefølge, de kom – nyeste øverst;
// grupperne står efter deres nyeste besked. Alle vises – listen kan scrolles.
function msgGroups(ms) {
  const gid = (m) => m.page || MSG_PAGE[m.app] || m.app;
  const groups = new Map(); ms.forEach((m) => { const k = gid(m); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); });
  const G = [...groups.entries()].map(([k, l]) => { l.sort((a, b) => (b.got || 0) - (a.got || 0)); return { k, l, last: +(l[0].got || 0) }; }).sort((a, b) => b.last - a.last);
  const label = (k) => (k === 'system' ? 'easyHome' : (PAGES.find((p) => p.id === k) || {}).label || (SERVICES.find((x) => x.id === k) || {}).name || cap(k));
  return G.map((g) => { const m0 = g.l[0]; const logo = msgLogo(m0); const all = ui.msgMore && ui.msgMore[g.k];
    return `<div class="msw-g" style="--mc:${esc(m0.color)}"><div class="msw-gh"><i class="msw-ic${logo ? ' logo' : ''}">${logo || svg(m0.icon, 14)}</i><b>${esc(label(g.k))}</b><span>${g.l.length}</span></div>
      ${g.l.map((m) => `<div class="msw-r${m.urgent ? ' urgent' : ''}" style="--mc:${esc(m.color)}"><button class="msw-m" ${m.act}><span class="msw-t"><b>${esc(m.title)}</b><small>${esc(m.text)}</small></span>${msgWhenHtml(m)}</button><button class="msw-x" data-act="msgHide" data-k="${esc(m.key)}" aria-label="Skjul">×</button></div>`).join('')}</div>`; }).join('');
}
// Samme ikon som i menuen til venstre (logo eller tegning)
const MSG_PAGE = { stroem: 'stroem', el: 'stroem', tesla: 'bilen' };
function msgLogo(m) { const pid = m.page || MSG_PAGE[m.app] || m.app; const tile = NAV_TILE[pid]; if (tile) return tile;
  const img = NAV_LOGO[pid]; if (!img) return ''; const src = /^https:/.test(img) ? img : `https://www.google.com/s2/favicons?domain=${img}&sz=64`;
  const alt = /^https:/.test(img) && !/github\.io$/.test(new URL(img).hostname) ? `https://www.google.com/s2/favicons?domain=${new URL(img).hostname.replace(/^www\./, '')}&sz=64` : '';
  return `<img src="${esc(src)}" alt=""${alt ? ` data-alt="${esc(alt)}"` : ''} onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.removeAttribute('data-alt')}else this.remove()">`; }
const msgWhen = (d) => { if (!d) return ''; const k = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000); return k < 0 ? (Date.now() - d < 86400000 ? hhmm(d) : `${d.getDate()}/${d.getMonth() + 1}`) : k === 0 ? 'I dag' : k === 1 ? 'I morgen' : `${d.getDate()}/${d.getMonth() + 1}`; };
function wBeskeder(size, h = 1, wd = 1) {
  const ms = allMessages(); const n = ms.length;
  const head = cardHead('Beskeder', n ? `<span class="msw-n">${n}</span>` : '');
  if (!n) return head + '<div class="msw-none"><b>✓</b><span>Ingen nye beskeder</span></div>';
  if (shapeKind(wd, h) === 'tiny') { const m = ms[0]; return head + `<button class="msw-tiny" ${m.act} style="--mc:${esc(m.color)}"><i class="${msgLogo(m) ? 'logo' : ''}">${msgLogo(m) || svg(m.icon, 18)}</i><b>${esc(m.title)}</b><small>${esc(m.text)}</small></button>`; }
  return head + `<div class="msw-list">${msgGroups(ms)}</div>`;
}
// Vaner-visningen på Træning: periodevalg øverst, nøgletal, holdtyper/trænere/tidspunkt i tre kolonner, træningsdage og kurve sammenlignet med andre år
function pageTsVaner(seg) {
  TS.loadHistory().then((ch) => { if (ch && ui.page === 'traening') softRender(); });
  const PER = [[30, '1 md.'], [91, '3 mdr.'], [182, '6 mdr.'], [365, '1 år'], [0, 'Alt']];
  const per = (settings.trainsoft || {}).trend; const pd = per === undefined || per === null || per === '' ? 91 : +per;
  const perLbl = pd ? 'seneste ' + PER.find((p) => p[0] === pd)[1].replace('1 md.', 'måned').replace('1 år', 'år') : 'hele perioden';
  const pseg = `<div class="seg tv-per">${PER.map(([d, l]) => `<button class="${d === pd ? 'on' : ''}" data-act="tsTrend" data-v="${d}">${l}</button>`).join('')}</div>`;
  const T = tsTrends(pd);
  if (!T) return `<section class="card tv2"><div class="tv2-top">${seg}${pseg}</div><div class="empty">Henter din træningshistorik …</div></section>`;
  const now = new Date(); const all = (TS.state.history || []).filter((x) => !x.wait && x.start && x.start < now);
  const cnt = (a, b) => all.filter((x) => x.start >= a && x.start < b).length;
  // Nøgletal med sammenligning (samme tid i perioden før)
  const y0 = new Date(now.getFullYear(), 0, 1); const ly0 = new Date(now.getFullYear() - 1, 0, 1); const lyNow = new Date(now); lyNow.setFullYear(now.getFullYear() - 1);
  const m0 = new Date(now.getFullYear(), now.getMonth(), 1); const lm0 = new Date(now.getFullYear(), now.getMonth() - 1, 1); const lmNow = new Date(Math.min(+new Date(now.getFullYear(), now.getMonth(), 0, 23, 59), +new Date(now.getFullYear(), now.getMonth() - 1, now.getDate(), now.getHours(), now.getMinutes())));
  const w0 = addDays(startOfDay(now), -((now.getDay() + 6) % 7)); const lw0 = addDays(w0, -7); const lwNow = addDays(now, -7);
  const st = TS.state.stats || {};
  const cmp = (a, b, lbl) => { const d = a - b; return `<span class="tv2-cmp ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲ +' + d : d < 0 ? '▼ ' + d : '±0'} <small>vs. ${lbl}</small></span>`; };
  const kpi = (n, lbl, extra = '') => `<div class="tv2-k"><b>${n}</b><small>${lbl}</small>${extra}</div>`;
  const yN = cnt(y0, now); const mN = cnt(m0, now); const wN = cnt(w0, now);
  const stats = `<div class="tv2-kpis">
    ${kpi(T.evs.length, 'træninger · ' + esc(perLbl))}${kpi(tpNum(T.perWeek), 'gns. pr. uge')}${kpi(st.total || all.length, 'i alt hos Claus Sloth')}
    ${kpi(yN, 'i år', cmp(yN, cnt(ly0, lyNow), 'sidste år'))}${kpi(mN, 'denne måned', cmp(mN, cnt(lm0, lmNow), 'sidste md.'))}${kpi(wN, 'denne uge', cmp(wN, cnt(lw0, lwNow), 'sidste uge'))}</div>`;
  const bars = (list) => { const mx = Math.max(1, ...list.map((x) => x[1])); return list.length ? list.map(([l, n]) => `<div class="tv-rank"><span>${esc(l)}</span><i><b style="width:${((n / mx) * 100).toFixed(0)}%"></b></i><em>${n}</em></div>`).join('') : '<div class="small muted">Ingen</div>'; };
  const parts = T.hours.slice().sort((x, y) => x[0] - y[0]).map(([h, n]) => [`kl. ${String(h).padStart(2, '0')}`, n]);
  const cols3 = `<div class="tv2-cols"><div class="tv2-col"><div class="hs-dh">Holdtyper</div>${bars(T.types)}</div><div class="tv2-col"><div class="hs-dh">Trænere</div>${bars(T.trainers.map(([n, c]) => [n.split(' ')[0], c]))}</div><div class="tv2-col"><div class="hs-dh">Tidspunkt</div>${bars(parts)}</div></div>`;
  const WD = [1, 2, 3, 4, 5, 6, 0]; const WL = ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn']; const maxD = Math.max(1, ...T.byDay);
  const days = `<div class="tv-days">${WD.map((wd, i) => { const n = T.byDay[wd]; const hb = T.habits.find((x) => x.wd === wd); return `<div class="tv-d${hb ? ' habit' : ''}"><span class="tv-bar"><i style="height:${((n / maxD) * 100).toFixed(0)}%"></i></span><b>${n}</b><small>${WL[i]}</small>${hb ? `<em>kl. ${hb.hour}</em>` : '<em></em>'}</div>`; }).join('')}</div>`;
  return `<section class="card tv2"><div class="tv2-top">${seg}${pseg}</div>${stats}${cols3}
    <div class="tv2-low"><div class="tv2-days"><div class="hs-dh">Dine træningsdage · ${esc(perLbl)}</div>${days}</div><div class="tv2-curve"><div class="hs-dh">${pd ? esc(cap(perLbl)) : 'Hele året'} sammenlignet med andre år</div>${tvCurve(all, pd)}</div></div></section>`;
}
// Kurve: træninger lagt sammen gennem perioden – i år og de samme perioder tidligere år
function tvCurve(all, pd) {
  const now = new Date(); const COL = ['#EF4444', '#3B82F6', '#94A3B8', '#C4B5FD'];
  const series = [];
  const first = all.reduce((m, x) => (x.start < m ? x.start : m), now);
  for (let k = 0; k < 4; k++) {
    let a; let b; let lbl;
    if (pd) { b = new Date(now); b.setFullYear(now.getFullYear() - k); a = addDays(startOfDay(b), -pd); lbl = String(now.getFullYear() - k); }
    else { a = new Date(now.getFullYear() - k, 0, 1); b = k ? new Date(now.getFullYear() - k + 1, 0, 1) : now; lbl = String(now.getFullYear() - k); }
    if (b <= first) break;
    const len = pd || 366; const pts = new Array(len + 1).fill(0);
    all.filter((x) => x.start >= a && x.start < b).forEach((x) => { const i = Math.floor((x.start - a) / 86400000); if (i >= 0 && i <= len) pts[i]++; });
    let c = 0; const cum = pts.map((v) => (c += v)); const upto = Math.min(len, Math.floor((b - a) / 86400000));
    series.push({ lbl, col: COL[k], cum: cum.slice(0, upto + 1), total: c });
  }
  if (!series.length) return '<div class="small muted">Ingen data</div>';
  const W = 800; const H = 220; const L = 34; const R = 12; const Tp = 10; const B = 22; const len = pd || 366;
  const mx = Math.max(1, ...series.map((s) => s.total)); const X = (i) => L + (i / len) * (W - L - R); const Y = (v) => Tp + (1 - v / mx) * (H - Tp - B);
  const grid = [0, 0.5, 1].map((f) => `<line x1="${L}" x2="${W - R}" y1="${Y(mx * f).toFixed(1)}" y2="${Y(mx * f).toFixed(1)}"/><text x="${L - 6}" y="${(Y(mx * f) + 4).toFixed(1)}" text-anchor="end">${Math.round(mx * f)}</text>`).join('');
  const ticks = pd ? [0, 0.5, 1].map((f) => { const d = addDays(startOfDay(now), -pd + Math.round(pd * f)); return `<text x="${X(len * f).toFixed(1)}" y="${H - 4}" text-anchor="${f === 0 ? 'start' : f === 1 ? 'end' : 'middle'}">${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}</text>`; }).join('')
    : [0, 3, 6, 9].map((m) => `<text x="${X(Math.round(m * 30.5)).toFixed(1)}" y="${H - 4}">${MONTHS[m].slice(0, 3)}</text>`).join('');
  const lines = series.slice().reverse().map((s) => `<polyline fill="none" stroke="${s.col}" stroke-width="${s === series[0] ? 3.5 : 2}" stroke-linejoin="round" points="${s.cum.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`).join('');
  return `<div class="tv2-legend">${series.map((s) => `<span style="--c:${s.col}"><i></i>${s.lbl} · <b>${s.total}</b></span>`).join('')}</div><svg class="tv2-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Træninger gennem perioden sammenlignet med andre år"><g class="gr">${grid}${ticks}</g>${lines}</svg>`;
}
/* ---------- Træning: fremskridt (målinger og tests fra TrainSoft) ---------- */
const TP_MAIN = ['weight', 'fat_percentage', 'muscle_mass', 'fat_mass', 'organ_fat', 'bodyage', 'water_percentage', 'bmi'];
const TP_LOWER = /^(fat_percentage|fat_mass|organ_fat|bodyage|bmi|waist|upper_waist|hip|.*_fat_percentage)$/;
const TP_HIGHER = /^(muscle_mass|water_percentage)$/;
// Hvilken retning er en forbedring? true = lavere er bedre, false = højere er bedre, null = neutral
function tpLower(x) {
  if (x.lower !== null && x.lower !== undefined) return x.lower;
  const k = x.key.replace(/^[mt]:/, '');
  if (x.group === 'test') return /ron|løb|cykel|sprint|kondi|bike|row|run/i.test(x.title) ? true : false;
  return TP_LOWER.test(k) ? true : TP_HIGHER.test(k) ? false : null;
}
const tpNum = (v, d = 1) => v.toLocaleString('da-DK', { minimumFractionDigits: 0, maximumFractionDigits: d });
function tpFmt(v, unit) { if (unit === 'sek' && Math.abs(v) >= 60) { const a = Math.abs(Math.round(v)); return (v < 0 ? '−' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0') + ' min'; } return tpNum(v) + (unit ? (unit === '%' ? '%' : ' ' + unit) : ''); }
const tpDate = (d, long) => { const t = new Date(d + 'T12:00'); return long ? `${t.getDate()}. ${MONTHS[t.getMonth()]} ${t.getFullYear()}` : `${MONTHS[t.getMonth()].slice(0, 3)} ${String(t.getFullYear()).slice(2)}`; };
function tpDelta(x, a, b, short) {
  const d = b - a; if (Math.abs(d) < 0.05) return `<span class="tp-d same">${short ? '±0' : 'uændret'}</span>`;
  const lo = tpLower(x); const good = lo === null ? null : lo ? d < 0 : d > 0;
  return `<span class="tp-d ${good === null ? 'neu' : good ? 'good' : 'bad'}">${d > 0 ? '▲' : '▼'} ${d > 0 ? '+' : '−'}${tpFmt(Math.abs(d), x.unit)}</span>`;
}
function tpSpark(pts) {
  if (pts.length < 2) return '';
  const vs = pts.map((p) => p.v); const lo = Math.min(...vs); const hi = Math.max(...vs); const r = hi - lo || 1;
  return `<svg class="tp-spark" viewBox="0 0 60 20" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map((p, i) => `${(i / (pts.length - 1)) * 60},${18 - ((p.v - lo) / r) * 16}`).join(' ')}"/></svg>`;
}
function tpChart(x) {
  const pts = x.points; const W = 640; const H = 320; const L = 44; const R = 16; const T = 22; const B = 30;
  const ts = pts.map((p) => Date.parse(p.d + 'T12:00')); const t0 = ts[0]; const t1 = ts[ts.length - 1]; const tr = t1 - t0 || 1;
  const vs = pts.map((p) => p.v); let lo = Math.min(...vs); let hi = Math.max(...vs); const pad0 = (hi - lo) * 0.18 || Math.max(1, hi * 0.05); lo -= pad0; hi += pad0;
  const X = (t) => (pts.length === 1 ? (L + W - R) / 2 : L + ((t - t0) / tr) * (W - L - R)); const Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const dec = x.dec ?? 1;
  const grid = [0, 0.5, 1].map((f) => { const v = lo + (hi - lo) * f; return `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="ax" x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${tpNum(v, x.unit === 'sek' ? 0 : dec)}</text>`; }).join('');
  const line = pts.map((p, i) => `${X(ts[i]).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
  const area = pts.length > 1 ? `<polygon class="ar" points="${X(t0).toFixed(1)},${H - B} ${line} ${X(t1).toFixed(1)},${H - B}"/>` : '';
  const many = pts.length > 10; let lastX = -99;
  const dots = pts.map((p, i) => { const cx = X(ts[i]); const show = !many || i === 0 || i === pts.length - 1 || cx - lastX > 60; const lbl = show && cx - lastX > 34; if (lbl) lastX = cx;
    return `${x.noDots && i !== pts.length - 1 ? '' : `<circle cx="${cx.toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="${i === pts.length - 1 ? 6 : 4}"${i === pts.length - 1 ? ' class="last"' : ''}/>`}${lbl ? `<text class="pv" x="${cx.toFixed(1)}" y="${(Y(p.v) - 10).toFixed(1)}" text-anchor="middle">${tpNum(p.v, dec)}</text><text class="ax" x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle">${tpDate(p.d)}</text>` : ''}`; }).join('');
  return `<svg class="tp-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(x.title)} over tid"><g class="gr">${grid}</g>${area}<polyline class="ln" points="${line}"/>${dots}</svg>`;
}
function pageTsProgress(seg) {
  TS.loadProgress().then((ch) => { if (ch && ui.page === 'traening') softRender(); });
  const all = TS.state.progress && TS.state.progress.filter((x) => x.group !== 'test');
  if (!all) return `<div class="tp-page"><aside class="card ts-left">${seg}<div class="ts-lsc"><div class="empty">Henter dine målinger …</div></div></aside><section class="card"></section></div>`;
  if (!all.length) return `<div class="tp-page"><aside class="card ts-left">${seg}<div class="ts-lsc"><div class="empty">${esc(TS.state.progressErr || 'Ingen målinger i TrainSoft endnu.')}</div></div></aside><section class="card"></section></div>`;
  const k0 = (x) => x.key.replace(/^m:/, '');
  const groups = [
    ['Krop', all.filter((x) => x.group === 'krop' && TP_MAIN.includes(k0(x))).sort((a, b) => TP_MAIN.indexOf(k0(a)) - TP_MAIN.indexOf(k0(b)))],
    ['Cm-mål', all.filter((x) => x.group === 'cm')],
    ['Fedt pr. kropsdel', all.filter((x) => x.group === 'krop' && !TP_MAIN.includes(k0(x)))],
  ].filter((g) => g[1].length);
  const sel = all.find((x) => x.key === ui.tpSel) || groups[0][1][0];
  const P = sel.points; const first = P[0]; const last = P[P.length - 1]; const prev = P[P.length - 2];
  const lo = tpLower(sel); const best = lo === null ? null : P.reduce((m, p) => ((lo ? p.v < m.v : p.v > m.v) ? p : m), P[0]);
  const lastAll = all.reduce((m, x) => (x.points.length && x.points[x.points.length - 1].d > m ? x.points[x.points.length - 1].d : m), '');
  const list = groups.map(([g, xs]) => `<div class="tp-g"><div class="hs-dh">${g}</div>${xs.map((x) => { const a = x.points[0]; const b = x.points[x.points.length - 1];
    return `<button class="tp-it${x.key === sel.key ? ' on' : ''}" data-act="tpSel" data-v="${esc(x.key)}"><span class="tp-n">${esc(x.title)}</span><b>${tpFmt(b.v, x.unit)}</b>${tpSpark(x.points)}${x.points.length > 1 ? tpDelta(x, a.v, b.v, true) : '<span></span>'}</button>`; }).join('')}</div>`).join('');
  return `<div class="tp-page">
    <aside class="card ts-left">${seg}<div class="ts-lsc"><div class="tp-list">${list}</div><small class="muted">Seneste måling ${esc(tpDate(lastAll, true))}</small></div></aside>
    <section class="card tp-main">
      <div class="tp-h"><div><span class="tp-ht">${esc(sel.title)}</span><b class="tp-big">${tpFmt(last.v, sel.unit)}</b><small class="muted">${esc(tpDate(last.d, true))} · ${P.length} ${P.length === 1 ? 'måling' : 'målinger'}</small></div>
        <div class="tp-stats">${P.length > 1 ? `<div><small>Siden start · ${esc(tpDate(first.d))}</small>${tpDelta(sel, first.v, last.v)}</div><div><small>Siden sidst · ${esc(tpDate(prev.d))}</small>${tpDelta(sel, prev.v, last.v)}</div>` : ''}${best && P.length > 1 ? `<div><small>Bedste</small><b>${tpFmt(best.v, sel.unit)}</b><span class="muted">${esc(tpDate(best.d))}</span></div>` : ''}</div></div>
      <div class="tp-cw">${tpChart(sel)}</div>
      <div class="tp-tbl">${P.slice().reverse().map((p, i, arr) => `<span><small>${esc(tpDate(p.d, true))}</small><b>${tpFmt(p.v, sel.unit)}</b>${arr[i + 1] ? tpDelta(sel, arr[i + 1].v, p.v, true) : '<i></i>'}</span>`).join('')}</div>
    </section></div>`;
}
function pageTraening() {
  if (!hasProxy()) return '<div class="empty">Kræver forbindelsen til jeres server.</div>';
  if (TS.state.connected === false) return '<div class="empty">Claus Sloth er ikke forbundet. Forbind under Indstillinger → Claus Sloth.</div>';
  if (!TS.state.mine) { loadTS(); return '<div class="empty">Henter fra TrainSoft …</div>'; }
  const seg = `<div class="seg tp-seg"><button class="${ui.tsView ? '' : 'on'}" data-act="tsView" data-v="">Hold</button><button class="${ui.tsView === 'vaner' ? 'on' : ''}" data-act="tsView" data-v="vaner">Vaner</button><button class="${ui.tsView === 'prog' ? 'on' : ''}" data-act="tsView" data-v="prog">Fremskridt</button></div>`;
  // Fanerne Hold / Vaner / Fremskridt står samme sted på alle tre visninger
  const bar = `<div class="ts-tabsbar">${seg}</div>`;
  if (ui.tsView === 'prog') return `<div class="ts-wrap">${bar}${pageTsProgress('')}</div>`;
  if (ui.tsView === 'vaner') return `<div class="ts-wrap">${bar}${pageTsVaner('')}</div>`;
  // Kun de dage, der kan bookes: i dag + 30 dage (kan ændres under Indstillinger → Forbindelse)
  const horizon = isoDay(addDays(startOfDay(new Date()), +((settings.trainsoft || {}).days) || 30));
  // Alle dage fra i dag og frem til "kan booke dage frem" (standard 30) kan vælges – også dem, TrainSoft endnu ikke har åbnet for booking
  const dates = (() => { const out = new Set(((TS.state.filters && TS.state.filters.dates) || []).map((d) => d.value).filter((v) => v && v <= horizon)); for (let i = 0; i <= (+((settings.trainsoft || {}).days) || 30); i++) out.add(isoDay(addDays(startOfDay(new Date()), i))); return [...out].filter((v) => v <= horizon).sort(); })();
  const center = (settings.trainsoft || {}).center || '';
  const pastSel = ui.tsDate && ui.tsDate < isoDay(new Date());
  let date = ui.tsDate && (dates.includes(ui.tsDate) || pastSel) ? ui.tsDate : dates[0] || isoDay(new Date());
  // Ingen valgt dag, og dagens hold er slut: vis næste dag
  if (!ui.tsDate && date === isoDay(new Date())) { const Dt = TS.state.days[TS.dayKey(date, { center })]; if (!Dt) TS.loadDay(date, { center }).then((ch) => { if (ch && ui.page === 'traening') softRender(); }); if (Dt && !Dt.events.some((x) => !x.end || x.end > new Date()) && dates[dates.indexOf(date) + 1]) date = dates[dates.indexOf(date) + 1]; }
  const centers = ((TS.state.filters && TS.state.filters.centers) || []).filter((c) => c.value !== null);
  const free = !!ui.tsFree; const type = ui.tsType || ''; const trainer = ui.tsTrainer || '';
  const F = { center, free, type, trainer };
  // Med træner eller holdtype valgt: vis alle kommende hold på tværs af dage (kan skiftes til én dag)
  const span = !pastSel && (type || trainer) && ui.tsSpan !== 'day';
  const qd = span ? '' : date;
  if (!TS.state.history) TS.loadHistory().then((ch) => { if (ch && ui.page === 'traening') softRender(); });
  if (!pastSel) TS.loadDay(qd, F).then((ch) => { if (ch && ui.page === 'traening') softRender(); });
  const D2 = TS.state.days[TS.dayKey(qd, F)];
  const types = ((TS.state.filters && TS.state.filters.types) || []).filter((x) => x.value !== null);
  const trainers = ((TS.state.filters && TS.state.filters.trainers) || []).filter((x) => x.value !== null);
  // Abonnement: bookinger brugt i den valgte dags måned
  const q = tsQuota(); const used = tsUsed(new Date(date + 'T12:00')); const leftQ = Math.max(0, q - used);
  const qM = MONTHS[new Date(date + 'T12:00').getMonth()]; const qP = tsUsedParts(new Date(date + 'T12:00'));
  const quota = leftQ > 0 ? `<div class="ts-qtop free"><span class="ts-qok">✓</span><span><b>${leftQ} ${leftQ === 1 ? 'hold' : 'hold'} mere</b> i ${esc(qM)} uden ekstra betaling<small>${used} af ${q} brugt · ${qP.done} trænet + ${qP.up} kommende${qP.wait ? ` + ${qP.wait} på venteliste` : ''}</small></span></div>`
    : `<div class="ts-qtop over"><span class="ts-qok">!</span><span><b>Alle ${q} hold brugt</b> i ${esc(qM)}<small>${qP.done} trænet + ${qP.up} kommende${qP.wait ? ` + ${qP.wait} på venteliste` : ''} · næste koster ekstra</small></span></div>`;
  const evs = D2 ? D2.events.filter((x) => x.start && (!x.end || x.end > new Date()) && (!span || isoDay(x.start) <= horizon)).sort((a, b) => a.start - b.start) : null;
  const hits = span && evs ? [...new Set(evs.map((x) => isoDay(x.start)))] : null;
  // Del dagen i morgen / formiddag / eftermiddag / aften
  const parts0 = [['Morgen', 0, 12], ['Middag', 12, 17], ['Aften', 17, 24]];
  const part = (settings.trainsoft || {}).part || ''; const parts = part ? parts0.filter((p) => p[0] === part) : parts0;
  const inPart = (x) => parts.some(([, a, b]) => x.start.getHours() >= a && x.start.getHours() < b);
  const pastList = pastSel ? (TS.state.history || []).filter((x) => x.start && isoDay(x.start) === date).sort((a, b) => a.start - b.start) : null;
  const body = pastSel ? (pastList.length ? `<div class="ts-part">${pastList.map((x) => `<div class="ts-row${x.wait ? ' onwait' : ' booked'}"><span class="ts-rmain"><span class="ts-rt"><b>${hhmm(x.start)}</b><small>${x.end ? hhmm(x.end) : ''}</small></span><span class="ts-rm"><b>${esc(tsShort(x.title))}</b><small>${esc([x.trainer, x.center].filter(Boolean).join(' · '))}</small>${x.people && x.people.length ? `<small class="ts-with">Med ${esc(x.people.join(', '))}</small>` : ''}</span></span><span class="ts-ract"><span class="ts-done">${x.wait ? '⏳ Venteliste' : '✓ Trænet'}</span></span></div>`).join('')}</div>` : '<div class="empty">Ingen træning denne dag.</div>')
    : evs === null ? '<div class="empty">Henter holdplanen …</div>' : !evs.length ? `<div class="empty">Ingen hold ${span ? 'i perioden' : 'denne dag'}.</div>`
    : span ? (() => { const xs = evs.filter(inPart); if (!xs.length) return `<div class="empty">Ingen hold ${part.toLowerCase()} i perioden.</div>`; const g = new Map(); xs.forEach((x) => { const k = isoDay(x.start); if (!g.has(k)) g.set(k, []); g.get(k).push(x); }); return [...g].map(([k, ys]) => { const d = new Date(k + 'T12:00'); return `<div class="ts-part"><div class="hs-dh">${esc(tsDayLbl(d))}${tsDayLbl(d).includes('/') ? '' : ` · ${d.getDate()}/${d.getMonth() + 1}`}</div>${ys.map(tsRow).join('')}</div>`; }).join(''); })()
    : !parts.some(([, a, b]) => evs.some((x) => x.start.getHours() >= a && x.start.getHours() < b)) ? `<div class="empty">Ingen hold ${part ? part.toLowerCase() : ''} denne dag.</div>` : parts.map(([lbl, a, b]) => { const xs = evs.filter((x) => x.start.getHours() >= a && x.start.getHours() < b); return xs.length ? `<div class="ts-part"><div class="hs-dh">${lbl}</div>${xs.map(tsRow).join('')}</div>` : ''; }).join('');
  const dt = new Date(date + 'T12:00');
  const mine = tsMineNow().filter((x) => x.end && x.end > new Date()).sort((a, b) => a.start - b.start);
  const canc = TS.state.maxCancellations ? `<div class="ts-canc">Afmeldinger denne måned <b>${TS.state.cancellations}/${TS.state.maxCancellations}</b></div>` : '';
  // Booking først: dagsstrimmel øverst, søgning (dagsdel, holdtype, træner) og holdene som store kort. Mine hold og abonnement i siden.
  const mineDays = new Set((TS.state.mine || []).filter((x) => x.start).map((x) => isoDay(x.start)));
  const strip = `<div class="ts-strip" id="tsStrip">${dates.map((k) => { const d0 = new Date(k + 'T12:00'); const on = !span && k === date; const hit = hits && hits.includes(k);
    return `<button class="tsd${on ? ' on' : ''}${mineDays.has(k) ? ' mine' : ''}${hits ? (hit ? ' hit' : ' dim') : ''}${d0.getDay() === 0 || d0.getDay() === 6 ? ' we' : ''}" data-act="tsDate" data-v="${k}"><small>${sameDay(d0, new Date()) ? 'I dag' : esc(cap(DAYS[d0.getDay()]).slice(0, 3))}</small><b>${d0.getDate()}</b><i>${esc(MONTHS[d0.getMonth()].slice(0, 3))}</i></button>`; }).join('')}</div>`;
  requestAnimationFrame(() => { const st = document.getElementById('tsStrip'); const on = st && st.querySelector('.tsd.on'); if (on && !st._done) { st.scrollLeft = Math.max(0, on.offsetLeft - st.clientWidth / 2 + on.clientWidth / 2); st._done = true; } });
  return `<div class="ts-wrap">${bar}<div class="ts-book">
    ${span ? '' : `<div class="ts-bk-top">${quota}</div>`}
    <div class="ts-bk-head">
    <section class="card ts-bk-cal"><div class="ts-cal">${tsMonthCal(dates, span ? '' : date, hits)}</div></section>
    <section class="card ts-search">
      <div class="ts-filters">${centers.length > 1 ? [{ value: '', label: 'Alle centre' }].concat(centers).map((c) => `<button class="chip${String(center) === String(c.value ?? '') ? ' accent' : ''}" data-act="tsCenter" data-v="${esc(c.value ?? '')}">${esc(c.label)}</button>`).join('') : ''}<button class="chip${free ? ' accent' : ''}" data-act="tsFree">Kun ledige</button>
        <select class="ts-sel2${type ? ' on' : ''}" data-tsf="type" aria-label="Holdtype"><option value="">Alle holdtyper</option>${types.map((x) => `<option value="${x.value}"${String(type) === String(x.value) ? ' selected' : ''}>${esc(tsShort(x.label))}</option>`).join('')}</select>
        <select class="ts-sel2${trainer ? ' on' : ''}" data-tsf="trainer" aria-label="Træner"><option value="">Alle trænere</option>${trainers.map((x) => `<option value="${x.value}"${String(trainer) === String(x.value) ? ' selected' : ''}>${esc(x.label.replace(/\s+/g, ' '))}</option>`).join('')}</select>
        ${type || trainer ? '<button class="linkbtn" data-act="tsClear">Nulstil</button>' : ''}</div>
    
      <div class="seg ts-parts">${[['Morgen', 'Morgen <small>før 12</small>'], ['Middag', 'Middag <small>12–17</small>'], ['Aften', 'Aften <small>efter 17</small>']].map(([v, l]) => `<button class="${part === v ? 'on' : ''}" data-act="tsPart" data-v="${v}">${l}</button>`).join('')}</div>
    </section>
    </div>
    <div class="ts-bk-main">
      <section class="card ts-right ts-bk-list">
      <div class="ts-rh">${span ? `<b>${esc(trainer ? ((trainers.find((x) => String(x.value) === String(trainer)) || {}).label || 'Træner').replace(/\s+/g, ' ') : tsShort((types.find((x) => String(x.value) === String(type)) || {}).label || 'Holdtype'))}${evs ? ` <small class="ts-cnt">${evs.filter(inPart).length} hold</small>` : ''}</b>` : `<b>${esc(cap(DAYS_LONG[dt.getDay()]))} ${dt.getDate()}. ${esc(MONTHS[dt.getMonth()])}</b>`}${type || trainer ? `<div class="seg ts-span"><button class="${span ? 'on' : ''}" data-act="tsSpan" data-v="all">Alle dage</button><button class="${span ? '' : 'on'}" data-act="tsSpan" data-v="day">Valgt dag</button></div>` : ''}</div>
      <div class="ts-list">${body}${D2 && D2.err ? `<div class="small err">${esc(D2.err)}</div>` : ''}${ui.tsMsg ? `<div class="small ${ui.tsMsg.err ? 'err' : 'muted'}">${esc(ui.tsMsg.text)}</div>` : ''}</div>
      </section>
      <aside class="card ts-bk-side"><div class="ts-mine"><div class="hs-dh">Mine hold (${mine.length})</div>${mine.map((x) => `<button class="ts-mi${isoDay(x.start) === date ? ' on' : ''}${x.onWait ? ' wait' : ''}" data-act="tsDate" data-v="${isoDay(x.start)}"><b>${esc(tsDayLbl(x.start))} ${hhmm(x.start)}</b><span>${esc(tsShort(x.title))}</span>${(() => { const c = tsClash(x); return c ? `<em class="ts-clash${c.over ? ' over' : ''}">⚠ ${esc(c.txt)}</em>` : ''; })()}${x.onWait ? `<em class="ts-mw">⏳ ${x.waitPos ? `Nr. ${x.waitPos} på venteliste` : 'Venteliste'}</em>` : ''}</button>`).join('') || '<div class="small muted">Ingen hold booket</div>'}</div>
        <div class="ts-quota"><div class="hs-dh">Bookinger pr. måned</div>${[...new Set([0, 1, 2].map((k) => { const m = new Date(new Date().getFullYear(), new Date().getMonth() + k, 1); return m <= addDays(new Date(), +((settings.trainsoft || {}).days) || 30) ? +m : null; }).filter(Boolean))].map((t) => { const m = new Date(t); const P = tsUsedParts(m); const u = P.n; const q = tsQuota(); return `<div class="ts-q${u >= q ? ' over' : u >= q - 2 ? ' low' : ''}"><span>${esc(cap(MONTHS[m.getMonth()]))}</span><span class="ts-bar"><i style="width:${Math.min(100, (u / q) * 100).toFixed(0)}%"></i></span><b>${u}/${q}</b><small class="ts-qd">${P.done ? P.done + ' trænet · ' : ''}${P.up} booket${P.wait ? ` · ${P.wait} venteliste` : ''}${q - u > 0 ? ` · ${q - u} ledige` : ''}</small></div>`; }).join('')}<small>Big Group tæller ikke med. Venteliste tæller, til holdet starter.</small></div>
        ${canc}</aside>
    </div>
  </div></div>`;
}
function trainsoftSettings() {
  const c = TS.state.connected; const t = settings.trainsoft || {};
  if (c === null && hasProxy()) loadTS();
  if (!c) return `<section class="card"><b>Login</b>
    <div class="form"><label class="f">Center (adresse-navn)<input type="text" id="tsSite" value="${esc(t.site || 'claussloth')}" autocomplete="off"></label><label class="f">E-mail<input type="email" id="tsUser" autocomplete="username" value="${esc(t.email || '')}"></label><label class="f">Adgangskode<input type="password" id="tsPass" autocomplete="current-password"></label></div>
    <div class="row"><button class="btn primary" data-act="tsConnect">Forbind TrainSoft</button></div>
    ${ui.tsSetMsg ? `<div class="small ${ui.tsSetMsg.err ? 'err' : 'muted'}">${esc(ui.tsSetMsg.text)}</div>` : ''}</section>`;
  return `<section class="card"><div class="sechead2"><b>Forbundet ✓</b><button class="btn line" data-act="tsDisconnect">Afbryd</button></div><div class="small muted">${esc(t.email || '')}</div>
    ${ui.tsSetMsg ? `<div class="small ${ui.tsSetMsg.err ? 'err' : 'muted'}">${esc(ui.tsSetMsg.text)}</div>` : ''}</section>`;
}
// Fanen "Claus Sloth" under Indstillinger: alt andet end selve opkoblingen
function trainsoftPrefs() {
  const c = TS.state.connected; const t = settings.trainsoft || {};
  if (c === null && hasProxy()) loadTS();
  if (!c) return `<section class="card"><div class="empty">${c === null ? 'Henter …' : 'Claus Sloth er ikke forbundet.'} </div></section>`;
  const centers = ((TS.state.filters && TS.state.filters.centers) || []).filter((x) => x.value !== null);
  return `<section class="card"><b>Claus Sloth</b>
    <div class="hs-map"><label class="f">Hører til<select data-tsset="member"><option value="">Ingen</option>${members().map((m) => `<option value="${m.id}"${t.member === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>
    <label class="f">Bookinger pr. måned<input type="number" min="0" max="99" data-tsset="quota" value="${esc(t.quota || 12)}"></label>
    <label class="f">Kan booke dage frem<input type="number" min="1" max="90" data-tsset="days" value="${esc(t.days || 30)}"></label>
    ${centers.length ? `<label class="f">Foretrukket center<select data-tsset="center"><option value="">Alle centre</option>${centers.map((x) => `<option value="${x.value}"${String(t.center) === String(x.value) ? ' selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>` : ''}</div>
    <button class="svc2-r${t.inCal !== false ? ' on' : ''}" data-act="tsInCal" role="switch" aria-checked="${t.inCal !== false}" style="--tc:#EF4444"><i class="tab-ic">${svg('kalender', 18)}</i><b>Vis mine hold i kalenderen</b><span class="tgl" aria-hidden="true"><i></i></span></button>
    </section>${tsWishSettings()}`;
}
// Vælg en, flere eller alle (ingen valgt = alle): fold-ud med knapper
const tsLabels = (k) => [...new Set(((TS.state.filters && TS.state.filters[k]) || []).filter((x) => x.value !== null && x.value !== '' && x.label).map((x) => String(x.label).trim()))].sort((a, b) => a.localeCompare(b, 'da'));
function twPick(i, w, k, noun) {
  const cur = twList(w, k); const all = [...new Set([...tsLabels(k), ...cur])].sort((a, b) => a.localeCompare(b, 'da'));
  const sum = !cur.length ? `Alle ${noun}` : cur.length === 1 ? cur[0] : `${cur.length} ${noun}`; const open = ui.twOpen === i + k;
  const row = (on, act, v, label) => `<button class="tw-opt${on ? ' on' : ''}" role="menuitemcheckbox" aria-checked="${on}" data-act="${act}" data-i="${i}" data-k="${k}"${v !== null ? ` data-v="${esc(v)}"` : ''}><i class="tw-box">${on ? '✓' : ''}</i>${esc(label)}</button>`;
  return `<div class="tw-pick${cur.length ? ' on' : ''}${open ? ' open' : ''}"><button class="tw-sum" data-act="twOpen" data-v="${i + k}" aria-haspopup="true" aria-expanded="${open}"><span>${esc(sum)}</span><b>▾</b></button>
    ${open ? `<div class="tw-menu" role="menu">${row(!cur.length, 'twAll', null, `Alle ${noun}`)}<hr>${all.map((l) => row(cur.includes(l), 'twPickOne', l, l)).join('') || '<div class="small muted" style="padding:8px 12px">Henter …</div>'}</div>` : ''}</div>`;
}
// Ønsketider: dage + tidsrum (flere rækker), besked til/fra (hele bookingvinduet, "Kan booke dage frem") og evt. tjek af udvalgte kalendere
function tsWishSettings() {
  if (!TS.state.filters && TS.state.connected) TS.loadDay(isoDay(new Date()), {}).then((ch) => { if (ch && ui.page === 'indstillinger') softRender(); }); // trænere og holdtyper til valgene
  const t = settings.trainsoft || {}; const W = t.wishes || []; const DL = ['M', 'T', 'O', 'T', 'F', 'L', 'S']; const DV = [1, 2, 3, 4, 5, 6, 0];
  const rows = W.map((w, i) => `<div class="tw-row"><div class="tw-days">${DV.map((v, k) => `<button class="tw-d${(w.days || []).includes(v) ? ' on' : ''}" data-act="twDay" data-i="${i}" data-v="${v}" aria-pressed="${(w.days || []).includes(v)}">${DL[k]}</button>`).join('')}</div>
    <input type="time" value="${esc(w.from || '')}" data-tw="${i}" data-k="from" aria-label="Fra"><span>–</span><input type="time" value="${esc(w.to || '')}" data-tw="${i}" data-k="to" aria-label="Til">
    ${twPick(i, w, 'trainers', 'trænere')}${twPick(i, w, 'types', 'holdtyper')}<button class="tddel" data-act="twDel" data-i="${i}" aria-label="Slet">×</button></div>`).join('');
  return `<section class="card wide"><div class="sechead2"><b>Ønsketider for træning</b><button class="btn line" data-act="twAdd">+ Tidsrum</button></div>
    ${rows || '<div class="small muted">Ingen ønsketider endnu.</div>'}
    ${W.length ? `<div class="tw-opts"><button class="svc2-r${t.wishNotify !== false ? ' on' : ''}" data-act="twNotify" role="switch" aria-checked="${t.wishNotify !== false}" style="--tc:#EF4444"><i class="tab-ic">🔔</i><b>Giv besked, når et hold, der passer, åbner for booking (${esc(+t.days || 30)} dage før)</b><span class="tgl" aria-hidden="true"><i></i></span></button>
      <div class="tw-calw"><small>Tjek om jeg er ledig i</small><div class="tw-cals">${tsWishCalAll().map((c) => { const on = tsWishCals().includes(c.id); return `<button class="chip${on ? ' accent' : ''}" data-act="twCalPick" data-id="${esc(c.id)}" aria-pressed="${on}">${on ? '✓ ' : ''}${esc(c.name)}</button>`; }).join('') || '<span class="small muted">Ingen kalendere</span>'}</div></div></div>` : ''}</section>`;
}

/* ---------- Holdsport ---------- */
const hsWho = (x) => { const m = memberOf(HS.memberOf(x.pid)); return m ? `<span class="tdav" style="--c:${esc(m.color)}" title="${esc(m.name)}">${esc(initials(m.name))}</span>` : `<span class="hs-who">${esc((x.who || '').split(' ')[0])}</span>`; };
const hsStatus = (x) => { const st = HS.state.pending[x.key] !== undefined ? (HS.state.pending[x.key] === 1 ? 1 : HS.state.pending[x.key] === 2 ? 2 : 3) : x.status; return st; };
const HS_CLS = { 1: 'yes', 4: 'yes', 2: 'no', 3: 'maybe' };
const hsIcon = (st) => (st === 1 || st === 4 ? '✓' : st === 2 ? '✕' : st === 3 ? '?' : '•');
const hsDay = (d) => { const k = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000); return k === 0 ? 'I dag' : k === 1 ? 'I morgen' : `${cap(DAYS_LONG[d.getDay()])} ${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`; };
function hsVisible() { const me = meMember(); return HS.upcoming(365).filter((x) => !me || !HS.memberOf(x.pid) || HS.memberOf(x.pid) === me.id); }
// Holdsport-kortet: hurtigt overblik – hvor mange mangler svar / er tilmeldt, og en linje pr. aktivitet med tydelig status
const hsShortDay = (d) => { const k = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000); return k === 0 ? 'I dag' : k === 1 ? 'I morgen' : `${cap(DAYS[d.getDay()])} ${d.getDate()}/${d.getMonth() + 1}`; };
const hsIsMatch = (x) => /kamp|match|turnering|stævne|cup/i.test(x.name + ' ' + x.type);
function wHoldsport(size, h = 1, wd = 1) {
  if (!hasProxy()) return cardHead('Holdsport') + '<div class="empty">Kræver forbindelsen.</div>';
  if (HS.state.connected === false) return cardHead('Holdsport') + '<div class="empty">Holdsport er ikke forbundet.</div>';
  if (!HS.state.items) { loadHS(); return cardHead('Holdsport') + `<div class="empty">${HS.state.err ? esc(HS.state.err) : 'Henter fra Holdsport …'}</div>`; }
  const list = hsVisible();
  const need = list.filter((x) => hsStatus(x) === 0 && x.actions.length);
  const yes = list.filter((x) => [1, 4].includes(hsStatus(x)));
  const nmsg = HS.unread();
  const sum = `<span class="hsw-sum">${nmsg ? `<b class="msg">💬 ${nmsg}</b>` : ''}${need.length ? `<b class="need">${need.length} mangler svar</b>` : '<b class="ok">Alt besvaret ✓</b>'}</span>`;
  if (!list.length) return cardHead('Holdsport') + '<div class="empty">Ingen kommende aktiviteter.</div>';
  const kind = shapeKind(wd, h);
  if (kind === 'tiny') {
    return cardHead('Holdsport') + `<button class="hsw-tiny" data-act="nav" data-page="holdsport"><span class="hsw-big ${need.length ? 'need' : 'ok'}">${need.length || '✓'}</span><span>${need.length ? (need.length === 1 ? 'mangler svar' : 'mangler svar') : 'Alt besvaret'}</span><small>${yes.length} tilmeldt</small></button>`;
  }
  const wide = wd >= 2;
  const row = (x) => { const st = hsStatus(x); const needs = st === 0 && x.actions.length;
    const P = (c, i, t) => `<span class="hsw-p ${c}" title="${t}"><i>${i}</i><span class="t">${t}</span></span>`;
    const pill = needs ? P('need', '!', 'Mangler svar') : st === 1 || st === 4 ? P('yes', '✓', 'Tilmeldt') : st === 2 ? P('no', '✕', 'Afbud') : st === 3 ? P('maybe', '?', 'Måske') : P('', '–', '');
    return `<div class="hsw-r${needs ? ' need' : ''}" style="--tc:${esc(x.color || '#0EA5E9')}">
      <span class="hsw-when"><b>${hhmm(x.start)}</b><small>${esc(hsShortDay(x.start))}</small></span>
      <button class="hsw-m" data-act="hsSelGo" data-k="${esc(x.key)}"><b>${hsIsMatch(x) ? '<i class="hsw-k">KAMP</i>' : ''}${esc(x.name || x.type)}</b><small>${esc(x.place || x.team)}</small></button>
      ${wide ? hsWho(x) : ''}${needs && wide ? hsAnswerBtns(x) : pill}</div>`; };
  return cardHead('Holdsport', sum) + `<div class="hsw-list scroll">${list.map(row).join('')}</div>`;
}
// Holdsport-siden: "Næste" stort til venstre (med nedtælling og svar-knapper), resten som en kompakt dagsliste til højre
// Svar-knapper: Har man svaret, vises svaret som én tydelig knap (✓ Tilmeldt / ✕ Afmeldt). Tryk på den for at skifte –
// første tryk spørger ("Tryk igen for at afmelde"), så man ikke kommer til det ved et uheld.
// Book/afmeld: første tryk spørger, andet tryk udfører (så man ikke booker eller afmelder ved et uheld)
function tsAct(b, kind) {
  const id = +b.dataset.id;
  if (ui.tsConfirm !== id) { ui.tsConfirm = id; clearTimeout(ui.tsConfirmT); ui.tsConfirmT = setTimeout(() => { ui.tsConfirm = 0; renderMain(false); }, 4000); renderMain(false); return; }
  ui.tsConfirm = 0; clearTimeout(ui.tsConfirmT);
  const all = (TS.state.mine || []).concat(...Object.values(TS.state.days).map((d) => d.events));
  const ev = all.find((x) => x.id === id); if (!ev) return;
  const p = kind === 'book' ? TS.book(ev) : TS.cancel(ev); renderMain(false);
  p.then((r) => { ui.tsMsg = { err: false, text: (r && r.message) || (kind === 'book' ? 'Booket ✓' : 'Afmeldt ✓') };
      // Tallene opdateres med det samme – også selv om TrainSoft er lidt om at vise ændringen (husket i 10 min)
      const full = ev.max && ev.count >= ev.max; TS_LOCAL[ev.id] = { kind, ev: { ...ev, booked: kind === 'book' && !full, onWait: kind === 'book' && !!full }, at: Date.now() }; softRender(); })
    .catch((e) => { ui.tsMsg = { err: true, text: e.message }; })
    .finally(() => { tsSync(); setTimeout(() => { ui.tsMsg = null; softRender(); }, 6000); }); // hent alt igen: mine hold, pladser og priser (fx bliver næste booking gratis igen efter en afmelding)
}
function hsAnswerBtns(x, big) {
  const st = hsStatus(x); const busy = HS.state.pending[x.key] !== undefined;
  const has = (js) => x.actions.some((a) => a.js === js);
  if (!x.actions.length && !(st === 1 || st === 4 || st === 2)) return x.payment ? `<span class="hs-pay">Betaling – meld til i appen</span>` : '';
  const ask = ui.hsConfirm === x.key;
  const toggle = (cls, icon, label, js, askTxt) => { const can = has(js) && !busy;
    return `<button class="hs-tg ${cls}${big ? ' big' : ''}${ask ? ' ask' : ''}" data-act="hsToggle" data-k="${esc(x.key)}" data-js="${js}" ${can ? '' : 'disabled'} aria-label="${esc(label)}${can ? ' – ' + esc(askTxt) : ''}">${ask ? `<span>${esc(askTxt)}</span>` : `<i>${icon}</i>${big ? `<span>${esc(label)}</span>${can ? `<small>Tryk for at ${js === 2 ? 'afmelde' : 'tilmelde'}</small>` : ''}` : ''}`}</button>`; };
  if (st === 1 || st === 4) return toggle('yes', '✓', st === 4 ? 'Udtaget' : 'Tilmeldt', 2, 'Tryk igen for at afmelde');
  if (st === 2) return toggle('no', '✕', 'Afmeldt', 1, 'Tryk igen for at tilmelde');
  return `<span class="hs-seg${big ? ' big' : ''}">${x.actions.map((a) => { const cls = a.js === 1 ? 'yes' : a.js === 2 ? 'no' : 'maybe'; const on = a.js === 0 && st === 3;
    return `<button class="hs-b ${cls}${on ? ' on' : ''}" data-act="hsAnswer" data-k="${esc(x.key)}" data-js="${a.js}" ${busy || on ? 'disabled' : ''} title="${esc(a.name)}" aria-label="${esc(a.name)}">${a.js === 1 ? '✓' : a.js === 2 ? '✕' : '?'}${big ? `<span>${esc(a.name)}</span>` : ''}</button>`; }).join('')}</span>`;
}
// Hvem kommer? Deltager / Afbud / Måske / Mangler svar – navne som små brikker
function hsPeople(x, open) {
  const P = x.people || { yes: [], no: [], maybe: [], none: [] };
  const grp = (k, label, list, extra) => list.length || extra ? `<div class="hs-pg ${k}"><div class="hs-pgh"><span class="hs-st ${k === 'none' ? 'none' : k}">${k === 'yes' ? '✓' : k === 'no' ? '✕' : k === 'maybe' ? '?' : '•'}</span>${label}<b>${list.length + (extra || 0)}</b></div><div class="hs-names">${list.map((n) => `<span>${esc(n)}</span>`).join('')}${extra ? `<span class="more">+${extra} flere</span>` : ''}</div></div>` : '';
  const body = grp('yes', 'Deltager', P.yes) + grp('maybe', 'Måske', P.maybe) + grp('no', 'Afbud', P.no) + grp('none', 'Mangler svar', P.none, Math.max(0, x.noRsvp - P.none.length));
  return body ? `<div class="hs-people${open ? ' open' : ''}">${body}</div>` : '';
}
// Beskeder: holdenes opslagstavle og kommentarer på aktiviteter – nyeste først, nye er markeret
function hsMessages() {
  const ms = HS.state.messages || []; const seen = ui.hsSeenShown !== undefined ? ui.hsSeenShown : HS.seenAt();
  if (!ms.length) return '<div class="empty">Ingen beskeder fra holdene.</div>';
  const when = (d) => { if (!d) return ''; const m = Math.round((Date.now() - d) / 60000); return m < 60 ? `for ${Math.max(1, m)} min siden` : m < 1440 ? `for ${Math.floor(m / 60)} t siden` : `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`; };
  return `<div class="hs-msgs">${ms.map((m) => { const isNew = m.at && m.at.getTime() > seen;
    return `<section class="card hs-msg${isNew ? ' new' : ''}" style="--tc:${esc(m.color || '#0EA5E9')}">
      <div class="hs-msg-h"><span class="hs-msg-k">${m.kind === 'note' ? '📌 Opslag' : '💬 Kommentar'}</span><span class="hs-msg-t">${esc(m.team)}</span>${isNew ? '<b class="hs-nu">Ny</b>' : ''}<span class="hs-msg-w">${esc(when(m.at))}</span></div>
      ${m.title ? (m.kind === 'comment' && m.actKey ? `<button class="hs-msg-title linkish" data-act="hsSelGo" data-k="${esc(m.actKey)}">${esc(m.title)}</button>` : `<b class="hs-msg-title">${esc(m.title)}</b>`) : ''}
      <div class="hs-msg-body">${esc(m.text).replace(/\n/g, '<br>')}</div>
      <div class="hs-msg-by">${esc(m.by)}${m.file ? ' · 📎 vedhæftet fil (se i Holdsport-appen)' : ''}</div></section>`; }).join('')}</div>`;
}
function pageHoldsport() {
  if (!hasProxy()) return '<div class="empty">Holdsport kræver forbindelsen til jeres server.</div>';
  if (HS.state.connected === false) return '<div class="empty">Holdsport er ikke forbundet. Forbind under Indstillinger → Forbindelse.</div>';
  if (!HS.state.items) { loadHS(); return `<div class="empty">${HS.state.err ? esc(HS.state.err) : 'Henter fra Holdsport …'}</div>`; }
  if (ui.hsWho === 'svar') { ui.hsWho = ''; ui.hsAns = 'open'; }
  const f = ui.hsWho || ''; const ans = ui.hsAns || '';
  const profs = [...new Map(HS.state.items.map((x) => [String(x.pid), x.who])).entries()];
  // Alle kommende aktiviteter (samme periode som kortet på forsiden – før kun 4 uger)
  const base = HS.upcoming(365).filter((x) => !x.end || x.end.getTime() > Date.now());
  const need = base.filter((x) => hsStatus(x) === 0 && x.actions.length);
  const isOpen = (x) => hsStatus(x) === 0 && x.actions.length;
  const all = base.filter((x) => (!f || String(x.pid) === f) && (ans === 'open' ? isOpen(x) : ans === 'done' ? hsStatus(x) !== 0 : true));
  const nu = HS.unread(); const view = ui.hsView || 'akt';
  const seg = `<div class="seg hs-view"><button class="${view === 'akt' ? 'on' : ''}" data-act="hsView" data-v="akt">Aktiviteter</button><button class="${view === 'msg' ? 'on' : ''}" data-act="hsView" data-v="msg">Beskeder${nu ? ` <b class="hs-nu">${nu}</b>` : ''}</button></div>`;
  if (view === 'msg') return `<div class="hs-page"><div class="hs-bar">${seg}</div>${hsMessages()}</div>`;
  const chips = `<div class="hs-bar">${seg}${profs.length > 1 ? `<div class="tr-chips"><button class="chip${!f ? ' accent' : ''}" data-act="hsWho" data-k="">Alle</button>` : ''}${profs.length > 1 ? profs.map(([pid, nm]) => { const m = memberOf(HS.memberOf(pid)); return `<button class="chip${f === pid ? ' accent' : ''}" data-act="hsWho" data-k="${pid}">${m ? `<span class="tdav" style="--c:${esc(m.color)}">${esc(initials(m.name))}</span>` : ''}${esc(m ? m.name : (nm || '').split(' ')[0])}</button>`; }).join('') + '</div>' : ''}<div class="seg hs-ans">${[['', 'Alle'], ['open', `Ubesvarede${need.length ? ` <b class="hs-nu">${need.length}</b>` : ''}`], ['done', 'Besvarede']].map(([k, l]) => `<button class="${ans === k ? 'on' : ''}" data-act="hsAns" data-k="${k}">${l}</button>`).join('')}</div></div>`;
  if (!all.length) return `<div class="hs-page">${chips}<div class="empty">${ans === 'open' ? 'Alle aktiviteter er besvaret ✓' : ans === 'done' ? 'Ingen besvarede aktiviteter.' : 'Ingen kommende aktiviteter.'}</div></div>`;
  // Den valgte aktivitet vises stort til venstre (standard: den næste)
  const x = all.find((y) => y.key === ui.hsSel) || all[0]; const st = hsStatus(x);
  const mins = Math.round((x.start - Date.now()) / 60000);
  const until = mins <= 0 ? 'I gang nu' : mins < 60 ? `Om ${mins} min` : mins < 24 * 60 ? `Om ${Math.floor(mins / 60)} t ${mins % 60 ? (mins % 60) + ' min' : ''}` : hsDay(x.start);
  const total = x.attending + x.declined + x.noRsvp; const pct = x.max ? Math.min(100, (x.attending / x.max) * 100) : total ? (x.attending / total) * 100 : 0;
  const m = memberOf(HS.memberOf(x.pid));
  const hero = `<section class="card hs-hero ${HS_CLS[st] || 'none'}" style="--tc:${esc(x.color || '#0EA5E9')}">
    <div class="hs-h-top"><span class="hs-h-until">${esc(until)}</span>${m ? `<span class="hs-h-who" style="--c:${esc(m.color)}">${esc(m.name)}</span>` : `<span class="hs-h-who">${esc((x.who || '').split(' ')[0])}</span>`}</div>
    <div class="hs-h-time">${hhmm(x.start)}${x.end ? `<small>–${hhmm(x.end)}</small>` : ''}</div>
    <b class="hs-h-name">${esc(x.name || x.type)}</b>
    <div class="hs-h-team"><i style="background:${esc(x.color || '#0EA5E9')}"></i>${esc(x.team)}${x.type && x.type !== x.name ? ' · ' + esc(x.type) : ''}</div>
    <div class="hs-h-facts">${x.meet ? `<div><small>Mødetid</small><b>${esc(x.meet)}</b></div>` : ''}${x.place ? `<div><small>Sted</small><b>${esc(x.place)}</b></div>` : ''}${x.meetPlace ? `<div><small>Mødested</small><b>${esc(x.meetPlace)}</b></div>` : ''}</div>
    <div class="hs-h-att"><div class="hs-h-bar"><i style="width:${pct.toFixed(0)}%"></i></div><span><b>${x.attending}</b> deltager${x.max ? ' af ' + x.max : ''}${x.noRsvp ? ` · ${x.noRsvp} mangler svar` : ''}${x.declined ? ` · ${x.declined} afbud` : ''}</span></div>
    <div class="hs-h-people">${hsPeople(x, true)}</div>
    ${x.comment ? `<p class="hs-h-note">${esc(x.comment)}</p>` : ''}
    <div class="hs-h-ans">${[1, 2, 4].includes(st) ? '' : `<span class="hs-h-st">${st === 0 ? '❗ Du mangler at svare' : hsIcon(st) + ' ' + esc(HS.STATUS[st] || '')}</span>`}${hsAnswerBtns(x, true)}</div>
  </section>`;
  const rest = all;
  const days = new Map(); rest.forEach((y) => { const k = ymd(y.start); if (!days.has(k)) days.set(k, []); days.get(k).push(y); });
  const row = (y) => { const s2 = hsStatus(y); const sel = y.key === x.key; return `<div class="hs-row ${HS_CLS[s2] || 'none'}${s2 === 0 && y.actions.length ? ' need' : ''}${sel ? ' sel' : ''}" style="--tc:${esc(y.color || '#0EA5E9')}">
    <span class="hs-rt"><b>${hhmm(y.start)}</b>${y.meet ? `<small>møde ${esc(y.meet)}</small>` : ''}</span>
    <button class="hs-rm" data-act="hsSel" data-k="${esc(y.key)}" aria-pressed="${sel}"><b>${esc(y.name || y.type)}</b><small>${esc(y.team)}${y.place ? ' · ' + esc(y.place) : ''}</small><span class="hs-cnt"><i class="y">✓ ${y.attending}</i>${y.declined ? `<i class="n">✕ ${y.declined}</i>` : ''}${y.noRsvp ? `<i class="u">• ${y.noRsvp}</i>` : ''}</span></button>
    ${hsWho(y)}${hsAnswerBtns(y)}</div>`; };
  const list = rest.length ? [...days.values()].map((ys) => `<div class="hs-dgrp"><div class="hs-dh">${esc(hsDay(ys[0].start))}</div>${ys.map(row).join('')}</div>`).join('') : '<div class="empty">Ikke flere aktiviteter de næste 4 uger.</div>';
  return `<div class="hs-page">${chips}<div class="hs-main">${hero}<section class="card hs-side"><div class="sechead2"><b>Aktiviteter</b><span class="small muted">${rest.length}</span></div><div class="hs-scroll">${list}</div></section></div>${HS.state.err ? `<div class="small err">${esc(HS.state.err)}</div>` : ''}</div>`;
}
function holdsportSettings() {
  const c = HS.state.connected; const hs = settings.holdsport || {};
  if (c === null && hasProxy()) loadHS();
  if (!c) return `<section class="card"><b>Login</b>
    <div class="form"><label class="f">Brugernavn (e-mail)<input type="email" id="hsUser" autocomplete="username"></label><label class="f">Adgangskode<input type="password" id="hsPass" autocomplete="current-password"></label></div>
    <div class="row"><button class="btn primary" data-act="hsConnect">Forbind Holdsport</button></div>
    ${ui.hsMsg ? `<div class="small ${ui.hsMsg.err ? 'err' : 'muted'}">${esc(ui.hsMsg.text)}</div>` : ''}</section>`;
  const profs = HS.state.profiles.length ? HS.state.profiles : [...new Map((HS.state.items || []).map((x) => [x.pid, { id: x.pid, name: x.who }])).values()];
  return `<section class="card"><div class="sechead2"><b>Forbundet ✓</b><button class="btn line" data-act="hsDisconnect">Afbryd</button></div>
    <div class="hs-map">${profs.map((p) => `<label class="f">${esc(p.name)}<select data-hsmap="${p.id}"><option value="">Hele familien</option>${members().map((m) => `<option value="${m.id}"${HS.memberOf(p.id) === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`).join('')}</div>
    <button class="svc2-r${hs.inCal !== false ? ' on' : ''}" data-act="hsInCal" role="switch" aria-checked="${hs.inCal !== false}" style="--tc:#0EA5E9"><i class="tab-ic">${svg('kalender', 18)}</i><b>Vis i kalenderen</b><span class="tgl" aria-hidden="true"><i></i></span></button>
    ${ui.hsMsg ? `<div class="small ${ui.hsMsg.err ? 'err' : 'muted'}">${esc(ui.hsMsg.text)}</div>` : ''}</section>`;
}

/* ---------- Trafik ---------- */
function trafikLoad(dest) { TR.load(TR.bboxFor(travelHome(), dest || null, TR.cfg().radius)).then((ch) => { if (ch) softRender(); }); }
const ago = (d) => { const m = Math.round((Date.now() - d.getTime()) / 60000); return m < 1 ? 'lige nu' : m < 60 ? `for ${m} min siden` : m < 24 * 60 ? `for ${Math.floor(m / 60)} t siden` : `for ${Math.floor(m / 1440)} d siden`; };
const trWhen = (x) => { if (x.kind !== 'vejarbejde' && x.from) return 'Meldt ' + ago(x.from) + (x.seen && Date.now() - x.seen > 5 * 60000 ? ' · sidst set ' + ago(x.seen) : ''); return trWhen2(x); };
const trWhen2 = (x) => { const f = x.from; const t = x.to; const d = (v) => (sameDay(v, new Date()) ? hhmm(v) : `${v.getDate()}/${v.getMonth() + 1}`); return [f ? 'Fra ' + d(f) : '', t ? 'til ' + d(t) : ''].filter(Boolean).join(' '); };
const trKm = (k) => (k < 1 ? '< 1 km' : k < 10 ? k.toFixed(1).replace('.', ',') + ' km' : Math.round(k) + ' km');
function trRow(x, full) {
  const K = TR.KINDS[x.kind] || TR.KINDS.haendelse;
  const wxl = x.kind === 'vejr' ? (TR.WX[x.wx] || TR.WX.glat) : null;
  return `<div class="tr-r k-${x.kind}" style="--kc:${K.c}"><i class="tr-ic" aria-hidden="true">${wxl ? wxl[0] : K.icon}</i><div class="tr-m"><div class="tr-top"><b>${esc(wxl ? wxl[1] : K.label)}</b>${x.delay ? `<em class="tr-delay">+${x.delay} min</em>` : ''}<span>${esc(trKm(x.km))}${x.kommune ? ' · ' + esc(x.kommune) : ''}</span></div><div class="tr-t">${esc(x.title)}</div>${full && x.text && x.text !== x.title ? `<div class="tr-d">${esc(x.text)}</div>` : ''}${full && trWhen(x) ? `<div class="tr-w">${esc(trWhen(x))}</div>` : ''}</div></div>`;
}
// Kort sætning om en melding: "Uheld på E20 ved Odense S"
function trShort(x, from) {
  const K = TR.KINDS[x.kind] || TR.KINDS.haendelse;
  const t = (String(x.title || '') + ' · ' + String(x.text || '')).replace(/<\d+>\s*/g, '').replace(/\s+/g, ' ');
  const road = (/\b(E\s?\d+|Rute\s?\d+|Motorring\s?\d|O\d)\b/i.exec(t) || [])[1];
  const P = '([A-ZÆØÅ][\\wæøåÆØÅ.\\-]*(?:\\s+(?:[A-ZÆØÅ][\\wæøåÆØÅ.\\-]*|[NSØV]))?)';
  const m1 = new RegExp('mellem\\s+(?:afkørsel\\s+\\d+\\s+)?' + P + '\\s+og\\s+(?:afkørsel\\s+\\d+\\s+)?' + P).exec(t);
  const m2 = new RegExp('\\bfra\\s+' + P + '\\s+mod\\s+' + P).exec(t);
  const m3 = new RegExp('\\b(?:ved|nær|i)\\s+' + P).exec(t);
  const where = m1 ? `mellem ${m1[1]} og ${m1[2]}` : m2 ? `ved ${m2[1]} mod ${m2[2]}` : m3 ? `ved ${m3[1]}` : x.title && x.src === 'tt' && /→/.test(x.title) ? x.title.split('·').pop().trim() : '';
  const r = road ? (/^e/i.test(road) ? road.replace(/\s+/, '').toUpperCase() : road.replace(/^(\D+?)\s*(\d)/, (m, a, d) => a.charAt(0).toUpperCase() + a.slice(1).toLowerCase() + ' ' + d)) : '';
  // Ukendt sted: afstand og retning fra jer ("35 km sydvest for jer")
  let rel = '';
  if (!where && from) { const d = TR.km(from, x); const dy = x.lat - from.lat; const dx = (x.lon - from.lon) * Math.cos((from.lat * Math.PI) / 180); const a2 = (Math.atan2(dy, dx) * 180) / Math.PI; const dirs = ['øst', 'nordøst', 'nord', 'nordvest', 'vest', 'sydvest', 'syd', 'sydøst']; rel = `${Math.round(d)} km ${dirs[((Math.round(a2 / 45) % 8) + 8) % 8]} for jer`; }
  if (r || where) return `${K.label}${r ? ' på ' + r : ''}${where ? ' ' + where : ''}${rel ? ', ' + rel : ''}`;
  return `${K.label}${rel ? ' ' + rel : ''}`;
}
// Trafik-kortet: én klar status ("Fri bane" / "Uheld på E20 ved Odense S") + køretider med trafik til næste aftale og jeres steder
// Aftaler med adresse resten af i dag og i morgen (også heldagsaftaler) – én pr. sted, den første.
// Fra jeres egne kalenderlinks + dine bookede hold i træningscentret (kendt adresse). Ikke Holdsport, Aula, KampKlar osv.
function calTrips(max = 4) {
  if (!D.cal) return [];
  const now = Date.now(); const end = addDays(startOfDay(new Date()), 2).getTime(); const seen = new Set();
  const own = new Set(settings.calendars.filter((c) => c.url).map((c) => c.id));
  return D.cal.events.filter((e) => (own.has(e.cal) || e.hs || (e.ts && e.routeTo && !/^⏳/.test(e.title))) && mineEvent(e) && tripTo(e) && (e.allDay ? (e.end || e.start).getTime() > now : e.start.getTime() > now - 15 * 60000) && e.start.getTime() < end)
    .sort((p, q) => p.start - q.start).filter((e) => { const k = tripTo(e).trim().toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, max);
}
// Status for turene lige nu: vejr, uheld/kø og forsinkelse på ruten – samme vurdering i kortet, på Trafik og i Beskeder
// Forsinkelse fra Vejdirektoratets meldinger (TomToms egen trafikforsinkelse er allerede regnet med i rutens køretid)
const trVdDelay = (items) => (items || []).filter((x) => x.src !== 'route' && x.kind !== 'vejr').reduce((a, x) => a + (Math.round(+x.delay) || 0), 0);
function tripInfo(max = 4) {
  const H = travelHome(); if (!H || !TR.state.items) return [];
  return calTrips(max).map((e) => { const rt = routeFor(e); if (!rt || !rt.found) return null;
    if (rt.lat) trafikLoad({ lat: rt.lat, lon: rt.lon }); // hent også trafikken hele vejen derhen
    const extra0 = rt.traffic ? rt.delayMin || 0 : 0;
    // Vejarbejde tæller kun med, når det forsinker turen (kendt forsinkelse, eller turen er mindst 5 min langsommere end normalt)
    const all = rt.points ? TR.along(H, rt, rt, { roadworks: true }).filter((x) => x.kind !== 'vejarbejde' || (x.delay || 0) >= 2 || extra0 >= 5) : [];
    const wx = TR.weatherSummary(all.filter((x) => x.kind === 'vejr')); const ev = all.filter((x) => x.kind !== 'vejr');
    const rank = { spaerring: 0, uheld: 1, koe: 2, vejarbejde: 3 }; ev.sort((p, q) => (rank[p.kind] ?? 3) - (rank[q.kind] ?? 3) || (q.delay || 0) - (p.delay || 0));
    const vd = trVdDelay(ev); const extra = (rt.traffic ? rt.delayMin || 0 : 0) + vd;
    const st = ev.some((x) => x.kind === 'spaerring' || x.kind === 'uheld') || extra >= 15 ? 'bad' : ev.length || extra >= 5 || wx.length ? 'warn' : 'ok';
    const bits = [];
    if (wx.length) bits.push(wx.slice(0, 2).map((w) => `${w.icon} ${w.label}${w.where.length ? ' ved ' + w.where[0] : ''}`).join(', '));
    if (ev.length) bits.push('⚠ ' + trShort(ev[0], H).replace(/^./, (c) => c.toLowerCase()) + (ev.length > 1 ? ` (+${ev.length - 1})` : ''));
    if (extra >= 3) bits.push(`+${extra} min`);
    const line = bits.length ? cap(bits.join(' · ')) : 'Fri bane lige nu';
    const sig = [st, ...wx.map((w) => w.k), ...ev.slice(0, 2).map((x) => x.kind + (x.id || '')), extra >= 15 ? 'd15' : extra >= 5 ? 'd5' : ''].join(',');
    return { e, rt, when: tripWhen(e), name: e.title.replace(/^[🏋️⏳✓ \uFE0F]+/u, ''), wx, ev, extra, vd, st, line, sig };
  }).filter(Boolean);
}
const tripWhen = (e) => { const t = sameDay(e.start, new Date()) ? '' : 'i morgen '; return e.allDay ? (t ? 'I morgen' : 'I dag') : t + hhmm(e.start); };
function wTrafik(size, h = 1, wd = 1) {
  const head = cardHead('Trafik');
  if (!hasProxy()) return head + '<div class="empty">Kræver forbindelsen.</div>';
  trafikLoad();
  if (!TR.state.items) return head + `<div class="empty">${TR.state.err ? 'Kunne ikke hente trafikken.' : 'Henter trafikken …'}</div>`;
  const kind = shapeKind(wd, h); const now = Date.now(); const H = travelHome();
  // Ture: næste aftale med adresse (inden for 12 timer) og jeres steder
  const trips = [];
  const tinfo = tripInfo(4); tinfo.forEach((t) => trips.push({ name: t.name.replace(/^[🏋️⏳✓ \uFE0F]+/u, ''), when: t.when, rt: t.rt, info: t }));
  settings.places.slice(1).forEach((p) => { const r = routeToPlace(p); if (r && r.found) trips.push({ name: placeLabel(p), rt: r }); });
  trips.forEach((t) => { const ev = t.rt.points ? TR.along(H, t.rt, t.rt).filter((x) => x.kind !== 'vejarbejde') : []; t.wx = ev.filter((x) => x.kind === 'vejr'); t.ev = ev.filter((x) => x.kind !== 'vejr'); t.extra = t.rt.traffic ? t.rt.delayMin || 0 : 0; });
  const nearAll = TR.near(H);
  const wxs = TR.weatherSummary(nearAll.concat(...trips.map((t) => t.wx)));
  // Status: det vigtigste på de store veje omkring jer eller på en af turene
  const rank = { spaerring: 0, uheld: 1, koe: 2 };
  const pool = nearAll.filter((x) => x.kind !== 'vejarbejde' && x.kind !== 'vejr').concat(...trips.map((t) => t.ev));
  pool.sort((p, q) => (rank[p.kind] ?? 3) - (rank[q.kind] ?? 3) || (q.delay || 0) - (p.delay || 0) || (p.km || 0) - (q.km || 0));
  const top = pool[0]; const worst = trips.reduce((m, t) => Math.max(m, t.extra), 0);
  const extra = Math.max(worst, top && top.delay ? top.delay : 0);
  const st = !top && extra < 5 ? 'ok' : (top && (top.kind === 'spaerring' || top.kind === 'uheld')) || extra >= 15 ? 'bad' : 'warn';
  const title = st === 'ok' ? 'Fri bane' : top ? trShort(top, H) : 'Tæt trafik';
  const sub = st === 'ok' ? 'Ingen uheld eller kø på de store veje' : extra >= 3 ? `Forvent ca. ${extra >= 15 ? Math.round(extra / 5) * 5 : extra} min ekstra` : top && top.from ? 'Meldt ' + ago(top.from) : '';
  // Glatte veje eller andet vejr på ruten giver turen et vejrikon i stedet for ✓
  const tripRow = (t) => { const w = t.wx.length ? TR.weatherSummary(t.wx)[0] : null; const s2 = t.ev.length || t.extra >= 15 ? 'bad' : t.extra >= 5 || w ? 'warn' : 'ok';
    return `<div class="trw-t ${s2}"><span class="trw-n">${t.when ? `<small>${esc(t.when)}</small>` : ''}${esc(t.name)}</span><b>${durTxt(t.rt.min)}</b><i${w ? ` title="${esc(w.label)}"` : ''}>${t.extra >= 3 ? '+' + t.extra + ' min' : t.ev.length ? '⚠' : w ? w.icon : '✓'}</i></div>`; };
  const nTrips = kind === 'tiny' ? 0 : kind === 'wide' ? Math.min(trips.length, h >= 1 ? 2 : 1) : 6;
  // Den næste tur: hvordan ser den ud lige nu? (opdateres løbende)
  // Har du en tur i dag eller i morgen, handler kortet om den: hvordan ser vejen dertil ud lige nu?
  // Ellers vises det vigtigste omkring jeres hjem. Vejret står altid under teksten (aldrig klemt ind ved siden af).
  const nt = tinfo[0];
  const dst = (t) => { const raw = tripTo(t.e).split(/\n|,/).map((x) => x.trim()).filter(Boolean); return raw.length > 1 ? raw[raw.length - 1] : (raw[0] || t.name); };
  // Fast opbygning (ændrer sig ikke efter indhold): øverst næste tur (eller status omkring jer), nederst listen "Omkring jer"
  let mainCls = st, mainT = title, mainS = sub, dur = '';
  if (nt) { mainCls = nt.st; mainT = `${nt.when.replace(/^i /, 'I ')} → ${dst(nt)}`; mainS = nt.line; dur = durTxt(nt.rt.min + (nt.vd || 0)); }
  const near = nearAll.filter((x) => x.kind !== 'vejarbejde' && x.kind !== 'vejr').sort((p, q) => (rank[p.kind] ?? 3) - (rank[q.kind] ?? 3) || (q.delay || 0) - (p.delay || 0) || (p.km || 0) - (q.km || 0));
  const KI = { spaerring: '⛔', uheld: '⚠️', koe: '🚗' };
  const KL = { spaerring: 'Spærret', uheld: 'Uheld', koe: 'Kø' };
  const wx = (nt ? [] : wxs).slice(0, 1).map((w) => `<span class="trw2-wx">${w.icon} ${esc(w.label)}</span>`).join('');
  const main = `<div class="trw2-main ${mainCls}"><span class="trw-dot"></span><div class="trw2-mt"><b>${esc(mainT)}</b>${mainS ? `<span>${esc(mainS)}</span>` : ''}${wx}</div>${dur ? `<em class="trw2-dur">${esc(dur)}</em>` : ''}</div>`;
  if (kind === 'tiny') return head + `<button class="trw2 k-tiny" data-act="nav" data-page="trafik">${main}</button>`;
  const list = near.length ? near.map((x) => `<div class="trw2-r ${x.kind}"><i>${KI[x.kind] || '⚠️'}</i><span><b>${esc(KL[x.kind] || 'Melding')}</b> ${esc(trShort(x, H).replace(/^(Kø|Uheld|Spærring|Spærret) på /i, ''))}</span>${x.delay ? `<em>+${x.delay} min</em>` : ''}</div>`).join('')
    : '<div class="trw2-none">Ingen uheld eller kø omkring jer</div>';
  return head + `<button class="trw2 k-${kind}" data-act="nav" data-page="trafik">${main}<div class="trw2-near"><div class="trw2-h">Omkring jer${near.length ? ` · ${near.length}` : ''}</div><div class="trw2-list" data-trim>${list}</div></div></button>`;
}
function pageTrafik() {
  if (!hasProxy()) return '<div class="empty">Trafik kræver forbindelsen til jeres server.</div>';
  const f = ui.trFilter || 'alle';
  // Hvor skal du hen? Omkring hjem, et af jeres steder eller næste aftale i kalenderen (view-valg, ikke indstilling)
  const dests = [{ id: 'hjem', label: '🏠 Omkring hjem' }];
  // Hvor står bilen? (Tesla) – vejen derhen og trafikken omkring den
  if (svcUsed('tesla')) { if (TE.state.status === null || !TE.state.car) loadTesla(); const car = TE.state.car; const L = car && car.loc; const Hh = travelHome();
    if (L && L.lat && Hh) { const near = Math.abs(L.lat - Hh.lat) < 0.002 && Math.abs(L.lon - Hh.lon) < 0.003; const pl = { lat: +L.lat.toFixed(4), lon: +L.lon.toFixed(4) };
      dests.push(near ? { id: 'tesla', label: `🚗 ${car.name || 'Bilen'} · hjemme`, zoomCar: true } : { id: 'tesla', label: `🚗 ${car.name || 'Bilen'}`, to: pl, place: pl }); }
    else if (car) dests.push({ id: 'tesla', label: `🚗 ${car.name || 'Bilen'} · placering ukendt` }); }
  settings.places.slice(1).forEach((p, i) => { if (p.lat) dests.push({ id: 'p:' + (p.id || i), label: '→ ' + placeLabel(p), to: p, place: p }); });
  calTrips(4).forEach((e, i) => { const r = routeFor(e); if (r && r.found && r.lat) dests.splice(1 + i, 0, { id: i ? 'cal' + i : 'cal', label: `📅 ${e.title} · ${tripWhen(e).toLowerCase()}`, to: { lat: r.lat, lon: r.lon }, rt: r, ev: e }); });
  // Indtastet adresse
  let adrMsg = '';
  if (ui.trAddr) { const ar = routeToAddr(ui.trAddr); if (ar && ar.found && ar.lat) dests.push({ id: 'adr', label: '📍 ' + ui.trAddr, to: { lat: ar.lat, lon: ar.lon }, rt: ar }); else if (ui.trDest === 'adr') adrMsg = ar && ar.busy ? 'Finder vej til ' + ui.trAddr + ' …' : 'Kunne ikke finde ' + ui.trAddr; }
  // Har du en tur i dag, vises den som udgangspunkt (indtil du selv vælger noget andet)
  const today1 = calTrips(1)[0]; const todayTrip = today1 && sameDay(today1.start, new Date()) && !today1.allDay ? today1 : null;
  const dest = dests.find((d) => d.id === ui.trDest) || (todayTrip && dests.find((d) => d.id === 'cal')) || dests[0];
  if (dest.place) { const r = routeToPlace(dest.place); if (r && r.found) dest.rt = r; }
  trafikLoad(dest.to); // området omkring hele turen (Vejdirektoratets meldinger og vejrforhold på vejen)
  if (!TR.state.items) return `<div class="empty">${TR.state.err ? 'Kunne ikke hente trafikken fra Vejdirektoratet.' : 'Henter trafikken …'}</div>`;
  const all = dest.to ? TR.along(travelHome(), dest.to, dest.rt) : TR.near(travelHome());
  const acute = all.filter((x) => x.kind !== 'vejarbejde' && x.kind !== 'vejr');
  const wxs = TR.weatherSummary(all);
  const wxLine = wxs.length ? `<div class="tr-wx">${wxs.map((w) => `<span>${w.icon} <b>${esc(w.label)}</b>${w.where.length ? ' · ' + esc(w.where.join(', ')) : ''}</span>`).join('')}</div>` : '';
  // Samlet forventet forsinkelse (trafik + meldinger) står tydeligt i toppen, og køretiden er inkl. forsinkelsen
  const vdD = trVdDelay(all); const delayTot = (dest.rt && dest.rt.traffic ? dest.rt.delayMin || 0 : 0) + vdD; const drive = dest.rt ? (dest.rt.min || 0) + vdD : null;
  const sum = dest.to ? `<div class="tr-sum ${delayTot >= 15 || acute.some((x) => x.kind === 'spaerring' || x.kind === 'uheld') ? 'bad' : acute.length || delayTot >= 5 ? 'warn' : 'ok'}"><span>${acute.length || delayTot >= 5 ? '⚠' : '✓'}</span><div class="tr-sum-m"><b>${acute.length ? `${acute.length} ${acute.length === 1 ? 'melding' : 'meldinger'} på vejen` : 'Fri vej'}</b><small>${esc(dest.label.replace(/^\S+ /, ''))}${dest.rt && dest.rt.km ? ` · ${String(dest.rt.km).replace('.', ',')} km` : ''}${all.length - acute.length ? ` · 🚧 ${all.length - acute.length} vejarbejde` : ''}</small></div>
    ${dest.rt ? `<div class="tr-k delay${delayTot >= 15 ? ' bad' : delayTot >= 3 ? ' warn' : ''}"><b>${delayTot >= 1 ? '+' + delayTot + ' min' : 'Ingen'}</b><small>forventet forsinkelse</small></div><div class="tr-k"><b>${durTxt(drive)}</b><small>køretid${delayTot >= 1 ? ' inkl. forsinkelse' : ''}</small></div>` : ''}</div>` : '';
  const counts = {}; all.forEach((x) => { counts[x.kind] = (counts[x.kind] || 0) + 1; });
  const chips = [['alle', 'Alle', all.length]].concat(Object.keys(TR.KINDS).filter((k) => counts[k]).map((k) => [k, TR.KINDS[k].icon + ' ' + TR.KINDS[k].label, counts[k]]));
  const list = f === 'alle' ? all : all.filter((x) => x.kind === f);
  const carLoc = svcUsed('tesla') && TE.state.car && TE.state.car.loc && TE.state.car.loc.lat ? { lat: TE.state.car.loc.lat, lon: TE.state.car.loc.lon, icon: NAV_LOGO.bilen } : null;
  ui.trMapArgs = { car: carLoc, home: travelHome(), dest: dest.to ? (dest.id === 'tesla' ? { ...dest.to, icon: NAV_LOGO.bilen, car: true } : dest.to) : null, route: dest.rt && dest.rt.points || null, items: list, flow: TR.state.flow, radius: dest.zoomCar ? 0.4 : TR.cfg().radius };
  setTimeout(() => { const el = document.getElementById('trMap'); if (el && ui.trMapArgs) TRM.sync(el, { ...ui.trMapArgs, dark: document.documentElement.style.colorScheme === 'dark' }); }, 0);
  // Næste tur i dag: hvornår du skal af sted, hvor lang tid det tager, og hvordan vejen ser ud lige nu
  const nt = tripInfo(1)[0] || null; const ntToday = nt && sameDay(nt.e.start, new Date());
  const ntHtml = nt ? (() => { const dur = (nt.rt.min || 0) + (nt.vd || 0); const leave = new Date(nt.e.start.getTime() - (dur + 5) * 60000);
    const place = tripTo(nt.e).split(/\n/)[0];
    return `<button class="card tr-next ${nt.st}" data-act="trDest" data-k="cal"><span class="tr-next-dot"></span><div class="tr-next-m"><small>Din næste tur ${ntToday ? 'i dag' : nt.e.allDay ? 'i morgen' : 'i morgen kl. ' + hhmm(nt.e.start)}</small><b>${esc(nt.name)}</b><span>${esc(place)}</span></div>
      <div class="tr-next-k"><span><b>${nt.e.allDay ? 'Hele dagen' : hhmm(nt.e.start)}</b><small>fremme</small></span><span><b>${durTxt(dur)}</b><small>køretid</small></span>${nt.e.allDay ? '' : `<span class="${leave < new Date() ? 'late' : ''}"><b>${leave < new Date() ? 'Nu' : hhmm(leave)}</b><small>kør senest</small></span>`}</div>
      <div class="tr-next-l">${esc(nt.line)}</div></button>`; })() : '';
  // Dagens aftaler, der ikke kan blive til en tur (mangler adresse, eller adressen kan ikke findes) – så man kan se hvorfor
  const tripSet = new Set(calTrips(6)); const nowT = Date.now(); const own = new Set(settings.calendars.filter((c) => c.url).map((c) => c.id));
  const missing = D.cal ? D.cal.events.filter((e) => (own.has(e.cal) || e.hs || e.db) && mineEvent(e) && (e.allDay ? (e.end || e.start).getTime() > nowT : e.start.getTime() > nowT) && e.start.getTime() < addDays(startOfDay(new Date()), 2).getTime() && !tripSet.has(e)).sort((p, q) => p.start - q.start).slice(0, 4) : [];
  // Aftaler uden sted vises ikke – kun dem, hvor stedet ikke kan findes på kortet
  const missWithPlace = missing.filter((e) => tripTo(e));
  const missHtml = missWithPlace.length ? `<div class="tr-miss">${missWithPlace.map((e) => { const r = tripTo(e) ? routeFor(e) : null;
    const why = !tripTo(e) ? 'ingen adresse – tryk og skriv den' : r && r.found === false ? `kan ikke finde "${tripTo(e).split(/\n/)[0]}"` : 'finder vej …';
    return `<button data-act="trMissAddr" data-v="${esc(tripTo(e).split(/\n/)[0])}" data-t="${esc(e.title)}">📅 <b>${esc(e.title)}</b> ${esc(tripWhen(e).toLowerCase())} · ${esc(why)}</button>`; }).join('')}</div>` : '';
  return `<div class="tr-page">${ntHtml}${missHtml}
    <div class="tr-chips tr-dests">${dests.map((d) => `<button class="chip${d.id === dest.id ? ' accent' : ''}" data-act="trDest" data-k="${esc(d.id)}">${esc(d.label)}</button>`).join('')}<span class="tr-addr"><input id="trAddr" type="search" placeholder="Kør til adresse …" value="${esc(ui.trAddr || '')}" autocomplete="street-address" aria-label="Kør til adresse"><button class="chip accent" data-act="trAddrGo">Vis</button></span></div>
    ${adrMsg ? `<div class="small muted">${esc(adrMsg)}</div>` : ''}
    ${sum}${wxLine}
    <div class="tr-bar"><div class="tr-chips">${chips.map(([k, l, n]) => `<button class="chip${f === k ? ' accent' : ''}" data-act="trFilter" data-k="${k}">${esc(l)} <span class="tr-n">${n}</span></button>`).join('')}</div>
</div>
    <div class="tr-main"><div class="tr-map card" id="trMap" data-keep></div>
      <div class="tr-side">${list.length ? list.map((x) => `<button class="card tr-card" data-act="trFocus" data-lat="${x.lat}" data-lon="${x.lon}">${trRow(x, true)}</button>`).join('') : '<div class="tr-ok big"><span>✓</span><b>Ingen trafikmeldinger</b></div>'}
      <div class="tr-src">Data: Vejdirektoratet${TR.state.flow ? " · TomTom" : ""} · opdateret ${esc(hhmm(new Date(TR.state.at)))}</div></div></div>
  </div>`;
}
function trafikSettings() {
  const c = TR.cfg();
  const ha = settings.homeAddr;
  return `<section class="card wide"><div class="sechead2"><b>Hjemmeadresse</b></div>
    ${ha && ha.lat ? `<div class="row"><span class="ha-found">🏠 ${esc(ha.name)}</span><button class="btn line" data-act="haClear">Skift</button></div>`
      : `<div class="row" style="flex-wrap:nowrap"><input type="text" id="haQ" placeholder="Vej og husnummer, postnr. by" aria-label="Hjemmeadresse" autocomplete="street-address" value="${esc(ui.haDraft || '')}"><button class="btn primary" data-act="haSave">Gem</button></div>`}
    ${ui.haMsg ? `<div class="small ${ui.haMsg.err ? 'err' : 'muted'}">${esc(ui.haMsg.text)}</div>` : ''}</section>
    <section class="card"><div class="sechead2"><b>Område</b></div><div class="row">${[10, 30, 60, 0].map((r) => `<button class="pill" data-act="trRadius" data-v="${r}" aria-pressed="${c.radius === r}">${r ? r + ' km fra hjem' : 'Hele landet'}</button>`).join('')}</div></section>
    <section class="card"><div class="sechead2"><b>Meldinger</b></div><button class="svc2-r${c.roadworks ? ' on' : ''}" data-act="trRoadworks" role="switch" aria-checked="${c.roadworks}" style="--tc:#F97316"><i class="tab-ic">🚧</i><b>Vis vejarbejde</b><span class="tgl" aria-hidden="true"><i></i></span></button></section>`;
}

/* ---------- DR TV ---------- */
function pageTv() {
  return `<div class="ptitle"><h1>DR TV</h1></div>
    <div class="tvgrid">${settings.tv.channels.map((c) => `<a class="tvtile" href="${esc(c.url)}" target="_blank" rel="noopener">${fillSvg('play', 36)}${esc(c.name)}<small>Åbner DRTV</small></a>`).join('')}</div>`;
}

/* ---------- Indstillinger ---------- */
const ICO2 = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12l5 5 9-10',
  power: 'M12 3v8M6.4 6.6a8 8 0 1 0 11.2 0'
};
const ico = (n, size = 20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICO2[n]}"/></svg>`;

// Vejrkortets intervaller: 15 min, 30 min eller 1 time (indstilles under Vejr)
function wxSteps(w, n) {
  const step = +settings.weather.step || 60;
  if (step >= 60 || !w.quarters || !w.quarters.length) return w.hours.slice(0, n);
  const q = w.quarters; const per = step / 15; const out = [];
  const first = q.findIndex((x) => x.time.getMinutes() % step === 0);
  for (let i = Math.max(0, first); i < q.length && out.length < n; i += per) {
    const part = q.slice(i, i + per);
    out.push({ ...q[i], rain: part.reduce((a, x) => a + (x.rain || 0), 0) });
  }
  return out;
}
function sonosConnSection() {
  return `<section class="card"><b>Forbindelse</b><div class="muted">${!hasProxy() ? 'Opsæt forbindelsen først.' : S.state.connected ? 'Forbundet.' : 'Ikke forbundet.'}</div>
      <div class="row">${hasProxy() && !S.state.connected ? '<button class="btn primary" data-act="sConnect">Forbind Sonos</button>' : ''}${S.state.connected ? '<button class="btn line" data-act="sLogout">Afbryd Sonos</button>' : ''}</div>
      ${settings.proxy.url ? `<div class="empty" style="display:flex;flex-direction:column;gap:6px"><b>Redirect-adresse til Sonos</b><span class="small">Skal stå præcis sådan under Redirect URI i jeres Sonos-integration:</span>
        <code id="redir" style="user-select:all;font-size:15px;word-break:break-all">${esc(settings.proxy.url.replace(/\/+$/, '') + '/sonos/callback')}</code>
        <div><button class="btn" data-act="copyRedir">Kopiér adressen</button></div></div>` : ''}</section>`;
}
function calSection(s) {
  return `<section class="card"><b>Visning</b><label class="check"><input type="checkbox" data-set="calMenu"${s.calMenu === false ? '' : ' checked'}>Vis dagens ret i kalenderen</label><label class="check"><input type="checkbox" data-set="calTodo"${s.calTodo ? ' checked' : ''}>Vis to do i kalenderen</label></section>
    <section class="card wide"><b>Kalendere</b>
      <details class="howto"><summary>Sådan finder du kalenderlinket</summary><p class="note">Indsæt et link for hver kalender (fx én pr. familiemedlem). <b>iPhone/iPad:</b> Kalender → Kalendere → tryk ⓘ ved kalenderen → slå <i>Offentlig kalender</i> til → <i>Del link</i> → Kopiér. <b>Mac:</b> Kalender → højreklik på kalenderen → Del kalender → <i>Offentlig kalender</i> → kopiér adressen. Linket starter med <code>webcal://</code> – det klarer dashboardet. Andre: Google ("Hemmelig adresse i iCal-format") og Outlook (ICS-link) virker også. <b>DBU (fodbold):</b> log ind på mit.dbu.dk → KampKlar → <i>Eksporter kalender</i> → kopiér linket. Behandl linkene som adgangskoder.</p></details>
      <div class="calgrid">${s.calendars.map((c, i) => { const err = D.cal && D.cal.errors.find((e) => e.cal === c.name); const open = ui.calEdit === c.id || !c.url; const own = members().find((m) => m.id === c.owner); return `<div class="caltile ${open ? 'open' : ''} ${err ? 'bad' : ''}" style="--c:${esc(c.color)}">
        <label class="caldot" title="Farve"><input type="color" data-cal="${i}" data-field="color" value="${esc(c.color)}" aria-label="Farve for ${esc(c.name)}"></label>
        <input class="calname" type="text" data-cal="${i}" data-field="name" value="${esc(c.name)}" aria-label="Navn">
        ${err ? `<span class="calwarn" title="${esc(err.msg)}">!</span>` : ''}
        <select class="calown" data-cal="${i}" data-field="owner" aria-label="Hvis kalender" style="${own ? `--o:${esc(own.color)}` : ''}"><option value="">Fælles</option>${members().map((m) => `<option value="${esc(m.id)}" ${c.owner === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
        <button class="calbtn calpriv${c.priv ? ' on' : ''}" data-act="calPriv" data-id="${esc(c.id)}" aria-label="Privat" aria-pressed="${!!c.priv}">${c.priv ? TI.lock : TI.unlock}</button>
        <button class="calbtn" data-act="calEdit" data-id="${esc(c.id)}" aria-label="Rediger link for ${esc(c.name)}" aria-expanded="${open}">${ico('edit', 16)}</button>
        <button class="calbtn del${ui.calRmAsk === c.id ? ' ask' : ''}" data-act="calRm" data-i="${i}" data-id="${esc(c.id)}" aria-label="Fjern ${esc(c.name)}">${ui.calRmAsk === c.id ? 'Slet?' : '×'}</button>
        ${open ? `<input class="calurl" type="url" data-cal="${i}" data-field="url" value="${esc(c.url)}" placeholder="Indsæt kalenderlink (webcal:// eller https://)" aria-label="Kalenderlink">` : ''}
      </div>`; }).join('')}
      <button class="caladd" data-act="calAdd">+ Tilføj kalender</button></div>
      </section>`;
}
function cdFilePicked(f) {
  const file = f.files && f.files[0]; const id = ui.cdFor; if (!file || !id) return;
  ui.cdMsg = { err: false, text: 'Gemmer billedet …' }; renderMain(false);
  M.saveImage(file).then((r) => {
    const c = (settings.countdowns || []).find((x) => x.id === id);
    if (!c) throw new Error('Nedtællingen findes ikke længere');
    if (c.imageId) M.removeImage(c.imageId);
    c.imageId = r.id; save();
    ui.cdMsg = { err: false, text: r.shared ? 'Billedet er gemt og deles med jeres andre skærme ✓' : 'Billedet er gemt på denne skærm.' };
    renderMain(false); renderHeader();
  }).catch((e) => { ui.cdMsg = { err: true, text: 'Billedet kunne ikke gemmes: ' + (e.message || 'ukendt fejl') }; renderMain(false); });
}
function cdSection(s) {
  const today = startOfDay(new Date());
  const daysTo = (c) => (c.date ? Math.round((new Date(c.date + 'T00:00') - today) / 86400000) : null);
  // Nærmeste først (overståede og dem uden dato sidst) – indekset i listen bevares, så redigering rammer den rigtige
  const list = (s.countdowns || []).map((c, i) => ({ c, i, d: daysTo(c) })).sort((a, b) => ((a.d ?? 1e9) < 0) - ((b.d ?? 1e9) < 0) || (a.d ?? 1e9) - (b.d ?? 1e9));
  const ms = members();
  const row = ({ c, i, d }) => { const img = cdImage(c); const m = ms.find((x) => x.id === c.owner);
    const big = d === null ? '–' : d < 0 ? '✓' : d === 0 ? 'I dag' : d; const unit = d === null || d < 0 || d === 0 ? '' : d === 1 ? 'dag' : 'dage';
    return `<div class="cd2${d !== null && d < 0 ? ' past' : ''}" style="--oc:${esc(m ? m.color : '#64748B')}">
      <button class="cd2-img${img ? ' has' : ''}" data-act="cdImg" data-i="${i}" aria-label="Vælg billede til ${esc(c.name || 'nedtælling')}" style="${img ? `background-image:url('${img}')` : ''}">
        <span class="cd2-n"><b>${esc(String(big))}</b>${unit ? `<small>${unit}</small>` : ''}</span>${img ? '' : '<em>+ billede</em>'}</button>
      <div class="cd2-main">
        <input class="cd2-name" type="text" data-cd="${i}" data-field="name" value="${esc(c.name)}" placeholder="Hvad tæller I ned til?" aria-label="Navn">
        <div class="cd2-meta">
          <label class="cd2-date">${ico('kalender', 16)}<input type="date" data-cd="${i}" data-field="date" value="${esc(c.date)}" aria-label="Dato"></label>
          <label class="cd2-who"><i>${m ? esc(m.name.slice(0, 1)) : '★'}</i><select data-cd="${i}" data-field="owner" aria-label="Hvis nedtælling"><option value="">Fælles</option>${ms.map((x) => `<option value="${esc(x.id)}"${c.owner === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        </div>
        <div class="cd2-opts">
          <label class="cd2-pill"><input type="checkbox" data-cdshow="${i}" data-k="showCard" ${c.showCard !== false ? 'checked' : ''}><span>På forsiden</span></label>
          ${settings.cdTop ? `<label class="cd2-pill"><input type="radio" name="cdtop" data-cdtop="${esc(c.id)}" ${settings.cdTop === c.id ? 'checked' : ''}><span>Øverst på skærmen</span></label>` : ''}
          ${c.imageId || c.photoId ? `<button class="cd2-link" data-act="cdImgRm" data-i="${i}">Fjern billede</button>` : ''}
        </div>
      </div>
      <button class="cd2-rm" data-act="cdRm" data-i="${i}" aria-label="Slet nedtællingen ${esc(c.name)}">${ico('trash', 20)}</button>
    </div>`; };
  return `<section class="card wide"><div class="sechead2"><b>Nedtællinger</b><button class="svc mini ${settings.cdTop ? 'on' : ''}" data-act="cdTopToggle" role="switch" aria-checked="${!!settings.cdTop}"><span>Vis øverst på skærmen</span><span class="tgl" aria-hidden="true"><i></i></span></button></div>
      <div class="cd2-list">${list.map(row).join('')}<button class="cd2-add" data-act="cdAdd">${ico('plus', 22)}<span>Ny nedtælling</span></button></div>
      ${ui.cdMsg ? `<div class="small ${ui.cdMsg.err ? 'err' : 'muted'}">${esc(ui.cdMsg.text)}</div>` : ''}
    </section>`;
}
function vejrSettings() {
  const s = settings;
  const many = s.places.length > 1;
  const rows = s.places.map((p, i) => {
    const w = D.wx[p.id];
    return `<li class="prow ${i === 0 ? 'is-home' : ''}">
      <span class="pico">${ico(i === 0 ? 'home' : 'pin', 22)}</span>
      <div class="pmain">
        <label class="pname">${ico('edit', 16)}<input type="text" data-place="${i}" value="${esc(p.label || '')}" placeholder="${esc(p.name)}" aria-label="Navn på stedet ${esc(p.name)}" enterkeyhint="done"></label>
        <span class="psub">${i === 0 ? '<b class="hometag">Hjem</b>' : ''}${esc(p.name)}${w ? ` · nu ${fmtTemp(w.now.temp)}` : ''}</span>
      </div>
      <div class="pact">
        ${i > 0 ? `<button class="ibtn" data-act="placeHome" data-i="${i}" aria-label="Gør ${esc(placeLabel(p))} til hjem">${ico('home', 18)}</button>` : ''}
        ${many ? `<button class="ibtn danger" data-act="placeRm" data-i="${i}" aria-label="Fjern ${esc(placeLabel(p))}">${ico('trash', 18)}</button>` : ''}
      </div></li>`;
  }).join('');
  const results = ui.geo ? (ui.geo.length ? `<ul class="glist">${ui.geo.map((g, i) => `<li><button data-act="geoPick" data-i="${i}"><span class="gname"><b>${esc(g.name)}</b><span class="psub">${esc(g.area)}</span></span><span class="gadd">${ico('plus', 18)} Tilføj</span></button></li>`).join('')}</ul>` : '<div class="empty">Ingen steder fundet. Prøv et andet navn.</div>') : '';
  const sources = W.MODELS.map((m) => {
    const on = s.weather.model === m.id;
    return `<button class="vsrc" data-act="wModel" data-model="${m.id}" aria-pressed="${on}" title="${esc(m.desc)}"><span class="srcheck">${on ? ico('check', 14) : ''}</span><b>${esc(m.name)}</b></button>`;
  }).join('');
  return `
    <section class="card vset-places">
      <div class="sechead2"><b>Steder</b></div>
      <ul class="plist">${rows}</ul>
      <div class="addbox">
        <label class="search">${ico('search', 20)}<input type="text" id="geoQ" placeholder="Tilføj sted" aria-label="Søg efter et sted at tilføje" enterkeyhint="search"></label>
        <button class="btn primary" data-act="geoSearch">Søg</button>
      </div>
      ${results}${ui.geoMsg ? `<div class="err">${esc(ui.geoMsg)}</div>` : ''}
    </section>
    <section class="card">
      <div class="sechead2"><b>Vejrkilde</b></div>
      <div class="vsrcs">${sources}</div>
      <div class="sechead2" style="margin-top:14px"><b>Interval i vejrkortet</b></div>
      <div class="row">${[[15, '15 min'], [30, '30 min'], [60, '1 time']].map(([v, l]) => `<button class="pill" data-act="wStepSet" data-v="${v}" aria-pressed="${(+s.weather.step || 60) === v}">${l}</button>`).join('')}</div>
    </section>`;
}

// Ejefald på dansk: Anders' / Bittens
const gen = (n) => (/[sxz]$/i.test(n) ? n + "'" : n + 's');
// Hvis udseende: familiens eller den valgte persons eget
function apWho() {
  const me = meMember();
  if (!me) return `<section class="card wide apwho"><b>Familiens udseende</b><span class="small muted">Vælg en person øverst for at give vedkommende sit eget</span></section>`;
  return `<section class="card wide apwho"><b>${apOwn() ? esc(gen(me.name)) + ' eget udseende' : 'Familiens udseende'}</b><span class="wseg"><button data-act="apOwn" data-v="0" aria-pressed="${!apOwn()}"><span>Familiens</span></button><button data-act="apOwn" data-v="1" aria-pressed="${apOwn()}"><span>${esc(gen(me.name))} eget</span></button></span></section>`;
}
function lookSettings() {
  const lk = L.getLook();
  const tiles = L.BACKGROUNDS.map((b) => `<button class="bgtile" data-act="bgPick" data-id="${b.id}" aria-pressed="${lk.bg === b.id}"><span class="bgprev" style="background:${b.css || 'var(--bg)'}"></span><span>${esc(b.name)}</span></button>`).join('')
    + `<button class="bgtile" data-act="bgFile" aria-pressed="${lk.bg === 'image'}"><span class="bgprev bgplus">${lk.bg === 'image' && L.hasLocalImage() ? '' : '+'}</span><span>Eget billede</span></button>`;
  const alpha = lk.alpha ?? 100;
  return `
    <section class="card wide"><b>Baggrund</b>
      <div class="bgtiles">${tiles}</div>
      <input type="file" id="bgFileInput" accept="image/*" hidden>
      <div class="row" style="flex-wrap:nowrap"><input type="url" id="bgUrl" placeholder="Eller indsæt adressen på et billede (https://…)" value="${esc(lk.bg === 'url' ? lk.url : '')}" aria-label="Billedadresse"><button class="btn primary" data-act="bgUrl">Brug</button></div>
      ${ui.bgMsg ? `<div class="small ${ui.bgMsg.err ? 'err' : 'muted'}">${esc(ui.bgMsg.text)}</div>` : ''}
    </section>
    <section class="card"><b>Kortenes gennemsigtighed</b>
      <label class="vol" style="max-width:520px"><span class="small" style="width:44px">${alpha} %</span><input type="range" min="40" max="100" step="5" value="${alpha}" data-look-alpha aria-label="Kortenes dækkevne i procent"></label>
      <label class="check"><input type="checkbox" data-look-blur ${lk.blur !== false ? 'checked' : ''}>Slør baggrunden bag kortene, så teksten er nem at læse</label>
    </section>`;
}
// Faner i Indstillinger: ikon og farve pr. emne
const SET_TABS = [
  { id: 'familie', g: 'gen', label: 'Familie', ic: 'people', c: '#E5484D' }, { id: 'tjenester', g: 'gen', label: 'Tjenester', ic: 'store', c: '#6E56CF' }, { id: 'udseende', g: 'gen', label: 'Udseende', ic: 'palette', c: '#8B5CF6' }, { id: 'forbindelse', g: 'gen', label: 'Server og skærme', ic: 'link', c: '#64748B' }, { id: 'brug', g: 'gen', label: 'Forbrug', ic: 'stroem', c: '#22A35A' },
  { id: 'kalender', label: 'Kalender', ic: 'kalender', c: '#EF4444' }, { id: 'todo', label: 'To do', ic: 'todo', c: '#22A35A' }, { id: 'madro', label: 'Madro', ic: 'madro', c: '#F59E0B' }, { id: 'vejr', label: 'Vejret', ic: 'vejr', c: '#0EA5E9' }, { id: 'nyheder', label: 'Nyheder', ic: 'nyheder', c: '#F97316' },
  { id: 'musik', label: 'Musik', ic: 'musik', c: '#EC4899' }, { id: 'tv', label: 'DR TV', ic: 'tv', c: '#3B82F6' }, { id: 'lys', label: 'Lys', ic: 'lys', c: '#F5B400' }, { id: 'plan', label: 'Plantegning', ic: 'huset', c: '#0EA5E9' }, { id: 'kamera', label: 'Kameraer', ic: 'kamera', c: '#0F766E' }, { id: 'billeder', label: 'Billeder', ic: 'billede', c: '#DB2777' }, { id: 'somfy', label: 'Somfy', ic: 'blinds', c: '#14B8A6' }, { id: 'el', label: 'Strøm', ic: 'stik', c: '#EAB308' }, { id: 'vand', label: 'Vand', ic: 'vand', c: '#0EA5E9' }, { id: 'bilen', label: 'Bilen', ic: 'bil', c: '#E11D48' },
  { id: 'trafik', label: 'Trafik', ic: 'trafik', c: '#F43F5E' }, { id: 'fodbold', label: 'Sport', ic: 'sport', c: '#16A34A' }, { id: 'traening', label: 'Claus Sloth', ic: 'traening', c: '#EF4444' }, { id: 'holdsport', label: 'Holdsport', ic: 'holdsport', c: '#0EA5E9' }, { id: 'kampklar', label: 'KampKlar', ic: 'kampklar', c: '#16A34A' }, { id: 'aula', label: 'Aula', ic: 'aula', c: '#6366F1' },
  { id: 'nedtaelling', label: 'Nedtælling', ic: 'timer', c: '#D946EF' }, { id: 'vits', label: 'Dagens vits', ic: 'smil', c: '#EAB308' }
];
// Tjenesten bag en fane i Indstillinger – og omvendt
const svcOfTab = (id) => SERVICES.find((x) => x.id === id || (x.tabs || []).includes(id) || (x.pages || []).includes(id));
const tabOfSvc = (id) => (SET_TABS.find((t) => !t.g && (svcOfTab(t.id) || {}).id === id) || { id: 'forbindelse' }).id;
// Forbindelsens tilstand for en tjeneste: ['ok'|'off'|'wait', tekst] – null for tjenester uden login
function svcConn(id) {
  const c = { aula: AU.state.connected, holdsport: HS.state.connected, kampklar: DB.state.connected, vand: VA.state.connected, traening: TS.state.connected, musik: S.state.connected,
    tesla: TE.state.status ? !!TE.state.status.connected : null, madro: MD.state.status === 'ok' ? true : ['idle', 'loading'].includes(MD.state.status) ? null : false,
    somfy: SF.state.checked ? !SF.state.error && SF.state.configured !== false : null, vejr: D.weather ? !D.weatherErr : D.weatherErr ? false : null, trafik: TR.state.at ? !TR.state.err : TR.state.err ? false : undefined, fodbold: FB.state.at ? !FB.state.error : FB.state.error ? false : undefined, billeder: PH.state.at ? !PH.state.err : undefined, kamera: !CM.available() ? undefined : CM.state.checked ? CM.state.configured && !CM.state.err : null, el: EL.state.status ? !!EL.state.status.configured && !EL.state.usageError : null, lys: LY.isHub() ? true : LY.state.hubAt ? Date.now() - LY.state.hubAt < 45 * 60000 : LY.state.loaded ? false : null }[id];
  if (c === undefined) return null;
  return c === null ? ['wait', 'Tjekker …'] : c ? ['ok', 'Forbundet'] : ['off', 'Ikke forbundet'];
}
function setHero(t) {
  const sv = svcOfTab(t.id); if (!sv) return ''; const st = svcConn(sv.id);
  return `<section class="card wide set-hero" style="--tc:${t.c}"><i class="tab-ic">${svg(t.ic, 26)}</i><b>${esc(t.label)}</b>${st ? `<span class="set-st ${st[0]}"><i></i>${st[1]}</span>` : ''}<button class="set-off" data-act="svcOffHere" data-id="${sv.id}" role="switch" aria-checked="true" aria-label="Slå ${esc(t.label)} fra"><span class="tgl"><i></i></span></button></section>`;
}

function pageIndstillinger() {
  const s = settings;
  const groups = {};
  N.allSources().forEach((src) => { (groups[src.group] = groups[src.group] || []).push(src); });
  const abc = (p, q) => p.label.localeCompare(q.label, 'da');
  const tabs = [...SET_TABS.filter((t) => t.g && tabOn(t.id)).sort(abc), ...SET_TABS.filter((t) => !t.g && tabOn(t.id)).sort(abc)];
  const tab = tabs.some((t) => t.id === ui.setTab) ? ui.setTab : 'familie';
  const needsConn = ['nyheder', 'kalender', 'musik', 'aula', 'holdsport', 'kampklar', 'vand', 'lys', 'traening', 'bilen', 'somfy'].includes(tab) && !hasProxy();
  const T = {
    tjenester: () => { const col = (id) => (SET_TABS.find((t) => t.id === id || (id === 'madro' && t.id === 'todo')) || {}).c || '#64748B';
      const SC = { lys: '#F5B400', madro: '#F59E0B', kalender: '#EF4444', vejr: '#0EA5E9', nyheder: '#F97316', musik: '#EC4899', tv: '#3B82F6', somfy: '#14B8A6', el: '#EAB308', fodbold: '#16A34A', trafik: '#F43F5E', holdsport: '#0EA5E9', traening: '#EF4444', aula: '#6366F1', kampklar: '#16A34A', tesla: '#E11D48', bilen: '#E11D48', vand: '#0EA5E9', todo: '#22A35A', stroem: '#EAB308', sport: '#16A34A', forside: '#6E56CF', indstillinger: '#64748B' };
      const svcs = SERVICES.filter((x) => (x.pages.length || x.id === 'vand') && !SVC_GONE.includes(x.id)).sort((p, q) => p.name.localeCompare(q.name, 'da')); /* vand: fane under Forbrug, kan slås til og fra */ const nav = navAll(); const rows = Math.ceil(nav.length / (innerWidth > 900 ? 4 : 2));
      return `<section class="card wide"><div class="sechead2"><b>Tjenester</b></div><div class="svc2">${svcs.map((x) => { const on = svcOn(x.id); return `<button class="svc2-r${on ? ' on' : ''}" data-act="svcToggle" data-id="${x.id}" role="switch" aria-checked="${on}" style="--tc:${SC[x.id] || col(x.id)}"><i class="tab-ic">${svg(x.icon, 20)}</i><b>${esc(x.name.replace(/ \(.*\)$/, ''))}</b><span class="tgl" aria-hidden="true"><i></i></span></button>`; }).join('')}</div></section>
    <section class="card wide"><div class="sechead2"><b>Sidemenuen · ${esc(meMember() ? meMember().name : 'Familien')}</b></div><div class="navord2" style="grid-template-rows:repeat(${rows},auto)">${nav.map((p, i, all) => { const off = p.id !== 'forside' && navHidden().includes(p.id); return `<div class="navord-r${off ? ' off' : ''}" style="--tc:${SC[p.id] || '#64748B'}">${p.id === 'forside' ? '<span class="navord-n">✓</span>' : `<button class="navord-eye" data-act="navHide" data-id="${p.id}" role="switch" aria-checked="${!off}" aria-label="${off ? 'Vis' : 'Skjul'} ${esc(p.label)} i menuen">${off ? '' : '✓'}</button>`}<i class="tab-ic sm">${svg(p.id, 16)}</i><b>${esc(p.label)}</b><button class="fobtn" data-act="navMove" data-id="${p.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Flyt ${esc(p.label)} op">${svg('up', 16)}</button><button class="fobtn" data-act="navMove" data-id="${p.id}" data-d="1" ${i === all.length - 1 ? 'disabled' : ''} aria-label="Flyt ${esc(p.label)} ned">${svg('down', 16)}</button></div>`; }).join('')}</div></section>`; },
    vejr: () => vejrSettings(),
    trafik: () => trafikSettings(),
    fodbold: () => fodboldSettings(),
    todo: () => todoSettings() + houseSettings(),
    el: () => elSettings(),
    nyheder: () => `
    <section class="card wide"><div class="sechead2"><b>Nyhedskilder</b><label class="inl">Skift kilde i kortet<select data-set="news.rotateSecs" aria-label="Skift kilde i nyhedskortet">${[10, 15, 20, 30, 45, 60, 0].map((v) => `<option value="${v}" ${newsSecs() === v ? 'selected' : ''}>${v ? 'hvert ' + v + '. sek' : 'aldrig'}</option>`).join('')}</select></label></div>
      <div class="srcgrid">${Object.values(groups).flat().map((src) => `<label class="srcchip"><input type="checkbox" data-news="${esc(src.id)}" ${s.news.sources.includes(src.id) ? 'checked' : ''}>${srcIco(src.url)}<span class="srcname" title="${esc(src.name)}">${esc(src.name)}</span>${src.unverified ? '<span class="srcq" title="Afprøves">?</span>' : ''}${src.custom ? `<button class="srcx" data-act="customRm" data-id="${esc(src.id)}" aria-label="Fjern ${esc(src.name)}">×</button>` : ''}</label>`).join('')}</div>
      <div class="row" style="flex-wrap:nowrap"><input type="text" id="cName" placeholder="Egen kilde: navn" aria-label="Navn på egen kilde" value="${esc(ui.feedDraft ? ui.feedDraft.name : '')}"><input type="url" id="cUrl" placeholder="RSS- eller nyhedsside-adresse" aria-label="Adresse" value="${esc(ui.feedDraft ? ui.feedDraft.url : '')}"><button class="btn primary" data-act="customAdd">Tilføj</button></div>
      ${ui.feedMsg ? `<div class="small ${ui.feedMsg.err ? 'err' : 'muted'}">${esc(ui.feedMsg.text)}</div>` : ''}
      ${D.news && D.news.errors.length ? `<div class="err small">Virker ikke lige nu: ${esc(D.news.errors.map((e) => e.source + ' (' + e.msg + ')').join(' · '))}</div>` : ''}</section>`,
    kalender: () => `
    ${calSection(s)}`,
    vits: () => vitsSettings(),
    nedtaelling: () => `
    ${cdSection(s)}`,
    tv: () => `
    <section class="card"><b>DR TV-knapper</b>${s.tv.channels.map((c, i) => `<div class="calrow" style="grid-template-columns:1fr 2fr auto"><input type="text" data-tv="${i}" data-field="name" value="${esc(c.name)}" aria-label="Navn"><input type="url" data-tv="${i}" data-field="url" value="${esc(c.url)}" aria-label="Adresse"><button class="btn" data-act="tvRm" data-i="${i}">Fjern</button></div>`).join('')}
      <div><button class="btn" data-act="tvAdd">+ Tilføj knap</button></div></section>`,
    udseende: () => apWho() + lookSettings() + `
    <section class="card wide"><b>Farvetema</b>${themePicker()}
      ${ap('theme') === 'auto' ? `<div class="form"><label class="f">Om dagen<select data-set="dayTheme">${NEW_THEMES.map((k) => `<option value="${k}" ${normTheme(ap('dayTheme')) === k ? 'selected' : ''}>${THEMES[k].label}</option>`).join('')}</select></label>
        <label class="f">Efter solnedgang<select data-set="nightTheme">${NEW_THEMES.map((k) => `<option value="${k}" ${normTheme(ap('nightTheme'), true) === k ? 'selected' : ''}>${THEMES[k].label}</option>`).join('')}</select></label></div>` : ''}</section>`,
    musik: () => {
      const fav = S.favorites(true); const hidden = settings.sonos.favHidden || [];
      const skinTile = (v, name, prev) => `<button class="skin-t${(ipSkin() ? 'wheel' : '') === v ? ' on' : ''}" data-act="sonosSkin" data-v="${v}" aria-pressed="${(ipSkin() ? 'wheel' : '') === v}"><span class="skin-p ${prev}"><i></i><i></i></span><b>${name}</b></button>`;
      return sonosConnSection() + `<section class="card"><b>Udseende${meMember() ? ' · ' + esc(meMember().name) : ''}</b><div class="skins">${skinTile('', 'Sonos-afspiller', 'sp-std')}${skinTile('wheel', 'iPod-afspiller', 'sp-ipod')}</div></section>
      ${S.state.players.length ? (() => { const names = [...new Set(S.state.players.map((x) => x.name))].sort((a, b) => a.localeCompare(b, 'da')); const pr = S.prefRooms();
        const sel = (i) => `<select data-sonospref="${i}" aria-label="${i + 1}. valg">${i ? '<option value="">Ingen</option>' : ''}${names.map((n) => `<option${(pr[i] || '') === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
        return `<section class="card"><b>Denne skærm viser</b><div class="form"><label class="f">Spiller der flere steder: først<br>${sel(0)}</label><label class="f">Ellers<br>${sel(1)}</label></div></section>`; })() : ''}
      <section class="card wide"><b>Podcasts</b>
        <div class="row" style="flex-wrap:nowrap"><input type="search" id="podQ" placeholder="Søg podcast – fx Politiken, Genstart, Zetland" value="${esc(ui.podQ || '')}" aria-label="Søg podcast" onkeydown="if(event.key==='Enter'){event.preventDefault();this.nextElementSibling.click()}"><button class="btn primary" data-act="podSearch">Søg</button></div>
        ${ui.podRes ? (ui.podRes.busy ? '<div class="muted small">Søger …</div>' : ui.podRes.err ? `<div class="small err">${esc(ui.podRes.err)}</div>` : !ui.podRes.items.length ? '<div class="muted small">Ingen podcasts fundet.</div>'
          : `<div class="pod-res">${ui.podRes.items.map((r, i) => { const have = ((settings.sonos || {}).podcasts || []).some((x) => x.feed === r.feed); return `<div class="pod-r"><span class="pod-img" style="${r.image ? `background-image:url('${esc(r.image)}')` : ''}"></span><span class="pod-t"><b>${esc(r.name)}</b><small>${esc(r.author)}</small></span>${have ? '<span class="small muted">Tilføjet ✓</span>' : `<button class="btn line" data-act="podAdd" data-i="${i}">+ Tilføj</button>`}</div>`; }).join('')}</div>`) : ''}
        ${((settings.sonos || {}).podcasts || []).length ? `<div class="pod-mine">${settings.sonos.podcasts.map((x) => `<div class="pod-r"><span class="pod-img" style="${x.image ? `background-image:url('${esc(x.image)}')` : ''}"></span><span class="pod-t"><b>${esc(x.name)}</b><small>${esc(x.author || '')}</small></span><button class="btn line" data-act="podRm" data-id="${esc(x.feed)}">Fjern</button></div>`).join('')}</div>` : ''}
        <details class="fold"><summary>Hvorfor mangler en podcast?</summary><p class="small">Sonos viser kun det, der er gemt som Sonos-favorit. Podcasts, du følger i fx Apple Podcasts, Spotify eller Podimo-appen, kommer ikke med. Søg dem frem her – så afspilles hele serien (nyeste først) direkte på Sonos. Podcasts bag betalingsmur (fx Podimo) kan ikke findes.</p></details></section>
      <section class="card wide"><b>Favoritter</b>
        ${!S.state.connected ? '<div class="muted">Sonos er ikke forbundet.</div>' : !fav.length ? '<div class="muted">Ingen favoritter i Sonos endnu.</div>' : `<div class="favorder">${fav.map((f, i) => `<div class="forow${hidden.includes(f.id) ? ' off' : ''}">
          <span class="foart" style="background-color:${logoColor(f.name)};${S.art(f) && !BAD_IMG.has(S.art(f)) ? `background-image:url('${esc(S.art(f))}')` : ''}">${S.art(f) && !BAD_IMG.has(S.art(f)) ? '' : esc((f.name || '?').slice(0, 2))}</span><b title="${esc(f.name)}">${esc(f.name)}</b>
          <button class="fobtn" data-act="favMove" data-id="${esc(f.id)}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Flyt ${esc(f.name)} op">${svg('up', 18)}</button>
          <button class="fobtn" data-act="favMove" data-id="${esc(f.id)}" data-d="1" ${i === fav.length - 1 ? 'disabled' : ''} aria-label="Flyt ${esc(f.name)} ned">${svg('down', 18)}</button>
          <select class="fokind" data-favkind="${esc(f.id)}" aria-label="Type for ${esc(f.name)}">${Object.entries(FAVK).map(([k, [ico, l]]) => `<option value="${k}"${S.favKind(f) === k ? ' selected' : ''}>${ico} ${k === 'playlist' ? 'Playliste' : k === 'radio' ? 'Radio' : k === 'podcast' ? 'Podcast' : l}</option>`).join('')}</select>
          <label class="check small"><input type="checkbox" data-favname="${esc(f.id)}" ${favShowName(f.id) ? 'checked' : ''}>Navn</label>
          <label class="check small"><input type="checkbox" data-favshow="${esc(f.id)}" ${hidden.includes(f.id) ? '' : 'checked'}>Vis</label></div>`).join('')}</div>`}
      </section>`;
    },
    somfy: () => { const l = settings.somfyPresets && settings.somfyPresets.length ? settings.somfyPresets : SF.DEFAULT_PRESETS; return `<section class="card"><b>Forbindelse</b>
        <div class="muted">${SF.state.configured === false ? 'Ikke sat op.' : SF.state.error ? esc(SF.state.error) : SF.state.checked ? `Forbundet · ${SF.state.devices.length} enheder` : 'Ikke tjekket endnu.'}</div>
        <div class="row"><button class="btn primary" data-act="sfTest">Test Somfy</button>${ui.sfMsg ? `<span class="small muted">${esc(ui.sfMsg)}</span>` : ''}</div>
        <details class="howto"><summary>Sådan sætter du Somfy op</summary><p class="note">Cloudflare → <b>Workers &amp; Pages</b> → <b>easyhome</b> → <b>Settings</b> → <b>Variables and Secrets</b> → <b>Add</b>. Tilføj to af typen <b>Secret</b>: <code>SOMFY_USER</code> (mailen I logger ind i TaHoma-appen med) og <code>SOMFY_PASSWORD</code> (adgangskoden). Tryk <b>Deploy</b>, og tryk derefter <b>Test Somfy</b> her.</p></details></section>
    <section class="card"><b>Knapper på Screens-kortet</b>
      <div class="sprows">${l.map((p, i) => `<div class="sprow"><input type="text" data-sp="${i}" data-field="name" value="${esc(p.name)}" aria-label="Navn på knap"><select data-sp="${i}" data-field="v" aria-label="Stilling">${[['0', 'Helt op / inde'], ['25', '25 % nede'], ['50', 'Halvt nede'], ['75', '75 % nede'], ['90', '90 % nede'], ['100', 'Helt nede / ude'], ['my', 'My-stilling']].map(([v, t]) => `<option value="${v}" ${String(p.v) === v ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="btn" data-act="spRm" data-i="${i}" aria-label="Fjern ${esc(p.name)}">Fjern</button></div>`).join('')}</div>
      <div class="row"><button class="btn primary" data-act="spAdd">+ Tilføj knap</button>${settings.somfyPresets && settings.somfyPresets.length ? '<button class="btn line" data-act="spReset">Standard</button>' : ''}</div>
      <details class="howto"><summary>Om mellemstillinger</summary><p class="note">Halvt, 25 % osv. virker kun med Somfy io-motorer. Ældre RTS-motorer kan kun køre helt op, helt ned eller til deres my-stilling.</p></details>
    </section>`; },
    familie: () => { const COLS = ['#D0563C', '#E5484D', '#F59E0B', '#D9A400', '#2E9D5B', '#14B8A6', '#4C78D0', '#7A5AC8', '#C2407E', '#64748B'];
      const fbm = !!(settings.personal && FA.state.family); const adm = fbm && FA.isAdmin(); const meUid = FA.state.user && FA.state.user.uid;
      const rows = fbm ? FA.people() : s.family.members.map((m) => ({ id: m.id, name: m.name }));
      const colorOf = (id) => ((s.family.members.find((m) => m.id === id) || {}).color) || '#64748B';
      const status = (r) => !fbm ? '' : r.m ? `${r.m.role === 'admin' ? 'Administrator' : 'Login'} · ${r.m.email}` : r.inv ? `Inviteret · ${r.inv.email}` : 'Uden login';
      const acts = (r) => { if (!fbm) return ''; const a = [];
        if (r.uid === meUid) return '<span class="fam-you">Dig</span>';
        if (!adm) return '';
        if (r.m) { a.push(`<button class="linkbtn" data-act="famRole" data-uid="${esc(r.uid)}" data-r="${r.m.role === 'admin' ? 'member' : 'admin'}">${r.m.role === 'admin' ? 'Fjern som administrator' : 'Gør til administrator'}</button>`); a.push(`<button class="linkbtn danger" data-act="famAsk" data-k="unmem:${esc(r.uid)}">Fjern login</button>`); }
        else if (r.inv) a.push(`<button class="linkbtn" data-act="famUninv" data-mail="${esc(r.inv.email)}">Træk invitation tilbage</button>`);
        else { a.push(`<button class="linkbtn" data-act="famInvOpen" data-id="${esc(r.id)}">Invitér</button>`); a.push(`<button class="linkbtn danger" data-act="famAsk" data-k="delp:${esc(r.id)}">Fjern</button>`); }
        return `<div class="fam-acts2">${a.join('')}</div>`; };
      const ask = (r) => { const k = ui.famAsk || ''; const hit = (r.uid && k === 'unmem:' + r.uid) || (!r.m && k === 'delp:' + r.id); return hit ? `<div class="fam-rm"><span>${k.startsWith('unmem') ? 'Fjern login for' : 'Fjern'} ${esc(r.name || 'personen')}?</span><button class="btn danger" data-act="famDo" data-k="${esc(k)}">Fjern</button><button class="btn line" data-act="famAsk" data-k="">Fortryd</button></div>` : ''; };
      const canEdit = (r) => !fbm || adm || r.uid === meUid;
      return `
    <section class="card wide fam-card"><div class="fam-h"><b>${esc(s.family.name || 'Familien')}</b>${fbm ? `<span class="small muted">${adm ? 'Du er administrator' : 'Kun administratoren kan invitere og fjerne'}</span>` : ''}</div>
      <div class="fam-grid">${rows.map((r) => `<div class="fam-m${r.m ? ' login' : ''}" style="--c:${esc(colorOf(r.id))}">${ask(r)}
        <span class="fam-av" aria-hidden="true">${esc(initials(r.name) || '?')}</span>
        ${canEdit(r) ? `<input class="fam-in" type="text" data-famname="${esc(r.id)}" value="${esc(r.name)}" placeholder="Navn" aria-label="Navn">` : `<b class="fam-nm">${esc(r.name)}</b>`}
        ${status(r) ? `<small class="fam-st">${esc(status(r))}</small>` : ''}
        <div class="fam-cols">${COLS.map((c) => `<button class="fam-c${colorOf(r.id).toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-act="memColor" data-id="${esc(r.id)}" data-c="${c}" style="--k:${c}" aria-label="Farve ${c}"></button>`).join('')}</div>
        ${ui.famInv === r.id ? `<div class="fam-invf"><input type="email" id="famInvMail" placeholder="${esc(r.name)}s mail" inputmode="email" autocomplete="off"><button class="btn primary" data-act="famInvSend" data-id="${esc(r.id)}">Send invitation</button></div>` : acts(r)}
      </div>`).join('')}${!fbm || adm ? `<div class="fam-add2">${ui.famAdd ? `<input id="famAddName" placeholder="Navn" autocomplete="off"><input id="famAddMail" type="email" placeholder="Mail (giver login)" inputmode="email" autocomplete="off"><button class="btn primary" data-act="famAddDo">Tilføj</button><button class="linkbtn" data-act="famAdd" data-v="">Fortryd</button>` : `<button class="fam-add" data-act="famAdd" data-v="1"><span>+</span>Tilføj person</button>`}</div>` : ''}</div>
      ${ui.famMsg ? `<div class="small ${ui.famMsg.err ? 'err' : 'muted'}">${esc(ui.famMsg.text)}</div>` : ''}
    </section>
    <section class="card wide fam-card"><b>Skærme og login</b>
      <div class="fam-acts">
        <button class="fam-act" data-act="pairShow"><i>📱</i><b>Forbind fælles skærm</b></button>
        ${fbm ? `<div class="fam-act"><i>👤</i><b>${esc(FA.state.user.email)}</b></div>` : `<details class="fam-act fam-code"><summary><i>🔑</i><b>Skift familiekode</b></summary>
          <div class="fam-codef"><input type="password" id="famCode" autocomplete="new-password" placeholder="Ny kode" aria-label="Ny familiekode"><input type="password" id="famCode2" autocomplete="new-password" placeholder="Gentag" aria-label="Gentag koden"><button class="btn primary" data-act="famCodeSave">Gem</button></div></details>`}
        <button class="fam-act" data-act="logoutHere"><i>🚪</i><b>Log ud her</b></button>
        ${!fbm || adm ? '<button class="fam-act danger" data-act="logoutAll"><i>⛔</i><b>Log alle skærme ud</b></button>' : ''}
      </div>
    </section>`; },
    traening: () => trainsoftSettings() + (TS.state.connected ? trainsoftPrefs() : ''),
    aula: () => aulaSettings(), holdsport: () => holdsportSettings(), kampklar: () => dbuSettings(), vand: () => vandSettings(), lys: () => lysSettings(), plan: () => planSettings(), kamera: () => camSettings(), billeder: () => phSettings(), madro: () => madroSettings(), bilen: () => teslaSettings(),
    brug: () => { if (ui.smOpen === undefined) ui.smOpen = true; if (ui.usOpen === undefined) { ui.usOpen = true; US.all(true).then(usRender); } if (ui.tlOpen === undefined) ui.tlOpen = true; return timelineView() + usageView() + sysMap(); },
    forbindelse: () => `
    <section class="card"><b>Denne skærm</b>${LY.isHub() ? offRow() + `<div class="small muted">Sluk skærmen efter</div><div class="seg">${[[0, 'Aldrig'], [5, '5 min'], [10, '10 min'], [20, '20 min'], [30, '30 min'], [60, '1 time']].map(([v, l]) => `<button data-act="setOff" data-v="${v}" aria-pressed="${(s.screenOff || 0) === v}"${ui.offAdmin === true ? '' : ' disabled'}>${l}</button>`).join('')}</div>` + renderRow() + `<div class="row"><button class="btn line${ui.closeAsk ? ' danger' : ''}" data-act="closeApp">${ui.closeAsk ? 'Tryk igen for at åbne Android' : 'Åbn Android-indstillinger'}</button><button class="btn line" data-act="openDesktop">Andre apps</button></div>` : ''}<div class="small muted">Hastighed</div><div class="small" id="perfLine">${perfText()}</div></section>
    <section class="card"><b>easyHome-appen til skærmen</b>${apkInfo()}<div class="ly-apk"><input type="text" id="lyApk" readonly value="${esc(LY.APK)}" aria-label="Adresse til appen"><button class="btn line" data-act="copyApk">Kopiér</button></div>
      <div class="row">${LY.isHub() ? `<button class="btn primary" data-act="appUpdate">Opdater appen</button><a class="btn line" href="${esc(LY.APK)}">Hent appen</a>` : `<a class="btn primary" href="${esc(LY.APK)}">Hent appen</a>`}</div>
      <details class="fold"><summary>Sådan installeres den</summary><ol class="small">
      <li>Tryk <b>Hent appen</b> på skærmen (eller åbn adressen i skærmens browser), og installér.</li>
      <li>Tillad installation fra browseren, når Android spørger.</li>
      <li>Åbn easyHome, og log ind som på en ny skærm.</li>
      <li>Tryk på hjem-knappen, vælg easyHome og <b>Altid</b> – så starter den af sig selv.</li></ol></details></section>
    ${phSaverCard()}
    ${chapSettingsCard()}
    <section class="card"><b>Forbindelse til jeres server</b>
      <div class="form"><label class="f">Worker-adresse<input type="url" data-set="proxy.url" value="${esc(s.proxy.url)}" placeholder="https://easyhome.ditnavn.workers.dev" autocomplete="off"></label>
      <label class="f">Nøgle (DASH_KEY)<input type="password" data-set="proxy.key" value="${esc(s.proxy.key)}" autocomplete="off"></label></div>
      <div class="row"><button class="btn primary" data-act="testConn">Test forbindelse</button><span class="small" id="connMsg">${esc(ui.connMsg)}</span></div>
      ${hasProxy() ? `<div class="small ${syncState.ok === false ? 'err' : 'muted'}"><b>Deling mellem skærme:</b> ${syncState.ok === false ? esc(syncState.msg) : syncState.last ? 'aktiv ✓ – senest ' + hhmm(syncState.last) : 'starter …'}</div>` : ''}
</section>` + screenSettings()
  };
  return `<div class="ptitle"><h1>Indstillinger</h1></div>
  <div class="set-wrap"><div class="tabs" role="tablist" aria-label="Indstillinger">${[['gen', 'Generelt'], ['', 'Tjenester']].map(([g, l]) => `<div class="tabs-g">${l}</div>` + tabs.filter((t) => (t.g || '') === g).map((t) => { const sv = svcOfTab(t.id); const st = sv && !t.g ? svcConn(sv.id) : null;
    return `<button role="tab" class="tab" data-act="setTab" data-tab="${t.id}" aria-selected="${t.id === tab}" style="--tc:${t.c}"><i class="tab-ic">${svg(t.ic, 20)}</i><span>${esc(t.label)}</span>${st && st[0] !== 'wait' ? `<em class="tab-dot ${st[0]}" title="${st[1]}"></em>` : ''}</button>`; }).join('')).join('')}</div>
  <div class="set-body">${needsConn ? '<div class="empty">Denne del kræver forbindelsen til jeres server. <button class="btn line" data-act="setTab" data-tab="forbindelse">Gå til Forbindelse</button></div>' : ''}
  <div class="form" role="tabpanel" data-tab="${tab}">${SET_TABS.find((t) => t.id === tab).g ? '' : setHero(SET_TABS.find((t) => t.id === tab))}${T[tab]()}${tab === 'familie' ? accessSettings() : ''}</div></div></div>`;
}

const PAGE_RENDER = { kamera: pageKamera, lys: pageLys, huset: pageHuset, bilen: pageBilen, kampklar: pageKampklar, aula: pageAula, traening: pageTraening, holdsport: pageHoldsport, trafik: pageTrafik, todo: pageTodo, sport: pageSport, stroem: pageStroem, somfy: pageSomfy, madro: pageMadro, forside: pageForside, kalender: pageKalender, vejr: pageVejr, nyheder: pageNyheder, musik: pageMusik, tv: pageTv, indstillinger: pageIndstillinger };

// Madro vises som hele appen i en ramme, der bliver liggende (så den ikke genindlæses ved hver opdatering)
let madroSub = '';
function showMadroFrame(on) {
  let f = document.getElementById('madroFrame');
  $('#main').hidden = on;
  if (!on) { if (f) f.hidden = true; document.getElementById('mdClose')?.remove(); return; }
  if (!f) { f = document.createElement('iframe'); f.id = 'madroFrame'; f.className = 'madroframe'; f.title = 'Madro'; f.src = MD.BASE + (madroSub ? '#' + madroSub : ''); $('#main').after(f); }
  else if (madroSub) { try { f.contentWindow.location.hash = madroSub; } catch (e) { /* ignorer */ } }
  madroSub = ''; f.hidden = false;
  if (LY.isHub() && !document.getElementById('mdClose')) { const c = document.createElement('button'); c.id = 'mdClose'; c.className = 'md-close'; c.dataset.act = 'mdFullClose'; c.textContent = '✕ Luk Madro'; document.body.appendChild(c); }
}
// Indstillinger: et kort, der står alene på sin række, går hele bredden (intet halvt tomt felt)
function setSolo() {
  const f = document.querySelector('.form[role=tabpanel]'); if (!f) return; let col = 0; const kids = [...f.children].filter((c) => c.offsetParent !== null || c.classList.contains('card'));
  kids.forEach((c, i) => { c.classList.remove('solo'); if (c.classList.contains('wide')) { col = 0; return; } if (col === 0) { const nx = kids[i + 1]; if (!nx || nx.classList.contains('wide')) { c.classList.add('solo'); return; } col = 1; } else col = 0; });
}
// Vægskærmen: siderne fra startsiden (Aula, Sonos, Madro, Kalender) vises uden sidemenu – en hjemknap øverst til venstre fører tilbage til startsiden.
// EasyHome (dashboardet og dets sider) beholder sidemenuen indtil videre (brugerens plan, dec. 2026)
const SOLO_PAGES = ['aula', 'musik', 'madro', 'kalender', 'todo', 'holdsport', 'kampklar', 'traening', 'forside', 'lys', 'vejr', 'stroem', 'sport', 'trafik', 'bilen', 'kamera'];
// EasyHome på vægskærmen: dashboard og husets sider deler fotohoved og knapper (Bil og trafik er én knap med to underfaner)
const EH_GROUP = ['forside', 'lys', 'vejr', 'stroem', 'sport', 'trafik', 'bilen', 'kamera'];
const ehGroupOn = () => LY.isHub() && EH_GROUP.includes(ui.page);
const EH_IC = {"forside": "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", "lys": "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z", "vejr": "M8 19h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.5 1.5A2.8 2.8 0 0 0 8 19zM9 3v1.5M3.5 8.5H2M5 5l1 1M14 5l-1 1", "stroem": "M13 2 4 14h7l-1 8 9-12h-7z", "sport": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5l3.8 2.8-1.5 4.4H9.7l-1.5-4.4L12 7.5zM12 3v4.5M15.8 10.3l4.3-1.4M14.3 14.7l2.7 3.7M9.7 14.7 7 18.4M8.2 10.3 3.9 8.9", "bil": "M5 17h14M6 17v2M18 17v2M3 13l2-5.5A2 2 0 0 1 6.9 6h10.2A2 2 0 0 1 19 7.5l2 5.5v4H3v-4zM3 13h18M7.5 15h.01M16.5 15h.01M12 2.5l-1.5 2.5h3L12 7.5", "kamera": "M3 8a2 2 0 0 1 2-2h3l1.5-2h5L16 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"};

// Kalender og aktiviteter på vægskærmen: kalenderen og træningssiderne deler fotohoved og knapper
const KAL_GROUP = ['kalender', 'todo', 'holdsport', 'kampklar', 'traening'];
const kalGroupOn = () => LY.isHub() && KAL_GROUP.includes(ui.page);
const soloMode = () => LY.isHub(); // vægskærmen: ingen sidemenu (dec. 2026) – værktøjerne ligger i bunden, siderne nås fra startsiden og knapperne
function renderMain(keepScroll = true) {
  document.documentElement.classList.toggle('solo', soloMode()); document.documentElement.dataset.page = ui.page;
  queueMicrotask(bindHold);
  requestAnimationFrame(padBottom);
  const m = $('#main'); const y = m.scrollTop;
  if (ui.hdrPage !== ui.page) { ui.hdrPage = ui.page; renderHeader(); }
  showMadroFrame(ui.page === 'madro' && (!LY.isHub() || ui.mdFull)); // vægskærmen: egen Madro-side – hele appen kun, når man trykker "Åbn Madro"
  priceGauge.n = 0; // samme id'er ved hver tegning
  if (!pageAllowed(ui.page)) { ui.page = 'forside'; try { history.replaceState(null, '', location.pathname + '#forside'); } catch (e) { /* ignorer */ } }
  let html = PAGE_RENDER[ui.page]();
  if (ehGroupOn()) html = `<div class="au-page2 au-solo eh-page2">${ehHero()}<div class="eh-body eh-${ui.page}">${['bilen', 'trafik'].includes(ui.page) ? ehCarTabs() : ''}${ui.page === 'forside' ? `<div class="ts-tabsbar eh-editbar"><button class="eh-edit${ui.editing ? ' on' : ''}" data-act="edit" aria-pressed="${ui.editing}">${ui.editing ? ico('check', 18) : ico('edit', 18)}<span>${ui.editing ? 'Færdig' : 'Rediger widgets'}</span></button></div>` : ''}${html}</div></div>`;
  if (kalGroupOn()) html = `<div class="au-page2 au-solo kal-page2">${kalHero()}<div class="kal-body kal-${ui.page}">${ui.page === 'kalender' && ui.kalOver !== false ? kalOverview() : html}</div></div>`;
  // Forsiden gemmes, når man går til en anden side, og sættes ind igen, når man kommer tilbage – så skal den ikke tegnes og måles forfra (meget langsomt på vægskærmen)
  if (m._page === 'forside' && ui.page !== 'forside' && !ui.editing && m.firstChild) m._fcache = { nodes: [...m.childNodes], rest: m._rest, sig: fsig(), y: m.scrollTop };
  else if (ui.page === 'forside' && m._page !== 'forside' && m._fcache) {
    const fc = m._fcache; m._fcache = null;
    if (!ui.editing && fc.sig === fsig()) { m.replaceChildren(...fc.nodes); m._page = 'forside'; m._rest = fc.rest; if (patchGrid(m, html)) { seekTick(); ipTick(); m.scrollTop = fc.y; requestAnimationFrame(padBottom); return; } }
  }
  // Forsiden: tegn kun de kort om, der har ændret sig – ellers blinker billeder og logoer ved hver opdatering
  if (ui.page === 'forside' && patchGrid(m, html)) { seekTick(); ipTick(); if (keepScroll) m.scrollTop = y; return; }
  if ((m._page === ui.page || (LY.isHub() && ((KAL_GROUP.includes(m._page) && KAL_GROUP.includes(ui.page)) || (EH_GROUP.includes(m._page) && EH_GROUP.includes(ui.page))))) && m.firstChild) { const tpl = document.createElement('div'); tpl.innerHTML = html; morphKids(m, tpl); } else m.innerHTML = html;
  m._page = ui.page;
  if (ui.page === 'forside') { const g = document.getElementById('grid'); m._rest = (() => { const c = m.cloneNode(true); const gg = c.querySelector('#grid'); if (gg) gg.innerHTML = ''; return c.innerHTML; })(); if (g) [...g.children].forEach((c) => { c._src = stableSrc(c.outerHTML); }); scaleGrid(); fitCards(); trimCards(); seekTick(); }
  if (ui.page === 'indstillinger') setSolo();
  if (ui.page === 'sport') { spFitNames(); spFitRound(); }
  if (ui.page === 'musik') requestAnimationFrame(fitMusicFavs);
  seekTick(); ipTick(); // afspilningstid udfyldes med det samme (ellers står den tom et øjeblik)
  if (keepScroll) m.scrollTop = y;
}
// Billeder, der ikke kan hentes, huskes, så de ikke prøves (og blinker) ved hver tegning
const BAD_IMG = new Set();
window.__badImg = (el) => { BAD_IMG.add(el.getAttribute('src')); el.remove(); };
// Opdater siden ved kun at rette det, der er ændret: elementer (og billeder), der allerede står der, bliver stående
function morph(a, b) {
  if (a.nodeType === 3 || a.nodeType === 8) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.hasAttribute && a.hasAttribute('data-keep') && b.hasAttribute('data-keep')) return; // fx trafikkortet: tegnes af Leaflet, ikke af appen
  // Et felt, man skriver i, der nu hører til noget andet (fx en anden lampe): slip det, så teksten ikke havner det forkerte sted
  if (a === document.activeElement && /^(INPUT|TEXTAREA)$/.test(a.tagName) && [...a.attributes, ...b.attributes].some((at) => at.name.startsWith('data-') && a.getAttribute(at.name) !== b.getAttribute(at.name))) a.blur();
  for (const at of b.attributes) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  const focused = a === document.activeElement;
  if (a.tagName === 'INPUT' && !focused) { if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked'); else if (a.value !== (b.getAttribute('value') ?? '')) a.value = b.getAttribute('value') ?? ''; }
  if (a.tagName === 'TEXTAREA') { if (!focused) a.value = b.value; return; }
  morphKids(a, b);
  if (a.tagName === 'SELECT' && !focused) { const v = [...b.options || []].findIndex((op) => op.selected); if (v >= 0) a.selectedIndex = v; }
}
function morphKids(a, b) {
  const ac = [...a.childNodes]; const bc = [...b.childNodes];
  bc.forEach((n, i) => {
    const o = ac[i];
    if (!o) a.appendChild(n);
    else if (o.nodeType === n.nodeType && o.nodeName === n.nodeName && (o.nodeType !== 1 || ((o.dataset.wid || '') === (n.dataset.wid || '') && o.id === n.id))) morph(o, n);
    else a.replaceChild(n, o);
  });
  for (let i = bc.length; i < ac.length; i++) ac[i].remove();
}
// Det, der alligevel opdateres hvert sekund (nedtællinger, fremdriftsbjælker), tæller ikke som en ændring
const stableSrc = (h) => h.replace(/(<b data-tleft="[^"]*">)[^<]*/g, '$1').replace(/(data-tbar="[^"]*" style=")width:[\d.]+%/g, '$1').replace(/(id="(?:newsBar|n1Bar|inspBar)" style=")width:[\d.e-]+%/g, '$1');
// Alt, hvad forsidens opstilling afhænger af (skærmstørrelse, antal i bredden)
const fsig = () => [innerWidth, innerHeight, gcols(), isPhone()].join('|');
function patchGrid(m, html) {
  const og = document.getElementById('grid'); if (!og || ui.editing) return false;
  const tpl = document.createElement('div'); tpl.innerHTML = html;
  const ng = tpl.querySelector('#grid'); if (!ng) return false;
  // Resten af siden skal være uændret, og kortene de samme i samme rækkefølge
  const rest = (root) => { const c = root.cloneNode(true); const g = c.querySelector('#grid'); if (g) g.innerHTML = ''; return c.innerHTML; };
  if (m._rest === undefined || rest(tpl) !== m._rest) return false;
  const oc = [...og.children]; const nc = [...ng.children];
  if (oc.length !== nc.length || oc.some((c, i) => c.dataset.wid !== nc[i].dataset.wid)) return false;
  const changed = [];
  nc.forEach((c, i) => { const src = stableSrc(c.outerHTML); if (oc[i]._src === src) return; morph(oc[i], c); oc[i]._src = src; changed.push(oc[i]); });
  if (changed.length) { fitCards(changed); trimCards(changed); }
  return true;
}
// Sørg for at kort som kalenderen altid viser alt: først kompakt visning, derefter scroll inde i kortet (størrelsen ændres aldrig)
// Elementer i de valgte kort (eller i alle kort på forsiden)
const inCards = (cards, sel) => cards ? cards.flatMap((c) => [...c.querySelectorAll(sel)]) : [...document.querySelectorAll('#grid .w ' + sel)];
function fitCards(cards) {
  const grid = document.getElementById('grid'); if (!grid) return;
  const cell = parseFloat(getComputedStyle(grid).gridAutoRows) || 240;
  const gap = parseFloat(getComputedStyle(grid).rowGap) || 16;
  (cards ? cards.filter((c) => c.matches('.w[data-fit]')) : [...grid.querySelectorAll('.w[data-fit]')]).forEach((card) => {
    const base = +card.dataset.h || 1;
    card.style.setProperty('--h', base); card.classList.remove('compact', 'grown', 'scrolly', 'at-end');
    const over = () => card.scrollHeight > card.clientHeight + 2;
    if (!over()) return;
    card.classList.add('compact');
    if (!over()) return;
    // Størrelsen er brugerens valg: i stedet for at vokse kan man scrolle inde i kortet
    card.classList.add('scrolly');
    const edge = () => card.classList.toggle('at-end', card.scrollTop + card.clientHeight >= card.scrollHeight - 4);
    if (!card._edge) { card._edge = true; card.addEventListener('scroll', edge, { passive: true }); } edge();
  });
}
// Lister (nyheder, dage, favoritter) viser kun hele elementer – det sidste, der ikke kan være der, fjernes
// Forsiden ser ens ud på computer, iPad og iPhone: kortene lægges altid ud i "designstørrelse" (en kolonne = DESIGN_COL px)
// og skaleres derefter med zoom, så tekst, ikoner og afstande følger kortenes størrelse. Opstillingen er den samme som på computeren;
// kun på telefoner står kortene to og to.
const DESIGN_COL = 270;
function scaleGrid() {
  const wrap = document.querySelector('.gridwrap'); if (!wrap) return;
  const grid = document.getElementById('grid');
  wrap.style.zoom = ''; wrap.style.width = ''; if (grid) { grid.style.gridAutoRows = ''; grid.style.removeProperty('--cols'); }
  const W = wrap.getBoundingClientRect().width; if (!W) return;
  const phone = isPhone();
  const cols = phone ? 2 : gcols();
  if (grid) grid.style.setProperty('--cols', cols);
  // Store skærme: kortene må gerne skaleres op (op til 1,4×), så teksten er nem at læse på afstand. På højkant bruges smallere designkolonner.
  const portrait = window.innerHeight > window.innerWidth;
  const gap0 = 16; // Zoomen regnes ud fra mindst 5 kolonner: vælger man Store (4 i bredden), bliver kortene bredere – ikke skriften større
  const dc = phone ? cols : Math.max(cols, 5); const L = dc * (phone ? 200 : W < 900 ? 220 : portrait ? 180 : 240) + (dc - 1) * gap0;
  // Telefon: ingen zoom – Safari på iPhone skalerer ikke bredden med, så kortene løb ud over højre kant
  const k = phone ? 1 : Math.min(1.4, W / L);
  if (Math.abs(k - 1) > 0.01) { wrap.style.width = (W / k) + 'px'; wrap.style.zoom = k; }
  if (phone || !grid) return; // telefon: kvadratiske kort, man scroller
  // Rækkehøjden tilpasses skærmen: Store viser 2 rækker, Mellem 3 og Små 4 uden at scrolle
  const m = $('#main'); const cs = getComputedStyle(m);
  let above = 0; [...m.children].forEach((el) => { if (el === wrap || el.classList.contains('editpanel') || el.offsetParent === null) return; if (el.compareDocumentPosition(wrap) & Node.DOCUMENT_POSITION_FOLLOWING) above += el.getBoundingClientRect().height + (parseFloat(getComputedStyle(m).rowGap) || 0); });
  const avail = m.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - above;
  const gap = (parseFloat(getComputedStyle(grid).rowGap) || gap0) * k;
  // Høj skærm (fx iPad på højkant): flere rækker, så kortene beholder samme form som på en liggende skærm
  const base = { 3: 2, 4: 3, 5: 4 }[gcols()] || 3; const ratio = avail / W;
  const nrows = ratio > 0.85 ? Math.max(base, Math.round(base * ratio / 0.7)) : base;
  const row = (avail - (nrows - 1) * gap) / nrows;
  if (row > 90) grid.style.gridAutoRows = (row / k) + 'px';
  requestAnimationFrame(padBottom); watchMain();
}
// Sikring: det nederste kort skal altid kunne scrolles helt fri af nyhedsbjælken (nogle Android-browsere regner højden forkert med zoom)
// Ændrer pladsen til forsiden sig af andre grunde (bjælker, skærmtastatur …), regnes rækkerne om
let mainRO = null; let mainH = 0;
function watchMain() { const m = document.getElementById('main'); if (!m || mainRO || !window.ResizeObserver) return; mainRO = new ResizeObserver(() => { const h = m.clientHeight; if (Math.abs(h - mainH) > 2) { mainH = h; if (ui.page === 'forside' && !ui.editing) requestAnimationFrame(scaleGrid); } }); mainRO.observe(m); }
function padBottom() {
  const m = document.querySelector('.main'); if (!m) return; m.style.paddingBottom = ''; if (ehGroupOn()) return; // vægskærmen: dashboardet scroller inde i siden, ikke i hele hovedfeltet
  const ws = [...document.querySelectorAll('#grid .w')]; if (!ws.length) return;
  const mr = m.getBoundingClientRect(); const last = Math.max(...ws.map((w) => w.getBoundingClientRect().bottom));
  const contentBottom = mr.top - m.scrollTop + m.scrollHeight; const need = last + 24 - contentBottom;
  if (need > 0) m.style.paddingBottom = (parseFloat(getComputedStyle(m).paddingBottom) + need) + 'px';
}
// Logo-gitre (Sonos-favoritter) fylder pladsen: vælg det antal kolonner, der giver de største logoer, så alle kan være der.
// Er der for mange, bruges mindste størrelse, og resten fjernes af data-trim.
function fitLogos(cards) {
  inCards(cards, '.mlogos').forEach((g) => {
    g.style.display = ''; const n = g.children.length; if (!n) return;
    const gap = 8; const MIN = 46; const MAX = 150; const W = g.clientWidth; const H = g.clientHeight;
    if (H < MIN || W < MIN) { g.style.display = 'none'; return; } // ingen plads: ingen halve logoer
    let best = null;
    for (let c = 1; c <= n; c++) {
      const wfit = (W - gap * (c - 1)) / c; if (wfit < MIN) break;
      const need = Math.ceil(n / c); const fitRows = Math.max(1, Math.floor((H + gap) / (Math.min(wfit, MAX) + gap)));
      let rows = Math.min(need, fitRows); let sz = Math.min(wfit, MAX, (H - gap * (rows - 1)) / rows);
      // Kan en række mere være der med lidt mindre logoer (men stadig over mindstemålet)? Så vis flere.
      while (rows < need) { const s2 = Math.min(wfit, MAX, (H - gap * rows) / (rows + 1)); if (s2 < MIN) break; rows++; sz = s2; }
      const shown = Math.min(n, c * rows);
      if (!best || shown > best.shown || (shown === best.shown && sz > best.sz)) best = { c, sz, shown };
    }
    if (!best) { g.style.display = 'none'; return; }
    g.style.gridTemplateColumns = `repeat(${best.c}, ${Math.floor(best.sz)}px)`; g.style.gap = gap + 'px'; g.style.justifyContent = 'center';
  });
}
// Tekstkort (Dagens viden, Dagens vits): find den største skrift, hvor hele teksten kan være i kortet – også i 1×1
function fitText(cards) {
  inCards(cards, '[data-fit]').forEach((box) => {
    const HI = Math.min(44, (+box.dataset.fitmax || 40) / gridZoom()); let lo = 8; let hi = HI; const cut = [...box.querySelectorAll('b')]; const fits = () => box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1 && cut.every((b) => b.scrollWidth <= b.clientWidth + 1);
    const search = () => { lo = 8; hi = HI; for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2; box.style.fontSize = mid + 'px'; if (fits()) lo = mid; else hi = mid; } };
    box.classList.remove('dense'); search();
    // Bliver skriften for lille, droppes detaljelinjerne (data-dense), så det vigtigste kan læses
    if (lo < 13 && box.hasAttribute('data-dense')) { box.classList.add('dense'); search(); }
    box.style.fontSize = Math.floor(lo * 2) / 2 + 'px';
  });
}
// Musik-siden: alle favoritter skal kunne ses uden at scrolle – vælg den største flisestørrelse, hvor alle grupper kan være der
function fitMusicFavs() {
  const box = document.querySelector('.music>.mfavs .mfavsecs'); if (!box) return;
  const secs = [...box.querySelectorAll('.mgrp-sec')]; if (!secs.length) return;
  box.style.overflowY = 'hidden'; const W = box.clientWidth; const H = box.clientHeight; if (!W || !H) return;
  const gap = 10; const secGap = 12; const headH = 26;
  const ns = secs.map((sc) => sc.querySelectorAll('.mlogo').length);
  let best = 0;
  for (let sz = 170; sz >= 76; sz -= 2) {
    const cols = Math.max(1, Math.floor((W + gap) / (sz + gap)));
    const tot = ns.reduce((a, n) => a + headH + Math.ceil(n / cols) * (sz + gap) - gap, 0) + (secs.length - 1) * secGap;
    if (tot <= H) { best = sz; break; }
  }
  // Kan de ikke være der i en læsbar størrelse, ruller favoritterne i stedet (med fingeren)
  if (!best) { best = 96; box.style.setProperty('overflow-y', 'auto', 'important'); box.style.touchAction = 'pan-y'; box.style.overscrollBehavior = 'contain'; }
  box.style.setProperty('--fs', best + 'px');
}
// Knapper i kortene: teksten må aldrig gå ud over knappens kant – skriften gøres mindre, til den passer
function fitButtons(cards) {
  inCards(cards, 'button').forEach((b) => {
    // Kun egentlige knapper med en kort tekst – ikke store klikbare kort-områder
    if (!b.clientWidth || b.querySelector('img, div, ul, ol, section') || !(b.children.length <= 1 || b.matches('.tm-any, .ly-big, .pill, .chip, .btn'))) return;
    b.style.fontSize = ''; let fs = parseFloat(getComputedStyle(b).fontSize) || 14; let guard = 14;
    while (guard-- > 0 && fs > 9 && (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 2)) { fs -= 1; b.style.fontSize = fs + 'px'; }
  });
}
// Loft over skriftstørrelsen i kortene (målt som den ser ud på skærmen, inkl. zoom): almindelig tekst maks. 24 px, store tal maks. 96 px
function capFonts(cards) {
  if (ui.editing) return; // i Tilpas forside er det spild af tid
  const k = gridZoom(); const todo = [];
  inCards(cards, '*').forEach((el) => {
    if (el.closest('[data-fit],[data-nocap]') || el.matches('svg, svg *, img, canvas')) return;
    let txt = ''; for (const n of el.childNodes) if (n.nodeType === 3) txt += n.textContent; txt = txt.trim(); if (!txt) return;
    const num = txt.length <= 10 && /\d/.test(txt);
    const cap = (num ? 96 : 24) / k; const fs = parseFloat(getComputedStyle(el).fontSize) || 0;
    if (fs > cap + 0.5) todo.push([el, cap]);
  });
  todo.forEach(([el, cap]) => { el.style.fontSize = cap + 'px'; });
}
function trimCards(cards) {
  capFonts(cards); fitLogos(cards); fitText(cards); requestAnimationFrame(() => fitButtons(cards));
  inCards(cards, '[data-trim]').forEach((list) => {
    // Hurtigt: mål alle linjer én gang og fjern dem, der ikke kan ses, i ét hug (før: én måling pr. linje – meget langsomt med mange kort)
    if (list.children.length > 1 && list.scrollHeight > list.clientHeight + 1) {
      const lb = list.getBoundingClientRect().bottom + 1; const kids = [...list.children];
      const cut = kids.findIndex((c, i) => i > 0 && c.getBoundingClientRect().bottom > lb);
      if (cut > 0) kids.slice(cut).forEach((c) => c.remove());
      // En dags-overskrift må ikke stå alene nederst
      while (list.lastElementChild && list.lastElementChild.classList.contains('tl-day') && list.children.length > 1) list.lastElementChild.remove();
    }
    let guard = 8;
    while (guard-- > 0 && list.children.length > 1 && list.scrollHeight > list.clientHeight + 1) list.lastElementChild.remove();
    const cols = +list.dataset.cols || 1; while (cols > 1 && list.children.length > cols && list.children.length % cols) list.lastElementChild.remove(); // kun hele rækker
    while (list.lastElementChild && list.lastElementChild.classList.contains('fb-sub')) list.lastElementChild.remove(); // ingen overskrift uden kampe under
  });
  // Stilling: er der ikke plads til hele klubnavnet, bruges forkortelsen (aldrig halve navne)
  (cards ? inCards(cards, '.st-wrap') : [...document.querySelectorAll('#grid .st-wrap')]).forEach((wrap) => { const bs = [...wrap.querySelectorAll('.st-tm b')]; if (bs.some((b) => b.scrollWidth > b.clientWidth + 1)) bs.forEach((b) => { if (b.dataset.abbr) b.textContent = b.dataset.abbr; }); }); // samme slags navn i hele tabellen
  // Lister, der må fylde resten af kortet: fjern de sidste, til hele kortet kan ses
  inCards(cards, '[data-trimcard]').forEach((list) => {
    const card = list.closest('.w'); let guard = 8;
    const bottom = () => card.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(card).paddingBottom) || 0) + 1;
    { const b0 = bottom(); const kids = [...list.children]; const cut = kids.findIndex((c) => c.getBoundingClientRect().bottom > b0); if (cut >= 0) kids.slice(cut).forEach((c) => c.remove()); }
    while (guard-- > 0 && list.children.length && (card.scrollHeight > card.clientHeight + 1 || list.lastElementChild.getBoundingClientRect().bottom > bottom())) list.lastElementChild.remove();
    if (list.children.length && list.lastElementChild.classList.contains('nx-lbl')) list.lastElementChild.remove();
    if (!list.children.length) list.remove();
  });
}
let fitTimer = null;
let wasPhone = isPhone();
window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => { const p = isPhone(); if (p !== wasPhone) { wasPhone = p; renderAll(); } else if (ui.page === 'forside') { $('#main')._rest = null; renderMain(); } else if (ui.page === 'musik') fitMusicFavs(); }, 150); });
// Opdater kun hvis brugeren ikke er i gang med at skrive eller trække
function softRender() {
  if (ui.page === 'indstillinger' || drag || ui.noteDrag) return;
  const ae = document.activeElement; if (ae && ae.closest && ae.closest('#main') && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; // man skriver
  // Mange data kommer ind lige efter hinanden: saml dem til én opdatering (især i Tilpas forside, hvor det ellers hakker)
  clearTimeout(softT); softT = setTimeout(softGo, ui.editing ? 700 : 60);
}
// Mens man ruller eller har fingeren på skærmen, ventes der med at tegne om – ellers stopper rulningen (fx i Musik-favoritterne)
let softT = null; let SCROLL_AT = 0; let PTR_DOWN = false; let PTR_AT = 0;
function softGo() { if ((PTR_DOWN && Date.now() - PTR_AT < 5000) || Date.now() - SCROLL_AT < 900) { softT = setTimeout(softGo, 400); return; } renderMain(); }
document.addEventListener('scroll', () => { SCROLL_AT = Date.now(); }, { capture: true, passive: true });
document.addEventListener('pointerdown', () => { PTR_DOWN = true; PTR_AT = Date.now(); }, { capture: true, passive: true });
['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, () => { PTR_DOWN = false; }, { capture: true, passive: true }));
function renderAll() { applyTheme(); renderNav(); renderHeader(); renderMain(false); renderFooter(); }

/* ---------- Data ---------- */
async function loadWeather() {
  await Promise.all(settings.places.map(async (p) => {
    try { D.wx[p.id] = await W.getForecast(p.lat, p.lon, settings.weather.model); D.wxErr[p.id] = null; }
    catch (e) { D.wxErr[p.id] = 'Kunne ikke hente vejret: ' + e.message; }
  }));
  D.weather = D.wx[home().id] || null; D.weatherErr = D.wxErr[home().id] || null;
  applyTheme(); renderHeader(); renderNav(); softRender();
}
async function loadCompare() {
  D.compare = await Promise.all(W.MODELS.filter((m) => m.id !== 'best_match').map(async (m) => {
    try { const p = placeById(ui.wPlace); return { id: m.id, name: m.name, d: await W.getForecast(p.lat, p.lon, m.id) }; }
    catch (e) { return { id: m.id, name: m.name, err: e.message }; }
  }));
  softRender();
}
async function loadNews() {
  if (!hasProxy() && !settings.news.publicProxyForTest) { D.news = null; renderFooter(); return; }
  try { D.news = await N.getNews(); } catch (e) { D.news = { items: [], errors: [{ source: 'Nyheder', msg: e.message }] }; }
  renderFooter(); softRender();
}
async function loadCal() {
  if (!svcUsed('kalender')) return;
  try { D.cal = await C.getEvents(); } catch (e) { D.cal = { events: [], errors: [{ cal: 'Kalender', msg: e.message }] }; }
  mergeHS(); mergeTS(); mergeAula(); mergeDbu();
  softRender();
}
// Holdsport-aktiviteter lægges ind i kalenderen (træning, kampe) – med farven for den person, de hører til
function mergeHS() {
  if (!D.cal) return;
  const other = (D.cal.events || []).filter((e) => !e.hs);
  if (!svcUsed('holdsport') || (settings.holdsport || {}).inCal === false || !HS.state.items) { D.cal = { ...D.cal, events: other }; return; }
  // Har man meldt afbud, vises aktiviteten ikke i kalenderen
  const hs = HS.state.items.filter((x) => x.start && hsStatus(x) !== 2).map((x) => { const m = memberOf(HS.memberOf(x.pid));
    const st = hsStatus(x); const pre = st === 0 && x.actions.length ? '❗ ' : st === 1 || st === 4 ? '✓ ' : st === 2 ? '✕ ' : st === 3 ? '? ' : '';
    return { title: pre + (x.name || x.type || 'Holdsport'), hsKey: x.key, start: x.start, end: x.end && x.end > x.start ? x.end : new Date(x.start.getTime() + 90 * 60000), allDay: false, location: x.place, notes: x.comment, cal: 'hs', color: (m && m.color) || x.color || '#0EA5E9', who: m ? m.name : x.who, hs: true, hsMember: m ? m.id : '' }; });
  D.cal = { ...D.cal, events: other.concat(hs).sort((a, b) => a.start - b.start) };
}
/* ---------- KampKlar (DBU) ---------- */
/* ---------- Dagens vits: fra vitser-jokes.dk via workeren – én om dagen, kategorien skifter dag for dag ---------- */
const VITS_C = { sjov: ['😂', 'Sjove', '#F59E0B'], sod: ['🥰', 'Søde', '#EC4899'], far: ['🙄', 'Far-jokes', '#0EA5E9'], sort: ['🖤', 'Sorte', '#475569'], fraek: ['😏', 'Frække', '#E11D48'], klam: ['🤢', 'Klamme', '#65A30D'] };
const VITS_ADULT = ['sort', 'fraek', 'klam']; // vises aldrig for børnene
const VITS = {};
// Valgte kategorier – pr. person, når profilen har sine egne (ellers familiens fælles valg)
const vitsOff = (who) => { const v = settings.vits || {}; const by = v.offBy || {}; return who && by[who] ? by[who] : v.off || []; };
function vitsCats() { const off = vitsOff(settings.me); const kid = !!myAccess(); return Object.keys(VITS_C).filter((k) => !off.includes(k) && !(kid && VITS_ADULT.includes(k))); }
// Tilfældige vitser: hver gang skærmen starter (og ved › ) trækkes en ny – ‹ går tilbage i dem, man har set
function vitsNew(cats) { const c = cats[Math.floor(Math.random() * cats.length)]; return { cat: c, r: Math.floor(Math.random() * 100000) }; }
function wVits(size, h = 1, wd = 1) {
  const cats = vitsCats(); const nav = `<span class="vd-nav"><button data-act="vitsStep" data-dir="-1" aria-label="Forrige">‹</button><button data-act="vitsStep" data-dir="1" aria-label="Ny vits">›</button></span>`;
  const head = cardHead('Dagens vits', cats.length ? nav : '');
  if (!cats.length) return head + '<div class="empty">Vælg kategorier under Indstillinger → Dagens vits.</div>';
  if (!hasProxy()) return head + '<div class="empty">Kræver forbindelsen.</div>';
  if (!ui.vitsHist || !ui.vitsHist.length) { ui.vitsHist = [vitsNew(cats)]; ui.vitsPos = 0; }
  let cur = ui.vitsHist[ui.vitsPos]; if (!cats.includes(cur.cat)) { cur = vitsNew(cats); ui.vitsHist.push(cur); ui.vitsPos = ui.vitsHist.length - 1; }
  const day = isoDay(new Date()); const cat = cur.cat; const key = `${cat}|${cur.r}`; const st = VITS[key];
  if (!st) { VITS[key] = { busy: true }; workerFetch(`/vits?cat=${cat}&r=${cur.r}&day=${day}`).then((r) => r.json()).then((j) => { VITS[key] = j.error ? { err: j.error } : { data: j }; }).catch(() => { VITS[key] = { err: 'Kunne ikke hente vitsen' }; }).finally(() => { if (ui.page === 'forside') softRender(); }); }
  const C = VITS_C[cat]; const D = st && st.data;
  const chip = `<span class="vd-cat" style="--vc:${C[2]}">${C[0]} ${esc(C[1])}</span>`;
  if (!D) return head + `<div class="vt" style="--vc:${C[2]}">${chip}<div class="empty">${esc((st && st.err) || 'Henter …')}</div></div>`;
  const L = D.lines || []; const hide = L.length >= 2 && ui.vitsShow !== key; const body = hide ? L.slice(0, -1) : L;
  return head + `<div class="vt k-${shapeKind(wd, h)}" data-fit style="--vc:${C[2]}">${chip}<div class="vt-x">${body.map((l, i) => `<p${!hide && i === L.length - 1 && L.length >= 2 ? ' class="vt-p"' : ''}>${esc(l)}</p>`).join('')}</div>
    ${hide ? `<button class="vd-a" data-act="vitsShow" data-k="${esc(key)}">Vis pointen</button>` : ''}<a class="vt-src ext" href="${esc(D.link)}" target="_blank" rel="noopener">${esc(D.source || 'vitser-jokes.dk')}</a></div>`;
}
function vitsSettings() {
  if (ui.vitsWho === undefined) ui.vitsWho = settings.me || '';
  const who = ui.vitsWho; const own = who && ((settings.vits || {}).offBy || {})[who];
  const off = vitsOff(who);
  const owners = [{ id: '', name: 'Fælles', color: '#64748B' }, ...members()];
  return `<section class="card"><div class="sechead2"><b>Dagens vits</b><span class="small muted">vitser-jokes.dk</span></div>
    <div class="ph-who">${owners.map((o) => `<button class="ph-wb${o.id === who ? ' on' : ''}" data-act="vitsWho" data-v="${esc(o.id)}" style="--c:${esc(o.color)}" aria-pressed="${o.id === who}"><i>${esc(o.name.slice(0, 1))}</i>${esc(o.name)}</button>`).join('')}</div>
    ${who && !own ? '<div class="small muted">Følger familiens valg – ændr nedenfor for at give ' + esc((memberOf(who) || {}).name || '') + ' sine egne.</div>' : ''}${who && own ? `<div class="row"><button class="btn line" data-act="vitsReset">Brug familiens valg igen</button></div>` : ''}
    ${Object.entries(VITS_C).map(([k, [ic, l, c]]) => { const on = !off.includes(k); return `<button class="svc2-r${on ? ' on' : ''}" data-act="vitsCat" data-k="${k}" role="switch" aria-checked="${on}" style="--tc:${c}"><i class="tab-ic">${ic}</i><b>${esc(l)}${VITS_ADULT.includes(k) ? ' <small class="muted">(ikke for børn)</small>' : ''}</b><span class="tgl" aria-hidden="true"><i></i></span></button>`; }).join('')}</section>`;
}
const VIDHIST = { key: '', data: null };
/* ---------- Dagens viden: en lille bid viden eller et godt spørgsmål at snakke om – én om dagen (swipe for flere) ---------- */
function wViden(size, h = 1, wd = 1) {
  if (ui.vidOff && Date.now() - (ui.vidAt || 0) > 10 * 60000) ui.vidOff = 0; // tilbage til dagens efter 10 min
  // Hver anden dag åbner kortet med "Denne dag i historien" (dansk Wikipedia); swipe videre til den almindelige viden
  const dn = Math.floor((startOfDay(new Date()) - new Date(2026, 0, 1)) / 86400000); const td = new Date(); const hk = `${td.getMonth() + 1}-${td.getDate()}`;
  if (hasProxy() && VIDHIST.key !== hk) { VIDHIST.key = hk; VIDHIST.data = null; workerFetch(`/historie?md=${hk}`).then((r) => r.json()).then((j) => { VIDHIST.data = j.error ? null : j; }).catch(() => {}).finally(() => { if (ui.page === 'forside') softRender(); }); }
  const histDay = dn % 2 === 0 && VIDHIST.data;
  if (histDay && !(ui.vidOff || 0)) { const H = VIDHIST.data; const C = VD.CATS.hist;
    return cardHead('Dagens viden', `<span class="vd-nav"><button data-act="wStep" data-scope="vid" data-dir="-1" aria-label="Forrige">‹</button><button data-act="wStep" data-scope="vid" data-dir="1" aria-label="Næste">›</button></span>`)
      + `<div class="vd k-${shapeKind(wd, h)}" data-fit style="--vc:${C[2]}"><span class="vd-cat">📜 Denne dag i historien</span><b class="vd-t">${esc(`${H.day}. ${H.month} ${H.year}`)}</b><p class="vd-x">${esc(H.text)}</p><a class="vt-src ext" href="${esc(H.link)}" target="_blank" rel="noopener">Wikipedia</a></div>`; }
  const P = VD.pick((ui.vidOff || 0) - (histDay ? 1 : 0)); const v = P.item; const i = P.key; const C = VD.CATS[v.c] || ['💡', 'Viden', '#6366F1'];
  const kind = shapeKind(wd, h);
  const nav = `<span class="vd-nav"><button data-act="wStep" data-scope="vid" data-dir="-1" aria-label="Forrige">‹</button><button data-act="wStep" data-scope="vid" data-dir="1" aria-label="Næste">›</button></span>`;
  const head = cardHead(ui.vidOff ? 'Viden' : 'Dagens viden', nav);
  if (v.ask) { const open = v.a && ui.vidAns === i;
    return head + `<div class="vd ask k-${kind}" data-fit style="--vc:${C[2]}"><span class="vd-cat">${C[0]} ${esc(C[1])}</span><b class="vd-ask">${esc(v.t)}</b>${v.a ? `<button class="vd-a${open ? ' open' : ''}" data-act="vidAns" data-i="${esc(i)}">${open ? esc(v.a) : 'Vis svar'}</button>` : ''}</div>`; }
  return head + `<div class="vd k-${kind}" data-fit style="--vc:${C[2]}"><span class="vd-cat">${C[0]} ${esc(C[1])}</span><b class="vd-t">${esc(v.t)}</b><p class="vd-x">${esc(v.x)}</p></div>`;
}
/* ---------- Vand ---------- */
const VAC = '#0EA5E9';
function loadVand(force = false) { if (!svcUsed('vand') || !hasProxy()) return; VA.load(force).then((ch) => { if (ch) { bellRefresh(); if (['stroem', 'forside', 'indstillinger'].includes(ui.page)) softRender(); } }); }
const lTxt = (l) => (l == null ? '–' : l >= 1000 ? (l / 1000).toLocaleString('da-DK', { maximumFractionDigits: 2 }) + ' m³' : Math.round(l).toLocaleString('da-DK') + ' L');
// Søjler med tal over (når der er plads: højst 16 søjler) – m³ fra 1.000 L, ellers liter
const lShort = (l) => (l >= 1000 ? (l / 1000).toLocaleString('da-DK', { maximumFractionDigits: l >= 10000 ? 0 : 1 }) + ' m³' : Math.round(l) + ' L');
function vandBars(rows, lab, cls) { const mx = Math.max(1, ...rows.map((r) => r.l)); const vals = rows.length <= 16;
  return `<div class="va-bars ${cls || ''}${vals ? ' vals' : ''}">${rows.map((r, i) => `<span title="${esc(lab(r, i))}: ${esc(lTxt(r.l))}">${vals ? `<em>${esc(lShort(r.l))}</em>` : ''}<i style="height:${Math.max(1, Math.round((r.l / mx) * (vals ? 82 : 100)))}%"></i>${lab(r, i, true) ? `<small>${esc(lab(r, i, true))}</small>` : ''}</span>`).join('')}</div>`; }
function wVand() {
  if (VA.state.connected === null) { loadVand(); return cardHead('Vand') + '<div class="empty">Henter …</div>'; }
  if (!VA.state.connected) return cardHead('Vand') + `<button class="empty mdmsg" data-act="setTabGo" data-tab="vand">Forbind vandmåleren under Indstillinger ›</button>`;
  const t = new Date(); const y = addDays(t, -1); const D = VA.state.data;
  const leak = VA.nightLeak();
  const last24 = D ? D.hourly.filter((r) => r.t > new Date(Date.now() - 24 * 3600000)) : [];
  if (D && !D.daily.length && D.years.length) { const Yn = t.getFullYear(); const done = D.years.filter((r) => r.y < Yn || r.l > 0); const last = done[done.length - 1];
    return cardHead('Vand') + `<button class="va-w" data-act="vaOpen"><span class="va-k"><span><b>${esc(lTxt(last ? last.l : null))}</b><small>i ${last ? last.y : ''}</small></span>${last ? `<span><b>${Math.round(last.l / 365)} L</b><small>pr. dag</small></span>` : ''}</span>${vandBars(done.slice(-8), (r, i, short) => String(r.y), 'w')}</button>`; }
  if (D && !D.daily.length && D.periods.length) { const P = D.periods; const last = P[P.length - 1];
    return cardHead('Vand') + `<button class="va-w" data-act="vaOpen"><span class="va-k"><span><b>${esc(lTxt(last.l))}</b><small>seneste ${D.step === 'month' ? 'måned' : 'periode'}</small></span></span>${vandBars(P.slice(-12), (r, i, short) => (short ? '' : r.t.toLocaleDateString('da-DK')), 'w')}</button>`; }
  return cardHead('Vand', `<span class="small muted">${D && D.at ? hhmm(new Date(D.at)) : ''}</span>`) + `<button class="va-w" data-act="vaOpen">
    <span class="va-k"><span><b>${esc(lTxt(VA.dayLiters(t)))}</b><small>i dag</small></span><span><b>${esc(lTxt(VA.dayLiters(y)))}</b><small>i går</small></span></span>
    ${last24.length ? vandBars(last24, (r, i, short) => (short ? (r.t.getHours() % 6 === 0 ? String(r.t.getHours()).padStart(2, '0') : '') : `kl. ${hhmm(r.t)}`), 'w') : ''}
    ${leak ? '<span class="va-leak">⚠️ Vandet har løbet hele natten</span>' : ''}${VA.state.err ? `<span class="va-leak">${esc(VA.state.err)}</span>` : ''}</button>`;
}
function vandBody() {
  const top = '';
  if (VA.state.connected === null) { loadVand(); return top + '<section class="card"><div class="empty">Henter …</div></section>'; }
  if (!VA.state.connected) return top + `<section class="card"><div class="empty">Vandmåleren er ikke forbundet. <button class="btn primary" data-act="setTabGo" data-tab="vand">Forbind under Indstillinger</button></div></section>`;
  const D = VA.state.data; if (!D) return top + `<section class="card"><div class="empty">${esc(VA.state.err || 'Henter …')}</div></section>`;
  const t = new Date(); const leak = VA.nightLeak();
  if (!D.daily.length && D.years.length) { const Yn = t.getFullYear(); const done = D.years.filter((r) => r.y < Yn || r.l > 0); const last = done[done.length - 1]; const prev = done[done.length - 2];
    const avg = done.length ? done.reduce((a, r) => a + r.l, 0) / done.length : null; const cur = D.years.find((r) => r.y === Yn);
    const kpi = (v, l) => `<span><b>${esc(v)}</b><small>${esc(l)}</small></span>`;
    const pct = last && prev && prev.l ? Math.round(((last.l - prev.l) / prev.l) * 100) : null;
    return `<div class="va-page"><section class="card"><div class="tp-kpis">${last ? kpi(lTxt(last.l), 'i ' + last.y) : ''}${prev ? kpi(lTxt(prev.l), 'i ' + prev.y) : ''}${pct !== null ? kpi((pct > 0 ? '+' : '') + pct + ' %', 'i forhold til året før') : ''}${avg ? kpi(lTxt(avg), `snit pr. år (${done.length} år)`) : ''}${last ? kpi(Math.round(last.l / 365) + ' L', 'pr. dag i ' + last.y) : ''}</div>
      ${cur && !cur.l ? `<div class="small muted">${Yn} aflæses af vandværket ved årsskiftet.</div>` : ''}${VA.state.err ? `<div class="small err">${esc(VA.state.err)}</div>` : ''}</section>
      <section class="card"><div class="tp-h"><b>År for år</b><small>${esc(D.utility || '')}</small></div>${vandBars(done, (r, i, short) => String(r.y), 'd')}</section></div>`; }
  if (!D.daily.length && D.periods.length) { const P = D.periods; const last = P[P.length - 1]; const yr = P.filter((r) => r.t.getFullYear() === t.getFullYear()).reduce((a, r) => a + r.l, 0);
    const lab = (r) => (D.step === 'month' ? `${MONTHS[r.t.getMonth()].slice(0, 3)} ${String(r.t.getFullYear()).slice(2)}` : `${r.t.getDate()}/${r.t.getMonth() + 1}-${String(r.t.getFullYear()).slice(2)}`);
    return `<div class="va-page"><section class="card"><div class="tp-kpis"><span><b>${esc(lTxt(last.l))}</b><small>seneste ${D.step === 'month' ? 'måned' : 'periode'} (${esc(lab(last))})</small></span><span><b>${esc(lTxt(yr))}</b><small>i år</small></span></div>${VA.state.err ? `<div class="small err">${esc(VA.state.err)}</div>` : ''}</section>
      <section class="card"><div class="tp-h"><b>${D.step === 'month' ? 'Måned for måned' : 'Pr. aflæsning'}</b><small>${esc(D.utility || '')}</small></div>${vandBars(P, (r, i, short) => lab(r), 'd')}</section></div>`; }
  if (!D.daily.length) return top + `<section class="card"><div class="empty">${esc(VA.state.err || 'Portalen viser ikke noget forbrug, easyHome kan læse.')}</div></section>`;
  const d30 = D.daily.filter((r) => r.t > addDays(t, -31)); const avg = d30.length ? d30.reduce((a, r) => a + r.l, 0) / d30.length : null;
  const wk = (off) => D.daily.filter((r) => r.t > addDays(t, -7 * (off + 1)) && r.t <= addDays(t, -7 * off)).reduce((a, r) => a + r.l, 0);
  const kpi = (v, l) => `<span><b>${esc(v)}</b><small>${esc(l)}</small></span>`;
  const h48 = D.hourly.filter((r) => r.t > new Date(Date.now() - 36 * 3600000));
  return top + `<div class="va-page">
    <section class="card"><div class="tp-kpis">${kpi(lTxt(VA.dayLiters(t)), 'i dag')}${kpi(lTxt(VA.dayLiters(addDays(t, -1))), 'i går')}${kpi(lTxt(avg), 'snit pr. dag (30 dage)')}${kpi(lTxt(wk(0)), 'seneste 7 dage')}${kpi(lTxt(wk(1)), 'ugen før')}</div>
      ${leak ? `<div class="va-alert">⚠️ Vandet har løbet hver time i nat (mindst ${Math.round(leak)} L i timen). Tjek toiletter og haner for løbende vand.</div>` : ''}${VA.state.err ? `<div class="small err">${esc(VA.state.err)}</div>` : ''}</section>
    <section class="card"><div class="tp-h"><b>Time for time</b><small>seneste døgn</small></div>${vandBars(h48, (r, i, short) => (short ? (r.t.getHours() % 3 === 0 ? String(r.t.getHours()).padStart(2, '0') : '') : `${r.t.getDate()}/${r.t.getMonth() + 1} kl. ${hhmm(r.t)}`), 'h')}</section>
    <section class="card"><div class="tp-h"><b>Dag for dag</b><small>seneste 30 dage</small></div>${vandBars(d30, (r, i, short) => (short ? (r.t.getDay() === 1 ? `${r.t.getDate()}/${r.t.getMonth() + 1}` : '') : `${cap(DAYS[r.t.getDay()])} ${r.t.getDate()}/${r.t.getMonth() + 1}`), 'd')}</section></div>`;
}
function vandSettings() {
  const c = VA.state.connected; if (c === null && hasProxy()) loadVand();
  const D = VA.state.data || {};
  const STEP = { hour: 'time for time', day: 'dag for dag', month: 'måned for måned', period: 'pr. aflæsning', year: 'år for år (vandværket aflæser én gang om året)' };
  if (c) return `<section class="card"><div class="sechead2"><b>Forbundet ✓</b><button class="btn line" data-act="vaDisconnect">Afbryd</button></div>
    <div class="small muted">${esc([D.utility, D.address].filter(Boolean).join(' · ') || D.username || '')}</div>
    <div class="small">${D.step ? `Forbrug ${STEP[D.step] || ''}${D.source ? ' · fra ' + esc(D.source) : ''}` : VA.state.err ? `<span class="err">${esc(VA.state.err)}</span>` : D.at ? 'Fandt intet forbrug i portalen' : 'Henter …'}</div>
    ${D.probe || D.menu ? `<details class="fold"><summary>Det viser portalen</summary><div class="small muted">${D.menu && D.menu.length ? 'Menu: ' + esc(D.menu.join(' · ')) : ''}</div>${D.probe ? `<pre class="va-probe">${esc(JSON.stringify(D.probe, null, 1)).slice(0, 6000)}</pre>` : ''}</details>` : ''}
    <div class="row"><button class="btn line" data-act="vaRefresh">Hent igen</button></div></section>`;
  return `<section class="card"><b>Login · Forsyning Online</b>
    <div class="form"><label class="f">Brugernavn<input type="text" id="vaUser" autocomplete="username" autocapitalize="off" spellcheck="false"></label><label class="f">Adgangskode<input type="password" id="vaPass" autocomplete="current-password"></label></div>
    <div class="row"><button class="btn primary" data-act="vaConnect">Forbind</button></div>${ui.vaMsg ? `<div class="small ${ui.vaMsg.err ? 'err' : 'muted'}">${esc(ui.vaMsg.text)}</div>` : ''}</section>`;
}
/* ---------- Lys: WiZ-lamper (lys.js) ----------
   Skærmen med easyHome-appen styrer lamperne direkte på jeres net; andre skærme sender kommandoer via serveren.
   Navne og rum vælges under Indstillinger → Lys og deles mellem skærmene (efter lampens MAC). */
const LYN = () => (settings.lys || {}).names || {};
const lyName = (l) => (LYN()[l.mac] || {}).name || 'Lampe ' + l.mac.slice(-4).toUpperCase();
const lyRoomOf = (l) => ((LYN()[l.mac] || {}).room || '').trim() || 'Uden rum';
function lyRooms() {
  const m = new Map(); LY.list().forEach((l) => { const r = lyRoomOf(l); if (!m.has(r)) m.set(r, []); m.get(r).push(l); });
  // Rækkefølgen vælges under Indstillinger → Lys → Rækkefølge (rum, der ikke er sat, kommer bagefter i alfabetisk orden)
  const ord = (settings.lys || {}).roomOrder || []; const pos = (n) => { const i = ord.indexOf(n); return i < 0 ? 999 : i; };
  return [...m.entries()].map(([name, lamps]) => ({ name, lamps: lamps.sort((a, b) => lyName(a).localeCompare(lyName(b), 'da')) }))
    .sort((a, b) => pos(a.name) - pos(b.name) || (a.name === 'Uden rum') - (b.name === 'Uden rum') || a.name.localeCompare(b.name, 'da'));
}
const lyTempCol = (t) => (t <= 2400 ? '#FFAA55' : t <= 3000 ? '#FFC57A' : t <= 4200 ? '#FFE4BC' : '#E4EEFF');
const lyCol = (l) => (!l.on ? '' : l.rgb ? `rgb(${l.rgb.join(',')})` : l.temp ? lyTempCol(l.temp) : '#FFD27A');
const lyGone = (l) => !l.seen || Date.now() - l.seen > 75000; // ingen svar i godt et minut: lampen er taget ud af stikket eller slukket på kontakten
const LY_WHITE = [[2200, 'Hygge'], [2700, 'Varm'], [4000, 'Neutral'], [6500, 'Dagslys']];
const LY_COLS = [['#FF3B30', 'Rød'], ['#FF8A00', 'Orange'], ['#FFD000', 'Gul'], ['#34C759', 'Grøn'], ['#00C7D9', 'Turkis'], ['#2F6BFF', 'Blå'], ['#8E44FF', 'Lilla'], ['#FF3EA5', 'Pink']];
const lyMacs = (key) => (key.startsWith('sel:') ? [...new Set(key.slice(4).split('|').flatMap((k) => lyMacs(k)))] : key.startsWith('room:') ? (lyRooms().find((r) => 'room:' + r.name === key) || { lamps: [] }).lamps.map((l) => l.mac) : key === 'all' ? LY.list().map((l) => l.mac) : [key]);
function lyEmpty() {
  if (LY.state.searching) return 'Søger efter lamper …';
  if (LY.isHub()) return 'Ingen lamper fundet <button class="btn line" data-act="lySearch">Søg igen</button>';
  if (!hasProxy()) return 'Kræver forbindelsen til serveren';
  return LY.state.loaded ? 'Ingen lamper endnu' : 'Henter …';
}
// Laveste hvide farvetemperatur pr. lampe: lampens type giver et gæt, og svarer lampen med en højere temperatur end den fik besked på, huskes det (fx WiZ LED-strips: 2700 K)
const lyTmin = (m) => { const l = LY.state.lamps[m] || {}; return Math.min(2700, Math.max(l.tmin || 2200, ((settings.lyTmin || {})[m]) || 0)); }; // aldrig over 2700 K – alle WiZ-lamper kan mindst gå ned til Varm
// Hygge på farvelamper, der ikke kan gå så lavt i hvidt: vises som en varm orange farve i stedet
// Lamper med varmt hvidt LED (fx WiZ LED-strips) blandes med lidt rød/orange – så bliver det lige så varmt og blødt som Hygge på pærerne
const LY_HYG = [255, 110, 10];
const LY_HYGP = (dim) => ({ state: true, r: LY_HYG[0], g: LY_HYG[1], b: LY_HYG[2], w: 255, c: 0, dimming: dim || 100 });
const lyHygRgb = (l) => !!l && !!l.rgb && Math.abs(l.rgb[0] - LY_HYG[0]) < 8 && Math.abs(l.rgb[1] - LY_HYG[1]) < 12 && Math.abs(l.rgb[2] - LY_HYG[2]) < 12;
// Skydernes viste position (værdi 10–100 → 0–100 %)
const lyPos = (d) => Math.max(0, Math.min(100, ((+d || 10) - 10) / 90 * 100));
// Skyderne tegnes som almindelige felter (selve skyderen er usynlig ovenpå) – den indbyggede, farvede skyder gav sorte prikker på vægskærmen
document.addEventListener('input', (e) => { const t = e.target; if (t && t.dataset && t.dataset.lydim !== undefined) { const l = t.closest('label'); if (l) l.style.setProperty('--v', lyPos(t.value) + '%'); } }, true);
// Den lodrette skyder på Lys-siden styres med egne berøringer (den indbyggede lodrette skyder virkede ikke på skærmen – stod fast på samme værdi)
(() => {
  let st = null;
  const val = (e) => { const r = st.el.getBoundingClientRect(); const f = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); return Math.round((10 + f * 90) / 5) * 5; };
  const show = (v) => { st.v = v; st.el.style.setProperty('--v', lyPos(v) + '%'); const b = st.el.querySelector('.ly-dimv b'); if (b) b.textContent = v + ' %'; };
  document.addEventListener('pointerdown', (e) => { const el = e.target.closest && e.target.closest('.lyx-c .ly-dim'); if (!el) return; const inp = el.querySelector('input[data-lydim]'); if (!inp) return; e.preventDefault(); st = { el, key: inp.dataset.lydim, v: +inp.value }; try { el.setPointerCapture(e.pointerId); } catch (x) { /* */ } show(val(e)); }, true);
  document.addEventListener('pointermove', (e) => { if (st) { e.preventDefault(); show(val(e)); } }, { capture: true, passive: false });
  const end = () => { if (!st) return; const { key, v } = st; st = null; lyDo(lyMacs(key).filter((m) => (LY.state.lamps[m] || {}).dimm !== false), { state: true, dimming: v }); };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
})();
// Farvehjul: farvetone 0–359 → rgb (fuld mætning) og tilbage
const lyHueRgb = (h) => { const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1)))); }; return [f(5), f(3), f(1)]; };
const lyHue = (c) => { const [r, g, b] = c.map((x) => x / 255); const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (!d) return 0; let h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return h < 0 ? h + 360 : h; };
document.addEventListener('input', (e) => { const t = e.target; if (t && t.dataset && t.dataset.lyhue !== undefined) { const l = t.closest('label'); if (l) l.style.setProperty('--v', (+t.value / 3.6) + '%'); } }, true);
// Egen Hygge/Varm pr. farvelampe (Indstillinger → Lys): 0–100 på en skala fra dyb rav til varmt hvidt
const LY_WS = [[0, [255, 95, 5]], [50, [255, 160, 60]], [100, [255, 222, 185]]];
const lyWarmRgb = (v) => { v = Math.max(0, Math.min(100, +v)); for (let i = 1; i < LY_WS.length; i++) { const [a, ca] = LY_WS[i - 1], [b, cb] = LY_WS[i]; if (v <= b) { const f = (v - a) / (b - a); return ca.map((x, k) => Math.round(x + (cb[k] - x) * f)); } } return LY_WS[LY_WS.length - 1][1]; };
const lyCal = (m, k) => { const c = ((settings.lyCal || {})[m] || {})[k]; return c === undefined || c === null ? null : +c; };
const lyCalKey = (t) => (t === 2200 ? 'hyg' : t === 2700 ? 'varm' : '');
document.addEventListener('input', (e) => { const t = e.target; if (t && t.dataset && t.dataset.lycal !== undefined) { const l = t.closest('label'); if (l) l.style.setProperty('--v', t.value + '%'); } }, true);
const lyScenes = () => (Array.isArray(settings.lyScenes) ? settings.lyScenes : []);
const lySnap = () => { const o = {}; LY.list().filter((l) => !lyGone(l)).forEach((l) => { o[l.mac] = { on: !!l.on, dim: l.dim || 100, temp: l.temp || 0, rgb: l.rgb || null }; }); return o; };
const lyScOn = (sc) => { const e = Object.entries(sc.lamps).filter(([m]) => LY.state.lamps[m]); return e.length > 0 && e.every(([m, v]) => { const l = LY.state.lamps[m]; if (!v.on) return !l.on; if (!l.on || Math.abs((l.dim || 0) - v.dim) > 5) return false; if (v.rgb) return !!l.rgb && l.rgb.every((c, i) => Math.abs(c - v.rgb[i]) < 12); return !v.temp || Math.abs((l.temp || 0) - v.temp) < 150; }); };
function lyDo(macs, p) { if (!macs.length) return; LY.set(macs, p).catch((e) => { toast(e.message); softRender(); }); }
// Startes, når tjenesten Lys er slået til (styreskærmen med appen taler med lamperne, de andre skærme følger med via serveren)
// Pæren ved Lys i menuen lyser gult, når der er tændt et lys et sted i huset
function lyAnyOn() { try { return LY.list().some((l) => l.on); } catch (e) { return false; } }
function lyBulb() { return `<i class="ly-navbulb${lyAnyOn() ? ' on' : ''}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.5a6.5 6.5 0 0 0-3.9 11.7c.6.5.9 1.1.9 1.8v.5h6v-.5c0-.7.3-1.3.9-1.8A6.5 6.5 0 0 0 12 2.5z"/><path class="base" d="M9 18.6h6M10 21h4"/></svg></i>`; }
function lyNavDot() { const b = document.querySelector('.nav [data-page="lys"] .nav-logo'); if (!b) return; const o = b.querySelector('.ly-navbulb'); const h = lyBulb(); if (!o) b.insertAdjacentHTML('beforeend', h); else if (o.outerHTML !== h) o.outerHTML = h; }
function lyStart() { if (!svcUsed('lys')) return; LY.start({ changed: () => { lyNavDot(); if (['lys', 'forside', 'indstillinger'].includes(ui.page)) softRender(); }, fast: () => !document.hidden && (ui.page === 'lys' || curLayout().some((x) => x.id === 'lys')) }); }
const LY_PW = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3v9"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg>';
const lyStale = () => !LY.isHub() && LY.state.loaded && (!LY.state.hubAt || Date.now() - LY.state.hubAt > 45 * 60000);
const lyTgl = (act, attrs, on, label) => `<button class="ly-sw${on ? ' on' : ''}" data-act="${act}" ${attrs} role="switch" aria-checked="${!!on}" aria-label="${esc(label)}"><i></i></button>`;
const lyTile = (l) => `<div class="ly-l${l.on ? ' on' : ''}${lyGone(l) ? ' gone' : ''}${ui.lySel === l.mac ? ' sel' : ''}" style="--lc:${lyCol(l) || 'transparent'}">
  <button class="ly-lt" data-act="lyTog" data-mac="${l.mac}" aria-pressed="${l.on}"><i class="ly-bulb">${svg('lys', 22)}</i><b>${esc(lyName(l))}</b><small>${lyGone(l) ? 'Ingen forbindelse' : l.on ? (l.dimm === false ? 'Tændt' : l.dim + ' %') : 'Slukket'}</small></button>
  ${l.dimm === false ? '' : `<label class="ly-lbar" style="--v:${l.on ? lyPos(l.dim) : 0}%"><i></i><b></b><input class="ly-ldim" type="range" min="10" max="100" step="5" value="${l.dim || 100}" data-lydim="${l.mac}" aria-label="Lysstyrke for ${esc(lyName(l))}"></label>
  <button class="ly-more" data-act="lySel" data-k="${l.mac}" aria-label="Lysstyrke og farve for ${esc(lyName(l))}">${svg('palette', 16)}</button>`}</div>`;
function lyPanel(key) {
  const ls = lyMacs(key).map((m) => LY.state.lamps[m]).filter(Boolean); if (!ls.length) return '';
  const dl = ls.filter((l) => l.dimm !== false); if (!dl.length) return '';
  const cur = dl.find((l) => l.on) || dl[0]; const dim = cur.on ? cur.dim : 0;
  return `<div class="ly-pan"><label class="ly-dim" style="--v:${cur.on ? lyPos(cur.dim) : 0}%"><i class="ly-fill"></i><b class="ly-knob"></b><input type="range" min="10" max="100" step="5" value="${cur.dim || 100}" data-lydim="${esc(key)}" aria-label="Lysstyrke"><span class="ly-dimv">${svg('lys', 18)}<b>${cur.on ? cur.dim + ' %' : 'Slukket'}</b></span></label>
    ${ls.some((l) => l.white) ? `<div class="ly-cs">${LY_WHITE.filter(([t]) => ls.some((l) => l.white && (lyTmin(l.mac) <= t || l.color))).map(([t, n]) => `<button class="ly-c${cur.on && (cur.temp === t || (t === 2200 && lyHygRgb(cur)) || (lyCalKey(t) && lyCal(cur.mac, lyCalKey(t)) !== null && cur.rgb && lyWarmRgb(lyCal(cur.mac, lyCalKey(t))).every((x, i) => Math.abs(x - cur.rgb[i]) < 10))) ? ' on' : ''}" data-act="lyTemp" data-k="${esc(key)}" data-v="${t}" style="--k:${lyTempCol(t)}"><i></i><span>${n}</span></button>`).join('')}</div>` : ''}
    ${ls.some((l) => l.color) ? `<div class="ly-cs dots">${LY_COLS.map(([h, n]) => `<button class="ly-c dot${cur.on && cur.rgb && '#' + cur.rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase() === h ? ' on' : ''}" data-act="lyRgb" data-k="${esc(key)}" data-v="${h}" style="--k:${h}" aria-label="${n}"><i></i></button>`).join('')}</div>` : ''}
    ${ls.some((l) => l.color) ? `<label class="ly-hue" style="--v:${cur.on && cur.rgb ? lyHue(cur.rgb) / 3.6 : 0}%"><b></b><input type="range" min="0" max="359" step="1" value="${cur.on && cur.rgb ? Math.round(lyHue(cur.rgb)) : 0}" data-lyhue="${esc(key)}" aria-label="Farve"></label>` : ''}</div>`;
}
function lyRoomCard(r) {
  const on = r.lamps.filter((l) => l.on).length; const key = 'room:' + r.name; const selLamp = r.lamps.find((l) => l.mac === ui.lySel);
  const c = r.lamps.find((l) => l.on); const rc = c ? lyCol(c) : '';
  return `<section class="card ly-r${on ? ' on' : ''}" style="--rc:${rc || '#9aa0a6'}"><div class="ly-rh"><button class="ly-rbulb" data-act="lyRoom" data-k="${esc(key)}" data-v="${on ? 0 : 1}" aria-label="${on ? 'Sluk' : 'Tænd'} ${esc(r.name)}">${svg('lys', 28)}</button><span><b>${esc(r.name)}</b><small>${on ? (on === r.lamps.length ? (r.lamps.length > 1 ? 'Alle tændt' : 'Tændt') : on + ' af ' + r.lamps.length + ' tændt') : 'Slukket'}</small></span><button class="ly-pw${on ? ' on' : ''}" data-act="lyRoom" data-k="${esc(key)}" data-v="${on ? 0 : 1}" aria-pressed="${!!on}">${LY_PW}<b>${on ? 'Sluk' : 'Tænd'}</b></button></div>
    ${lyPanel(key)}<div class="ly-ls">${r.lamps.map(lyTile).join('')}</div>${selLamp ? `<div class="ly-one"><div class="ly-selh">${esc(lyName(selLamp))}</div>${lyPanel(selLamp.mac)}</div>` : ''}</section>`;
}
// Lys-siden: alle zoner til venstre (vælg hele huset, et rum eller en lampe) – ét fælles styrepanel til højre
// Flere kan vælges på én gang (tryk for at vælge/fravælge); intet valgt = hele huset
const lyValid = (k) => (k.startsWith('room:') ? lyRooms().some((r) => 'room:' + r.name === k) : !!LY.state.lamps[k]);
const lySels = () => (ui.lySels || []).filter(lyValid);
const lySelKey = () => { const L = lySels(); return !L.length ? 'all' : L.length === 1 ? L[0] : 'sel:' + L.join('|'); };
const lyStat = (ls) => { const n = ls.filter((l) => l.on).length; return n ? (n === ls.length ? (ls.length > 1 ? 'Alle tændt' : (ls[0].dimm === false ? 'Tændt' : ls[0].dim + ' %')) : n + ' af ' + ls.length + ' tændt') : 'Slukket'; };
function pageLys() {
  const all = LY.list(); const on = all.filter((l) => l.on).length;
  const top = `<div class="ptitle"><h1>Lys</h1></div>`;
  if (!all.length) return top + `<section class="card"><div class="empty">${lyEmpty()}</div></section>`;
  const key = lySelKey(); const R = lyRooms();
  const SL = lySels(); const chip = (l) => `<div class="lyx-l${l.on && !lyGone(l) ? ' on' : ''}${SL.includes(l.mac) ? ' sel' : ''}${lyGone(l) ? ' gone' : ''}"><button class="lyx-lb" data-act="lyPick" data-k="${l.mac}"><i style="--c:${l.on ? lyCol(l) || '#FFD27A' : 'transparent'}"></i><span><b>${esc(lyName(l))}</b><small>${lyGone(l) ? 'Ingen forbindelse' : lyStat([l])}</small></span></button><button class="lyx-lp${l.on ? ' on' : ''}" data-act="lyTog" data-mac="${l.mac}" aria-pressed="${l.on}" aria-label="${l.on ? 'Sluk' : 'Tænd'} ${esc(lyName(l))}">${LY_PW}</button></div>`;
  // Grupperne er klappet sammen – pilen folder lamperne ud (er en lampe valgt, er dens gruppe foldet ud)
  const open = ui.lyOpen || (ui.lyOpen = {});
  const room = (r) => { const k = 'room:' + r.name; const n = r.lamps.filter((l) => l.on).length; const c = r.lamps.find((l) => l.on); const ex = !!open[r.name] || r.lamps.some((l) => SL.includes(l.mac));
    return `<div class="lyx-r${n ? ' on' : ''}${SL.includes(k) ? ' sel' : ''}${ex ? ' ex' : ''}"><div class="lyx-rh"><button class="lyx-rn" data-act="lyPick" data-k="${esc(k)}"><i style="--c:${c ? lyCol(c) || '#FFD27A' : 'transparent'}">${svg('lys', 20)}</i><span><b>${esc(r.name)}</b><small>${r.lamps.length > 1 ? r.lamps.length + ' lamper · ' : ''}${lyStat(r.lamps)}</small></span></button>${r.lamps.length > 1 ? `<button class="lyx-ex" data-act="lyExp" data-k="${esc(r.name)}" aria-expanded="${ex}" aria-label="${ex ? 'Fold sammen' : 'Vis lamperne'}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${ex ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'}"/></svg></button>` : ''}<button class="lyx-pw${n ? ' on' : ''}" data-act="lyRoom" data-k="${esc(k)}" data-v="${n ? 0 : 1}" aria-pressed="${!!n}" aria-label="${n ? 'Sluk' : 'Tænd'} ${esc(r.name)}">${LY_PW}</button></div>${ex && r.lamps.length > 1 ? `<div class="lyx-ls">${r.lamps.map(chip).join('')}</div>` : ''}</div>`; };
  const zones = `<div class="lyx-z"><div class="lyx-top"><button class="lyx-house${key === 'all' ? ' sel' : ''}${on ? ' on' : ''}" data-act="lyPick" data-k="all"><i>${svg('forside', 22)}</i><span><b>Hele huset</b><small>${on ? on + ' af ' + all.length + ' tændt' : 'Alt er slukket'}</small></span></button><button class="ly-hb lit${on === all.length ? ' cur' : ''}" data-act="lyAll" data-v="1">${svg('lys', 22)}<b>Tænd alt</b></button><button class="ly-hb dark${!on ? ' cur' : ''}" data-act="lyAll" data-v="0">${LY_PW}<b>Sluk alt</b></button></div>
    ${lyScenes().length ? `<div class="lyx-scn">${lyScenes().map((sc) => `<button class="ly-scn${lyScOn(sc) ? ' on' : ''}" data-act="lyScene" data-id="${esc(sc.id)}">${svg('lys', 18)}<b>${esc(sc.name)}</b></button>`).join('')}</div>` : ''}
    <div class="lyx-rooms" style="--n:${R.length}">${R.map(room).join('')}</div></div>`;
  // Styrepanelet for det valgte
  const ls = lyMacs(key).map((m) => LY.state.lamps[m]).filter(Boolean); const n = ls.filter((l) => l.on).length;
  const nm = (k) => (k.startsWith('room:') ? k.slice(5) : lyName(LY.state.lamps[k]));
  const name = key === 'all' ? 'Hele huset' : key.startsWith('sel:') ? (SL.length <= 3 ? SL.map(nm).join(' + ') : SL.length + ' valgt') : nm(key);
  const c = ls.find((l) => l.on);
  const tog = key === 'all' || key.startsWith('room:') || key.startsWith('sel:') ? `data-act="lyRoom" data-k="${esc(key)}" data-v="${n ? 0 : 1}"` : `data-act="lyTog" data-mac="${esc(key)}"`;
  const ctl = `<aside class="card lyx-c" style="--rc:${(c && lyCol(c)) || '#F5B400'}"><div class="lyx-ch"><span><b>${esc(name)}</b><small>${ls.length > 1 ? ls.length + ' lamper · ' : ''}${lyStat(ls)}</small></span><button class="lyx-big${n ? ' on' : ''}" ${tog} aria-pressed="${!!n}">${LY_PW}<b>${n ? 'Sluk' : 'Tænd'}</b></button></div>${lyPanel(key) || '<div class="lyx-only">Kun tænd og sluk</div>'}</aside>`;
  return top + (lyStale() ? '<div class="small err ly-warn">Skærmen med easyHome-appen svarer ikke</div>' : '') + `<div class="lyx">${zones}${ctl}</div>`;
}

// ===== Huset: plantegning med lamperne, hvor de hænger =====
// Tegningen blev vendt 180°: lamper, der allerede var placeret, flyttes med (én gang)
if (settings.plan && settings.plan.pos && !settings.plan.r180) { const P = { ...settings.plan, r180: true, pos: {} }; Object.entries(settings.plan.pos).forEach(([k, q]) => { P.pos[k] = [985 - q[0], 1035 - q[1]]; }); settings.plan = P; save(); }
const planCfg = () => settings.plan || {};
const planName = (r) => ((planCfg().names || {})[r[0]] || r[1]);
const planPos = () => planCfg().pos || {};
// Det, der kan placeres på tegningen: lamper (nøgle = MAC), kameraer (cam:id) og Sonos-højttalere (so:id)
function planItems() {
  const out = LY.list().map((l) => ({ k: l.mac, t: 'ly', o: l, name: lyName(l), sub: lyRoomOf(l) }));
  if (svcUsed('kamera')) (CM.state.cams || []).forEach((c) => out.push({ k: 'cam:' + c.id, t: 'cam', o: c, name: c.name, sub: 'Kamera' }));
  if (svcUsed('musik')) (S.state.players || []).forEach((p) => out.push({ k: 'so:' + p.id, t: 'so', o: p, name: p.name, sub: 'Sonos' }));
  return out;
}
const soGroupOf = (pid) => (S.state.groups || []).find((g) => (g.playerIds || []).includes(pid));
const soPlaying = (pid) => { const g = soGroupOf(pid); return !!g && /PLAYING/.test(g.playbackState || ''); };
function planSvg(mode) {
  const pos = planPos(); const V = PL.VIEW; const SL = ui.huSels || [];
  // Let 3D: husets skygge under det hele, gulve med lys fra oven, og vægge med højde (mørk side + lys top)
  const pts = (r, dx = 0, dy = 0) => (Array.isArray(r[0]) ? r : r[2]).map((q) => (q[0] + dx) + ',' + (q[1] + dy)).join(' ');
  const defs = `<defs><linearGradient id="hpFloor" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="380" y2="1050"><stop offset="0" class="hp-f1"/><stop offset="1" class="hp-f2"/></linearGradient></defs>`;
  const shadow = PL.WALLS.map((r) => `<polygon class="hp-sh" points="${pts(r, 18, 26)}"/>`).join('');
  const floors = PL.ROOMS.map((r) => `<polygon class="hp-room" points="${pts(r)}"${mode === 'page' ? ` data-act="huRoom" data-id="${r[0]}"` : ''}/>`).join('');
  // Væggene bygges op i lag (nederst mørke, øverst lyse) – så står de med højde, som en model set skråt oppefra
  const H = [0, 6, 12, 18, 24];
  const wallSide = H.slice(0, -1).map((h, i) => PL.WALLS.map((r) => `<polygon class="hp-ws w${i}" points="${pts(r, 0, -h)}"/>`).join('')).join('');
  const wallTop = PL.WALLS.map((r) => `<polygon class="hp-wt" points="${pts(r, 0, -H[H.length - 1])}"/>`).join('');
  const rooms = defs + shadow + floors + wallSide + wallTop;
  const lbls = PL.ROOMS.map((r) => { const [x, y] = PL.center(r); return `<text class="hp-lbl" x="${x}" y="${y}" text-anchor="middle">${esc(planName(r))}</text>`; }).join('');
  const mk = (k, x, y, cls, ic, act, c, name) => `<g class="hp-l ${cls}${ui.huPlace === k ? ' sel' : ''}" data-act="${mode === 'page' ? act : 'huPick'}" data-k="${esc(k)}"${act === 'camLive' && mode === 'page' ? ` data-id="${esc(k.slice(4))}"` : ''} transform="translate(${x} ${y})"${c ? ` style="--c:${c}"` : ''}><circle class="hp-ring" r="34"/><circle class="hp-dot" r="24"/><path class="hp-ic" transform="translate(-12 -12)" d="${ICON[ic]}"/>${mode === 'set' ? `<text class="hp-n" y="50" text-anchor="middle">${esc(name)}</text>` : ''}</g>`;
  const lamps = planItems().filter((it) => pos[it.k]).map((it) => { const [x, y] = pos[it.k];
    if (it.t === 'ly') { const l = it.o; return mk(it.k, x, y, `${l.on ? 'on' : ''}${SL.includes(l.mac) ? ' sel' : ''}${lyGone(l) ? ' gone' : ''}`, 'lys', 'huLamp', l.on ? lyCol(l) || '#FFD27A' : '', it.name); }
    if (it.t === 'cam') return mk(it.k, x, y, 'cam', 'kamera', 'camLive', '', it.name);
    const pl = soPlaying(it.o.id); return mk(it.k, x, y, `so${pl ? ' on' : ''}`, 'musik', 'huSo', pl ? '#8B5CF6' : '', it.name); }).join('');
  return `<svg class="hp-svg${mode === 'set' ? ' set' : ''}" viewBox="${V.join(' ')}" preserveAspectRatio="xMidYMid meet">${rooms}${lbls}${lamps}</svg>`;
}
function pageHuset() {
  const top = `<div class="ptitle"><h1>Huset</h1></div>`;
  const SL = (ui.huSels || []).filter((m) => LY.state.lamps[m]); ui.huSels = SL;
  const key = !SL.length ? 'all' : SL.length === 1 ? SL[0] : 'sel:' + SL.join('|');
  const ls = lyMacs(key).map((m) => LY.state.lamps[m]).filter(Boolean); const n = ls.filter((l) => l.on).length; const c = ls.find((l) => l.on);
  const name = key === 'all' ? 'Hele huset' : SL.length <= 3 ? SL.map((m) => lyName(LY.state.lamps[m])).join(' + ') : SL.length + ' valgt';
  const tog = SL.length === 1 ? `data-act="lyTog" data-mac="${esc(key)}"` : `data-act="lyRoom" data-k="${esc(key)}" data-v="${n ? 0 : 1}"`;
  const ctl = !LY.list().length ? `<section class="card"><div class="empty">${lyEmpty()}</div></section>` : `<aside class="card lyx-c hu-c" style="--rc:${(c && lyCol(c)) || '#F5B400'}"><div class="lyx-ch"><span><b>${esc(name)}</b><small>${ls.length > 1 ? ls.length + ' lamper · ' : ''}${lyStat(ls)}</small></span>${SL.length ? `<button class="lyx-big" data-act="huClear">Hele huset</button>` : ''}<button class="lyx-big${n ? ' on' : ''}" ${tog} aria-pressed="${!!n}">${LY_PW}<b>${n ? 'Sluk' : 'Tænd'}</b></button></div>${lyPanel(key) || '<div class="lyx-only">Kun tænd og sluk</div>'}</aside>`;
  return top + `<div class="hu"><div class="hu-plan card">${planSvg('page')}</div>${ctl}</div>`;
}
function planSettings() {
  const pos = planPos(); const all = LY.list().slice().sort((a, b) => lyName(a).localeCompare(lyName(b), 'da'));
  return `<section class="card wide"><div class="sechead2"><b>Tegningen</b>${ui.huPlace ? `<span class="small">${esc((planItems().find((x) => x.k === ui.huPlace) || {}).name || '')} · tryk på tegningen</span>` : ''}</div>
    <div class="hp-set"><div class="hu-plan set">${planSvg('set')}</div>
    <div class="hp-list">${planItems().sort((a, b) => (a.t !== b.t ? ['ly', 'cam', 'so'].indexOf(a.t) - ['ly', 'cam', 'so'].indexOf(b.t) : a.name.localeCompare(b.name, 'da'))).map((it) => `<button class="hp-chip ${it.t}${ui.huPlace === it.k ? ' on' : ''}${pos[it.k] ? ' placed' : ''}" data-act="huPick" data-k="${esc(it.k)}"><i>${pos[it.k] ? '✓' : svg(it.t === 'ly' ? 'lys' : it.t === 'cam' ? 'kamera' : 'musik', 16)}</i><b>${esc(it.name)}</b><small>${esc(it.sub)}</small></button>`).join('')}
      ${ui.huPlace && pos[ui.huPlace] ? `<button class="btn line" data-act="huUnplace">Fjern fra tegningen</button>` : ''}</div></div>
  </section>
  <section class="card wide"><div class="sechead2"><b>Rummenes navne</b></div><div class="hp-names">${PL.ROOMS.map((r) => `<input type="text" data-hroom="${r[0]}" value="${esc(planName(r))}" aria-label="Navn på rum">`).join('')}</div></section>`;
}
// Placér/flyt lamper på tegningen (Indstillinger → Plantegning): vælg en lampe, tryk på tegningen – eller træk en lampe, der allerede er placeret
(() => {
  let drag = null;
  const pt = (svgEl, e) => { const m = svgEl.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [Math.round(p.x), Math.round(p.y)]; };
  const setPos = (mac, xy) => { const P = { ...(settings.plan || {}), r180: true }; P.pos = { ...(P.pos || {}) }; if (xy) P.pos[mac] = xy; else delete P.pos[mac]; settings.plan = P; save(); };
  document.addEventListener('pointerdown', (e) => { const svgEl = e.target.closest && e.target.closest('.hp-svg.set'); if (!svgEl) return; const g = e.target.closest('.hp-l');
    if (g) { e.preventDefault(); drag = { svgEl, g, mac: g.dataset.k, moved: false }; try { svgEl.setPointerCapture(e.pointerId); } catch (x) { /* */ } return; }
    if (ui.huPlace) { const xy = pt(svgEl, e); if (xy) { setPos(ui.huPlace, xy); ui.huPlace = null; renderMain(false); } } }, true);
  document.addEventListener('pointermove', (e) => { if (!drag) return; const xy = pt(drag.svgEl, e); if (!xy) return; drag.moved = true; drag.xy = xy; drag.g.setAttribute('transform', `translate(${xy[0]} ${xy[1]})`); }, true);
  const end = () => { if (!drag) return; const d = drag; drag = null; if (d.moved && d.xy) { setPos(d.mac, d.xy); PHS.swallow = Date.now(); ui.huPlace = null; setTimeout(() => renderMain(false), 0); } };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
  window.__planSetPos = setPos;
})();

// Mockup E-blå "Lys · Køkken": ét rum med farvet ring (lysstyrke), stemninger og skyder; tænd/sluk i hjørnet
function lyWheel(r, h, wd) {
  const key = 'room:' + r.name; const live = r.lamps.filter((l) => !lyGone(l)); const on = live.filter((l) => l.on).length; const cur = r.lamps.find((l) => l.on && l.dimm !== false) || r.lamps.find((l) => l.on) || r.lamps[0];
  const dim = on ? (cur.dim || 100) : 0; const white = r.lamps.some((l) => l.white);
  const pw = `<button class="ex-pw ex-pwa${on ? ' on' : ''}" data-act="lyRoom" data-k="${esc(key)}" data-v="${on ? 0 : 1}" aria-label="${on ? 'Sluk' : 'Tænd'} ${esc(r.name)}">${LY_PW}</button>`;
  const ring = `<div class="ex-ring${on ? '' : ' off'}" style="--p:${dim}"><div class="ex-ringc"><small>${live.length ? 'Lysstyrke' : 'Lampen svarer ikke'}</small><b class="num" data-nocap>${!live.length ? 'Ingen forbindelse' : on ? dim + '%' : 'Slukket'}</b></div></div>`;
  const scn = white ? `<div class="ex-scn">${LY_WHITE.map(([t, n]) => `<button class="${on && cur.temp === t ? 'on' : ''}" data-act="lyTemp" data-k="${esc(key)}" data-v="${t}">${n}</button>`).join('')}</div>` : '';
  const sl = r.lamps.some((l) => l.dimm !== false) ? `<label class="ex-sl" style="--v:${on ? dim : 0}%"><i></i><input type="range" min="10" max="100" step="5" value="${cur.dim || 100}" data-lydim="${esc(key)}" aria-label="Lysstyrke"></label>` : '';
  const compact = h === 1;
  return cardHead('Lys · ' + r.name, pw) + `<div class="ex-wh${compact ? ' low' : ''}${wd === 1 ? ' one' : ''}"><div class="ex-whm">${ring}${compact && wd === 1 ? '' : scn}</div>${compact ? '' : sl}</div>`;
}
function wLys(size, h = 1, wd = 1, x = {}) {
  // Samme knapper som på Lys-siden: gule "Tænd"-knapper, mørke "Sluk"-knapper, og rummets pære lyser i lampens farve
  const all0 = LY.list(); const k = shapeKind(wd, h);
  if (!all0.length) return cardHead('Lys', '') + `<div class="empty small">${lyEmpty()}</div>`;
  // Kun de grupper, der er valgt under Indstillinger → Lys → Kortet på forsiden (ingen valgt = alle)
  const wr = (settings.lys || {}).wRooms; const R = lyRooms().filter((r) => !Array.isArray(wr) || !wr.length || wr.includes(r.name));
  const all = R.flatMap((r) => r.lamps); const on = all.filter((l) => l.on && !lyGone(l)).length; const hk = R.length === lyRooms().length ? 'all' : 'sel:' + R.map((r) => 'room:' + r.name).join('|');
  if (document.documentElement.classList.contains('ds2') && x && x.room) { const rr = lyRooms().find((r) => r.name === x.room); if (rr) return lyWheel(rr, h, wd); }
  if (document.documentElement.classList.contains('ds2')) { // Mockup E: rummene som pastel-felter; hele feltet tænder/slukker. Tænd/sluk alt i hjørnet.
    const n0 = R.length; const cols = wd === 1 ? 1 : h === 1 ? Math.min(n0, wd * 2) : wd <= 2 ? Math.min(n0, 2) : n0 <= 4 ? n0 : 3;
    const rows = h === 1 ? (wd === 1 ? Math.min(n0, 2) : 1) : Math.ceil(n0 / cols);
    const tiles = R.map((r) => { const live = r.lamps.filter((l) => !lyGone(l)); const lost = r.lamps.length - live.length; const n = live.filter((l) => l.on).length; const c = live.find((l) => l.on);
      const st = !live.length ? 'Ingen forbindelse' : n ? (n === live.length ? (live.length > 1 ? 'Alle tændt' : (c.dimm === false ? 'Tændt' : c.dim + ' %')) : n + ' tændt') : 'Slukket';
      return `<button class="ex-ly${n ? ' on' : ''}${!live.length ? ' gone' : lost ? ' part' : ''}" style="--rc:${c ? lyCol(c) : '#9aa0a6'}" data-act="lyRoom" data-k="${esc('room:' + r.name)}" data-v="${n ? 0 : 1}" aria-pressed="${!!n}"><i>${svg('lys', 20)}</i><b>${esc(r.name)}</b><small>${st}${live.length && lost ? ` · <em>${lost} uden forbindelse</em>` : ''}</small></button>`; }).join('');
    const allBtn = `<button class="ex-pw${on ? ' on' : ''}" data-act="lyRoom" data-k="${esc(hk)}" data-v="${on ? 0 : 1}" aria-label="${on ? 'Sluk alt' : 'Tænd alt'}">${LY_PW}</button>`;
    return cardHead('Lys', `<span class="ex-cnt">${on} af ${all.length}</span>${allBtn}`) + `<div class="ex-lys${h === 1 ? ' low' : ''}${wd > 1 && (h === 1 || rows <= 2) ? ' tall' : ''}" style="--c:${cols};--r:${rows}" data-trim>${tiles}</div>`;
  }
  const head = cardHead('Lys', on ? on + ' tændt' : 'Slukket');
  const house = `<div class="wly-h"><button class="ly-hb lit${on === all.length ? ' cur' : ''}" data-act="lyRoom" data-k="${esc(hk)}" data-v="1">${svg('lys', 22)}<b>Tænd alt</b></button><button class="ly-hb dark${!on ? ' cur' : ''}" data-act="lyRoom" data-k="${esc(hk)}" data-v="0">${LY_PW}<b>Sluk alt</b></button></div>`;
  // Små kort: rummene (grupperne) først – hele rækken er en tænd/sluk-knap. Tænd/Sluk alt kun på store kort (mindst 2×2)
  if (k === 'tiny' || wd < 2 || h < 2) return head + `<div class="wly-rs sm${wd >= 2 && h === 1 ? ' two' : ''}"${wd >= 2 && h === 1 ? ` style="grid-template-columns:repeat(${Math.max(1, Math.min(wd, R.length))},minmax(0,1fr))"` : ''} data-trim>${R.map((r) => { const n = r.lamps.filter((l) => l.on).length; const c = r.lamps.find((l) => l.on);
    return `<button class="wly-r sm${n ? ' on' : ''}" style="--rc:${c ? lyCol(c) : '#9aa0a6'}" data-act="lyRoom" data-k="${esc('room:' + r.name)}" data-v="${n ? 0 : 1}" aria-pressed="${!!n}" aria-label="${n ? 'Sluk' : 'Tænd'} ${esc(r.name)}"><i class="ly-rbulb">${svg('lys', 20)}</i><span><b>${esc(r.name)}</b><small>${n ? (n === r.lamps.length ? c.dim + ' %' : n + ' af ' + r.lamps.length) : 'Slukket'}</small></span>${LY_PW}</button>`; }).join('')}</div>`;
  return head + `<div class="wly">${house}<div class="wly-rs${wd >= 3 ? ' two' : ''}" data-trim>${R.map((r) => { const n = r.lamps.filter((l) => l.on).length; const c = r.lamps.find((l) => l.on); const key = 'room:' + r.name;
    return `<div class="wly-r${n ? ' on' : ''}" style="--rc:${c ? lyCol(c) : '#9aa0a6'}"><button class="ly-rbulb" data-act="lyRoom" data-k="${esc(key)}" data-v="${n ? 0 : 1}" aria-label="${n ? 'Sluk' : 'Tænd'} ${esc(r.name)}">${svg('lys', 22)}</button><span><b>${esc(r.name)}</b><small>${n ? (n === r.lamps.length ? c.dim + ' %' : n + ' af ' + r.lamps.length + ' tændt') : 'Slukket'}</small></span><button class="ly-pw${n ? ' on' : ''}" data-act="lyRoom" data-k="${esc(key)}" data-v="${n ? 0 : 1}" aria-pressed="${!!n}">${LY_PW}<b>${n ? 'Sluk' : 'Tænd'}</b></button></div>`; }).join('')}</div></div>`;
}
/* ---------- Familiens billeder: kort og pauseskærm ---------- */
const phMode = () => (svcUsed('billeder') ? 'photos' : 'weather'); // uden billeder: vejret over hele skærmen
const phCfg = () => ({ src: 'all', video: true, sec: 15, saver: 0, clock: true, cal: false, bell: false, music: false, news: false, ...(settings.photos || {}) });
const phLayer = () => `<div class="ph-l"><img class="ph-bg" alt=""><img class="ph-fg" alt=""><video class="ph-fg ph-v" muted playsinline preload="auto" hidden></video></div>`;
const phBox = (cls = '', src = '') => `<div class="ph-box ${cls}" data-ph${src ? ` data-src="${src}"` : ''}>${phLayer()}${phLayer()}</div>`;
// Billedkortet har sit eget valg af billeder (vælges på kortet under Tilpas forside) – pauseskærmen har sit under Server og skærme
function wBilleder(size, h = 1, wd = 1, x = {}) {
  const src = x.src || 'all';
  if (!PH.shown(src).length) return cardHead('Billeder') + `<div class="empty small">${!PH.state.at ? 'Henter …' : src === 'me' ? (meMember() ? 'Ingen billeder for ' + esc(meMember().name) + ' endnu – tilføj et album under Indstillinger → Billeder med profilen valgt.' : 'Vælg en profil øverst for at se dens billeder.') : 'Ingen billeder endnu – tilføj dem under Indstillinger → Billeder.'}</div>`;
  return `<button class="ph-w" data-act="phNext" aria-label="Næste billede">${phBox('', src)}</button>`;
}
// Diasshow: ét fælles ur for kort og pauseskærm – billedet skiftes ved at tone over i det næste
const PHS = { idx: 0, at: 0, shown: '', last: Date.now(), saver: false, rev: settings.photosRev || 0 };
async function phPaint(force) {
  const boxes = [...document.querySelectorAll('[data-ph]')]; if (!boxes.length) return;
  // Hver kilde (pauseskærmens valg, kortets valg) har sin egen liste – samme fælles ur
  const pick = {}; const get = (src) => { if (!(src in pick)) { const w = PH.pickAt(src, PHS.idx); pick[src] = w.cur; if (w.nxt && w.nxt !== w.cur) PH.url(w.nxt.id).catch(() => {}); } return pick[src]; };
  let hold = 0;
  for (const b of boxes) {
    const p = get(b.dataset.src || phCfg().src || 'all'); if (!p) continue;
    if (p.video) hold = Date.now() + 30000;
    if (!force && b.dataset.cur === p.id) continue;
    let u; try { u = await PH.url(p.id); } catch (e) { PHS.at = 0; continue; } // kunne ikke hentes: prøv det næste billede med det samme
    const ls = b.querySelectorAll('.ph-l'); const on = b.querySelector('.ph-l.on'); const nx = on === ls[0] ? ls[1] : ls[0];
    const img = nx.querySelector('img.ph-fg'); const bg = nx.querySelector('img.ph-bg'); const vid = nx.querySelector('video');
    const go = () => { nx.classList.add('on'); if (on && on !== nx) { on.classList.remove('on'); const ov = on.querySelector('video'); if (ov) setTimeout(() => { ov.pause(); ov.removeAttribute('src'); ov.load(); }, 1300); } b.dataset.cur = p.id; };
    // Video: spilles uden lyd til den er færdig (højst 30 sek), derefter næste
    if (p.video) {
      img.hidden = true; vid.hidden = false; if (p.poster) bg.src = p.poster; else bg.removeAttribute('src');
      vid.src = u; vid.muted = true; vid.currentTime = 0;
      vid.onended = () => { if (b.dataset.cur === p.id && PHS.hold) { PHS.hold = 0; PHS.at = 0; } };
      vid.onerror = () => { PHS.hold = 0; PHS.at = 0; };
      vid.play().catch(() => {}); if (vid.readyState >= 2) go(); else vid.onloadeddata = go;
    } else {
      vid.hidden = true; vid.pause(); vid.removeAttribute('src'); img.hidden = false;
      // Kan billedet ikke hentes (fx et iCloud-link, der er udløbet), springes det over, og listen hentes på ny
      img.onerror = () => { PHS.fail = (PHS.fail || 0) + 1; PHS.at = 0; if (PHS.fail >= 3 && !PH.state.loading) { PHS.fail = 0; PH.load(true, true).then(() => phPaint(true)); } };
      img.onload = () => { PHS.fail = 0; go(); };
      img.src = u; bg.src = u; if (img.complete && img.naturalWidth) { PHS.fail = 0; go(); }
    }
  }
  PHS.hold = hold;
}
function phTick() {
  const c = phCfg(); const now = Date.now();
  if (PHS.saver) wxsTick(now);
  // Nye billeder fra en anden skærm/telefon: hent listen med det samme – og ellers hvert 5. minut
  if (svcUsed('billeder') && hasProxy() && ((settings.photosRev && settings.photosRev !== PHS.rev) || now - PH.state.at > 5 * 60000) && !PH.state.loading) {
    const fresh = settings.photosRev && settings.photosRev !== PHS.rev; PHS.rev = settings.photosRev;
    PH.load(true, !!fresh).then(() => { renderNav(); if (ui.page === 'indstillinger' || document.querySelector('.ph-w, [data-ph]') || !PH.state.list.length) softRender(); });
  }
  const nPh = PH.state.list.length;
  if (nPh && now - PHS.at >= c.sec * 1000 && !(PHS.hold && now < PHS.hold)) { PHS.hold = 0; PHS.idx++; PHS.at = now; phPaint(); }
  else if (nPh && document.querySelector('[data-ph]:not([data-cur])')) phPaint();
  // Miniaturer i Indstillinger
  document.querySelectorAll('img[data-pht]:not([src])').forEach((i) => { const id = i.dataset.pht; i.setAttribute('src', PH.cached(id, true) || 'data:,'); PH.url(id, true).then((u) => { i.src = u; }).catch(() => {}); });
  // Sluk skærmen helt efter X minutter uden berøring (kun skærmen med appen, og kun når den må slukke helt – ingen dæmpning). Øjet forhindrer det.
  if (settings.screenOff && LY.isHub()) { offFetch(); if (ui.offAdmin === true && !settings.keepAwake && !BLACK && !ui.editing && now - PHS.last > settings.screenOff * 60000) blackOn(); }
  // Pauseskærm: efter X minutter uden berøring (ikke på telefoner og ikke mens forsiden tilpasses)
  if (c.saver && !PHS.saver && (nPh || phMode() === 'weather' || phMusOn(c)) && !isPhone() && !ui.editing && now - PHS.last > c.saver * 60000) phSaverOpen();
  // Mod indbrænding: ur, nyheder og kasserne flytter sig lidt hvert minut (op til ca. 30 px i hver retning)
  const sv = document.getElementById('phSaver'); const mi = Math.floor(now / 60000);
  if (sv && sv._mi !== mi) { sv._mi = mi; const r = (k) => Math.round(Math.sin(mi * 12.9898 + k * 78.233) * 43758.5453 % 1 * 30); sv.style.setProperty('--sx', r(1) + 'px'); sv.style.setProperty('--sy', r(2) + 'px'); sv.style.setProperty('--sx2', r(3) + 'px'); sv.style.setProperty('--sy2', r(4) + 'px'); }
  // Nyheder øverst på pauseskærmen: én overskrift ad gangen, skifter hvert 10. sekund
  const nw = document.getElementById('phNews');
  if (nw) { const its = c.news && D.news ? D.news.items.slice(0, 15) : []; const it = its.length ? its[Math.floor(now / 10000) % its.length] : null; const k = it ? it.title : '';
    if (nw._k !== k) { nw._k = k; nw.classList.remove('in'); nw.innerHTML = it ? `<span class="phn-src">${srcTag(it.link, it.source || '')}</span><b>${esc(it.title)}</b>${it.date ? `<small>${esc(relTime(it.date))}</small>` : ''}` : ''; if (it) requestAnimationFrame(() => nw.classList.add('in')); } }
  const inf = document.getElementById('phInfo'); if (inf) { const h = phInfoHtml(c); if (inf._h !== h) { inf.innerHTML = h; inf._h = h; } }
  if (PHS.saver) phMusTick(c, now);
  const clk = document.getElementById('phClock'); if (clk) clk.innerHTML = `<b>${hhmm(new Date())}</b><span>${esc(cap(longDate(new Date())))}</span>`;
}
// Pauseskærm – vises under Indstillinger → Server og skærme
// Startside (vægskærmen): tekst og billede til EasyHome-knappen – gemmes i de fælles indstillinger, ikke i koden
function chapSettingsCard() {
  const id = settings.chapImg1; const u = id ? PH.cached(id, true) || PH.cached(id) : '';
  if (id && !u) PH.url(id, true).then(() => { if (ui.page === 'indstillinger') renderMain(false); }).catch(() => {});
  return `<section class="card"><div class="sechead2"><b>Startside</b></div><div class="chs-row"><button class="cd2-img${u ? ' has' : ''}" data-act="chapImgPick" aria-label="Billede til EasyHome" style="${u ? `background-image:url('${u}')` : ''}">${u ? '' : '<em>+ billede</em>'}</button>
  <label class="f">Tekst under EasyHome<input type="text" data-set="chapSub" value="${esc(settings.chapSub || '')}" autocomplete="off"></label></div></section>`;
}
function phSaverCard() {
  const c = phCfg(); const L = svcUsed('billeder') ? PH.shown() : []; const pics = svcUsed('billeder'); const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-act="phSet" data-k="${k}" data-v="${v}" aria-pressed="${String(c[k]) === String(v)}">${l}</button>`).join('')}</div>`;
  if (c.holdMs === undefined) c.holdMs = 1000;
  return `<section class="card"><div class="sechead2"><b>Pauseskærm</b></div>${seg('saver', [[0, 'Fra'], [1, '1 min'], [2, '2 min'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min']])}<div class="small muted">Hold fingeren nede for at lukke</div>${seg('holdMs', [[500, '½ sek.'], [1000, '1 sek.'], [1500, '1½ sek.'], [2000, '2 sek.'], [3000, '3 sek.']])}<div class="ph-tg">${[['clock', 'Ur'], ['wx', 'Vejret'], ['cal', 'Næste aftale'], ['bell', 'Beskeder'], ['music', 'Sonos'], ['news', 'Nyheder']].map(([k, l]) => `<button class="chip${c[k] ? ' on' : ''}" data-act="phToggle" data-k="${k}" aria-pressed="${!!c[k]}">${c[k] ? '✓ ' : ''}${l}</button>`).join('')}${svcUsed('musik') ? (() => { const on = c.mus !== false; return `<button class="chip${on ? ' on' : ''}" data-act="phMusT" aria-pressed="${on}">${on ? '✓ ' : ''}Musik fylder skærmen</button>`; })() : ''}</div><div class="row"><button class="btn line" data-act="phSaverNow" ${L.length || phMode() === 'weather' || phMusAvail() ? '' : 'disabled'}>Vis nu</button></div></section>
${pics ? `<section class="card"><div class="sechead2"><b>Billeder på pauseskærmen</b></div>${seg('src', [['all', 'Begge'], ['up', 'Uploadede'], ['album', 'iCloud-album']])}<div class="ph-tg">${(() => { const on = c.video !== false; return `<button class="chip${on ? ' on' : ''}" data-act="phToggle" data-k="video" aria-pressed="${on}">${on ? '✓ ' : ''}Videoer fra album</button>`; })()}</div><div class="small muted">Skift billede</div>${seg('sec', [[8, '8 sek'], [15, '15 sek'], [30, '30 sek'], [60, '1 min']])}</section>` : ''}`;
}
// Pauseskærmens tilvalg: næste aftale, beskeder (klokken) og hvad der spiller på Sonos
function phInfoHtml(c) {
  const out = []; const now = Date.now();
  if (c.cal && D.cal) {
    const ev = D.cal.events.filter((e) => !e.allDay && e.end.getTime() > now && mineEvent(e) && !(settings.calHidden || []).includes(e.cal)).sort((a, b) => a.start - b.start)[0];
    if (ev) { const d = ev.start; const today = new Date(); const when = ev.start.getTime() <= now ? `I gang · til ${hhmm(ev.end)}` : `${sameDay(d, today) ? 'I dag' : sameDay(d, addDays(today, 1)) ? 'I morgen' : cap(DAYS_LONG[d.getDay()])} ${hhmm(d)}`;
      out.push(`<div class="phi phi-cal" style="--c:${esc(ev.color || '#4F8DF7')}">${svg('kalender', 26)}<div><small>${esc(when)}</small><b>${esc(ev.title)}</b>${ev.location ? `<span>${esc(ev.location.split(/\n|,/)[0])}</span>` : ''}</div></div>`); }
  }
  // Kun klokken med antallet – selve beskederne vises ikke på pauseskærmen
  if (c.bell) { let n = 0; try { n = allMessages().length; } catch (e) { n = 0; }
    out.push(`<div class="phi phi-bell only${n ? ' has' : ''}"><i class="phi-bic">${BELL_SVG}${n ? `<em>${n > 99 ? '99+' : n}</em>` : ''}</i></div>`); }
  if (c.music && S.state.connected) {
    const np = S.nowPlaying();
    if (np.playing && np.title) out.push(`<div class="phi phi-mus">${np.image ? `<i class="phi-art" style="background-image:url('${esc(np.image)}')"></i>` : `<i class="phi-art none">${svg('musik', 26)}</i>`}<div><small>${esc(np.group || 'Sonos')}</small><b>${esc(np.title)}</b>${np.artist ? `<span>${esc(np.artist)}</span>` : ''}</div></div>`);
  }
  return out.join('');
}
// Sort skærm: efter X minutter uden berøring bliver skærmen sort (og appen skruer lyset helt ned). Et tryk vækker den og viser forsiden.
let BLACK = false;
// Hvilken udgave af appen er den nyeste, og hvilken kører på denne skærm?
const appBuild = () => { const m = navigator.userAgent.match(/EasyHomeApp\/\d+\.\d+\.(\d+)/); return m ? +m[1] : 0; };
// Tjek højst hver halve time, om der er en nyere app
function apkCheck() {
  if (ui.apkBusy || (ui.apkAt && Date.now() - ui.apkAt < 30 * 60000)) return; ui.apkBusy = true; ui.apkAt = Date.now();
  fetch('https://api.github.com/repos/andersriksted-byte/EasyHome/releases/tags/app').then((r) => r.json()).then((j) => { const m = String(j.name || '').match(/build (\d+)/); if (m) ui.apkLatest = +m[1]; }).catch(() => {}).finally(() => { ui.apkBusy = false; bellRefresh(); });
}
function apkInfo() {
  if (ui.apkLatest === undefined) { ui.apkLatest = null; fetch('https://api.github.com/repos/andersriksted-byte/EasyHome/releases/tags/app').then((r) => r.json()).then((j) => { const m = String(j.name || '').match(/build (\d+)/); ui.apkLatest = m ? +m[1] : 0; }).catch(() => { ui.apkLatest = 0; }).finally(() => { if (ui.page === 'indstillinger') renderMain(); }); }
  const nw = ui.apkLatest; const me = appBuild();
  const parts = [nw ? `Nyeste: <b>build ${nw}</b>` : '', me ? `På denne skærm: <b>build ${me}</b>${nw && me >= nw ? ' ✓' : nw ? ' <span class="err">– opdater</span>' : ''}` : ''].filter(Boolean);
  return parts.length ? `<div class="small">${parts.join(' · ')}</div>` : '';
}
// Sort skærm i appen: må appen slukke skærmen helt? (ellers skrues lyset bare ned)
function offFetch() { if (ui.offAdmin !== undefined || !LY.isHub()) return; ui.offAdmin = null; LY.native('offStatus', {}, 5000).then((r) => { ui.offAdmin = !!r.admin; }).catch(() => { ui.offAdmin = 'old'; }).finally(() => { if (ui.page === 'indstillinger') renderMain(); }); }
function offRow() {
  if (ui.offAdmin === undefined) { ui.offAdmin = null; LY.native('offStatus', {}, 5000).then((r) => { ui.offAdmin = !!r.admin; }).catch(() => { ui.offAdmin = 'old'; }).finally(() => { if (ui.page === 'indstillinger') renderMain(); }); }
  const st = ui.offAdmin;
  return `<div class="row" style="justify-content:space-between;align-items:center"><span class="small">Sluk skærmen helt</span>${st === true ? '<b class="small" style="color:var(--good)">✓ Slået til</b>' : st === 'old' ? `<a class="small" href="${LY.APK}">Hent ny app</a>` : st === false ? '<button class="btn line" data-act="offAllow">Tillad</button>' : '<span class="small muted">…</span>'}</div>`;
}
// Skærmen vågner (eller nettet kommer tilbage): alt hentes igen – første gang efter et par sekunder, når Wi-Fi er oppe igen, og igen lidt senere
// (mens skærmen var slukket, kunne tjenesterne ikke nå nettet og stod som "ingen forbindelse")
let resyncT = [];
function resyncSoon() { resyncT.forEach(clearTimeout); resyncT = [3000, 15000].map((ms) => setTimeout(() => { try { loadAll(); } catch (e) { /* */ } }, ms)); }
window.addEventListener('online', resyncSoon);
document.addEventListener('visibilitychange', () => { if (!document.hidden) resyncSoon(); });
window.__easyWake = () => { resyncSoon(); if (BLACK) blackOff(); if (ui.page === 'indstillinger' && ui.offAdmin !== true) { ui.offAdmin = undefined; renderMain(); } };
// Tegning med eller uden grafikkort (kun skærmen med appen) – forsøg mod fejlprikker på skærmen
function renderRow() {
  if (ui.swRender === undefined) { ui.swRender = null; LY.native('render', {}, 4000).then((r) => { ui.swRender = !!r.sw; }).catch(() => { ui.swRender = 'old'; }).finally(() => { if (ui.page === 'indstillinger') renderMain(false); }); }
  if (ui.swRender === null || ui.swRender === 'old') return '';
  return `<div class="small muted">Tegning</div><div class="seg"><button class="${!ui.swRender ? 'on' : ''}" data-act="swRender" data-v="0">Grafikkort</button><button class="${ui.swRender ? 'on' : ''}" data-act="swRender" data-v="1">Uden grafikkort</button></div>`;
}
// Nattilstand: kl. 00–06, når ingen har rørt skærmen i 10 minutter, hentes der meget sjældnere (mindre trafik, køligere skærm)
const quietNight = () => { const h = new Date().getHours(); return h < 6 && Date.now() - (PHS.last || 0) > 10 * 60000; };
const nightly = (fn, nightMs) => { let last = 0; return (...a) => { if (quietNight() && Date.now() - last < nightMs) return; last = Date.now(); return fn(...a); }; };
window.__ehNight = quietNight;
function blackOn() {
  if (BLACK) return;
  if (LY.isHub()) { offFetch(); if (ui.offAdmin !== true) { toast('Slå "Sluk skærmen helt" til under Indstillinger → Server og skærme'); return; } } /* aldrig bare dæmpet lys */
  BLACK = true; phSaverClose();
  const el = document.createElement('div'); el.id = 'blackout'; el.className = 'blackout'; document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  if (LY.isHub()) LY.native('dim', { on: true }).catch(() => {});
}
function blackOff() {
  if (!BLACK) return; BLACK = false; PHS.last = Date.now();
  if (LY.isHub()) LY.native('dim', { on: false }).catch(() => {});
  const el = document.getElementById('blackout'); if (el) { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }
  if (ui.page !== 'forside' && !ui.editing) act.nav({ dataset: { page: 'forside' } });
}
/* ---------- Vejret på pauseskærmen: levende himmel + vejret lige nu, de næste timer og regn den næste tid ---------- */
const wxsPlace = () => { const n = settings.places.length; if (!n) return null; return settings.places[(((PHS.wxPlace || 0) % n) + n) % n]; };
const wxsHours = (w) => { const now = Date.now(); return w.hours.filter((h) => h.time.getTime() > now - 3600000).slice(0, 13); };
function wxsTick(now) {
  const box = document.getElementById('phSaver'); const wx = document.getElementById('wxs'); if (!box || !wx) return;
  const corner = !!document.getElementById('wxc');
  if (PHS.wxBig && now - PHS.wxBigAt > 30000) PHS.wxBig = false; // det store vejr lukker af sig selv efter et halvt minut
  const show = phMode() === 'weather' || !!PHS.wxBig;
  if (show !== !!PHS.wxOn) {
    box.classList.toggle('wx-on', show); PHS.wxOn = show; PHS.wxSel = -1;
    if (show) wxsPaint(true); else { WXS.stop(); PHS.wxAnim = 0; if (corner) wxcPaint(); }
    return;
  }
  const m = Math.floor(now / 60000); const pl = wxsPlace(); const w = pl && D.wx[pl.id];
  if (!show) { if (corner && (m !== PHS.wxMin || (w && w.fetched !== PHS.wxData))) wxcPaint(); return; }
  if (PHS.wxSel >= 0 && now - PHS.wxSelAt > 15000) { PHS.wxSel = -1; wxsPaint(); return; }
  if (m !== PHS.wxMin || (w && w.fetched !== PHS.wxData)) wxsPaint();
}
function wxsTap(el) {
  if (!el || !el.closest) return false;
  // Vejret i hjørnet: et tryk åbner det store vejr
  if (!PHS.wxOn) { if (el.closest('[data-wxc]')) { PHS.wxBig = true; PHS.wxBigAt = Date.now(); wxsTick(Date.now()); return true; } return false; }
  PHS.wxBigAt = Date.now();
  const h = el.closest('[data-wxh]'); const p = el.closest('[data-wxp]');
  if (h) { const i = +h.dataset.wxh; PHS.wxSel = PHS.wxSel === i ? -1 : i; PHS.wxSelAt = Date.now(); wxsPaint(); return true; }
  if (p) { PHS.wxPlace = (PHS.wxPlace || 0) + 1; PHS.wxSel = -1; wxsPaint(); return true; }
  if (PHS.wxBig) { PHS.wxBig = false; wxsTick(Date.now()); return true; } // tryk ved siden af: tilbage til billederne
  if (PHS.wxSel >= 0) { PHS.wxSel = -1; wxsPaint(); }
  return true;
}
// Levende vejrikon (SVG + CSS-animation): solens stråler drejer, skyer driver, regn og sne falder, lyn blinker, stjerner blinker
let AI_N = 0;
function animIcon(code, isDay, size = 140) {
  const k = W.kindOf(code, isDay); const id = 'ai' + (++AI_N);
  const CL = 'M20 50h28a10 10 0 0 0 0-20 14 14 0 0 0-26.6 4.5A8 8 0 0 0 20 50z';
  const sun = (cx, cy, r) => `<g class="ai-sun"><g class="ai-rays" style="transform-origin:${cx}px ${cy}px">${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; const r1 = r + 4; const r2 = r + 9; return `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}"/>`; }).join('')}</g><circle class="ai-core" cx="${cx}" cy="${cy}" r="${r}" style="transform-origin:${cx}px ${cy}px"/></g>`;
  const moon = (cx, cy, r, glow) => `<g class="ai-moon${glow ? ' glow' : ''}"><path d="M${cx + r * 0.9} ${cy + r * 0.45}A${r} ${r} 0 1 1 ${cx - r * 0.2} ${cy - r}A${r * 0.8} ${r * 0.8} 0 0 0 ${cx + r * 0.9} ${cy + r * 0.45}z"/></g>`;
  const stars = `<g class="ai-stars"><path d="M52 10l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z"/><path d="M42 4l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" style="animation-delay:-1.2s"/><path d="M58 24l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" style="animation-delay:-2.1s"/></g>`;
  const cloud = (dy = 0, sc = 1) => `<g class="ai-cloud"><path d="${CL}" transform="translate(${32 - 32 * sc} ${dy + 40 - 40 * sc}) scale(${sc})"/></g>`;
  const mask = (dy = 0, sc = 1) => `<mask id="${id}"><rect width="64" height="64" fill="#fff"/><path d="${CL}" transform="translate(${32 - 32 * sc} ${dy + 40 - 40 * sc}) scale(${sc})" fill="#000" stroke="#000" stroke-width="6"/></mask>`;
  const drops = (n, cls) => Array.from({ length: n }, (_, i) => `<line class="${cls}" x1="${24 + i * 8}" y1="50" x2="${22 + i * 8}" y2="56" style="animation-delay:${(-i * 0.37).toFixed(2)}s"/>`).join('');
  const flakes = Array.from({ length: 4 }, (_, i) => `<circle class="ai-flake" cx="${22 + i * 7}" cy="50" r="1.8" style="animation-delay:${(-i * 0.8).toFixed(1)}s"/>`).join('');
  const body = {
    sun: sun(32, 32, 12), moon: moon(30, 34, 15, true) + stars,
    partly: `<defs>${mask(6, 0.9)}</defs><g mask="url(#${id})">${sun(22, 20, 9)}</g>${cloud(6, 0.9)}`,
    partlyNight: `<defs>${mask(6, 0.9)}</defs><g mask="url(#${id})">${moon(22, 22, 11)}</g>${stars}${cloud(6, 0.9)}`,
    cloud: `<g class="ai-cloud2"><path d="${CL}" transform="translate(-12 -14) scale(.7)"/></g>${cloud(2)}`,
    fog: `${cloud(-8)}<g class="ai-fog"><line x1="12" y1="50" x2="46" y2="50"/><line x1="18" y1="56" x2="52" y2="56" style="animation-delay:-1.5s"/></g>`,
    drizzle: cloud(-8) + drops(3, 'ai-drop slow'), rain: cloud(-8) + drops(4, 'ai-drop'),
    snow: cloud(-8) + flakes,
    thunder: cloud(-8) + drops(3, 'ai-drop') + '<path class="ai-bolt" d="M34 42l-6 10h6l-4 9 10-13h-6l4-6z"/>'
  }[k] || cloud();
  return `<svg class="ai ai-${k}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
}
// Vejret i øverste højre hjørne af billed-pauseskærmen: ingen boks – levende ikon, temperatur og vejrtype (højrestillet)
function wxcPaint() {
  const ui0 = document.getElementById('wxcUi'); if (!ui0) return;
  const pl = wxsPlace(); const w = pl && D.wx[pl.id];
  PHS.wxMin = Math.floor(Date.now() / 60000); PHS.wxData = w ? w.fetched : null;
  if (!w) { ui0.innerHTML = ''; return; }
  const sig = [w.now.code, w.now.isDay].join('|'); const keepIcon = ui0.dataset.sig === sig && ui0.querySelector('.ai');
  if (keepIcon) { ui0.querySelector('.wxc-t').textContent = fmtTemp(w.now.temp); ui0.querySelector('.wxc-c').textContent = W.codeText(w.now.code); return; } // ikonet får lov at køre videre uden at starte forfra
  ui0.dataset.sig = sig;
  ui0.innerHTML = `<div class="wxc-a">${animIcon(w.now.code, w.now.isDay, 150)}<div><b class="wxc-t">${fmtTemp(w.now.temp)}</b><span class="wxc-c">${esc(W.codeText(w.now.code))}</span></div></div>`;
}
function wxsPaint(restart) {
  const ui0 = document.getElementById('wxsUi'); const cvEl = document.querySelector('#wxs .wxs-cv'); if (!ui0 || !cvEl) return;
  const pl = wxsPlace(); const w = pl && D.wx[pl.id]; const now = new Date();
  PHS.wxMin = Math.floor(Date.now() / 60000); PHS.wxData = w ? w.fetched : null;
  const clock = phCfg().clock ? `<div class="wxs-clock"><b>${hhmm(now)}</b><span>${esc(cap(DAYS_LONG[now.getDay()]))} ${now.getDate()}. ${esc(MONTHS[now.getMonth()])}</span></div>` : '';
  const placeBtn = pl ? `<div class="wxs-place" data-wxp>${svg('vejr', 26)}<b>${esc(placeLabel(pl))}</b>${settings.places.length > 1 ? '<i>›</i>' : ''}</div>` : '';
  if (!w) { ui0.innerHTML = `<div class="wxs-top">${placeBtn}${clock}</div><div class="wxs-main"><div class="wxs-txt">Henter vejret …</div></div>`; if (restart || !PHS.wxAnim) { WXS.start(cvEl, { kind: 'cloud', isDay: 1, cloud: 50 }); PHS.wxAnim = 1; } return; }
  const hrs = wxsHours(w); const sel = PHS.wxSel >= 0 ? hrs[PHS.wxSel] : null; const day0 = w.days[0] || {};
  const dayOf = (t) => w.days.find((d) => sameDay(d.date, t)) || day0;
  const cur = sel ? { temp: sel.temp, code: sel.code, isDay: sel.isDay, wind: sel.wind, windDir: sel.windDir, rain: sel.rain, cloud: sel.cloud, gust: sel.gust, prob: sel.prob }
    : { ...w.now, cloud: (hrs[0] || {}).cloud, gust: (hrs[0] || {}).gust, prob: (hrs[0] || {}).prob };
  const dd = sel ? dayOf(sel.time) : day0;
  const params = { kind: W.kindOf(cur.code, cur.isDay), isDay: cur.isDay, cloud: cur.cloud == null ? (cur.code >= 3 ? 90 : cur.code === 2 ? 50 : 10) : cur.cloud, rain: cur.rain || 0, wind: cur.wind || 0, windDir: cur.windDir, sunrise: dd.sunrise, sunset: dd.sunset, at: sel ? sel.time.getTime() : Date.now() };
  if (restart || !PHS.wxAnim || !cvEl.width) { WXS.start(cvEl, params); PHS.wxAnim = 1; } else WXS.set(params);
  // Regn den næste tid (kvarterer)
  const qs = (w.quarters || []).filter((q) => q.time.getTime() > Date.now() - 15 * 60000).slice(0, 9); let rainTxt = '';
  if (!sel && qs.length) {
    const wet = (q) => q.rain >= 0.05; const i = qs.findIndex(wet);
    if (wet(qs[0])) { const j = qs.findIndex((q) => !wet(q)); rainTxt = j > 0 ? `Regn nu – holder op ca. kl. ${hhmm(qs[j].time)}` : 'Regn de næste par timer'; }
    else if (i > 0) { const mins = Math.max(5, Math.round((qs[i].time - Date.now()) / 60000 / 5) * 5); rainTxt = `Regn om ca. ${mins} min`; }
    else rainTxt = 'Tørvejr de næste 2 timer';
  }
  const rainBars = !sel && qs.some((q) => q.rain >= 0.05) ? `<div class="wxs-rb">${qs.map((q) => `<i style="height:${Math.min(100, 8 + q.rain * 70)}%" class="${q.rain >= 0.05 ? 'on' : ''}"></i>`).join('')}</div>` : '';
  // De næste 12 timer med temperaturkurve
  const temps = hrs.map((h) => h.temp); const lo = Math.min(...temps); const hi = Math.max(...temps); const rng = Math.max(3, hi - lo);
  const N = hrs.length; const X = (i) => ((i + 0.5) / N) * 1000; const Y = (t) => 92 - ((t - lo) / rng) * 64;
  const pts = hrs.map((h, i) => `${X(i).toFixed(1)},${Y(h.temp).toFixed(1)}`).join(' ');
  const curve = `<svg class="wxs-cu" viewBox="0 0 1000 110" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  const chips = hrs.map((h, i) => `<button class="wxs-h${i === PHS.wxSel ? ' on' : ''}" data-wxh="${i}"><span>${i === 0 ? 'Nu' : pad(h.time.getHours())}</span>${W.weatherIcon(h.code, h.isDay, 34)}<b>${fmtTemp(h.temp)}</b><em>${h.rain >= 0.1 ? num(h.rain) : h.prob >= 30 ? h.prob + '%' : ''}</em></button>`).join('');
  const arrow = cur.windDir == null ? '' : `<i class="wxs-ar" style="transform:rotate(${Math.round(cur.windDir + 180)}deg)">↑</i>`;
  const tile = (l, v, sub) => `<div class="wxs-tile"><small>${l}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
  const tiles = [
    sel ? tile('Regn', cur.rain >= 0.1 ? `${num(cur.rain)} mm` : '0 mm', cur.prob != null ? `${cur.prob}% risiko` : '') : tile('Føles som', fmtTemp(w.now.feels), `Fugt ${Math.round(w.now.humidity || 0)}%`),
    tile('Vind', `${arrow}${num(cur.wind, 0)} m/s`, `${cur.windDir != null ? 'Fra ' + W.windDirText(cur.windDir) : ''}${cur.gust ? ` · stød ${num(cur.gust, 0)}` : ''}`),
    tile(sel ? 'Skyer' : 'Regn i dag', sel ? `${Math.round(cur.cloud || 0)}%` : `${num(day0.rain || 0)} mm`, sel ? '' : day0.prob != null ? `${day0.prob}% risiko` : ''),
    tile(dd.sunrise && Date.now() < +dd.sunrise ? 'Solopgang' : 'Solnedgang', dd.sunrise ? hhmm(Date.now() < +dd.sunrise ? dd.sunrise : dd.sunset) : '–', dd.sunH != null ? `${num(dd.sunH)} t sol` : '')
  ].join('');
  const days = w.days.slice(1, 4).map((d, i) => `<div class="wxs-d"><b>${i === 0 ? 'I morgen' : esc(cap(DAYS_LONG[d.date.getDay()]))}</b>${W.weatherIcon(d.code, 1, 34)}<span>${fmtTemp(d.min)} / <b>${fmtTemp(d.max)}</b></span><em>${d.rain >= 0.1 ? num(d.rain) + ' mm' : ''}</em></div>`).join('');
  ui0.innerHTML = `<div class="wxs-top">${placeBtn}${clock}</div>
  <div class="wxs-main"><div class="wxs-when">${sel ? `Kl. ${pad(sel.time.getHours())}` : 'Lige nu'}</div><div class="wxs-big">${animIcon(cur.code, cur.isDay, 220)}<b>${fmtTemp(cur.temp)}</b></div>
    <div class="wxs-txt">${esc(W.codeText(cur.code))}</div><div class="wxs-hl">↑ ${fmtTemp(dd.max)}&nbsp;&nbsp;↓ ${fmtTemp(dd.min)}</div>
    ${rainTxt ? `<div class="wxs-rain">${esc(rainTxt)}${rainBars}</div>` : ''}</div>
  <div class="wxs-tiles">${tiles}</div>
  <div class="wxs-hours" style="--n:${N}">${curve}<div class="wxs-hr">${chips}</div></div>
  <div class="wxs-days">${days}</div>`;
}
// Musik på pauseskærmen: spiller Sonos (det rum, skærmen hænger i, fx Køkken), fylder musikken skærmen – coveret som en plade, der drejer,
// lysringe og et levende equalizer-bånd. Knappen nederst skifter mellem musik og billeder (valget huskes, samme valg som under Indstillinger → Pauseskærm).
const phMusOn = (c = phCfg()) => (c.mus !== false || PHS.musForce) && svcUsed('musik') && S.state.connected && (() => { const np = S.nowPlaying(); if (np.tv && !PHS.musForce) return false; if (np.playing && (np.title || np.image)) { PHS.musSeen = Date.now(); return true; } return !!PHS.mus && Date.now() - (PHS.musSeen || 0) < 20000; })();
const phMusAvail = () => svcUsed('musik') && S.state.connected && (() => { const np = S.nowPlaying(); return np.playing && !np.tv && (np.title || np.image); })();
const mmss = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(t / 60)}:${pad(t % 60)}`; };
const PM_EQ = Array.from({ length: 44 }, (_, i) => { const r = (k) => Math.abs(Math.sin((i + 1) * 12.9898 * k) * 43758.5453) % 1; return `<i style="--h:${(0.25 + r(1) * 0.75).toFixed(2)};animation-duration:${(0.55 + r(2) * 0.9).toFixed(2)}s;animation-delay:-${(r(3) * 1.4).toFixed(2)}s"></i>`; }).join('');
function phMusTick(c, now) {
  const sv = document.getElementById('phSaver'); if (!sv) return;
  const on = phMusOn(c); let el = document.getElementById('phMus');
  // Knappen "Musik" på billed-pauseskærmen, når der spilles, men musikken er slået fra
  const tg = document.getElementById('phMusTg'); const avail = !on && c.mus === false && phMusAvail();
  if (avail && !tg) sv.insertAdjacentHTML('beforeend', `<button class="pm-tg pm-tg2" id="phMusTg" data-mtg>${svg('musik', 20)}<span>Musik</span></button>`); else if (!avail && tg) tg.remove();
  // Ur, vejr og nyheder skjules kun, mens musikken faktisk vises – tjekkes hvert sekund, så de aldrig bliver hængende skjult
  sv.classList.toggle('mus', !!(on && el)); // altid sand/falsk – en tom værdi ville skifte klassen hvert sekund (ur og vejr blinkede)
  if (!on) { PHS.mus = false; if (el && !el._bye) { el._bye = 1; el.classList.remove('show'); setTimeout(() => { if (!PHS.mus) el.remove(); else el._bye = 0; }, 900); } return; }
  PHS.mus = true;
  const np = S.nowPlaying(); const p = S.position(); const d = new Date(now);
  if (!el) { sv.insertAdjacentHTML('beforeend', '<div class="pm" id="phMus" data-nocap></div>'); el = document.getElementById('phMus'); sv.classList.add('mus'); requestAnimationFrame(() => { if (PHS.mus) el.classList.add('show'); }); }
  if (el._bye) { el._bye = 0; el.classList.add('show'); }
  const sig = [np.title, np.artist, np.image, np.group, (np.next || {}).title].join('|');
  if (el._sig !== sig) {
    el._sig = sig; el._wx = ''; const cov = np.image ? `background-image:url('${esc(np.image)}')` : '';
    el.innerHTML = `<div class="pm-bg"><i style="${cov}"></i></div><div class="pm-shade"></div>
<div class="pm-stage"><div class="pm-rings"><i></i><i></i><i></i></div><div class="pm-disc${cov ? '' : ' none'}"><i style="${cov}">${cov ? '' : svg('musik', 60)}</i></div></div>
<div class="pm-top"><div class="pm-left"><div class="pm-clock"><b id="pmClk"></b><span id="pmDate"></span></div><div class="pm-wx" id="pmWx"></div></div></div>
<div class="pm-viz"></div>
<div class="pm-info"><div class="pm-kick"><b id="pmLeft"></b><span>${svg('musik', 14)} ${esc(np.group || 'Sonos')}</span></div><b class="pm-ti">${esc(np.title || '')}</b><span class="pm-ar">${esc(np.artist || '')}</span>
${np.next && np.next.title ? `<div class="pm-nx"><small>Næste</small><b>${esc(np.next.title)}</b>${np.next.artist ? `<span> · ${esc(np.next.artist)}</span>` : ''}</div>` : ''}</div>
<div class="pm-ctl"><div class="pm-pl"><button class="pm-b" data-mctl="prev" aria-label="Forrige">${fillSvg('prev', 30)}</button><button class="pm-b main" data-mctl="play" aria-label="Afspil/pause" id="pmPlay"></button><button class="pm-b" data-mctl="next" aria-label="Næste">${fillSvg('next', 30)}</button></div>
<div class="pm-vol"><button class="pm-b sm" data-mctl="vdn" aria-label="Lavere">−</button><b id="pmVol"></b><button class="pm-b sm" data-mctl="vup" aria-label="Højere">+</button></div></div>
<div class="pm-tgw"><button class="pm-tg" data-mctl="open">${svg('musik', 20)}<span>Sonos</span></button><button class="pm-tg" data-mtg>${svg('billede', 20)}<span>Billeder</span></button></div>`;
  }
  el.classList.toggle('play', !!np.playing);
  const pl = document.getElementById('pmPlay'); const pk = np.playing ? 'pause' : 'play'; if (pl && pl._k !== pk) { pl._k = pk; pl.innerHTML = fillSvg(pk, 30); }
  const ck = document.getElementById('pmClk'); if (ck) ck.textContent = hhmm(d);
  const dt = document.getElementById('pmDate'); if (dt) dt.textContent = cap(longDate(d));
  // Nedtælling til nummeret er færdigt (radio har ingen længde – så står der bare Spiller nu)
  const lf = document.getElementById('pmLeft'); if (lf) lf.textContent = p ? '−' + mmss(p.dur - p.pos) : 'Spiller nu';
  const bar = document.getElementById('pmBar'); if (bar) bar.style.width = p ? Math.min(100, (p.pos / p.dur) * 100).toFixed(2) + '%' : '0%';
  const vo = document.getElementById('pmVol'); if (vo) vo.textContent = np.volume == null ? '–' : String(np.volume);
  // Vejret (opdateres, når tallene ændrer sig)
  const wx = document.getElementById('pmWx'); const plc = wxsPlace(); const w = plc && D.wx[plc.id];
  if (wx) { const k = w ? [w.now.temp, w.now.code, w.now.isDay, (w.days[0] || {}).max, (w.days[0] || {}).min].join('|') : '';
    if (el._wx !== k) { el._wx = k; wx.innerHTML = w ? `${W.weatherIcon(w.now.code, w.now.isDay, 44)}<b>${fmtTemp(w.now.temp)}</b><span><em>${esc(W.codeText(w.now.code))}</em><small>↑ ${fmtTemp((w.days[0] || {}).max)}  ↓ ${fmtTemp((w.days[0] || {}).min)}</small></span>` : ''; } }
}
function phMusTap(t) {
  const b = t && t.closest && t.closest('[data-mtg],[data-mctl]'); if (!b) return false;
  if (b.dataset.mtg !== undefined) { const c = phCfg(); if (PHS.musForce) { PHS.musForce = false; settings.photos = { ...c, mus: false }; } else settings.photos = { ...c, mus: c.mus === false }; save(); PHS.musSeen = Date.now(); phMusTick(phCfg(), Date.now()); if (ui.page === 'indstillinger') softRender(); return true; }
  const k = b.dataset.mctl;
  if (k === 'open') { setTimeout(() => { phSaverClose(); chapClose(); act.nav({ dataset: { page: 'musik', direct: '1' } }); }, 0); return true; } // til Sonos-afspilleren (skift musik, rum m.m.)
  if (k === 'vup' || k === 'vdn') { const v = Math.max(0, Math.min(100, (S.nowPlaying().volume || 0) + (k === 'vup' ? 4 : -4))); S.state.volume = { ...(S.state.volume || {}), volume: v }; phMusTick(phCfg(), Date.now()); sonosDo(() => S.setVolume(v)); return true; }
  sonosDo(k === 'play' ? S.togglePlay : k === 'next' ? S.next : S.prev); setTimeout(() => phMusTick(phCfg(), Date.now()), 500); return true;
}
// Startside (kun vægskærmen): fem fotoknapper på tværs af skærmen – vises ved start og når pauseskærmen lukkes (billederne toner ind over 1 sekund)
const CHAP = [
  { n: '01', t: 'EasyHome', s: '', page: 'forside', img: 'chap1.jpg' }, // teksten (adressen) og billedet ligger privat i indstillingerne – ikke i koden
  { n: '02', t: 'Aula', s: 'Skole og lektier', page: 'aula', img: 'chap2.jpg', dim: .8 },
  { n: '03', t: 'Sonos', s: 'Musik i huset', page: 'musik', img: 'chap3.jpg', pos: '50% 52%' },
  { n: '04', t: 'Madro', s: 'Madplan og indkøb', page: 'madro', img: 'chap4.jpg', pos: '50% 74%', logo: 'madro-logo.png' }, // Madros eget logo (brugerens fil, uændret)
  { n: '05', t: 'Kalender og aktiviteter', s: 'Familiens aftaler, træning og to dos', page: 'kalender', img: 'chap5.jpg', pos: '50% 45%', dim: .62 }
];
function chapOpen() {
  if (!LY.isHub()) return;
  document.getElementById('chap')?.remove();
  const el = document.createElement('div'); el.id = 'chap'; el.className = 'chap'; el.setAttribute('data-nocap', '');
  const d = new Date();
  el.innerHTML = `<div class="chap-top"><b>${hhmm(d)}</b><span>${esc(cap(longDate(d)))}</span><span class="chap-wx" id="chapWx" data-act="chapGo" data-page="vejr" role="button" aria-label="Vejret"></span><span class="bell-wrap chap-bell" id="bellWrapChap"></span></div>
<div class="chap-list">${CHAP.map((c, i) => { const priv = i === 0 && settings.chapImg1; const sub = i === 0 ? settings.chapSub || '' : c.s;
  return `<button class="chap-t" data-act="chapGo" data-page="${c.page}"><img alt="" style="object-position:${c.pos || '50% 50%'};filter:brightness(${c.dim || .9})"${priv ? ' data-ph1="1"' : ` src="${c.img}?v=${APP_VERSION}"`} onload="this.classList.add('in')" onerror="this.remove()"><i class="chap-sh"></i>
<span class="chap-tx">${c.logo ? `<img class="chap-logo" src="${c.logo}?v=${APP_VERSION}" alt="${esc(c.t)}">` : `<b>${esc(c.t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`}</span>${c.page === 'musik' ? '<span class="chap-vin" data-act="chapMus" aria-label="Vis musikken" hidden><i></i></span>' : ''}${c.page === 'forside' ? '<span class="chap-lys" data-act="chapLys" role="button" aria-label="Lys tændt – gå til lys" hidden><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg><b></b></span>' : ''}<span class="chap-go"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></span></button>`; }).join('')}</div>`;
  document.body.appendChild(el); ui.bellOpen = false; renderBell(); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  // Husets eget billede hentes fra jeres server (bag login) – det ligger ikke i den offentlige kode
  const pi = el.querySelector('img[data-ph1]'); if (pi) { const id = settings.chapImg1; const u = PH.cached(id); if (u) pi.src = u; else PH.url(id).then((x) => { pi.src = x; }).catch(() => pi.remove()); }
  chapVinyl(); chapLights(); chapWeather();
  clearInterval(chapOpen.t); chapOpen.t = setInterval(() => { if (!document.body.contains(el)) { clearInterval(chapOpen.t); return; } const t = el.querySelector('.chap-top>b'); t.textContent = hhmm(new Date()); chapVinyl(); chapLights(); chapWeather(); }, 2000);
}
// Tryk på en besked i startsidens klokke: luk startsiden, så man ser det, beskeden åbner
document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('#chap .bell-pop [data-act]'); if (t && !t.closest('[data-act="msgHide"],[data-act="msgMore"]')) chapClose(); }, true);
// Sonos-knappen: en lille plade drejer, mens der spilles musik – tryk på den åbner musik-pauseskærmen
// Vejret øverst på startsiden: ikon, temperatur, vejrtype og dagens høj/lav (tegnes kun om, når tallene ændrer sig)
// Vejret i toppen – samme på startsiden og i headeren på vægskærmen
function topWxHtml() {
  const pl = settings.places && settings.places[0]; const w = pl && D.wx[pl.id];
  return w ? `${W.weatherIcon(w.now.code, w.now.isDay, 56)}<b>${fmtTemp(w.now.temp)}</b><span><em>${esc(W.codeText(w.now.code))}</em><small>↑ ${fmtTemp((w.days[0] || {}).max)}  ↓ ${fmtTemp((w.days[0] || {}).min)}</small></span>` : '';
}
function chapWeather() {
  ['chapWx', 'hdrWx'].forEach((id) => { const el = document.getElementById(id); if (!el) return; const h = topWxHtml(); if (el._k !== h) { el._k = h; el.innerHTML = h; } });
}
// Lys tændt: lille lysende pære med antal på EasyHome-knappen (som pladen på Sonos)
function chapLights() {
  const v = document.querySelector('#chap .chap-lys'); if (!v) return;
  const n = svcUsed('lys') ? LY.list().filter((l) => l.on && !(Date.now() - (l.seen || 0) > 75000)).length : 0;
  v.hidden = !n; const b = v.querySelector('b'); if (b && b.textContent !== String(n)) b.textContent = n;
}
function chapVinyl() {
  const v = document.querySelector('#chap .chap-vin'); if (!v) return;
  const np = svcUsed('musik') && S.state.connected ? S.nowPlaying() : null; const on = !!(np && np.playing);
  v.hidden = !on; if (!on) return;
  const i = v.firstElementChild; const img = np.image || ''; if (i._img !== img) { i._img = img; i.style.backgroundImage = img ? `url('${img.replace(/'/g, '%27')}')` : ''; }
}
// Glidende overgang: knappens foto glider op og bliver til sidens fotohoved (eller fylder skærmen og toner ud)
function chapFly(im, r) {
  if (!im || !im.src || matchMedia('(prefers-reduced-motion: reduce)').matches) { window.__chapFlying = false; return; }
  setTimeout(() => { if (window.__chapFlying) { window.__chapFlying = false; document.querySelector('#main .auh img')?.classList.add('in'); } }, 2500);
  const f = document.createElement('div'); f.className = 'chap-fly';
  f.innerHTML = `<img alt="" src="${im.src}" style="object-position:${im.style.objectPosition || '50% 50%'};filter:${im.style.filter || 'none'}">`;
  const put = (q, rad) => Object.assign(f.style, { left: q.left + 'px', top: q.top + 'px', width: q.width + 'px', height: q.height + 'px', borderRadius: rad });
  put(r, getComputedStyle(im.parentElement).borderRadius); document.body.appendChild(f);
  const t0 = performance.now();
  const step = () => { const h = document.querySelector('#main .auh'); if (!h && ['aula', 'madro', 'kalender', 'forside'].includes(ui.page) && performance.now() - t0 < 600) return requestAnimationFrame(step); go(h); };
  requestAnimationFrame(() => requestAnimationFrame(step));
  const go = (hero) => {
    const t = hero ? hero.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    f.classList.add('go'); put(t, hero ? '28px' : '0px'); if (hero) auEnter();
    if (hero) f.querySelector('img').style.filter = 'brightness(.8)';
    setTimeout(() => { window.__chapFlying = false; // billedet er landet: sidens eget billede vises først nu, og det glidende toner ud oven på det
      const hi = document.querySelector('#main .auh img'); if (hi) hi.classList.add('in', 'nf');
      f.classList.add('done'); setTimeout(() => f.remove(), 450); }, 720);
  };
}
function chapClose() { const el = document.getElementById('chap'); if (!el) return; const bw = document.getElementById('bellWrapChap'); if (bw) bw.id = ''; ui.bellOpen = false; setTimeout(renderBell, 0); el.classList.remove('show'); el.classList.add('out'); setTimeout(() => el.remove(), 450); }
function phSaverOpen() {
  // Nyt tilfældigt billede hver gang pauseskærmen tændes (ikke det, der stod sidst)
  PHS.idx++; PHS.at = Date.now();
  PHS.saver = true; const el = document.createElement('div'); el.id = 'phSaver'; el.className = 'ph-saver';
  const md = phMode(); const corner = md === 'photos' && phCfg().wx; PHS.wxSel = -1; PHS.wxOn = false; PHS.wxBig = false; PHS.wxAnim = 0;
  el.innerHTML = (md !== 'weather' ? phBox('full') : '') + (corner ? '<div class="wxc" id="wxc" data-wxc><div class="wxc-ui" id="wxcUi"></div></div>' : '') + (md === 'weather' || corner ? '<div class="wxs" id="wxs"><canvas class="wxs-cv"></canvas><div class="wxs-ui" id="wxsUi"></div></div>' : '') + (phCfg().clock ? '<div class="ph-clock" id="phClock"></div>' : '') + '<div class="ph-info" id="phInfo"></div><div class="ph-news" id="phNews"></div>';
  if (phCfg().clock) el.classList.add('tl'); // vejret står under uret (som på musikpauseskærmen)
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('show')); phPaint(true);
  PHS.wxMin = -1; if (corner) wxcPaint(); // vejret tegnes med det samme – også når pauseskærmen åbnes igen inden for samme minut
  phTick();
}
function phSaverClose() { const el = document.getElementById('phSaver'); PHS.saver = false; PHS.mus = false; PHS.musForce = false; if (LY.isHub()) chapOpen(); if (PHS.wxOn) WXS.stop(); PHS.wxOn = false; if (el) { el.classList.remove('show'); setTimeout(() => el.remove(), 400); } }
['pointerdown', 'keydown', 'wheel'].forEach((ev) => document.addEventListener(ev, (e) => {
  PHS.last = Date.now(); US.touch();
  if (BLACK) { e.preventDefault(); e.stopPropagation(); PHS.swallow = Date.now(); blackOff(); return; }
  // Pauseskærm: hold fingeren nede ét sekund (en ring fyldes op, hvor man trykker) = luk. Et kort tryk = næste billede.
  // Trykket når aldrig det, der ligger bagved
  if (PHS.saver) {
    e.preventDefault(); e.stopPropagation(); PHS.swallow = Date.now();
    if (e.type !== 'pointerdown') { phSaverClose(); return; }
    PHS.downEl = e.target; phHoldStart(e.clientX, e.clientY);
  }
}, true));
function phHoldStart(x, y) {
  // Ringen kommer først frem, når fingeren har været nede et øjeblik (et almindeligt tryk viser ingen ring)
  phHoldStop(); PHS.holdAt = Date.now();
  const hold = +(phCfg().holdMs || 1000); const pre = Math.min(250, hold / 4);
  PHS.showT = setTimeout(() => { const r = document.createElement('div'); r.className = 'ph-hold go'; r.style.left = x + 'px'; r.style.top = y + 'px'; r.style.setProperty('--hold', hold + 'ms'); r.style.setProperty('--pre', '-' + pre + 'ms');
    (document.getElementById('phSaver') || document.body).appendChild(r); PHS.holdEl = r; }, pre);
  PHS.holdT = setTimeout(() => { phHoldStop(); phSaverClose(); }, hold);
}
function phHoldStop() { clearTimeout(PHS.holdT); clearTimeout(PHS.showT); PHS.holdT = 0; if (PHS.holdEl) { PHS.holdEl.remove(); PHS.holdEl = null; } }
// Slip før tiden: et kort tryk skifter billede; flyttes fingeren meget, sker der ingenting
// (Android afbryder nogle gange et langt tryk med pointercancel – det ignoreres, så ringen kan fylde helt op)
const phLift = () => {
  if (!PHS.holdT) return; const short = Date.now() - PHS.holdAt < Math.min(250, +(phCfg().holdMs || 1000) / 4); phHoldStop();
  if (short && PHS.saver && phMusTap(PHS.downEl)) { /* musikken håndterede trykket */ }
  else if (short && PHS.saver && PHS.mus) { /* tryk på musikken skifter ikke billede */ }
  else if (short && PHS.saver && (PHS.wxOn || document.getElementById('wxc')) && wxsTap(PHS.downEl)) { /* vejret håndterede trykket */ }
  else if (short && PHS.saver) { PHS.idx++; PHS.at = Date.now(); phPaint(); }
  PHS.swallow = Date.now();
};
// Fingeren løftes: ringen forsvinder (touchend kommer også, selv hvis Android har afbrudt trykket undervejs)
document.addEventListener('pointerup', phLift, true);
document.addEventListener('touchend', phLift, true);
document.addEventListener('contextmenu', (e) => { if (PHS.saver) e.preventDefault(); }, true);
document.addEventListener('click', (e) => { if (PHS.swallow && Date.now() - PHS.swallow < 700) { e.preventDefault(); e.stopPropagation(); PHS.swallow = 0; } }, true);
setInterval(phTick, 1000);
function phSettings() {
  const L = PH.state.list; const al = PH.albums();
  // Hvem tilføjes til: valgt profil (eller fælles) – kan skiftes her
  if (ui.phOwner === undefined) ui.phOwner = settings.me || '';
  const owners = [{ id: '', name: 'Fælles', color: '#64748B' }, ...members().map((m) => ({ id: m.id, name: m.name, color: m.color }))];
  const own = owners.find((o) => o.id === ui.phOwner) || owners[0];
  const ownSel = (kind, id, cur) => `<select class="ph-mv" data-phown="${kind}" data-id="${esc(id)}" aria-label="Flyt til">${owners.map((o) => `<option value="${esc(o.id)}"${(cur || '') === o.id ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select>`;
  const add = `<section class="card wide ph-add"><div class="sechead2"><b>Tilføj billeder</b></div>
    <div class="ph-who"><span class="small muted">Til</span>${owners.map((o) => `<button class="ph-wb${o.id === own.id ? ' on' : ''}" data-act="phOwner" data-v="${esc(o.id)}" style="--c:${esc(o.color)}" aria-pressed="${o.id === own.id}"><i>${esc(o.name.slice(0, 1))}</i>${esc(o.name)}</button>`).join('')}</div>
    <div class="ph-addrow"><input type="url" id="phAlb" inputmode="url" autocomplete="off" placeholder="Link til delt iCloud-album" aria-label="Link til delt iCloud-album"><button class="btn primary" data-act="phAlbAdd" ${ui.phAlbBusy ? 'disabled' : ''}>${ui.phAlbBusy ? 'Henter …' : 'Tilføj album'}</button>
      <label class="btn line ph-up${ui.phUp ? ' busy' : ''}">${ui.phUp ? esc(ui.phUp) : 'Upload billeder'}<input type="file" id="phFile" accept="image/*" multiple hidden ${ui.phUp ? 'disabled' : ''}></label></div>
    ${ui.phAlbErr ? `<div class="small err">${esc(ui.phAlbErr)}</div>` : ''}${PH.state.err ? `<div class="small err">${esc(PH.state.err)}</div>` : ''}
    <details class="howto"><summary>Sådan deler du et album fra iPhone</summary><ol class="small"><li>Fotos → Album → + → Nyt delt album. Giv det et navn, og læg billeder i.</li><li>Åbn albummet → personikonet øverst → slå <b>Offentligt websted</b> til.</li><li>Tryk Del link → Kopiér, og sæt linket ind her.</li><li>Nye billeder i albummet kommer automatisk med inden for et kvarter – eller tryk ↻.</li></ol></details></section>`;
  // Én kasse pr. ejer: album og uploadede billeder
  const group = (o) => {
    const albs = al.filter((a) => (a.by || '') === o.id); const ups = L.filter((p) => !p.url && (p.by || '') === o.id);
    const nAlb = albs.reduce((n, a) => n + ((PH.state.albums[a.t] || {}).n || 0), 0);
    const albRows = albs.map((a) => { const i = PH.state.albums[a.t] || {}; const ps = L.filter((p) => p.album === a.t).slice(0, 4);
      return `<div class="ph-alb"><div class="ph-alb-th">${ps.map((p) => `<img src="${esc(p.poster || p.url)}" alt="" loading="lazy">`).join('')}</div><div class="ph-alb-t"><b>${esc(i.name || a.name || 'iCloud-album')}</b><span class="${i.err ? 'err' : ''}">${i.err ? esc(i.err) : i.n != null ? `iCloud · ${i.n} billeder` : 'Henter …'}</span></div>${ownSel('alb', a.t, a.by)}<button class="btn line" data-act="phAlbSync" data-t="${esc(a.t)}" aria-label="Hent nye billeder">${ui.phAlbSync === a.t ? '…' : '↻'}</button><button class="btn line${ui.phAlbRm === a.t ? ' danger' : ''}" data-act="phAlbRm" data-t="${esc(a.t)}">${ui.phAlbRm === a.t ? 'Fjern?' : 'Fjern'}</button></div>`; }).join('');
    const grid = ups.length ? `<div class="ph-sub">Uploadet · ${ups.length}</div><div class="ph-grid">${ups.map((p) => `<div class="ph-th"><img data-pht="${esc(p.id)}" alt="">${ownSel('up', p.id, p.by)}<button class="ph-rm${ui.phRmAsk === p.id ? ' ask' : ''}" data-act="phRm" data-id="${esc(p.id)}" aria-label="Slet billede">${ui.phRmAsk === p.id ? 'Slet?' : '×'}</button></div>`).join('')}</div>` : '';
    const total = nAlb + ups.length;
    return `<section class="card ph-grp" style="--c:${esc(o.color)}"><div class="ph-gh"><i>${esc(o.name.slice(0, 1))}</i><b>${esc(o.name)}</b><span class="small muted">${albs.length ? `${albs.length} ${albs.length === 1 ? 'album' : 'album'} · ` : ''}${total} ${total === 1 ? 'billede' : 'billeder'}</span></div>
      ${albRows || grid ? albRows + grid : '<div class="small muted">Ingen billeder endnu</div>'}</section>`;
  };
  return add + owners.map(group).join('');
}
async function phUploadFiles(files) {
  const fs = [...files]; if (!fs.length) return; let ok = 0; let bad = 0;
  for (let i = 0; i < fs.length; i++) {
    ui.phUp = `Uploader ${i + 1} af ${fs.length} …`; renderMain(false);
    try { await PH.upload(fs[i], ui.phOwner ?? settings.me ?? ''); ok++; } catch (e) { bad++; PH.state.err = e.message; }
  }
  ui.phUp = ''; if (!bad) PH.state.err = '';
  // Fortæl de andre skærme, at der er nye billeder (deles via indstillingerne – de henter listen med det samme)
  if (ok) { settings.photosRev = Date.now(); PHS.rev = settings.photosRev; save(); }
  toast(bad ? `${ok} uploadet, ${bad} fejlede` : `${ok} ${ok === 1 ? 'billede' : 'billeder'} uploadet`); renderMain(false);
}

/* ---------- Kameraer (UniFi Protect via easyHome-appen) ---------- */
let camT = 0;
function camStart() {
  if (camT || !svcUsed('kamera') || !CM.available()) return;
  CM.status().then(() => softRender());
  // Nye stillbilleder hvert andet sekund, mens kameraerne er på skærmen (opdaterer kun billederne – ikke hele siden)
  let camTick = 0;
  camT = setInterval(() => {
    if (document.hidden || !CM.state.configured || BLACK || PHS.saver) return;
    // Kamera-siden: nyt billede hvert 2. sekund. Kortet på forsiden: hvert 10. sekund (sparer skærmen for arbejde)
    if (ui.page !== 'kamera' && (camTick = (camTick + 1) % 5)) return;
    const imgs = [...document.querySelectorAll('img[data-cam]')]; const ids = [...new Set(imgs.map((i) => i.dataset.cam))];
    ids.forEach((id) => CM.snap(id, imgs.some((i) => i.dataset.cam === id && i.dataset.hq)).then((src) => { if (!src) return; document.querySelectorAll(`img[data-cam="${id}"]`).forEach((i) => { if (i.getAttribute('src') !== src) i.src = src; i.closest('.cam-t')?.classList.add('ok'); }); }));
  }, 2000);
}
const camImg = (c, hq) => `<img data-cam="${esc(c.id)}"${hq ? ' data-hq="1"' : ''} alt="" ${CM.state.snaps[c.id] ? `src="${CM.state.snaps[c.id]}"` : ''}>`;
function camTile(c, hq) {
  const off = c.state && c.state !== 'CONNECTED';
  return `<button class="cam-t${CM.state.snaps[c.id] ? ' ok' : ''}${off ? ' off' : ''}" data-act="camLive" data-id="${esc(c.id)}" aria-label="Se ${esc(c.name)} live">${camImg(c, hq)}<span class="cam-n"><i class="cam-dot"></i>${esc(c.name)}</span>${off ? '<span class="cam-off">Offline</span>' : ''}</button>`;
}
function camEmpty() {
  if (!CM.available()) return 'Kameraerne vises på skærmen med easyHome-appen.';
  if (CM.state.err && !CM.state.configured) return esc(CM.state.err);
  if (!CM.state.checked) return 'Henter …';
  if (!CM.state.configured) return 'Sæt kameraerne op under Indstillinger → Kameraer.';
  return CM.state.err ? esc(CM.state.err) : 'Ingen kameraer fundet.';
}
const camCols = (n, w, h) => { let best = 1, bs = 0; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c); const cw = w / c; const ch = h / r; const s = Math.min(cw, ch * 16 / 9); if (s > bs) { bs = s; best = c; } } return best; };
function pageKamera() {
  camStart();
  const cs = CM.state.cams;
  const top = `<div class="ptitle"><h1>Kameraer</h1>${cs.length > 1 ? `<button class="btn primary cam-all" data-act="camLiveAll">${svg('kamera', 20)} Alle live</button>` : ''}</div>`;
  if (!cs.length) return top + `<section class="card"><div class="empty">${camEmpty()}</div></section>`;
  // Alle kameraer på én skærm uden scroll: vælg det antal kolonner, der giver de største billeder
  const H = Math.max(300, innerHeight - 330); const cols = camCols(cs.length, innerWidth - (settings.navOpen ? 300 : 160), H); const rows = Math.ceil(cs.length / cols);
  return top + `<div class="cam-grid page" style="--cc:${cols};--cr:${rows};height:${H}px">${cs.map((c) => camTile(c, cs.length <= 2)).join('')}</div>`;
}
function wKamera(size, h = 1, wd = 1, x = {}) {
  camStart();
  const all = CM.state.cams; const cs = x.cam ? all.filter((c) => c.id === x.cam) : all;
  const head = cardHead(cs.length === 1 ? cs[0].name : 'Kameraer', all.length > 1 && !x.cam ? `<button class="linkbtn" data-act="camLiveAll">Alle live</button>` : '');
  if (!cs.length) return head + `<div class="empty small">${camEmpty()}</div>`;
  const cols = camCols(cs.length, wd * 16, h * 9);
  return head + `<div class="cam-grid w" style="--cc:${cols}">${cs.map((c) => camTile(c, cs.length === 1 && wd * h >= 6)).join('')}</div>`;
}
function camSettings() {
  const hub = CM.available();
  if (!hub) return `<section class="card wide"><div class="sechead2"><b>Kameraer</b></div><div class="muted small">Sættes op på skærmen med easyHome-appen.</div></section>`;
  const st = CM.state;
  return `<section class="card"><div class="sechead2"><b>UniFi Protect</b>${st.configured ? `<span class="small muted">${esc(st.host)}</span>` : ''}</div>
    <div class="form"><label class="f">Adresse (NVR)<input type="text" id="camHost" inputmode="url" autocomplete="off" placeholder="192.168.1.1" value="${esc(st.host)}"></label>
    <label class="f">API-nøgle<input type="password" id="camKey" autocomplete="off" placeholder="${st.configured ? '•••••••• (gemt i appen)' : ''}"></label></div>
    <div class="row"><button class="btn primary" data-act="camSetup" ${ui.camBusy ? 'disabled' : ''}>${ui.camBusy ? 'Forbinder …' : st.configured ? 'Gem' : 'Forbind'}</button>${st.configured ? `<button class="btn line" data-act="camForget">${ui.camForgetAsk ? 'Tryk igen' : 'Glem'}</button>` : ''}</div>
    ${st.err ? `<div class="small err">${esc(st.err)}</div>` : ''}
    <details class="howto"><summary>Sådan laver du en API-nøgle</summary><ol class="small"><li>Åbn UniFi Protect i browseren.</li><li>Indstillinger → Control Plane → Integrations.</li><li>Tryk Create API Key, giv den et navn (fx easyHome), og kopiér nøglen.</li><li>Sæt den ind her på skærmen sammen med NVR'ens adresse.</li></ol></details></section>
  <section class="card"><div class="sechead2"><b>Kameraer</b>${st.configured ? '<button class="btn line" data-act="camRefresh">Opdater</button>' : ''}</div>${st.cams.length ? `<div class="cam-set">${st.cams.map((c) => `<div class="cam-srow"><i class="cam-dot${c.state && c.state !== 'CONNECTED' ? ' off' : ''}"></i><b>${esc(c.name)}</b><span class="small muted">${esc(c.model || '')}</span></div>`).join('')}</div>` : `<div class="muted small">${st.configured ? 'Ingen kameraer fundet' : 'Ikke forbundet'}</div>`}</section>`;
}
function lysSettings() {
  // Rækkefølgen ligger fast, mens man er på fanen – ellers hopper en lampe, når den omdøbes, og næste række fik det, man skrev
  const sorted = LY.list().slice().sort((a, b) => lyRoomOf(a).localeCompare(lyRoomOf(b), 'da') || lyName(a).localeCompare(lyName(b), 'da'));
  const known = new Set(sorted.map((l) => l.mac));
  if (!ui.lySetOrder || ui.lySetOrder.some((m) => !known.has(m))) ui.lySetOrder = sorted.map((l) => l.mac);
  sorted.forEach((l) => { if (!ui.lySetOrder.includes(l.mac)) ui.lySetOrder.push(l.mac); });
  const byMac = Object.fromEntries(sorted.map((l) => [l.mac, l])); const all = ui.lySetOrder.map((m) => byMac[m]).filter(Boolean);
  const rooms = [...new Set(Object.values(LYN()).map((x) => (x.room || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'da'));
  const hub = LY.isHub();
  const status = hub ? `Denne skærm styrer lyset${LY.state.app ? ' · app ' + esc(LY.state.app) : ''}` : LY.state.hubAt ? `Styres af skærmen med appen · ${esc(relTime(new Date(LY.state.hubAt)))}` : 'Ingen skærm med appen endnu';
  return `<section class="card wide"><div class="sechead2"><b>Grupper på lys-kortet</b></div>
  <div class="choices">${lyRooms().map((r) => { const wr = (settings.lys || {}).wRooms; const on = !Array.isArray(wr) || !wr.length || wr.includes(r.name); return `<button class="pill${on ? ' on' : ''}" data-act="lyWRoom" data-k="${esc(r.name)}" aria-pressed="${on}">${esc(r.name)}</button>`; }).join('')}</div>
</section>
<section class="card wide"><div class="sechead2"><b>Lamper</b><span class="small muted">${status}</span><button class="btn line" data-act="lySearch" ${LY.state.searching ? 'disabled' : ''}>${LY.state.searching ? 'Søger …' : 'Søg efter lamper'}</button></div>
    ${all.length ? `<datalist id="lyRoomsDl">${rooms.map((r) => `<option value="${esc(r)}">`).join('')}</datalist><div class="ly-set">${all.map((l) => `<div class="ly-srow${l.on ? ' on' : ''}" style="--lc:${lyCol(l) || 'transparent'}">
      <i class="ly-bulb">${svg('lys', 18)}</i><input type="text" data-lyname="${l.mac}" value="${esc((LYN()[l.mac] || {}).name || '')}" placeholder="${esc(lyName(l))}" aria-label="Navn"><input type="text" list="lyRoomsDl" data-lyroom="${l.mac}" value="${esc((LYN()[l.mac] || {}).room || '')}" placeholder="Rum" aria-label="Rum">
      <button class="btn line" data-act="lyBlink" data-mac="${l.mac}">Blink</button>${l.color ? `<div class="ly-cal">${[['hyg', 'Hygge'], ['varm', 'Varm']].map(([k, n]) => { const v = lyCal(l.mac, k); return `<span class="small">${n}</span><label class="ly-wbar${v === null ? ' std' : ''}" style="--v:${v === null ? 50 : v}%"><b></b><input type="range" min="0" max="100" step="2" value="${v === null ? 50 : v}" data-lycal="${l.mac}|${k}" aria-label="${n} for ${esc(lyName(l))}"></label><button class="btn line sm" data-act="lyCalStd" data-k="${l.mac}|${k}" ${v === null ? 'disabled' : ''}>Standard</button>`; }).join('')}</div>` : ''}</div>`).join('')}</div>` : `<div class="muted small">${lyEmpty()}</div>`}
    ${LY.state.err ? `<div class="small err">${esc(LY.state.err)}</div>` : ''}
</section>
<section class="card wide"><div class="sechead2"><b>Rækkefølge</b></div>
  <div class="ly-ord">${lyRooms().map((r, i, A) => `<div class="ly-ordr"><b>${esc(r.name)}</b><span class="small muted">${r.lamps.length} ${r.lamps.length === 1 ? 'lampe' : 'lamper'}</span><button class="btn line sm" data-act="lyOrd" data-k="${esc(r.name)}" data-v="-1" ${i ? '' : 'disabled'} aria-label="Flyt ${esc(r.name)} op">↑</button><button class="btn line sm" data-act="lyOrd" data-k="${esc(r.name)}" data-v="1" ${i < A.length - 1 ? '' : 'disabled'} aria-label="Flyt ${esc(r.name)} ned">↓</button></div>`).join('')}</div>
</section>
<section class="card wide"><div class="sechead2"><b>Scener</b></div>
  ${lyScenes().map((sc) => `<div class="ly-scrow"><input type="text" data-lyscn="${esc(sc.id)}" value="${esc(sc.name)}" aria-label="Navn"><span class="small muted">${Object.values(sc.lamps).filter((v) => v.on).length} af ${Object.keys(sc.lamps).length} tændt</span><button class="btn line" data-act="lyScSave" data-id="${esc(sc.id)}">Gem lyset nu</button><button class="btn line" data-act="lyScDel" data-id="${esc(sc.id)}">Slet</button></div>`).join('')}
  ${all.length ? `<div class="ly-scrow"><input type="text" id="lyScNew" placeholder="Ny scene, fx Aftenhygge" aria-label="Navn på ny scene"><span></span><button class="btn" data-act="lyScSave">Gem lyset, som det er nu</button></div>` : ''}
</section>`;
}
/* ---------- Bilen (Tesla) ---------- */
const TEC = '#E11D48';
function loadTesla(force = false) {
  if (!svcUsed('tesla') || !hasProxy()) return;
  if (TE.state.status === null) { TE.state.status = false; TE.status().then(() => { if (TE.state.status && TE.state.status.connected) loadTesla(true); else if (['bilen', 'indstillinger'].includes(ui.page)) softRender(); }).catch(() => { TE.state.status = null; }); return; }
  if (!TE.state.status || !TE.state.status.connected) return;
  TE.load(force).then((ch) => { if (ch && (['bilen', 'forside', 'trafik'].includes(ui.page))) softRender(); });
}
// Pris pr. kWh: timeprisen fra Strøm (inkl. afgifter) – eller en fast pris valgt under Indstillinger
const teslaPrice = (hourTs) => { const f = parseFloat(String((settings.tesla || {}).price || '').replace(',', '.')); if (f > 0) return f; const p = EL.priceAt(new Date(+hourTs)); return p === null || p === undefined ? null : p; };
function teslaCost(sess) { if (!sess || !sess.hours) return null; let c = 0; for (const [h, kwh] of Object.entries(sess.hours)) { const p = teslaPrice(h); if (p === null) return null; c += p * kwh; } return c; }
const teKr = (n) => (n === null || n === undefined ? '–' : n.toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kr');
const kwhTxt = (n) => (+n || 0).toLocaleString('da-DK', { maximumFractionDigits: 1 }) + ' kWh';
function teslaLine(car) {
  const c = car.charge || {}; if (!car.online && !c.at) return car.state === 'asleep' ? 'Sover' : 'Ikke forbundet';
  if (c.state === 'Charging') { const done = c.toFull ? new Date(Date.now() + c.toFull * 60000) : null; return `Lader ${(+c.kw || 0).toLocaleString('da-DK')} kW${done ? ' · færdig ca. ' + hhmm(done) : ''}`; }
  if (c.state === 'Complete') return `Færdig · ${c.limit} %`;
  if (c.state === 'Stopped') return 'Tilsluttet – lader ikke';
  if (c.state === 'NoPower') return 'Tilsluttet – ingen strøm fra boksen';
  if (c.state === 'Starting') return 'Starter opladning …';
  return car.online ? 'Ikke tilsluttet' : 'Sover · ' + (c.state === 'Disconnected' ? 'ikke tilsluttet' : 'sidst set ' + hhmm(new Date(c.at)));
}
const teslaBar = (c) => `<div class="te-bar"><i style="width:${Math.max(0, Math.min(100, c.level || 0))}%"></i>${c.limit ? `<b style="left:${c.limit}%" title="Ladegrænse ${c.limit} %"></b>` : ''}</div>`;
function wBilen(size, h = 1, wd = 1) {
  const st = TE.state.status; const car = TE.state.car;
  if (!st) { if (st === null) loadTesla(); return cardHead('Bilen') + '<div class="empty">Henter …</div>'; }
  if (!st.connected) return cardHead('Bilen') + `<button class="empty mdmsg" data-act="setTabGo" data-tab="bilen">Forbind Tesla under Indstillinger ›</button>`;
  if (!car) return cardHead('Bilen') + `<div class="empty">${TE.state.err ? esc(TE.state.err) : 'Henter …'}</div>`;
  const c = car.charge || {}; const sess = TE.session(); const cost = teslaCost(sess); const charging = c.state === 'Charging';
  const lk = car.lock || {}; const cl = car.climate || {}; const tiny = false; const busy = TE.state.cmdBusy ? ' disabled' : ''; // størrelsen styres af kortets faktiske mål i CSS (container queries);
  // Lås: låst → "Lås op" kræver et ekstra tryk; ulåst → ét tryk låser
  const lock = lk.locked === false ? `<button class="te-wb warn" data-act="teCmd" data-v="lock"${busy}><i>${TI.unlock}</i><span class="lbl">Lås</span></button>`
    : ui.teConfirm === 'unlock' ? `<button class="te-wb danger" data-act="teCmd" data-v="unlock"${busy}><i>${TI.unlock}</i><span class="lbl">Lås op?</span></button>`
      : `<button class="te-wb" data-act="teAsk" data-v="unlock"${busy}><i>${TI.lock}</i><span class="lbl">Lås op</span></button>`;
  const tIn = cl.inside != null ? Math.round(cl.inside) + '°' : ''; const tSet = cl.set != null ? Math.round(cl.set) + '°' : '';
  const clim = `<button class="te-wb${cl.on ? ' on' : ''}" data-act="teCmd" data-v="${cl.on ? 'climate_off' : 'climate_on'}"${busy}><i>${TI.fan}</i><span class="te-wbt"><span class="lbl">${cl.on ? 'Sluk klima' : 'Start klima'}</span>${tIn ? `<small class="lg">Inde ${tIn}${tSet ? ' · mål ' + tSet : ''}</small><small class="sm">${tIn}</small>` : ''}</span></button>`;
  // Nyt bil-kort (inspireret af jeres udklip): billede af bilen, stort batteri-tal, rækkevidde, status for lås/døre og kabel, Lås op + Start klima
  const kind = shapeKind(wd, h); const plugged = !!c.state && c.state !== 'Disconnected';
  const shut = lk.open ? 'dør/klap åben' : lk.windows ? 'vindue åbent' : 'alt lukket';
  const lockTxt = lk.locked === false ? 'Ulåst' : lk.locked ? 'Låst' : '';
  const lockChip = `<span class="tb-chip${lk.locked === false || lk.open || lk.windows ? ' warn' : lk.locked ? ' ok' : ''}"><i class="tb-dot"></i>${lockTxt ? esc(lockTxt) + ' · ' : ''}${esc(shut)}</span>`;
  const plugChip = `<span class="tb-chip${charging ? ' good' : plugged ? ' ok' : ''}"><i class="tb-dot"></i>${charging ? `Lader ${(+c.kw || 0).toLocaleString('da-DK')} kW` : plugged ? 'Tilsluttet' : 'Ikke tilsluttet'}</span>`;
  const photo = (settings.tesla || {}).photo; if (photo) setTimeout(carPhotoFix, 0);
  // Uden eget billede vises intet billede – kortet bruger pladsen til tallet i stedet
  const ph = photo ? `<button class="tb-ph" data-act="nav" data-page="bilen" aria-label="Åbn Bilen" style="background-image:url('${photo}')"></button>` : '';
  const plugTxt = charging ? `lader ${(+c.kw || 0).toLocaleString('da-DK')} kW` : plugged ? 'tilsluttet' : 'ikke tilsluttet';
  const pct = `<span class="tb-pct"><b data-nocap>${c.level ?? '–'}</b><i>%</i>${c.range ? `<small>${c.range} km${kind === 'tiny' ? '' : ' · ' + plugTxt}</small>` : ''}</span>`;
  const lockAct = lk.locked === false ? `data-act="teCmd" data-v="lock"` : ui.teConfirm === 'unlock' ? `data-act="teCmd" data-v="unlock"` : `data-act="teAsk" data-v="unlock"`;
  const lockLbl = lk.locked === false ? 'Lås' : ui.teConfirm === 'unlock' ? 'Lås op?' : 'Lås op';
  const lockB = (ic) => `<button class="tb-b${ui.teConfirm === 'unlock' ? ' danger' : ''}${ic ? ' ic' : ''}" ${lockAct}${busy} aria-label="${lockLbl}">${lk.locked === false ? TI.lock : TI.unlock}${ic ? '' : `<span>${lockLbl}</span>`}</button>`;
  const climB = (ic) => `<button class="tb-b gold${cl.on ? ' on' : ''}${ic ? ' ic' : ''}" data-act="teCmd" data-v="${cl.on ? 'climate_off' : 'climate_on'}"${busy} aria-label="${cl.on ? 'Sluk klima' : 'Start klima'}">${TI.fan}${ic ? '' : `<span>${cl.on ? 'Sluk klima' : 'Start klima'}${tIn && !cl.on ? '' : tIn ? ` · ${tIn}` : ''}</span>`}</button>`;
  const line = `<span class="tb-line">${c.limit ? `<b>Lad til ${c.limit} %</b>` : ''}${charging || plugged ? `${c.limit ? ' · ' : ''}${esc(teslaLine(car))}` : ''}</span>`;
  const err = ui.teErr ? `<span class="te-sub err">${esc(ui.teErr)}</span>` : '';
  const head = cardHead('Bilen', kind === 'tiny' ? '' : lockChip);
  // 1×1: kun batteriet – bil, tal og bjælke (et tryk åbner Bilen)
  if (kind === 'tiny') return head + `<div class="tb tb-tiny${charging ? ' on' : ''}${photo ? '' : ' nophoto'}">${ph}${pct}${teslaBar(c)}</div>`;
  if (kind === 'wide') return head + `<div class="tb tb-wide${charging ? ' on' : ''}${photo ? '' : ' nophoto'}" style="--pw:${wd >= 3 ? 34 : 38}%">${ph}<div class="tb-col"><div class="tb-row">${pct}<span class="tb-icbs">${lockB(true)}${climB(true)}</span></div>${teslaBar(c)}</div></div>`;
  if (kind === 'tall') return head + `<div class="tb tb-tall${charging ? ' on' : ''}${photo ? '' : ' nophoto'}">${ph}${pct}${teslaBar(c)}<div class="tb-btns tbt">${lockB(true)}${climB()}</div>${err}</div>`;
  return head + `<div class="tb tb-big${charging ? ' on' : ''}${photo ? '' : ' nophoto'}">${ph}<div class="tb-row">${pct}</div>${teslaBar(c)}<div class="tb-btns">${lockB()}${climB()}</div>${err}</div>`;
}
// Billede af bilen: tom (gennemsigtig) kant skæres væk, så bilen fylder sin plads på kortet; formindskes til højst 900 px
function carPhotoData(img, alpha) {
  let sx = 0, sy = 0, sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
  if (alpha) { const m = 300 / Math.max(sw, sh); const c0 = document.createElement('canvas'); c0.width = Math.max(1, Math.round(sw * m)); c0.height = Math.max(1, Math.round(sh * m)); const g0 = c0.getContext('2d'); g0.drawImage(img, 0, 0, c0.width, c0.height);
    const d = g0.getImageData(0, 0, c0.width, c0.height).data; let x0 = c0.width, y0 = c0.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c0.height; y++) for (let x = 0; x < c0.width; x++) if (d[(y * c0.width + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= x0) { sx = Math.max(0, (x0 - 1) / m); sy = Math.max(0, (y0 - 1) / m); sw = Math.min(sw - sx, (x1 - x0 + 3) / m); sh = Math.min(sh - sy, (y1 - y0 + 3) / m); } }
  const k = Math.min(1, 900 / Math.max(sw, sh)); const cv = document.createElement('canvas'); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k); cv.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  return alpha ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.85);
}
// Et billede gemt før beskæringen kom: beskær det én gang
function carPhotoFix() {
  const T = settings.tesla || {}; if (!T.photo || T.photoCrop || carPhotoFix.busy) return; carPhotoFix.busy = 1;
  const img = new Image(); img.onload = () => { try { const data = carPhotoData(img, /^data:image\/png/.test(T.photo)); settings.tesla = { ...(settings.tesla || {}), photo: data, photoCrop: 1 }; save(); renderMain(false); } catch (e) { settings.tesla = { ...(settings.tesla || {}), photoCrop: 1 }; save(); } };
  img.src = T.photo;
}
// Batteriring: procent i midten, grøn bue, streg ved ladegrænsen
function teslaRing(c, charging) {
  const lv = Math.max(0, Math.min(100, c.level || 0)); const R = 84; const C = 2 * Math.PI * R; const lim = c.limit || 0;
  const la = (lim / 100) * 2 * Math.PI - Math.PI / 2; const lx = 100 + Math.cos(la) * R; const ly = 100 + Math.sin(la) * R;
  const col = lv <= 15 ? '#E5484D' : lv <= 30 ? '#F59E0B' : '#22C55E';
  return `<svg class="tp-ring${charging ? ' on' : ''}" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="${R}" class="tp-ring-bg"/>
    <circle cx="100" cy="100" r="${R}" class="tp-ring-fg" style="stroke:${col};stroke-dasharray:${(lv / 100) * C} ${C}" transform="rotate(-90 100 100)"/>
    ${lim ? `<line x1="${100 + Math.cos(la) * (R - 14)}" y1="${100 + Math.sin(la) * (R - 14)}" x2="${lx + Math.cos(la) * 6}" y2="${ly + Math.sin(la) * 6}" class="tp-ring-lim"/>` : ''}</svg>`;
}
const TI = {car: '<svg viewBox="0 0 64 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20c0-3 1-5 4-6l9-1c4-5 9-7 16-7 7 0 12 2 17 7l7 1c2 1 3 3 3 6"/><path d="M4 20h6m14 0h16m14 0h4"/><circle cx="17" cy="20" r="5"/><circle cx="47" cy="20" r="5"/><path d="M22 13h22"/></svg>', lock: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', unlock: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.7-1.5"/></svg>', fan: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 12c0-3 1.5-7 4.5-7S20 8 17 10.5 12 12 12 12z"/><path d="M12 12c3 0 7 1.5 7 4.5S16 20 13.5 17 12 12 12 12z"/><path d="M12 12c0 3-1.5 7-4.5 7S4 16 7 13.5 12 12 12 12z"/><path d="M12 12c-3 0-7-1.5-7-4.5S8 4 10.5 7 12 12 12 12z"/></svg>', flash: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>', horn: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10v4h3l6 4V6L6 10H3z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>', wake: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="7"/><path d="M12 10v3l2 2M5 4 2.5 6.5M19 4l2.5 2.5"/></svg>'};
function pageBilen() {
  const st = TE.state.status; const car = TE.state.car;
  const head = (right = '') => `<div class="ptitle"><h1>${esc((car && car.name) || 'Bilen')}</h1>${right}</div>`;
  if (!hasProxy()) return head() + '<div class="empty">Opsæt forbindelsen til jeres server først.</div>';
  if (!st) { if (st === null) loadTesla(); return head() + '<section class="card"><div class="empty">Henter bilen …</div></section>'; }
  if (!st.connected) return head() + `<section class="card"><div class="empty">Tesla er ikke forbundet. <button class="btn primary" data-act="setTabGo" data-tab="bilen">Forbind under Indstillinger</button></div></section>`;
  if (!car) return head() + `<section class="card"><div class="empty">${TE.state.err ? esc(TE.state.err) : 'Henter bilen …'}</div></section>`;
  const c = car.charge || {}; const sess = TE.session(); const cost = teslaCost(sess); const charging = c.state === 'Charging'; const plugged = c.state && c.state !== 'Disconnected';
  const fixed = parseFloat(String((settings.tesla || {}).price || '').replace(',', '.')) > 0;
  const lk = car.lock || {}; const cl = car.climate || {}; const loc = car.loc; const hm = travelHome(); // jeres adresse (fra Trafik), ellers vejrets sted
  const dist = loc && hm ? (() => { const R = 6371, r = Math.PI / 180, a = Math.sin((loc.lat - hm.lat) * r / 2) ** 2 + Math.cos(hm.lat * r) * Math.cos(loc.lat * r) * Math.sin((loc.lon - hm.lon) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(a)); })() : null;
  const where = !loc ? 'Placering ukendt' : loc.speed ? `Kører ${loc.speed} km/t` : dist !== null && dist < 0.15 ? 'Hjemme' : dist !== null ? `${dist < 10 ? dist.toLocaleString('da-DK', { maximumFractionDigits: 1 }) : Math.round(dist)} km fra hjemme` : '';
  // Ude: hvor lang tid tager det at køre hjem lige nu?
  const away = loc && dist !== null && dist >= 0.15; const homeRt = away ? routeCarHome(loc) : null; const homeOk = homeRt && homeRt.found && homeRt.min != null;
  const homeTxt = homeOk ? `${durTxt(homeRt.min)} hjem${homeRt.km ? ' · ' + String(homeRt.km).replace('.', ',') + ' km' : ''}` : '';
  // Kører bilen: ingen knapper, der kan forstyrre køreturen (dyt, blink, lås, klima osv.)
  const driving = !!(loc && (loc.speed > 0 || /^[DR]$/.test(loc.shift || '')));
  // Hvor længe har bilen holdt stille? Seneste måling, hvor km-tælleren ændrede sig (målinger ca. hvert 5.–30. minut)
  const parkedSince = (() => { const sm = (car.drive && car.drive.samples) || []; if (!sm.length) return null; const o = sm[sm.length - 1].o; let k = sm.length - 1; while (k > 0 && Math.abs(sm[k - 1].o - o) < 0.2) k--; return k > 0 ? sm[k].t : null; })();
  const agoTxt = (t) => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.floor(m / 60)} t${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${Math.round(m / 1440)} dage`; };
  const stateHtml = `<div class="tp-state ${driving ? 'drive' : 'park'}"><span class="tp-sbadge">${driving ? '🚗 Kører' : '🅿️ Parkeret'}</span><span class="tp-sinfo">${driving ? `${loc.speed ? loc.speed + ' km/t' : ''}` : parkedSince ? `holdt stille i ${agoTxt(parkedSince)}` : ''}${!away ? (driving ? '' : ' · hjemme') : ''}</span>${homeOk ? `<span class="tp-shome">🏠 <b>${esc(durTxt(homeRt.min))}</b> hjem${homeRt.km ? ' · ' + String(homeRt.km).replace('.', ',') + ' km' : ''}</span>` : ''}</div>`;
  const busy = TE.state.cmdBusy || driving ? ' disabled' : ''; const B = (v) => (TE.state.cmdBusy === v ? ' busy' : '');
  const upd = `<span class="tp-upd">${TE.state.dataAt ? 'Opdateret ' + hhmm(new Date(TE.state.dataAt)) : ''}<button class="tp-rf" data-act="teRefresh" aria-label="Opdatér">↻</button></span>`;
  // Øverst: batteri og status – med de vigtigste knapper lige under
  const chips = [
    lk.locked === false ? ['🔓', 'Ulåst', 'warn'] : lk.locked ? ['🔒', 'Låst', ''] : null,
    ['📍', where, ''],

    cl.inside != null ? ['🌡️', `${Math.round(cl.inside)}° inde`, cl.on ? 'on' : ''] : null,
    lk.sentry ? ['👁️', 'Vagttilstand', ''] : null,
    lk.odo ? ['🛣️', `${lk.odo.toLocaleString('da-DK')} km`, ''] : null,
    !car.online ? ['💤', 'Sover', ''] : null
  ].filter(Boolean).map(([i, t, k]) => `<span class="tp-chip ${k}"><i>${i}</i>${esc(t)}</span>`).join('');
  const lockBtn = lk.locked === false ? `<button class="tp-act warn${B('lock')}" data-act="teCmd" data-v="lock"${busy}><i>${TI.lock}</i><b>Lås bilen</b><small>Bilen er ulåst</small></button>`
    : ui.teConfirm === 'unlock' ? `<button class="tp-act danger${B('unlock')}" data-act="teCmd" data-v="unlock"${busy}><i>${TI.unlock}</i><b>Lås op?</b><small>Tryk igen for at låse op</small></button>`
      : `<button class="tp-act${B('unlock')}" data-act="teAsk" data-v="unlock"${busy}><i>${TI.unlock}</i><b>Lås op</b><small>Bilen er låst</small></button>`;
  const climBtn = `<button class="tp-act${cl.on ? ' on' : ''}${B(cl.on ? 'climate_off' : 'climate_on')}" data-act="teCmd" data-v="${cl.on ? 'climate_off' : 'climate_on'}"${busy}><i>${TI.fan}</i><b>${cl.on ? 'Sluk klima' : 'Start klima'}</b><small>${cl.inside != null ? `Inde ${Math.round(cl.inside)}°${cl.set != null ? ' · mål ' + Math.round(cl.set) + '°' : ''}` : 'Varm eller køl bilen'}</small></button>`;
  const hero = `<section class="card tp-hero${charging ? ' on' : ''}">
    <div class="tp-bat">${teslaRing(c, charging)}<div class="tp-bat-in"><b>${c.level ?? '–'}<small>%</small></b>${c.range ? `<span>${c.range} km</span>` : ''}</div></div>
    <div class="tp-info"><div class="tp-ihead"><div class="tp-name">${esc(car.name || 'Bilen')}</div>${stateHtml}<div class="tp-status">${charging ? '⚡ ' : ''}${esc(teslaLine(car))}</div><div class="tp-chips">${chips}</div></div>
      ${driving ? '<div class="tp-drive">🚗 Bilen kører – knapperne virker igen, når den holder parkeret</div>' : ''}
      <div class="tp-acts${driving ? ' off' : ''}">${lockBtn}${climBtn}
        <button class="tp-act${B('flash')}" data-act="teCmd" data-v="flash"${busy}><i>${TI.flash}</i><b>Blink</b><small>Find bilen</small></button>
        <button class="tp-act${B('honk')}" data-act="teCmd" data-v="honk"${busy}><i>${TI.horn}</i><b>Dyt</b><small>Find bilen</small></button>
        ${!car.online ? `<button class="tp-act${B('wake')}" data-act="teCmd" data-v="wake"${busy}><i>${TI.wake}</i><b>Væk bilen</b><small>Så den svarer</small></button>` : ''}</div>
      ${ui.teErr ? `<div class="tp-err">${esc(ui.teErr === 'signed' ? 'Bilen kræver underskrevne kommandoer.' : ui.teErr)}</div>` : ''}${TE.state.err ? `<div class="tp-err">${esc(TE.state.err)}</div>` : ''}
      ${lk.open ? '<div class="tp-err">⚠️ En dør eller bagklappen står åben</div>' : ''}${lk.windows ? '<div class="tp-err">⚠️ Et vindue står åbent</div>' : ''}</div></section>`;
  // Opladning: start/stop, ladegrænse og hvad den nuværende opladning koster
  const lim = [60, 70, 80, 90, 100].map((v) => `<button class="tp-seg${c.limit === v ? ' on' : ''}" data-act="teLimit" data-v="${v}"${busy}>${v}</button>`).join('');
  const go = charging ? `<button class="tp-go stop${B('stop')}" data-act="teCmd" data-v="stop"${busy}>■ Stop opladning</button>`
    : `<button class="tp-go${B('start')}" data-act="teCmd" data-v="start"${busy || !plugged ? ' disabled' : ''}>⚡ ${plugged ? 'Start opladning' : 'Kablet er ikke sat i'}</button>`;
  const kpi = (v, l) => `<span><b>${v}</b><small>${l}</small></span>`;
  const done = charging && c.toFull ? new Date(Date.now() + c.toFull * 60000) : null;
  const charge = `<section class="card tp-charge"><div class="tp-h"><b>Opladning</b>${sess && sess.kwh ? `<small>${charging ? 'Nu' : 'Seneste'} · startet ${hhmm(new Date(sess.start))}</small>` : ''}</div>
    ${go}
    <div class="tp-kpis">${charging ? kpi(`${(+c.kw || 0).toLocaleString('da-DK')} kW`, 'effekt') + kpi(done ? hhmm(done) : '–', 'færdig') : ''}${sess && sess.kwh ? kpi(esc(kwhTxt(sess.kwh)), 'ladet') + kpi(esc(teKr(cost)), fixed ? 'fast pris' : 'efter timepris') : !charging ? kpi(`${c.limit || '–'} %`, 'ladegrænse') + kpi(c.range ? c.range + ' km' : '–', 'rækkevidde') : ''}</div>
    <div class="tp-limw"><small>Ladegrænse · %</small><div class="tp-segs">${lim}</div></div></section>`;
  // Placering på kort
  const map = `<section class="card tp-loc"><div class="tp-h"><b>${esc(where)}${homeOk ? `<span class="tp-homet">🏠 ${esc(homeTxt)}${homeRt.traffic && homeRt.delayMin >= 3 ? ` <em>+${homeRt.delayMin} min pga. trafik</em>` : ''}</span>` : ''}</b>${loc ? `<a class="linkbtn ext" href="https://maps.apple.com/?ll=${loc.lat},${loc.lon}&q=${encodeURIComponent(car.name || 'Bilen')}" target="_blank" rel="noopener">Åbn i Kort ›</a>` : ''}</div>
    ${loc && hm ? '<div class="tp-map" id="teMap"></div>' : '<div class="empty">Bilen har ikke sendt sin placering endnu.</div>'}${lk.odo ? `<div class="tp-foot">${lk.odo.toLocaleString('da-DK')} km kørt</div>` : ''}</section>`;
  if (loc && hm) setTimeout(() => { const el = document.getElementById('teMap'); if (el) TRM.sync(el, { home: hm, dest: { lat: loc.lat, lon: loc.lon, icon: NAV_LOGO.bilen, car: true }, route: homeOk && homeRt.points ? homeRt.points : null, items: [], flow: false, dark: document.documentElement.style.colorScheme === 'dark' }); }, 0);
  // Tidligere opladninger med en lille søjle pr. opladning
  const hist = TE.sessions(); const mx = Math.max(1, ...hist.map((x) => x.kwh || 0));
  const histHtml = hist.length ? `<section class="card tp-hist"><div class="tp-h"><b>Tidligere opladninger</b><small>${hist.length}</small></div><div class="tp-hl">${hist.map((x) => { const cc = teslaCost(x); const d = new Date(x.start);
    return `<div class="tp-hr"><span class="tp-hd"><b>${esc(cap(DAYS[d.getDay()]))} ${d.getDate()}. ${esc(MONTHS[d.getMonth()].slice(0, 3))}</b><small>kl. ${hhmm(d)}</small></span><span class="tp-hb"><i style="width:${Math.round(((x.kwh || 0) / mx) * 100)}%"></i></span><b>${esc(kwhTxt(x.kwh))}</b><b class="tp-hc">${esc(teKr(cc))}</b></div>`; }).join('')}</div></section>` : '';
  // Forbrug: km og brugte % pr. dag (workeren logger kilometertæller og batteri) → km pr. opladning og Wh/km
  const dv = car.drive || { days: {}, samples: [] }; let use = '';
  {
    const today0 = startOfDay(new Date()); const dayKey = (d) => TD.iso(d);
    const last = (n) => [...Array(n)].map((_, k) => addDays(today0, -(n - 1 - k)));
    const d30 = last(30).map((d) => dv.days[dayKey(d)] || { km: 0, pct: 0 }); const km30 = d30.reduce((a, x) => a + x.km, 0); const pct30 = d30.reduce((a, x) => a + x.pct, 0);
    const ses = TE.sessions().filter((x) => x.from != null && x.to != null && x.to > x.from + 5 && x.kwh);
    const capKwh = ses.length ? ses.reduce((a, x) => a + x.kwh, 0) / ses.reduce((a, x) => a + (x.to - x.from), 0) * 100 : null; // kWh pr. 100 % (inkl. ladetab)
    // Km pr. % batteri: kun dage/stykker uden opladning undervejs (ekm). Ældre dage uden ekm bruges ikke. Reserve: de enkelte målinger.
    const ekm30 = d30.reduce((a, x) => a + (x.ekm || 0), 0); const epct30 = d30.reduce((a, x) => a + (x.ekm ? x.pct : 0), 0);
    const fromSamples = (() => { const sm = dv.samples || []; let km = 0, pct = 0; for (let k = sm.length - 1; k > 0 && km < 400; k--) { const dk = sm[k].o - sm[k - 1].o; const dl = sm[k - 1].l - sm[k].l; if (dk > 0 && dk < 500 && dl >= 0) { km += dk; pct += dl; } } return pct >= 5 ? km / pct : null; })();
    let kmPct = epct30 >= 5 ? ekm30 / epct30 : fromSamples; if (kmPct && (kmPct < 1.5 || kmPct > 9)) kmPct = null; // urealistisk – vis hellere ingenting
    const full = kmPct ? Math.round(kmPct * 100) : null;
    const wh = kmPct && capKwh ? Math.round((capKwh * 10) / kmPct) : null;
    const sinceKm = dv.since && dv.last ? Math.round(dv.last.odo - dv.since.odo) : null; const sincePct = dv.since && dv.last ? Math.max(0, dv.since.level - dv.last.level) : null;
    const d14 = last(14).map((d) => ({ d, km: (dv.days[dayKey(d)] || {}).km || 0 })); const mk = Math.max(1, ...d14.map((x) => x.km));
    // Rækkevidde nu, regnet ud fra forbruget på de seneste 15, 150 og 300 km (kun fald i batteri, mens bilen har kørt)
    const rangeFrom = (target) => { const sm = dv.samples || []; let km = 0, pct = 0;
      // Stykker, hvor bilen er blevet ladet undervejs (batteriet steg), springes helt over – ellers tæller km uden at batteriforbruget gør
      for (let k = sm.length - 1; k > 0 && km < target; k--) { const dk = sm[k].o - sm[k - 1].o; const dl = sm[k - 1].l - sm[k].l; if (dk > 0 && dk < 500 && dl >= 0) { km += dk; pct += dl; } }
      if (km < target * 0.7 || pct < Math.max(2, target / 60) || c.level == null) return null;
      const kmPerPct = km / pct; if (kmPerPct < 1.5 || kmPerPct > 9) return null; // urealistisk (fx afrunding på få km) – vis hellere ingenting
      return Math.round(kmPerPct * c.level); };
    const rng = [15, 150, 300].map((t) => [t, rangeFrom(t)]);
    const rngHtml = `<div class="tp-rng"><b>Km tilbage på batteriet</b><div class="tp-kpis">${rng.map(([t, v]) => kpi(v ? `≈ ${v} km` : '–', `ud fra seneste ${t} km`)).join('')}${c.range ? kpi(`${c.range} km`, 'Teslas eget bud') : ''}</div></div>`;
    use = `<section class="card tp-use"><div class="tp-h"><b>Kørsel og forbrug</b><small>seneste 30 dage</small></div>${rngHtml}
      <div class="tp-rng"><b>Forbrug</b></div><div class="tp-kpis">${kpi(full ? `≈ ${full} km` : '–', 'på en fuld opladning')}${kpi(c.limit && kmPct ? `≈ ${Math.round(kmPct * c.limit)} km` : '–', `ved ${c.limit || 80} % ladegrænse`)}${kpi(wh ? `${wh} Wh/km` : '–', 'forbrug')}${kpi(`${Math.round(km30).toLocaleString('da-DK')} km`, 'kørt')}</div>
      ${sinceKm !== null && !charging ? (() => { const lastS = TE.sessions()[0]; const ld = lastS ? new Date(lastS.start) : null;
        const kwhU = capKwh && sincePct ? (capKwh * sincePct) / 100 : null; const whT = kwhU && sinceKm > 5 ? Math.round((kwhU * 1000) / sinceKm) : null;
        return `<div class="tp-since2"><div class="tp-sh"><b>Siden bilen sidst blev ladet</b>${ld ? `<small>${esc(cap(DAYS[ld.getDay()]))} ${ld.getDate()}. ${esc(MONTHS[ld.getMonth()].slice(0, 3))} kl. ${hhmm(ld)}${lastS.to ? ` · til ${Math.round(lastS.to)} %` : ''}</small>` : ''}</div>
          <div class="tp-kpis">${kpi(`${sinceKm.toLocaleString('da-DK')} km`, 'kørt siden')}${kpi(`${Math.round(sincePct)} %`, 'af batteriet brugt')}${kwhU ? kpi(`≈ ${kwhU.toLocaleString('da-DK', { maximumFractionDigits: 1 })} kWh`, 'strøm brugt') : ''}${whT ? kpi(`${whT} Wh/km`, 'forbrug på de km') : ''}</div></div>`; })() : ''}
      <div class="tp-days">${d14.map((x) => `<span title="${x.d.getDate()}/${x.d.getMonth() + 1}: ${Math.round(x.km)} km"><i style="height:${Math.round((x.km / mk) * 100)}%"></i><small>${cap(DAYS[x.d.getDay()]).slice(0, 1)}</small></span>`).join('')}</div>
      ${!full ? '<div class="tp-foot">Måles fra i dag – tallene kommer, efterhånden som bilen kører og lader.</div>' : ''}</section>`;
  }
  return head(upd) + `<div class="tp fit v2">${hero}${charge}${use}${map}${histHtml.replace('<section class="card tp-hist">', '<section class="card tp-hist" data-n="' + hist.length + '">') || '<section class="card tp-hist"><div class="tp-h"><b>Tidligere opladninger</b></div><div class="empty">Ingen endnu.</div></section>'}</div>`;
}
function teslaSettings() {
  const st = TE.state.status; if (st === null && hasProxy()) loadTesla();
  const base = (settings.proxy.url || '').replace(/\/+$/, ''); const msg = ui.teMsg ? `<div class="small ${ui.teMsg.err ? 'err' : 'muted'}">${esc(ui.teMsg.text)}</div>` : '';
  const guide = `<details class="howto"><summary>Sådan opretter du Tesla-appen</summary><ol class="note">
    <li>Gå til <b>developer.tesla.com/request</b> (eller <b>developer.tesla.com/dashboard</b> → <b>Create new application</b>), og log ind med jeres Tesla-konto.</li>
    <li>Navn og beskrivelse: fx <i>easyHome</i> – til egen brug. Vælg adgang til <b>Køretøjsoplysninger</b>, <b>Køretøjets placering</b>, <b>Køretøjskommandoer</b> og <b>Administration af køretøjsopladning</b>.</li>
    <li><b>Allowed Origin(s)</b>: <code style="user-select:all">${esc(base)}</code></li>
    <li><b>Allowed Redirect URI(s)</b>: <code style="user-select:all">${esc(base + '/tesla/callback')}</code></li>
    <li>Kopiér <b>Client ID</b> og <b>Client Secret</b> herind, og tryk Gem.</li></ol></details>`;
  if (!st || !st.app) return `<section class="card"><b>Bilen (Tesla)</b>
    <div class="form"><label class="f">Client ID<input type="text" id="teId" autocomplete="off"></label><label class="f">Client Secret<input type="password" id="teSecret" autocomplete="new-password"></label></div>
    <div class="row"><button class="btn primary" data-act="teSave">Gem</button></div>${msg}${guide}</section>`;
  if (!st.registered) return `<section class="card"><b>Bilen (Tesla)</b><div class="small err">Ikke registreret hos Tesla endnu.</div>
    <div class="row"><button class="btn primary" data-act="teRegister">Registrér igen</button><button class="btn line" data-act="teReset">Ny Client ID</button></div>${msg}${guide}</section>`;
  if (!st.connected) return `<section class="card"><b>Bilen (Tesla)</b>
    <div class="row"><button class="btn primary" data-act="teLogin">Log ind med Tesla</button><button class="btn line" data-act="teReset">Ny Client ID</button></div>${msg}</section>`;
  const t = settings.tesla || {};
  return `<section class="card"><div class="sechead2"><b>Bilen (Tesla) ✓</b><button class="btn line" data-act="teLogout">Afbryd</button></div>
    <div class="form"><label class="f">Pris pr. kWh<input type="text" inputmode="decimal" data-set="tesla.price" value="${esc(t.price || '')}" placeholder="Timepris fra Strøm"></label></div>${msg}</section>
  <section class="card"><div class="sechead2"><b>Billede af bilen</b>${t.photo ? '<button class="btn line" data-act="tePhotoDel">Fjern</button>' : ''}</div>
    <div class="te-phset">${t.photo ? `<span class="te-phprev" style="background-image:url('${t.photo}')"></span>` : ''}<label class="btn line">${t.photo ? 'Skift billede' : 'Vælg billede'}<input type="file" id="tePhoto" accept="image/*" hidden></label></div>
    <details class="howto"><summary>Tip</summary><div class="note">Et billede af bilen uden baggrund (PNG) ser bedst ud.</div></details></section>`;
}
/* ---------- Børnenes adgang ---------- */
function accessSettings() {
  const A = settings.access || {}; const K = A.kids || {}; const ms = members();
  if (!ms.length) return '';
  const pages = navAll().filter((p) => p.id !== 'forside');
  const rows = ms.map((m) => { const a = K[m.id]; const on = !!a;
    return `<div class="acc-m${on ? ' on' : ''}"><button class="svc2-r${on ? ' on' : ''}" data-act="accToggle" data-id="${esc(m.id)}" role="switch" aria-checked="${on}" style="--tc:${esc(m.color || '#64748B')}"><i class="tab-ic acc-av" style="background:${esc(m.color || '#64748B')}">${esc(initials(m.name))}</i><b>${esc(m.name)}</b><small>${on ? 'Begrænset adgang' : 'Fuld adgang'}</small><span class="tgl" aria-hidden="true"><i></i></span></button>
      ${on ? `<div class="acc-pages">${pages.map((p) => { const ok = !(a.off || []).includes(p.id); return `<button class="chip${ok ? ' accent' : ''}" data-act="accPage" data-id="${esc(m.id)}" data-p="${esc(p.id)}" aria-pressed="${ok}">${ok ? '✓ ' : ''}${esc(p.label)}</button>`; }).join('')}<button class="chip${a.settings ? ' accent' : ''}" data-act="accPage" data-id="${esc(m.id)}" data-p="indstillinger" aria-pressed="${!!a.settings}">${a.settings ? '✓ ' : ''}Indstillinger</button></div>` : ''}</div>`; }).join('');
  return `<section class="card wide"><div class="sechead2"><b>Børnenes adgang</b></div>${rows}
    <div class="form acc-pin"><label class="f">Forældrekode (skift bruger)<input type="password" inputmode="numeric" maxlength="8" autocomplete="new-password" data-accpin value="${esc(A.pin || '')}" placeholder="Ingen"></label></div></section>`;
}
// Forældrekode: lille talfelt oven på alt
function pinAsk(onOk, to) {
  let el = document.getElementById('pinAsk'); if (!el) { el = document.createElement('div'); el.id = 'pinAsk'; el.className = 'scr-ask'; document.body.appendChild(el); }
  el.innerHTML = `<div class="scr-box pin-box" role="dialog" aria-label="Forældrekode"><b>Forældrekode</b><input type="password" inputmode="numeric" maxlength="8" autocomplete="off" id="pinIn"><div class="row"><button class="btn line" data-act="pinCancel">Annullér</button><button class="btn primary" data-act="pinGo">OK</button></div></div>`;
  ui.pinNext = onOk; setTimeout(() => { const i = document.getElementById('pinIn'); if (i) { i.focus(); i.onkeydown = (e) => { if (e.key === 'Enter') act.pinGo(); }; } }, 50);
}
/* ---------- Skærm-profiler ---------- */
const scrWhen = (x) => { const d = new Date(x.at); return `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)} ${hhmm(d)}`; };
function showScreenAsk() {
  let el = document.getElementById('scrAsk'); if (!el) { el = document.createElement('div'); el.id = 'scrAsk'; el.className = 'scr-ask'; document.body.appendChild(el); }
  el.innerHTML = `<div class="scr-box" role="dialog" aria-label="Gendan skærm"><b>Gendan opsætning?</b><div class="scr-list">${(ui.scrList || []).slice(0, 6).map((x) => `<button class="scr-r" data-act="scrRestore" data-id="${esc(x.id)}"><span>${esc(x.name)}</span><small>${esc(scrWhen(x))}</small></button>`).join('')}</div><button class="btn line" data-act="scrNew">Ny skærm</button></div>`;
}
function screenSettings() {
  if (!hasProxy()) return '';
  if (!ui.scrList && !ui.scrLoading) { ui.scrLoading = true; SY.listScreens().then((l) => { ui.scrList = l; ui.scrLoading = false; if (ui.page === 'indstillinger') softRender(); }).catch(() => { ui.scrLoading = false; }); }
  const l = ui.scrList || [];
  return `<section class="card"><div class="sechead2"><b>Skærme</b><span class="small muted">${esc(SY.screenName())}</span></div>
    ${l.length ? `<div class="scr-list">${l.map((x) => `<div class="scr-row"><span><b>${esc(x.name)}</b><small>${esc(scrWhen(x))}</small></span><button class="btn line" data-act="scrRestore" data-id="${esc(x.id)}">Hent</button><button class="tddel" data-act="scrForget" data-id="${esc(x.id)}" aria-label="Glem ${esc(x.name)}">×</button></div>`).join('')}</div>` : '<div class="small muted">Ingen andre skærme gemt.</div>'}</section>`;
}
function loadDbu(force = false) {
  if (!svcUsed('kampklar') || !hasProxy()) return;
  DB.load(force).then((ch) => { if (!ch) return; mergeDbu(); bellRefresh(); if (['kampklar', 'forside', 'kalender', 'indstillinger'].includes(ui.page)) softRender(); });
}
const DBC = '#16A34A';
// Holdet hører til et familiemedlem: valgt under Indstillinger → Forbindelse → KampKlar
const dbuMember = (team) => memberOf(DB.memberOf(team));
const DB_ST = { yes: ['✓', 'Tilmeldt', 'y'], no: ['✕', 'Frameldt', 'n'], open: ['❗', 'Ikke svaret', 'u'] };
function mergeDbu() {
  if (!D.cal) return;
  const other = (D.cal.events || []).filter((e) => !e.db);
  if (!svcUsed('kampklar') || (settings.dbu || {}).inCal === false || !DB.state.connected) { D.cal = { ...D.cal, events: other }; return; }
  // Frameldt (afbud) vises ikke i kalenderen
  const ev = DB.state.activities.filter((a) => a.start && a.state !== 'no').map((a) => { const m = dbuMember(a.team); const pre = a.state === 'open' && !a.locked ? '❗ ' : a.state === 'yes' ? '✓ ' : a.state === 'no' ? '✕ ' : '';
    return { title: pre + (a.name || a.type), start: a.start, end: a.end && a.end > a.start ? a.end : new Date(a.start.getTime() + 90 * 60000), allDay: false, location: a.pool, notes: [a.type, a.meet].filter(Boolean).join('\n'), cal: 'db', color: (m && m.color) || DBC, who: m ? m.name : '', db: true, hsMember: m ? m.id : '' }; });
  D.cal = { ...D.cal, events: other.concat(ev).sort((p, q) => p.start - q.start) };
}
// KampKlar bruger samme layout som Holdsport (hs-*): stor aktivitet til venstre, liste pr. dag til højre
const DB_HS = { yes: 'yes', no: 'no' };
function dbAnswerBtns(a, big) {
  const busy = !!DB.state.pending[a.id]; const D2 = DB.state.details[a.id]; const acts = D2 && D2.actions ? D2.actions : a.state === 'yes' ? ['Frameld'] : a.state === 'no' ? ['Tilmeld'] : ['Tilmeld', 'Frameld'];
  if (a.locked && !acts.length) return '';
  const ask = ui.dbConfirm === a.id;
  const toggle = (cls, icon, label, action, askTxt) => { const can = acts.includes(action) && !busy;
    return `<button class="hs-tg ${cls}${big ? ' big' : ''}${ask ? ' ask' : ''}" data-act="dbToggle" data-id="${a.id}" data-v="${action}" ${can ? '' : 'disabled'} aria-label="${esc(label)}${can ? ' – ' + esc(askTxt) : ''}">${ask ? `<span>${esc(askTxt)}</span>` : `<i>${icon}</i>${big ? `<span>${esc(label)}</span>${can ? `<small>Tryk for at ${action === 'Frameld' ? 'framelde' : 'tilmelde'}</small>` : ''}` : ''}`}</button>`; };
  if (a.state === 'yes') return toggle('yes', '✓', a.my || 'Tilmeldt', 'Frameld', 'Tryk igen for at framelde');
  if (a.state === 'no') return toggle('no', '✕', 'Frameldt', 'Tilmeld', 'Tryk igen for at tilmelde');
  return `<span class="hs-seg${big ? ' big' : ''}">${acts.map((v) => { const cls = v === 'Tilmeld' ? 'yes' : 'no';
    return `<button class="hs-b ${cls}" data-act="dbSign" data-id="${a.id}" data-v="${v}" ${busy ? 'disabled' : ''} title="${v}" aria-label="${v}">${v === 'Tilmeld' ? '✓' : '✕'}${big ? `<span>${v}</span>` : ''}</button>`; }).join('')}</span>`;
}
const dbWho = (a) => { const m = dbuMember(a.team); return m ? `<span class="tdav" style="--c:${esc(m.color)}" title="${esc(m.name)}">${esc(initials(m.name))}</span>` : ''; };
function dbMessages() {
  const ms = DB.state.messages; const seen = ui.dbSeenAt ?? DB.seenAt();
  if (!ms.length) return '<div class="empty">Ingen beskeder fra DBU.</div>';
  const when = (d) => { if (!d) return ''; const m = Math.round((Date.now() - d) / 60000); return m < 60 ? `for ${Math.max(1, m)} min siden` : m < 1440 ? `for ${Math.floor(m / 60)} t siden` : `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`; };
  return `<div class="hs-msgs">${ms.map((m) => { const isNew = m.at && m.at.getTime() > seen; const full = DB.state.msgs[m.id]; const open = ui.dbMsg === m.id;
    return `<section class="card hs-msg${isNew ? ' new' : ''}" style="--tc:${DBC}">
      <div class="hs-msg-h"><span class="hs-msg-k">${m.cat === 'Klub' ? '🏟️ Klub' : '⚽ ' + esc(m.cat || 'KampKlar')}</span><span class="hs-msg-t">${esc(m.kind)}</span>${isNew ? '<b class="hs-nu">Ny</b>' : ''}<span class="hs-msg-w">${esc(when(m.at))}</span></div>
      <button class="hs-msg-title linkish" data-act="dbMsg" data-id="${m.id}">${esc(m.subject)}</button>
      <div class="hs-msg-body">${esc(open && full && full.text ? full.text : m.text).replace(/\n/g, '<br>')}${open && full && full.busy ? '<br><small class="muted">Henter hele beskeden …</small>' : ''}</div>
      <div class="hs-msg-by">${esc(m.from)}</div></section>`; }).join('')}</div>`;
}
function pageKampklar() {
  if (!hasProxy()) return '<div class="empty">KampKlar kræver forbindelsen til jeres server.</div>';
  if (DB.state.connected === false) return '<div class="empty">KampKlar er ikke forbundet. Forbind under Indstillinger → Forbindelse.</div>';
  if (!DB.state.at) { loadDbu(); return `<div class="empty">${DB.state.err ? esc(DB.state.err) : 'Henter fra DBU …'}</div>`; }
  DB.initSeen();
  const seenA = ui.dbSeenShown || DB.seenActs() || []; const seenM = ui.dbSeenAt ?? DB.seenAt();
  if (!ui.dbMarked) { ui.dbMarked = true; setTimeout(() => { DB.markSeen(); bellRefresh(); ui.dbMarked = false; }, 4000); }
  const f = ui.dbWho || '';
  const base = DB.upcoming().filter((a) => !a.end || a.end.getTime() > Date.now()).sort((a, b) => a.start - b.start);
  const need = base.filter((a) => a.state === 'open' && !a.locked);
  const all = base.filter((a) => (f === 'svar' ? a.state === 'open' && !a.locked : !f || a.team === f));
  const nu = DB.state.messages.filter((m) => m.at && m.at.getTime() > seenM).length; const view = ui.dbView || 'akt';
  const seg = `<div class="seg hs-view"><button class="${view === 'akt' ? 'on' : ''}" data-act="dbView" data-v="akt">Aktiviteter</button><button class="${view === 'msg' ? 'on' : ''}" data-act="dbView" data-v="msg">Beskeder${nu ? ` <b class="hs-nu">${nu}</b>` : ''}</button></div>`;
  if (view === 'msg') { if (ui.dbMsg) { const m = DB.state.messages.find((x) => x.id === ui.dbMsg); if (m) DB.message(m).then((ch) => { if (ch && ui.page === 'kampklar') softRender(); }); } return `<div class="hs-page"><div class="hs-bar">${seg}</div>${dbMessages()}</div>`; }
  const teams = DB.state.teams;
  const chips = `<div class="hs-bar">${seg}<div class="tr-chips">${teams.length > 1 || need.length ? `<button class="chip${!f ? ' accent' : ''}" data-act="dbWho" data-k="">Alle</button>` : ''}${teams.length > 1 ? teams.map((t) => { const m = dbuMember(t.team); return `<button class="chip${f === t.team ? ' accent' : ''}" data-act="dbWho" data-k="${esc(t.team)}">${m ? `<span class="tdav" style="--c:${esc(m.color)}">${esc(initials(m.name))}</span>` : ''}${esc(m ? m.name : t.team)}</button>`; }).join('') : ''}${need.length ? `<button class="chip hs-need${f === 'svar' ? ' accent' : ''}" data-act="dbWho" data-k="svar">● ${need.length} mangler svar</button>` : ''}</div></div>`;
  if (!all.length) return `<div class="hs-page">${chips}<div class="empty">${f === 'svar' ? 'Alle aktiviteter er besvaret ✓' : 'Ingen kommende aktiviteter.'}</div></div>`;
  const x = all.find((y) => y.id === ui.dbAct) || all[0];
  DB.details(x).then((ch) => { if (ch && ui.page === 'kampklar') softRender(); });
  const D2 = DB.state.details[x.id] || {};
  const mins = Math.round((x.start - Date.now()) / 60000);
  const until = mins <= 0 ? 'I gang nu' : mins < 60 ? `Om ${mins} min` : mins < 24 * 60 ? `Om ${Math.floor(mins / 60)} t ${mins % 60 ? (mins % 60) + ' min' : ''}` : hsDay(x.start);
  const total = x.yes + x.no + x.open; const pct = total ? (x.yes / total) * 100 : 0;
  const m = dbuMember(x.team); const team = DB.state.teams.find((t) => t.team === x.team) || {};
  const multi = x.end && !sameDay(x.start, x.end);
  const hero = `<section class="card hs-hero ${DB_HS[x.state] || 'none'}" style="--tc:${DBC}">
    <div class="hs-h-top"><span class="hs-h-until">${esc(until)}</span>${m ? `<span class="hs-h-who" style="--c:${esc(m.color)}">${esc(m.name)}</span>` : ''}</div>
    <div class="hs-h-time">${x.allDay ? 'Hele dagen' : hhmm(x.start)}${x.end && !x.allDay ? `<small>–${multi ? hsDay(x.end).toLowerCase() + ' ' : ''}${hhmm(x.end)}</small>` : ''}</div>
    <b class="hs-h-name">${!seenA.includes(x.id) ? '<em class="db-new">Ny</em> ' : ''}${esc(x.name || x.type)}</b>
    <div class="hs-h-team"><i style="background:${DBC}"></i>${esc(x.team)}${team.club ? ' · ' + esc(team.club) : ''}${x.type && x.type !== x.name ? ' · ' + esc(x.type) : ''}</div>
    <div class="hs-h-facts">${x.meet ? `<div><small>Mødetid</small><b>${esc(x.meet.replace(/^Mødetid:?\s*/i, ''))}</b></div>` : ''}${D2.place ? `<div><small>Sted</small><b>${esc(D2.place)}</b></div>` : ''}${x.pool ? `<div><small>Række / pulje</small><b>${esc(x.pool)}</b></div>` : ''}</div>
    <div class="hs-h-att"><div class="hs-h-bar"><i style="width:${pct.toFixed(0)}%"></i></div><span><b>${x.yes}</b> tilmeldt${D2.max ? ' af ' + esc(D2.max) : ''}${x.open ? ` · ${x.open} mangler svar` : ''}${x.no ? ` · ${x.no} frameldt` : ''}${x.coaches ? ` · ${x.coaches} trænere` : ''}</span></div>
    ${D2.desc ? `<p class="hs-h-note">${esc(D2.desc)}</p>` : ''}
    ${ui.dbConfirm === x.id && x.state === 'yes' ? `<input class="db-cmt" id="dbCmt" placeholder="Besked til træneren (valgfri)" value="${esc(ui.dbCmt || '')}" aria-label="Besked til træneren">` : ''}
    <div class="hs-h-ans">${x.state === 'open' ? `<span class="hs-h-st">${x.locked ? '🔒 Lukket for tilmelding' : '❗ Du mangler at svare'}</span>` : ''}${dbAnswerBtns(x, true)}</div>
    ${ui.dbErr ? `<div class="small err">${esc(ui.dbErr)}</div>` : ''}
  </section>`;
  const days = new Map(); all.forEach((y) => { const k = ymd(y.start); if (!days.has(k)) days.set(k, []); days.get(k).push(y); });
  const row = (y) => { const sel = y.id === x.id; return `<div class="hs-row ${DB_HS[y.state] || 'none'}${y.state === 'open' && !y.locked ? ' need' : ''}${sel ? ' sel' : ''}" style="--tc:${DBC}">
    <span class="hs-rt"><b>${y.allDay ? '–' : hhmm(y.start)}</b>${y.meet ? `<small>${esc(y.meet.replace(/^Mødetid:?\s*/i, 'møde '))}</small>` : ''}</span>
    <button class="hs-rm" data-act="dbSel" data-id="${y.id}" aria-pressed="${sel}"><b>${!seenA.includes(y.id) ? '<em class="db-new">Ny</em> ' : ''}${esc(y.name || y.type)}</b><small>${esc(y.type)}${y.pool ? ' · ' + esc(y.pool) : ''}</small><span class="hs-cnt"><i class="y">✓ ${y.yes}</i>${y.no ? `<i class="n">✕ ${y.no}</i>` : ''}${y.open ? `<i class="u">• ${y.open}</i>` : ''}</span></button>
    ${dbWho(y)}${dbAnswerBtns(y)}</div>`; };
  const list = [...days.values()].map((ys) => `<div class="hs-dgrp"><div class="hs-dh">${esc(hsDay(ys[0].start))}</div>${ys.map(row).join('')}</div>`).join('');
  return `<div class="hs-page">${chips}<div class="hs-main">${hero}<section class="card hs-side"><div class="sechead2"><b>Aktiviteter</b><span class="small muted">${all.length}</span></div><div class="hs-scroll">${list}</div></section></div>${DB.state.err ? `<div class="small err">${esc(DB.state.err)}</div>` : ''}</div>`;
}
function dbuSettings() {
  const c = DB.state.connected; const ds = settings.dbu || {};
  if (c === null && hasProxy()) loadDbu();
  if (!c) return `<section class="card"><b>Login</b>
    <div class="form"><label class="f">DBU-brugernavn<input type="text" id="dbUser" autocomplete="username"></label><label class="f">Adgangskode<input type="password" id="dbPass" autocomplete="current-password"></label></div>
    <div class="row"><button class="btn primary" data-act="dbConnect">Forbind KampKlar</button></div>
    ${ui.dbMsgTxt ? `<div class="small ${ui.dbMsgTxt.err ? 'err' : 'muted'}">${esc(ui.dbMsgTxt.text)}</div>` : ''}</section>`;
  return `<section class="card"><div class="sechead2"><b>Forbundet ✓</b><button class="btn line" data-act="dbDisconnect">Afbryd</button></div>
    <div class="hs-map">${DB.state.teams.map((t) => `<label class="f">${esc(t.team)}<select data-dbmap="${esc(t.team)}"><option value="">Hele familien</option>${members().map((m) => `<option value="${m.id}"${DB.memberOf(t.team) === m.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label>`).join('')}</div>
    <button class="svc2-r${ds.inCal !== false ? ' on' : ''}" data-act="dbInCal" role="switch" aria-checked="${ds.inCal !== false}" style="--tc:${DBC}"><i class="tab-ic">${svg('kalender', 18)}</i><b>Vis i kalenderen</b><span class="tgl" aria-hidden="true"><i></i></span></button>
    ${ui.dbMsgTxt ? `<div class="small ${ui.dbMsgTxt.err ? 'err' : 'muted'}">${esc(ui.dbMsgTxt.text)}</div>` : ''}</section>`;
}
/* ---------- Aula ---------- */
function loadAula(force = false) {
  if (!svcUsed('aula') || !hasProxy()) return;
  AU.load(force).then((ch) => { syncHomeworkTodos(); if (!ch) return; mergeAula(); bellRefresh(); if (['aula', 'forside', 'kalender', 'indstillinger'].includes(ui.page)) softRender(); });
}
const AULA_C = '#6366F1';
// Et barn i Aula hører til et familiemedlem: valgt under Indstillinger → Forbindelse → Aula, ellers samme fornavn
const aulaMember = (kid) => { if (!kid) return null; const map = (settings.aula || {}).map || {}; if (map[kid.id] !== undefined) return members().find((m) => m.id === map[kid.id]) || null;
  const f = String(kid.short || kid.name || '').split(' ')[0].toLowerCase(); return members().find((m) => String(m.name || '').split(' ')[0].toLowerCase() === f) || null; };
// Er profilen (hvem er du) et af børnene i Aula? Så vises kun barnets Aula
const aulaKidOf = (memberId) => (memberId ? AU.state.kids.find((k) => { const m = aulaMember(k); return m && m.id === memberId; }) || null : null);
const aulaMeKid = () => aulaKidOf(settings.me);
const aulaKids = (ids) => (ids || []).map((id) => AU.state.kids.find((k) => k.id === id)).filter(Boolean);
function mergeAula() {
  if (!D.cal) return;
  const other = (D.cal.events || []).filter((e) => !e.au);
  const a = settings.aula || {};
  if (!svcUsed('aula') || a.inCal === false || !AU.state.connected) { D.cal = { ...D.cal, events: other }; return; }
  const ev = AU.state.events.filter((x) => x.start && (a.skema || x.type !== 'lesson')).map((x) => { const ks = aulaKids(x.kids); const m = ks.length === 1 ? aulaMember(ks[0]) : null;
    return { title: (x.response === 'waiting' ? '❗ ' : '') + x.title, start: x.start, end: x.end && x.end > x.start ? x.end : new Date(x.start.getTime() + 60 * 60000), allDay: x.allDay, location: x.place, notes: [x.inst, x.creator ? 'Fra ' + x.creator : ''].filter(Boolean).join('\n'), cal: 'aula', color: (m && m.color) || AULA_C, who: ks.map((k) => (k.short || k.name).split(' ')[0]).join(', '), au: true, auKids: x.kids || [] }; });
  D.cal = { ...D.cal, events: other.concat(ev).sort((p, q) => p.start - q.start) };
}
function aulaSettings() {
  const c = AU.state.connected; const a = settings.aula || {};
  if (c === null && hasProxy()) loadAula();
  if (!c) return `<section class="card"><b>Login${AU.state.expired ? ' – log ind igen' : ''}</b>
    <div class="row"><button class="btn primary" data-act="auStart">1 · Log ind med MitID</button></div>
    <div class="form"><label class="f">2 · Adressen efter login<input type="url" id="auUrl" placeholder="https://app-redirect.aula.dk/…" autocomplete="off"></label></div>
    <div class="row"><button class="btn" data-act="auPaste">Indsæt kopieret adresse og forbind</button><button class="btn line" data-act="auFinish">Forbind</button></div>
    <details class="mx-fold"><summary>Sådan gør du</summary><p class="small">Tryk 1 og log ind som forælder. Du ender på en hvid side med knappen "Fortsæt login" – tryk ikke på den. Tryk i adresselinjen øverst (den starter med app-redirect.aula.dk), kopiér hele adressen, kom tilbage hertil og tryk "Indsæt kopieret adresse og forbind".</p></details>
    ${ui.auMsg ? `<div class="small ${ui.auMsg.err ? 'err' : 'muted'}">${esc(ui.auMsg.text)}</div>` : ''}</section>`;
  return `<section class="card"><div class="sechead2"><b>Aula ✓</b><button class="btn line" data-act="auDisconnect">Afbryd</button></div>
    <div class="au-map">${AU.state.kids.map((k) => { const m = aulaMember(k); return `<label class="f">${esc(k.name)}${k.inst ? `<small class="muted"> · ${esc(k.inst)}</small>` : ''}<select data-aumap="${k.id}"><option value="">Ingen profil</option>${members().map((x) => `<option value="${x.id}"${m && m.id === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`; }).join('') || '<div class="small muted">Henter …</div>'}</div>
    <button class="svc2-r${a.inCal !== false ? ' on' : ''}" data-act="auToggle" data-k="inCal" role="switch" aria-checked="${a.inCal !== false}" style="--tc:${AULA_C}"><i class="tab-ic">${svg('kalender', 18)}</i><b>Vis i kalenderen</b><span class="tgl" aria-hidden="true"><i></i></span></button>
    <button class="svc2-r${a.skema ? ' on' : ''}" data-act="auToggle" data-k="skema" role="switch" aria-checked="${!!a.skema}" style="--tc:${AULA_C}"><i class="tab-ic">${svg('skole', 18)}</i><b>Vis skemaet (timer)</b><span class="tgl" aria-hidden="true"><i></i></span></button>
    
    ${AU.state.errors && AU.state.errors.length ? `<div class="small err">${esc(AU.state.errors.join(' · '))}</div>` : ''}
    ${ui.auMsg ? `<div class="small ${ui.auMsg.err ? 'err' : 'muted'}">${esc(ui.auMsg.text)}</div>` : ''}</section>`;
}
const auWhen = (d) => { if (!d) return ''; const k = Math.round((startOfDay(new Date()) - startOfDay(d)) / 86400000); return k === 0 ? 'I dag ' + hhmm(d) : k === 1 ? 'I går ' + hhmm(d) : `${d.getDate()}. ${MONTHS[d.getMonth()].slice(0, 3)}`; };
// Skraldespand til læste Aula-opslag: { [person]: { bin: [id], gone: [id] } }
const auBin = () => { const all = settings.auBin || {}; const x = all[settings.me || ''] || {}; return { bin: x.bin || [], gone: x.gone || [] }; };
// Sedler, man selv har sat et bestemt sted på tavlen (pr. person): { id: { x: 0–1 af bredden, y: px, z } }
const AU_NW = 260;
const auPos = () => (((settings.auPos || {})[settings.me || '']) || {});
const auPosSet = (o) => { settings.auPos = { ...(settings.auPos || {}), [settings.me || '']: o }; save(); };
// Skraldespand til Aula-beskeder (pr. person): { bin: [{id, sub, subject, from, at}] } – tømmes = slettes i Aula
const auMBin = () => (((settings.auMsgBin || {})[settings.me || '']) || []);
const auMBinSet = (l) => { settings.auMsgBin = { ...(settings.auMsgBin || {}), [settings.me || '']: l.slice(-200) }; save(); };
const auMBinIds = () => auMBin().map((x) => x.id);
// Egen rækkefølge på opslagstavlen (pr. person): liste af opslags-id'er
const auOrder = () => (((settings.auOrder || {})[settings.me || '']) || []);
const auOrderSet = (o) => { settings.auOrder = { ...(settings.auOrder || {}), [settings.me || '']: o.slice(0, 300) }; save(); };
const auBinSet = (B) => { settings.auBin = { ...(settings.auBin || {}), [settings.me || '']: { bin: B.bin.slice(-300), gone: B.gone.slice(-500) } }; save(); };
/* Swipe til venstre på en besked: et rødt felt med skraldespand kommer frem – tryk på det for at smide beskeden ud */
(() => {
  const OPEN = 84; let sw = null; let skip = false;
  const closeAll = (except) => document.querySelectorAll('.au-sw.open').forEach((r) => { if (r !== except) { r.classList.remove('open'); const c = r.querySelector('.au-swc'); if (c) c.style.transform = ''; } });
  document.addEventListener('pointerdown', (e) => { const c = e.target.closest && e.target.closest('.au-sw .au-swc'); if (!c || e.button > 0) return;
    const r = c.parentElement; sw = { r, c, x: e.clientX, y: e.clientY, base: r.classList.contains('open') ? -OPEN : 0, on: false, pid: e.pointerId }; });
  document.addEventListener('pointermove', (e) => { if (!sw || e.pointerId !== sw.pid) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 10) return; sw.on = true; closeAll(sw.r); sw.c.style.transition = 'none'; }
    const x = Math.max(-OPEN - 40, Math.min(0, sw.base + dx)); sw.c.style.transform = `translateX(${x}px)`; sw.r.classList.toggle('reveal', x < -4); });
  const up = (e) => { if (!sw || (e && e.pointerId !== sw.pid)) return; const { r, c, on } = sw;
    if (on) { skip = true; setTimeout(() => { skip = false; }, 300); const m = /-?\d+(\.\d+)?/.exec(c.style.transform || ''); const x = m ? +m[0] : 0; c.style.transition = '';
      if (x < -OPEN / 2) { r.classList.add('open'); c.style.transform = `translateX(${-OPEN}px)`; } else { r.classList.remove('open', 'reveal'); c.style.transform = ''; } }
    else if (r.classList.contains('open')) { skip = true; setTimeout(() => { skip = false; }, 300); r.classList.remove('open', 'reveal'); c.style.transform = ''; } // tryk på en åben række lukker den
    sw = null; };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', () => { if (sw) { sw.c.style.transition = ''; sw.c.style.transform = sw.base ? `translateX(${-OPEN}px)` : ''; sw = null; } });
  document.addEventListener('click', (e) => { if (skip && e.target.closest && e.target.closest('.au-sw .au-swc')) { e.stopPropagation(); e.preventDefault(); return; }
    if (!(e.target.closest && e.target.closest('.au-sw'))) closeAll(); }, true);
})();
/* Træk en seddel fra opslagstavlen over i skraldespanden.
   Mus: træk med det samme. Finger: hold et øjeblik (sedlen løfter sig), og træk så – ellers scroller tavlen som normalt. */
(() => {
  let st = null; let skipClick = false;
  // Under træk åbner der sig en stor rund zone om skraldespanden – alt inden for den rammer spanden
  const BIN_ZONE = 95;
  const binAt = (x, y) => { const b = document.querySelector('.au-bin'); if (!b) return null; const r = b.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; return Math.hypot(x - cx, y - cy) < r.width / 2 + BIN_ZONE ? b : null; };
  // Mens man trækker, svæver en kopi af sedlen over hele skærmen (så den ikke skæres af tavlens kant); originalen står tom tilbage
  const lift = () => { if (!st || st.on) return; st.on = true; ui.noteDrag = true;
    const r = st.w.getBoundingClientRect(); const g = st.w.cloneNode(true); g.classList.add('au-ghost', 'lift'); g.removeAttribute('style');
    Object.assign(g.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', margin: '0', zIndex: '95', pointerEvents: 'none' });
    document.body.appendChild(g); st.g = g; st.w.classList.add('ghosted'); const bn = document.querySelector('.au-bin'); if (bn) bn.classList.add('open');
    try { navigator.vibrate && navigator.vibrate(10); } catch (e) { /* ignorer */ } };
  // Seddel under fingeren (ikke den, man trækker) – den nye plads
  const noteAt = (x, y) => { if (!st) return null; const el = document.elementFromPoint(x, y); const t = el && el.closest && el.closest('.au-nw'); return t && t !== st.w && !t.classList.contains('au-ghost') ? t : null; };
  let marked = null; const mark = (t) => { if (t === marked) return; if (marked) marked.classList.remove('drop'); if (t) t.classList.add('drop'); marked = t; };
  const end = (drop) => { if (!st) return; const { w, g, id, on } = st; clearTimeout(st.t); const b = document.querySelector('.au-bin'); if (b) { b.classList.remove('hot'); setTimeout(() => b.classList.remove('open'), drop ? 260 : 0); } const tgt = st.tgt; mark(null);
    const done = () => { if (g) g.remove(); w.classList.remove('ghosted'); ui.noteDrag = false; };
    if (on) { skipClick = true; setTimeout(() => { skipClick = false; }, 350); }
    if (on && !drop && g) { const sc = w.closest('.au-notes'); if (sc) { const cr = sc.getBoundingClientRect(); const gr = g.getBoundingClientRect(); const cs = getComputedStyle(sc);
        const px = gr.left - cr.left - parseFloat(cs.paddingLeft) + sc.scrollLeft; const py = gr.top - cr.top + sc.scrollTop; const span = sc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - AU_NW;
        done(); st = null; act.auPlace(+id, span > 0 ? px / span : 0, py); return; } }
    if (on && drop && g) { g.style.transition = 'transform .22s ease-in, opacity .22s'; const r = drop.getBoundingClientRect(); const gr = g.getBoundingClientRect();
      g.style.transform = `translate(${st.dx + r.left + r.width / 2 - (gr.left + gr.width / 2)}px,${st.dy + r.top + r.height / 2 - (gr.top + gr.height / 2)}px) scale(.08)`; g.style.opacity = '0';
      setTimeout(() => { done(); w.style.display = 'none'; act.auBinPut({ dataset: { id } }); }, 220); }
    else if (on && g) { g.style.transition = 'transform .2s'; g.style.transform = ''; setTimeout(done, 200); }
    else done();
    st = null; };
  document.addEventListener('pointerdown', (e) => {
    const w = e.target.closest && e.target.closest('.au-nw'); if (!w || e.target.closest('.au-read') || e.button > 0) return;
    const n = w.querySelector('.au-note'); const id = n && n.dataset.id; if (!id) return;
    st = { w, id, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: false, touch: e.pointerType !== 'mouse', pid: e.pointerId };
    if (st.touch) st.t = setTimeout(lift, 280);
  });
  document.addEventListener('pointermove', (e) => {
    if (!st || e.pointerId !== st.pid) return; const dx = e.clientX - st.x; const dy = e.clientY - st.y;
    if (!st.on) { if (Math.hypot(dx, dy) < 8) return; clearTimeout(st.t); lift(); } // sedlen følger fingeren med det samme (tavlen rulles ved at trække i et tomt felt)
    st.dx = dx; st.dy = dy; if (st.g) st.g.style.transform = `translate(${dx}px,${dy}px) rotate(${dx / 40}deg) scale(1.04)`;
    const b = document.querySelector('.au-bin'); const hot = !!binAt(e.clientX, e.clientY); if (b) b.classList.toggle('hot', hot);

    // Træk mod tavlens øverste/nederste kant: den scroller med (men ikke når man er ved skraldespanden)
    const sc = st.w.closest('.au-notes'); if (sc && !hot) { const r = sc.getBoundingClientRect(); if (e.clientY > r.bottom - 40 && e.clientX < r.right - 140) sc.scrollTop += 12; else if (e.clientY < r.top + 40) sc.scrollTop -= 12; }
  });
  window.__auHold = (e) => { if (st) e.preventDefault(); }; // mens man trækker, må siden ikke scrolle (sættes kun på opslagstavlen – se bindHold)
  document.addEventListener('pointerup', (e) => { if (!st || e.pointerId !== st.pid) return; end(st.on ? binAt(e.clientX, e.clientY) : null); });
  document.addEventListener('pointercancel', () => { if (st && !st.on) { clearTimeout(st.t); st = null; } else end(null); });
  document.addEventListener('click', (e) => { if (skipClick && e.target.closest && e.target.closest('.au-nw')) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (st && st.touch && e.target.closest && e.target.closest('.au-nw')) e.preventDefault(); });
})();
/* Madro-indkøb: hold fingeren på en vare for at rette den (et kort tryk sætter kryds som før) */
(() => {
  let t = null; let el = null; let x0 = 0; let y0 = 0; let fired = 0;
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('.md-page .md-it[data-act="mdTick"]'); if (!b) return; el = b; x0 = e.clientX; y0 = e.clientY;
    clearTimeout(t); t = setTimeout(() => { fired = Date.now(); ui.mdEdit = b.dataset.id; ui.mdItemDelAsk = false; try { navigator.vibrate && navigator.vibrate(10); } catch (er) { /* ignorer */ } renderMain(false); }, 550); });
  document.addEventListener('pointermove', (e) => { if (el && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) { clearTimeout(t); el = null; } });
  ['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, () => { clearTimeout(t); el = null; }));
  document.addEventListener('click', (e) => { if (fired && Date.now() - fired < 700 && e.target.closest && e.target.closest('.md-it')) { e.stopPropagation(); e.preventDefault(); fired = 0; } }, true);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.md-page .md-it')) e.preventDefault(); });
})();
/* ---------- Aula: fravær – meldes til skolen i MinUddannelse (samme sted som Aulas egen "Meld fravær") ---------- */
const ABS_WHY = [[1, '🤒', 'Sygdom', 'inkl. lægebesøg'], [3, '🏖️', 'Ekstraordinær frihed', 'godkendes af skolen']];
const ABS_CAT = { 1: '🤒', 2: '⚠️', 3: '🏖️', 6: '📝' };
const absLessons = (k, iso) => (k ? AU.state.events.filter((x) => x.type === 'lesson' && x.start && isoDay(x.start) === iso && (x.kids || []).includes(k.id)).sort((a, b) => a.start - b.start) : []);
const absDate = (iso) => { const d = new Date(iso + 'T12:00'); return `${DAYS_LONG[d.getDay()]} d. ${d.getDate()}/${d.getMonth() + 1}`; };
const absDays = () => { const out = []; for (let i = 0; out.length < 10 && i < 20; i++) { const d = addDays(startOfDay(new Date()), i); if (d.getDay() !== 0 && d.getDay() !== 6) out.push(isoDay(d)); } return out; };
const muKidOf = (k) => k && AU.mu.kids.find((m) => m.name.toLowerCase() === auFirst(k).toLowerCase());
const aulaKidOfMu = (m) => m && AU.state.kids.find((k) => auFirst(k).toLowerCase() === m.name.toLowerCase());
const hm = (d, up) => { const m = d.getHours() * 60 + d.getMinutes(); const r = up ? Math.ceil(m / 30) * 30 : Math.floor(m / 30) * 30; return `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`; };
// De valgte timer udfylder altid et sammenhængende stykke (fra første til sidste valgte)
function absSpan(A, k) { const ls = absLessons(k, A.from); const idx = ls.map((x, i) => (A.lessons.includes(x.id) ? i : -1)).filter((i) => i >= 0); if (!idx.length) return []; return ls.slice(Math.min(...idx), Math.max(...idx) + 1); }
const absWhen = (iso) => (iso === isoDay(new Date()) ? 'i dag' : iso === isoDay(addDays(new Date(), 1)) ? 'i morgen' : absDate(iso));
// Forslag til noten (uden datoer – dem har skolen allerede):
// Sygdom hele dagen → "er syg". Sygdom i udvalgte timer → læge/tandlæge (kan skiftes). Frihed → "holder fri hele dagen" eller går tidligere/kommer senere.
const absNvList = (A) => (A.why === 1 && A.mode === 'lessons' ? ['Læge', 'Tandlæge', 'Syg'] : []);
function absNote(A, names, span, all) {
  if (!span.length || !all.length) return A.why === 1 ? `${names} er syg.` : `${names} holder fri ${!A.to || A.to === A.from ? 'hele dagen' : 'i hele perioden'}.`;
  const i0 = all.indexOf(span[0]), i1 = all.indexOf(span[span.length - 1]); const a = hhmm(span[0].start); const back = all[i1 + 1]; const z = back ? hhmm(back.start) : hhmm(span[span.length - 1].end || span[span.length - 1].start);
  const kind = i0 > 0 && i1 === all.length - 1 ? 'early' : i0 === 0 && i1 < all.length - 1 ? 'late' : i0 === 0 ? 'all' : 'mid';
  if (A.why === 3) return kind === 'early' ? `${names} går tidligere hjem kl. ${a}.` : kind === 'late' ? `${names} kommer senere, kl. ${z}.` : kind === 'all' ? `${names} holder fri hele dagen.` : `${names} er væk kl. ${a}–${z}.`;
  const v = absNvList(A)[A.nv || 0] || 'Læge';
  if (v === 'Syg') return kind === 'early' ? `${names} går hjem kl. ${a} pga. sygdom.` : kind === 'late' ? `${names} kommer først kl. ${z} pga. sygdom.` : kind === 'all' ? `${names} er syg.` : `${names} er væk kl. ${a}–${z} pga. sygdom.`;
  const to = v === 'Læge' ? 'til læge' : 'til tandlæge';
  return kind === 'early' ? `${names} skal ${to} og går hjem kl. ${a}.` : kind === 'late' ? `${names} skal ${to} og kommer først kl. ${z}.` : kind === 'all' ? `${names} skal ${to} og er væk hele dagen.` : `${names} skal ${to} og er væk kl. ${a}–${z}.`;
}
function aulaAbsence(kid, kids) {
  if (!AU.mu.at && !AU.mu.busy) AU.loadMu().then(() => { if (ui.page === 'aula') renderMain(false); });
  if (!AU.mu.kids.length) return `<div class="card"><div class="empty">${AU.mu.err ? 'MinUddannelse: ' + esc(AU.mu.err) : 'Henter fravær fra skolen …'}</div></div>`;
  const A = ui.abs = ui.abs || { from: absDays()[0], to: '', why: 1, mode: 'day', lessons: [], note: '' };
  if (!A.sel || !A.sel.length || (kid && A.forKid !== kid.id)) { const m = muKidOf(kid || kids[0]); A.sel = [(m || AU.mu.kids[0]).guid]; A.forKid = kid ? kid.id : null; }
  const color = (m) => { const ak = aulaKidOfMu(m); const mm = ak && aulaMember(ak); return (mm && mm.color) || '#6366F1'; };
  const one = A.sel.length === 1 ? aulaKidOfMu(AU.mu.kids.find((m) => m.guid === A.sel[0])) : null;
  const single = !A.to || A.to === A.from; if (!single || !one) { if (A.mode === 'lessons') { A.mode = 'day'; A.lessons = []; } }
  const lessons = absLessons(one, A.from); const span = A.mode === 'lessons' ? absSpan(A, one) : [];
  const shown = kid ? AU.mu.kids.filter((m) => m.guid === (muKidOf(kid) || {}).guid) : AU.mu.kids;
  const kc = color(AU.mu.kids.find((m) => m.guid === A.sel[0]));
  // 1 · Hvem og hvorfor
  const who = `<div class="ab-step"><span class="ab-n">1</span><div class="ab-kids">${shown.map((m) => `<button class="ab-kid${A.sel.includes(m.guid) ? ' on' : ''}" style="--c:${esc(color(m))}" data-act="absKid" data-v="${m.guid}"><span>${esc(m.name.slice(0, 1))}</span><b>${esc(m.name)}</b><small>${esc(m.klasse)}</small></button>`).join('')}</div>
    <div class="ab-why two">${ABS_WHY.map(([v, ic, l, sub]) => `<button class="ab-w${A.why === v ? ' on' : ''}" data-act="absWhy" data-v="${v}"><i>${ic}</i><span><b>${l}</b><small>${sub}</small></span></button>`).join('')}</div></div>`;
  // 2 · Hvornår: dagstribe og timerne den dag
  const strip = absDays().map((iso) => { const d = new Date(iso + 'T12:00'); const inR = A.to ? iso >= A.from && iso <= A.to : iso === A.from; const n = absLessons(one, iso).length;
    const has = AU.mu.groups.some((g) => g.day === iso && A.sel.includes(g.kid));
    return `<button class="ab-day${inR ? ' on' : ''}${has ? ' has' : ''}" data-act="absDay" data-v="${iso}"><small>${esc(cap(DAYS[d.getDay()]).slice(0, 3))}</small><b>${d.getDate()}</b><i>${n ? n + ' t' : ''}</i></button>`; }).join('');
  const blocks = !single ? `<div class="ab-range">📅 ${esc(absDate(A.from))} – ${esc(absDate(A.to))} · hele dage <button class="linkbtn" data-act="absDay" data-v="${A.from}">Kun én dag</button></div>`
    : !one ? '<div class="ab-range">Hele dagen for begge</div>'
    : lessons.length ? `<div class="ab-mode"><button class="${A.mode !== 'lessons' ? 'on' : ''}" data-act="absMode" data-v="day">Hele dagen</button><button class="${A.mode === 'lessons' ? 'on' : ''}" data-act="absMode" data-v="lessons">Udvalgte timer</button>
      ${A.mode === 'lessons' ? '<span class="ab-quick"><button class="linkbtn" data-act="absQuick" data-v="late">Kommer senere</button><button class="linkbtn" data-act="absQuick" data-v="early">Går tidligt</button></span>' : ''}</div>
      <div class="ab-ls${A.mode === 'lessons' ? ' pick' : ''}">${lessons.map((x) => { const on = A.mode !== 'lessons' || span.includes(x); const t = (x.teachers || []).find((y) => !y.sub) || (x.teachers || [])[0];
        return `<button class="ab-l${on ? ' off' : ''}" data-act="absLesson" data-v="${x.id}"><span class="ab-lt">${hhmm(x.start)}${x.end ? `–${hhmm(x.end)}` : ''}</span><b>${esc(x.title)}</b><small>${esc([x.place, t && (t.i || t.n)].filter(Boolean).join(' · '))}</small><em>${on ? 'Fravær' : ''}</em></button>`; }).join('')}</div>`
    : '<div class="small muted ab-nol">Ingen timer i skemaet den dag</div>';
  const when = `<div class="ab-step"><span class="ab-n">2</span><div class="ab-strip">${strip}<label class="ab-other" title="Anden dato">📆<input type="date" data-abs="pick" aria-label="Anden dato"></label></div>${blocks}</div>`;
  // 3 · Note og send
  const names = AU.mu.kids.filter((m) => A.sel.includes(m.guid)).map((m) => m.name).join(' og ');
  const what = !single ? `${absDate(A.from)} – ${absDate(A.to)}` : span.length ? `${absDate(A.from)} kl. ${hm(span[0].start)}–${hm(span[span.length - 1].end || span[span.length - 1].start, true)}` : `${absDate(A.from)} · hele dagen`;
  if (!A.noteEdited) A.note = absNote(A, names, span, lessons);
  const nv = `<span class="ab-nv">${absNvList(A).map((l, i) => `<button class="${(A.nv || 0) === i && !A.noteEdited ? 'on' : ''}" data-act="absNv" data-v="${i}">${l}</button>`).join('')}</span>`;
  const send = `<div class="ab-foot"><div class="ab-sum"><i>${ABS_WHY.find((w) => w[0] === A.why)[1]}</i><div><b>${esc(names)}</b><small>${esc(cap(what))}</small></div></div>
    <div class="ab-nrow"><textarea class="ab-note" data-abs="note" rows="2" placeholder="Note til skolen" aria-label="Note til skolen">${esc(A.note || '')}</textarea>${nv}</div>
    <div class="ab-send">${A.sent ? `<span class="ab-ok">✓ ${esc(A.sent)}</span>` : ''}${A.err ? `<span class="small err">${esc(A.err)}</span>` : ''}
    <button class="btn big ${A.confirm ? 'danger' : 'primary'}" data-act="absSend" ${A.busy || (A.mode === 'lessons' && !span.length) ? 'disabled' : ''}>${A.busy ? 'Sender …' : A.confirm ? 'Tryk igen for at sende' : '🏫 Send fravær til skolen'}</button></div></div>`;
  // Registreret fravær fra skolen
  const sk = kid ? [(muKidOf(kid) || {}).guid] : AU.mu.kids.map((m) => m.guid);
  const gs = AU.mu.groups.filter((g) => sk.includes(g.kid));
  const nm = (g) => (AU.mu.kids.find((m) => m.guid === g.kid) || {}).name || '';
  const days = (cat) => new Set(gs.filter((g) => g.cat === cat).map((g) => g.kid + g.day)).size;
  const today = isoDay(new Date());
  const lsum = (g) => { if (!g.lessons.length) return 'Hele dagen'; const a = g.lessons[0].n, b = g.lessons[g.lessons.length - 1].n; return `${a === b ? 'Lektion ' + a : 'Lektion ' + a + '–' + b} · ${[...new Set(g.lessons.map((l) => l.fag))].join(', ')}`; };
  const card = (g) => { const d = new Date(g.day + 'T12:00'); const key = g.guids[0];
    return `<div class="ab-log${g.pending ? ' pend' : ''}"><span class="ab-cal"><small>${esc(MONTHS[d.getMonth()].slice(0, 3))}</small><b>${d.getDate()}</b></span>
      <span class="ab-lgt"><b>${ABS_CAT[g.cat] || '📝'} ${esc(g.why)}${kid ? '' : ' · ' + esc(nm(g))}</b><small>${esc(lsum(g))}</small><i>${esc([g.by && 'Meldt af ' + g.by.toLowerCase(), g.pending ? 'afventer godkendelse' : ''].filter(Boolean).join(' · '))}</i></span>
      ${g.del && g.day >= today ? `<button class="chip au-rdb${ui.absDel === key ? ' danger' : ''}" data-act="absDel" data-v="${key}">${ui.absDel === key ? 'Slet?' : '🗑'}</button>` : ''}</div>`; };
  const list = `<section class="card au-col"><div class="ao-h"><i style="--c:#64748B">🗂️</i><b>Fravær i skoleåret${kid ? ' · ' + esc(auFirst(kid)) : ''}</b></div>
    <div class="ab-stats"><span><i>🤒</i><b>${days(1)}</b><small>dage syg</small></span><span><i>🏖️</i><b>${days(3)}</b><small>dage fri</small></span><span><i>⚠️</i><b>${days(2)}</b><small>ulovligt</small></span></div>
    <div class="au-list ab-logs">${gs.slice(0, 60).map(card).join('') || '<div class="empty">Intet fravær registreret</div>'}</div></section>`;
  return `<div class="au-two ab-two"><section class="card au-col ab-form" style="--kc:${esc(kc)}"><div class="ao-h"><i style="--c:#F59E0B">🏫</i><b>Meld fravær</b></div><div class="ab-body">${who}${when}</div>${send}</section>${list}</div>`;
}
/* ---------- Aula: Overblik (forside) – beskeder, dagens skema og lektier i tre vinduer ---------- */
// Aula på vægskærmen: fotohoved (billedet fra startsiden) med det vigtigste lige nu, og en række firkantede knapper
// med ikon, navn og en lille levende linje (fri-tid, nye beskeder, time i gang …)
const AU_IC = {
  over: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  besk: 'M3 6h18v12H3zM3 7l9 6 9-6',
  opslag: 'M9 3h6l-1 6 4 3H6l4-3zM12 12v9',
  skema: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7v5l3 2',
  lektier: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',
  fravaer: 'M12 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM5 21v-1a6 6 0 0 1 9-5M16 16l5 5M21 16l-5 5',
  kal: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4'
};
const auMotion = () => soloMode() && !matchMedia('(prefers-reduced-motion: reduce)').matches;
// Indholdet under knapperne glider ind (d = -1 fra venstre, 1 fra højre, 0 nedefra)
function auSlide(d) {
  if (!auMotion()) return;
  const els = [...document.querySelectorAll('#main .au-solo > :not(.auh):not(.auh-tabs)')];
  els.forEach((el, i) => el.animate([{ opacity: 0, transform: d ? `translateX(${d * 60}px)` : 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
    { duration: 460, delay: i * 50, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
}
// Når billedet fra startsiden er landet: titel, knapper og indhold bygger sig op
function auEnter() {
  if (!auMotion()) return;
  const E = 'cubic-bezier(.2,.7,.2,1)';
  [...document.querySelectorAll('#main .auh-tx > *, #main .auh-kids')].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 380 + i * 70, easing: E, fill: 'backwards' }));
  [...document.querySelectorAll('#main .auh-t')].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(26px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 520 + i * 45, easing: E, fill: 'backwards' }));
  document.querySelector('#main .auh-ind')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 520, fill: 'backwards' });
  [...document.querySelectorAll('#main .au-solo > :not(.auh):not(.auh-tabs)')].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 760 + i * 90, easing: E, fill: 'backwards' }));
}
// Lektier fra ugeplanen til en bestemt dag for et barn (lektier og opgaver – ikke noter). Henter ugen, hvis den mangler.
function auHwDay(k, d) {
  const mon = addDays(startOfDay(d), -((d.getDay() + 6) % 7)); const wk = isoWeekKey(mon); const H = AU.homework[wk];
  if (!H || (!H.busy && Date.now() - H.at > 30 * 60000)) AU.loadHomework(wk).then((ch) => { if (ch && ui.page === 'aula') softRender(); });
  const P = H && (H.persons || []).find((p) => p.kid === k.id || auFirst({ name: p.name }).toLowerCase() === auFirst(k).toLowerCase());
  const D = P && P.days[(d.getDay() + 6) % 7]; return D ? D.tasks.filter((t) => t.type === 'task' || t.type === 'assignment') : [];
}
// Fordel dagens lektier på timerne: et fag får lektien på dagens første time i det fag; resten står nederst
const auNorm = (s) => String(s || '').toLowerCase().replace(/[^a-zæøå0-9]/g, '');
function auHwMatch(ls, tasks) {
  const on = new Map(); const rest = [];
  for (const t of tasks) { const s = auNorm(t.subject); const l = s && ls.find((x) => { const n = auNorm(x.title); return n && (n === s || n.startsWith(s) || s.startsWith(n)); });
    if (l) { if (!on.has(l)) on.set(l, []); on.get(l).push(t); } else rest.push(t); }
  return { on, rest };
}
const AU_HWIC = '<svg class="au-hwic" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Lektier for"><path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/></svg>';
const auHwHtml = (ts) => `<div class="au-lhw">${ts.map((t) => `<span><i>${t.type === 'assignment' ? 'Opgave' : 'Lektier'}</i>${esc(t.text)}</span>`).join('')}</div>`;
function auHero(kid, kids, lockKid, view, unread) {
  const now = new Date(); const who = kid ? [kid] : kids; const today = startOfDay(now);
  const lessons0 = (k, day) => AU.state.events.filter((x) => x.type === 'lesson' && x.start && sameDay(x.start, day) && (x.kids || []).includes(k.id) && !/cancel|aflys/i.test(x.status || '')).sort((a, b) => a.start - b.start);
  const lessons = (k) => lessons0(k, today);
  const dayOf = (k) => { const ls = lessons(k); if (!ls.length) return null; const z = ls[ls.length - 1].end || ls[ls.length - 1].start; return { ls, z, cur: ls.find((x) => x.start <= now && x.end > now), next: ls.find((x) => x.start > now) }; };
  const c = (t) => `<span class="auh-c">${esc(t)}</span>`;
  // Næste skoledag efter i dag: første time (i morgen / mandag …)
  const nextStart = (k) => { for (let i = 1; i <= 10; i++) { const day = addDays(today, i); const ls = lessons0(k, day); if (ls.length) return { at: ls[0].start, when: i === 1 ? 'i morgen' : DAYS_LONG[day.getDay()] }; } return null; };
  // Linjen under titlen: hvornår har børnene fri
  const line = who.map((k) => { const d = dayOf(k); const n = esc(auFirst(k));
    if (!d) { const nx = nextStart(k); return nx ? `${n} møder ${esc(nx.when)} kl. ${c(hhmm(nx.at))}` : `${n} har ingen timer i dag`; }
    if (now >= d.z) { const nx = nextStart(k); return nx ? `${n} møder ${esc(nx.when)} kl. ${c(hhmm(nx.at))}` : `${n} har fri siden ${c(hhmm(d.z))}`; }
    return `${n}${d.cur ? ` har ${esc(d.cur.title)} nu ·` : ''} fri kl. ${c(hhmm(d.z))}`; }).join('<i class="auh-sep"></i>');
  // Små levende linjer på knapperne
  const d0 = who.length === 1 ? dayOf(who[0]) : null;
  const nx0 = who.length === 1 && (!d0 || now >= d0.z) ? nextStart(who[0]) : null;
  const friTxt = who.length === 1 ? (nx0 ? `${nx0.when === 'i morgen' ? 'i morgen' : nx0.when.slice(0, 3)} ${hhmm(nx0.at)}` : d0 ? (now >= d0.z ? 'fri nu' : 'fri ' + hhmm(d0.z)) : 'ingen timer') : `${who.length} børn`;
  const anyCur = who.map(dayOf).filter(Boolean); const cur = anyCur.map((d) => d.cur).find(Boolean); const nxt = anyCur.map((d) => d.next).filter(Boolean).sort((a, b) => a.start - b.start)[0];
  const nxAll = who.map(nextStart).filter(Boolean).sort((a, b) => a.at - b.at)[0];
  const skTxt = cur ? `${cur.title} nu` : nxt ? `næste ${hhmm(nxt.start)}` : nxAll ? `${nxAll.when === 'i morgen' ? 'i morgen' : nxAll.when.slice(0, 3)} ${hhmm(nxAll.at)}` : anyCur.length ? 'fri' : 'ingen timer';
  const B = auBin(); const seen = AU.seenAt();
  const nPost = AU.state.posts.filter((x) => !B.bin.includes(x.id) && !B.gone.includes(x.id) && x.at && x.at.getTime() > seen).length;
  const mon = addDays(today, -((today.getDay() + 6) % 7)); const H = AU.homework[isoWeekKey(mon)];
  const nHw = H && H.persons ? who.reduce((s, k) => { const P = H.persons.find((q) => q.kid === k.id || auFirst({ name: q.name }).toLowerCase() === auFirst(k).toLowerCase()); return s + (P ? P.days.reduce((a, D) => a + (D ? D.tasks.filter((t) => t.type === 'task').length : 0), 0) : 0); }, 0) : null;
  const tabs = [['over', 'Overblik', friTxt, ''], ['besk', 'Beskeder', unread ? `${unread} ${unread === 1 ? 'ny' : 'nye'}` : 'alt læst', unread ? 'hot' : ''], ['opslag', 'Opslag', nPost ? `${nPost} ${nPost === 1 ? 'nyt' : 'nye'}` : '', nPost ? 'hot' : ''],
    ['skema', 'Skema', skTxt, cur ? 'live' : ''], ['lektier', 'Lektier', nHw == null ? '' : nHw ? `${nHw} denne uge` : 'ingen', ''], ['fravaer', 'Fravær', '', ''], ['kal', 'Kalender', '', '']];
  const chips = lockKid ? '' : [{ id: null, name: 'Alle' }].concat(kids).map((k) => `<button class="auh-kid${(kid ? kid.id : null) === k.id ? ' on' : ''}" data-act="auKid" data-v="${k.id || ''}">${esc(k.id ? auFirst(k) : 'Alle')}</button>`).join('');
  return `<section class="auh"><img alt="" src="chap2.jpg?v=${APP_VERSION}"${window.__chapFlying ? ' class="nf"' : window.__auhOk || Date.now() - (window.__chapFlyAt || 0) < 4000 ? ' class="in nf"' : ''} onload="window.__auhOk=1;if(!window.__chapFlying)this.classList.add('in')" onerror="this.remove()"><i class="auh-sh"></i>
    ${chips ? `<div class="auh-kids">${chips}</div>` : ''}<div class="auh-tx"><small>Skole og lektier</small><b>Aula</b><span>${line}</span></div></section>
  <nav class="auh-tabs" style="--n:${tabs.length};--i:${Math.max(0, tabs.findIndex((t) => t[0] === view))}"><i class="auh-ind"></i>${tabs.map(([v, l, s, cls]) => `<button class="auh-t${view === v ? ' on' : ''}" data-act="auView" data-v="${v}"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${AU_IC[v]}"/></svg><b>${l}</b><small class="${cls}">${esc(s)}</small></button>`).join('')}</nav>`;
}
function aulaOverview(kid, kids, forKid) {
  const now = new Date(); const who = kid ? [kid] : kids;
  const lessonsOn = (k, d) => AU.state.events.filter((x) => x.type === 'lesson' && x.start && sameDay(x.start, d) && (x.kids || []).includes(k.id)).sort((a, b) => a.start - b.start);
  // Skoledagen: i dag, hvis der stadig er timer – ellers næste dag med timer
  let day = startOfDay(now);
  for (let i = 0; i < 10; i++) { const d = addDays(startOfDay(now), i); const ls = who.flatMap((k) => lessonsOn(k, d)); if (ls.length && (i > 0 || ls.some((x) => x.end > now))) { day = d; break; } }
  const isToday = sameDay(day, now);
  const dayName = isToday ? 'I dag' : sameDay(day, addDays(startOfDay(now), 1)) ? 'I morgen' : cap(DAYS_LONG[day.getDay()]);
  const color = (k) => { const m = aulaMember(k); return (m && m.color) || '#6366F1'; };
  // Stribe øverst: hvert barn med fremskridt i skoledagen og fri-tid
  const strip = who.map((k) => { const ls = lessonsOn(k, day); if (!ls.length) return `<div class="ao-kid" style="--c:${esc(color(k))}"><span class="ao-av">${esc(auFirst(k).slice(0, 1))}</span><div><b>${esc(auFirst(k))}</b><small>Ingen timer</small></div></div>`;
    const a = ls[0].start; const z = ls[ls.length - 1].end || ls[ls.length - 1].start; const pct = isToday ? Math.max(0, Math.min(100, ((now - a) / (z - a)) * 100)) : 0;
    const cur = isToday && ls.find((x) => x.start <= now && x.end > now); const next = isToday && ls.find((x) => x.start > now);
    const st = !isToday ? `Møder ${hhmm(a)} · fri ${hhmm(z)}` : now < a ? `Møder ${hhmm(a)} · fri ${hhmm(z)}` : now >= z ? `Fri siden ${hhmm(z)}` : cur ? `${cur.title} nu · fri ${hhmm(z)}` : `Pause · fri ${hhmm(z)}`;
    return `<div class="ao-kid" style="--c:${esc(color(k))}"><span class="ao-av">${esc(auFirst(k).slice(0, 1))}</span><div><b>${esc(auFirst(k))}</b><small>${esc(st)}${next && !cur ? '' : ''}</small><span class="ao-prog"><i style="width:${pct.toFixed(0)}%"></i></span></div></div>`; }).join('');
  // Vindue 1: beskeder (ulæste først)
  const grp = auGroups(AU.state.threads.filter((t) => forKid(t.kidIds) && !auMBinIds().includes(t.id))); // svar samles med den oprindelige besked
  const th = grp.slice().sort((a, b) => (a.read - b.read) || (b.at - a.at)).slice(0, 7);
  const nUn = grp.filter((t) => !t.read).length;
  const msgs = `<section class="card ao-win ao-msg"><div class="ao-h"><i style="--c:#6366F1">💬</i><b>Beskeder</b>${nUn ? `<em class="au-n">${nUn} ulæst${nUn === 1 ? '' : 'e'}</em>` : '<small class="muted">Alt er læst ✓</small>'}</div>
    <div class="ao-list">${th.map((t) => `<button class="ao-m${t.read ? '' : ' new'}" data-act="auGo" data-id="${t.id}"><span class="ao-dot"></span><div><b>${esc(t.subject || '(uden emne)')}${t.n > 1 ? `<em class="au-tn" aria-label="${t.n} beskeder i tråden">${t.n}</em>` : ''}</b><small>${esc([t.from, auWhen(t.at)].filter(Boolean).join(' · '))}</small><p>${esc(t.text)}</p></div>${!kid && (t.kidIds || []).length === 1 ? `<span class="ao-tag" style="--c:${esc(color(kids.find((k) => k.id === t.kidIds[0])))}">${esc(auFirst(kids.find((k) => k.id === t.kidIds[0])).slice(0, 1))}</span>` : ''}</button>`).join('') || '<div class="empty">Ingen beskeder</div>'}</div>
    <button class="linkbtn ao-more" data-act="auView" data-v="besk">Alle beskeder ›</button></section>`;
  // Vindue 2: skoleskema som tidslinje (nu-markering og nedtælling til næste time)
  const tl = (k) => { const ls = lessonsOn(k, day); const next = isToday && ls.find((x) => x.start > now); const mins = next ? Math.round((next.start - now) / 60000) : 0; const hw = auHwMatch(ls, auHwDay(k, day));
    return `<div class="ao-tl" style="--c:${esc(color(k))}">${who.length > 1 ? `<div class="ao-tln">${esc(auFirst(k))}</div>` : ''}${next && mins <= 90 ? `<div class="ao-next">Næste: <b>${esc(next.title)}</b> om ${mins} min</div>` : ''}
      ${ls.map((x) => { const st = !isToday ? '' : x.end <= now ? ' done' : x.start <= now ? ' now' : ''; const sub = (x.teachers || []).find((t) => t.sub); const canc = /cancel|aflys/i.test(x.status || '');
        const h = hw.on.get(x); return `<div class="ao-l${st}${sub ? ' sub' : ''}${canc ? ' canc' : ''}${h ? ' hw' : ''}"><span class="ao-t">${hhmm(x.start)}${x.end ? `<small>${hhmm(x.end)}</small>` : ''}</span><span class="ao-bar"></span><div><b>${esc(x.title)}${h ? AU_HWIC : ''}</b><small>${esc([x.place, sub ? 'Vikar: ' + sub.n : (x.teachers || []).map((t) => t.i || t.n).join(', ')].filter(Boolean).join(' · '))}${canc ? ' · Aflyst' : ''}</small>${h ? auHwHtml(h) : ''}</div></div>`; }).join('') || '<div class="small muted">Ingen timer</div>'}${hw.rest.length ? `<div class="ao-l hw"><span class="ao-t"></span><span class="ao-bar"></span><div><b>${esc(hw.rest.map((t) => t.subject || 'Lektier').filter((v, i, a) => a.indexOf(v) === i).join(', '))}${AU_HWIC}</b>${auHwHtml(hw.rest)}</div></div>` : ''}${(() => { const L = lessonsOn(k, day).filter((e) => !/cancel|aflys/i.test(e.status || '')); const z = L.length && (L[L.length - 1].end || L[L.length - 1].start); return z && ls.length && ls[ls.length - 1] === lessonsOn(k, day)[lessonsOn(k, day).length - 1] ? `<div class="ao-fri">Fri kl. ${hhmm(z)}</div>` : ''; })()}</div>`; };
  const sched = `<section class="card ao-win ao-sk"><div class="ao-h"><i style="--c:#0EA5E9">🗓️</i><b>Skema · ${esc(dayName)}</b><small class="muted">${day.getDate()}. ${esc(MONTHS[day.getMonth()])}</small></div>
    <div class="ao-tls${who.length > 1 ? ' two' : ''}">${who.map(tl).join('')}</div><button class="linkbtn ao-more" data-act="auView" data-v="skema">Hele ugen ›</button></section>`;
  // Vindue 3: hele ugens lektier (Meebook) – ugen for skoledagen; dage, der er gået, nedtones, og i dag/i morgen fremhæves
  const mon = addDays(day, -((day.getDay() + 6) % 7)); const wk = isoWeekKey(mon); const H = AU.homework[wk];
  if (!H || (!H.busy && Date.now() - H.at > 30 * 60000)) AU.loadHomework(wk).then((ch) => { if (ch && ui.page === 'aula') softRender(); });
  const TYPE = { task: ['Lektie', '#E5484D'], assignment: ['Opgave', '#F59E0B'], comment: ['Note', '#64748B'] };
  const person = (k) => H && (H.persons || []).find((p) => p.kid === k.id || auFirst({ name: p.name }).toLowerCase() === auFirst(k).toLowerCase());
  const loading = !H || (H.busy && !H.persons);
  const today0 = startOfDay(now); const tom0 = addDays(today0, 1);
  const hwRows = [0, 1, 2, 3, 4].map((i) => { const d = addDays(mon, i);
    const items = who.flatMap((k) => { const P = person(k); const D = P && P.days[i]; return D ? D.tasks.filter((t) => !(settings.aula || {}).hideNotes || t.type !== 'comment').map((t) => ({ k, t })) : []; });
    const lbl = sameDay(d, today0) ? 'I dag' : sameDay(d, tom0) ? 'I morgen' : cap(DAYS_LONG[d.getDay()]);
    const cls = d < today0 ? ' past' : sameDay(d, today0) || sameDay(d, tom0) ? ' soon' : '';
    if (!items.length) return `<div class="ao-hwd${cls} none"><div class="ao-hwl">${esc(lbl)} <small>${d.getDate()}/${d.getMonth() + 1} · intet</small></div></div>`;
    return `<div class="ao-hwd${cls}"><div class="ao-hwl">${esc(lbl)} <small>${d.getDate()}/${d.getMonth() + 1}</small><em>${items.length}</em></div>${items.map(({ k, t }) => { const T = TYPE[t.type] || ['Info', '#64748B']; return `<div class="ao-hw" style="--tc:${T[1]}"><div class="ao-hwh"><i>${T[0]}</i>${t.subject ? `<b>${esc(t.subject)}</b>` : ''}${who.length > 1 ? `<span class="ao-tag" style="--c:${esc(color(k))}">${esc(auFirst(k).slice(0, 1))}</span>` : ''}</div><p>${esc(t.text)}</p></div>`; }).join('') || '<div class="small muted ao-none">Intet</div>'}</div>`; }).join('');
  const hw = `<section class="card ao-win ao-hwx"><div class="ao-h"><i style="--c:#E5484D">📚</i><b>Lektier · uge ${isoWeek(mon)}</b><button class="chip${(settings.aula || {}).hideNotes ? ' accent' : ''} ao-notes" data-act="auNotes">${(settings.aula || {}).hideNotes ? '✓ Uden noter' : 'Skjul noter'}</button></div><div class="ao-list">${loading ? '<div class="empty">Henter lektier …</div>' : H && H.err && !(H.persons || []).length ? `<div class="empty">${esc(H.err)}</div>` : hwRows}</div><button class="linkbtn ao-more" data-act="auView" data-v="lektier">Hele ugeplanen ›</button></section>`;
  return `<div class="ao-strip">${strip}</div><div class="ao-grid">${msgs}${sched}${hw}</div>`;
}
// ISO-uge som "2026-W49" (Meebook)
const isoWeekKey = (d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)); return t.getUTCFullYear() + '-W' + String(isoWeek(d)).padStart(2, '0'); };
const auFirst = (k) => String((k && (k.name || k.short)) || '').split(' ')[0]; // fornavn – ikke Aulas initialer (fx OTR)
// Vedhæftede filer (opslag og beskeder) åbnes i et lille vindue oven på easyHome (billede i billede),
// som bliver liggende, mens man bruger resten af easyHome. Word-filer hentes gennem workeren og vises her.
const auFileIc = (f) => (f.type === 'pdf' ? '📄' : f.type === 'img' ? '🖼️' : f.type === 'link' ? '🔗' : f.type === 'docx' ? '📝' : '📎');
function auOpenFile(it) { if (!it) { pipClose(); return; } if (it.type === 'file' && /\.docx$/i.test(it.name)) it = { ...it, type: 'docx' }; if (it.type === 'link') { window.open(it.url, '_blank', 'noopener'); return; } pipOpen(it); }
function auViewer() { return ''; }
let PIP = null;
function pipClose() { if (PIP) { PIP.el.remove(); PIP = null; } }
const loadJs = (src) => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) { const t = setInterval(() => { if (window.docx && window.JSZip) { clearInterval(t); res(); } }, 50); setTimeout(() => clearInterval(t), 15000); return; }
  const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = () => rej(new Error('Kunne ikke hente fremviseren')); document.head.appendChild(sc); });
async function pipDocx(body, f) {
  body.innerHTML = '<div class="empty">Henter dokumentet …</div>';
  try {
    if (!window.JSZip) await loadJs('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
    if (!window.docx) await loadJs('https://cdn.jsdelivr.net/npm/docx-preview@0.3.5/dist/docx-preview.min.js');
    const r = await workerFetch('/aula/file?u=' + encodeURIComponent(f.url));
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Aula svarede ' + r.status); }
    const blob = await r.blob(); body.innerHTML = '<div class="pip-doc"></div>';
    await window.docx.renderAsync(blob, body.firstChild, null, { inWrapper: true, ignoreWidth: false, breakPages: true, className: 'docx' });
  } catch (e) { body.innerHTML = `<div class="empty">${esc(e.message)}<br><a class="ext" href="${esc(f.url)}" target="_blank" rel="noopener">Åbn i ny fane</a></div>`; }
}
// PDF tegnes med pdf.js direkte i easyHome – skærmens app kan ikke vise PDF selv og sendte den videre til en browser
const IN_APP = /EasyHomeApp/.test(navigator.userAgent);
let pdfLibP = null;
function pdfLib() { if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib); if (pdfLibP) return pdfLibP;
  pdfLibP = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
    sc.onload = () => { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'; } catch (e) { /* */ } res(window.pdfjsLib); };
    sc.onerror = () => { pdfLibP = null; rej(new Error('Kunne ikke hente PDF-fremviseren')); }; document.head.appendChild(sc); });
  return pdfLibP; }
async function pipPdf(body, f) {
  body.innerHTML = '<div class="empty">Henter dokumentet …</div>';
  try {
    const lib = await pdfLib();
    const r = await workerFetch('/aula/file?u=' + encodeURIComponent(f.url));
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Aula svarede ' + r.status); }
    const data = new Uint8Array(await r.arrayBuffer());
    const doc = await lib.getDocument({ data }).promise;
    body.innerHTML = '<div class="pip-pdf"></div>'; const box = body.firstChild;
    const W = Math.max(300, body.clientWidth - 16); const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (let n = 1; n <= doc.numPages; n++) {
      if (!PIP || PIP.f !== f) return; // vinduet er lukket
      const pg = await doc.getPage(n); const v1 = pg.getViewport({ scale: 1 }); const vp = pg.getViewport({ scale: (W / v1.width) * dpr });
      const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = W + 'px'; box.appendChild(c);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
  } catch (e) { body.innerHTML = `<div class="empty">${esc(e.message)}${IN_APP ? '' : `<br><a class="ext" href="${esc(f.url)}" target="_blank" rel="noopener">Åbn i ny fane</a>`}</div>`; }
}
function pipOpen(f) {
  pipClose();
  const el = document.createElement('div'); el.className = 'pip'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', f.name);
  el.innerHTML = `<div class="pip-h"><span class="pip-grip" aria-hidden="true">⋮⋮</span><b>${esc(f.name)}</b><button class="pip-b" data-pip="max" aria-label="Større/mindre">⤢</button>${IN_APP ? '' : `<a class="pip-b ext" href="${esc(f.url)}" target="_blank" rel="noopener" aria-label="Åbn i ny fane">↗</a>`}<button class="pip-b" data-pip="close" aria-label="Luk">×</button></div><div class="pip-body"></div>`;
  document.body.appendChild(el); PIP = { el, f };
  const body = el.querySelector('.pip-body');
  if (f.type === 'img') body.innerHTML = `<img src="${esc(f.url)}" alt="${esc(f.name)}">`;
  else if (f.type === 'pdf') pipPdf(body, f);
  else if (f.type === 'docx') pipDocx(body, f);
  else body.innerHTML = `<div class="empty">Filen kan ikke vises her.<br><a class="ext" href="${esc(f.url)}" target="_blank" rel="noopener">Åbn den i ny fane</a></div>`;
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-pip]'); if (!b) return; if (b.dataset.pip === 'close') pipClose(); else el.classList.toggle('big'); });
  // Flyt vinduet ved at trække i toppen
  const h = el.querySelector('.pip-h');
  h.addEventListener('pointerdown', (e) => { if (e.target.closest('button,a')) return; const r = el.getBoundingClientRect(); el.style.transform = 'none'; el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; const dx = e.clientX - r.left; const dy = e.clientY - r.top; h.setPointerCapture(e.pointerId);
    const mv = (ev) => { el.style.left = Math.max(0, Math.min(innerWidth - 120, ev.clientX - dx)) + 'px'; el.style.top = Math.max(0, Math.min(innerHeight - 50, ev.clientY - dy)) + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto'; };
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); });
}
/* ---------- Madro på vægskærmen: egen side i samme opbygning som Aula (fotohoved + firkantede knapper).
   Læser og skriver i familiens Madro-data; hele Madro-appen kan stadig åbnes ("Åbn Madro"). ---------- */
const MD_IC = {
  plan: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M8 14h3M8 17h6',
  shop: 'M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0',
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6'
};
const mdImg = (m, cls = '') => m.image ? `<img class="md-im ${cls}" alt="" loading="lazy" src="${esc(m.image)}" onerror="this.remove()">` : '';
const mdArt = (m) => `style="--a1:${(m.art || ['#5a3a2e', '#74503f'])[0]};--a2:${(m.art || ['#5a3a2e', '#74503f'])[1]}"`;
function mdHero(view) {
  const now = new Date(); const tonight = MD.mealsOn(now).filter((m) => !m.note || m.title)[0];
  const open = MD.openItems().length; const nAll = (MD.state.all || []).length;
  const wkMeals = [0, 1, 2, 3, 4, 5, 6].reduce((s, i) => s + MD.mealsOn(addDays(MD.mondayOf(now), i)).length, 0);
  const line = MD.state.status !== 'ok' ? (MD.state.status === 'loading' || MD.state.status === 'idle' ? 'Henter Madro …' : MD.state.status === 'nologin' ? 'Log ind i Madro for at se madplanen' : esc(MD.state.error || 'Madro svarer ikke'))
    : tonight ? `I aften: <span class="auh-c">${esc(tonight.title)}</span>${tonight.status && tonight.status.cls === 'wait' ? `<i class="auh-sep"></i>${esc(tonight.status.text)}` : ''}` : 'Ingen ret på madplanen i aften';
  const tabs = [['plan', 'Madplan', wkMeals ? `${wkMeals} ${wkMeals === 1 ? 'ret' : 'retter'}` : 'tom uge', ''], ['shop', 'Indkøb', open ? `${open} ${open === 1 ? 'vare' : 'varer'}` : 'alt købt', ''], ['book', 'Kogebog', nAll ? `${nAll} retter` : '', '']];
  return `<section class="auh mdh"><img alt="" src="chap4.jpg?v=${APP_VERSION}" style="object-position:50% 74%"${window.__chapFlying ? ' class="nf"' : window.__auhOk2 || Date.now() - (window.__chapFlyAt || 0) < 4000 ? ' class="in nf"' : ''} onload="window.__auhOk2=1;if(!window.__chapFlying)this.classList.add('in')" onerror="this.remove()"><i class="auh-sh"></i>
    <button class="auh-kid md-full" data-act="mdFull">Åbn Madro</button>
    <div class="auh-tx"><img class="md-logo" src="madro-logo.png?v=${APP_VERSION}" alt="Madro">${MD.state.status !== 'ok' ? `<span>${line}</span>` : ''}</div></section>
  <nav class="auh-tabs md-tabs" style="--n:${tabs.length};--i:${Math.max(0, tabs.findIndex((t) => t[0] === view))}"><i class="auh-ind"></i>${tabs.map(([v, l, s, cls]) => `<button class="auh-t${view === v ? ' on' : ''}" data-act="mdView" data-v="${v}"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${MD_IC[v]}"/></svg><b>${l}</b><small class="${cls}">${esc(s)}</small></button>`).join('')}</nav>`;
}
function mdPlan() {
  const now = new Date(); const mon = addDays(MD.mondayOf(now), 7 * (ui.mdWk || 0));
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(mon, i));
  const st = (m) => m.status ? `<span class="md-st ${m.status.cls}">${m.status.cls === 'done' ? '✓ ' : ''}${esc(m.status.text)}</span>` : '';
  const dayLbl = (d) => sameDay(d, now) ? 'I dag' : sameDay(d, addDays(now, 1)) ? 'I morgen' : cap(DAYS_LONG[d.getDay()]);
  const act = (m) => (m.id ? `data-act="mdRecipe" data-id="${esc(m.id)}" data-e="${esc(m.eid || '')}" data-w="${esc(m.wk || '')}" data-s="${m.servings || ''}"` : m.eid ? `data-act="mdNoteOpen" data-e="${esc(m.eid)}" data-w="${esc(m.wk)}" data-t="${esc(m.title)}" data-sub="${esc(m.sub || '')}"` : '');
  // Dagens ret stort øverst (på næste uges plan: mandagens ret)
  const big = ui.mdWk ? days[0] : startOfDay(now); const bm = MD.mealsOn(big); // denne uge: dagens ret øverst · næste uge: ugens første dag øverst
  const hero = bm.length ? bm.map((m) => `<button class="md-today" ${act(m)} ${mdArt(m)}>${mdImg(m)}<i class="auh-sh"></i>${st(m)}<span class="md-tt"><span class="md-dk">${esc(dayLbl(big))} <i>${big.getDate()}/${big.getMonth() + 1}</i></span><b>${esc(m.title)}</b>${m.id ? mdLikes(m.id) : ''}${m.intro || m.time || m.sub ? `<small>${esc([m.time, m.sub || m.intro].filter(Boolean).join(' · '))}</small>` : ''}</span></button>`).join('')
    : `<button class="md-today none" data-act="mdAddDay" data-d="${big.getTime()}"><span class="md-tt"><span class="md-dk">${esc(dayLbl(big))}</span><b>＋ Tilføj en ret</b></span></button>`;
  // Øvrige dage i to kolonner
  const rest = days.filter((d) => !sameDay(d, big));
  const cell = (d) => { const ms = MD.mealsOn(d); const past = d < startOfDay(now);
    if (!ms.length) return past ? `<div class="md-dc empty past"><span class="md-dk">${esc(dayLbl(d))} <i>${d.getDate()}/${d.getMonth() + 1}</i></span><span class="md-none">Ingen ret</span></div>`
      : `<button class="md-dc empty add" data-act="mdAddDay" data-d="${d.getTime()}"><span class="md-dk">${esc(dayLbl(d))} <i>${d.getDate()}/${d.getMonth() + 1}</i></span><span class="md-plus">＋</span></button>`;
    return ms.map((m) => `<button class="md-dc ov${past ? ' past' : ''}" ${act(m)} ${mdArt(m)}>${mdImg(m)}<i class="auh-sh"></i>${m.status && m.status.cls !== 'none' ? st(m) : ''}<span class="md-tt"><span class="md-dk">${esc(dayLbl(d))} <i>${d.getDate()}/${d.getMonth() + 1}</i></span><b>${esc(m.title)}</b>${m.time || m.sub ? `<small>${esc(m.time || m.sub)}</small>` : ''}</span></button>`).join(''); };
  return `<section class="card md-card md-plan"><div class="md-wk"><button class="chip${!ui.mdWk ? ' on' : ''}" data-act="mdWk" data-v="0">Denne uge</button><button class="chip${ui.mdWk ? ' on' : ''}" data-act="mdWk" data-v="1">Næste uge</button><span class="muted">Uge ${isoWeek(mon)}</span><button class="chip md-addbtn" data-act="mdAddDay" data-d="">＋ Tilføj</button><button class="chip md-shopbtn" data-act="mdShopWeek">🛒 Handl ind</button><button class="chip md-sugbtn" data-act="mdSuggest">✨ Foreslå uge</button></div>
    ${ui.mdLay === 'b' ? `<div class="md-strip">${hero}${rest.map(cell).join('')}</div>` : `${hero}<div class="md-grid2${ui.mdLay === 'a' ? ' lay-a' : ''}">${rest.map(cell).join('')}</div>`}</section>`;
}
function mdShop() {
  const items = MD.state.shopping || []; const open = items.filter((x) => !x.checked); const done = items.filter((x) => x.checked);
  const G = ui.mdGroup || settings.mdGroup || 'cat';
  const amt = (x) => [x.amount != null ? String(x.amount).replace('.', ',') : '', x.unit || ''].filter(Boolean).join(' ');
  const it = (x, inDish) => { const others = inDish ? (x.from || []).filter((t) => t !== inDish) : (x.from || []);
    return `<button class="md-it${x.checked ? ' done' : ''}" data-act="mdTick" data-id="${esc(x.id)}"><i class="md-cb" aria-hidden="true"></i><b>${esc(x.name)}</b>${amt(x) ? `<small>${esc(amt(x))}</small>` : ''}${others.length ? `<em>${esc((inDish ? 'også til ' : '') + others.join(', '))}</em>` : ''}</button>`; };
  // Grupper som i Madro-appen: kategori, butik eller ret (en vare til flere retter står under hver af dem)
  const groups = {}; const OTHER = 'Øvrige indkøb'; const showFound = !settings.mdHideFound;
  (showFound ? open.concat(done) : open).forEach((x) => { const ks = G === 'store' ? [MD.storeOf(x)] : G === 'dish' ? ((x.from || []).length ? x.from : [OTHER]) : [MD.catOf(x)]; ks.forEach((k) => { (groups[k] = groups[k] || []).push(x); }); });
  const order = Object.keys(groups).sort((a, b) => G === 'cat' ? MD.CATS.indexOf(a) - MD.CATS.indexOf(b) : (a === OTHER) - (b === OTHER) || (G === 'store' ? (b === (MD.state.primary || '')) - (a === (MD.state.primary || '')) : 0) || a.localeCompare(b, 'da'));
  const head = (k) => G === 'cat' ? `${MD.CAT_EMO[k] || '🛒'} ${k}` : G === 'dish' && k !== OTHER ? `🍽 ${k}` : G === 'store' ? `🏪 ${k}` : `🛒 ${k}`;
  const seg = `<div class="md-seg md-gseg">${[['cat', 'Kategori'], ['store', 'Butik'], ['dish', 'Ret']].map(([v, l]) => `<button class="chip${G === v ? ' on' : ''}" data-act="mdGroup" data-v="${v}">${l}</button>`).join('')}<span class="muted md-cnt">${open.length} ${open.length === 1 ? 'vare' : 'varer'}</span></div>`;
  const sug = MD.suggestions(ui.mdSq || '');
  const sugHtml = sug.length ? `<div class="md-sug"><span class="md-gk">${ui.mdSq ? 'Forslag' : 'Ofte købt'}</span><div class="md-sugl">${sug.map((s) => `<button class="chip" data-act="mdSug" data-v="${esc(cap(s.n))}">＋ ${esc(cap(s.n))}</button>`).join('')}</div></div>` : '';
  return `<section class="card md-card"><form class="md-add" onsubmit="return false"><input id="mdAddIn" type="text" placeholder="Tilføj vare, fx 2 l mælk" autocomplete="off" enterkeyhint="done" value="${esc(ui.mdSq || '')}" oninput="__mdSq(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.form.querySelector('button').click()}"><button class="btn primary" data-act="mdAdd">Tilføj</button></form>
    ${sugHtml}${seg}
    ${order.length ? `<div class="md-glist">${order.map((k) => `<div class="md-grp"><div class="md-gh"><span>${esc(head(k))}</span><em>${groups[k].filter((x) => !x.checked).length || '✓'}</em></div><div class="md-its">${groups[k].slice().sort((x, y) => (x.checked ? 1 : 0) - (y.checked ? 1 : 0)).map((x) => it(x, G === 'dish' && k !== OTHER ? k : null)).join('')}</div></div>`).join('')}</div>` : done.length ? '<div class="md-clean">Alle varer er fundet – tryk <b>Afslut indkøb</b></div>' : '<div class="md-clean">Listen er tom</div>'}
    ${done.length ? `<div class="md-foot"><button class="chip" data-act="mdFoundT">${showFound ? 'Skjul fundne varer ▴' : `Vis fundne varer (${done.length}) ▾`}</button><button class="btn primary md-put md-finish${ui.mdFinAsk ? ' ask' : ''}" data-act="mdFinish">${ui.mdFinAsk ? 'Tryk igen for at afslutte' : `Afslut indkøb · ${done.length} ${done.length === 1 ? 'vare' : 'varer'}`}</button></div>` : ''}</section>`;
}
window.__mdSq = (v) => { ui.mdSq = v; renderMain(false); };

// Søgning i kogebogen: navn, tema og ingredienser
const mdHit = (r, q) => { const toks = String(q || '').toLowerCase().split(/\s+/).filter(Boolean); if (!toks.length) return true; const R = MD.state.recipes[r.id] || {};
  const h = [r.title, r.theme, (R.themes || []).join(' '), (R.ingredients || []).map((i) => i.name).join(' ')].join(' ').toLowerCase(); return toks.every((t) => h.includes(t)); };
window.__mdQ = (v) => { ui.mdQ = v; renderMain(false); };
window.__mdF = (k, v) => { ui.mdF = { ...(ui.mdF || {}), [k]: k === 'max' ? (+v || 0) : v }; renderMain(false); };
window.__mdAQ = (v) => { if (ui.mdAdd) ui.mdAdd.q = v; renderMain(false); };
const mdSearch = (fn, val, ph) => `<label class="md-search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="text" placeholder="${ph}" autocomplete="off" enterkeyhint="search" oninput="${fn}(this.value)" value="${esc(val || '')}">${val ? `<button type="button" class="md-qx" data-act="mdQClear" aria-label="Ryd søgning">✕</button>` : ''}</label>`;
// Søgningen ryddes (feltet tømmes med det samme – også det, der er skrevet)
const mdQClear = () => { ui.mdQ = ''; if (ui.mdAdd) ui.mdAdd.q = ''; document.querySelectorAll('.md-search input').forEach((i) => { i.value = ''; }); };
// 👍 Hvem kan li' retten (Alle, eller navnene)
const mdLikes = (rid) => { const ks = MD.likers(rid); const all = MD.kidsList(); if (!ks.length) return ''; return `<span class="md-like">👍 ${esc(ks.length === all.length && all.length > 1 ? 'Alle' : ks.map((k) => k.name).join(' & '))}</span>`; };
const MD_SORTS = [['', 'Inspiration'], ['likes', 'Flest 👍'], ['az', 'A–Å'], ['za', 'Å–A'], ['new', 'Nyeste'], ['quick', 'Hurtigst']];
function mdBook() {
  const F = ui.mdF || {}; const meal = ui.mdQ ? '' : ui.mdMeal || '';
  let all = (MD.state.all || []).filter((r) => MD.mealMatch(r, meal) && mdHit(r, ui.mdQ) && (!F.type || (F.type === 'Vegetar' ? ['Vegetar', 'Vegansk'].some((t) => MD.recipeTypes(r.id).includes(t)) : MD.recipeTypes(r.id).includes(F.type)))
    && (!F.kid || (F.kid === 'all' ? MD.kidsList().length && MD.kidsList().every((k) => MD.kidLikes(r.id, k.id) === true) : MD.kidLikes(r.id, F.kid) === true)) && (!F.theme || ((MD.state.recipes[r.id] || {}).themes || []).includes(F.theme)) && (!F.max || ((m) => m != null && m <= F.max)(MD.recipeMins(r.id))));
  const s = F.sort || ''; const R = (r) => MD.state.recipes[r.id] || {};
  if (s === 'az' || s === 'za') all = all.slice().sort((x, y) => (s === 'az' ? 1 : -1) * String(x.title).localeCompare(String(y.title), 'da'));
  else if (s === 'new') all = all.slice().sort((x, y) => (R(y).createdAt || 0) - (R(x).createdAt || 0));
  else if (s === 'likes') all = all.slice().sort((x, y) => MD.likers(y.id).length - MD.likers(x.id).length);
  else if (s === 'quick') all = all.slice().sort((x, y) => (MD.recipeMins(x.id) ?? 999) - (MD.recipeMins(y.id) ?? 999));
  const sel = (k, v, label, opts) => `<label class="md-sel${v ? ' on' : ''}"><span>${label}</span><select onchange="__mdF('${k}', this.value)">${opts.map(([ov, ol]) => `<option value="${esc(String(ov))}"${String(v || '') === String(ov) ? ' selected' : ''}>${esc(ol)}</option>`).join('')}</select></label>`;
  const kidOpt = MD.kidsList().length ? sel('kid', F.kid, "Kan li'", [['', 'Alle'], ['all', 'Hele familien']].concat(MD.kidsList().map((k) => [k.id, k.name]))) : '';
  const filters = `<div class="md-filters">${kidOpt}${sel('type', F.type, 'Type', [['', 'Alle']].concat(MD.TYPES.map((t) => [t, t])))}${sel('theme', F.theme, 'Køkken', [['', 'Alle']].concat(MD.THEMES.map((t) => [t, t])))}${sel('max', F.max, 'Tid', [['', 'Alle'], [20, 'Højst 20 min'], [30, 'Højst 30 min'], [45, 'Højst 45 min'], [60, 'Højst 1 time']])}${sel('sort', F.sort, 'Sortér', MD_SORTS)}${Object.values(F).some(Boolean) ? '<button class="chip" data-act="mdFClear">Nulstil</button>' : ''}<span class="muted md-cnt">${all.length} retter</span></div>`;
  const chips = ['', 'Aftensmad', 'Frokost', 'Morgenmad', 'Dessert', 'Snacks'].map((m) => `<button class="chip${meal === m ? ' on' : ''}" data-act="mdMeal" data-v="${m}">${m || 'Alle'}</button>`).join('');
  return `<section class="card md-card">${mdSearch('__mdQ', ui.mdQ, 'Søg i kogebogen')}<div class="md-wk">${chips}</div>${filters}<div class="md-book">${all.map((r) => `<button class="md-rc" data-act="mdRecipe" data-id="${esc(r.id)}"><span class="md-ph" ${mdArt(r)}>${mdImg(r)}</span><b>${esc(r.title)}</b><small>${esc([r.time, r.theme].filter(Boolean).join(' · '))}</small>${mdLikes(r.id)}</button>`).join('') || '<div class="md-clean">Ingen retter</div>'}</div></section>`;
}
function mdRecipeView() {
  const id = ui.mdRec; const r = MD.state.recipes[id]; if (!id) return '';
  if (!r || !r.steps) { MD.fullRecipe(id).then(() => { if (ui.page === 'madro') softRender(); }); }
  if (!r) return `<div class="au-noteov" data-act="mdRecipe" data-id=""><article class="md-recipe" data-act="auNoteStay"><div class="md-clean">Henter opskriften …</div></article></div>`;
  const img = MD.imgUrl(r.image); const ing = r.ingredients || []; const steps = r.steps || [];
  const fmt = (i) => [i.amount != null ? String(i.amount).replace('.', ',') : '', i.unit || ''].filter(Boolean).join(' ');
  // Afkrydsning mens man laver maden: ingredienser og trin streges ud (huskes, til man nulstiller)
  const D = (ui.mdDone || {})[id] || []; const on = (k) => D.includes(k); const nx = steps.findIndex((s, i) => !on('s' + i));
  return `<div class="au-noteov" data-act="mdRecipe" data-id=""><article class="md-recipe" data-act="auNoteStay" role="dialog" aria-label="${esc(r.title || 'Opskrift')}">
    <div class="md-rh" ${mdArt({ art: MD.artColors(r.title) })}>${img ? `<img alt="" src="${esc(img)}" onerror="this.remove()">` : ''}<i class="auh-sh"></i><button class="au-nx md-x" data-act="mdRecipe" data-id="" aria-label="Luk">✕</button>
      <div class="auh-tx"><small>${esc([r.time, r.servings ? r.servings + ' pers.' : ''].filter(Boolean).join(' · ') || 'Opskrift')}</small><b>${esc(r.title || 'Ret')}</b></div></div>
    ${MD.kidsList().length ? `<div class="md-fam">${MD.kidsList().map((k) => { const v = MD.kidLikes(id, k.id); return `<span class="md-fk ${v === true ? 'yes' : v === false ? 'no' : ''}">${v === true ? '👍' : v === false ? '👎' : '·'} ${esc(k.name)}</span>`; }).join('')}</div>` : ''}
    <div class="md-rb"><div class="md-ing"><span class="md-gk">Ingredienser</span>${ing.length ? ing.map((i, n) => `<button class="md-in${on('i' + n) ? ' done' : ''}" data-act="mdChk" data-id="${esc(id)}" data-k="i${n}"><i class="md-cb" aria-hidden="true"></i><b>${esc(fmt(i))}</b><span>${esc(i.name || '')}${i.note ? ` <small>${esc(i.note)}</small>` : ''}</span></button>`).join('') : '<span class="muted">Henter …</span>'}</div>
      <div class="md-steps"><span class="md-gk">Sådan gør du</span>${steps.length ? steps.map((s, i) => `<button class="md-sp${on('s' + i) ? ' done' : ''}${i === nx ? ' next' : ''}" data-act="mdChk" data-id="${esc(id)}" data-k="s${i}"><i>${on('s' + i) ? '✓' : i + 1}</i><p>${esc(s)}</p></button>`).join('') : '<span class="muted">Henter …</span>'}</div></div>
      <div class="md-addplan">${ui.mdPick === id ? mdDayPick('mdPutRec', id) : `<button class="btn primary md-put" data-act="mdPick" data-id="${esc(id)}">＋ Sæt på madplanen</button><button class="btn md-put2" data-act="mdShopRec" data-id="${esc(id)}">🛒 Læg på indkøbslisten</button>${ui.mdRecE && ui.mdRecE.rid === id ? mdDelBtn(ui.mdRecE.wk, ui.mdRecE.eid) : ''}`}</div>
      ${D.length ? `<div class="md-reset"><button class="chip" data-act="mdChkReset" data-id="${esc(id)}">↺ Start forfra</button></div>` : ''}</article></div>`;
}
// Vælg dag: denne og næste uge (det, der allerede står på dagen, vises svagt)
function mdDayPick(actName, id) {
  const mon = MD.mondayOf(new Date()); const today = startOfDay(new Date());
  const wk = (o) => [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(mon, i + o)).map((d) => { const m = MD.mealsOn(d)[0]; const past = d < today;
    return `<button class="md-pd${sameDay(d, today) ? ' today' : ''}" ${past ? 'disabled' : ''} data-act="${actName}" data-id="${esc(id || '')}" data-d="${d.getTime()}"><b>${esc(cap(DAYS[d.getDay()]))} ${d.getDate()}/${d.getMonth() + 1}</b><small>${esc(m ? m.title : 'Ledig')}</small></button>`; }).join('');
  return `<div class="md-pick"><span class="md-gk">Denne uge</span><div class="md-pds">${wk(0)}</div><span class="md-gk">Næste uge</span><div class="md-pds">${wk(7)}</div></div>`;
}
// Tilføj til madplanen: vælg dag, og så en ret fra kogebogen eller et punkt uden opskrift (fx "Spiser ude" + "hos Jens og Yrsa")
function mdAddSheet() {
  const A = ui.mdAdd; if (!A) return '';
  const d = A.d ? new Date(A.d) : null; const dl = d ? `${cap(DAYS_LONG[d.getDay()])} ${d.getDate()}/${d.getMonth() + 1}` : '';
  let inner;
  if (!d) inner = `<span class="md-gk">Vælg dag</span>${mdDayPick('mdAddDay', '')}`;
  else if (A.mode === 'note') inner = `<div class="md-presets">${MD.NOTE_PRESETS.map((t) => `<button class="chip${A.note === t ? ' on' : ''}" data-act="mdPreset" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <input id="mdNote" class="md-inp" type="text" maxlength="80" placeholder="Fx Spiser ude eller navnet på en ret" value="${esc(A.note || '')}" autocomplete="off">
      <input id="mdSub" class="md-inp" type="text" maxlength="80" placeholder="Tekst under, fx hos Jens og Yrsa (valgfri)" autocomplete="off">
      <div class="md-sheetbtn"><button class="btn primary md-put" data-act="mdAddNote">Gem på ${esc(dl.toLowerCase())}</button></div>`;
  else { const list = (MD.state.all || []).filter((r) => mdHit(r, A.q)).slice(0, 30);
    inner = `${mdSearch('__mdAQ', A.q, 'Søg i kogebogen')}<div class="md-book small">${list.map((r) => `<button class="md-rc" data-act="mdAddRec" data-id="${esc(r.id)}"><span class="md-ph" ${mdArt(r)}>${mdImg(r)}</span><b>${esc(r.title)}</b><small>${esc([r.time, r.theme].filter(Boolean).join(' · '))}</small></button>`).join('') || '<div class="md-clean">Ingen retter fundet</div>'}</div>`; }
  return `<div class="au-noteov" data-act="mdAddClose"><article class="md-sheet" data-act="auNoteStay" role="dialog" aria-label="Tilføj til madplanen">
    <div class="md-sh"><b>${d ? `Tilføj til ${esc(dl.toLowerCase())}` : 'Tilføj til madplanen'}</b>${d ? '<button class="chip" data-act="mdAddDay" data-d="">Skift dag</button>' : ''}<button class="au-nx" data-act="mdAddClose" aria-label="Luk">✕</button></div>
    ${d ? `<div class="md-seg"><button class="chip${A.mode !== 'note' ? ' on' : ''}" data-act="mdAddMode" data-v="book">Fra kogebogen</button><button class="chip${A.mode === 'note' ? ' on' : ''}" data-act="mdAddMode" data-v="note">Uden opskrift</button></div>` : ''}
    ${inner}</article></div>`;
}
// Fjern fra madplanen – to tryk (første tryk spørger), så intet forsvinder ved et uheld
const mdDelBtn = (wk, eid) => { const Q = ui.mdDelQ; if (Q && Q.eid === eid) return `<div class="md-delq"><span>Der står <b>${Q.n} ${Q.n === 1 ? 'vare' : 'varer'}</b> på indkøbslisten fra ${esc(Q.title)}. Skal de også fjernes?</span>
    <span class="md-delqb"><button class="btn md-del ask" data-act="mdDelBoth">Fjern retten og varerne</button><button class="btn md-put2" data-act="mdDelOnly">Kun retten</button><button class="chip" data-act="mdDelNo">Fortryd</button></span></div>`;
  return `<button class="btn md-del${ui.mdDelAsk === eid ? ' ask' : ''}" data-act="mdDel" data-w="${esc(wk)}" data-e="${esc(eid)}">${ui.mdDelAsk === eid ? 'Tryk igen for at fjerne' : '✕ Fjern fra madplanen'}</button>`; };
function mdNoteSheet() {
  const N = ui.mdNote; if (!N) return '';
  return `<div class="au-noteov" data-act="mdNoteClose"><article class="md-sheet md-notesheet" data-act="auNoteStay" role="dialog" aria-label="${esc(N.t)}">
    <div class="md-sh"><b>${esc(N.t)}</b><button class="au-nx" data-act="mdNoteClose" aria-label="Luk">✕</button></div>${N.sub ? `<p class="md-nsub">${esc(N.sub)}</p>` : ''}
    <div class="md-sheetbtn">${mdDelBtn(N.w, N.e)}</div></article></div>`;
}
// Forslag til ugens madplan: ledige dage fra i dag, retter der deler indkøb (rester bruges igen)
function mdSuggestSheet() {
  const S = ui.mdSug; if (!S) return '';
  const n = S.rows.filter((r) => r.on).length;
  return `<div class="au-noteov" data-act="mdSugClose"><article class="md-sheet md-sugsheet" data-act="auNoteStay" role="dialog" aria-label="Forslag til ugens madplan">
    <div class="md-sh"><b>Forslag til ugen</b><button class="chip" data-act="mdSuggest" data-again="1">↻ Nyt forslag</button><button class="au-nx" data-act="mdSugClose" aria-label="Luk">✕</button></div>
    ${S.rows.length ? `<div class="md-sugrows">${S.rows.map((x, i) => { const r = (MD.state.all || []).find((y) => y.id === x.rid) || { title: x.title };
      return `<div class="md-sr${x.on ? '' : ' off'}"><button class="md-srt" data-act="mdSugT" data-i="${i}" aria-label="Med på madplanen"><i class="md-cb"></i></button><span class="md-ph" ${mdArt(r)}>${mdImg(r)}</span>
        <span class="md-dt"><span class="md-dk">${esc(cap(DAYS_LONG[x.date.getDay()]))} <i>${x.date.getDate()}/${x.date.getMonth() + 1}</i></span><b>${esc(r.title)}</b>${x.shared.length ? `<small class="md-share">♻ Bruger igen: ${esc(x.shared.slice(0, 4).join(', '))}</small>` : `<small>${esc([r.time, r.theme].filter(Boolean).join(' · '))}</small>`}${mdLikes(x.rid)}</span>
        <span class="md-srb"><span class="md-mv"><button class="chip" data-act="mdSugMove" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Flyt en dag tidligere">▲</button><button class="chip" data-act="mdSugMove" data-i="${i}" data-d="1" ${i < S.rows.length - 1 ? '' : 'disabled'} aria-label="Flyt en dag senere">▼</button></span><button class="chip" data-act="mdSugSwap" data-i="${i}">↻ Byt</button></span></div>`; }).join('')}</div>
      <div class="md-sheetbtn"><button class="btn primary md-put" data-act="mdSugGo" ${n ? '' : 'disabled'}>Sæt ${n} ${n === 1 ? 'ret' : 'retter'} på madplanen</button></div>` : '<div class="md-clean">Alle dage har allerede en ret ✓</div>'}</article></div>`;
}
// Ret en vare (åbnes ved at holde fingeren på varen): navn, antal, enhed, kategori – eller slet den
function mdEditSheet() {
  const id = ui.mdEdit; if (!id) return ''; const x = (MD.state.shopping || []).find((y) => y.id === id); if (!x) return '';
  const cat = MD.catOf(x);
  return `<div class="au-noteov" data-act="mdEditClose"><article class="md-sheet md-editsheet" data-act="auNoteStay" role="dialog" aria-label="Ret vare">
    <div class="md-sh"><b>Ret vare</b><button class="au-nx" data-act="mdEditClose" aria-label="Luk">✕</button></div>
    <label class="md-fl"><span class="md-gk">Vare</span><input id="mdEName" class="md-inp" type="text" maxlength="80" value="${esc(x.name || '')}" autocomplete="off"></label>
    <div class="md-row2"><label class="md-fl"><span class="md-gk">Antal</span><input id="mdEAmt" class="md-inp" type="text" inputmode="decimal" value="${x.amount != null ? esc(String(x.amount).replace('.', ',')) : ''}" autocomplete="off"></label>
      <label class="md-fl"><span class="md-gk">Enhed</span><select id="mdEUnit" class="md-inp">${MD.UNITS.concat(MD.UNITS.includes(x.unit || '') ? [] : [x.unit]).map((u) => `<option value="${esc(u)}"${(x.unit || '') === u ? ' selected' : ''}>${u || '–'}</option>`).join('')}</select></label></div>
    <label class="md-fl"><span class="md-gk">Kategori</span><select id="mdECat" class="md-inp">${MD.CATS.map((c) => `<option value="${esc(c)}"${c === cat ? ' selected' : ''}>${MD.CAT_EMO[c] || ''} ${esc(c)}</option>`).join('')}</select></label>
    <div class="md-sheetbtn md-editbtns"><button class="btn md-del${ui.mdItemDelAsk ? ' ask' : ''}" data-act="mdItemDel">${ui.mdItemDelAsk ? 'Tryk igen for at slette' : '✕ Slet vare'}</button><button class="btn primary md-put" data-act="mdEditSave">Gem</button></div></article></div>`;
}
// Vælg ingredienser til indkøbslisten (én eller flere retter) – fravalgt fra start: det, man sikkert har, og det, der allerede står på listen
function mdShopSheet() {
  const S = ui.mdShop; if (!S) return '';
  const n = S.blocks.reduce((s, b) => s + b.rows.filter((r) => r.on).length, 0);
  const amt = (r) => [r.amount != null ? String(r.amount).replace('.', ',') : '', r.unit].filter(Boolean).join(' ');
  return `<div class="au-noteov" data-act="mdShopClose"><article class="md-sheet" data-act="auNoteStay" role="dialog" aria-label="Vælg ingredienser">
    <div class="md-sh"><b>Vælg ingredienser</b><button class="au-nx" data-act="mdShopClose" aria-label="Luk">✕</button></div>
    ${S.blocks.length ? S.blocks.map((b, bi) => `<div class="md-sb"><div class="md-sbh"><span><span class="md-dk">${esc(b.label || '')}</span><b>${esc(b.title)}</b></span><button class="chip" data-act="mdShopAll" data-b="${bi}">${b.rows.every((r) => r.on) ? 'Fravælg alle' : 'Vælg alle'}</button></div>
      <div class="md-its">${b.rows.map((r, ri) => `<button class="md-it${r.on ? ' sel' : ''}" data-act="mdShopT" data-b="${bi}" data-r="${ri}"><i class="md-cb" aria-hidden="true"></i><b>${esc(r.name)}</b>${amt(r) ? `<small>${esc(amt(r))}</small>` : ''}${r.note ? `<em>${esc(r.note)}</em>` : ''}</button>`).join('') || '<span class="muted">Ingen ingredienser</span>'}</div></div>`).join('') : '<div class="md-clean">Alt er handlet ind ✓</div>'}
    ${S.blocks.length ? `<div class="md-sheetbtn"><button class="btn primary md-put" data-act="mdShopGo" ${n ? '' : 'disabled'}>Tilføj ${n} ${n === 1 ? 'vare' : 'varer'} til indkøbslisten</button></div>` : ''}</article></div>`;
}
function pageMadro() {
  if (!LY.isHub()) return '';
  MD.start();
  const view = ui.mdView || 'plan';
  return `<div class="au-page2 au-solo md-page">${mdHero(view)}${view === 'shop' ? mdShop() : view === 'book' ? mdBook() : mdPlan()}${mdRecipeView()}${mdAddSheet()}${mdShopSheet()}${mdNoteSheet()}${mdSuggestSheet()}${mdEditSheet()}</div>`;
}
/* ---------- Kalender og aktiviteter (vægskærmen): fotohoved + knapper; Overblik samler alle kilder ---------- */
const KAL_IC = {
  over: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  kalender: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4',
  holdsport: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3.5 9h17M3.5 15h17M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18',
  todo: 'M10 6h10M10 12h10M10 18h10M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5',
  kampklar: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7l4 3-1.5 4.5h-5L8 10z',
  traening: 'M4 10v4M20 10v4M7 7v10M17 7v10M7 12h10'
};
const evSrc = (e) => (e.hs ? 'Holdsport' : e.db ? 'DBU KampKlar' : e.ts ? 'Træning' : e.au ? 'Aula' : ((settings.calendars || []).find((c) => c.id === e.cal) || {}).name || 'Kalender');
const evWho = (e) => { const id = (e.hs || e.ts || e.db) ? e.hsMember : ((settings.calendars || []).find((c) => c.id === e.cal) || {}).owner; const m = id && members().find((x) => x.id === id); return m ? m.name : ''; };
// Kommende aftaler fra nu (alle kilder) – til linjen i billedet og knapperne
function kalUpcoming(days, filt) { const now = new Date(); const today = startOfDay(now); const out = [];
  for (let i = 0; i < days; i++) { const d = addDays(today, i); eventsOn(d, true).filter((e) => !e.todo && e.end > now && sameDay(e.start < d ? d : e.start, d) && (!filt || filt(e))).sort((x, y) => (y.allDay - x.allDay) || (x.start - y.start)).forEach((e) => out.push([d, e])); }
  return out; }
const kalWhen = (d, e) => { const t = startOfDay(new Date()); const dl = sameDay(d, t) ? 'i dag' : sameDay(d, addDays(t, 1)) ? 'i morgen' : DAYS_LONG[d.getDay()]; return e.allDay ? dl : `${dl} ${hhmm(e.start)}`; };
function ehHero() {
  const page = ui.page; const view = ['bilen', 'trafik'].includes(page) ? 'bil' : page;
  const nLys = svcUsed('lys') ? LY.list().filter((l) => l.on && !(Date.now() - (l.seen || 0) > 75000)).length : 0;
  const pl = settings.places && settings.places[0]; const w = pl && D.wx[pl.id];
  const wx = w ? `${fmtTemp(w.now.temp)} ${W.codeText(w.now.code).toLowerCase()}` : '';
  const c = (t) => `<span class="auh-c">${esc(t)}</span>`;
  const line = [svcUsed('lys') ? (nLys ? `${c(nLys + ' lys')} tændt` : 'Alt lys slukket') : '', wx ? esc(wx) : ''].filter(Boolean).join('<i class="auh-sep"></i>');
  const carOn = (svcUsed('tesla') && pageOn('bilen')) || (svcUsed('trafik') && pageOn('trafik'));
  const tabs = [['forside', 'Dashboard', 'dit overblik']]
    .concat(svcUsed('lys') && pageOn('lys') ? [['lys', 'Lys', nLys ? `${nLys} tændt` : 'alt slukket']] : [])
    .concat(svcUsed('vejr') && pageOn('vejr') ? [['vejr', 'Vejret', wx || 'prognose']] : [])
    .concat(svcUsed('el') && pageOn('stroem') ? [['stroem', 'Forbrug', 'strøm og pris']] : [])
    .concat(svcUsed('fodbold') && pageOn('sport') ? [['sport', 'Sport', 'resultater']] : [])
    .concat(carOn ? [['bil', 'Bil og trafik', [svcUsed('tesla') ? 'Tesla' : '', svcUsed('trafik') ? 'trafik' : ''].filter(Boolean).join(' og ')]] : [])
    .concat(svcUsed('kamera') && pageOn('kamera') ? [['kamera', 'Overvågning', 'kameraer']] : []);
  const pid = settings.chapImg1; const purl = pid ? PH.cached(pid) : '';
  if (pid && !purl) PH.url(pid).then((u) => { const im = document.querySelector('#main .ehh img'); if (im && !im.src) im.src = u; }).catch(() => {});
  return `<section class="auh ehh"><img alt="" ${purl ? `src="${esc(purl)}"` : pid ? '' : `src="chap1.jpg?v=${APP_VERSION}"`} style="object-position:50% 50%;filter:brightness(.72)"${window.__chapFlying ? ' class="nf"' : window.__auhOk4 || Date.now() - (window.__chapFlyAt || 0) < 4000 ? ' class="in nf"' : ''} onload="window.__auhOk4=1;if(!window.__chapFlying)this.classList.add('in')" onerror="this.remove()"><i class="auh-sh"></i>
    <button class="eh-set" data-act="nav" data-page="indstillinger" data-direct="1" aria-label="Indstillinger">${svg('indstillinger', 24)}</button>
    <div class="auh-tx"><small>${esc(settings.chapSub || 'Hjemmet')}</small><b>EasyHome</b><span>${line}</span></div></section>
  <nav class="auh-tabs eh-tabs" style="--n:${tabs.length};--i:${Math.max(0, tabs.findIndex((t) => t[0] === view))}"><i class="auh-ind"></i>${tabs.map(([v, l, sub]) => `<button class="auh-t${view === v ? ' on' : ''}" data-act="ehTab" data-v="${v}"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${EH_IC[v] || ''}"/></svg><b>${esc(l)}</b><small>${esc(sub)}</small></button>`).join('')}</nav>`;
}
// Bil og trafik: underfaner Tesla / Trafik centreret øverst (fælles regel)
function ehCarTabs() {
  const t = [svcUsed('tesla') && pageOn('bilen') ? ['bilen', 'Tesla'] : null, svcUsed('trafik') && pageOn('trafik') ? ['trafik', 'Trafik'] : null].filter(Boolean);
  if (t.length < 2) return '';
  return `<div class="ts-tabsbar"><div class="seg eh-carseg">${t.map(([p, l]) => `<button class="${ui.page === p ? 'on' : ''}" data-act="nav" data-page="${p}" data-direct="1">${l}</button>`).join('')}</div></div>`;
}
function kalHero() {
  const page = ui.page; const view = page === 'kalender' ? (ui.kalOver !== false ? 'over' : 'kalender') : page;
  const up = kalUpcoming(8); const timed = up.find(([, e]) => !e.allDay) || up[0];
  const c = (t) => `<span class="auh-c">${esc(t)}</span>`;
  const line = timed ? `Næste: ${esc(timed[1].title.replace(/^[^\wæøåÆØÅ]+\s*/, ''))} ${c(kalWhen(timed[0], timed[1]))}${evWho(timed[1]) ? `<i class="auh-sep"></i>${esc(evWho(timed[1]))}` : ''}` : 'Ingen aftaler de næste dage';
  const nToday = up.filter(([d]) => sameDay(d, new Date())).length;
  const next = (f) => { const x = kalUpcoming(14, f)[0]; if (!x) return 'intet planlagt'; const [d, e] = x; const t = startOfDay(new Date());
    return (sameDay(d, t) ? 'i dag' : sameDay(d, addDays(t, 1)) ? 'i morgen' : DAYS[d.getDay()]) + (e.allDay ? '' : ' ' + hhmm(e.start)); };
  const tabs = [['over', 'Overblik', (() => { const n = new Date(); const x = up.find(([, e]) => !e.allDay && e.start > n); return x ? kalWhen(x[0], x[1]) : nToday ? `${nToday} i dag` : 'intet planlagt'; })()], ['kalender', 'Kalender', `uge ${isoWeek(new Date())}`]]
    .concat(svcUsed('todo') && pageOn('todo') ? [['todo', 'To do', (() => { const t = startOfDay(new Date()); const n = kalTodos(t).filter((x) => !x.done).length; return n ? `${n} i dag` : 'alt klaret'; })()]] : [])
    .concat(svcUsed('holdsport') && pageOn('holdsport') ? [['holdsport', 'Holdsport', next((e) => e.hs)]] : [])
    .concat(svcUsed('kampklar') && pageOn('kampklar') ? [['kampklar', 'DBU KampKlar', next((e) => e.db)]] : [])
    .concat(svcUsed('traening') && pageOn('traening') ? [['traening', 'Claus Sloth', (() => { const n = new Date(); if (!TS.state.mine && TS.state.connected !== false && hasProxy() && !window.__tsHeroLoad) { window.__tsHeroLoad = 1; loadTS(); } const x = (TS.state.mine ? tsMineNow() : []).filter((y) => y.start && y.start > n).sort((a, b) => a.start - b.start)[0]; if (!x) return next((e) => e.ts); const t = startOfDay(n); const d = startOfDay(x.start);
      return `${x.onWait ? '⏳ ' : ''}${sameDay(d, t) ? 'i dag' : sameDay(d, addDays(t, 1)) ? 'i morgen' : DAYS[d.getDay()]} ${hhmm(x.start)}${x.onWait ? (x.waitPos ? ` · nr. ${x.waitPos}` : ' · venteliste') : ''}`; })()]] : []);
  return `<section class="auh kalh"><img alt="" src="chap5.jpg?v=${APP_VERSION}" style="object-position:50% 45%;filter:brightness(.7)"${window.__chapFlying ? ' class="nf"' : window.__auhOk3 || Date.now() - (window.__chapFlyAt || 0) < 4000 ? ' class="in nf"' : ''} onload="window.__auhOk3=1;if(!window.__chapFlying)this.classList.add('in')" onerror="this.remove()"><i class="auh-sh"></i>
    <div class="auh-tx"><small>Familiens aftaler, træning og to dos</small><b>Kalender og aktiviteter</b><span>${line}</span></div></section>
  <nav class="auh-tabs kal-tabs" style="--n:${tabs.length};--i:${Math.max(0, tabs.findIndex((t) => t[0] === view))}"><i class="auh-ind"></i>${tabs.map(([v, l, s]) => `<button class="auh-t${view === v ? ' on' : ''}" data-act="kalTab" data-v="${v}"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${KAL_IC[v]}"/></svg><b>${l}</b><small>${esc(s)}</small></button>`).join('')}</nav>`;
}
// Overblik: én dag ad gangen – hvert familiemedlem i sin egen kolonne (aftaler, træning og to do). Swipe eller tryk for at skifte dag
const kalOwner = (ev) => { if (ev.hs || ev.ts || ev.db) return ev.hsMember || ''; if (ev.au) { const m = members().find((mm) => { const k = aulaKidOf(mm.id); return k && (ev.auKids || []).includes(k.id); }); return m ? m.id : ''; }
  const c = (settings.calendars || []).find((x) => x.id === ev.cal); return (c && c.owner) || ''; };
// To do for dagen: gøremål med dato og faste pligter – pr. person
// Den næste aftale (ikke begyndt endnu) – fremhæves i lavendel i ugevisningen
let __calNx = { t: 0, e: null };
function CAL_NEXT() { const t = Date.now(); if (t - __calNx.t < 2000) return __calNx.e; let best = null; for (let i = 0; i < 14 && !best; i++) { const d = addDays(startOfDay(new Date()), i); best = eventsOn(d, true).filter((e) => !e.todo && !e.allDay && e.start.getTime() > t).sort((a, b) => a.start - b.start)[0] || null; } __calNx = { t, e: best }; return best; }
function kalTodos(d) { const out = [];
  TD.items().filter((i) => i.due && sameDay(TD.fromIso(i.due), d)).forEach((i) => { const w = TD.whoList(i.who); out.push({ title: i.title, who: w.length ? w : [''], todo: true, done: !!i.done, k: 'i', id: i.id }); });
  TD.choresOn(d).filter((x) => !x.late && (x.c.every === 'day' || sameDay(x.occ.due, d))).forEach((x) => out.push({ title: `${x.c.icon || '✅'} ${x.c.title}`, who: [x.who || ''], todo: true, done: !!x.done, k: 'c', id: x.c.id, key: x.occ.key, by: x.who || '' }));
  return out; }
// En dag er fuldendt, når alle aftaler med klokkeslæt er overstået og alle to do'er er krydset af
const KAL_MIN = -30; const KAL_MAX = 13;
function kalDayItems(x) { const evs = eventsOn(x, true).filter((e) => !e.todo && sameDay(e.start < x ? x : e.start, x)); const tds = svcUsed('todo') ? kalTodos(x) : []; return { evs, tds }; }
function kalDayDone(x) { const { evs, tds } = kalDayItems(x); const now = new Date(); if (!evs.length && !tds.length) return false;
  return evs.every((e) => e.allDay ? startOfDay(addDays(x, 1)) <= now : e.end <= now) && tds.every((t) => t.done); }
const kalAutoOff = () => (kalDayDone(startOfDay(new Date())) ? 1 : 0); // dagens indhold er klaret → vis i morgen
const kalOff = () => (ui.kalDay == null ? kalAutoOff() : Math.max(KAL_MIN, Math.min(KAL_MAX, ui.kalDay)));
// Tidslinje: aftalerne står på tværs i kronologisk rækkefølge – én række pr. starttidspunkt, tomme tider springes over
function kalTimeline(cols, evs, todos, evCard, tdCard) {
  const keyOf = (e) => (e.allDay ? -1 : e.start.getHours() * 60 + e.start.getMinutes());
  const slots = [...new Set(evs.map(keyOf))].sort((a, b) => a - b);
  const lbl = (k) => (k < 0 ? 'Hele dagen' : `${pad(Math.floor(k / 60))}:${pad(k % 60)}`);
  const head = `<span class="ktl-c0"></span>${cols.map((m) => `<div class="kal-ph ktl-h" style="--pc:${esc(m.color || '#888')}"><b>${esc(m.name)}</b><em>${evs.filter((e) => kalOwner(e) === m.id).length + todos.filter((t) => t.who.includes(m.id) || (!m.id && t.who.every((w) => !w))).length || ''}</em></div>`).join('')}`;
  const rows = slots.map((k) => `<span class="ktl-t">${lbl(k)}</span>${cols.map((m) => { const es = evs.filter((e) => keyOf(e) === k && kalOwner(e) === m.id); return `<div class="ktl-cell" style="--pc:${esc(m.color || '#888')}">${es.map(evCard).join('')}</div>`; }).join('')}`).join('');
  const tdRow = todos.length ? `<span class="ktl-t">To do</span>${cols.map((m) => { const ts = todos.filter((t) => t.who.includes(m.id) || (!m.id && t.who.every((w) => !w))); return `<div class="ktl-cell td">${ts.map(tdCard).join('')}</div>`; }).join('')}` : '';
  return `<div class="ktl" style="--n:${cols.length}">${head}${rows || `<span></span><div class="kal-none" style="grid-column:2/-1"><span>☀︎</span>Ingen aftaler</div>`}${tdRow}</div>`;
}
function kalOverview() {
  const today = startOfDay(new Date()); const off = kalOff(); const d = addDays(today, off); const now = new Date();
  const dayLbl = (x) => sameDay(x, today) ? 'I dag' : sameDay(x, addDays(today, 1)) ? 'I morgen' : sameDay(x, addDays(today, -1)) ? 'I går' : cap(DAYS[x.getDay()]);
  const evs = kalDayItems(d).evs.sort((x, y) => (y.allDay - x.allDay) || (x.start - y.start));
  const todos = svcUsed('todo') ? kalTodos(d) : [];
  const dDone = d <= today && kalDayDone(d);
  const cols = members().concat([{ id: '', name: 'Fælles', color: '#64748B' }]);
  const w0 = Math.max(KAL_MIN, Math.min(off < 0 ? off - 3 : 0, KAL_MAX - 13)); // vinduet med 14 dage følger med, når man bladrer tilbage
  const chips = [...Array(14)].map((_, j) => { const i = w0 + j; const x = addDays(today, i); const n = kalDayItems(x).evs.length; const ok = x <= today && kalDayDone(x);
    return `<button class="kal-dc${i === off ? ' on' : ''}${ok ? ' ok' : ''}${i < 0 ? ' old' : ''}" data-act="kalDay" data-v="${i}"><small>${esc(dayLbl(x))}</small><b>${x.getDate()}</b><i>${ok ? '✓' : n ? '•'.repeat(Math.min(3, n)) : ''}</i></button>`; }).join('');
  const nxt = evs.find((e) => !e.allDay && e.start > now); // næste/igangværende aftale fremhæves
  const pgOf = (e) => (!e.allDay && e.start <= now && e.end > now ? `;--p:${Math.max(0, Math.min(100, (now - e.start) / Math.max(1, e.end - e.start) * 100)).toFixed(1)}%` : '');
  const evCard = (e) => `<button class="kal-ev${e.end < now ? ' past' : ''}${pgOf(e) ? ' run' : e === nxt ? ' next' : ''}" ${evRef(e)} style="--c:${esc(e.color || '#888')}${pgOf(e)}"><span class="kal-t">${e.allDay ? 'Hele dagen' : `${hhmm(e.start)}<small>–${hhmm(e.end)}</small>`}</span><span class="kal-m"><b>${esc(e.title)}</b><small>${esc([evSrc(e), e.location].filter(Boolean).join(' · '))}</small></span></button>`;
  const tdCard = (t) => `<button class="kal-ev kal-td${t.done ? ' done' : ''}" data-act="kalTd" data-k="${t.k}" data-id="${esc(t.id)}" data-key="${esc(t.key || '')}" data-by="${esc(t.by || '')}" aria-pressed="${t.done}" style="--c:#8E5BD0"><span class="kal-t"><i class="kal-ck">${t.done ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</i></span><span class="kal-m"><b>${esc(t.title)}</b></span></button>`;
  const col = (m) => { const es = evs.filter((e) => kalOwner(e) === m.id); const ts = todos.filter((t) => t.who.includes(m.id) || (!m.id && t.who.every((w) => !w)));
    return `<div class="kal-pc" style="--pc:${esc(m.color || '#888')}"><div class="kal-ph"><span class="kal-av">${esc(m.id ? initials(m.name) : '★')}</span><b>${esc(m.name)}</b><em>${es.length + ts.length || ''}</em></div>
      ${es.map(evCard).join('')}${ts.length ? `<div class="kal-tds"><div class="kal-tdh">To do</div>${ts.map(tdCard).join('')}</div>` : ''}${!es.length && !ts.length ? '<div class="kal-none"><span>☀︎</span>Fri</div>' : ''}</div>`; };
  return `<div class="ts-tabsbar kal-laybar"><div class="seg kal-lay"><button class="${settings.kalLay === 'time' ? '' : 'on'}" data-act="kalLay" data-v="stack">Samlet</button><button class="${settings.kalLay === 'time' ? 'on' : ''}" data-act="kalLay" data-v="time">Tidslinje</button></div></div><section class="card kal-over kal-swipe"><div class="kal-days">${chips}</div>
    <div class="kal-dayhead"><button class="arr" data-act="kalDay" data-v="${off - 1}" ${off > KAL_MIN ? '' : 'disabled'} aria-label="Dagen før">‹</button><span class="kal-dl"><small>${esc(dayLbl(d) === cap(DAYS[d.getDay()]) ? DAYS_LONG[d.getDay()] : dayLbl(d))}</small><b>${d.getDate()}. ${esc(MONTHS[d.getMonth()])}</b></span>${dDone ? '<em class="kal-cnt kal-ok">✓ Fuldendt</em>' : ''}<em class="kal-cnt">${evs.length + todos.length ? `${evs.length + todos.length} ${evs.length + todos.length === 1 ? 'aftale' : 'aftaler'}` : 'Ingen aftaler'}</em><button class="arr" data-act="kalDay" data-v="${off + 1}" ${off < KAL_MAX ? '' : 'disabled'} aria-label="Dagen efter">›</button></div>
    ${settings.kalLay === 'time' ? kalTimeline(cols, evs, todos, evCard, tdCard) : `<div class="kal-people" style="--n:${cols.length}">${cols.map(col).join('')}</div>`}</section>`;
}
// Swipe mellem dagene i Overblik – i hele kortet (touch-hændelser, så en lille lodret bevægelse ikke afbryder swipet)
(() => { let x0 = null; let y0 = 0; let t0 = 0;
  const down = (x, y, el) => { if (!(el && el.closest && el.closest('.kal-swipe'))) { x0 = null; return; } x0 = x; y0 = y; t0 = Date.now(); };
  const up = (x, y) => { if (x0 == null) return; const dx = x - x0; const dy = y - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2 && Date.now() - t0 < 1000) { const o = kalOff(); const v = Math.max(KAL_MIN, Math.min(KAL_MAX, o + (dx < 0 ? 1 : -1))); if (v !== o) { ui.kalDay = v; ui.kalSwipeAt = Date.now(); renderMain(false); auSlide(dx < 0 ? 1 : -1); } } };
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (e.touches.length === 1) down(t.clientX, t.clientY, e.target); else x0 = null; }, { passive: true });
  document.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (t) up(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') down(e.clientX, e.clientY, e.target); });
  document.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') up(e.clientX, e.clientY); });
  document.addEventListener('click', (e) => { if (ui.kalSwipeAt && Date.now() - ui.kalSwipeAt < 400 && e.target.closest && e.target.closest('.kal-swipe')) { e.stopPropagation(); e.preventDefault(); } }, true);
})();
// Beskeder samles i tråde: svar (Sv:/Vs:/Re:/Fw:) står sammen med den oprindelige besked
const AU_RE = /^\s*(?:(?:sv|vs|re|fw|fwd|svar|aw|vedr|videresendt)\s*(?:\[\d+\])?\s*[:.]\s*)+/i; // "Sv:", "Vs.", "Re:", "SV: Vs." osv.
const auSubj = (s) => String(s || '').replace(AU_RE, '').replace(/\s+/g, ' ').trim().toLowerCase();
function auGroups(threads) {
  const m = new Map();
  for (const t of threads) { const k = auSubj(t.subject) || 't' + t.id; if (!m.has(k)) m.set(k, []); m.get(k).push(t); }
  const tm = (t) => (t.at ? new Date(t.at).getTime() : 0);
  return [...m.values()].map((ts) => {
    ts.sort((a, b) => tm(a) - tm(b)); const first = ts[0]; const last = ts[ts.length - 1];
    const n = ts.reduce((s, t) => s + (((AU.threads[t.id] || {}).msgs || []).length || 1), 0);
    return { ...last, subject: String(first.subject || '').replace(AU_RE, '') || last.subject, ts, n, ids: ts.map((t) => t.id).join(','),
      read: ts.every((t) => t.read), kidIds: [...new Set(ts.flatMap((t) => t.kidIds || []))], who: [...new Set(ts.map((t) => t.from).filter(Boolean))] };
  }).sort((a, b) => tm(b) - tm(a));
}
// Hele korrespondancen i tidsorden – den oprindelige besked først, svarene under
function auMerge(sts) {
  const seen = new Set(); const all = [];
  for (const s of sts) for (const m of (s && s.msgs) || []) { const k = m.id || (m.from + '|' + m.at); if (seen.has(k)) continue; seen.add(k); all.push(m); }
  return all.sort((a, b) => (new Date(a.at) - new Date(b.at)) || 0);
}
function pageAula() {
  if (!hasProxy()) return '<div class="empty">Kræver forbindelsen til jeres server.</div>';
  if (AU.state.connected === false) return `<div class="empty">Aula er ikke forbundet${AU.state.expired ? ' længere' : ''}. Forbind under Indstillinger → Forbindelse.</div>`;
  if (!AU.state.at) { loadAula(); return '<div class="empty">Henter fra Aula …</div>'; }
  const lockKid = aulaMeKid(); const kids = lockKid ? [lockKid] : AU.state.kids; const kid = lockKid || kids.find((k) => k.id === ui.auKid) || null;
  const view = ui.auView || 'over';
  const forKid = (ids) => !kid || !ids || !ids.length || ids.includes(kid.id);
  const unread = auGroups(AU.state.threads.filter((t) => forKid(t.kidIds))).filter((t) => !t.read).length; // ulæste tråde
  const top = `<div class="au-top"><div class="tr-chips">${lockKid ? `<span class="chip accent">${esc(auFirst(lockKid))}</span>` : [{ id: null, name: 'Alle' }].concat(kids).map((k) => `<button class="chip${(kid ? kid.id : null) === k.id ? ' accent' : ''}" data-act="auKid" data-v="${k.id || ''}">${esc(k.id ? auFirst(k) : 'Alle')}</button>`).join('')}</div>
    <div class="seg au-seg">${[['over', 'Overblik'], ['besk', `Beskeder${unread ? ` <i class="au-n">${unread}</i>` : ''}`], ['opslag', 'Opslag'], ['skema', 'Skema'], ['lektier', 'Lektier'], ['fravaer', 'Fravær'], ['kal', 'Kalender']].map(([v, l]) => `<button class="${view === v ? 'on' : ''}" data-act="auView" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const now = new Date();
  let body = '';
  if (view === 'over') body = aulaOverview(kid, kids, forKid);
  else if (view === 'besk') {
    const binIds = auMBinIds(); const mbin = auMBin();
    const list = auGroups(AU.state.threads.filter((t) => forKid(t.kidIds) && !binIds.includes(t.id))); // svar (Sv:/Vs:/Re:) samles med den oprindelige besked
    if (ui.auMBin) { const rows = mbin.map((x) => `<div class="au-mbr"><div><b>${esc(x.subject || '(uden emne)')}</b><small>${esc([x.from, x.at ? auWhen(new Date(x.at)) : ''].filter(Boolean).join(' · '))}</small></div><button class="btn line" data-act="auMBack" data-id="${x.id}">↩ Gendan</button></div>`).join('');
      body = `<section class="card au-mbin"><div class="au-binh"><b>🗑 Skraldespand</b><span class="muted">${mbin.length}</span>${mbin.length ? `<button class="btn ${ui.auMAsk ? 'danger' : 'line'}" data-act="auMEmpty" ${ui.auMBusy ? 'disabled' : ''}>${ui.auMBusy ? 'Sletter …' : ui.auMAsk ? 'Tryk igen – slettes helt i Aula' : 'Tøm skraldespanden'}</button>` : ''}<button class="btn line" data-act="auMBinOpen" data-v="">Tilbage til beskeder</button></div>
        <div class="au-binl">${rows || '<div class="empty">Skraldespanden er tom</div>'}</div></section>`; }
    else {
    const sel = list.find((g) => g.ts.some((t) => t.id === ui.auThread)) || null;
    // Trådens beskeder hentes én ad gangen (Aula afviser mange forespørgsler på én gang); en besked, der fejlede, prøves igen efter lidt tid
    if (sel && !ui.auLoading) { const need = sel.ts.filter((t) => { const s = AU.threads[t.id]; if (AU.cachedThread(t)) return false; return !s || (s.err && !s.busy && (s.tries || 0) < 3 && Date.now() - (s.errAt || 0) > 30000); });
      if (need.length) { ui.auLoading = true; (async () => { let bad = false; for (const t of need) { const s = await AU.openThread(t); if (s.err) { s.errAt = Date.now(); s.tries = (s.tries || 0) + 1; bad = true; } else s.tries = 0; if (ui.page === 'aula') softRender(); } ui.auLoading = false; if (ui.page === 'aula') softRender();
        if (bad) setTimeout(() => { if (ui.page === 'aula' && ui.auView === 'besk') softRender(); }, 31000); })(); } } // prøv selv igen om lidt (højst 3 gange)
    if (sel) sel.ts.forEach((t) => AU.cachedThread(t)); // gemte tråde vises med det samme
    const sts = sel ? sel.ts.map((t) => AU.threads[t.id]) : [];
    // Det, der allerede er hentet, bliver stående, mens resten hentes (beskeden forsvinder ikke længere)
    const st = !sel ? null : sts.some((s) => s && s.msgs && s.msgs.length) ? { msgs: auMerge(sts), more: sts.some((s) => !s || (!s.msgs && !s.err)) } : sts.some((s) => !s || (!s.msgs && !s.err) || s.busy) ? {} : { err: (sts.find((s) => s && s.err) || {}).err };
    const reader = !sel ? '<div class="empty">Vælg en besked</div>' : !st || (!st.msgs && !st.err) ? '<div class="empty">Henter beskeden …</div>' : st.err ? `<div class="empty">${esc(st.err)}</div>`
      : `<div class="au-rd-h"><div><b>${esc(sel.subject || '(uden emne)')}</b><small>${esc([st.msgs.length > 1 ? `${st.msgs.length} beskeder` : '', ...(sel.kidIds || []).map((id) => auFirst(kids.find((k) => k.id === id)))].filter(Boolean).join(' · '))}</small></div><span class="au-rdbs"><button class="chip au-rdb" data-act="auRead" data-id="${sel.id}" data-ids="${sel.ids}" data-v="${sel.read ? '0' : '1'}">${sel.read ? '● Ulæst' : '✓ Læst'}</button><button class="chip au-rdb" data-act="auMBinPut" data-id="${sel.id}">🗑 Slet</button></span></div>
        <div class="au-msgs">${st.msgs.map((m, i) => `<section class="au-m${i ? ' re' : ''}"><div class="au-h"><b>${i ? '<i class="au-re">Svar</i>' : ''}${esc(m.from)}</b><span>${esc(auWhen(m.at))}</span></div><p>${esc(m.text)}</p>${(m.atts || []).length ? `<div class="au-atts">${m.atts.map((f, i) => `<button class="au-att" data-act="auMFile" data-t="${sel.id}" data-m="${esc(m.id)}" data-i="${i}"><i>${auFileIc(f)}</i><span>${esc(f.name)}</span></button>`).join('')}</div>` : (m.files || []).length ? `<small class="au-files">📎 ${esc(m.files.join(', '))}</small>` : ''}</section>`).join('')}</div>`;
    body = `<div class="au-two"><section class="card au-col"><button class="au-mbinbtn${mbin.length ? ' full' : ''}" data-act="auMBinOpen" data-v="1">🗑 Skraldespand${mbin.length ? ` <em>${mbin.length}</em>` : ''}</button><div class="au-list">${list.map((t) => `<div class="au-tlw au-sw"><button class="au-swdel" data-act="auMBinPut" data-id="${t.id}" data-ids="${t.ids}" aria-label="Læg i skraldespanden" tabindex="-1"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14M10 11v6M14 11v6"/></svg></button><div class="au-swc"><button class="au-rdot${t.read ? '' : ' on'}" data-act="auRead" data-id="${t.id}" data-ids="${t.ids}" data-v="${t.read ? '0' : '1'}" aria-label="${t.read ? 'Markér som ulæst' : 'Markér som læst'}" title="${t.read ? 'Markér som ulæst' : 'Markér som læst'}"></button><button class="au-tl${t.read ? '' : ' new'}${sel && sel.id === t.id ? ' on' : ''}" data-act="auOpen" data-id="${t.id}"><div class="au-h"><b>${esc(t.subject || '(uden emne)')}</b>${t.n > 1 ? `<em class="au-tn" aria-label="${t.n} beskeder i tråden">${t.n}</em>` : ''}<span>${esc(auWhen(t.at))}</span></div><small>${esc([t.who.length > 1 ? t.who.map((w) => w.split(' ')[0]).join(', ') : t.from, (t.kidIds || []).map((id) => auFirst(kids.find((k) => k.id === id))).join(', ')].filter(Boolean).join(' · '))}</small><p>${esc(t.text)}</p></button></div></div>`).join('') || '<div class="empty">Ingen beskeder.</div>'}</div></section>
      <section class="card au-col au-reader">${reader}</section></div>${auViewer()}`;
    }
  } else if (view === 'opslag') {
    const seen = ui.auSeenShown !== undefined ? ui.auSeenShown : AU.seenAt();
    // Opslagstavle: hvert opslag er en seddel (farve efter afsender, nål, let skæv); tryk for at læse den stort
    const hue = (t) => { let h = 0; for (const c of String(t || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 5; };
    const tilt = (id) => ((((+id || 0) * 7919) % 7) - 3) * 0.45;
    // Læste opslag ligger i skraldespanden (pr. person, delt mellem skærmene); tømte er helt væk fra easyHome
    const B = auBin(); const ord = auOrder();
    const byDate = (p, q) => (q.at ? q.at.getTime() : 0) - (p.at ? p.at.getTime() : 0);
    // Senest øverst. Har man selv flyttet sedler, gælder den rækkefølge – nye opslag kommer stadig øverst
    const live = AU.state.posts.filter((p) => !B.bin.includes(p.id) && !B.gone.includes(p.id));
    const posts = live.filter((p) => !ord.includes(p.id)).sort(byDate).concat(live.filter((p) => ord.includes(p.id)).sort((p, q) => ord.indexOf(p.id) - ord.indexOf(q.id)));
    const binned = AU.state.posts.filter((p) => B.bin.includes(p.id) && !B.gone.includes(p.id));
    const P = auPos();
    const note = (p) => { const q = P[p.id]; return `<div class="au-nw${q ? ' free' : ''}" style="--r:${tilt(p.id)}deg${q ? `;--x:${q.x};top:${q.y}px;z-index:${q.z || 1}` : ''}"><button class="au-note c${hue(p.from)}${p.important ? ' imp' : ''}" data-act="auNote" data-id="${p.id}"><i class="au-pin" aria-hidden="true"></i>${p.important ? '<span class="au-tape">Vigtigt</span>' : ''}${p.at && p.at.getTime() > seen ? '<span class="au-stamp">Ny</span>' : ''}
      <b class="au-nt">${esc(p.title || 'Opslag')}</b><p>${esc(p.text)}</p><span class="au-nf"><span>${esc(p.from)}</span><span>${esc(auWhen(p.at))}${p.files ? ` · 📎 ${p.files}` : ''}</span></span></button><button class="au-read" data-act="auBinPut" data-id="${p.id}" aria-label="Læst – læg i skraldespanden">✓ Læst</button></div>`; };
    const open = posts.find((p) => p.id === ui.auNote);
    const big = open ? `<div class="au-noteov" data-act="auNote" data-id=""><article class="au-note big c${hue(open.from)}${open.important ? ' imp' : ''}" data-act="auNoteStay" role="dialog" aria-label="${esc(open.title || 'Opslag')}"><i class="au-pin" aria-hidden="true"></i>${open.important ? '<span class="au-tape">Vigtigt</span>' : ''}<button class="au-nx" data-act="auNote" data-id="" aria-label="Luk">×</button>
      <b class="au-nt">${esc(open.title || 'Opslag')}</b><span class="au-nf"><span>${esc(open.from)}</span><span>${esc(auWhen(open.at))}${open.files ? ` · 📎 ${open.files}` : ''}</span></span><p>${esc(open.text)}</p>
      ${(open.atts || []).length ? `<div class="au-atts">${open.atts.map((f, i) => `<button class="au-att" data-act="auFile" data-p="${open.id}" data-i="${i}"><i>${f.type === 'pdf' ? '📄' : f.type === 'img' ? '🖼️' : f.type === 'link' ? '🔗' : '📎'}</i><span>${esc(f.name)}</span></button>`).join('')}</div>` : ''}
      <div class="au-nbig">${B.bin.includes(open.id) ? `<button class="btn line" data-act="auBinBack" data-id="${open.id}">↩ Læg tilbage på tavlen</button>` : `<button class="btn primary" data-act="auBinPut" data-id="${open.id}">✓ Læst – læg i skraldespanden</button>`}</div></article></div>` : '';
    const bin = ui.auBinOpen ? `<div class="au-noteov" data-act="auBinOpen" data-v=""><section class="au-binbox" data-act="auNoteStay" role="dialog" aria-label="Skraldespand"><div class="au-binh"><b>🗑 Skraldespand</b><span class="muted">${binned.length}</span>${binned.length ? `<button class="btn ${ui.auBinAsk ? 'danger' : 'line'}" data-act="auBinEmpty">${ui.auBinAsk ? 'Tryk igen for at tømme' : 'Tøm skraldespanden'}</button>` : ''}<button class="au-nx" data-act="auBinOpen" data-v="" aria-label="Luk">×</button></div>
      <div class="au-binl">${binned.map((p) => `<div class="au-bi c${hue(p.from)}"><button class="au-bit" data-act="auNote" data-id="${p.id}"><b>${esc(p.title || 'Opslag')}</b><small>${esc(p.from)} · ${esc(auWhen(p.at))}</small></button><button class="btn line" data-act="auBinBack" data-id="${p.id}">↩ Tilbage</button></div>`).join('') || '<div class="empty">Skraldespanden er tom</div>'}</div></section></div>` : '';
    const viewer = auViewer();
    const tools = `<div class="au-btools"><button class="chip" data-act="auTidy" title="Hent nye opslag og saml tavlen">↻ Opdatér og ryd op</button></div>`;
    body = `<section class="au-board">${tools}${posts.length ? `<div class="au-notes">${posts.map(note).join('')}</div>` : `<div class="au-clean">${AU.state.posts.length ? '✓ Alle opslag er læst' : 'Ingen opslag'}</div>`}
      <button class="au-bin${binned.length ? ' full' : ''}" data-act="auBinOpen" data-v="1" aria-label="Skraldespand: ${binned.length} opslag"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M5 6l1 14a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-14M10 11v6M14 11v6"/></svg>${binned.length ? `<em>${binned.length}</em>` : ''}</button></section>${ui.auBinOpen && !open ? bin : ''}${big}${viewer}`;
  } else if (view === 'skema' || view === 'lektier') {
    const base = startOfDay(now); const wkOff = ui.auWk || 0;
    const mon = addDays(base, -((base.getDay() + 6) % 7) + 7 * wkOff + (now.getDay() === 6 || now.getDay() === 0 ? 7 : 0));
    const days = [0, 1, 2, 3, 4].map((i) => addDays(mon, i));
    const nav = `<div class="au-wk"><button class="arr" data-act="auWk" data-d="-1" aria-label="Ugen før">‹</button><b>Uge ${isoWeek(mon)}</b><span class="muted">${mon.getDate()}/${mon.getMonth() + 1} – ${days[4].getDate()}/${days[4].getMonth() + 1}</span><button class="arr" data-act="auWk" data-d="1" aria-label="Ugen efter">›</button>${wkOff ? '<button class="linkbtn" data-act="auWk" data-d="0">Denne uge</button>' : ''}</div>`;
    const who = kid ? [kid] : kids;
    if (view === 'skema') {
      // Fælles rækker for hele ugen: timer med samme starttid står på linje på tværs af dagene (en højere time gør hele rækken højere)
      const col = (k) => { const L = days.map((d) => AU.state.events.filter((x) => x.type === 'lesson' && x.start && sameDay(x.start, d) && (x.kids || []).includes(k.id)).sort((a, b) => a.start - b.start));
        const key = (ls, x) => { const t = hhmm(x.start); return t + '#' + ls.filter((y) => y !== x && hhmm(y.start) === t && y.start <= x.start && ls.indexOf(y) < ls.indexOf(x)).length; };
        const slots = [...new Set(L.flatMap((ls) => ls.map((x) => key(ls, x))))].sort();
        const pos = (c, r) => ` style="--c:${c};--r:${r}"`;
        // Lektionstiderne står én gang i venstre side (start og slut for rækken)
        const tim = slots.map((s, si) => { const x = L.flatMap((ls) => ls.filter((y) => key(ls, y) === s))[0]; return `<div class="au-skt"${pos(1, 2 + si)}><b>${hhmm(x.start)}</b>${x.end ? `<small>${hhmm(x.end)}</small>` : ''}</div>`; }).join('');
        return `<div class="au-sk"><div class="hs-dh">${esc(auFirst(k))}</div><div class="au-skg au-skrows">${tim}${days.map((d, di) => { const ls = L[di];
        const hw = auHwMatch(ls, auHwDay(k, d)); const C = di + 2;
        return `<div class="au-skd${sameDay(d, now) ? ' today' : ''}"><div class="au-skdh"${pos(C, 1)}>${esc(cap(DAYS[d.getDay()]).slice(0, 3))} ${d.getDate()}/${d.getMonth() + 1}</div>${ls.map((x) => { const R = 2 + slots.indexOf(key(ls, x)); const sub = (x.teachers || []).find((t) => t.sub); const canc = /cancel|aflys/i.test(x.status || ''); const h = hw.on.get(x);
          return `<div class="au-ls${sub ? ' sub' : ''}${canc ? ' canc' : ''}${h ? ' hw' : ''}"${pos(C, R)}><span class="au-lt">${hhmm(x.start)}${x.end ? `–${hhmm(x.end)}` : ''}</span><b>${esc(x.title)}${h ? AU_HWIC : ''}</b><small>${esc([x.place, sub ? 'Vikar: ' + sub.n : (x.teachers || []).map((t) => t.i || t.n).join(', ')].filter(Boolean).join(' · '))}</small>${canc ? '<em>Aflyst</em>' : ''}${h ? auHwHtml(h) : ''}</div>`; }).join('') || `<div class="small muted"${pos(C, 2)}>–</div>`}${hw.rest.length ? `<div class="au-ls hw rest"${pos(C, 2 + Math.max(1, slots.length))}><b>${esc(hw.rest.map((t) => t.subject || 'Lektier').filter((v, i, a) => a.indexOf(v) === i).join(', '))}${AU_HWIC}</b>${auHwHtml(hw.rest)}</div>` : ''}</div>`; }).join('')}</div></div>`; };
      body = `<section class="card au-col au-wide">${nav}<div class="au-sks">${who.map(col).join('')}</div></section>`;
    } else {
      const wk = isoWeekKey(mon); const H = AU.homework[wk];
      if (!H || (!H.busy && Date.now() - H.at > 30 * 60000)) AU.loadHomework(wk).then((ch) => { if (ch && ui.page === 'aula') softRender(); });
      const TYPE = { task: ['Lektie', '#E5484D'], assignment: ['Opgave', '#F59E0B'], comment: ['Note', '#64748B'] };
      const noNotes = !!(settings.aula || {}).hideNotes; const keepT = (t) => !noNotes || t.type !== 'comment';
      const col = (k) => { const P = H && (H.persons || []).find((p) => p.kid === k.id || auFirst({ name: p.name }).toLowerCase() === auFirst(k).toLowerCase());
        return `<div class="au-sk"><div class="hs-dh">${esc(auFirst(k))}</div>${!P ? '<div class="small muted">Ingen ugeplan</div>' : P.days.map((d) => ({ ...d, tasks: d.tasks.filter(keepT) })).map((d) => d.tasks.length ? `<div class="au-hwd"><div class="au-skdh">${esc(cap(d.date))}</div>${d.tasks.map((t) => { const T = TYPE[t.type] || ['Info', '#64748B'];
          return `<div class="au-hw" style="--tc:${T[1]}"><div class="au-hwh"><i>${T[0]}</i>${t.subject ? `<b>${esc(t.subject)}</b>` : ''}</div><p>${esc(t.text)}</p></div>`; }).join('')}</div>` : '').join('') || '<div class="small muted">Intet denne uge</div>'}</div>`; };
      const notesBtn = `<button class="chip${noNotes ? ' accent' : ''} au-notes" data-act="auNotes">${noNotes ? '✓ Noter skjult' : 'Skjul noter'}</button>`;
      body = `<section class="card au-col au-wide"><div class="au-wkrow">${nav}${notesBtn}</div>${!H || (H.busy && !H.persons) ? '<div class="empty">Henter lektier …</div>' : H.err && !(H.persons || []).length ? `<div class="empty">${esc(H.err)}</div>` : `<div class="au-sks au-hws">${who.map(col).join('')}</div>`}</section>`;
    }
  } else if (view === 'fravaer') {
    body = aulaAbsence(kid, kids);
  } else {
    const soon = AU.state.events.filter((x) => x.start && x.type !== 'lesson' && (x.end || x.start) > now && forKid(x.kids)).sort((a, b) => a.start - b.start).slice(0, 40);
    body = `<section class="card au-col au-wide"><div class="au-list">${soon.map((x) => { const ks = aulaKids(x.kids); return `<div class="au-ev${x.response === 'waiting' ? ' ask' : ''}"><b>${esc(cap(DAYS[x.start.getDay()]).slice(0, 3))} ${x.start.getDate()}/${x.start.getMonth() + 1}${x.allDay ? '' : ' ' + hhmm(x.start)}</b><span>${x.response === 'waiting' ? '❗ ' : ''}${esc(x.title)}</span><small>${esc([ks.map((k) => auFirst(k)).join(', '), x.place].filter(Boolean).join(' · '))}</small></div>`; }).join('') || '<div class="empty">Ingen kommende begivenheder.</div>'}</div></section>`;
  }
  if (ui.auSeenShown === undefined && view === 'opslag') { ui.auSeenShown = AU.seenAt(); AU.markSeen(); }
  return `<div class="au-page2${soloMode() ? ' au-solo' : ''}">${soloMode() ? auHero(kid, kids, lockKid, view, unread) : top}${body}${AU.state.errors.length ? `<div class="small err">${esc(AU.state.errors.join(' · '))}</div>` : ''}</div>`;
}
// TrainSoft: egne bookede hold i kalenderen
// Træningscentrene som adresse til ruten (kalenderen viser kun centrets navn og salen)
const TS_PLACE = { 'Pakhusgården': 'Pakhusgården, Odense C', 'Munkebjerg Park': 'Munkebjerg Park, Odense' };
const tsRouteTo = (center) => (center ? `Claus Sloth Fitness ${TS_PLACE[center] || center + ', Odense'}` : '');
function mergeTS() {
  if (!D.cal) return;
  const other = (D.cal.events || []).filter((e) => !e.ts);
  if (!svcUsed('traening') || (settings.trainsoft || {}).inCal === false || !TS.state.mine) { D.cal = { ...D.cal, events: other }; return; }
  const m = memberOf((settings.trainsoft || {}).member);
  const ev = TS.state.mine.filter((x) => x.start).map((x) => ({ title: (x.onWait ? '⏳ ' : '🏋️ ') + x.title.replace(/^Small Group - /, ''), start: x.start, end: x.end || new Date(x.start.getTime() + 50 * 60000), allDay: false, location: [x.center, x.room].filter(Boolean).join(' · '), routeTo: tsRouteTo(x.center), notes: x.trainer ? 'Træner: ' + x.trainer : '', cal: 'ts', color: (m && m.color) || '#EF4444', who: m ? m.name : '', ts: true, hsMember: m ? m.id : '' }));
  // Tidligere hold (historik) – så man kan gå tilbage i kalenderen og se sine træninger
  const ids = new Set(TS.state.mine.map((x) => x.id));
  const past = (TS.state.history || []).filter((x) => x.start && !x.wait && !ids.has(x.id) && x.start < new Date()).map((x) => ({ title: '✓ ' + tsShort(x.title), start: x.start, end: x.end || new Date(x.start.getTime() + 50 * 60000), allDay: false, location: x.center || '', notes: [x.trainer ? 'Træner: ' + x.trainer : '', x.people && x.people.length ? 'Trænede med: ' + x.people.join(', ') : ''].filter(Boolean).join('\n'), cal: 'ts', color: (m && m.color) || '#EF4444', who: m ? m.name : '', ts: true, hsMember: m ? m.id : '' }));
  D.cal = { ...D.cal, events: other.concat(ev, past).sort((a, b) => a.start - b.start) };
}
function tsSync() { TS.refreshAll(); loadTS(true); Object.keys(TS.state.days).forEach((k) => { const [d, c, fr, ty, tr] = JSON.parse(k); TS.loadDay(d, { center: c, free: !!fr, type: ty, trainer: tr }, true).then((ch) => { if (ch && ui.page === 'traening') softRender(); }); }); }
// Står man på venteliste, spørges der én gang i timen (på alle sider)
setInterval(() => { if (document.hidden || !svcUsed('traening')) return; if ((TS.state.mine || []).some((x) => x.onWait && x.start > new Date())) loadTS(true); }, 60 * 60000);
// Venteliste → booket: besked under klokken (og et lille pop-up), så man ved, at man er kommet med
function tsPromo() { try { return JSON.parse(localStorage.getItem('easyhome.tsPromo') || '{}'); } catch (e) { return {}; } }
function tsCheckPromo(prev) {
  const now = TS.state.mine || []; const P = tsPromo(); let ch = false;
  now.forEach((x) => { if (x.booked && prev.has(String(x.id))) { P[x.id] = { t: Date.now(), title: tsShort(x.title), start: +x.start }; ch = true; toast(`Du er kommet med på ${tsShort(x.title)} ${tsDayLbl(x.start).toLowerCase()} kl. ${hhmm(x.start)}`); } });
  Object.keys(P).forEach((k) => { if (Date.now() - P[k].t > 24 * 3600000) { delete P[k]; ch = true; } });
  if (ch) { try { localStorage.setItem('easyhome.tsPromo', JSON.stringify(P)); } catch (e) { /* */ } bellRefresh(); }
}
function loadTS(force = false) {
  if (!svcUsed('traening') || !hasProxy()) return;
  const prevWait = new Set((TS.state.mine || []).filter((x) => x.onWait).map((x) => String(x.id)));
  TS.loadMine(force).then((ch) => { if (!ch) return; tsCheckPromo(prevWait); mergeTS(); if (['traening', 'forside', 'kalender'].includes(ui.page)) softRender(); });
  if ((settings.trainsoft || {}).inCal !== false) TS.loadHistory().then((ch) => { if (!ch) return; mergeTS(); if (ui.page === 'kalender') softRender(); });
}
function loadHS(force = false) {
  if (!svcUsed('holdsport') || !hasProxy()) return;
  HS.load(force).then((ch) => { if (!ch) return; mergeHS(); if (['holdsport', 'forside', 'kalender'].includes(ui.page)) softRender(); });
}
// Coverbilleder hurtigere: hent det næste nummers cover i forvejen, og spørg Sonos lige når nummeret slutter (i stedet for ved næste faste tjek)
const ARTPRE = new Set();
function sonosAhead() {
  const np = S.nowPlaying();
  const nx = np.next && np.next.image; if (nx && !ARTPRE.has(nx)) { ARTPRE.add(nx); if (ARTPRE.size > 60) ARTPRE.clear(); const im = new Image(); im.decoding = 'async'; im.src = nx; }
  clearTimeout(ui.trkEnd); const p = S.position();
  if (np.playing && p && p.dur > 0 && p.dur - p.pos < 60000) ui.trkEnd = setTimeout(() => { ui.sonosAt = Date.now(); loadSonos(); }, Math.max(500, p.dur - p.pos + 700));
}
async function loadSonos(full = false) {
  if (full || !S.state.checked) await S.status();
  if (S.state.connected) { if (full) S.state.household = null; await S.refresh(ui.page === 'musik'); await S.maybeLib(ui.page === 'musik' ? 5 * 60000 : 30 * 60000); try { sonosAhead(); } catch (e) { /* kun en hjælp */ } }
  renderFooter();
  if (ui.page === 'musik' || (ui.page === 'forside' && curLayout().some((x) => x.id === 'sonos'))) softRender();
}
function loadFootball(force = false) { if (!svcUsed('fodbold') || !hasProxy()) return;
  if (curLayout().some((x) => x.id === 'stilling')) stLeagues().forEach((L) => FB.loadTable(L.id).then(() => { if (ui.page === 'forside') softRender(); })); FB.load(force).then(() => { if ((ui.page === 'forside' && curLayout().some((x) => x.id === 'fodbold')) || ui.page === 'sport') softRender(); spModalRefresh(); }); }
function loadEl(force = false) {
  // Engangs-opsætning: Energi Fyn FynskSupportEl – 8,75 øre/kWh i handels- og administrationstillæg (energifyn.dk, nov. 2026)
  if (settings.el && !settings.el.mk1) { if (!settings.el.markup) { settings.el.markup = '8,75'; settings.el.supplier = 'Energi Fyn · FynskSupportEl'; } settings.el.mk1 = true; save(); }
  // Varslet prisændring fra Energi Fyn: 10 øre/kWh og 20 kr./md. fra 1. marts 2027
  if (settings.el && !settings.el.mk2) { settings.el.sub = settings.el.sub || '15'; if (!settings.el.change) settings.el.change = { from: '2027-03-01', markup: '10', sub: '20' }; settings.el.mk2 = true; save(); }
  if (!svcUsed('el') || !hasProxy()) return;
  const show = () => { if (ui.page === 'stroem' || ui.page === 'indstillinger' || (ui.page === 'forside' && curLayout().some((x) => ['elpris', 'elforbrug', 'vasketid'].includes(x.id)))) softRender(); };
  EL.loadPrices(force).then(show).catch((e) => { EL.state.error = e.message; show(); clearTimeout(loadEl.retry); loadEl.retry = setTimeout(() => loadEl(), 75000); });
  EL.loadEloverblik(force).then(() => { show(); if (ui.page === 'stroem') return EL.loadHistory(force).then(show); });
}
function loadAll() { loadVand(); if (svcUsed('billeder')) PH.load().then(() => { renderNav(); if (['forside', 'indstillinger'].includes(ui.page)) softRender(); });
  /* den gamle indstilling findes ikke længere */ if (settings.trainsoft && 'remind' in settings.trainsoft) { delete settings.trainsoft.remind; save(); } loadTesla(); loadTS(); loadHS(); loadAula(); loadDbu(); loadEl(); loadFootball(); loadWeather(); loadNews(); loadCal(); loadSonos(true); if (svcUsed('madro')) MD.start(); if (svcUsed('somfy')) SF.refresh(); }

/* ---------- Handlinger ---------- */
const act = {
  nav: (b) => { if (LY.isHub() && b.dataset.page === 'forside' && !b.dataset.direct) { chapOpen(); return; } // vægskærmen: huset åbner startsiden – dashboardet nås via EasyHome-knappen
    ui.lySetOrder = null; if (b.dataset.page === 'aula' && ui.page !== 'aula') { ui.auSeenShown = undefined; setTimeout(() => loadAula(true), 0); } if (b.dataset.page === 'traening' && ui.page !== 'traening') setTimeout(tsSync, 0); if (b.dataset.page === 'holdsport' && ui.page !== 'holdsport') setTimeout(() => loadHS(true), 0); if (b.dataset.page === 'kampklar' && ui.page !== 'kampklar') { ui.dbSeenShown = DB.seenActs(); ui.dbSeenAt = DB.seenAt(); setTimeout(() => loadDbu(true), 0); } if (settings.navOpen && !settings.navPin) { settings.navOpen = false; save(); } ui.page = b.dataset.page; US.page(ui.page); ui.editing = false; ui.fbDay = null; history.replaceState(null, '', '#' + ui.page); renderNav(); { const pgNow = ui.page; requestAnimationFrame(() => setTimeout(() => { if (ui.page !== pgNow) return; renderMain(false); $('#main').focus({ preventScroll: true }); }, 0)); } if (ui.page === 'musik') loadSonos(); if (ui.page === 'sport') { ui.spOff = 0; loadFootball(); spLoad(); } if (ui.page === 'stroem') { loadEl(); EL.loadHistory().then(() => { if (ui.page === 'stroem') softRender(); }); } },
  toggleNav: () => { if (settings.navPin) { settings.navPin = false; settings.navOpen = false; } else settings.navOpen = !settings.navOpen; save(); renderNav(); },
  pinNav: () => { settings.navPin = !settings.navPin; settings.navOpen = true; save(); renderNav(); },
  nextTheme: () => { const i = THEME_ORDER.indexOf(ap('theme')); setAp('theme', THEME_ORDER[(i + 1) % THEME_ORDER.length]); applyTheme(); renderHeader(); if (ui.editing || ui.page === 'indstillinger') renderMain(); },
  apOwn: (b) => { apMakeOwn(b.dataset.v === '1'); applyTheme(); L.applyLook(); renderHeader(); renderMain(); },
  setOff: (b) => { settings.screenOff = +b.dataset.v; save(); renderMain(false); },
  setTheme: (b) => { setAp('theme', b.dataset.theme); applyTheme(); renderHeader(); renderMain(); },
  edit: () => { ui.editing = !ui.editing; renderHeader(); renderNav(); renderMain(); },
  toggleW: (b) => {
    const id = b.dataset.id; const i = editLayout().findIndex((x) => x.id === id);
    if (i >= 0) editLayout().splice(i, 1); else { const [w, h] = DEFAULT_SHAPE[id] || [1, 1]; editLayout().push({ id, w, h }); }
    save(); renderMain(); if (i < 0) setTimeout(loadAll, 900); // et nyt kort kan kræve data – hentes lige efter, så kortet kommer på med det samme
    // Det nye kort lægges nederst: scroll derhen og lad det blinke, så man kan se, at det er kommet på
    if (i < 0) requestAnimationFrame(() => { const el = [...document.querySelectorAll(`#grid .w[data-wid="${id}"]`)].pop(); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('w-new'); setTimeout(() => el.classList.remove('w-new'), 2200); } else toast((WIDGETS[id] || 'Kortet') + ' er tilføjet nederst'); });
  },
  sizeFor: (b) => { ui.sizeFor = ui.sizeFor === b.dataset.id ? null : b.dataset.id; renderMain(); },
  resetMyLayout: () => { if (isPhone()) { settings.phoneLayout = null; save(); renderMain(); return; } if (settings.layouts) delete settings.layouts[settings.me]; save(); renderMain(); },
  gridCols: (b) => { settings.gridColsBy = { ...(settings.gridColsBy || {}), [settings.me || '']: +b.dataset.v }; save(); renderMain(); },
  auWKid: (b) => { const x = editLayout().find((y) => y.id === b.dataset.id); if (x) { x.kid = b.dataset.v; save(); renderMain(); } },
  wOpt: (b) => { const x = editLayout().find((y) => y.id === b.dataset.id); if (x) { x[b.dataset.k] = +b.dataset.v; save(); renderMain(); } },
  freeReset: () => { editLayout().forEach((x) => { delete x.x; delete x.y; }); save(); renderMain(); },
  shape: (b) => { const x = editLayout().find((y) => y.id === b.dataset.id); if (x && isPhone()) { x.pw = +b.dataset.w; x.ph = +b.dataset.h; ui.sizeFor = null; save(); renderMain(); return; } if (x) { x.w = +b.dataset.w; x.h = +b.dataset.h; delete x.size; if (x.x && x.y) freeResolve(editLayout(), x.id); ui.sizeFor = null; save(); renderMain(); } },
  calPrev: () => { ui.calWeek--; calWkSync(-1); renderMain(); }, calNext: () => { ui.calWeek++; calWkSync(1); renderMain(); }, calToday: () => { ui.calWeek = 0; ui.calDay = ''; renderMain(); },
  wModel: (b) => { settings.weather.model = b.dataset.model; save(); D.wx = {}; renderMain(); loadWeather(); },
  compare: () => { if (D.compare) { D.compare = null; renderMain(); return; } D.compare = []; renderMain(false); loadCompare(); },
  svcOffHere: (b) => { ui.setTab = 'tjenester'; act.svcToggle(b); },
  svcToggle: (b) => {
    const id = b.dataset.id; settings.services = { ...(settings.services || {}), [id]: !svcOn(id) }; save();
    if (!pageOn(ui.page)) ui.page = 'forside';
    renderAll(); if (svcOn(id)) loadAll(); else { mergeHS(); mergeTS(); mergeAula(); mergeDbu(); softRender(); bellRefresh(); }
  },
  wStepSet: (b) => { settings.weather.step = +b.dataset.v; save(); renderMain(); },
  themeFlip: () => { const want = isDarkTheme(currentThemeId()) ? 'light' : 'dark'; settings.themeForce = (want === 'dark') === isDarkTheme(baseThemeId()) ? '' : want; save(); applyTheme(); renderHeader(); renderNav(); renderFooter(); softRender(); },
  // Luk app (kun i easyHome-appen på Android): kræver to tryk, så den ikke lukkes ved et uheld
  phNext: () => { PHS.idx++; PHS.at = Date.now(); phPaint(); },
  phSet: (b) => { const v = b.dataset.v; settings.photos = { ...phCfg(), [b.dataset.k]: v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v }; save(); if (b.dataset.k === 'src') { PHS.idx = 0; PHS.at = Date.now(); phPaint(true); } renderMain(false); renderNav(); },
  phAlbAdd: async () => {
    // Linket kan se forskelligt ud (fx …/sharedalbum/da-dk/#B0abc;GUID eller med mellemrum/tekst omkring) – albummets kode er det efter #
    const v = (($('#phAlb') || {}).value || '').trim(); const raw = v.includes('#') ? v.slice(v.lastIndexOf('#') + 1) : v;
    // Albummets kode: efter # – ellers den sidste lange bogstav/tal-kode i linket (links uden #)
    const m = /\/shared\/album\/([A-Za-z0-9_-]{6,80})/.exec(v) || /^([A-Za-z0-9]{6,80})/.exec(raw.trim()) || (() => { const c = (v.replace(/^https?:\/\/[^/]+/, '').match(/[A-Za-z0-9]{10,80}/g) || []).filter((x) => !/^(sharedalbum|photos|icloud)$/i.test(x)); return c.length ? [0, c[c.length - 1]] : null; })();
    if (!m) { ui.phAlbErr = /share\.icloud\.com|icloud\.com\/photos/.test(v) ? 'Det er et link til enkelte billeder – brug linket fra et delt album med Offentligt websted slået til' : `Kunne ikke læse linket (det starter med ${esc((v.match(/^https?:\/\/[^/]+\/[^/#?]*/) || [v.slice(0, 20)])[0])}…)`; renderMain(false); return; }
    if (PH.albums().some((a) => a.t === m[1])) { ui.phAlbErr = 'Albummet er allerede tilføjet'; renderMain(false); return; }
    ui.phAlbBusy = true; ui.phAlbErr = ''; renderMain(false);
    try { const j = await PH.checkAlbum(m[1]); const c = phCfg(); settings.photos = { ...c, albums: [...(c.albums || []), { t: m[1], name: j.name, by: ui.phOwner ?? settings.me ?? '' }] }; settings.photosRev = Date.now(); save(); await PH.load(true); toast(`${j.name}: ${(j.photos || []).length} billeder`); }
    catch (e) { ui.phAlbErr = e.message; }
    ui.phAlbBusy = false; renderMain(false);
  },
  phAlbSync: async (b) => { const t = b.dataset.t; ui.phAlbSync = t; renderMain(false); try { const j = await PH.checkAlbum(t); await PH.load(true); settings.photosRev = Date.now(); PHS.rev = settings.photosRev; save(); toast(`${j.name}: ${(j.photos || []).length} billeder`); } catch (e) { toast('iCloud: ' + e.message); } ui.phAlbSync = ''; renderMain(false); },
  phAlbRm: (b) => { const t = b.dataset.t; if (ui.phAlbRm !== t) { ui.phAlbRm = t; renderMain(false); setTimeout(() => { ui.phAlbRm = ''; }, 4000); return; } ui.phAlbRm = ''; const c = phCfg(); settings.photos = { ...c, albums: (c.albums || []).filter((a) => a.t !== t) }; settings.photosRev = Date.now(); save(); PH.state.list = PH.state.list.filter((p) => p.album !== t); renderMain(false); },
  phOwner: (b) => { ui.phOwner = b.dataset.v; renderMain(false); },
  phMusT: () => { const c = phCfg(); settings.photos = { ...c, mus: c.mus === false }; save(); renderMain(false); },
  phToggle: (b) => { const c = phCfg(); settings.photos = { ...c, [b.dataset.k]: !c[b.dataset.k] }; save(); renderMain(false); },
  appUpdate: (b) => { b.classList.add('pending'); toast('Henter den nyeste app …'); LY.native('appUpdate', {}, 180000).then((r) => { toast(r.need === 'permission' ? 'Tillad easyHome at installere apps, og tryk Opdater appen igen' : 'Tryk Installér, når Android spørger'); }).catch((e) => toast(/Ukendt/.test(e.message) ? 'Denne app kan ikke opdatere sig selv endnu – brug Hent appen én gang' : 'Opdatering: ' + e.message)).finally(() => b.classList.remove('pending')); },
  offAllow: () => { LY.native('offAllow', {}, 5000).catch(() => {}); ui.offAdmin = undefined; setTimeout(() => { ui.offAdmin = undefined; if (ui.page === 'indstillinger') renderMain(); }, 8000); },
  phSaverNow: () => { setTimeout(phSaverOpen, 300); },
  phRm: async (b) => { const id = b.dataset.id; if (ui.phRmAsk !== id) { ui.phRmAsk = id; renderMain(false); clearTimeout(ui.phRmT); ui.phRmT = setTimeout(() => { ui.phRmAsk = ''; renderMain(false); }, 4000); return; } ui.phRmAsk = ''; try { await PH.remove(id); } catch (e) { toast('Kunne ikke slette: ' + e.message); } renderMain(false); },
  // Ét kamera i stor – men alle kameraer sendes med, så man kan swipe mellem dem
  camLive: (b) => { const ids = CM.state.cams.filter((c) => !c.state || c.state === 'CONNECTED' || c.id === b.dataset.id).map((c) => c.id); const i = ids.indexOf(b.dataset.id); CM.live(i >= 0 ? ids : [b.dataset.id], i >= 0 ? i : 0).catch((e) => toast('Kamera: ' + e.message)); },
  camLiveAll: () => { const ids = CM.state.cams.filter((c) => !c.state || c.state === 'CONNECTED').map((c) => c.id); if (ids.length) CM.live(ids).catch((e) => toast('Kamera: ' + e.message)); },
  camSetup: async () => {
    const host = ($('#camHost') || {}).value || ''; const kEl = $('#camKey'); const key = (kEl && kEl.value) || '';
    if (!host.trim()) { toast('Skriv NVR\'ens adresse'); return; }
    ui.camBusy = true; renderMain(false);
    try { const cs = await CM.setup(host.trim(), key.trim()); toast(cs.length ? `Forbundet – ${cs.length} ${cs.length === 1 ? 'kamera' : 'kameraer'}` : 'Forbundet'); }
    catch (e) { CM.state.err = e.message; }
    ui.camBusy = false; if (kEl) kEl.value = ''; renderMain(false);
  },
  camForget: async () => { if (!ui.camForgetAsk) { ui.camForgetAsk = true; renderMain(false); setTimeout(() => { ui.camForgetAsk = false; }, 4000); return; } ui.camForgetAsk = false; await CM.forget().catch(() => {}); renderMain(false); },
  camRefresh: () => { CM.list().then(() => renderMain(false)).catch(() => renderMain(false)); },
  swRender: (b) => { const sw = b.dataset.v === '1'; LY.native('render', { sw }, 4000).then((r) => { ui.swRender = !!r.sw; renderMain(false); toast(r.sw ? 'Tegner uden grafikkort' : 'Tegner med grafikkort'); }).catch(() => toast('Kræver den nyeste app')); },
  smOpen: () => { ui.smOpen = !ui.smOpen; renderMain(false); },
  usOpen: () => { ui.usOpen = !ui.usOpen; if (ui.usOpen) US.all(true).then(usRender); renderMain(false); },
  tlOpen: () => { ui.tlOpen = !ui.tlOpen; renderMain(false); },
  tlDay: (b) => { ui.tlDay = Math.max(0, Math.min(13, (ui.tlDay || 0) + +b.dataset.v)); renderMain(false); },
  usN: (b) => { ui.usN = +b.dataset.v; renderMain(false); },
  usScr: (b) => { ui.usScr = b.dataset.v; renderMain(false); },
  usWho: (b) => { ui.usWho = b.dataset.v; renderMain(false); },
  smSel: (b) => { ui.smSel = ui.smSel === b.dataset.k ? '' : b.dataset.k; renderMain(false); },
  openDesktop: () => LY.openDesktop(),
  closeApp: () => {
    if (!ui.closeAsk) { ui.closeAsk = true; renderMain(false); clearTimeout(ui.closeT); ui.closeT = setTimeout(() => { ui.closeAsk = false; if (ui.page === 'indstillinger') renderMain(false); }, 4000); return; }
    ui.closeAsk = false; clearTimeout(ui.closeT); LY.closeApp(); renderMain(false);
  },
  awake: () => { settings.keepAwake = !settings.keepAwake; save(); applyWakeLock(); renderHeader(); renderNav(); renderFooter(); toast(settings.keepAwake ? 'Skærmen holdes tændt – slukker ikke' : 'Skærmen må slukke igen'); },
  favMove: (b) => {
    const ids = S.favorites(true).map((f) => f.id); const i = ids.indexOf(b.dataset.id); const j = i + +b.dataset.d;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]]; settings.sonos.favOrder = ids; save(); renderMain();
  },
  tmStart: (b) => { TM.start(+b.dataset.m); },
  tmPickOpen: () => { ui.tmPick = ''; renderTmPicker(); },
  tmPickClose: () => { ui.tmPick = null; renderTmPicker(); },
  tmKey: (b) => { ui.tmPick = (tmPickDigits() + b.dataset.k).slice(-6); renderTmPicker(); },
  tmBack: () => { ui.tmPick = tmPickDigits().slice(0, -1); renderTmPicker(); },
  tmPickAdd: (b) => { const p = tmPickParts(); let t = p.h * 3600 + p.m * 60 + p.s + +b.dataset.m * 60; t = Math.min(t, 99 * 3600 + 59 * 60 + 59); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s2 = t % 60; ui.tmPick = String(h).padStart(2, '0') + String(m).padStart(2, '0') + String(s2).padStart(2, '0'); renderTmPicker(); },
  tmPickStart: () => {
    const p = tmPickParts(); const sec = p.h * 3600 + p.m * 60 + p.s; if (!sec) return;
    const label = [p.h ? p.h + ' t' : '', p.m ? p.m + ' min' : '', p.s ? p.s + ' sek' : ''].filter(Boolean).join(' ');
    TM.start(sec / 60, label); ui.tmPick = null; renderTmPicker();
  },
  tmToggle: (b) => { TM.toggle(b.dataset.id); },
  tmAdd: (b) => { TM.add(b.dataset.id, +b.dataset.m); },
  tmRm: (b) => { TM.remove(b.dataset.id); timerTick(); },
  tmStopAll: () => { TM.stopAll(); timerTick(); },
  sfPreset: (b) => {
    const urls = b.dataset.urls.split('|'); const v = b.dataset.v === 'my' ? 'my' : +b.dataset.v;
    SF.preset(SF.state.devices.filter((d) => urls.includes(d.url)), v).then((skip) => { if (skip) toast(skip === 1 ? 'Én screen kan ikke stille sig på en mellemstilling' : skip + ' screens kan ikke stille sig på en mellemstilling'); }).catch((e) => toast('Somfy: ' + e.message));
  },
  spAdd: () => { settings.somfyPresets = (settings.somfyPresets && settings.somfyPresets.length ? settings.somfyPresets : SF.DEFAULT_PRESETS.map((p) => ({ ...p }))).concat([{ id: uid(), name: 'Ny', v: 75 }]); save(); renderMain(); },
  spRm: (b) => { const l = (settings.somfyPresets && settings.somfyPresets.length ? settings.somfyPresets : SF.DEFAULT_PRESETS.map((p) => ({ ...p }))); l.splice(+b.dataset.i, 1); settings.somfyPresets = l; save(); renderMain(); },
  spReset: () => { settings.somfyPresets = []; save(); renderMain(); },
  sfCmd: (b) => { SF.command(b.dataset.urls.split('|'), b.dataset.cmd).catch((e) => toast('Somfy: ' + e.message)); },
  sfTest: () => { ui.sfMsg = 'Tjekker …'; renderMain(); SF.refresh().then(() => { ui.sfMsg = SF.state.configured === false ? 'Somfy-login mangler i workeren.' : SF.state.error ? SF.state.error : `Forbundet ✓ ${SF.state.devices.length} enheder fundet.`; renderMain(); }); },
  mdRecipe: (b) => {
    if (LY.isHub()) { ui.mdRec = b.dataset.id || null; ui.mdRecE = b.dataset.e ? { rid: b.dataset.id, eid: b.dataset.e, wk: b.dataset.w, servings: +b.dataset.s || null } : null; ui.mdFull = false; if (ui.page !== 'madro') act.nav({ dataset: { page: 'madro' } }); else renderMain(); return; } // vægskærmen: opskriften vises på Madro-siden
    const id = b.dataset.id; madroSub = 'opskrifter'; act.nav({ dataset: { page: 'madro' } });
    // Åbn opskriften inde i Madro, så snart Madro har hentet kogebogen
    let tries = 0; const t = setInterval(() => {
      const f = document.getElementById('madroFrame'); tries++;
      try { const w = f && f.contentWindow; if (w && w.getRecipe && w.getRecipe(id)) { clearInterval(t); w.openRecipe(id); } } catch (e) { /* ignorer */ }
      if (tries > 60) clearInterval(t);
    }, 250);
  },
  mdView: (b) => { const order = ['plan', 'shop', 'book']; const d = Math.sign(order.indexOf(b.dataset.v) - order.indexOf(ui.mdView || 'plan')); ui.mdView = b.dataset.v; renderMain(false); auSlide(d); },
  mdChk: (b) => { const id = b.dataset.id; const k = b.dataset.k; ui.mdDone = ui.mdDone || {}; const l = ui.mdDone[id] || []; ui.mdDone[id] = l.includes(k) ? l.filter((x) => x !== k) : l.concat(k); renderMain(false); },
  mdChkReset: (b) => { if (ui.mdDone) delete ui.mdDone[b.dataset.id]; renderMain(false); },
  mdQClear: () => { mdQClear(); renderMain(false); },
  mdFClear: () => { ui.mdF = {}; renderMain(false); },
  kalDay: (b) => { const v = Math.max(KAL_MIN, Math.min(KAL_MAX, +b.dataset.v || 0)); const d = Math.sign(v - kalOff()); ui.kalDay = v; renderMain(false); if (d) auSlide(d); },
  ehTab: (b) => { const v = b.dataset.v; const pg = v === 'bil' ? (svcUsed('tesla') && pageOn('bilen') ? 'bilen' : 'trafik') : v; act.nav({ dataset: { page: pg, direct: '1' } }); },
  kalTab: (b) => { const v = b.dataset.v; if (v === 'over' || v === 'kalender') { ui.kalOver = v === 'over'; if (ui.page !== 'kalender') act.nav({ dataset: { page: 'kalender', direct: '1' } }); else renderMain(false); } else act.nav({ dataset: { page: v, direct: '1' } }); },
  mdNoteOpen: (b) => { ui.mdNote = { e: b.dataset.e, w: b.dataset.w, t: b.dataset.t, sub: b.dataset.sub }; ui.mdDelAsk = null; renderMain(false); },
  mdNoteClose: () => { ui.mdNote = null; ui.mdDelAsk = null; renderMain(false); },
  mdDel: async (b) => { const eid = b.dataset.e; if (ui.mdDelAsk !== eid) { ui.mdDelAsk = eid; renderMain(false); clearTimeout(ui.mdDelT); ui.mdDelT = setTimeout(() => { if (ui.mdDelAsk === eid) { ui.mdDelAsk = null; renderMain(false); } }, 4000); return; }
    ui.mdDelAsk = null;
    // Er der handlet ind til retten, og står varerne stadig på listen? Så spørges der først
    const e0 = (MD.state.plans[b.dataset.w] || []).find((x) => x.id === eid); const r0 = e0 && e0.recipeId ? MD.state.recipes[e0.recipeId] || {} : null;
    const items = r0 && r0.title && e0.shopped ? MD.dishItems(r0.title, e0.shopped.added) : [];
    if (items.length) { ui.mdDelQ = { wk: b.dataset.w, eid, title: r0.title, added: e0.shopped.added, n: items.length }; renderMain(false); return; }
    try { await MD.removeFromPlan(b.dataset.w, eid); toast('Fjernet fra madplanen'); ui.mdRec = null; ui.mdRecE = null; ui.mdNote = null; } catch (e) { toast('Madro: ' + e.message); } renderMain(false); },
  mdDelBoth: async () => { const Q = ui.mdDelQ; if (!Q) return; ui.mdDelQ = null;
    try { await MD.removeDishItems(Q.title, Q.added); await MD.removeFromPlan(Q.wk, Q.eid); toast(`${Q.title} og ${Q.n} ${Q.n === 1 ? 'vare' : 'varer'} er fjernet`); ui.mdRec = null; ui.mdRecE = null; } catch (e) { toast('Madro: ' + e.message); } renderMain(false); },
  mdDelOnly: async () => { const Q = ui.mdDelQ; if (!Q) return; ui.mdDelQ = null;
    try { await MD.removeFromPlan(Q.wk, Q.eid); toast('Fjernet fra madplanen – varerne står stadig på listen'); ui.mdRec = null; ui.mdRecE = null; } catch (e) { toast('Madro: ' + e.message); } renderMain(false); },
  mdDelNo: () => { ui.mdDelQ = null; renderMain(false); },
  mdSuggest: () => { const today = startOfDay(new Date()); const mon = addDays(MD.mondayOf(today), 7 * (ui.mdWk || 0)); const dates = []; const keep = [];
    for (let i = 0; i < 7; i++) { const d = addDays(mon, i); const ms = MD.mealsOn(d); ms.forEach((m) => { if (m.id) keep.push(m.id); }); if (d >= today && !ms.length) dates.push(d); }
    ui.mdSug = { dates, keep, rows: MD.suggestWeek(dates, { keepIds: keep }).map((x) => ({ ...x, on: true })) }; renderMain(false); },
  mdSugMove: (b) => { const S = ui.mdSug; if (!S) return; const i = +b.dataset.i; const j = i + +b.dataset.d; if (j < 0 || j >= S.rows.length) return;
    // retterne bytter dag (datoerne bliver stående) – derefter regnes "Bruger igen" om efter den nye rækkefølge
    const R = S.rows.slice(); [R[i], R[j]] = [R[j], R[i]];
    const re = MD.suggestWeek(S.dates, { keepIds: S.keep, fixed: R.map((x) => x.rid) });
    S.rows = re.map((x, k) => ({ ...x, on: R[k].on, tried: R[k].tried, alts: R[k].alts })); renderMain(false); },
  mdSugClose: () => { ui.mdSug = null; renderMain(false); },
  mdSugT: (b) => { const r = ui.mdSug && ui.mdSug.rows[+b.dataset.i]; if (r) r.on = !r.on; renderMain(false); },
  mdSugSwap: (b) => { const S = ui.mdSug; if (!S) return; const i = +b.dataset.i; const row = S.rows[i]; const others = S.rows.filter((_, j) => j !== i).map((x) => x.rid);
    const alts = row.alts.filter((id) => id !== row.rid && !others.includes(id)); row.tried = (row.tried || []).concat(row.rid);
    const next = alts.find((id) => !row.tried.includes(id)) || alts[0]; if (!next) return;
    // genberegn delte indkøb for den nye ret ud fra resten af ugen
    const fixed = S.rows.map((x, j) => (j === i ? next : x.rid)); const re = MD.suggestWeek(S.dates, { keepIds: S.keep, fixed });
    S.rows = re.map((x, j) => ({ ...x, on: S.rows[j] ? S.rows[j].on : true, tried: S.rows[j] && S.rows[j].tried, alts: j === i ? row.alts : (S.rows[j] || x).alts })); renderMain(false); },
  mdSugGo: async (b) => { const S = ui.mdSug; if (!S) return; b.disabled = true; let n = 0;
    try { for (const x of S.rows.filter((r) => r.on)) { const r = MD.state.recipes[x.rid] || {}; await MD.addToPlan(x.date, { recipeId: x.rid, servings: r.servings || 4 }); n++; } toast(`${n} ${n === 1 ? 'ret' : 'retter'} er sat på madplanen`); ui.mdSug = null; } catch (e) { toast('Madro: ' + e.message); b.disabled = false; } renderMain(false); },
  mdShopWeek: () => { const today = startOfDay(new Date()); const mon = addDays(MD.mondayOf(today), 7 * (ui.mdWk || 0)); const blocks = [];
    for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (d < today) continue; MD.mealsOn(d).forEach((m) => { if (m.id && (!m.status || m.status.cls === 'none')) blocks.push({ eid: m.eid, wk: m.wk, title: m.title, label: cap(DAYS_LONG[d.getDay()]), rows: MD.shopRows(m.id, m.servings) }); }); }
    ui.mdShop = { blocks }; renderMain(false); },
  mdShopRec: (b) => { const id = b.dataset.id; const r = MD.state.recipes[id] || {}; const E = ui.mdRecE && ui.mdRecE.rid === id ? ui.mdRecE : null;
    ui.mdShop = { blocks: [{ eid: E ? E.eid : '', wk: E ? E.wk : '', title: r.title || 'Ret', label: E ? 'Fra madplanen' : '', rows: MD.shopRows(id, E ? E.servings : r.servings) }] }; renderMain(false); },
  mdShopT: (b) => { const r = ui.mdShop && ui.mdShop.blocks[+b.dataset.b].rows[+b.dataset.r]; if (r) r.on = !r.on; renderMain(false); },
  mdShopAll: (b) => { const bl = ui.mdShop && ui.mdShop.blocks[+b.dataset.b]; if (!bl) return; const all = bl.rows.every((r) => r.on); bl.rows.forEach((r) => { r.on = !all; }); renderMain(false); },
  mdShopClose: () => { ui.mdShop = null; renderMain(false); },
  mdShopGo: async (b) => { if (!ui.mdShop) return; b.disabled = true; try { const n = await MD.shopAdd(ui.mdShop.blocks); toast(`${n} ${n === 1 ? 'vare' : 'varer'} lagt på indkøbslisten`); ui.mdShop = null; ui.mdRec = null; ui.mdView = 'shop'; } catch (e) { toast('Madro: ' + e.message); b.disabled = false; } renderMain(false); },
  mdPick: (b) => { ui.mdPick = ui.mdPick === b.dataset.id ? null : b.dataset.id; renderMain(false); },
  mdPutRec: async (b) => { const r = MD.state.recipes[b.dataset.id] || {}; const d = new Date(+b.dataset.d); ui.mdPick = null;
    try { await MD.addToPlan(d, { recipeId: b.dataset.id, servings: r.servings || 4 }); toast(`${r.title || 'Retten'} er sat på ${DAYS_LONG[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`); ui.mdRec = null; mdQClear(); } catch (e) { toast('Madro: ' + e.message); } renderMain(false); },
  mdAddDay: (b) => { ui.mdAdd = { ...(ui.mdAdd || {}), d: b.dataset.d ? +b.dataset.d : null, mode: (ui.mdAdd && ui.mdAdd.mode) || 'book' }; renderMain(false); },
  mdAddMode: (b) => { if (ui.mdAdd) ui.mdAdd.mode = b.dataset.v; renderMain(false); },
  mdAddClose: () => { ui.mdAdd = null; renderMain(false); },
  mdPreset: (b) => { if (ui.mdAdd) ui.mdAdd.note = b.dataset.v; const i = document.getElementById('mdNote'); if (i) i.value = b.dataset.v; renderMain(false); setTimeout(() => document.getElementById('mdSub')?.focus(), 50); },
  mdAddRec: async (b) => { const A = ui.mdAdd; if (!A || !A.d) return; const r = MD.state.recipes[b.dataset.id] || {}; const d = new Date(A.d);
    try { await MD.addToPlan(d, { recipeId: b.dataset.id, servings: r.servings || 4 }); toast(`${r.title || 'Retten'} er sat på ${DAYS_LONG[d.getDay()]}`); ui.mdAdd = null; mdQClear(); } catch (e) { toast('Madro: ' + e.message); } renderMain(false); },
  mdAddNote: async () => { const A = ui.mdAdd; if (!A || !A.d) return; const n = (document.getElementById('mdNote') || {}).value || ''; const s = (document.getElementById('mdSub') || {}).value || '';
    if (!n.trim()) { document.getElementById('mdNote')?.focus(); return; } const d = new Date(A.d); const e = { note: n.trim() }; if (s.trim()) e.sub = s.trim();
    try { await MD.addToPlan(d, e); toast(`${n.trim()} er skrevet på ${DAYS_LONG[d.getDay()]}`); ui.mdAdd = null; } catch (err) { toast('Madro: ' + err.message); } renderMain(false); },
  mdLay: (b) => { ui.mdLay = b.dataset.v || ''; renderMain(); },
  mdWk: (b) => { ui.mdWk = +b.dataset.v; renderMain(); },
  mdMeal: (b) => { ui.mdMeal = b.dataset.v; renderMain(); },
  mdTick: (b) => { MD.toggleItem(b.dataset.id); },
  mdAdd: async () => { const i = document.getElementById('mdAddIn'); const v = i && i.value.trim(); if (!v) { i && i.focus(); return; } i.value = ''; ui.mdSq = ''; renderMain(false); try { await MD.addItem(v); } catch (e) { toast('Madro: ' + e.message); } },
  mdSug: async (b) => { const i = document.getElementById('mdAddIn'); if (i) i.value = ''; ui.mdSq = ''; renderMain(false); try { await MD.addItem(b.dataset.v); toast(b.dataset.v + ' er på listen'); } catch (e) { toast('Madro: ' + e.message); } },
  mdEditClose: () => { ui.mdEdit = null; ui.mdItemDelAsk = false; renderMain(false); },
  mdEditSave: async () => { const id = ui.mdEdit; const g = (k) => (document.getElementById(k) || {}).value; const name = String(g('mdEName') || '').trim(); if (!name) { document.getElementById('mdEName')?.focus(); return; }
    const av = String(g('mdEAmt') || '').trim().replace(',', '.'); const amount = av === '' || isNaN(+av) ? null : +av;
    ui.mdEdit = null; renderMain(false); try { await MD.updateItem(id, { name, amount, unit: g('mdEUnit') || '', category: g('mdECat') || '' }); toast('Varen er rettet'); } catch (e) { toast('Madro: ' + e.message); } },
  mdItemDel: async () => { const id = ui.mdEdit; if (!ui.mdItemDelAsk) { ui.mdItemDelAsk = true; renderMain(false); setTimeout(() => { if (ui.mdItemDelAsk) { ui.mdItemDelAsk = false; renderMain(false); } }, 4000); return; }
    ui.mdItemDelAsk = false; ui.mdEdit = null; renderMain(false); try { await MD.deleteItem(id); toast('Varen er slettet'); } catch (e) { toast('Madro: ' + e.message); } },
  mdFoundT: () => { settings.mdHideFound = !settings.mdHideFound; save(); renderMain(false); },
  mdFinish: async () => { if (!ui.mdFinAsk) { ui.mdFinAsk = true; renderMain(false); clearTimeout(ui.mdFinT); ui.mdFinT = setTimeout(() => { ui.mdFinAsk = false; renderMain(false); }, 4000); return; }
    ui.mdFinAsk = false; try { const n = await MD.finishTrip(); const left = MD.openItems().length; toast(`Indkøbet er afsluttet (${n} ${n === 1 ? 'vare' : 'varer'})${left ? ` · ${left} står stadig på listen` : ''}`); } catch (e) { toast('Madro: ' + e.message); } renderMain(false); },
  mdGroup: (b) => { ui.mdGroup = b.dataset.v; settings.mdGroup = b.dataset.v; save(); renderMain(false); },
  mdFull: () => { ui.mdFull = true; renderMain(); },
  mdFullClose: () => { ui.mdFull = false; renderMain(); },
  mdOpen: (b) => { if (LY.isHub()) { const s = b.dataset.sub || ''; ui.mdView = /indkob/.test(s) ? 'shop' : /opskrift/.test(s) ? 'book' : 'plan'; ui.mdFull = false; act.nav({ dataset: { page: 'madro' } }); return; } madroSub = b.dataset.sub || ''; act.nav({ dataset: { page: 'madro' } }); },
  sShuffle: () => { const m = S.nowPlaying().modes; S.setPlayModes({ shuffle: !m.shuffle }).catch(() => toast('Sonos kunne ikke skifte')); renderMain(); },
  sRepeat: () => { const m = S.nowPlaying().modes; const nx = m.repeatOne ? { repeat: false, repeatOne: false } : m.repeat ? { repeat: false, repeatOne: true } : { repeat: true, repeatOne: false }; S.setPlayModes(nx).catch(() => toast('Sonos kunne ikke skifte')); renderMain(); },
  wxDay: (b) => { ui.wxDay = +b.dataset.i; renderMain(); },
  newsView: (b) => { settings.newsView = b.dataset.v; save(); renderMain(false); },
  newsPick: (b) => { if (isPhone()) { const it = (D.news && D.news.items || []).find((i) => i.link === b.dataset.url); R.openReader(b.dataset.url, it ? it.source : ''); return; } ui.newsSel = b.dataset.url; renderMain(); }, // telefon: artiklen åbnes i fuld skærm
  newsFilter: (b) => { ui.newsFilter = b.dataset.id; ui.newsSel = null; renderMain(false); },
  sVol: (b) => {
    if (!S.state.volume) return;
    const v = Math.max(0, Math.min(100, (S.state.volume.volume || 0) + +b.dataset.d));
    S.state.volume.volume = v; renderFooter();
    clearTimeout(volTimer); volTimer = setTimeout(() => sonosDo(() => S.setVolume(v)), 350);
  },
  pickMe: (b) => { const to = settings.me === b.dataset.id ? '' : b.dataset.id;
    // Fra et barn med begrænset adgang til en anden bruger: kræver forældrekoden (hvis der er sat en)
    if (myAccess() && to !== settings.me && (settings.access || {}).pin && !accessOf(to) && !ui.pinOk) { pinAsk(() => act.pickMe({ dataset: { id: b.dataset.id } }), to); return; }
    if (ui.pinOk) ui.pinOk = false;
    settings.me = to; save(); applyTheme(); L.applyLook(); renderHeader(); renderNav(); renderMain(); },
  memAdd: () => { const colors = ['#D0563C', '#4C78D0', '#D9A400', '#2E9D5B', '#7A5AC8', '#C2407E']; const m = settings.family.members; m.push({ id: uid(), name: '', color: colors[m.length % colors.length] }); save(); renderMain(); setTimeout(() => { const el = document.querySelectorAll('[data-mem][data-field=name]'); if (el.length) el[el.length - 1].focus(); }, 50); },
  famAsk: (b) => { ui.famAsk = b.dataset.k; renderMain(); },
  famDo: async (b) => { const [k, v] = b.dataset.k.split(':'); ui.famAsk = '';
    try { if (k === 'unmem') await FA.removeMember(v); else if (settings.personal && FA.state.family) await FA.removePerson(v); else { const i = settings.family.members.findIndex((m) => m.id === v); if (i >= 0) settings.family.members.splice(i, 1); save(); } ui.famMsg = null; } catch (e) { ui.famMsg = { err: true, text: FA.errText(e) }; } renderMain(); },
  famRole: async (b) => { try { await FA.setRole(b.dataset.uid, b.dataset.r); } catch (e) { ui.famMsg = { err: true, text: FA.errText(e) }; } renderMain(); },
  famUninv: async (b) => { try { await FA.uninvite(b.dataset.mail); } catch (e) { ui.famMsg = { err: true, text: FA.errText(e) }; } renderMain(); },
  famInvOpen: (b) => { ui.famInv = b.dataset.id; renderMain(); setTimeout(() => { const i = $('#famInvMail'); if (i) i.focus(); }, 30); },
  famInvSend: async (b) => { const mail = ($('#famInvMail') || {}).value || ''; const r = FA.people().find((x) => x.id === b.dataset.id); ui.famInv = null;
    try { const ok = await FA.invite(mail, b.dataset.id, r ? r.name : ''); ui.famMsg = { err: !ok, text: ok ? `Invitation sendt til ${mail.trim()}` : 'Invitationen er gemt, men mailen kunne ikke sendes.' }; } catch (e) { ui.famMsg = { err: true, text: FA.errText(e) }; } renderMain(); },
  famAdd: (b) => { ui.famAdd = !!b.dataset.v; renderMain(); setTimeout(() => { const i = $('#famAddName'); if (i) i.focus(); }, 30); },
  famAddDo: async () => { const nm = (($('#famAddName') || {}).value || '').trim(); const mail = (($('#famAddMail') || {}).value || '').trim(); if (!nm) return; ui.famAdd = false;
    try {
      if (settings.personal && FA.state.family) { const id = await FA.addPerson(nm); if (mail) { const ok = await FA.invite(mail, id, nm); ui.famMsg = { err: !ok, text: ok ? `${nm} er tilføjet, og invitationen er sendt` : `${nm} er tilføjet, men mailen kunne ikke sendes` }; } else ui.famMsg = { err: false, text: `${nm} er tilføjet` }; }
      else { act.memAdd(); const m = settings.family.members[settings.family.members.length - 1]; if (m) { m.name = nm; save(); } }
    } catch (e) { ui.famMsg = { err: true, text: FA.errText(e) }; } renderMain(); },
  memRmAsk: (b) => { ui.memRm = b.dataset.i === '' ? null : +b.dataset.i; renderMain(); },
  memColor: (b) => { const m = settings.family.members.find((x) => x.id === b.dataset.id); if (m) { m.color = b.dataset.c; save(); renderHeader(); renderMain(); } },
  memRm: (b) => { ui.memRm = null; const [m] = settings.family.members.splice(+b.dataset.i, 1); if (m) { settings.calendars.forEach((c) => { if (c.owner === m.id) c.owner = ''; }); if (settings.me === m.id) settings.me = ''; } save(); renderHeader(); renderMain(); },
  // QR-kode til en ny skærm/telefon: gælder i 5 minutter og kan kun bruges én gang
  pairShow: async () => {
    let m = document.getElementById('pairModal');
    if (!m) { m = document.createElement('div'); m.id = 'pairModal'; m.className = 'reader pair'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Forbind ny skærm'); document.body.appendChild(m); m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-pclose]')) { clearInterval(m._t); m.remove(); } }); }
    m.innerHTML = '<div class="pairbox"><div class="empty">Laver QR-kode …</div></div>';
    try {
      if (!window.qrcode) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'qrcode.js?v=' + (window.__appVersion || ''); sc.onload = res; sc.onerror = () => rej(new Error('QR')); document.head.appendChild(sc); });
      const r = await A.authCall('/auth/pair');
      const url = location.origin + location.pathname + '#pair=' + r.code;
      const q = window.qrcode(0, 'M'); q.addData(url); q.make();
      m.innerHTML = `<div class="pairbox"><b>Scan med telefonens kamera</b><div class="pairqr">${q.createSvgTag({ cellSize: 6, margin: 2, scalable: true })}</div><div class="paircode" aria-label="Kode">${esc(r.code)}</div><div class="small muted" id="pairLeft"></div><button class="btn dark" data-pclose>Luk</button></div>`;
      const tick = () => { const left = Math.max(0, Math.round((r.expires - Date.now()) / 1000)); const el = document.getElementById('pairLeft'); if (el) el.textContent = left ? `Gælder ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · kan bruges én gang` : 'Udløbet – luk og prøv igen'; if (!left) clearInterval(m._t); };
      tick(); clearInterval(m._t); m._t = setInterval(tick, 1000);
    } catch (e) { m.innerHTML = `<div class="pairbox"><b>Kunne ikke lave QR-kode</b><div class="small err">${esc(e.message === 'QR' ? 'QR-modulet kunne ikke hentes.' : e.message)}</div><button class="btn dark" data-pclose>Luk</button></div>`; }
  },
  famCodeSave: async () => {
    const a = $('#famCode').value; const b2 = $('#famCode2').value;
    if (a.length < 6) { ui.famMsg = { err: true, text: 'Koden skal være mindst 6 tegn.' }; renderMain(); return; }
    if (a !== b2) { ui.famMsg = { err: true, text: 'De to koder er ikke ens.' }; renderMain(); return; }
    try { await A.authCall('/auth/setup', { family: settings.family.name, code: a }); ui.famMsg = { err: false, text: `Gemt ✓ Log ind på nye skærme med "${settings.family.name}" og koden.` }; }
    catch (e) { ui.famMsg = { err: true, text: /404|Ukendt/.test(e.message) ? 'Workeren er ikke opdateret endnu – prøv igen om et par minutter.' : e.message }; }
    renderMain();
  },
  logoutHere: () => { A.logout('Skærmen er logget ud.'); },
  logoutAll: async () => {
    try { const r = await A.authCall('/auth/logout-all'); settings.proxy.key = r.token; save(); ui.famMsg = { err: false, text: 'Alle andre skærme er logget ud ✓' }; }
    catch (e) { ui.famMsg = { err: true, text: e.message }; }
    renderMain();
  },
  cdTopToggle: () => {
    if (settings.cdTop) settings.cdTop = '';
    else { const n = countdowns('all').find((c) => c.days >= 0) || (settings.countdowns || [])[0]; settings.cdTop = n ? n.id : ''; }
    save(); renderHeader(); renderMain();
  },
  cdAdd: () => { settings.countdowns = (settings.countdowns || []).concat([{ id: uid(), name: '', date: '', imageId: '' }]); save(); renderMain(); setTimeout(() => { const el = document.querySelectorAll('[data-cd][data-field=name]'); if (el.length) el[el.length - 1].focus(); }, 50); },
  cdRm: (b) => { const [c] = settings.countdowns.splice(+b.dataset.i, 1); if (c && settings.cdTop === c.id) settings.cdTop = ''; if (c && c.imageId) M.removeImage(c.imageId); ui.cdIdx = 0; save(); renderHeader(); renderMain(); },
  // Billedvælgeren ligger uden for siden, så den ikke bliver tegnet om (og mister sit valg), mens man vælger et foto
  // Vælg billede: blandt familiens billeder – eller "Fra enheden" (det gamle valg)
  cdImg: (b) => { ui.cdPick = +b.dataset.i; if (hasProxy() && !PH.state.at) PH.load().then(() => cdPickRender()); cdPickRender(); }, // de delte fotos kan altid vælges – også når Billeder ikke er slået til
  cdPickClose: () => { ui.cdPick = null; cdPickRender(); },
  chapImgPick: () => { ui.cdPick = 'chap'; if (hasProxy() && !PH.state.at) PH.load().then(() => cdPickRender()); cdPickRender(); },
  cdPickPhoto: (b) => { if (ui.cdPick === 'chap') { settings.chapImg1 = b.dataset.id; save(); ui.cdPick = null; cdPickRender(); renderMain(false); return; } const c = settings.countdowns[ui.cdPick]; if (c) { if (c.imageId) M.removeImage(c.imageId); c.imageId = ''; c.photoId = b.dataset.id; save(); } ui.cdPick = null; cdPickRender(); renderMain(); renderHeader(); },
  cdImgFile: () => { const i = ui.cdPick; ui.cdPick = null; cdPickRender();
    if (i === 'chap') { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.onchange = async () => { const file = f.files && f.files[0]; if (!file) return; toast('Uploader …'); try { const ph = await PH.upload(file, ''); if (ph && ph.id) { settings.chapImg1 = ph.id; settings.photosRev = Date.now(); save(); toast('Billedet er gemt'); renderMain(false); } } catch (e) { toast('Upload: ' + e.message); } }; f.click(); return; }
    act.cdImgDevice({ dataset: { i } }); },
  cdImgDevice: (b) => {
    const c = settings.countdowns[+b.dataset.i]; if (!c) return;
    let f = document.getElementById('cdPick');
    if (!f) { f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.id = 'cdPick'; f.hidden = true; document.body.appendChild(f); f.addEventListener('change', () => cdFilePicked(f)); }
    ui.cdFor = c.id; f.value = ''; f.click();
  },
  cdImgRm: (b) => { const c = settings.countdowns[+b.dataset.i]; if (c) { if (c.imageId) M.removeImage(c.imageId); c.imageId = ''; c.photoId = ''; save(); renderMain(); } },
  bgPick: (b) => { ui.bgMsg = null; L.setLook({ bg: b.dataset.id }); renderMain(); },
  tePhotoDel: () => { const T = { ...(settings.tesla || {}) }; delete T.photo; settings.tesla = T; save(); renderMain(); },
  bgFile: () => { const f = $('#bgFileInput'); if (f) f.click(); },
  bgUrl: () => {
    const u = ($('#bgUrl') || {}).value || '';
    if (!/^https:\/\//i.test(u.trim())) { ui.bgMsg = { err: true, text: 'Adressen skal starte med https://' }; renderMain(); return; }
    ui.bgMsg = null; L.setLook({ bg: 'url', url: u.trim() }); renderMain();
  },
  newsSecs: (b) => { settings.news.rotateSecs = +b.dataset.v; ui.newsAt = Date.now(); save(); renderMain(); },
  newsToggle: (b) => { toggleNews(b.dataset.id); renderMain(); },
  newsRefresh: () => { N.clearNewsCache(); D.news = null; renderMain(); loadNews(); },
  sPlay: () => sonosDo(S.togglePlay), sNext: () => sonosDo(S.next), sPrev: () => sonosDo(S.prev),
  sSeekBy: (b) => { sonosDo(() => S.seekBy(+b.dataset.d)).then(seekTick); seekTick(); },
  elAppMove: (b) => { const ids = elApps().map((a) => a.id); const i = ids.indexOf(b.dataset.id); const j = i + +b.dataset.d; if (i < 0 || j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; settings.el = settings.el || {}; settings.el.order = ids; save(); renderMain(); },
  ipMenu: () => { ui.ipMode = ui.ipMode === 'menu' ? 'now' : 'menu'; if (ui.ipMode === 'menu') { const i = S.favorites().findIndex((f) => f.id === S.playingFavId()); ui.ipSel = i < 0 ? 0 : i; } renderMain(); },
  ipSelect: () => { if (ui.ipMode === 'menu') { const f = S.favorites()[ui.ipSel || 0]; ui.ipMode = 'now'; renderMain(); if (f) act.sFav({ dataset: { id: f.id } }); } else sonosDo(S.togglePlay); },
  sonosSkin: (b) => { if (settings.me) { settings.sonosSkinBy = { ...(settings.sonosSkinBy || {}), [settings.me]: b.dataset.v }; } else settings.sonos.skin = b.dataset.v; ui.ipMode = 'now'; save(); renderMain(); },
  choreAt: (b) => { const c = TD.chores().find((x) => x.id === b.dataset.id); if (c) { c.at = b.dataset.v; save(); renderMain(); } },
  tdsOpen: (b) => { ui.tdOpen = b.dataset.id || null; renderMain(); },
  navHide: (b) => { const k = settings.me || ''; const all = { ...(settings.navHide || {}) }; const h = new Set(all[k] || []); if (h.has(b.dataset.id)) h.delete(b.dataset.id); else h.add(b.dataset.id); all[k] = [...h]; settings.navHide = all; save(); renderNav(); renderMain(false); },
  navMove: (b) => { const ids = navAll().map((p) => p.id); const i = ids.indexOf(b.dataset.id); const j = i + +b.dataset.d; if (i < 0 || j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; settings.navOrder = ids; save(); renderNav(); renderMain(); },
  spStar: (b) => { const id = b.dataset.id; const l = (settings.spStar || []).filter((x) => x !== id); if (b.getAttribute('aria-pressed') !== 'true') l.push(id); settings.spStar = l.slice(-200); save(); renderMain(false); },
  sPod: (b) => { const pc = ((settings.sonos || {}).podcasts || []).find((x) => x.feed === b.dataset.id); if (!pc) { toast('Podcasten findes ikke længere'); return; } mxEpisodes(pc, null); },
  sPodOld: (b) => { const pc = ((settings.sonos || {}).podcasts || []).find((x) => x.feed === b.dataset.id); if (!pc) return; toast('Starter ' + pc.name + ' …');
    sonosDo(async () => { const pod = await S.playPodcast(pc); if (pod && pod.single) toast(`Spiller nyeste afsnit af ${pod.name}`); else if (pod && pod.count) toast(`${pod.count} afsnit af ${pod.name} er sat i kø`); }); },
  podSearch: async () => { const q = (document.getElementById('podQ') || {}).value || ''; ui.podQ = q; if (q.trim().length < 2) return; ui.podRes = { busy: true, items: [] }; renderMain(false);
    // Søg direkte i Apples podcast-katalog fra skærmen (det virker uden serveren); serveren bruges kun som reserve
    const mapIt = (x) => ({ name: x.collectionName, author: x.artistName || '', image: x.artworkUrl600 || x.artworkUrl100 || '', feed: x.feedUrl });
    try { const r = await fetch('https://itunes.apple.com/search?' + new URLSearchParams({ term: q.trim(), media: 'podcast', entity: 'podcast', limit: '15', country: 'dk' })); const j = await r.json(); ui.podRes = { items: (j.results || []).filter((x) => x.feedUrl).map(mapIt) }; }
    catch (e) { try { const j = await (await workerFetch('/podcast/search?q=' + encodeURIComponent(q.trim()))).json(); ui.podRes = { items: j.results || [], err: j.error || '' }; } catch (e2) { ui.podRes = { items: [], err: 'Søgningen virker ikke lige nu: ' + e2.message }; } }
    renderMain(false); },
  podAdd: (b) => { const r = ((ui.podRes || {}).items || [])[+b.dataset.i]; if (!r) return; const so = settings.sonos; so.podcasts = (so.podcasts || []).filter((x) => x.feed !== r.feed).concat({ name: r.name, author: r.author, image: r.image, feed: r.feed }); save(); toast(r.name + ' er tilføjet under Musik → Podcasts'); renderMain(false); },
  podRm: (b) => { const so = settings.sonos; so.podcasts = (so.podcasts || []).filter((x) => x.feed !== b.dataset.id); save(); renderMain(false); },
  chapGo: (b) => { const pg = b.dataset.page; if (pg === 'kalender') { ui.kalOver = true; ui.kalDay = null; } const im = b.querySelector('img:not(.chap-logo)'); const r = b.getBoundingClientRect();
    window.__chapFlyAt = Date.now(); window.__chapFlying = !!im && (pg === 'aula' || pg === 'madro' || pg === 'kalender' || pg === 'forside') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.__chapFlying && ui.page === pg) { const hi = document.querySelector('#main .auh img'); if (hi) { hi.classList.add('nf'); hi.classList.remove('in'); } } // siden lå allerede bag startsiden: skjul dens billede, så der kun er ét
    if (ui.page !== pg) act.nav({ dataset: { page: pg, direct: '1' } });
    chapFly(im, r); chapClose(); },
  chapShow: () => chapOpen(),
  chapLys: () => { chapClose(); act.nav({ dataset: { page: 'lys', direct: '1' } }); },
  chapMus: () => { PHS.musForce = true; phSaverOpen(); },
  sEp: (b) => { const d = ui.mx; const ep = d && d.eps && d.eps[+b.dataset.i]; if (!ep) return; mxClose(); toast('Starter ' + ep.title + ' …'); sonosDo(() => S.playEpisode(d.f, d.pod, ep)); },
  sEpNew: () => { const d = ui.mx; if (!d) return; mxClose(); if (d.fav) { S.markFav(d.fav); sonosDo(async () => { const pod = await S.playFav(d.fav); if (pod && pod.count) toast(`${pod.count} afsnit af ${pod.name} er sat i kø`); }); } else sonosDo(() => S.playPodcast(d.f)); },
  sQueue: () => mxQueue(),
  sQJump: (b) => { const n = +b.dataset.n; mxClose(); sonosDo(() => S.queueJump(n)); },
  sFav: (b) => { const f = S.favById(b.dataset.id); if (S.isSeriesFav(f)) { mxEpisodes({ name: f.name, image: S.art(f) }, f.id); return; } S.markFav(b.dataset.id); sonosDo(async () => { const pod = await S.playFav(b.dataset.id); if (pod && pod.count) toast(`${pod.count} afsnit af ${pod.name} er sat i kø`); }); },
  sGroup: (b) => { const cg = S.currentGroup(); if (cg) { const np = S.nowPlaying(); S.state.groupMeta[cg.id] = { title: np.title, image: np.image }; } S.controlGroup(b.dataset.id); S.state.playerVol = {}; S.state.meta = null; renderMain(false); loadSonos(); },
  sGroupPlay: (b) => { sonosDo(() => S.toggleGroupPlay(b.dataset.id)); renderMain(false); },
  sReload: () => loadSonos(true),
  sMember: (b) => {
    const cg = S.currentGroup(); if (!cg) return;
    const pid = b.dataset.pid; const cur = cg.playerIds || [];
    if (cur.includes(pid)) { if (cur.length < 2) return; sonosDo(() => S.removePlayer(pid)); return; }
    sonosDo(() => S.setMembers(cur.concat([pid])));
  },
  sAll: () => sonosDo(() => S.setMembers(S.state.players.map((p) => p.id))),
  sOnly: () => { const cg = S.currentGroup(); if (cg) sonosDo(() => S.setMembers([cg.coordinatorId])); },
  sPlaylist: (b) => sonosDo(() => S.playPlaylist(b.dataset.id)),
  sConnect: async () => { try { await S.startLogin(); } catch (e) { toast('Kunne ikke starte Sonos-login: ' + e.message); } },
  sLogout: async () => { try { await S.logout(); toast('Sonos afbrudt'); renderAll(); } catch (e) { toast(e.message); } },
  testConn: async () => {
    ui.connMsg = 'Tester …'; const el = $('#connMsg'); if (el) el.textContent = ui.connMsg;
    try { const r = await (await workerFetch('/health')).json(); ui.connMsg = r.ok ? `Forbindelsen virker ✓ (Sonos ${r.sonosConfigured ? 'klar' : 'ikke sat op i workeren'})` : 'Uventet svar'; loadAll(); await syncNow(); }
    catch (e) { ui.connMsg = e.message === 'NO_PROXY' ? 'Udfyld adresse og nøgle først' : 'Fejl: ' + e.message + ' – tjek adresse og nøgle'; }
    renderMain();
  },
  geoSearch: async () => {
    const q = ($('#geoQ') || {}).value || ''; if (!q.trim()) return;
    try { ui.geo = await W.geocode(q.trim()); ui.geoMsg = ''; } catch (e) { ui.geoMsg = e.message; }
    renderMain();
  },
  geoPick: (b) => {
    const g = ui.geo[+b.dataset.i];
    if (settings.places.some((p) => Math.abs(p.lat - g.lat) < 0.01 && Math.abs(p.lon - g.lon) < 0.01)) { toast(g.name + ' er allerede tilføjet'); return; }
    settings.places.push({ id: uid(), label: '', name: g.name, lat: g.lat, lon: g.lon }); save(); ui.geo = null; renderMain(); loadWeather(); toast('Tilføjet: ' + g.name + ' – giv det gerne et navn');
  },
  placeHome: (b) => { const i = +b.dataset.i; const [p] = settings.places.splice(i, 1); settings.places.unshift(p); save(); D.compare = null; renderMain(); loadWeather(); toast(placeLabel(p) + ' er nu hjem'); },
  placeRm: (b) => { ui.fpPlace = 0; const [p] = settings.places.splice(+b.dataset.i, 1); delete D.wx[p.id]; if (ui.wPlace === p.id) ui.wPlace = null; save(); renderMain(); loadWeather(); },
  addPlace: () => { ui.setTab = 'vejr'; ui.page = 'indstillinger'; history.replaceState(null, '', '#indstillinger'); renderNav(); renderMain(false); setTimeout(() => { const q = $('#geoQ'); if (q) { q.scrollIntoView({ block: 'center' }); q.focus(); } }, 50); },
  openSet: (b) => { ui.setTab = b.dataset.tab; act.nav({ dataset: { page: 'indstillinger' } }); },
  setTab: (b) => { ui.setTab = b.dataset.tab; ui.geo = null; ui.lySetOrder = null; renderMain(false); },
  setTabGo: (b) => { ui.setTab = b.dataset.tab; act.nav({ dataset: { page: 'indstillinger' } }); },
  wStep: (b) => {
    const n = settings.places.length; const dir = +b.dataset.dir;
    if (b.dataset.scope === 'n1') { const m = Math.max(1, mixedNews().length); ui.n1Idx = (((ui.n1Idx + dir) % m) + m) % m; ui.n1At = Date.now(); renderMain(); return; }
    if (b.dataset.scope === 'insp') { const m = Math.max(1, MD.state.all.length); /* indekset tages modulo den filtrerede liste */ ui.inspIdx = (((ui.inspIdx + dir) % m) + m) % m; ui.inspAt = Date.now(); renderMain(); return; }
    if (b.dataset.scope === 'st') { const m = Math.max(1, stLeagues().length); ui.stIdx = ((((ui.stIdx || 0) + dir) % m) + m) % m; ui.stTouched = Date.now(); renderMain(); return; }
    if (b.dataset.scope === 'fb') { const { days, today } = fbDays(); let i = days.findIndex((d) => dkey(d) === ui.fbDay); if (i < 0) i = days.findIndex((d) => +d === +today); const n = days[Math.max(0, Math.min(days.length - 1, i + dir))]; ui.fbDay = n ? dkey(n) : null; ui.fbTouched = Date.now(); renderMain(); return; }
    if (b.dataset.scope === 'vits') { act.vitsStep({ dataset: { dir: String(dir) } }); return; }
    if (b.dataset.scope === 'vid') { ui.vidOff = (ui.vidOff || 0) + dir; ui.vidAt = Date.now(); renderMain(); return; }
    if (b.dataset.scope === 'cd') { const m = Math.max(1, countdowns().length); ui.cdIdx = (((ui.cdIdx + dir) % m) + m) % m; ui.cdAt = Date.now(); renderMain(); return; }
    // Kalender: swipe skifter uge (ugevisning) eller dag (dagvisning) – med en lille glide-animation
    if (b.dataset.scope === 'cal') {
      if (ui.calView === 'dag') { const cur = ui.calDay ? new Date(ui.calDay + 'T00:00') : startOfDay(new Date()); act.calDay({ dataset: { v: isoDay(addDays(cur, dir)) } }); }
      else { ui.calWeek += dir; calWkSync(dir); }
      ui.calSlide = dir; renderMain(); ui.calSlide = 0; return;
    }
    if (b.dataset.scope === 'news') { const m = Math.max(1, newsSources().length); ui.newsIdx = (((ui.newsIdx + dir) % m) + m) % m; ui.newsAt = Date.now(); renderMain(); return; }
    if (b.dataset.scope === 'fp') { ui.fpPlace = (((ui.fpPlace + dir) % n) + n) % n; ui.fpTouched = Date.now(); }
    else { const i = settings.places.indexOf(placeById(ui.wPlace)); ui.wPlace = settings.places[(((i + dir) % n) + n) % n].id; D.compare = null; }
    renderMain();
  },
  wPlace: (b) => { ui.wPlace = b.dataset.id; D.compare = null; if (ui.page !== 'vejr') { ui.page = 'vejr'; history.replaceState(null, '', '#vejr'); renderNav(); } renderMain(false); },
  customAdd: async () => {
    const name = $('#cName').value.trim(); let url = $('#cUrl').value.trim();
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (!name || !url) { ui.feedMsg = { err: true, text: 'Skriv både et navn og en adresse.' }; renderMain(); return; }
    ui.feedMsg = { err: false, text: 'Tester feedet …' }; ui.feedDraft = { name, url }; renderMain();
    try {
      const r = await N.checkFeed(url);
      const id = 'c-' + uid(); settings.news.custom.push({ id, name, url: r.url }); settings.news.sources.push(id); save();
      ui.feedMsg = { err: false, text: `${name} er tilføjet ✓ (${r.count} nyheder${r.found ? ', feedet blev fundet på siden' : ''}). Seneste: ${r.first}` }; ui.feedDraft = null;
      N.clearNewsCache(); loadNews();
    } catch (e) {
      ui.feedMsg = { err: true, text: e.message === 'NO_PROXY' ? 'Opsæt forbindelsen først.' : /415|403/.test(e.message) ? 'Workeren afviste adressen – opdatér workeren i Cloudflare (se chatten) eller prøv sidens RSS-adresse.' : /HTTP 502/.test(e.message) ? 'Siden svarede ikke. Tjek adressen.' : e.message };
    }
    renderMain();
  },
  trFocus: (b) => { TRM.focus(+b.dataset.lat, +b.dataset.lon); },
  haSave: async () => {
    const q = ($('#haQ') || {}).value || ''; ui.haDraft = q; if (!q.trim()) return;
    ui.haMsg = { err: false, text: 'Finder adressen …' }; renderMain(false);
    try { const r = await (await workerFetch('/geocode?q=' + encodeURIComponent(q.trim()))).json();
      if (!r.found) { ui.haMsg = { err: true, text: 'Adressen blev ikke fundet. Prøv med postnummer og by.' }; }
      else { settings.homeAddr = { name: r.found.name || q.trim(), lat: r.found.lat, lon: r.found.lon }; save(); ui.haMsg = null; ui.haDraft = ''; for (const k in ROUTES) delete ROUTES[k]; }
    } catch (e) { ui.haMsg = { err: true, text: e.message === 'NO_PROXY' ? 'Opsæt forbindelsen først.' : 'Kunne ikke finde adressen lige nu.' }; }
    renderMain(false);
  },
  haClear: () => { ui.haDraft = settings.homeAddr ? settings.homeAddr.name : ''; settings.homeAddr = null; save(); renderMain(false); },
  hsSelGo: (b) => { ui.hsSel = b.dataset.k; ui.hsWho = ''; ui.hsView = 'akt'; act.nav({ dataset: { page: 'holdsport' } }); },
  hsSel: (b) => { ui.hsSel = b.dataset.k; renderMain(false); if (isPhone()) { const h = document.querySelector('.hs-hero'); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
  hsView: (b) => { ui.hsView = b.dataset.v; if (b.dataset.v === 'msg') { ui.hsSeenShown = HS.seenAt(); HS.markSeen(); } renderMain(false); },
  msgHide: (b) => { const h = { ...(settings.msgHidden || {}) }; const cut = Date.now() - 60 * 86400000; Object.keys(h).forEach((k) => { if (h[k] < cut) delete h[k]; }); h[b.dataset.k] = Date.now(); settings.msgHidden = h; save(); softRender(); },
  msgHs: () => { ui.hsView = 'msg'; ui.hsSeenShown = HS.seenAt(); HS.markSeen(); act.nav({ dataset: { page: 'holdsport' } }); },
  msgTs: (b) => { const hr = +b.dataset.h; ui.tsView = ''; ui.tsDate = b.dataset.v; ui.tsSpan = 'day'; ui.tsType = ''; ui.tsTrainer = ''; settings.trainsoft = { ...(settings.trainsoft || {}), part: (TS_PARTS.find(([, a, z]) => hr >= a && hr < z) || [''])[0].replace(/^./, (c) => c.toUpperCase()) }; save(); if (ui.page === 'traening') renderMain(false); else act.nav({ dataset: { page: 'traening' } }); },
  tsMon: (b) => { const d = +b.dataset.dir; ui.tsMonOff = d === 0 ? 0 : Math.min(0, (ui.tsMonOff || 0) + d); if (d === 0) ui.tsDate = ''; renderMain(false); },
  tsTrend: (b) => { settings.trainsoft = { ...(settings.trainsoft || {}), trend: +b.dataset.v }; save(); renderMain(false); },
  auMBinPut: (b) => { const ids = String(b.dataset.ids || b.dataset.id).split(',').map(Number); const ts = AU.state.threads.filter((x) => ids.includes(x.id)); if (!ts.length) return; const l = auMBin().filter((x) => !ids.includes(x.id));
    ts.forEach((t) => l.push({ id: t.id, sub: t.sub || t.id, subject: t.subject, from: t.from, at: t.at ? t.at.toISOString() : '' })); auMBinSet(l); if (ids.includes(ui.auThread)) ui.auThread = null; toast('Lagt i skraldespanden'); bellRefresh(); renderMain(false); },
  auMBack: (b) => { auMBinSet(auMBin().filter((x) => x.id !== +b.dataset.id)); toast('Beskeden er gendannet'); bellRefresh(); renderMain(false); },
  auMBinOpen: (b) => { ui.auMBin = !!b.dataset.v; ui.auMAsk = false; renderMain(false); },
  auMEmpty: async () => { if (ui.auMBusy) return; if (!ui.auMAsk) { ui.auMAsk = true; renderMain(false); setTimeout(() => { if (ui.auMAsk && !ui.auMBusy) { ui.auMAsk = false; if (ui.page === 'aula') renderMain(false); } }, 6000); return; }
    const l = auMBin(); ui.auMBusy = true; ui.auMAsk = false; renderMain(false);
    try { await AU.deleteThreads(l); auMBinSet([]); toast(`${l.length} ${l.length === 1 ? 'besked' : 'beskeder'} slettet i Aula`); } catch (e) { toast('Kunne ikke slette: ' + e.message); }
    ui.auMBusy = false; renderMain(false); },
  auNoteStay: () => {},
  auFile: (b) => { const p = +b.dataset.p; const f = p && (AU.state.posts.find((x) => x.id === p) || {}).atts; auOpenFile(f && f[+b.dataset.i]); },
  auMFile: (b) => { const st = AU.threads[+b.dataset.t] || AU.threads[b.dataset.t]; const m = st && (st.msgs || []).find((x) => String(x.id) === b.dataset.m); auOpenFile(m && (m.atts || [])[+b.dataset.i]); },
  auTidy: () => { auOrderSet([]); auPosSet({}); loadAula(true); toast('Tavlen er ryddet op – senest øverst'); renderMain(false); },
  // Sæt en seddel præcis hvor man slap den (øverst, oven på de andre)
  auPlace: (id, x, y) => { const P = { ...auPos() };
    // Første gang: alle sedler låses der, hvor de står nu – så de andre ikke rykker sig, når én flyttes
    const sc = document.querySelector('.au-board .au-notes');
    if (sc) { const cr = sc.getBoundingClientRect(); const cs = getComputedStyle(sc); const pl = parseFloat(cs.paddingLeft); const span = sc.clientWidth - pl - parseFloat(cs.paddingRight) - AU_NW;
      sc.querySelectorAll('.au-nw:not(.free)').forEach((w) => { const n = w.querySelector('.au-note'); const nid = n && +n.dataset.id; if (!nid || nid === id || P[nid]) return; const r = w.getBoundingClientRect();
        P[nid] = { x: span > 0 ? Math.max(0, Math.min(1, (r.left - cr.left - pl + sc.scrollLeft) / span)) : 0, y: Math.round(r.top - cr.top + sc.scrollTop), z: 1 }; }); } const z = Math.max(1, ...Object.values(P).map((q) => q.z || 1)) + 1; P[id] = { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.round(y)), z }; auPosSet(P); renderMain(false); },
  // Flyt en seddel hen foran en anden (træk og slip)
  auMove: (id, before) => { const ids = [...document.querySelectorAll('.au-nw .au-note')].map((n) => +n.dataset.id).filter((x) => x !== id);
    const i = before ? ids.indexOf(before) : -1; ids.splice(i < 0 ? ids.length : i, 0, id); auOrderSet(ids); renderMain(false); },
  auBinPut: (b) => { const id = +b.dataset.id; const B = auBin(); if (!B.bin.includes(id)) B.bin.push(id); auBinSet(B); if (ui.auNote === id) ui.auNote = null; toast('Læst – lagt i skraldespanden'); bellRefresh(); renderMain(false); },
  auBinBack: (b) => { const id = +b.dataset.id; const B = auBin(); B.bin = B.bin.filter((x) => x !== id); auBinSet(B); if (ui.auNote === id) ui.auNote = null; renderMain(false); },
  auBinOpen: (b) => { ui.auBinOpen = !!b.dataset.v; ui.auBinAsk = false; renderMain(false); },
  auBinEmpty: () => { if (!ui.auBinAsk) { ui.auBinAsk = true; renderMain(false); setTimeout(() => { if (ui.auBinAsk) { ui.auBinAsk = false; if (ui.page === 'aula') renderMain(false); } }, 5000); return; }
    const B = auBin(); B.gone = B.gone.concat(B.bin); B.bin = []; auBinSet(B); ui.auBinAsk = false; ui.auBinOpen = false; toast('Skraldespanden er tømt'); renderMain(false); },
  auNote: (b) => { ui.auNote = b.dataset.id ? +b.dataset.id : null; renderMain(false); },
  auKid: (b) => { ui.auKid = b.dataset.v ? +b.dataset.v : null; ui.auThread = null; renderMain(false); auSlide(0); const s = document.querySelector('#main .auh-tx>span'); s && s.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }); },
  auLektier: () => { ui.auView = 'lektier'; act.nav({ dataset: { page: 'aula' } }); },
  auView: (b) => { const order = [...document.querySelectorAll('#main .auh-t')].map((x) => x.dataset.v); const d = Math.sign(order.indexOf(b.dataset.v) - order.indexOf(ui.auView || 'over'));
    ui.auView = b.dataset.v; renderMain(false); auSlide(d); },
  auOpen: (b) => { ui.auThread = +b.dataset.id; AU.state.threads.forEach((t) => { const s = AU.threads[t.id]; if (s && s.err && !s.busy) { s.errAt = 0; s.tries = 0; } }); renderMain(); }, // hele tråden hentes af siden – fejlede beskeder prøves igen
  auRead: async (b) => { const ids = String(b.dataset.ids || b.dataset.id).split(',').map(Number); const ts = AU.state.threads.filter((x) => ids.includes(x.id)); if (!ts.length) return; const p = Promise.all(ts.map((t) => AU.setRead(t, b.dataset.v === '1'))); renderMain(); try { await p; } catch (e) { toast('Kunne ikke ændre i Aula: ' + e.message); } renderMain(); },
  auNotes: () => { settings.aula = { ...(settings.aula || {}), hideNotes: !(settings.aula || {}).hideNotes }; save(); renderMain(false); },
  absKid: (b) => { const A = ui.abs; const g = b.dataset.v; A.sel = A.sel.includes(g) ? (A.sel.length > 1 ? A.sel.filter((x) => x !== g) : A.sel) : A.sel.concat(g); A.lessons = []; A.mode = 'day'; A.confirm = false; A.sent = ''; renderMain(false); },
  absNv: (b) => { const A = ui.abs; A.nv = +b.dataset.v; A.noteEdited = false; A.confirm = false; renderMain(false); },
  absWhy: (b) => { const A = ui.abs; A.nv = 0; A.noteEdited = false; A.why = +b.dataset.v; A.confirm = false; A.sent = ''; renderMain(false); },
  absDay: (b) => { const A = ui.abs; const v = b.dataset.v; if (A.from && !A.to && v > A.from && A.mode !== 'lessons' && A.rangeArm) { A.to = v; A.rangeArm = false; } else { A.from = v; A.to = ''; A.lessons = []; A.rangeArm = true; } A.confirm = false; A.sent = ''; renderMain(false); },
  absMode: (b) => { const A = ui.abs; A.nv = 0; A.noteEdited = false; A.mode = b.dataset.v; A.lessons = []; A.confirm = false; renderMain(false); },
  absLesson: (b) => { const A = ui.abs; if (A.mode !== 'lessons') { A.mode = 'lessons'; A.lessons = []; } const id = +b.dataset.v; A.lessons = A.lessons.includes(id) ? A.lessons.filter((x) => x !== id) : A.lessons.concat(id); A.confirm = false; renderMain(false); },
  absQuick: (b) => { const A = ui.abs; const k = aulaKidOfMu(AU.mu.kids.find((m) => m.guid === A.sel[0])); const ls = absLessons(k, A.from); const now = new Date(); const sel = absSpan(A, k);
    if (b.dataset.v === 'early') { const from = sel.length ? ls.indexOf(sel[0]) : Math.max(0, ls.findIndex((x) => x.start > now)); A.lessons = ls.slice(from < 0 ? 0 : from).map((x) => x.id); }
    else { const to = sel.length ? ls.indexOf(sel[sel.length - 1]) : 0; A.lessons = ls.slice(0, to + 1).map((x) => x.id); }
    A.confirm = false; renderMain(false); },
  absSend: async () => { const A = ui.abs; if (!A || A.busy) return; if (!A.confirm) { A.confirm = true; renderMain(false); setTimeout(() => { if (A.confirm && !A.busy) { A.confirm = false; if (ui.page === 'aula') renderMain(false); } }, 6000); return; }
    const k = A.sel.length === 1 ? aulaKidOfMu(AU.mu.kids.find((m) => m.guid === A.sel[0])) : null; const span = A.mode === 'lessons' ? absSpan(A, k) : [];
    const o = { guids: A.sel, why: A.why, from: A.from, to: A.to || A.from, tStart: span.length ? hm(span[0].start) : '00:00', tEnd: span.length ? hm(span[span.length - 1].end || span[span.length - 1].start, true) : '00:00', note: A.note || '' };
    A.busy = true; A.confirm = false; A.err = ''; renderMain(false);
    try { const r = await AU.reportMu(o); A.sent = A.why === 3 ? 'Sendt – afventer skolens godkendelse' : `Meldt til skolen${r.lessons ? ' · ' + r.lessons + ' lektioner' : ''}`; A.note = ''; A.noteEdited = false; A.lessons = []; A.mode = 'day'; } catch (e) { A.err = e.message; }
    A.busy = false; renderMain(false); },
  absDel: async (b) => { const key = b.dataset.v; if (ui.absDel !== key) { ui.absDel = key; renderMain(false); setTimeout(() => { if (ui.absDel === key) { ui.absDel = null; if (ui.page === 'aula') renderMain(false); } }, 5000); return; }
    ui.absDel = null; const g = AU.mu.groups.find((x) => x.guids[0] === key); if (!g) return;
    try { await AU.deleteMu(g.guids); toast('Fraværet er slettet hos skolen'); } catch (e) { toast('Kunne ikke slette: ' + e.message); } renderMain(false); },
  auGo: (b) => { ui.auView = 'besk'; act.auOpen(b); },
  auWk: (b) => { const d = +b.dataset.d; ui.auWk = d === 0 ? 0 : Math.max(-1, Math.min(8, (ui.auWk || 0) + d)); renderMain(false); },
  auStart: async () => { try { const u = await AU.start(); window.open(u, '_blank'); ui.auMsg = { err: false, text: 'Log ind i det nye vindue, og kom tilbage med adressen.' }; } catch (e) { ui.auMsg = { err: true, text: e.message }; } renderMain(false); },
  auFinish: async () => { const u = ($('#auUrl') || {}).value || ''; if (!u.trim()) { ui.auMsg = { err: true, text: 'Sæt adressen ind først' }; renderMain(false); return; } ui.auMsg = { err: false, text: 'Forbinder …' }; renderMain(false);
    try { const r = await AU.finish(u.trim()); ui.auMsg = { err: false, text: `Forbundet ✓ – ${(r.kids || []).map((k) => k.name.split(' ')[0]).join(' og ')}` }; loadAula(true); } catch (e) { ui.auMsg = { err: true, text: e.message }; } renderMain(false); },
  auPaste: async () => { let u = ''; try { u = await navigator.clipboard.readText(); } catch (e) { /* ikke tilladt */ } if (!/aula\.dk/.test(u || '')) { ui.auMsg = { err: true, text: 'Fandt ingen Aula-adresse i udklipsholderen – sæt den ind i feltet og tryk Forbind' }; renderMain(false); return; } const el = $('#auUrl'); if (el) el.value = u; act.auFinish(); },
  auDisconnect: async () => { try { await AU.disconnect(); ui.auMsg = null; mergeAula(); } catch (e) { ui.auMsg = { err: true, text: e.message }; } renderMain(false); },
  auToggle: (b) => { const k = b.dataset.k; const a = settings.aula || {}; settings.aula = { ...a, [k]: k === 'inCal' || k === 'hwTodo' ? a[k] === false : !a.skema }; save(); mergeAula(); if (k === 'hwTodo') syncHomeworkTodos(); renderMain(false); },
  dbView: (b) => { ui.dbView = b.dataset.v; if (b.dataset.v === 'msg') { ui.dbSeenAt = DB.seenAt(); } renderMain(false); },
  dbSel: (b) => { ui.dbAct = +b.dataset.id; ui.dbConfirm = null; ui.dbErr = ''; renderMain(false); },
  dbWho: (b) => { ui.dbWho = b.dataset.k; ui.dbAct = null; renderMain(false); },
  // Samme dobbelttryk som Holdsport: første tryk spørger, andet tryk sender (frameld med valgfri besked til træneren)
  dbToggle: (b) => { const id = +b.dataset.id; if (ui.dbConfirm !== id) { ui.dbConfirm = id; ui.dbCmt = ''; ui.dbAct = ui.dbAct || id; renderMain(false); setTimeout(() => { if (ui.dbConfirm === id && !document.activeElement.matches('#dbCmt')) { ui.dbConfirm = null; if (ui.page === 'kampklar') renderMain(false); } }, 8000); return; }
    act.dbSign(b); },
  dbMsg: (b) => { ui.dbMsg = ui.dbMsg === +b.dataset.id ? null : +b.dataset.id; renderMain(false); },
  dbGo: (b) => { if (b.dataset.m) { ui.dbView = 'msg'; ui.dbMsg = +b.dataset.m; } else { ui.dbView = 'akt'; ui.dbAct = +b.dataset.a; } act.nav({ dataset: { page: 'kampklar' } }); },
  dbSign: async (b) => { const a = DB.state.activities.find((x) => x.id === +b.dataset.id); if (!a) return; const v = b.dataset.v; const cmt = v === 'Frameld' ? (($('#dbCmt') || {}).value || '') : '';
    ui.dbConfirm = null; ui.dbErr = ''; const p = DB.signup(a, v, cmt); renderMain(false);
    try { await p; toast(v === 'Tilmeld' ? 'Tilmeldt ✓' : 'Frameldt'); mergeDbu(); bellRefresh(); } catch (e) { ui.dbErr = e.message; } renderMain(false); },
  dbConnect: async () => { const u = ($('#dbUser') || {}).value || ''; const pw = ($('#dbPass') || {}).value || ''; if (!u || !pw) return;
    ui.dbMsgTxt = { err: false, text: 'Forbinder …' }; renderMain(false);
    try { await DB.connect(u.trim(), pw); ui.dbMsgTxt = { err: false, text: 'Forbundet ✓' }; loadDbu(true); } catch (e) { ui.dbMsgTxt = { err: true, text: e.message }; }
    renderMain(false); },
  dbDisconnect: async () => { try { await DB.disconnect(); ui.dbMsgTxt = null; mergeDbu(); } catch (e) { ui.dbMsgTxt = { err: true, text: e.message }; } renderMain(false); },
  dbInCal: () => { settings.dbu = { ...(settings.dbu || {}), inCal: (settings.dbu || {}).inCal === false }; save(); mergeDbu(); renderMain(false); },
  msgAula: () => act.nav({ dataset: { page: 'aula' } }),
  // Åbn netop den besked på Aula-siden – den markeres som læst og forsvinder fra Beskeder og klokken
  msgAulaT: (b) => { const id = +b.dataset.id; act.nav({ dataset: { page: 'aula' } }); ui.auView = 'besk'; ui.auThread = id; const t = AU.state.threads.find((x) => x.id === id); if (t) AU.openThread(t).then(() => { if (ui.page === 'aula') softRender(); bellRefresh(); }); renderMain(); bellRefresh(); },
  bell: () => { ui.bellOpen = !ui.bellOpen; renderBell(); },
  tsView: (b) => { ui.tsView = b.dataset.v; renderMain(false); },
  vaOpen: () => { ui.elPage = 'vand'; act.nav({ dataset: { page: 'stroem' } }); },
  msgMore: (b) => { ui.msgMore = { ...(ui.msgMore || {}), [b.dataset.k]: !(ui.msgMore || {})[b.dataset.k] }; if (!ui.bellOpen) softRender(); },
  twNotify: () => { settings.trainsoft = { ...(settings.trainsoft || {}), wishNotify: (settings.trainsoft || {}).wishNotify === false }; save(); bellRefresh(); renderMain(false); },
  vidAns: (b) => { ui.vidAns = ui.vidAns === b.dataset.i ? null : b.dataset.i; ui.vidAt = Date.now(); renderMain(false); },
  vitsStep: (b) => { const d = +b.dataset.dir; const H = ui.vitsHist || []; ui.vitsShow = null;
    if (d < 0) { ui.vitsPos = Math.max(0, (ui.vitsPos || 0) - 1); } else if ((ui.vitsPos || 0) < H.length - 1) ui.vitsPos++; else { H.push(vitsNew(vitsCats())); ui.vitsHist = H.slice(-30); ui.vitsPos = ui.vitsHist.length - 1; }
    renderMain(false); },
  vitsShow: (b) => { ui.vitsShow = b.dataset.k; ui.vitsAt = Date.now(); renderMain(false); },
  vitsCat: (b) => { const who = ui.vitsWho || ''; const off = new Set(vitsOff(who)); off.has(b.dataset.k) ? off.delete(b.dataset.k) : off.add(b.dataset.k); const v = settings.vits || {};
    settings.vits = who ? { ...v, offBy: { ...(v.offBy || {}), [who]: [...off] } } : { ...v, off: [...off] }; ui.vitsHist = null; ui.vitsPos = 0; save(); renderMain(false); },
  vitsWho: (b) => { ui.vitsWho = b.dataset.v; renderMain(false); },
  vitsReset: () => { const v = settings.vits || {}; const by = { ...(v.offBy || {}) }; delete by[ui.vitsWho]; settings.vits = { ...v, offBy: by }; save(); renderMain(false); },
  lyTog: (b) => { const l = LY.state.lamps[b.dataset.mac]; if (l) lyDo([l.mac], { state: !l.on }); },
  lyRoom: (b) => lyDo(lyMacs(b.dataset.k), { state: b.dataset.v === '1' }),
  lyAll: (b) => lyDo(lyMacs('all'), { state: b.dataset.v === '1' }),
  lyExp: (b) => { const o = ui.lyOpen || (ui.lyOpen = {}); o[b.dataset.k] = !o[b.dataset.k]; if (!o[b.dataset.k]) ui.lySels = lySels().filter((m) => !(LY.state.lamps[m] && lyRoomOf(LY.state.lamps[m]) === b.dataset.k)); renderMain(); },
  huLamp: (b) => { const k = b.dataset.k; const L = (ui.huSels || []); ui.huSels = L.includes(k) ? L.filter((x) => x !== k) : [...L, k]; renderMain(); },
  huRoom: (b) => { const r = PL.ROOMS.find((x) => x[0] === b.dataset.id); if (!r) return; const pos = planPos(); const ms = LY.list().filter((l) => pos[l.mac] && PL.inside(pos[l.mac], r[2])).map((l) => l.mac); if (!ms.length) return; const L = ui.huSels || []; ui.huSels = ms.every((m) => L.includes(m)) ? L.filter((m) => !ms.includes(m)) : [...new Set([...L, ...ms])]; renderMain(); },
  huSo: (b) => { const g = soGroupOf(b.dataset.k.slice(3)); if (!g) return toast('Højttaleren svarer ikke'); sonosDo(() => S.toggleGroupPlay(g.id)); },
  huClear: () => { ui.huSels = []; renderMain(); },
  huPick: (b) => { if (PHS.swallow && Date.now() - PHS.swallow < 400) return; ui.huPlace = ui.huPlace === b.dataset.k ? null : b.dataset.k; renderMain(false); },
  huUnplace: () => { if (ui.huPlace) window.__planSetPos(ui.huPlace, null); ui.huPlace = null; renderMain(false); },
  lyPick: (b) => { const k = b.dataset.k; if (k === 'all') ui.lySels = []; else { const L = lySels(); ui.lySels = L.includes(k) ? L.filter((x) => x !== k) : [...L, k]; } renderMain(); },
  lySel: (b) => { ui.lySel = ui.lySel === b.dataset.k ? '' : b.dataset.k; renderMain(); },
  lyTemp: (b) => { const t = +b.dataset.v; const ls = lyMacs(b.dataset.k).filter((m) => (LY.state.lamps[m] || {}).white); const cur = LY.state.lamps[ls[0]] || {};
    const g = {}; ls.forEach((m) => { const L = LY.state.lamps[m]; const ck = lyCalKey(t); const cv = ck && L.color ? lyCal(m, ck) : null; const k = cv !== null ? 'cal:' + cv : String(Math.max(t, lyTmin(m))); (g[k] = g[k] || []).push(m); }); // kan lampen ikke gå så lavt, bruges dens varmeste hvide;
    Object.entries(g).forEach(([k, ms]) => { if (k === 'hyg') return lyDo(ms, LY_HYGP(cur.dim)); if (k.startsWith('cal:')) { const c = lyWarmRgb(+k.slice(4)); return lyDo(ms, { state: true, r: c[0], g: c[1], b: c[2], dimming: cur.dim || 100 }); }
      // Står lampen i farve, skifter nogle lamper (fx LED-strips) ikke til hvidt, hvis temperaturen er den samme som sidst: send først en nabo-værdi, så den rigtige
      const col = ms.filter((m) => LY.state.lamps[m].rgb); const T = +k; if (col.length) { lyDo(col, { state: true, temp: T >= 6400 ? T - 200 : T + 200, dimming: cur.dim || 100 }); setTimeout(() => lyDo(col, { state: true, temp: T, dimming: cur.dim || 100 }), 700); }
      const rest = ms.filter((m) => !LY.state.lamps[m].rgb); if (rest.length) lyDo(rest, { state: true, temp: T, dimming: cur.dim || 100 }); });
    // Lær lampens grænse: svarer den med en højere temperatur, end den fik, kan den ikke gå lavere – næste gang bruges den varme farve i stedet
    const sent = (g[String(t)] || []).slice(); if (sent.length) setTimeout(() => { const T = { ...(settings.lyTmin || {}) }; let ch = false;
      sent.forEach((m) => { const l = LY.state.lamps[m]; if (l && l.on && !l.rgb && l.temp > t + 100 && l.temp <= 2700 && T[m] !== l.temp) { T[m] = l.temp; ch = true; } });
      if (ch) { settings.lyTmin = T; save();  softRender(); } }, 10000); },
  // Scener: faste indstillinger af lyset (gemmes under Indstillinger → Lys, bruges på Lys-siden)
  lyScene: (b) => { const sc = lyScenes().find((x) => x.id === b.dataset.id); if (!sc) return; const g = {};
    Object.entries(sc.lamps).forEach(([m, v]) => { if (!LY.state.lamps[m]) return; const p = !v.on ? { state: false } : LY.state.lamps[m].dimm === false ? { state: true } : v.rgb ? { state: true, dimming: v.dim, r: v.rgb[0], g: v.rgb[1], b: v.rgb[2] } : v.temp ? { state: true, dimming: v.dim, temp: v.temp } : { state: true, dimming: v.dim };
      const k = JSON.stringify(p); (g[k] = g[k] || []).push(m); });
    Object.entries(g).forEach(([k, ms]) => lyDo(ms, JSON.parse(k))); toast(sc.name || 'Scene'); },
  lyScSave: (b) => { const L = lyScenes().slice(); const id = b.dataset.id; const snap = lySnap();
    if (id) { const i = L.findIndex((x) => x.id === id); if (i >= 0) L[i] = { ...L[i], lamps: snap }; toast('Scenen er gemt med lyset, som det er nu'); }
    else { const inp = document.getElementById('lyScNew'); const name = (inp && inp.value.trim()) || `Scene ${L.length + 1}`; L.push({ id: Date.now().toString(36), name, lamps: snap }); }
    settings.lyScenes = L; save(); renderMain(false); },
  lyCalStd: (b) => { const [m, k] = b.dataset.k.split('|'); const C = { ...(settings.lyCal || {}) }; if (C[m]) { C[m] = { ...C[m] }; delete C[m][k]; } settings.lyCal = C; save(); renderMain(false); },
  lyWRoom: (b) => { const all = lyRooms().map((r) => r.name); const wr = (settings.lys || {}).wRooms; let L = Array.isArray(wr) && wr.length ? wr.filter((n) => all.includes(n)) : all.slice(); L = L.includes(b.dataset.k) ? L.filter((n) => n !== b.dataset.k) : [...L, b.dataset.k]; if (!L.length) return toast('Mindst én gruppe skal vises'); settings.lys = { ...(settings.lys || {}), wRooms: L.length === all.length ? null : L }; save(); renderMain(false); },
  lyOrd: (b) => { const L = lyRooms().map((r) => r.name); const i = L.indexOf(b.dataset.k); const k = i + +b.dataset.v; if (i < 0 || k < 0 || k >= L.length) return; [L[i], L[k]] = [L[k], L[i]]; settings.lys = { ...(settings.lys || {}), roomOrder: L }; save(); renderMain(false); },
  lyScDel: (b) => { settings.lyScenes = lyScenes().filter((x) => x.id !== b.dataset.id); save(); renderMain(false); },
  lyRgb: (b) => { const h = b.dataset.v; const ls = lyMacs(b.dataset.k).filter((m) => (LY.state.lamps[m] || {}).color); const cur = LY.state.lamps[ls[0]] || {}; lyDo(ls, { state: true, r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16), dimming: cur.dim || 100 }); },
  lySearch: () => { LY.discover().catch((e) => toast(e.message)); toast('Søger efter lamper …'); renderMain(); },
  lyBlink: async (b) => { const l = LY.state.lamps[b.dataset.mac]; if (!l) return; const was = l.on;
    try { for (const v of [!was, was, !was, was]) { await LY.set([l.mac], { state: v }); await new Promise((r) => setTimeout(r, 700)); } } catch (e) { toast(e.message); } },
  vaConnect: async () => { const g = (id) => ($('#' + id) || {}).value || ''; const user = g('vaUser').trim(); const pass = g('vaPass'); // læs felterne, før siden tegnes igen
    if (!user || !pass) { ui.vaMsg = { err: true, text: 'Skriv brugernavn og adgangskode' }; renderMain(false); return; }
    ui.vaMsg = { text: 'Forbinder …' }; renderMain(false);
    try { await VA.connect(user, pass); ui.vaMsg = null; toast('Vandmåleren er forbundet ✓'); } catch (e) { ui.vaMsg = { err: true, text: e.message }; } renderMain(false); },
  vaRefresh: () => { VA.state.at = 0; VA.load(true).then(() => renderMain(false)); toast('Henter vandforbruget …'); },
  vaDisconnect: async () => { await VA.disconnect(); renderMain(false); },
  twOpen: (b) => { ui.twOpen = ui.twOpen === b.dataset.v ? '' : b.dataset.v; renderMain(false); },
  twAll: (b) => { const w = ((settings.trainsoft || {}).wishes || [])[+b.dataset.i]; if (!w) return; w[b.dataset.k] = []; delete w[b.dataset.k === 'trainers' ? 'trainer' : 'type']; save(); bellRefresh(); renderMain(false); },
  twPickOne: (b) => { const w = ((settings.trainsoft || {}).wishes || [])[+b.dataset.i]; if (!w) return; const k = b.dataset.k; const set = new Set(twList(w, k)); const v = b.dataset.v; if (set.has(v)) set.delete(v); else set.add(v); w[k] = [...set]; delete w[k === 'trainers' ? 'trainer' : 'type']; save(); bellRefresh(); renderMain(false); },
  twAdd: () => { const t = settings.trainsoft = settings.trainsoft || {}; t.wishes = [...(t.wishes || []), { days: [1, 3], from: '06:00', to: '09:00', trainers: [], types: [] }]; save(); renderMain(false); },
  twDel: (b) => { const t = settings.trainsoft || {}; t.wishes = (t.wishes || []).filter((_, i) => i !== +b.dataset.i); save(); bellRefresh(); renderMain(false); },
  twDay: (b) => { const w = ((settings.trainsoft || {}).wishes || [])[+b.dataset.i]; if (!w) return; const v = +b.dataset.v; const set = new Set(w.days || []); if (set.has(v)) set.delete(v); else set.add(v); w.days = [...set]; save(); bellRefresh(); renderMain(false); },
  twCal: () => { const t = settings.trainsoft = settings.trainsoft || {}; t.calCheck = !t.calCheck; save(); bellRefresh(); renderMain(false); },
  twCalPick: (b) => { const t = settings.trainsoft = settings.trainsoft || {}; const set = new Set(tsWishCals()); if (set.has(b.dataset.id)) set.delete(b.dataset.id); else set.add(b.dataset.id); t.calIds = [...set]; delete t.calCheck; save(); bellRefresh(); renderMain(false); },
  tsDate: (b) => { ui.tsDate = b.dataset.v; if (ui.tsType || ui.tsTrainer) ui.tsSpan = 'day'; renderMain(false); },
  tsCenter: (b) => { settings.trainsoft = { ...(settings.trainsoft || {}), center: b.dataset.v }; save(); renderMain(false); },
  // Tryk på den valgte dagsdel igen for at se hele dagen
  tsPart: (b) => { const cur = (settings.trainsoft || {}).part || ''; settings.trainsoft = { ...(settings.trainsoft || {}), part: cur === b.dataset.v ? '' : b.dataset.v }; save(); renderMain(false); },
  tsClear: () => { ui.tsType = ''; ui.tsTrainer = ''; ui.tsSpan = ''; renderMain(false); },
  tsSpan: (el) => { ui.tsSpan = el.dataset.v === 'day' ? 'day' : ''; renderMain(false); },
  tsView: (b) => { ui.tsView = b.dataset.v; renderMain(false); },
  tpSel: (b) => { ui.tpSel = b.dataset.v; renderMain(false); },
  tsFree: () => { ui.tsFree = !ui.tsFree; renderMain(false); },
  tsOpen: (b) => { ui.tsOpen = ui.tsOpen === +b.dataset.id ? 0 : +b.dataset.id; renderMain(false); },
  tsBook: (b) => tsAct(b, 'book'),
  tsCancel: (b) => tsAct(b, 'cancel'),
  tsConnect: async () => { const u = ($('#tsUser') || {}).value || ''; const pw = ($('#tsPass') || {}).value || ''; const site = ($('#tsSite') || {}).value || 'claussloth'; if (!u || !pw) return;
    ui.tsSetMsg = { err: false, text: 'Forbinder …' }; renderMain(false);
    try { await TS.connect(u.trim(), pw, site.trim()); settings.trainsoft = { ...(settings.trainsoft || {}), site: site.trim(), email: u.trim() }; save(); ui.tsSetMsg = { err: false, text: 'Forbundet ✓' }; loadTS(true); } catch (e) { ui.tsSetMsg = { err: true, text: e.message }; }
    renderMain(false); },
  tsDisconnect: async () => { try { await TS.disconnect(); ui.tsSetMsg = null; mergeTS(); } catch (e) { ui.tsSetMsg = { err: true, text: e.message }; } renderMain(false); },
  tsInCal: () => { settings.trainsoft = { ...(settings.trainsoft || {}), inCal: (settings.trainsoft || {}).inCal === false }; save(); mergeTS(); renderMain(false); },
  hsWho: (b) => { ui.hsWho = b.dataset.k; renderMain(false); },
  hsAns: (b) => { ui.hsAns = b.dataset.k; renderMain(false); },
  hsToggle: (b) => {
    if (ui.hsConfirm !== b.dataset.k) { ui.hsConfirm = b.dataset.k; clearTimeout(ui.hsConfirmT); ui.hsConfirmT = setTimeout(() => { ui.hsConfirm = ''; renderMain(false); refreshEvModal(); }, 4000); renderMain(false); refreshEvModal(); return; }
    ui.hsConfirm = ''; clearTimeout(ui.hsConfirmT); act.hsAnswer(b);
  },
  hsAnswer: (b) => { const x = (HS.state.items || []).find((y) => y.key === b.dataset.k); if (!x) return; const p = HS.answer(x, +b.dataset.js); mergeHS(); renderMain(false); refreshEvModal(); p.then(() => { mergeHS(); renderMain(false); refreshEvModal(); }).catch((e) => { HS.state.err = 'Svaret blev ikke sendt: ' + e.message; mergeHS(); renderMain(false); refreshEvModal(); }); },
  hsConnect: async () => { const u = ($('#hsUser') || {}).value || ''; const pw = ($('#hsPass') || {}).value || ''; if (!u || !pw) return;
    ui.hsMsg = { err: false, text: 'Forbinder …' }; renderMain(false);
    try { const r = await HS.connect(u.trim(), pw); ui.hsMsg = { err: false, text: `Forbundet ✓ – ${r.profiles.length} ${r.profiles.length === 1 ? 'profil' : 'profiler'}` }; loadHS(true); } catch (e) { ui.hsMsg = { err: true, text: e.message }; }
    renderMain(false); },
  hsDisconnect: async () => { try { await HS.disconnect(); ui.hsMsg = null; mergeHS(); } catch (e) { ui.hsMsg = { err: true, text: e.message }; } renderMain(false); },
  hsInCal: () => { settings.holdsport = { ...(settings.holdsport || {}), inCal: (settings.holdsport || {}).inCal === false }; save(); mergeHS(); renderMain(false); },
  trDest: (b) => { ui.trDest = b.dataset.k; ui.trFilter = 'alle'; renderMain(false); },
  trMissAddr: (b) => { const i = $('#trAddr'); if (!i) return; i.value = b.dataset.v || b.dataset.t || ''; i.focus(); i.select(); if (b.dataset.v) act.trAddrGo(); },
  trAddrGo: () => { const v = (($('#trAddr') || {}).value || '').trim(); ui.trAddr = v; ui.trDest = v ? 'adr' : 'hjem'; ui.trFilter = 'alle'; renderMain(false); },
  trFilter: (b) => { ui.trFilter = b.dataset.k; renderMain(false); },
  trRadius: (b) => { settings.trafik = { ...TR.cfg(), radius: +b.dataset.v }; save(); renderMain(false); },
  trRoadworks: () => { const c = TR.cfg(); settings.trafik = { ...c, roadworks: !c.roadworks }; save(); renderMain(false); },
  customRm: (b) => { settings.news.custom = settings.news.custom.filter((c) => c.id !== b.dataset.id); settings.news.sources = settings.news.sources.filter((x) => x !== b.dataset.id); save(); N.clearNewsCache(); renderMain(); loadNews(); },
  kalLay: (b) => { settings.kalLay = b.dataset.v === 'time' ? 'time' : ''; save(); renderMain(false); },
  kalTd: (b) => { const was = b.classList.contains('done'); if (b.dataset.k === 'c') TD.toggleChore(b.dataset.id, b.dataset.key, b.dataset.by || settings.me || ''); else { const it = TD.items().find((i) => i.id === b.dataset.id) || {}; TD.toggleItem(b.dataset.id, doneByDefault(it.who)); } if (!was) toast('Godt klaret ✓'); bellRefresh(); renderMain(false); },
  calPriv: (b) => { const c = settings.calendars.find((x) => x.id === b.dataset.id); if (!c) return; c.priv = !c.priv; save(); C.clearCalCache(); renderMain(false); loadCal(); },
  calAdd: () => { const colors = ['#D0563C', '#4C78D0', '#D9A400', '#2E9D5B', '#7A5AC8']; const c = { id: uid(), name: 'Ny kalender', color: colors[settings.calendars.length % colors.length], url: '' }; settings.calendars.push(c); ui.calEdit = c.id; save(); renderMain(); setTimeout(() => { const el = document.querySelectorAll('.calname'); if (el.length) { el[el.length - 1].focus(); el[el.length - 1].select(); } }, 50); },
  calEdit: (b) => { ui.calEdit = ui.calEdit === b.dataset.id ? null : b.dataset.id; renderMain(); },
  calEv: (b) => { const e = calRefs[+b.dataset.i]; if (e && e.todo) { act.nav({ dataset: { page: 'todo' } }); return; } if (e) showEvent(e); },
  todoChore: (b) => { const was = !!b.classList.contains('on'); TD.toggleChore(b.dataset.id, b.dataset.key, settings.me || ''); if (!was) toast('Godt klaret ✓'); renderMain(); },
  todoItem: (b) => { const was = b.classList.contains('on'); const it = TD.items().find((i) => i.id === b.dataset.id) || {}; TD.toggleItem(b.dataset.id, doneByDefault(it.who)); if (!was) toast('Godt klaret ✓'); bellRefresh(); renderMain(); },
  todoRm: (b) => { TD.removeItem(b.dataset.id); bellRefresh(); renderMain(); },
  todoWho: (b) => { ui.tdWho = b.dataset.id; ui.tdNewWho = undefined; renderMain(); },
  tdcMode: (b) => { tdcState().mode = b.dataset.v; renderMain(false); },
  tdcDue: (b) => { tdcState().due = b.dataset.v; renderMain(false); },
  tdcEvery: (b) => { tdcState().every = b.dataset.v; renderMain(false); },
  tdcDay: (b) => { tdcState().day = +b.dataset.v; renderMain(false); },
  tdcIcon: (b) => { tdcState().icon = b.dataset.v; renderMain(false); },
  tdcWho: (b) => { const c = tdcState(); const v = b.dataset.v; c.who = !v ? [] : c.who.includes(v) ? c.who.filter((x) => x !== v) : c.who.concat(v); renderMain(false); },
  tdcNext: (b) => { tdcState().next = b.dataset.v; renderMain(false); },
  tdcHouse: (b) => { const t = HS2.catalog().find((x) => x.id === b.dataset.v); if (!t) return; const c = tdcState(); const ev = t.every === 'w1' ? 'week' : t.every === 'w2' ? '2weeks' : t.every === 'm1' ? 'month' : t.every; Object.assign(c, { t: t.title, icon: t.icon, every: ev, cat: t.id }); renderMain(false); },
  tdREdit: (b) => { ui.tdREdit = ui.tdREdit === b.dataset.v || !b.dataset.v ? null : b.dataset.v; renderMain(false); },
  tdRSet: (b) => { TD.setItem(b.dataset.id, 'rep', b.dataset.v); renderMain(false); },
  tdHEdit: (b) => { ui.tdHEdit = ui.tdHEdit === b.dataset.v || !b.dataset.v ? null : b.dataset.v; ui.tdHRm = null; renderMain(false); },
  tdHSet: (b) => { HS2.set(b.dataset.id, { [b.dataset.k]: b.dataset.v }); renderMain(false); },
  tdHWho: (b) => { const H = (settings.house || {})[b.dataset.id] || {}; const t = HS2.catalog().find((x) => x.id === b.dataset.id) || {}; const l = TD.whoList(H.who ?? t.who); const v = b.dataset.v; const nl = l.includes(v) ? l.filter((x) => x !== v) : l.concat(v); HS2.set(b.dataset.id, { who: nl.length > 1 ? nl : nl[0] || '' }); renderMain(false); },
  tdHRm: (b) => { const id = b.dataset.id; if (ui.tdHRm !== id) { ui.tdHRm = id; renderMain(false); return; } tdHouseRemove(id); ui.tdHRm = null; ui.tdHEdit = null; renderMain(false); },
  tdcPreset: (b) => { const p = TD.PRESETS[+b.dataset.v]; if (!p) return; const c = tdcState(); Object.assign(c, { t: p.title, icon: p.icon, every: p.every, day: p.day ?? 6 }); renderMain(false); },
  tdcAdd: () => { const c = tdcState(); const t = (document.querySelector('[data-tdctitle]') || {}).value || c.t; if (!t.trim()) return;
    if (c.mode === 'rep' && tdcLong(c.every)) { const who = c.who.length > 1 ? c.who.slice() : c.who[0] || ''; let id = c.cat && (HS2.catalog().find((x) => x.id === c.cat) || {}).title === t.trim() ? c.cat : null;
      if (id) { HS2.set(id, { on: true, every: c.every, who, nextAt: c.next || '' }); toast(`${t.trim()} er tilføjet til huset – ${HS2.freqLabel(c.every).toLowerCase()}`); }
      else { const due = c.next || TD.iso(new Date()); TD.addItem({ title: t.trim(), who, due, rep: c.every, icon: c.icon === '✅' ? '🔁' : c.icon }); toast(`${t.trim()} er tilføjet – ${HS2.freqLabel(c.every).toLowerCase()} fra ${TD.fromIso(due).getDate()}. ${MONTHS[TD.fromIso(due).getMonth()]}`); } c.cat = null; c.next = ''; c.icon = '✅'; }
    else if (c.mode === 'rep') { const ch = TD.addChore({ title: t.trim(), icon: c.icon, every: c.every, mode: 'turnus', day: c.day }); ch.people = c.who.slice(); ch.first = c.who[0] || ''; TD.setChore(ch.id, 'people', ch.people); toast(`${t.trim()} er tilføjet – ${(TD.EVERY.find(([v]) => v === c.every) || [, ''])[1].toLowerCase()}`); }
    else { TD.addItem({ title: t.trim(), who: c.who.length > 1 ? c.who.slice() : c.who[0] || '', due: c.due }); toast(`${t.trim()} er tilføjet`); }
    c.t = ''; bellRefresh(); renderMain(false); setTimeout(() => { const i = document.querySelector('[data-tdctitle]'); if (i) { i.value = ''; } }, 0); },
  tdSwDel: (b) => { const k = b.dataset.k; const id = b.dataset.id; if (k === 'house') { tdHouseRemove(id); ui.tdSw = null; renderMain(false); return; } if (k === 'item') { const it = TD.items().find((i) => i.id === id); TD.removeItem(id); if (it) toast(`${it.title} er slettet`); } else { const ch = TD.chores().find((c) => c.id === id); TD.removeChore(id); if (ch) toast(`${ch.title} er slettet`); } ui.tdSw = null; bellRefresh(); renderMain(false); },
  tdChEdit: (b) => { ui.tdChEdit = ui.tdChEdit === b.dataset.v || !b.dataset.v ? null : b.dataset.v; ui.tdChRm = null; renderMain(false); },
  tdChSet: (b) => { const k = b.dataset.k; TD.setChore(b.dataset.id, k, k === 'day' ? +b.dataset.v : b.dataset.v); renderMain(false); },
  tdChWho: (b) => { const ch = TD.chores().find((x) => x.id === b.dataset.id); if (!ch) return; const v = b.dataset.v; const l = (ch.people || []).filter(Boolean); const nl = l.includes(v) ? l.filter((x) => x !== v) : l.concat(v); TD.setChore(ch.id, 'first', nl[0] || ''); TD.setChore(ch.id, 'people', nl); renderMain(false); },
  tdChRm: (b) => { const id = b.dataset.id; if (ui.tdChRm !== id) { ui.tdChRm = id; renderMain(false); return; } TD.removeChore(id); ui.tdChRm = null; ui.tdChEdit = null; bellRefresh(); renderMain(false); },
  tdEdit: (b) => { ui.tdEdit = ui.tdEdit === b.dataset.k || !b.dataset.k ? null : b.dataset.k; renderMain(false); },
  tdTurnus: () => { ui.tdTurnus = !ui.tdTurnus; },
  tdMonth: (b, e) => { if (e) e.preventDefault(); const k = +b.dataset.k; const m0 = new Date().getFullYear() * 12 + new Date().getMonth(); ui.tdMonths = { ...(ui.tdMonths || {}), [k]: !tdMonthOpen(k, m0) }; renderMain(false); },
  houseDone: (b) => { HS2.done(b.dataset.id, doneByDefault(((settings.house || {})[b.dataset.id] || {}).who)); ui.houseUndo = b.dataset.id; clearTimeout(ui.houseUndoT); ui.houseUndoT = setTimeout(() => { ui.houseUndo = null; if (ui.page === 'todo') renderMain(false); }, 8000); toast('Klaret ✓'); bellRefresh(); renderMain(false); },
  houseUndo: (b) => { HS2.undo(b.dataset.id); ui.houseUndo = null; bellRefresh(); renderMain(false); },
  houseOn: (b) => { const c = (settings.house || {})[b.dataset.id] || {}; HS2.set(b.dataset.id, { on: !c.on }); bellRefresh(); renderMain(false); },
  tdWho: (b) => { const { kind, id, m } = b.dataset; const cur = kind === 'item' ? (TD.items().find((i) => i.id === id) || {}).who : ((settings.house || {})[id] || {}).who;
    const l = TD.whoList(cur); const nx = l.includes(m) ? l.filter((x) => x !== m) : [...l, m];
    if (kind === 'item') TD.setItem(id, 'who', nx); else HS2.set(id, { who: nx }); bellRefresh(); renderMain(false); },
  teSave: async () => { const id = ($('#teId') || {}).value || ''; const sec = ($('#teSecret') || {}).value || ''; ui.teMsg = { text: 'Gemmer og registrerer hos Tesla …' }; renderMain(false);
    try { await TE.saveApp(id.trim(), sec.trim()); ui.teMsg = TE.state.status.registered ? null : { err: true, text: 'Registreringen lykkedes ikke' }; } catch (e) { ui.teMsg = { err: true, text: e.message }; try { await TE.status(); } catch (x) { /* ignorer */ } } renderMain(false); },
  teRegister: async () => { ui.teMsg = { text: 'Registrerer …' }; renderMain(false); try { await TE.register(); ui.teMsg = null; } catch (e) { ui.teMsg = { err: true, text: e.message }; } renderMain(false); },
  teReset: async () => { await TE.logout(true); ui.teMsg = null; renderMain(false); },
  teLogin: async () => { try { await TE.startLogin(); } catch (e) { ui.teMsg = { err: true, text: e.message }; renderMain(false); } },
  teLogout: async () => { await TE.logout(false); renderMain(false); },
  teRefresh: () => { TE.load(true).then(() => softRender()); },
  teAsk: (b) => { ui.teConfirm = b.dataset.v; renderMain(false); clearTimeout(ui.teConfirmT); ui.teConfirmT = setTimeout(() => { ui.teConfirm = ''; if (['bilen', 'forside'].includes(ui.page)) renderMain(false); }, 5000); },
  teCmd: async (b) => { const v = b.dataset.v; ui.teErr = ''; ui.teConfirm = ''; renderMain(false);
    const MSG = { start: 'Opladningen starter', stop: 'Opladningen stopper', lock: 'Bilen låses', unlock: 'Bilen låses op', climate_on: 'Klimaet tændes', climate_off: 'Klimaet slukkes', flash: 'Bilen blinker', honk: 'Bilen dytter', wake: 'Bilen vækkes …' };
    try { await TE.cmd(v); toast(MSG[v] || 'OK'); if (v === 'wake') setTimeout(() => TE.load(true).then(() => softRender()), 20000); } catch (e) { ui.teErr = e.message; } renderMain(false); },
  teLimit: async (b) => { ui.teErr = ''; try { await TE.cmd('limit', { percent: +b.dataset.v }); toast('Ladegrænse ' + b.dataset.v + ' %'); } catch (e) { ui.teErr = e.message; } renderMain(false); },
  accToggle: (b) => { const A = settings.access = settings.access || {}; const K = A.kids = A.kids || {}; const id = b.dataset.id;
    if (K[id]) delete K[id]; else K[id] = { off: [], settings: false }; save(); renderMain(false); },
  accPage: (b) => { const a = ((settings.access || {}).kids || {})[b.dataset.id]; if (!a) return; const p = b.dataset.p;
    if (p === 'indstillinger') a.settings = !a.settings; else { const off = new Set(a.off || []); if (off.has(p)) off.delete(p); else off.add(p); a.off = [...off]; }
    save(); renderNav(); renderMain(false); },
  pinGo: () => { const i = document.getElementById('pinIn'); const ok = i && i.value === String((settings.access || {}).pin || ''); if (!ok) { if (i) { i.value = ''; i.classList.add('err'); } toast('Forkert kode'); return; }
    const el = document.getElementById('pinAsk'); if (el) el.remove(); const next = ui.pinNext; ui.pinNext = null; ui.pinOk = true; next && next(); },
  pinCancel: () => { const el = document.getElementById('pinAsk'); if (el) el.remove(); ui.pinNext = null; },
  mdLogout: async () => { await FA.signOut(); renderMain(false); },
  scrRestore: (b) => { const x = (ui.scrList || []).find((y) => y.id === b.dataset.id); if (!x) return; SY.restoreScreen(x); const el = document.getElementById('scrAsk'); if (el) el.remove(); applyTheme(); applyWakeLock(); toast('Opsætningen er hentet ✓'); renderAll(); },
  scrNew: () => { SY.doneAsking(); const el = document.getElementById('scrAsk'); if (el) el.remove(); },
  scrForget: async (b) => { await SY.forgetScreen(b.dataset.id); ui.scrList = (ui.scrList || []).filter((x) => x.id !== b.dataset.id); renderMain(false); },
  tdArchEdit: (b) => { ui.tdArchEdit = ui.tdArchEdit === b.dataset.k ? null : b.dataset.k; renderMain(false); },
  tdBy: (b) => { const [kind, id, n] = b.dataset.k.split(':'); const m = b.dataset.m;
    const cur = kind === 'i' ? (TD.items().find((i) => i.id === id) || {}).doneBy : (((settings.house || {})[id] || {}).log || [])[+n]?.by;
    const l = TD.whoList(cur); const nx = l.includes(m) ? l.filter((x) => x !== m) : [...l, m];
    if (kind === 'i') TD.setItem(id, 'doneBy', nx); else { HS2.setDoneBy(id, +n, nx); if (+n < 0) ui.tdArchEdit = `h:${id}:0`; } renderMain(false); },
  tdArch: () => { ui.tdArch = !ui.tdArch; renderMain(false); },
  houseRm: (b) => { HS2.removeCustom(b.dataset.id); bellRefresh(); renderMain(false); },
  houseCat: (b) => { ui.houseCat = b.dataset.v; renderMain(false); },
  todoWeek: (b) => { ui.tdWeek = (ui.tdWeek || 0) + +b.dataset.dir; renderMain(); },
  choreAdd: (b) => { const p = b.dataset.i === '' ? {} : TD.PRESETS[+b.dataset.i]; const c = TD.addChore(p); ui.tdOpen = c.id; renderMain(); },
  choreRm: (b) => { TD.removeChore(b.dataset.id); renderMain(); },
  choreMode: (b) => { TD.setChore(b.dataset.id, 'mode', b.dataset.v); renderMain(); },
  choreDay: (b) => { const c = TD.chores().find((x) => x.id === b.dataset.id); if (!c) return; const d = +b.dataset.d; let ds = c.days && c.days.length ? c.days.slice() : [0, 1, 2, 3, 4, 5, 6]; ds = ds.includes(d) ? ds.filter((x) => x !== d) : ds.concat(d); if (!ds.length) return; TD.setChore(c.id, 'days', ds.length === 7 ? [] : ds); renderMain(); },
  chorePerson: (b) => { const c = TD.chores().find((x) => x.id === b.dataset.id); if (!c) return; const p = c.people || []; const order = members().map((m) => m.id); const cur = tdNextWho(c).cur; const np = p.includes(b.dataset.m) ? p.filter((x) => x !== b.dataset.m) : p.concat(b.dataset.m); TD.setChore(c.id, 'people', np); c.first = np.includes(cur) ? cur : np[0] || ''; save(); renderMain(); },
  chorePos: (b) => { const c = TD.chores().find((x) => x.id === b.dataset.id); if (!c) return; const p = (c.people || []).slice(); const i = p.indexOf(b.dataset.m); const j = i + +b.dataset.d; if (i < 0 || j < 0 || j >= p.length) return; const cur = tdNextWho(c).cur; [p[i], p[j]] = [p[j], p[i]]; TD.setChore(c.id, 'people', p); c.first = cur || p[0]; save(); renderMain(); },
  choreNow: (b) => { TD.setChore(b.dataset.id, 'first', b.dataset.m); renderMain(); },
  spOpen: (b) => { const it = spRefs[+b.dataset.i]; if (it) showSport(it); },
  spDayTo: (b) => { ui.spOff = +b.dataset.off; ui.spTouched = Date.now(); spLoad(); renderMain(false); },
  spRound: (b) => { const lg = (ui.spFilter || '').replace(/^fb:/, ''); ui.spRd = ui.spRd || {}; const d = +b.dataset.dir; const rs = FB.roundsOf(lg);
    if (!d || !rs.length) ui.spRd[lg] = null;
    else { const key = ui.spRd[lg]; let i = key ? rs.findIndex((rd) => +rd[0].date >= key) : FB.currentRound(rs); if (i < 0) i = rs.length - 1; const j = Math.max(0, Math.min(rs.length - 1, i + d)); ui.spRd[lg] = +rs[j][0].date; }
    ui.spTouched = Date.now(); renderMain(false); },
  spPick: () => { ui.spPick = !ui.spPick; renderMain(false); },
  spFilter: (b) => { ui.spFilter = b.dataset.k; renderMain(false); },
  spDay: (b) => { const d = +b.dataset.dir; ui.spOff = d ? Math.max(-7, Math.min(365, (ui.spOff || 0) + d)) : 0; ui.spTouched = Date.now(); spLoad(); renderMain(false); },
  spRefresh: () => { loadFootball(true); spLoad(spDay(), true); },
  spToggle: (b) => { const sp = settings.sport = settings.sport || { on: [] }; const id = b.dataset.id; sp.on = (sp.on || []).includes(id) ? sp.on.filter((x) => x !== id) : (sp.on || []).concat(id); save(); renderMain(); },
  fbLeague: (b) => { const fb = settings.football = settings.football || { leagues: [], teams: [] }; fb.leagues = fb.leagues || []; const id = b.dataset.id; fb.leagues = fb.leagues.includes(id) ? fb.leagues.filter((x) => x !== id) : fb.leagues.concat(id); if (!fb.leagues.includes(id)) { fb.teams = (fb.teams || []).filter((t) => t.lg !== id); fb.follow = (fb.follow || []).filter((x) => x !== id); } save(); renderMain(); loadFootball(true); },
  elRefresh: () => { loadEl(true); toast('Henter strøm-data …'); },
  elPage: (b) => { ui.elPage = b.dataset.v; renderMain(false); },
  elDistPer: (b) => { ui.elDistPer = b.dataset.v; renderMain(false); },
  elDistDay: (b) => { const last = EL.state.usage.length ? startOfDay(EL.state.usage[EL.state.usage.length - 1].t) : startOfDay(new Date()); const d = ui.elDistDay ? new Date(ui.elDistDay) : last; const n = addDays(d, +b.dataset.d); if (+n > +last) return; ui.elDistDay = +n; renderMain(false); },
  elHistPer: (b) => { ui.elHistPer = +b.dataset.v; renderMain(false); },
  elAkk: (b) => { ui.elAkk = b.dataset.v; ui.elRef = null; renderMain(); },
  elStack: () => { ui.elStack = !ui.elStack; renderMain(); },
  elView: (b) => { ui.elView = b.dataset.v; ui.elRef = null; renderMain(); },
  elUnit: (b) => { ui.elUnit = b.dataset.v; renderMain(); },
  elYear: (b) => { const y = +b.dataset.y; let p = ui.elYears || []; if (!p.length && ui.elView === 'akk') { const cy = new Date().getFullYear(); p = EL.years().filter((x) => x < cy).slice(-3); } ui.elYears = p.includes(y) ? p.filter((x) => x !== y) : p.concat(y); renderMain(); },
  elNav: (b) => { const d = ui.elRef ? new Date(ui.elRef) : new Date(); const dir = +b.dataset.dir; const v = ui.elView || 'maaned';
    if (v === 'time') { if (!ui.elRef && EL.state.usage.length) d.setTime(+EL.state.usage[EL.state.usage.length - 1].t); d.setDate(d.getDate() + dir); const lastU = EL.state.usage.length ? +startOfDay(EL.state.usage[EL.state.usage.length - 1].t) : Date.now(); if (+startOfDay(d) > lastU) return; } else if (v === 'dag' || (v === 'akk' && ui.elAkk === 'dag')) { d.setDate(1); d.setMonth(d.getMonth() + dir); if (v === 'akk' && d.getFullYear() !== new Date().getFullYear()) return; } else d.setFullYear(d.getFullYear() + dir);
    if (d > new Date()) return; ui.elRef = +d; renderMain(); },
  fbFollow: (b) => { const fb = settings.football = settings.football || { leagues: [], teams: [] }; const f = fb.follow || []; const id = b.dataset.id; fb.follow = f.includes(id) ? f.filter((x) => x !== id) : f.concat(id); save(); renderMain(); loadFootball(true); },
  fbTeam: (b) => { const fb = settings.football = settings.football || { leagues: [], teams: [] }; fb.teams = fb.teams || []; const id = b.dataset.id; const lg = b.dataset.lg;
    if (fb.teams.some((t) => t.id === id && t.lg === lg)) fb.teams = fb.teams.filter((t) => !(t.id === id && t.lg === lg)); // samme klub kan følges i én turnering uden de andre
    else { const t = (lg === 'nat' ? FB.NATIONAL : (ui.fbTeams || {})[lg] || []).find((x) => x.id === id); if (t) fb.teams.push({ id: t.id, name: t.name, short: t.short, logo: t.logo, lg }); }
    save(); renderMain(); loadFootball(true); },
  calView: (b) => { ui.calView = b.dataset.v; settings.calViewLast = b.dataset.v; save(); if (ui.calDay) { const d = new Date(ui.calDay + 'T00:00'); ui.calWeek = Math.round((addDays(d, -((d.getDay() + 6) % 7)) - weekStart(0)) / (7 * 86400000)); } renderMain(false); },
  calGoDay: (b) => { act.nav({ dataset: { page: 'kalender' } }); ui.calView = 'dag'; act.calDay(b); }, // fra Kommende: kalenderen åbnes på den dag
  calDay: (b) => { ui.calDay = b.dataset.v; const d = new Date(b.dataset.v + 'T00:00'); ui.calWeek = Math.round((addDays(d, -((d.getDay() + 6) % 7)) - weekStart(0)) / (7 * 86400000)); renderMain(); },
  calWeekPick: (b) => { ui.calView = ui.calView === 'arb' ? 'arb' : 'uge'; ui.calDay = b.dataset.v; ui.calWeek = Math.round((new Date(b.dataset.v + 'T00:00') - weekStart(0)) / (7 * 86400000)); renderMain(false); },
  calStep: (b) => { const d = addDays(ui.calDay ? new Date(ui.calDay + 'T00:00') : startOfDay(new Date()), +b.dataset.dir); ui.calDay = isoDay(d); const t = new Date(); const md = (d.getFullYear() - t.getFullYear()) * 12 + d.getMonth() - t.getMonth(); const off = ui.calMon || 0; if (md < off) ui.calMon = md; else if (md > off + 1) ui.calMon = md - 1; renderMain(); },
  calMon: (b) => { const d = +b.dataset.dir; if (d === 0) { ui.calMon = 0; ui.calDay = ''; } else ui.calMon = (ui.calMon || 0) + d; renderMain(false); },
  calFlt: () => { ui.calFlt = !ui.calFlt; renderMain(false); },
  calTodo: () => { settings.calTodo = !settings.calTodo; save(); renderMain(); },
  calShow: (b) => { const ids = b.dataset.id.split(','); const h = settings.calHidden || []; const show = b.getAttribute('aria-pressed') !== 'true'; settings.calHidden = h.filter((x) => !ids.includes(x)).concat(show ? [] : ids); save(); renderMain(); },
  calRefresh: (b) => { if (b.classList.contains('spin')) return; b.classList.add('spin'); C.clearCalCache(); loadCal().finally(() => { toast('Kalenderen er opdateret'); }); },
  // Første tryk spørger ("Slet?"), andet tryk sletter – så man ikke fjerner en kalender ved en fejl
  calRm: (b) => { const id = b.dataset.id; if (ui.calRmAsk !== id) { ui.calRmAsk = id; clearTimeout(ui.calRmT); ui.calRmT = setTimeout(() => { ui.calRmAsk = ''; renderMain(false); }, 4000); renderMain(false); return; }
    ui.calRmAsk = ''; clearTimeout(ui.calRmT); const i = settings.calendars.findIndex((c) => c.id === id); if (i < 0) return; settings.calendars.splice(i, 1); save(); C.clearCalCache(); renderMain(); loadCal(); },
  tvAdd: () => { settings.tv.channels.push({ name: 'Ny knap', url: 'https://www.dr.dk/drtv' }); save(); renderMain(); },
  tvRm: (b) => { settings.tv.channels.splice(+b.dataset.i, 1); save(); renderMain(); },
  copyApk: async () => {
    const txt = LY.APK; let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await Promise.race([navigator.clipboard.writeText(txt), new Promise((_, r) => setTimeout(() => r(new Error('tid')), 1500))]); ok = true; } } catch (e) { ok = false; }
    if (!ok) { const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); }
    if (ok) toast('Adressen er kopieret'); else { const el = $('#lyApk'); if (el) { el.focus(); el.select(); } toast('Kunne ikke kopiere – brug Hent appen'); }
  },
  copyRedir: async () => { try { await navigator.clipboard.writeText($('#redir').textContent); toast('Adressen er kopieret'); } catch (e) { toast('Markér adressen og kopiér med ⌘C'); } },
};
function toggleNews(id) {
  const s = settings.news.sources; const i = s.indexOf(id);
  if (i >= 0) s.splice(i, 1); else s.push(id);
  save(); N.clearNewsCache(); loadNews();
}
let volTimer = null;
async function sonosDo(fn) { try { await fn(); S.state.groupsAt = 0; S.justChanged(); [400, 1500, 3500].forEach((ms) => setTimeout(() => loadSonos(), ms)); } catch (e) { toast('Sonos: ' + e.message); } }

document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-noread]') ? null : e.target.closest('a[data-read]');
  if (link) { e.preventDefault(); R.openReader(link.href, link.dataset.read); return; }
  // Øvrige links ud af appen åbnes i den interne browser (DR TV-kanaler åbnes stadig i DR TV)
  const ext = e.target.closest('a[target="_blank"]:not(.tvtile):not(.ext)');
  if (ext && /^https?:/.test(ext.href)) { e.preventDefault(); R.openBrowser(ext.href); return; }
  const b = e.target.closest('[data-act]');
  if (b && act[b.dataset.act]) {
    e.preventDefault();
    // Sonos og Somfy svarer langsomt: lad knappen pulsere, indtil svaret er kommet
    if (/^(s[A-Z]|sf)/.test(b.dataset.act) && !/^(sfTest|spAdd|spRm|spReset)$/.test(b.dataset.act)) { b.classList.add('pending'); setTimeout(() => b.classList.remove('pending'), 10000); }
    // Tilpas forside: knappen reagerer med det samme (trykket ses og pulserer), og handlingen køres lige efter, så skærmen når at vise det
    if (ui.editing && b.closest('.editpanel, #grid, .shapegrid, .shapes')) {
      b.classList.add('pending', 'tapped');
      requestAnimationFrame(() => setTimeout(() => { let r; try { r = act[b.dataset.act](b, e); } finally { Promise.resolve(r).finally(() => b.classList.remove('pending', 'tapped')); } }, 0));
      return;
    }
    act[b.dataset.act](b, e);
  }
});
// Hastighedsmåling på denne skærm (vises under Server og skærme): hvor længe går der fra fingeren rammer, til skærmen er tegnet?
const PERF = { down: 0, log: [] };
document.addEventListener('pointerdown', (e) => { const w = !ui.editing && e.target.closest && e.target.closest('#grid .w[data-wid]'); if (w) US.card(w.dataset.wid); }, { capture: true, passive: true });
document.addEventListener('pointerdown', (e) => { PERF.down = e.timeStamp || performance.now(); }, { capture: true, passive: true });
window.addEventListener('click', (e) => {
  const down = PERF.down; PERF.down = 0; if (!down) return; const t1 = performance.now(); const start = PERF.clickStart || t1; PERF.clickStart = 0;
  requestAnimationFrame(() => setTimeout(() => { const r = { wait: start - down, js: t1 - start, draw: performance.now() - t1 }; PERF.log.push(r); if (PERF.log.length > 15) PERF.log.shift(); const el = document.getElementById('perfLine'); if (el) el.textContent = perfText(); }, 0));
});
document.addEventListener('click', () => { PERF.clickStart = performance.now(); }, { capture: true });
function perfText() {
  const L = PERF.log; const wv = (navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1];
  if (!L.length) return 'Tryk lidt rundt først' + (wv ? ` · WebView ${wv}` : '');
  const med = (k) => { const v = L.map((x) => x[k]).sort((a, b) => a - b); return Math.round(v[Math.floor(v.length / 2)]); };
  return `Tryk ${med('wait')} ms · kode ${med('js')} ms · tegning ${med('draw')} ms · ${L.length} tryk${wv ? ` · WebView ${wv}` : ''}`;
}
// Sluk-knappen i menuen: hold den nede i 3 sekunder, så slukker skærmen (et kort tryk gør ingenting – så slukker den ikke ved et uheld)
(() => {
  // Efter 3 sek. slukkes skærmen, når fingeren slippes – slukkes den, mens fingeren stadig er på, vækker berøringsskærmen den igen
  let t = null; let b = null; let ready = false;
  const stop = () => { clearTimeout(t); t = null; if (b) b.classList.remove('holding', 'ready'); b = null; ready = false; };
  document.addEventListener('pointerdown', (e) => { const x = e.target.closest && e.target.closest('.nav-off'); if (!x) return; stop(); b = x; b.classList.add('holding');
    t = setTimeout(() => { t = null; ready = true; if (b) b.classList.add('ready'); }, 3000); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => document.addEventListener(ev, (e) => { if (!b) return; if (ev === 'pointerleave' && e.target !== b) return;
    if (ready) { stop(); PHS.swallow = Date.now(); setTimeout(blackOn, 400); return; }
    if (t && ev === 'pointerup') toast('Hold knappen nede i 3 sekunder for at slukke'); stop(); }, true));
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.nav-off')) e.preventDefault(); });
})();
// Mens screens kører: kortet følger med (stillingen regnes ud undervejs), og Somfy spørges hvert 4. sekund
setInterval(() => {
  if (!svcUsed('somfy') || ui.sfDragV != null) return; const moving = SF.anyMoving(); const was = ui.sfWasMoving; ui.sfWasMoving = moving;
  if (!moving) { if (was) { SF.state.moving = {}; SF.refresh().then(() => softRender()); } return; }
  const cs = SF.state.devices.map((d) => SF.posNow(d)).filter((x) => x !== null && x !== undefined); if (!cs.length) return;
  // I trin á 5 % (glider ikke – det kunne skærmen ikke følge med til)
  const v = Math.round(cs.reduce((a, b) => a + +b, 0) / cs.length / 5) * 5;
  document.querySelectorAll('.sfw2-scr').forEach((el) => { if (+el.style.getPropertyValue('--v') === v) return; el.style.setProperty('--v', v); const l = el.querySelector('.sfw2-lbl'); if (l) l.textContent = (v <= 2 ? 'Helt oppe' : v >= 98 ? 'Helt nede' : `${v}% nede`) + ' …'; });
  if (!ui.sfPollAt || Date.now() - ui.sfPollAt > 4000) { ui.sfPollAt = Date.now(); SF.refresh(); }
}, 400);
// Screens-kortet: træk screenen ned (eller op) med fingeren – positionen sendes, når man slipper
(() => {
  let el = null;
  const val = (e) => { const w = el.querySelector('.sfw2-win').getBoundingClientRect(); return Math.max(0, Math.min(100, Math.round(((e.clientY - w.top) / w.height) * 20) * 5)); };
  const show = (v) => { el.style.setProperty('--v', v); const l = el.querySelector('.sfw2-lbl'); if (l) l.textContent = v <= 2 ? 'Helt oppe' : v >= 98 ? 'Helt nede' : `${v}% nede`; ui.sfDragV = v; };
  document.addEventListener('pointerdown', (e) => { const x = e.target.closest && e.target.closest('[data-sfdrag]'); if (!x || ui.editing) return; el = x; el.classList.add('drag'); show(val(e)); try { el.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
  document.addEventListener('pointermove', (e) => { if (el) show(val(e)); });
  const end = () => { if (!el) return; const v = ui.sfDragV; el.classList.remove('drag'); el = null;
    const devs = SF.state.devices;
    SF.preset(devs, v).then((skip) => { if (skip) toast(skip === 1 ? 'Én screen kan ikke stille sig på en mellemstilling' : skip + ' screens kan ikke stille sig på en mellemstilling'); }).catch((er) => toast('Somfy: ' + er.message)).finally(() => { ui.sfDragV = null; });
  };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
})();
// Kort på forsiden, der åbner deres side, når man trykker på dem (et sted uden knap)
const CARD_NAV = { elpris: ['stroem', ''], elforbrug: ['stroem', ''], vasketid: ['stroem', ''] };
document.addEventListener('click', (e) => {
  if (ui.page !== 'forside' || ui.editing || PHS.saver) return;
  const card = e.target.closest && e.target.closest('#grid .w'); if (!card) return;
  const to = CARD_NAV[card.dataset.wid]; if (!to) return;
  if (e.target.closest('button,a,input,select,label,[data-act],[data-sfdrag]')) return;
  ui.elPage = to[1]; act.nav({ dataset: { page: to[0] } });
});
// Øjeblikkelig respons på tryk (før selve klikket): knappen trykkes ned
document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('.editpanel [data-act], #grid [data-act], .shapegrid [data-act]'); if (b) { b.classList.add('tapped'); setTimeout(() => b.classList.remove('tapped'), 350); } }, { passive: true });
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.hasAttribute && t.hasAttribute('data-seekbar')) { ui.seeking = true; const el = t.closest('.mseek'); el.querySelector('[data-seekpos]').textContent = fmtMs(+t.value); el.querySelector('[data-seekleft]').textContent = '−' + fmtMs(+t.max - +t.value); }
  if (t.hasAttribute && t.hasAttribute('data-look-alpha')) { L.setLook({ alpha: +t.value }); const lab = t.previousElementSibling; if (lab) lab.textContent = t.value + ' %'; }
});
// To do: swipe til venstre på en række viser "Slet" (tryk for at slette); tryk et andet sted lukker igen
(() => { let t = null;
  document.addEventListener('touchstart', (e) => { const w = e.touches.length === 1 && e.target.closest && e.target.closest('.tdh-sw'); if (!w || e.target.closest('.tdh-ed, .tdh-swdel, input')) { t = null; return; } t = { w, r: w.querySelector('.tdh-r'), x: e.touches[0].clientX, y: e.touches[0].clientY, h: null, base: w.classList.contains('open') ? -104 : 0 }; }, { passive: true });
  document.addEventListener('touchmove', (e) => { if (!t) return; const dx = e.touches[0].clientX - t.x; const dy = e.touches[0].clientY - t.y; if (t.h === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) t.h = Math.abs(dx) > Math.abs(dy); if (!t.h) return; t.r.style.transition = 'none'; const v = Math.max(-140, Math.min(t.base ? 0 : 140, t.base + dx)); t.w.classList.toggle('right', v > 0); t.w.classList.toggle('left', v < 0); t.r.style.transform = `translateX(${v}px)`; }, { passive: true });
  document.addEventListener('touchend', (e) => { if (!t) return; const T0 = t; t = null; if (!T0.h) return; const dx = e.changedTouches[0].clientX - T0.x; T0.r.style.transition = ''; T0.r.style.transform = ''; const key = T0.w.dataset.swk + ':' + T0.w.dataset.swid; T0.w.classList.remove('right', 'left');
    if (!T0.base && dx > 70) { swipedAt = Date.now(); ui.tdSw = null; const k0 = T0.w.dataset.swk; const isRep = k0 === 'item' && TD.repItems().some((i) => i.id === T0.w.dataset.swid); ui.tdREdit = isRep ? T0.w.dataset.swid : null; ui.tdEdit = k0 === 'item' && !isRep ? 'i:' + T0.w.dataset.swid : null; ui.tdChEdit = k0 === 'chore' ? T0.w.dataset.swid : null; ui.tdHEdit = k0 === 'house' ? T0.w.dataset.swid : null; renderMain(false); return; }
    const open = T0.base + dx < -60;
    ui.tdSw = open ? key : null; document.querySelectorAll('.tdh-sw.open').forEach((x) => x.classList.remove('open')); if (open) T0.w.classList.add('open'); swipedAt = Date.now(); }, { passive: true });
  document.addEventListener('click', (e) => { if (ui.tdSw && !(e.target.closest && e.target.closest('.tdh-sw.open'))) { ui.tdSw = null; document.querySelectorAll('.tdh-sw.open').forEach((x) => x.classList.remove('open')); } }, true);
})();
// Ny to do: teksten huskes, mens man skriver (uden at tegne siden om), Enter tilføjer
document.addEventListener('input', (e) => { const t = e.target; if (!t.dataset || t.dataset.tdctitle === undefined) return; tdcState().t = t.value; const b = document.querySelector('.tdc-add'); if (b) b.disabled = !t.value.trim(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.tdctitle !== undefined) { e.preventDefault(); act.tdcAdd(); } });
document.addEventListener('change', (e) => { const t = e.target; if (!t.dataset) return;
  if (t.dataset.tdcdate !== undefined) { tdcState().due = t.value; renderMain(false); }
  else if (t.dataset.tdcnext !== undefined) { tdcState().next = t.value; renderMain(false); }
  else if (t.dataset.tdhs) { const k = t.dataset.tdhs; const v = t.value.trim(); if (k === 'title' && !v) return; HS2.set(t.dataset.id, { [k]: v }); renderMain(false); }
  else if (t.dataset.tdch === 'title' && t.value.trim()) { TD.setChore(t.dataset.id, 'title', t.value.trim()); renderMain(false); } });
document.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; if (e.target.id === 'geoQ') act.geoSearch(); else if (e.target.id === 'haQ') act.haSave(); else if (e.target.id === 'trAddr') { e.target.blur(); act.trAddrGo(); } else if (e.target.dataset && e.target.dataset.place !== undefined) e.target.blur(); });
document.addEventListener('submit', (e) => {
  const tf = e.target.closest('[data-todoadd]');
  if (tf) { e.preventDefault(); const v = tf.t.value.trim(); if (!v) return; ui.tdNewWho = tf.w.value; TD.addItem({ title: v, who: tf.w.value, due: tf.d.value }); bellRefresh(); renderMain(); const n = document.querySelector('.tdadd input[name=t]'); if (n) n.focus(); return; }
  const mf = e.target.closest('[data-mdlogin]');
  if (mf) { e.preventDefault(); ui.mdLoginErr = ''; const b = mf.querySelector('button'); if (b) { b.disabled = true; b.textContent = 'Logger ind …'; }
    FA.init().then(() => FA.signIn(mf.mail.value.trim(), mf.pw.value)).then(() => { toast('Madro er logget ind ✓'); }).catch((err) => { ui.mdLoginErr = FA.errText(err); renderMain(false); }); return; }
  const hf = e.target.closest('[data-houseadd]');
  if (hf) { e.preventDefault(); const v = hf.t.value.trim(); if (!v) return; HS2.addCustom(v, hf.dataset.cat, hf.e.value); toast(v + ' er tilføjet'); bellRefresh(); renderMain(false); return; }
  const f = e.target.closest('[data-shopadd]'); if (!f) return;
  e.preventDefault();
  const inp = f.querySelector('input'); const v = inp.value.trim(); if (!v) return;
  inp.value = '';
  MD.addItem(v).then(() => { toast(v + ' er sat på listen'); const typing = document.querySelector('.shopadd input'); const keep = typing && typing.value; if (!keep) { renderMain(); const n = document.querySelector('.shopadd input'); if (n) n.focus(); } }).catch(() => { inp.value = v; toast('Kunne ikke gemme i Madro'); });
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.phown) { const id = t.dataset.id; const by = t.value;
    if (t.dataset.phown === 'alb') { const c = phCfg(); settings.photos = { ...c, albums: (c.albums || []).map((a) => (a.t === id ? { ...a, by } : a)) }; PH.state.list.forEach((p) => { if (p.album === id) p.by = by; }); save(); renderMain(false); }
    else PH.setOwner(id, by).then(() => { settings.photosRev = Date.now(); PHS.rev = settings.photosRev; save(); renderMain(false); }).catch((er) => toast('Kunne ikke flytte: ' + er.message));
    return; }
  if (t.dataset.sonospref) { const pr = [...S.prefRooms()]; pr[+t.dataset.sonospref] = t.value; settings.sonosPrefer = pr.filter(Boolean); save(); S.refresh(false).then(() => softRender()); return; }
  if (t.id === 'phFile') { phUploadFiles(t.files); t.value = ''; return; }
  if (t.hasAttribute('data-sonosskin')) { if (settings.me) settings.sonosSkinBy = { ...(settings.sonosSkinBy || {}), [settings.me]: t.value }; else settings.sonos.skin = t.value; ui.ipMode = 'now'; save(); renderMain(); return; }
  if (t.dataset.chorecarry) { const c = TD.chores().find((x) => x.id === t.dataset.chorecarry); if (c) { c.carry = t.checked; if (t.checked) c.carryFrom = TD.iso(new Date()); save(); renderMain(); } return; }
  if (t.dataset.favpod) { settings.sonos.favPod = { ...(settings.sonos.favPod || {}), [t.dataset.favpod]: t.value.trim() }; save(); return; }
  if (t.dataset.favkind) { settings.sonos.favKind = { ...(settings.sonos.favKind || {}), [t.dataset.favkind]: t.value }; save(); renderMain(); return; }
  if (t.dataset.chore) { const c = TD.chores().find((x) => x.id === t.dataset.chore); if (!c) return;
    if (t.dataset.k === 'plan') { c.plan = { ...(c.plan || {}), [t.dataset.wd]: t.value }; save(); return; }
    TD.setChore(c.id, t.dataset.k, t.dataset.k === 'day' ? +t.value : t.value.trim()); if (!['title', 'icon'].includes(t.dataset.k)) renderMain(); return; }
  if (t.dataset.elapp) { const a = settings.el.apps = settings.el.apps || {}; const o = a[t.dataset.elapp] = a[t.dataset.elapp] || {}; o[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; save(); renderMain(); return; }
  if (t.dataset.wsel) { const x = editLayout().find((y) => y.id === t.dataset.wsel); if (x) { x[t.dataset.k] = t.value; ui.inspIdx = 0; ui.inspAt = Date.now(); save(); renderMain(); } return; }
  if (t.dataset.set) {
    const v = t.type === 'checkbox' ? t.checked : t.value.trim();
    if (t.dataset.set === 'dayTheme' || t.dataset.set === 'nightTheme') setAp(t.dataset.set, v); else setPath(t.dataset.set, v);
    if (t.dataset.set.startsWith('proxy.')) { S.state.checked = false; }
    if (t.dataset.set === 'weather.model') { D.wx = {}; loadWeather(); }
    if (t.dataset.set.startsWith('el.')) { loadEl(true); renderMain(); }
    if (t.dataset.set === 'news.publicProxyForTest') { N.clearNewsCache(); loadNews(); }
    if (t.dataset.set.endsWith('Theme')) { applyTheme(); renderHeader(); }
  } else if (t.dataset.news) { toggleNews(t.dataset.news); }
  else if (t.dataset.cal !== undefined) { settings.calendars[+t.dataset.cal][t.dataset.field] = t.value.trim(); if (t.dataset.field === 'url' && t.value.trim()) ui.calEdit = null; save(); C.clearCalCache(); loadCal(); if (t.dataset.field !== 'name') renderMain(); }
  else if (t.id === 'tePhoto' && t.files && t.files[0]) {
    // Billede af bilen: gemmes formindsket i indstillingerne (deles med de andre skærme). PNG beholder gennemsigtig baggrund.
    const f = t.files[0]; const img = new Image(); img.onload = () => { const data = carPhotoData(img, /png|webp|gif/.test(f.type)); URL.revokeObjectURL(img.src);
      settings.tesla = { ...(settings.tesla || {}), photo: data, photoCrop: 1 }; save(); renderMain(); toast('Billedet af bilen er gemt'); };
    img.onerror = () => toast('Billedet kunne ikke læses'); img.src = URL.createObjectURL(f);
  }
  else if (t.id === 'bgFileInput' && t.files && t.files[0]) {
    ui.bgMsg = { err: false, text: 'Gemmer billedet …' }; renderMain();
    L.uploadImage(t.files[0]).then((r) => { ui.bgMsg = { err: false, text: r.shared ? 'Billedet er gemt og deles med jeres andre skærme ✓' : 'Billedet er gemt på denne skærm.' }; renderMain(); })
      .catch((e) => { ui.bgMsg = { err: true, text: e.message }; renderMain(); });
  }
  else if (t.dataset.tsf !== undefined) { if (t.dataset.tsf === 'type') ui.tsType = t.value; else ui.tsTrainer = t.value; ui.tsSpan = ''; renderMain(false); }
  else if (t.dataset.lyname !== undefined || t.dataset.lyroom !== undefined) { const mac = t.dataset.lyname || t.dataset.lyroom; const N = { ...LYN() }; N[mac] = { ...(N[mac] || {}), [t.dataset.lyname !== undefined ? 'name' : 'room']: t.value.trim() }; settings.lys = { ...(settings.lys || {}), names: N }; delete settings.lys.list; save(); renderMain(false); }
  else if (t.dataset.hroom !== undefined) { const P = { ...(settings.plan || {}) }; P.names = { ...(P.names || {}), [t.dataset.hroom]: t.value.trim() }; if (!P.names[t.dataset.hroom]) delete P.names[t.dataset.hroom]; settings.plan = P; save(); }
  else if (t.dataset.lyscn !== undefined) { settings.lyScenes = lyScenes().map((x) => (x.id === t.dataset.lyscn ? { ...x, name: t.value.trim() || x.name } : x)); save(); }
  else if (t.dataset.lycal !== undefined) { const [m, k] = t.dataset.lycal.split('|'); const C = { ...(settings.lyCal || {}) }; C[m] = { ...(C[m] || {}), [k]: +t.value }; settings.lyCal = C; save(); const c = lyWarmRgb(+t.value); const l = LY.state.lamps[m] || {}; lyDo([m], { state: true, r: c[0], g: c[1], b: c[2], dimming: l.dim || 100 }); renderMain(false); }
  else if (t.dataset.lyhue !== undefined) { const c = lyHueRgb(+t.value); const ms = lyMacs(t.dataset.lyhue).filter((m) => (LY.state.lamps[m] || {}).color); const cur = LY.state.lamps[ms[0]] || {}; lyDo(ms, { state: true, r: c[0], g: c[1], b: c[2], dimming: cur.dim || 100 }); }
  else if (t.dataset.lydim !== undefined) { lyDo(lyMacs(t.dataset.lydim).filter((m) => (LY.state.lamps[m] || {}).dimm !== false), { state: true, dimming: +t.value }); }
  else if (t.dataset.tsset !== undefined) { settings.trainsoft = { ...(settings.trainsoft || {}), [t.dataset.tsset]: t.value }; save(); mergeTS(); renderMain(false); }
  else if (t.dataset.abs !== undefined && ui.abs) { const A = ui.abs; const k = t.dataset.abs;
    if (k === 'pick') { if (t.value) { A.from = t.value; A.to = ''; A.lessons = []; renderMain(false); } }
    else { A[k] = t.value; if (k === 'note') A.noteEdited = true; A.confirm = false; } }
  else if (t.dataset.aumap !== undefined) { const a = settings.aula || {}; settings.aula = { ...a, map: { ...(a.map || {}), [t.dataset.aumap]: t.value } }; save(); mergeAula(); renderMain(false); }
  else if (t.dataset.tdf !== undefined) { const k = t.dataset.tdf; const v = k === 'title' ? t.value.trim() : t.value; if (k === 'title' && !v) return;
    if (t.dataset.kind === 'item') TD.setItem(t.dataset.id, k, v); else HS2.set(t.dataset.id, { [k]: v }); bellRefresh(); softRender(); }
  else if (t.dataset.tw !== undefined) { const w = ((settings.trainsoft || {}).wishes || [])[+t.dataset.tw]; if (w) { w[t.dataset.k] = t.value; save(); bellRefresh(); } }
  else if (t.dataset.accpin !== undefined) { settings.access = { ...(settings.access || {}), pin: t.value.replace(/\D/g, '') }; save(); }
  else if (t.dataset.house !== undefined) { const v = t.dataset.k === 'title' ? t.value.trim() : t.value; HS2.set(t.dataset.house, { [t.dataset.k]: v }); bellRefresh(); renderMain(false); }
  else if (t.dataset.dbmap !== undefined) { const ds = settings.dbu || {}; settings.dbu = { ...ds, map: { ...(ds.map || {}), [t.dataset.dbmap]: t.value } }; save(); mergeDbu(); renderMain(false); }
  else if (t.dataset.hsmap !== undefined) { const hs = settings.holdsport || {}; settings.holdsport = { ...hs, map: { ...(hs.map || {}), [t.dataset.hsmap]: t.value } }; save(); mergeHS(); renderMain(false); }
  else if (t.dataset.favname !== undefined) { settings.sonos.favName = { ...(settings.sonos.favName || {}), [t.dataset.favname]: t.checked }; save(); renderMain(); }
  else if (t.dataset.favshow !== undefined) {
    const h = new Set(settings.sonos.favHidden || []); if (t.checked) h.delete(t.dataset.favshow); else h.add(t.dataset.favshow);
    settings.sonos.favHidden = [...h]; save(); renderMain();
  }
  else if (t.dataset.sfposall !== undefined) {
    const v = +t.value; const devs = SF.state.devices;
    devs.forEach((d) => { if (!d.rts && d.closure !== null && d.closure !== undefined) d.closure = v; });
    SF.preset(devs, v).then((skip) => { if (skip) toast(skip === 1 ? 'Én screen kan ikke stille sig på en mellemstilling' : skip + ' screens kan ikke stille sig på en mellemstilling'); }).catch((e) => toast('Somfy: ' + e.message));
  }
  else if (t.dataset.sfpos !== undefined) {
    const d = SF.state.devices.find((x) => x.url === t.dataset.sfpos);
    if (d) { const v = +t.value; d.closure = v; SF.preset([d], v).catch((e) => toast('Somfy: ' + e.message)); }
  }
  else if (t.dataset.sp !== undefined) {
    const l = (settings.somfyPresets && settings.somfyPresets.length ? settings.somfyPresets : SF.DEFAULT_PRESETS.map((p) => ({ ...p })));
    const p = l[+t.dataset.sp]; if (p) { p[t.dataset.field] = t.dataset.field === 'v' ? (t.value === 'my' ? 'my' : +t.value) : t.value.trim(); settings.somfyPresets = l; save(); }
  }
  else if (t.dataset.famname !== undefined) { const v = t.value.trim(); const id = t.dataset.famname; if (!v) return;
    if (settings.personal && FA.state.family) FA.renamePerson(id, v).catch((e) => { ui.famMsg = { err: true, text: FA.errText(e) }; renderMain(); });
    else { const m = settings.family.members.find((x) => x.id === id); if (m) { m.name = v; save(); renderHeader(); renderMain(); } } }
  else if (t.dataset.mem !== undefined) { const m = settings.family.members[+t.dataset.mem]; if (m) { m[t.dataset.field] = t.value.trim(); save(); renderHeader(); renderMain(); } }
  else if (t.dataset.cdtop !== undefined) { settings.cdTop = t.dataset.cdtop; save(); renderHeader(); }
  else if (t.dataset.cdshow !== undefined) { const c = settings.countdowns[+t.dataset.cdshow]; if (c) { c[t.dataset.k] = t.checked; ui.cdIdx = 0; save(); renderHeader(); } }
  else if (t.dataset.cd !== undefined) { const c = settings.countdowns[+t.dataset.cd]; if (c) { c[t.dataset.field] = t.value.trim(); save(); renderHeader(); } }
  else if (t.hasAttribute('data-look-blur')) { L.setLook({ blur: t.checked }); }
  else if (t.dataset.place !== undefined) { settings.places[+t.dataset.place].label = t.value.trim(); save(); renderHeader(); }
  else if (t.dataset.tv !== undefined) { settings.tv.channels[+t.dataset.tv][t.dataset.field] = t.value.trim(); save(); }
  else if (t.hasAttribute('data-seekbar')) { ui.seeking = false; sonosDo(() => S.seek(+t.value)); }
  else if (t.hasAttribute('data-vol')) { sonosDo(() => S.setVolume(+t.value)); }
  else if (t.dataset.pvol) { sonosDo(() => S.setPlayerVolume(t.dataset.pvol, +t.value)); }
});
window.addEventListener('hashchange', () => { const p = pageFromHash(); if (p !== ui.page) { ui.page = p; renderNav(); renderMain(false); } });

/* ---------- Swipe i kort med flere sider (vejr, nyheder) ---------- */
const SWIPE_SCOPE = { vits: 'vits', viden: 'vid', stilling: 'st', fodbold: 'fb', nyhed1: 'n1', vejr: 'fp', nyheder: 'news', nedtaelling: 'cd', inspiration: 'insp' };
let swipe = null; let swipedAt = 0;
document.addEventListener('pointerdown', (e) => {
  if (ui.editing || e.target.closest('.hours, input, .handle')) return; // timeoversigten scroller selv vandret
  const card = e.target.closest('.w'); const scope = card && SWIPE_SCOPE[card.dataset.wid];
  if (!scope) { const pg = e.target.closest('[data-swipe]'); if (!pg) return; if (e.pointerType === 'touch' && pg.dataset.swipe === 'cal') return; swipe = { x: e.clientX, y: e.clientY, scope: pg.dataset.swipe }; return; }
  swipe = { x: e.clientX, y: e.clientY, scope };
}, true);
document.addEventListener('pointerup', (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x; const dy = e.clientY - swipe.y; const sc = swipe.scope; swipe = null;
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  swipedAt = Date.now();
  act.wStep({ dataset: { scope: sc, dir: dx < 0 ? '1' : '-1' } });
}, true);
document.addEventListener('pointercancel', () => { swipe = null; }, true);
// Månedskalendrene (Kalender og Træning): swipe til næste/forrige måned – kun når pilen findes og ikke er slået fra
(() => { let t = null;
  document.addEventListener('touchstart', (e) => { const el = e.touches.length === 1 && e.target.closest && e.target.closest('.cal-top, .ts-bk-cal'); t = el ? { el, x: e.touches[0].clientX, y: e.touches[0].clientY, at: Date.now() } : null; }, { passive: true, capture: true });
  document.addEventListener('touchend', (e) => { if (!t) return; const c = e.changedTouches[0]; const dx = c.clientX - t.x; const dy = c.clientY - t.y; const el = t.el; const quick = Date.now() - t.at < 1000; t = null;
    if (!quick || Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const dir = dx < 0 ? '1' : '-1'; const b = el.querySelector(`[data-act="calMon"][data-dir="${dir}"], [data-act="tsMon"][data-dir="${dir}"]`); if (!b || b.disabled) return;
    swipedAt = Date.now(); act[b.dataset.act](b); }, { passive: true, capture: true });
})();
// Kalenderen med finger: touch-hændelser (en lodret scroll i ugen må ikke afbryde et vandret swipe til næste/forrige uge)
(() => { let t = null;
  document.addEventListener('touchstart', (e) => { const pg = e.touches.length === 1 && e.target.closest && e.target.closest('[data-swipe="cal"]'); t = pg ? { x: e.touches[0].clientX, y: e.touches[0].clientY, at: Date.now() } : null; }, { passive: true, capture: true });
  document.addEventListener('touchend', (e) => { if (!t) return; const c = e.changedTouches[0]; const dx = c.clientX - t.x; const dy = c.clientY - t.y; const quick = Date.now() - t.at < 1000; t = null;
    if (!quick || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.2) return; swipedAt = Date.now(); act.wStep({ dataset: { scope: 'cal', dir: dx < 0 ? '1' : '-1' } }); }, { passive: true, capture: true });
})();
// Dagens vits og Dagens viden: et tryk på kortet viser den næste (knapper som "Vis svar"/"Vis pointen" virker som før)
document.addEventListener('click', (e) => {
  if (ui.editing || Date.now() - swipedAt < 400) return;
  const card = e.target.closest && e.target.closest('#grid .w[data-wid=vits], #grid .w[data-wid=viden]'); if (!card) return;
  if (e.target.closest('button, a, input, select, [data-act], .wbar')) return;
  act.wStep({ dataset: { scope: card.dataset.wid === 'vits' ? 'vits' : 'vid', dir: '1' } });
});
// Et swipe må ikke samtidig åbne en nyhed
document.addEventListener('click', (e) => { if (Date.now() - swipedAt < 400) { e.preventDefault(); e.stopPropagation(); } }, true);

/* ---------- Træk og slip på forsiden (virker med finger og mus) ----------
   Kortet løftes op og følger fingeren, de andre kort glider på plads, og kortet lander blødt.
   Mus: træk hvor som helst på kortet. Finger: træk i "Flyt", eller hold fingeren på kortet et øjeblik. */
let drag = null;
const gridZoom = () => { const w = document.querySelector('.gridwrap'); return (w && +w.style.zoom) || 1; };
document.addEventListener('pointerdown', (e) => {
  if (!ui.editing || e.button > 0) return;
  const card = e.target.closest('#grid .w'); if (!card) return;
  const onHandle = !!e.target.closest('.handle');
  if (!onHandle && e.target.closest('button, input, select, a, label, .shapes')) return;
  if (onHandle) e.preventDefault();
  drag = { card, id: card.dataset.wid, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, active: false, onHandle, touch: e.pointerType === 'touch', lockUntil: 0 };
  if (drag.touch && !onHandle) drag.timer = setTimeout(() => { if (drag && !drag.active) startDrag(); }, 260);
});
function startDrag() {
  const d = drag; d.active = true; clearTimeout(d.timer);
  const k = gridZoom(); d.k = k;
  if (!isPhone()) { d.free = true; const L = editLayout(); freeFromDom(L); const g = $('#grid'); const gr = g.getBoundingClientRect(); const cs = getComputedStyle(g); const cols = gcols(); const gap = (parseFloat(cs.columnGap) || 16) * k; const cw = (gr.width - gap * (cols - 1)) / cols;
    d.geo = { left: gr.left, top: gr.top, cols, gap, cw, rh: (parseFloat(cs.gridAutoRows) || cw / k) * k }; d.item = L.find((y) => y.id === d.id); }
  const r = d.card.getBoundingClientRect(); d.rect = r;
  const g = d.card.cloneNode(true);
  g.classList.add('dragghost'); g.removeAttribute('id');
  Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width / k + 'px', height: r.height / k + 'px', zoom: k });
  document.body.appendChild(g); d.ghost = g;
  requestAnimationFrame(() => g.classList.add('lifted'));
  d.card.classList.add('dragslot');
  try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* ignorer */ }
  autoScroll();
}
function moveGhost() { const d = drag; if (!d || !d.ghost) return; d.ghost.style.transform = `translate(${(d.x - d.x0) / d.k}px,${(d.y - d.y0) / d.k}px)`; }
function autoScroll() {
  if (!drag || !drag.active) return;
  const m = $('#main'); const r = m.getBoundingClientRect(); const edge = 90;
  const v = drag.y < r.top + edge ? -(r.top + edge - drag.y) : drag.y > r.bottom - edge ? drag.y - (r.bottom - edge) : 0;
  if (v) { m.scrollTop += Math.max(-22, Math.min(22, v / 4)); reorderAt(drag.x, drag.y); }
  requestAnimationFrame(autoScroll);
}
// Flyt pladsholderen hen under fingeren og lad de andre kort glide på plads (FLIP-animation)
function reorderAt(x, y) {
  const d = drag; if (!d || Date.now() < d.lockUntil) return;
  if (d.free) { // fri placering: pladsholderen følger kortets øverste venstre hjørne hen til nærmeste felt i gitteret
    const G = d.geo; const gr = $('#grid').getBoundingClientRect(); G.top = gr.top; G.left = gr.left; const [w0] = shapeOf(d.item); const w = Math.min(w0, G.cols);
    const lx = d.rect.left + (x - d.x0); const ty = d.rect.top + (y - d.y0);
    const c = Math.max(1, Math.min(G.cols - w + 1, Math.round((lx - G.left) / (G.cw + G.gap)) + 1)); const r = Math.max(1, Math.round((ty - G.top) / (G.rh + G.gap)) + 1);
    if (c !== d.tc || r !== d.tr) { d.tc = c; d.tr = r; d.card.style.gridColumn = `${c} / span ${w}`; d.card.style.gridRow = `${r} / span ${shapeOf(d.item)[1]}`; }
    return;
  }
  const el = document.elementFromPoint(x, y); const over = el && el.closest('#grid .w');
  if (!over || over === d.card) return;
  const grid = $('#grid'); const cards = [...grid.children];
  const from = cards.indexOf(d.card); const to = cards.indexOf(over);
  const before = new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
  grid.insertBefore(d.card, from < to ? over.nextSibling : over);
  const k = d.k || 1;
  cards.forEach((c) => {
    const a = c.getBoundingClientRect(); const b = before.get(c);
    const dx = (b.left - a.left) / k; const dy = (b.top - a.top) / k;
    if (!dx && !dy) return;
    c.style.transition = 'none'; c.style.transform = `translate(${dx}px,${dy}px)`;
    requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)'; c.style.transform = ''; }));
  });
  d.lockUntil = Date.now() + 180;
}
document.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (!drag.active) {
    const dist = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    if (drag.touch && !drag.onHandle) { if (dist > 10) { clearTimeout(drag.timer); drag = null; } return; } // fingeren scroller siden
    if (dist < (drag.onHandle ? 3 : 6)) return;
    startDrag();
  }
  e.preventDefault();
  moveGhost(); reorderAt(e.clientX, e.clientY);
});
// Hold siden stille, mens et kort trækkes med fingeren
const gridHold = (e) => { if (drag && drag.active) e.preventDefault(); };
// Touch-lyttere, der kan stoppe scroll, sættes KUN på de felter, hvor man trækker (gitteret i Tilpas forside, Aula-tavlen).
// Sad de på hele siden, ville al scroll på skærmen vente på, at appen var færdig med at tegne.
function bindHold() {
  const g = document.getElementById('grid');
  if (g) { if (ui.editing && !g._hold) { g.addEventListener('touchmove', gridHold, { passive: false }); g._hold = true; } else if (!ui.editing && g._hold) { g.removeEventListener('touchmove', gridHold); g._hold = false; } }
  if (window.__auHold) document.querySelectorAll('.au-notes').forEach((n) => { if (!n._hold) { n._hold = true; n.addEventListener('touchmove', window.__auHold, { passive: false }); } });
}
const endDrag = () => {
  const d = drag; if (!d) return;
  clearTimeout(d.timer); drag = null;
  if (!d.active) return;
  swipedAt = Date.now(); // et træk må ikke blive til et tryk
  if (d.free && d.item && d.tc) { d.item.x = d.tc; d.item.y = d.tr; freeResolve(editLayout(), d.item.id); }
  else { const order = [...$('#grid').children].map((c) => c.dataset.wid); editLayout().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); }
  const r = d.card.getBoundingClientRect(); const g = d.ghost;
  g.classList.remove('lifted'); g.classList.add('landing');
  g.style.transform = `translate(${(r.left - d.rect.left) / d.k}px,${(r.top - d.rect.top) / d.k}px)`;
  setTimeout(() => { g.remove(); d.card.classList.remove('dragslot'); save(); if (d.free) renderMain(); }, 240);
};
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

/* ---------- Start ---------- */
// Lynstart: de seneste data (vejr, kalender, nyheder) gemmes lokalt og vises med det samme ved næste start, mens det nye hentes
const SNAP_KEY = 'easyhome.snap';
const isoRe = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;
function snapLoad() {
  try { const j = JSON.parse(localStorage.getItem(SNAP_KEY) || 'null', (k, v) => (typeof v === 'string' && isoRe.test(v) ? new Date(v) : v)); if (!j || Date.now() - j.at > 12 * 3600000) return;
    ['wx', 'weather', 'news', 'cal'].forEach((k) => { if (j[k] && !D[k]) D[k] = j[k]; }); if (j.wx && (!D.wx || !Object.keys(D.wx).length)) D.wx = j.wx; } catch (e) { /* intet gemt */ }
}
function snapSave() {
  try { const news = D.news ? { ...D.news, items: (D.news.items || []).slice(0, 40) } : null;
    localStorage.setItem(SNAP_KEY, JSON.stringify({ at: Date.now(), wx: D.wx, weather: D.weather, news, cal: D.cal })); } catch (e) { /* fuldt */ }
}
setInterval(snapSave, 3 * 60000); document.addEventListener('visibilitychange', () => { if (document.hidden) snapSave(); }); window.addEventListener('pagehide', snapSave);
function boot() {
  snapLoad();
  // Åbnet fra en QR-kode: forbind skærmen og fjern koden fra adressen
  const pm = /^#pair=([A-Z0-9]+)/i.exec(location.hash);
  if (pm) {
    history.replaceState(null, '', location.pathname);
    A.claimPair(pm[1]).then(() => location.reload()).catch((e) => { applyTheme(); A.showLogin(e.message); });
    return;
  }
  if (/[?&]oobCode=/.test(location.search)) { applyTheme(); A.showLogin(); return; } // login-link fra mail (fx en invitation)
  if (A.needsLogin()) { applyTheme(); A.showLogin(); return; }
  // Personligt login: følg familien i Madros database (personer, logins og invitationer)
  if (settings.personal) FA.init().then(() => FA.watchFamily(() => { renderHeader(); if (ui.page === 'indstillinger') renderMain(); })).catch(() => {});
  onAuthLost(() => A.logout('Skærmen er logget ud. Log ind igen.'));
  if (!Array.isArray(settings.countdowns)) { const c = settings.countdown || {}; settings.countdowns = c.name || c.date ? [{ id: uid(), name: c.name || '', date: c.date || '', imageId: '' }] : []; save(); }
  // Kun én nedtælling øverst: vælg den nærmeste, første gang
  if (settings.cdTop === undefined) { const n = countdowns('top').find((c) => c.days >= 0); settings.cdTop = n ? n.id : ''; save(); }
  if (!settings.weather.stepRev) { settings.weather.step = 60; settings.weather.stepRev = 1; save(); } // vejrkortet viser timer som standard
  M.onMediaLoaded(() => softRender());
  TM.onTimerChange(() => { renderHeader(); if (ui.page === 'forside') softRender(); });
  setInterval(timerTick, 1000);
  if (LY.isHub()) setTimeout(chapOpen, 0); // vægskærmen starter på fotoknapperne
  applyWakeLock(); document.addEventListener('pointerdown', () => { if (settings.keepAwake && !wakeLock && !LY.isHub()) applyWakeLock(); }, { passive: true });
  MD.onMadroChange(() => { if (['forside', 'kalender', 'indstillinger'].includes(ui.page) || (ui.page === 'madro' && LY.isHub())) softRender(); });
  SF.onSomfyChange(() => { if (ui.page === 'somfy' || (ui.page === 'forside' && curLayout().some((x) => x.id === 'screens'))) softRender(); });
  setInterval(() => { if (svcUsed('somfy') && !document.hidden && (ui.page === 'somfy' || curLayout().some((x) => x.id === 'screens'))) SF.refresh(); }, ui.page === 'somfy' ? 20000 : 60000);
  // Madplan og indkøbsliste på forsiden – brugeren bad selv om dem (én gang)
  // Mosaikken fra mockup E (brugerens valg dec. 2026): 4 i bredden og mockuppens størrelser – én gang; den gamle opsætning gemmes i layoutPreE
  if (!settings.layoutE) { const E = { lys: [2, 2], bilen: [1, 1], nedtaelling: [1, 1], elpris: [2, 1], vasketid: [2, 1], vejr: [2, 1], steder: [2, 1], sonos: [2, 2], naeste: [2, 2], uge: [2, 2], todo: [2, 1], nyheder: [2, 1], nyhed1: [2, 1], kamera: [1, 1], billeder: [2, 2], auskema: [2, 2], aulektier: [2, 2], timer: [1, 1], madplan: [2, 1], indkob: [2, 1], beskeder: [2, 1], fodbold: [2, 1], trafik: [2, 1], screens: [1, 1], dagensret: [2, 1], vits: [2, 1], viden: [2, 1] };
    settings.layoutPreE = { layout: JSON.parse(JSON.stringify(settings.layout || [])), cols: settings.gridCols, colsBy: { ...(settings.gridColsBy || {}) } };
    const toE = (L) => (L || []).map((x) => { const e = E[x.id]; return e ? { ...x, w: e[0], h: e[1] } : { ...x, w: Math.min(x.w || 1, 2), h: Math.min(x.h || 1, 2) }; });
    settings.layoutPreE.layouts = JSON.parse(JSON.stringify(settings.layouts || {}));
    settings.layout = toE(settings.layout); if (settings.layouts) settings.layouts = Object.fromEntries(Object.entries(settings.layouts).map(([k, v]) => [k, toE(v)]));
    settings.gridCols = 4; settings.gridColsBy = Object.fromEntries(Object.keys(settings.gridColsBy || {}).map((k) => [k, 4])); settings.layoutE = 1; save(); }
  if ((settings.layoutRev || 1) < 3) { const have = new Set(settings.layout.map((x) => x.id)); settings.layout = [{ id: 'madplan', w: 4, h: 1 }, { id: 'indkob', w: 2, h: 1 }].filter((x) => !have.has(x.id)).concat(settings.layout); settings.layoutRev = 3; save(); }
  S.onArtLoaded(() => { renderFooter(); if (['forside', 'musik'].includes(ui.page)) softRender(); });
  if (settings.layout.some((x) => !x.w)) { settings.layout = settings.layout.map((x) => { const [w, h] = shapeOf(x); return { id: x.id, w, h }; }); save(); }
  if (settings.navOpen) { settings.navOpen = false; }
  // Engangsoprydning: 'Vejret andre steder' blev sat på forsiden automatisk i 1.1.0 – fjern det igen
  if ((settings.layoutRev || 1) < 2) { settings.layout = settings.layout.filter((x) => x.id !== 'steder'); settings.layoutRev = 2; save(); }
  if (!settings.places.length) { const l = settings.location; settings.places = [{ id: 'hjem', label: 'Hjem', name: l.name, lat: l.lat, lon: l.lon }]; save(); }
  const q = new URLSearchParams(location.search);
  if (q.get('tesla') === 'ok') { toast('Tesla er forbundet ✓'); history.replaceState(null, '', location.pathname + '#bilen'); ui.page = 'bilen'; }
  if (q.get('tesla') === 'fejl') { toast('Tesla-login mislykkedes – prøv igen'); history.replaceState(null, '', location.pathname + '#indstillinger'); ui.page = 'indstillinger'; ui.setTab = 'bilen'; }
  if (q.get('sonos') === 'ok') { toast('Sonos er forbundet ✓'); history.replaceState(null, '', location.pathname + '#musik'); ui.page = 'musik'; }
  if (q.get('sonos') === 'fejl') { toast('Sonos-login mislykkedes – prøv igen'); history.replaceState(null, '', location.pathname + '#musik'); ui.page = 'musik'; }
  renderAll();
  loadAll();
  startUpdater();
  // Ny skærm (fx efter web-appen er slettet og sat op igen): tilbyd at hente opsætningen fra en tidligere skærm
  SY.onFirstSync(() => { if (SY.askRestore()) SY.listScreens().then((l) => { if (l.length) { ui.scrList = l; showScreenAsk(); } else SY.doneAsking(); }).catch(() => {}); });
  US.startUsage(() => ({ black: BLACK, saver: PHS.saver, last: PHS.last }));
  startSync(() => { if (settings.personal) FA.resync(); C.clearCalCache(); N.clearNewsCache(); D.wx = {}; D.compare = null; renderAll(); loadAll(); });
  setInterval(() => { const c = $('#clk'); const n = new Date(); if (c) c.textContent = hhmm(n); if (n.getSeconds() === 0) { renderHeader(); applyTheme(); } if (n.getSeconds() % 10 === 0) chapWeather(); }, 1000);
  setInterval(() => { ui.tick++; renderFooter(); bellRefresh(); lyStart(); }, 8000);
  lyStart();
  setInterval(loadWeather, 15 * 60000);
  setInterval(nightly(async () => { if (!document.hidden) { await prefetchBatch(); loadHS(); loadTS(); loadAula(); loadDbu(); } }, 60 * 60000), 3 * 60000);
  // Bookinger lavet andre steder (i TrainSofts egen app/browser, i Holdsport-appen) kommer med: hvert minut, mens siden er åben,
  // og med det samme, når skærmen vækkes eller siden åbnes
  setInterval(() => { if (document.hidden) return; if (ui.page === 'traening') tsSync(); if (ui.page === 'holdsport') loadHS(true); if (ui.page === 'kampklar') loadDbu(true); if (ui.page === 'bilen' || ui.page === 'trafik' || curLayout().some((x) => x.id === 'bilen')) loadTesla(); if ((ui.page === 'stroem' && ui.elPage === 'vand') || curLayout().some((x) => x.id === 'vand')) loadVand(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (ui.page === 'traening') tsSync(); else if (ui.page === 'holdsport') loadHS(true); else { loadTS(); loadHS(); } } });
  setInterval(() => { if (!document.hidden && (ui.page === 'trafik' || (ui.page === 'forside' && curLayout().some((x) => x.id === 'trafik')))) softRender(); }, 2 * 60000); // siden/kortet henter selv igen, når data er over 2 min gamle
  // Nyhedskortet: tæl ned og skift til næste medie efter 20 sekunder
  setInterval(() => {
    const bar = document.getElementById('newsBar');
    if (!bar || ui.editing || ui.page !== 'forside' || drag || R.isOpen()) { ui.newsAt = Date.now(); if (bar) bar.style.width = '100%'; return; }
    const left = newsLeft();
    if (left <= 0) { act.wStep({ dataset: { scope: 'news', dir: '1' } }); return; }
    bar.style.width = (left / newsSecs()) * 100 + '%';
  }, 1000);
  // "Næste i kalenderen" tæller ned i minutter
  setInterval(() => { if ((ui.page === 'forside' && !ui.editing && curLayout().some((x) => x.id === 'naeste' || x.id === 'uge')) || (ui.page === 'kalender' && !document.querySelector('.upd-modal'))) softRender(); }, 60000);
  // "Én nyhed ad gangen": skift efter samme tid som nyhedskortet
  setInterval(() => {
    const on = ui.page === 'forside' && !ui.editing && !drag && !R.isOpen() && curLayout().some((x) => x.id === 'nyhed1') && widgetOn('nyhed1') && mixedNews().length > 1;
    if (!on) { ui.n1At = Date.now(); return; }
    const secs = newsSecs() || 20; const left = secs * 1000 - (Date.now() - ui.n1At);
    const bar = document.getElementById('n1Bar'); if (bar) bar.style.width = Math.max(0, left / (secs * 10)) + '%';
    if (left <= 0) act.wStep({ dataset: { scope: 'n1', dir: '1' } });
  }, 1000);
  // Inspirationskortet: ny ret hvert 20. sekund
  setInterval(() => {
    const on = ui.page === 'forside' && !ui.editing && !drag && curLayout().some((x) => x.id === 'inspiration') && widgetOn('inspiration') && MD.state.all.length > 1;
    if (!on) { ui.inspAt = Date.now(); return; }
    const left = 20000 - (Date.now() - ui.inspAt);
    const bar = document.getElementById('inspBar'); if (bar) bar.style.width = Math.max(0, left / 200) + '%';
    if (left <= 0) act.wStep({ dataset: { scope: 'insp', dir: '1' } });
  }, 1000);
  // Nedtællingskortet: skift til næste nedtælling hvert 10. sekund, når der er flere
  setInterval(() => {
    if (ui.page !== 'forside' || ui.editing || drag || R.isOpen() || !curLayout().some((x) => x.id === 'nedtaelling') || countdowns().length < 2) { ui.cdAt = Date.now(); return; }
    if (Date.now() - ui.cdAt >= 10000) act.wStep({ dataset: { scope: 'cd', dir: '1' } });
  }, 1000);
  setInterval(() => { if (ui.fpPlace !== 0 && Date.now() - ui.fpTouched > 3 * 60000) { ui.fpPlace = 0; softRender(); } }, 30000);
  setInterval(() => { if (ui.stIdx && Date.now() - (ui.stTouched || 0) > 45000) { ui.stIdx = 0; softRender(); } }, 15000); // stilling: tilbage til den foretrukne liga
  setInterval(() => { if (ui.fbDay && Date.now() - (ui.fbTouched || 0) > 45000) { ui.fbDay = null; softRender(); } }, 15000); // i dag er altid standard: tilbage efter under et minut
  setInterval(nightly(loadNews, 60 * 60000), 5 * 60000);
  setInterval(nightly(() => { if (!document.hidden) loadFootball(); }, 30 * 60000), 60000);
  setInterval(() => { if (document.hidden || ui.page !== 'sport') return; if (Date.now() - (ui.spTouched || 0) > 3 * 60000 && !document.getElementById('spModal')) { ui.spOff = 0; ui.spRd = {}; } spLoad(); softRender(); }, 60000); // Sport: i dag er standard, og dagen hentes igen under kampe
  setInterval(() => { if (!document.hidden && document.getElementById('spModal')) spModalRefresh(true); }, 30000); // åben kamp: nyt hvert halve minut, mens den spilles
  setInterval(nightly(() => { if (!document.hidden) loadEl(); }, 60 * 60000), 5 * 60000); // priserne skifter hvert kvarter; nye priser for i morgen kommer ved 13-tiden // FB.load bestemmer selv: hvert minut under kampe, ellers hvert 10. minut
  setInterval(nightly(loadCal, 60 * 60000), 5 * 60000); // kalenderen hentes hvert 5. minut (og med Opdater-knappen på Kalender-siden)
  // Sonos har en kvote: hvert 8. sek. på Musik-siden, hvert 20. sek. når der spiller musik, ellers hvert minut
  setInterval(() => { if (!S.state.connected || document.hidden) return; const playing = /PLAYING|BUFFERING/.test((S.state.playback && S.state.playback.playbackState) || '');
    const every = S.localSonos() ? (playing || ui.page === 'musik' ? 5000 : 30000) : ui.page === 'musik' ? 8000 : playing ? 20000 : 60000; /* lokalt på vægskærmen: hurtigere og uden servertrafik */ if (Date.now() - (ui.sonosAt || 0) < every - 500) return; ui.sonosAt = Date.now(); loadSonos(); }, 4000);
  // Opdater dag-visninger ved midnat
  setInterval(() => { const n = new Date(); if (n.getHours() === 0 && n.getMinutes() === 0 && n.getSeconds() < 2) softRender(); }, 1000);
}
boot();

/* Pladespiller-skin til musikpauseskærmen (brugerens ønske 1. jan. 2027 efter en video af et andet dashboard).
   EGEN tegning – ikke en kopi af en kendt pladespiller: antracit topplade, egetræskasse, stålplatter, drejet tonearm og røgfarvet låg.
   Opbygning: alle flader tegnes ÉN gang på lærred (software) og bruges som billeder; pladespilleren er et rigtigt 3D-rum i CSS
   (preserve-3d), så kun pladen (drejer), låget og armen bevæger sig – det klarer skærmens grafikkort selv.
   Ingen farveforløb i CSS (de gav firkanter på vægskærmen) – alle forløb ligger inde i billederne. */
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const IC = {
  prev: '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  grip: '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  l: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  r: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
};
/* Mål i pladespillerens eget plan (set ovenfra) */
const BW = 760, BH = 600, BZ = 70, LZ = 62, PCX = 330, PCY = 310, PR = 256, RR = 236, PVX = 668, PVY = 122, ARM = 372;
const CSS = `
:root.ds2 .ph-saver .pm.dkm>.dkx{position:absolute!important;inset:0!important;z-index:5;background:#0b0807;overflow:hidden}
.dk-st{position:absolute;left:50%;top:0;width:1080px;height:1920px;transform-origin:50% 0;transform:translateX(-50%) scale(var(--jbs,.5));font-family:Outfit,system-ui,sans-serif;font-weight:300;color:#efe6d8}
.dk-st img{position:absolute;display:block;max-width:none;pointer-events:none;-webkit-user-drag:none;user-select:none}
.dk-bg{left:0;top:0;width:1080px;height:1920px}
.dk-clk{position:absolute;left:64px;top:56px;line-height:1}
.dk-clk b{display:block;font-weight:200;font-size:92px;letter-spacing:-1px}
.dk-clk span{display:block;margin-top:10px;font-size:22px;font-weight:300;color:#b9a994}
/* LP-omslagene */
.dk-slv{position:absolute;left:84px;top:272px;width:560px;height:560px;perspective:1500px}
.dk-stack{position:absolute;inset:0;transform:rotateY(15deg) rotateX(2deg);transform-origin:0 50%}
.dk-stack>i{position:absolute;width:440px;height:440px;background:#3a3029 center/cover no-repeat;border:2px solid #e9e2d4;box-sizing:border-box}
.dk-stack>i>u{position:absolute;inset:0;background:#000}
.dk-fr{position:absolute;left:0;top:18px;width:440px;height:440px;border:3px solid #f1ebdf;box-sizing:border-box;background:#3a3029;overflow:hidden}
.dk-fr img{left:0;top:0;width:100%;height:100%;object-fit:cover}
.dk-fr.chg{animation:dkLift .9s ease both}
@keyframes dkLift{0%{transform:translateY(-90px);opacity:0}100%{transform:none;opacity:1}}
.dk-stand{left:-26px;top:452px;width:600px;height:30px}
/* Pladespilleren i 3D */
.dk-scene{position:absolute;left:0;top:0;width:1080px;height:1920px;perspective:2600px;perspective-origin:50% 34%;pointer-events:none}
.dk-table{position:absolute;left:566px;top:1010px;width:0;height:0;transform-style:preserve-3d;transform:rotateX(56deg) rotateZ(20deg)}
.dk-sh{left:-500px;top:-400px;width:1000px;height:840px}
.dk-body{position:absolute;left:${-BW / 2}px;top:${-BH / 2}px;width:${BW}px;height:${BH}px;transform-style:preserve-3d;transform:translateZ(${BZ}px)}
.dk-body img.tp{left:0;top:0;width:${BW}px;height:${BH}px}
.dk-body img.fr{left:0;top:${BH}px;width:${BW}px;height:${BZ}px;transform-origin:50% 0;transform:rotateX(-90deg)}
.dk-body img.sr{left:${BW}px;top:0;width:${BZ}px;height:${BH}px;transform-origin:0 50%;transform:rotateY(90deg)}
.dk-body img.sl{left:0;top:0;width:${BZ}px;height:${BH}px;transform-origin:0 50%;transform:rotateY(90deg)}
.dk-plt{left:${PCX - PR}px;top:${PCY - PR}px;width:${PR * 2}px;height:${PR * 2}px;transform:translateZ(4px)}
.dk-rec{position:absolute;left:${PCX - RR}px;top:${PCY - RR}px;width:${RR * 2}px;height:${RR * 2}px;transform:translateZ(9px);animation:dkSpin 1.82s linear infinite;animation-play-state:paused;will-change:transform}
.dkx.play .dk-rec{animation-play-state:running}
@keyframes dkSpin{from{transform:translateZ(9px) rotateZ(0)}to{transform:translateZ(9px) rotateZ(360deg)}}
.dk-rec img{left:0;top:0;width:100%;height:100%}
.dk-rec i{position:absolute;left:50%;top:50%;width:176px;height:176px;margin:-88px 0 0 -88px;border-radius:50%;background:#d8cfbd center/cover no-repeat;border:3px solid #e9e2d4;box-sizing:border-box}
.dk-shn{left:${PCX - RR}px;top:${PCY - RR}px;width:${RR * 2}px;height:${RR * 2}px;transform:translateZ(10px)}
.dk-spn{position:absolute;left:${PCX - 9}px;top:${PCY - 9}px;width:18px;height:18px;border-radius:50%;background:#d9dcdf;border:2px solid #8b8f94;box-sizing:border-box;transform:translateZ(12px)}
.dk-arm{left:${PVX - 70}px;top:${PVY - 70}px;width:140px;height:470px;transform-origin:70px 70px;transform:translateZ(26px) rotateZ(var(--arm,0deg));transition:transform 1.4s ease}
.dk-lid{position:absolute;left:0;top:0;width:${BW}px;height:${BH}px;transform-style:preserve-3d;transform-origin:50% 0;transform:rotateX(0deg);transition:transform 1s ease}
.dkx.open .dk-lid{transform:rotateX(50deg)}
.dk-lid img.lt{left:0;top:0;width:${BW}px;height:${BH}px;transform:translateZ(${LZ}px)}
.dk-lid img.lf{left:0;top:${BH}px;width:${BW}px;height:${LZ}px;transform-origin:50% 0;transform:translateZ(${LZ}px) rotateX(-90deg)}
.dk-lid img.lr{left:${BW}px;top:0;width:${LZ}px;height:${BH}px;transform-origin:0 50%;transform:translateZ(${LZ}px) rotateY(90deg)}
.dk-lid img.ll{left:0;top:0;width:${LZ}px;height:${BH}px;transform-origin:0 50%;transform:translateZ(${LZ}px) rotateY(90deg)}
/* Betjening */
.dk-ui{position:absolute;left:60px;top:1360px;width:960px}
.dk-disp{position:relative;height:142px;border-radius:16px;background:#0d0a08;border:1px solid #4a3d30;box-sizing:border-box;padding:16px 26px 0}
.dk-disp small{display:block;font-size:14px;font-weight:500;letter-spacing:.2em;text-transform:uppercase;color:#e8a64a}
.dk-disp b{display:block;margin-top:6px;font-size:34px;line-height:1.15;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:190px}
.dk-disp span{display:block;font-size:22px;font-weight:300;color:#c9b79f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:190px}
.dk-disp em{position:absolute;right:26px;top:18px;font-style:normal;font-size:22px;font-weight:300;color:#e8a64a;font-variant-numeric:tabular-nums}
.dk-disp u{position:absolute;left:26px;right:26px;bottom:16px;height:3px;background:#3a2f26;text-decoration:none}
.dk-disp u i{position:absolute;left:0;top:0;bottom:0;background:#e8a64a}
.dk-row{display:flex;align-items:center;justify-content:space-between;margin-top:16px}
.dk-tr{display:flex;align-items:center;gap:22px}
.dk-b{width:84px;height:84px;border-radius:50%;border:1px solid #5a4b3b;background:#221c18;color:#efe6d8;display:grid;place-items:center;padding:0;cursor:pointer}
.dk-b.main{width:104px;height:104px;background:#e8a64a;border-color:#e8a64a;color:#1a120b}
.dk-b:active{background:#3a2f26}.dk-b.main:active{background:#c98a32}
.dk-vol{display:flex;align-items:center;gap:14px}
.dk-vol button{width:64px;height:64px;border-radius:50%;border:1px solid #5a4b3b;background:#221c18;color:#efe6d8;font:300 34px/1 Outfit,system-ui,sans-serif;padding:0;cursor:pointer}
.dk-vol button:active{background:#3a2f26}
.dk-vol i{display:flex;gap:4px}.dk-vol i s{width:9px;height:30px;border-radius:2px;background:#3a2f26}.dk-vol i s.on{background:#e8a64a}
.dk-vol b{min-width:48px;text-align:right;font-size:30px;font-weight:300;font-variant-numeric:tabular-nums}
.dk-chips{display:flex;gap:12px;margin-top:16px;justify-content:center}
.dk-chips button{height:48px;padding:0 22px;border-radius:24px;border:1px solid #5a4b3b;background:#1b1613;color:#efe6d8;font:400 19px/1 Outfit,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.dk-chips button.on{background:#e8a64a;border-color:#e8a64a;color:#1a120b}
.dk-chips button:active{background:#3a2f26}
/* Køen som papirkort */
.dk-q{position:absolute;left:56px;top:236px;width:640px;height:700px;background:#efe3c8;color:#2a2018;border-radius:6px;border:1px solid #cdbd98;box-sizing:border-box;display:none;flex-direction:column;z-index:20}
.dkx[data-open="q"] .dk-q{display:flex}
.dk-qh{display:flex;align-items:center;justify-content:space-between;padding:18px 18px 12px 26px;border-bottom:1px solid #cdbd98}
.dk-qh b{font-size:32px;font-weight:400}
.dk-qh button,.dk-ch button{width:48px;height:48px;border-radius:50%;border:0;background:transparent;color:inherit;display:grid;place-items:center;padding:0;cursor:pointer}
.dk-ql{flex:1;overflow-y:auto;overflow-x:hidden;position:relative;-webkit-overflow-scrolling:touch}
.dk-qr{display:grid;grid-template-columns:54px minmax(0,1fr) 56px;align-items:center;height:64px;border-bottom:1px solid #dccfae;box-sizing:border-box;background:#efe3c8;position:relative}
.dk-qr.on{background:#e0d0a8}
.dk-qr.drag{z-index:3;background:#fff7e0;border:1px solid #b9a77f}
.dk-qr>em{font-style:normal;text-align:center;font-size:17px;font-weight:300;color:#7a6a50;font-variant-numeric:tabular-nums}
.dk-qr>button.t{all:unset;display:block;min-width:0;cursor:pointer;height:64px;box-sizing:border-box;padding-top:9px}
.dk-qr b{display:block;font-size:22px;line-height:1.15;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dk-qr span{display:block;font-size:16px;font-weight:300;color:#6b5c45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dk-qr>i{display:grid;place-items:center;height:64px;color:#8a7a5e;touch-action:none;cursor:grab}
.dk-qr.on>i{visibility:hidden}
.dk-qm{padding:40px 26px;font-size:20px;color:#6b5c45}
/* LP-samlingen */
.dk-col{position:absolute;left:0;top:0;width:1080px;height:1920px;background:#0c0908;display:none;z-index:30}
.dkx[data-open="col"] .dk-col{display:block}
.dk-ch{position:absolute;left:64px;right:48px;top:70px;display:flex;align-items:center;justify-content:space-between}
.dk-ch small{font-size:17px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;color:#e8a64a}
.dk-ch span{margin-left:auto;margin-right:20px;font-size:20px;font-weight:300;color:#b9a994;font-variant-numeric:tabular-nums}
.dk-cf{position:absolute;left:0;top:380px;width:1080px;height:640px;perspective:1700px;touch-action:pan-y}
.dk-cf>button{all:unset;position:absolute;left:50%;top:40px;width:540px;height:540px;margin-left:-270px;background:#2a221c center/cover no-repeat;border:3px solid #f1ebdf;box-sizing:border-box;transition:transform .45s ease,opacity .45s ease;cursor:pointer;display:grid;place-items:center;text-align:center;font-size:30px;font-weight:300;color:#efe6d8;overflow:hidden}
.dk-cf>button u{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .45s ease;text-decoration:none}
.dk-cn{position:absolute;left:80px;right:80px;top:1060px;text-align:center}
.dk-cn small{display:block;font-size:17px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;color:#b9a994;min-height:22px}
.dk-cn b{display:block;margin-top:12px;font-size:46px;line-height:1.15;font-weight:300;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dk-cb{position:absolute;left:0;right:0;top:1290px;display:flex;align-items:center;justify-content:center;gap:26px}
.dk-cb button{height:64px;min-width:64px;border-radius:32px;border:1px solid #5a4b3b;background:#1b1613;color:#efe6d8;font:400 22px/1 Outfit,system-ui,sans-serif;display:grid;place-items:center;padding:0;cursor:pointer}
.dk-cb button.go{padding:0 44px;background:#e8a64a;border-color:#e8a64a;color:#1a120b}
.dk-cm{position:absolute;left:80px;right:80px;top:640px;text-align:center;font-size:24px;color:#b9a994}
`;
/* ---------- Billederne: tegnes én gang ---------- */
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s % 100000) / 100000; }; }
function wood(w, h, base, dark, seed, vertical) {
  const [c, g] = cv(w, h); const r = rnd(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  const n = Math.round((vertical ? w : h) * 1.4);
  for (let i = 0; i < n; i++) { const p = r() * (vertical ? w : h); g.globalAlpha = 0.05 + r() * 0.16; g.strokeStyle = r() < 0.7 ? dark : '#f2d7ae'; g.lineWidth = 0.6 + r() * 1.6; g.beginPath();
    if (vertical) { g.moveTo(p, 0); g.bezierCurveTo(p + (r() - 0.5) * 6, h * 0.3, p + (r() - 0.5) * 6, h * 0.7, p + (r() - 0.5) * 4, h); } else { g.moveTo(0, p); g.bezierCurveTo(w * 0.3, p + (r() - 0.5) * 5, w * 0.7, p + (r() - 0.5) * 5, w, p + (r() - 0.5) * 3); } g.stroke(); }
  g.globalAlpha = 1; const sh = vertical ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,240,210,.18)'); sh.addColorStop(0.12, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  return c.toDataURL('image/png');
}
function disc(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = fill; g.fill(); }
function steel(g, x, y, r0, r1, seed) { const r = rnd(seed); const rg = g.createRadialGradient(x, y, r0, x, y, r1); rg.addColorStop(0, '#9da3a8'); rg.addColorStop(0.5, '#d4d8db'); rg.addColorStop(1, '#8a9096'); g.beginPath(); g.arc(x, y, r1, 0, 6.2832); g.arc(x, y, r0, 0, 6.2832, true); g.fillStyle = rg; g.fill();
  for (let i = 0; i < 90; i++) { const rr = r0 + r() * (r1 - r0), a = r() * 6.2832; g.globalAlpha = 0.05 + r() * 0.12; g.strokeStyle = r() < 0.5 ? '#fff' : '#4a4f55'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, rr, a, a + 0.5 + r() * 1.6); g.stroke(); } g.globalAlpha = 1; }
let TEX = null;
function textures() {
  if (TEX) return TEX; const T = {};
  { /* baggrund: mørkt rum med varmt lys bag pladespilleren */ const [c, g] = cv(540, 960); g.fillStyle = '#0b0807'; g.fillRect(0, 0, 540, 960);
    const a = g.createRadialGradient(290, 470, 20, 290, 470, 520); a.addColorStop(0, '#3a2518'); a.addColorStop(0.45, '#20140e'); a.addColorStop(1, 'rgba(11,8,7,0)'); g.fillStyle = a; g.fillRect(0, 0, 540, 960);
    const b = g.createLinearGradient(0, 560, 0, 960); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = b; g.fillRect(0, 560, 540, 400); T.bg = c.toDataURL('image/jpeg', 0.9); }
  { /* topplade: børstet antracit med hastighedsvælger og startknap */ const [c, g] = cv(BW, BH); const r = rnd(7); g.fillStyle = '#2e3033'; g.fillRect(0, 0, BW, BH);
    for (let i = 0; i < 900; i++) { const y = r() * BH; g.globalAlpha = 0.03 + r() * 0.07; g.fillStyle = r() < 0.5 ? '#fff' : '#000'; g.fillRect(r() * BW * 0.4, y, BW * (0.3 + r() * 0.7), 1); } g.globalAlpha = 1;
    const l = g.createLinearGradient(0, 0, BW, BH); l.addColorStop(0, 'rgba(255,255,255,.10)'); l.addColorStop(0.5, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = l; g.fillRect(0, 0, BW, BH);
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, BW - 3, BH - 3);
    disc(g, PCX, PCY, PR + 10, '#1b1c1e'); /* fordybning under platteren */
    steel(g, 668, 520, 0, 34, 11); disc(g, 668, 520, 22, '#2a2c2f'); g.fillStyle = '#e8a64a'; g.fillRect(666, 490, 4, 14);
    g.fillStyle = '#c9cdd1'; g.font = '300 17px Outfit, sans-serif'; g.textAlign = 'center'; g.fillText('33', 636, 570); g.fillText('45', 700, 570);
    g.fillStyle = '#1b1c1e'; g.fillRect(594, 300, 34, 90); steel(g, 611, 330, 0, 12, 13); /* armhvile */ T.top = c.toDataURL('image/png'); }
  T.front = wood(BW, BZ, '#a87c4c', '#5a3c1e', 21, false); T.side = wood(BZ, BH, '#8d6438', '#4a3018', 33, true); T.stand = wood(600, 30, '#8d6438', '#4a3018', 41, false);
  { const [c, g] = cv(PR * 2, PR * 2); steel(g, PR, PR, 0, PR, 5); g.strokeStyle = '#6b7076'; g.lineWidth = 2; g.beginPath(); g.arc(PR, PR, PR - 1, 0, 6.2832); g.stroke();
    for (let i = 0; i < 120; i++) { const a = i / 120 * 6.2832; g.fillStyle = i % 2 ? '#3a3e43' : '#eef0f2'; g.beginPath(); g.arc(PR + Math.cos(a) * (PR - 9), PR + Math.sin(a) * (PR - 9), 2.2, 0, 6.2832); g.fill(); } T.platter = c.toDataURL('image/png'); }
  { /* pladen: riller og stille mellemrum */ const [c, g] = cv(RR * 2, RR * 2); const r = rnd(3); disc(g, RR, RR, RR, '#0b0b0c');
    for (let q = 96; q < RR - 4; q += 1.5) { g.globalAlpha = 0.10 + r() * 0.16; g.strokeStyle = r() < 0.5 ? '#3a3a3e' : '#000'; g.lineWidth = 1; g.beginPath(); g.arc(RR, RR, q, 0, 6.2832); g.stroke(); }
    g.globalAlpha = 0.9; g.strokeStyle = '#050505'; g.lineWidth = 3; [128, 164, 197, 216].forEach((q) => { g.beginPath(); g.arc(RR, RR, q, 0, 6.2832); g.stroke(); }); g.globalAlpha = 1;
    g.strokeStyle = '#2a2a2d'; g.lineWidth = 2; g.beginPath(); g.arc(RR, RR, RR - 1, 0, 6.2832); g.stroke(); T.vinyl = c.toDataURL('image/png'); }
  { /* lysskær på pladen: står stille, mens pladen drejer */ const [c, g] = cv(RR * 2, RR * 2); g.beginPath(); g.arc(RR, RR, RR - 3, 0, 6.2832); g.arc(RR, RR, 92, 0, 6.2832, true); g.clip();
    let k = null; try { k = g.createConicGradient(0.5, RR, RR); } catch (_) { k = null; }
    if (k) { [[0, 0], [0.07, 0.30], [0.14, 0], [0.5, 0], [0.57, 0.22], [0.64, 0], [1, 0]].forEach(([p, a]) => k.addColorStop(p, `rgba(255,248,235,${a})`)); g.fillStyle = k; g.fillRect(0, 0, RR * 2, RR * 2); } T.sheen = c.toDataURL('image/png'); }
  { /* tonearm set ovenfra: leje, kontravægt, rør og pickup */ const [c, g] = cv(140, 470); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(74, 60, 10, 360);
    steel(g, 70, 70, 0, 46, 9); disc(g, 70, 70, 30, '#1f2123'); steel(g, 70, 70, 0, 16, 10);
    g.fillStyle = '#17181a'; g.fillRect(50, 2, 40, 44); g.fillStyle = '#3a3d41'; g.fillRect(50, 2, 40, 5);
    const a = g.createLinearGradient(62, 0, 78, 0); a.addColorStop(0, '#8a9096'); a.addColorStop(0.5, '#eef0f2'); a.addColorStop(1, '#7a8086'); g.fillStyle = a; g.fillRect(63, 70, 14, 332);
    g.fillStyle = '#17181a'; g.fillRect(52, 396, 36, 58); g.fillStyle = '#e8a64a'; g.fillRect(52, 446, 36, 5); g.fillStyle = '#c9cdd1'; g.fillRect(88, 410, 22, 5); T.arm = c.toDataURL('image/png'); }
  const glass = (w, h, top) => { const [c, g] = cv(w, h); g.fillStyle = top ? 'rgba(200,214,224,.10)' : 'rgba(200,214,224,.17)'; g.fillRect(0, 0, w, h);
    if (top) { const s = g.createLinearGradient(0, h, w, 0); s.addColorStop(0.30, 'rgba(255,255,255,0)'); s.addColorStop(0.42, 'rgba(255,255,255,.13)'); s.addColorStop(0.50, 'rgba(255,255,255,0)'); s.addColorStop(0.62, 'rgba(255,255,255,.07)'); s.addColorStop(0.70, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
    g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); return c.toDataURL('image/png'); };
  T.lidTop = glass(BW, BH, true); T.lidFront = glass(BW, LZ, false); T.lidSide = glass(LZ, BH, false);
  { /* skygge på bordet */ const [c, g] = cv(500, 420); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 46; g.shadowOffsetX = 14; g.shadowOffsetY = 22; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(70, 70, 360, 280); T.shadow = c.toDataURL('image/png'); }
  { /* omslag uden billede */ const [c, g] = cv(300, 300); g.fillStyle = '#6b5a47'; g.fillRect(0, 0, 300, 300); disc(g, 150, 150, 96, '#141212'); disc(g, 150, 150, 34, '#e8a64a'); disc(g, 150, 150, 5, '#141212'); T.blank = c.toDataURL('image/png'); }
  TEX = T; return T;
}
/* Armens vinkel, så nålen står i en given afstand fra pladens midte */
function armAt(r) { let best = 0, bd = 1e9; for (let a = 0; a <= 50; a += 0.25) { const t = a * Math.PI / 180; const x = PVX - Math.sin(t) * ARM, y = PVY + Math.cos(t) * ARM; const d = Math.abs(Math.hypot(x - PCX, y - PCY) - r); if (d < bd) { bd = d; best = a; } } return best; }
const ARM_OUT = armAt(RR - 12), ARM_IN = armAt(108);

export function mountDeck(host, api = {}) {
  let st0 = document.getElementById('dkx-css'); if (!st0) { st0 = document.createElement('style'); st0.id = 'dkx-css'; document.head.appendChild(st0); } if (st0.textContent !== CSS) st0.textContent = CSS;
  const T = textures(); const root = document.createElement('div'); root.className = 'dkx'; root.setAttribute('data-nocap', '');
  root.innerHTML = `<div class="dk-st"><img class="dk-bg" alt="" src="${T.bg}">
<div class="dk-clk"><b></b><span></span></div>
<div class="dk-slv"><div class="dk-stack">${[5, 4, 3, 2, 1].map((i) => `<i style="left:${22 + i * 17}px;top:${i % 2 ? 6 : 14}px"><u style="opacity:${(0.18 + i * 0.1).toFixed(2)}"></u></i>`).join('')}<div class="dk-fr"><img alt="" src="${T.blank}"></div><img class="dk-stand" alt="" src="${T.stand}"></div></div>
<div class="dk-scene"><div class="dk-table"><img class="dk-sh" alt="" src="${T.shadow}"><div class="dk-body">
<img class="tp" alt="" src="${T.top}"><img class="fr" alt="" src="${T.front}"><img class="sr" alt="" src="${T.side}"><img class="sl" alt="" src="${T.side}">
<img class="dk-plt" alt="" src="${T.platter}"><div class="dk-rec"><img alt="" src="${T.vinyl}"><i></i></div><img class="dk-shn" alt="" src="${T.sheen}"><i class="dk-spn"></i><img class="dk-arm" alt="" src="${T.arm}">
<div class="dk-lid"><img class="lt" alt="" src="${T.lidTop}"><img class="lf" alt="" src="${T.lidFront}"><img class="ll" alt="" src="${T.lidSide}"><img class="lr" alt="" src="${T.lidSide}"></div></div></div></div>
<div class="dk-ui"><div class="dk-disp"><small></small><b></b><span></span><em></em><u><i></i></u></div>
<div class="dk-row"><div class="dk-tr"><button class="dk-b" data-act="jbCtl" data-k="prev" aria-label="Forrige">${IC.prev}</button><button class="dk-b main" data-act="jbCtl" data-k="play" aria-label="Afspil/pause"></button><button class="dk-b" data-act="jbCtl" data-k="next" aria-label="Næste">${IC.next}</button></div>
<div class="dk-vol"><button data-act="jbCtl" data-k="vdn" aria-label="Lavere">−</button><i>${'<s></s>'.repeat(16)}</i><button data-act="jbCtl" data-k="vup" aria-label="Højere">+</button><b></b></div></div>
<div class="dk-chips"></div></div>
<div class="dk-q"><div class="dk-qh"><b></b><button data-act="dkOpen" data-k="" aria-label="Luk">${IC.x}</button></div><div class="dk-ql"></div></div>
<div class="dk-col"><div class="dk-ch"><small>LP-samling</small><span></span><button data-act="dkOpen" data-k="" aria-label="Luk">${IC.x}</button></div><div class="dk-cf"></div><div class="dk-cn"><small></small><b></b></div>
<div class="dk-cb"><button data-dkc="-1" aria-label="Forrige">${IC.l}</button><button class="go" data-act="jbPlay" data-i="0">Spil</button><button data-dkc="1" aria-label="Næste">${IC.r}</button></div><div class="dk-cm"></div></div>
</div>`;
  host.appendChild(root);
  const $ = (s) => root.querySelector(s); const memo = {}; const set = (k, v, fn) => { if (memo[k] === v) return; memo[k] = v; fn(v); };
  const url = (u) => (u ? `url("${String(u).replace(/["\\\n]/g, '')}")` : '');
  let key = null, swapT = [], ci = 0, items = [], dead = false, dragging = false;
  const showArt = (img) => { $('.dk-rec i').style.backgroundImage = url(img); const f = $('.dk-fr'); f.querySelector('img').src = img || T.blank; f.classList.remove('chg'); void f.offsetWidth; f.classList.add('chg'); };
  /* LP-samlingen: forreste omslag i midten, naboerne drejet væk */
  const flow = () => { const box = $('.dk-cf'); const n = items.length; ci = Math.max(0, Math.min(n - 1, ci));
    set('cfk', items.map((x) => x.name + '|' + (x.img || '')).join('\n'), () => { box.innerHTML = items.map((x, i) => `<button data-dkci="${i}" style="${x.img ? 'background-image:' + esc(url(x.img)) : ''}">${x.img ? '' : esc(x.name)}<u></u></button>`).join(''); memo.cfp = null; });
    set('cfp', ci + '/' + n, () => { [...box.children].forEach((b, i) => { const k = i - ci, a = Math.abs(k); b.style.display = a > 3 ? 'none' : ''; if (a > 3) return;
      b.style.transform = k === 0 ? 'translateZ(0)' : `translateX(${Math.sign(k) * (250 + (a - 1) * 150)}px) translateZ(${-220 - (a - 1) * 90}px) rotateY(${-Math.sign(k) * 58}deg)`; b.style.zIndex = String(10 - a); b.style.opacity = a > 2 ? '0' : '1'; b.querySelector('u').style.opacity = k === 0 ? '0' : String(Math.min(0.62, 0.3 + a * 0.14)); });
      const x = items[ci]; $('.dk-cn small').textContent = x ? (x.sub || '') : ''; $('.dk-cn b').textContent = x ? x.name : ''; $('.dk-ch span').textContent = n ? String(ci + 1).padStart(2, '0') + ' / ' + n : ''; $('.dk-cb .go').dataset.i = String(ci); $('.dk-cb').style.display = n ? '' : 'none'; }); };
  const onClick = (e) => { const c = e.target.closest('[data-dkc]'); if (c) { ci += +c.dataset.dkc; flow(); return; } const b = e.target.closest('[data-dkci]'); if (b && +b.dataset.dkci !== ci) { e.stopPropagation(); ci = +b.dataset.dkci; flow(); } else if (b) { e.stopPropagation(); $('.dk-cb .go').click(); } };
  root.addEventListener('click', onClick, true);
  { /* bladr med fingeren */ let x0 = null; const box = $('.dk-cf'); box.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); box.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) { ci += dx < 0 ? 1 : -1; flow(); } }); }
  /* Køen: hold i prikkerne og træk et nummer op eller ned */
  { const list = $('.dk-ql'); const RH = 64; let d = null;
    list.addEventListener('pointerdown', (e) => { const h = e.target.closest('.dk-qr>i'); if (!h) return; const row = h.parentElement; const rows = [...list.querySelectorAll('.dk-qr')]; const from = rows.indexOf(row); if (from < 1) return; e.preventDefault();
      d = { row, rows, from, to: from, y0: e.clientY, sc: root.querySelector('.dk-st').getBoundingClientRect().width / 1080 || 1 }; dragging = true; row.classList.add('drag'); try { h.setPointerCapture(e.pointerId); } catch (_) { /* intet */ } });
    list.addEventListener('pointermove', (e) => { if (!d) return; const dy = (e.clientY - d.y0) / d.sc; d.to = Math.max(1, Math.min(d.rows.length - 1, d.from + Math.round(dy / RH))); d.row.style.transform = `translateY(${dy}px)`;
      d.rows.forEach((r, i) => { if (r === d.row) return; r.style.transform = d.to > d.from && i > d.from && i <= d.to ? `translateY(${-RH}px)` : d.to < d.from && i < d.from && i >= d.to ? `translateY(${RH}px)` : ''; }); });
    const end = () => { if (!d) return; const { rows, from, to, row } = d; d = null; dragging = false; rows.forEach((r) => { r.style.transform = ''; }); row.classList.remove('drag');
      if (to !== from && api.move) { const n = +row.dataset.n; const ref = rows[to > from ? to + 1 : to]; api.move(n, ref ? +ref.dataset.n : +rows[rows.length - 1].dataset.n + 1); } };
    list.addEventListener('pointerup', end); list.addEventListener('pointercancel', end); }
  return {
    root,
    update(st) {
      if (dead) return; root.classList.toggle('play', !!st.playing);
      /* nyt nummer: låget op, ny plade og nyt omslag, låget ned igen */
      if (key !== st.key || memo.img0 !== st.image) { const first = key === null; const same = key === st.key; key = st.key; memo.img0 = st.image; swapT.forEach(clearTimeout); swapT = [];
        if (first || same) showArt(st.image); else { root.classList.add('swap'); swapT = [setTimeout(() => showArt(st.image), 900), setTimeout(() => { root.classList.remove('swap'); memo.open = null; }, 2100)]; } }
      set('open', (root.classList.contains('swap') || !st.playing) ? '1' : '', (v) => root.classList.toggle('open', !!v));
      { const a = !st.playing || root.classList.contains('swap') ? 0 : ARM_OUT + (st.dur ? Math.min(1, st.pos / st.dur) : 0.35) * (ARM_IN - ARM_OUT); set('arm', a.toFixed(1), (v) => $('.dk-arm').style.setProperty('--arm', v + 'deg')); }
      set('rack', JSON.stringify(st.rack || []), () => { const r = st.rack || []; [...root.querySelectorAll('.dk-stack>i')].forEach((el, i) => { el.style.backgroundImage = url(r[i % Math.max(1, r.length)] || ''); }); });
      set('clk', st.time, (v) => { $('.dk-clk b').textContent = v; }); set('date', st.date, (v) => { $('.dk-clk span').textContent = v; });
      set('grp', st.group || '', (v) => { $('.dk-disp small').textContent = v ? 'Afspiller · ' + v : 'Afspiller'; });
      set('ti', st.title + '|' + st.artist, () => { $('.dk-disp b').textContent = st.title || st.artist || ''; $('.dk-disp span').textContent = st.title ? st.artist : ''; });
      set('tm', st.dur ? mmss(st.pos) + ' / ' + mmss(st.dur) : '', (v) => { $('.dk-disp em').textContent = v; });
      set('bar', st.dur ? (Math.min(1, st.pos / st.dur) * 100).toFixed(1) : '0', (v) => { $('.dk-disp u i').style.width = v + '%'; });
      set('pp', st.playing ? 'pause' : 'play', (v) => { $('.dk-b.main').innerHTML = IC[v]; });
      set('vol', st.volume == null ? '' : String(st.volume), (v) => { $('.dk-vol b').textContent = v === '' ? '–' : v; const n = Math.round((+v || 0) / 100 * 16); [...root.querySelectorAll('.dk-vol i s')].forEach((s, i) => s.classList.toggle('on', i < n)); });
      set('chips', [st.open, st.disco, st.canDisco, st.hub].join('|'), () => { $('.dk-chips').innerHTML = `<button class="${st.open === 'q' ? 'on' : ''}" data-act="dkOpen" data-k="q">Kø</button><button data-act="dkOpen" data-k="col">LP-samling</button><button data-act="jbCtl" data-k="open">Sonos</button>${st.canDisco ? `<button class="${st.disco ? 'on' : ''}" data-act="jbDisco" data-disco>Festlys</button>` : ''}<button data-act="jbSkin">Udseende</button><button data-act="dkPics">Billeder</button>`; });
      root.dataset.open = st.open || '';
      if (st.open === 'q' && !dragging) { set('qh', String(st.total || st.items.length), (v) => { $('.dk-qh b').textContent = 'Kø · ' + v; });
        set('ql', JSON.stringify(st.items.map((x) => [x.n, x.name, x.sub, x.on])) + '|' + (st.msg || ''), () => { $('.dk-ql').innerHTML = st.items.length ? st.items.map((x, i) => `<div class="dk-qr${x.on ? ' on' : ''}" data-n="${x.n}"><em>${String(x.n).padStart(2, '0')}</em><button class="t" data-act="jbPlay" data-i="${i}"><b>${esc(x.name)}</b><span>${esc(x.sub || '')}</span></button><i aria-label="Flyt">${IC.grip}</i></div>`).join('') : `<div class="dk-qm">${esc(st.msg || '')}</div>`; }); }
      if (st.open === 'col') { items = st.items; $('.dk-cm').textContent = items.length ? '' : (st.msg || ''); flow(); } else { memo.cfp = null; }
    },
    destroy() { dead = true; swapT.forEach(clearTimeout); root.removeEventListener('click', onClick, true); root.remove(); },
  };
}

/* Prints by MK — Polaroid & Photo Strip builders, photo storage and upload.
   Prices live in PRICES below. Photos are kept in the customer's browser (IndexedDB)
   until they send the order; then they're uploaded to Google Drive (see apps-script/). */
(() => {
const MK = window.MK; if (!MK) return;
const { $, esc, fmt, CONFIG } = MK;

/* ================= PRICES ================= */
const PRICES = {
  polaroid: { classic: { Mini: 4, Classic: 8, Wide: 10 }, pinterest: { Mini: 6, Classic: 10, Wide: 12 } },   // per print
  strips: { classic: [[5, 129], [10, 229], [20, 399], [30, 549]], pinterest: [[5, 169], [10, 299], [20, 549], [30, 799]] } // [strips, price]
};
/* price for any strip quantity: per-strip rate of the biggest pack that fits, never more than the next pack up */
function stripPrice(type, n) {
  const T = PRICES.strips[type]; if (n < T[0][0]) return null;
  let i = 0; while (i + 1 < T.length && T[i + 1][0] <= n) i++;
  const [pn, pp] = T[i]; let p = Math.round(pp / pn * n);
  if (i + 1 < T.length) p = Math.min(p, T[i + 1][1]);
  return p;
}

/* ================= styles ================= */
document.head.insertAdjacentHTML('beforeend', `<style>
.st-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:clamp(24px,4vw,56px);align-items:start}
.st-vis{position:sticky;top:110px;display:grid;gap:14px}
.st-stage{background:#fff;border-radius:24px;padding:12px;box-shadow:0 8px 0 var(--navy)}
.st-stage canvas{width:100%;aspect-ratio:4/3;display:block;border-radius:16px;background:#F7F0DE}
.st-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 4px 2px;font-weight:600;font-size:14px}
.st-nav button{width:44px;height:44px;border-radius:12px;border:2px solid var(--line);background:#fff;font:700 20px Poppins,sans-serif;color:var(--navy);cursor:pointer}
.st-nav button:disabled{opacity:.35;cursor:default}
.st-mini{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px}
.st-mini canvas{flex:none;height:96px;width:auto;border-radius:6px;cursor:pointer;outline:3px solid transparent}
.st-mini canvas.on{outline-color:var(--pink)}
.st-form h1{font-size:clamp(36px,5vw,52px);font-weight:800;font-style:italic;letter-spacing:-1px;margin-bottom:12px}
.st-form .d{font-size:17px;color:var(--ink2);margin:0 0 20px}
.swatches{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.sw{position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:600;cursor:pointer;min-width:52px}
.sw input{position:absolute;opacity:0;width:1px;height:1px}
.sw i{width:40px;height:40px;border-radius:50%;border:2px solid rgba(14,42,107,.25);display:block}
.sw:has(input:checked) i{outline:3px solid var(--pink);outline-offset:2px}
.sw:has(input:focus-visible) i{outline:3px solid var(--navy);outline-offset:2px}
.sw.pick i{background:conic-gradient(#f66,#fd5,#6d6,#5cf,#86f,#f6c,#f66)}
.sw input[type=color]{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}
.looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}
.look{display:flex;flex-direction:column;gap:4px;align-items:center;background:#fff;border:2px solid var(--line);border-radius:14px;padding:8px 6px;cursor:pointer;font:600 13px Poppins,sans-serif;color:var(--navy);text-align:center}
.look canvas{width:100%;height:auto;aspect-ratio:1;display:block;border-radius:8px}
.look[aria-pressed=true]{border-color:var(--pink);background:#FFF5F9}
.qrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.qchip{min-height:48px;padding:8px 16px;border-radius:14px;border:2px solid var(--line);background:#fff;font:700 15px Poppins,sans-serif;color:var(--navy);cursor:pointer;display:flex;flex-direction:column;align-items:center;line-height:1.15}
.qchip small{font-weight:600;font-size:12px;color:var(--ink2)}
.qchip[aria-pressed=true]{border-color:var(--pink);background:#FFF5F9}
.qcustom{display:flex;align-items:center;gap:8px;font-weight:600;font-size:15px}
.qcustom input{width:110px}
.qnote{margin:10px 0 0;font-size:14px;color:var(--ink2)}.qnote b{color:var(--navy)}
.drop{display:grid;gap:12px;background:#FBF6EA;border:2px dashed var(--line);border-radius:18px;padding:14px}
.drop.over{border-color:var(--pink);background:#FFF5F9}
.drop label.up{display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;border-radius:14px;background:var(--navy);color:#fff;font-weight:700;cursor:pointer;text-align:center;padding:8px 14px}
.drop input[type=file]{position:absolute;width:1px;height:1px;opacity:0}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px}
.pgrid .ph{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:#eee}
.pgrid .ph img{width:100%;height:100%;object-fit:cover;display:block}
.pgrid .ph b{position:absolute;left:4px;top:4px;background:rgba(14,42,107,.8);color:#fff;font-size:11px;border-radius:6px;padding:0 5px}
.pgrid .ph button{position:absolute;right:3px;top:3px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(0,0,0,.65);color:#fff;font:700 15px/1 Poppins,sans-serif;cursor:pointer}
.pcount{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 12px;font-size:14px;font-weight:600}
.pcount .left{color:var(--pinkd)}.pcount .done{color:var(--green)}
.pbar{height:8px;border-radius:5px;background:#EADFC8;overflow:hidden}.pbar i{display:block;height:100%;background:var(--green);transition:width .3s}
.dtabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.dtab{min-height:44px;padding:8px 14px;border-radius:12px;border:2px solid var(--line);background:#fff;font:600 14px Poppins,sans-serif;color:var(--navy);cursor:pointer}
.dtab[aria-pressed=true]{background:var(--navy);border-color:var(--navy);color:#fff}
.dtab.add{border-style:dashed}
.dbox{border:2px solid var(--line);border-radius:20px;padding:16px 16px 4px;background:rgba(255,255,255,.5)}
.dhead{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px}.dhead b{font-size:17px}
.seg2{display:inline-flex;flex-wrap:wrap;gap:4px;background:#fff;border:1.5px solid var(--line);border-radius:12px;padding:3px}
.seg2 button{font:600 14px Poppins,sans-serif;color:var(--navy);background:none;border:0;border-radius:9px;padding:8px 14px;min-height:42px;cursor:pointer}
.seg2 button[aria-pressed=true]{background:var(--navy);color:#fff}
.row2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px}
.fl{display:grid;gap:6px;font-weight:600;font-size:15px}
#v-studio:not([hidden]) ~ * .bbar{display:none}
.editbar{background:#FFF4D1;border:2px solid #F0D27A;border-radius:12px;padding:8px 12px;margin:0 0 12px;font-size:14px;font-weight:600;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;color:var(--navy)}.editbar button{font:700 14px Poppins,sans-serif;background:#fff;border:1.5px solid var(--line);border-radius:10px;padding:6px 12px;min-height:40px;cursor:pointer;color:var(--navy)}
.sbar{display:none}
@media(max-width:860px){.st-wrap{grid-template-columns:minmax(0,1fr)}.st-vis{position:static}
 .sbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:15;background:#fff;box-shadow:0 -6px 20px rgba(0,0,0,.15);padding:10px 16px;align-items:center;justify-content:space-between;gap:12px;color:var(--navy);font-size:15px}
 .sbar b{font-size:22px}#v-studio .band{padding-bottom:110px}#v-studio[hidden] .sbar{display:none}}
@media(max-width:600px){.looks{grid-template-columns:repeat(4,minmax(0,1fr))}.look{font-size:11px;padding:6px 4px}.st-mini canvas{height:80px}}
</style>`);

/* ================= photo store ================= */
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => { try { const r = indexedDB.open('mk-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  return dbp;
}
const idb = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction('p', mode), st = t.objectStore('p'); let out; const r = fn(st); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }));
const MEM = {};               // fallback when IndexedDB is unavailable
const put = (k, v) => idb('readwrite', s => s.put(v, k)).catch(() => { MEM[k] = v; });
const get = k => idb('readonly', s => s.get(k)).then(v => v || MEM[k]).catch(() => MEM[k]);
const del = k => idb('readwrite', s => s.delete(k)).catch(() => { delete MEM[k]; });

const REC = {};               // id -> {id, url, w, h, img}
let BAGS = {};                // bagId -> [ids]
try { BAGS = JSON.parse(localStorage.getItem('mk-bags') || '{}'); } catch (e) {}
const saveBags = () => { try { localStorage.setItem('mk-bags', JSON.stringify(BAGS)); } catch (e) {} };
const bag = id => (BAGS[id] = BAGS[id] || []);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

async function rec(id) {
  if (REC[id]) return REC[id];
  const v = await get(id); if (!v) return null;
  const r = { id, url: URL.createObjectURL(v.blob), w: v.w, h: v.h, name: v.name };
  REC[id] = r; return r;
}
function img(r) {
  if (r.img) return r.img.complete && r.img.naturalWidth ? Promise.resolve(r.img) : new Promise(res => r.img.addEventListener('load', () => res(r.img), { once: true }));
  r.img = new Image(); r.img.src = r.url;
  return new Promise(res => { r.img.onload = () => res(r.img); r.img.onerror = () => res(null); });
}
function shrink(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const M = 2000, s = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s), c = document.createElement('canvas');
      c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(u);
      c.toBlob(b => b ? res({ blob: b, w, h, name: file.name }) : rej(new Error('encode')), 'image/jpeg', .88);
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Could not read ' + file.name)); };
    im.src = u;
  });
}
async function addFiles(bagId, files, onEach) {
  const bad = [];
  for (const f of files) {
    if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)) { bad.push(f.name); continue; }
    try {
      const v = await shrink(f), id = 'ph-' + uid();
      await put(id, v); REC[id] = { id, url: URL.createObjectURL(v.blob), w: v.w, h: v.h, name: v.name };
      bag(bagId).push(id); saveBags(); onEach && onEach();
    } catch (e) { bad.push(f.name); }
  }
  return bad;
}
function removePhoto(bagId, i) { const id = bag(bagId).splice(i, 1)[0]; saveBags(); if (id && !editOwns(id)) { del(id); delete REC[id]; } }

/* ================= image filters ================= */
const FILTERS = ['None', 'Vintage', 'Film', 'Grain', 'Warm', 'Cool', 'Faded', 'B&W'];
function applyFilter(c, w, h, f) {
  if (!f || f === 'None') return;
  const d = c.getImageData(0, 0, w, h), a = d.data; let sd = 1234567;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647 - .5;
  for (let i = 0; i < a.length; i += 4) {
    let r = a[i], g = a[i + 1], b = a[i + 2]; const l = .299 * r + .587 * g + .114 * b;
    switch (f) {
      case 'B&W': r = g = b = (l - 128) * 1.08 + 128; break;
      case 'Vintage': r = .55 * (l * 1.07 + 22) + .45 * r; g = .55 * (l * .94 + 12) + .45 * g; b = .55 * (l * .74) + .45 * b; r = r * .86 + 30; g = g * .86 + 26; b = b * .86 + 22; break;
      case 'Film': r = (r - 128) * 1.12 + 128 + (l > 140 ? 8 : -4); g = (g - 128) * 1.08 + 128 + 2; b = (b - 128) * 1.05 + 128 + (l < 110 ? 12 : -6); { const n = rnd() * 22; r += n; g += n; b += n; } break;
      case 'Grain': { const n = rnd() * 40; r += n; g += n; b += n; } break;
      case 'Warm': r = r * 1.08 + 8; g = g * 1.02 + 2; b = b * .86; break;
      case 'Cool': r = r * .9; g = g * 1.0 + 2; b = b * 1.08 + 10; break;
      case 'Faded': r = (r * .7 + l * .3) * .8 + 42; g = (g * .7 + l * .3) * .8 + 40; b = (b * .7 + l * .3) * .8 + 46; break;
    }
    a[i] = r; a[i + 1] = g; a[i + 2] = b;
  }
  c.putImageData(d, 0, 0);
  if (f === 'Vintage' || f === 'Film') { const gr = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,20,0,.35)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }
}
const FC = new Map();
function filtered(im, key, w, h, f) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const k = key + '|' + w + 'x' + h + '|' + f; if (FC.has(k)) return FC.get(k);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s;
  x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
  applyFilter(x, w, h, f);
  if (FC.size > 400) FC.delete(FC.keys().next().value);
  FC.set(k, c); return c;
}

/* ================= shared drawing ================= */
const BGS = { White: '#FFFFFF', Black: '#1B1B1F', Pink: '#F7C6D4', Blue: '#BFD8F2', Lavender: '#D9CCF0', Beige: '#EADBC2', Vintage: '#EFE3C8' };
const FONTS = { Handwritten: '600 1em Caveat, cursive', Typewriter: '1em "Special Elite", monospace', Bold: '800 1em Poppins, sans-serif', Serif: 'italic 700 1em "Playfair Display", serif' };
const FONTSCALE = { Handwritten: 1.35, Typewriter: 1, Bold: .95, Serif: 1.05 };
function lum(hex) { const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; }
const inkOn = bg => lum(bg) > .55 ? '#2B2F45' : '#FFFFFF';
function font(style, px) { return FONTS[style].replace('1em', Math.round(px * FONTSCALE[style]) + 'px'); }
function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
function heart(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r * .3); c.bezierCurveTo(x, y, x - r, y, x - r, y + r * .35); c.bezierCurveTo(x - r, y + r * .8, x, y + r * 1.05, x, y + r * 1.3); c.bezierCurveTo(x, y + r * 1.05, x + r, y + r * .8, x + r, y + r * .35); c.bezierCurveTo(x + r, y, x, y, x, y + r * .3); c.fill(); }
function star(c, x, y, r) { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
function fitText(c, t, style, px, maxW) { let p = px; c.font = font(style, p); while (p > 8 && c.measureText(t).width > maxW) { p -= 1; c.font = font(style, p); } return p; }
function sampleImgs() { return [1, 2, 3, 4, 5, 6].map(n => { const r = { id: 'sample' + n, url: 'photos/samples/' + n + '.jpg' }; return r; }); }
const SAMPLES = sampleImgs();

function drawPhoto(c, r, x, y, w, h, f, onload) {
  if (!r) { c.fillStyle = '#E9E3D6'; c.fillRect(x, y, w, h); c.fillStyle = '#B9AE97'; c.font = `600 ${Math.max(10, Math.min(w, h) * .2)}px Poppins,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+', x + w / 2, y + h / 2); return; }
  if (r.img && r.img.complete && r.img.naturalWidth) { c.drawImage(filtered(r.img, r.id, w, h, f), x, y, w, h); return; }
  c.fillStyle = '#E9E3D6'; c.fillRect(x, y, w, h); img(r).then(() => onload && onload());
}
/* decorations shared by polaroids and strips: box = card rect, holes = photo rects */
function decorate(c, t, box, holes, bg, k, seed) {
  const [X, Y, W, H] = box; let sd = seed || 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const acc = lum(bg) > .55 ? ['#E8508A', '#F5C230', '#5BC0EB', '#0E2A6B'] : ['#F5C230', '#FFFFFF', '#F7C6D4', '#5BC0EB'];
  const inBorder = (px, py) => !holes.some(([hx, hy, hw, hh]) => px > hx - 4 * k && px < hx + hw + 4 * k && py > hy - 4 * k && py < hy + hh + 4 * k);
  const scatter = (n, fn) => { let tries = 0, done = 0; while (done < n && tries < n * 30) { tries++; const px = X + R() * W, py = Y + R() * H; if (inBorder(px, py)) { fn(px, py, done); done++; } } };
  if (t === 'Coloured frame') { c.strokeStyle = acc[0]; c.lineWidth = 3.5 * k; holes.forEach(([hx, hy, hw, hh]) => c.strokeRect(hx - 5 * k, hy - 5 * k, hw + 10 * k, hh + 10 * k)); }
  if (t === 'Hearts') { scatter(Math.round(10 + W * H / (2500 * k * k) * .02), (px, py, i) => { c.fillStyle = acc[i % 3]; heart(c, px, py - 4 * k, (3 + R() * 3) * k); }); }
  if (t === 'Stars') { scatter(Math.round(10 + W * H / (2500 * k * k) * .02), (px, py, i) => { c.fillStyle = acc[(i + 1) % 3]; star(c, px, py, (3 + R() * 3.5) * k); }); }
  if (t === 'Confetti') { scatter(Math.round(18 + W * H / (2500 * k * k) * .03), (px, py, i) => { c.fillStyle = acc[i % 4]; c.save(); c.translate(px, py); c.rotate(R() * 3); c.fillRect(-1.2 * k, -3 * k, 2.4 * k, 6 * k); c.restore(); }); }
  if (t === 'Washi tape') { [[X + W * .18, Y + 2 * k, -14], [X + W * .82, Y + 2 * k, 12]].forEach(([tx, ty, a], i) => { c.save(); c.translate(tx, ty); c.rotate(a * Math.PI / 180); c.globalAlpha = .78; c.fillStyle = i ? '#F5C230' : '#F7A8C2'; c.fillRect(-W * .16, -5 * k, W * .32, 11 * k); c.globalAlpha = .35; c.fillStyle = '#fff'; for (let s = -W * .16; s < W * .16; s += 6 * k) c.fillRect(s, -5 * k, 2 * k, 11 * k); c.restore(); }); }
  if (t === 'Film') { c.fillStyle = '#141414'; const bw = Math.max(6 * k, W * .07); c.fillRect(X, Y, bw, H); c.fillRect(X + W - bw, Y, bw, H); c.fillStyle = bg === '#141414' ? '#333' : '#F3EAD3'; for (let py = Y + 4 * k; py < Y + H - 4 * k; py += 9 * k) { rr(c, X + bw * .3, py, bw * .4, 5 * k, 1.5 * k); c.fill(); rr(c, X + W - bw * .7, py, bw * .4, 5 * k, 1.5 * k); c.fill(); } }
  if (t === 'Date stamp') { const d = new Date(), s = "'" + String(d.getFullYear()).slice(2) + ' ' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + String(d.getDate()).padStart(2, '0'); holes.forEach(([hx, hy, hw, hh]) => { const px = Math.max(7, hh * .09); c.font = `700 ${px}px "Courier New", monospace`; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = 'rgba(255,140,40,.95)'; c.shadowColor = 'rgba(255,90,0,.8)'; c.shadowBlur = px * .4; c.fillText(s, hx + hw - px * .6, hy + hh - px * .6); c.shadowBlur = 0; }); }
  if (t === 'Scrapbook') { c.strokeStyle = '#9AA0AA'; c.lineWidth = 2.4 * k; c.beginPath(); const cx = X + W * .78, cy = Y - 2 * k; c.moveTo(cx, cy + 22 * k); c.lineTo(cx, cy + 2 * k); c.arc(cx + 4 * k, cy + 2 * k, 4 * k, Math.PI, 0); c.lineTo(cx + 8 * k, cy + 18 * k); c.arc(cx + 5 * k, cy + 18 * k, 3 * k, 0, Math.PI); c.lineTo(cx + 2 * k, cy + 6 * k); c.stroke();
    c.fillStyle = acc[1]; star(c, X + W * .12, Y + H - 9 * k, 4 * k); c.fillStyle = acc[0]; heart(c, X + W * .88, Y + H - 13 * k, 3.5 * k); }
}
function gloss(c, x, y, w, h) { const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.22)'); g.addColorStop(.58, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
function vintageTexture(c, x, y, w, h) { let sd = 99; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; c.fillStyle = 'rgba(150,110,60,.10)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(x + R() * w, y + R() * h, 1 + R() * Math.min(w, h) * .03, 0, 7); c.fill(); } }

const sched = fn => { if (fn._p) return; fn._p = requestAnimationFrame(() => { fn._p = 0; fn(); }); };
/* ================= POLAROIDS ================= */
const POL = { // inches: card w,h ; photo w,h ; side border
  Mini: { cw: 2.1, ch: 3.4, pw: 1.8, ph: 2.45 }, Classic: { cw: 3.5, ch: 4.2, pw: 3.1, ph: 3.1 }, Wide: { cw: 4.2, ch: 3.4, pw: 3.85, ph: 2.45 }
};
const POL_TPL = ['Classic', 'Coloured frame', 'Washi tape', 'Film', 'Hearts', 'Stars', 'Date stamp', 'Scrapbook'];
function polDraw(c, x, y, k, S, r, redraw, seed) {         // k = px per inch
  const D = POL[S.size], W = D.cw * k, H = D.ch * k, side = (D.cw - D.pw) / 2 * k, top = side;
  const P = S.type === 'pinterest', bg = P ? bgOf(S) : '#FFFFFF', f = P ? S.filter : (S.print === 'Black & white' ? 'B&W' : 'None');
  c.save(); c.shadowColor = 'rgba(30,20,10,.28)'; c.shadowBlur = k * .12; c.shadowOffsetY = k * .05; c.fillStyle = bg; c.fillRect(x, y, W, H); c.restore();
  if (P && S.bg === 'Vintage') vintageTexture(c, x, y, W, H);
  const px = x + side, py = y + top, pw = D.pw * k, ph = D.ph * k;
  drawPhoto(c, r, px, py, pw, ph, f, redraw);
  if (P) { decorate(c, S.template, [x, y, W, H], [[px, py, pw, ph]], bg, k / 40, seed); }
  if (P && S.text.trim()) {
    const t = S.text.trim(), sz = k * .22, area = S.place === 'Bottom border';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const p = fitText(c, t, S.font, sz, pw * .92); c.font = font(S.font, p);
    if (area) { c.fillStyle = inkOn(bg); c.fillText(t, x + W / 2, py + ph + (H - (py - y) - ph) / 2); }
    else { const ty = S.place === 'Top of photo' ? py + ph * .12 : py + ph * .88; c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = p * .3; c.fillText(t, x + W / 2, ty); c.shadowBlur = 0; }
  }
  return [W, H];
}
const bgOf = S => S.bg === 'Custom' ? (S.bgCustom || '#FFD1DC') : BGS[S.bg];

const PDEF = { type: 'classic', size: 'Classic', print: 'Colour', bg: 'White', bgCustom: '#FFD1DC', template: 'Classic', filter: 'None', text: '', place: 'Bottom border', font: 'Handwritten', qty: 20, fill: false, notes: '' };
let PS; try { PS = Object.assign({}, PDEF, JSON.parse(localStorage.getItem('mk-pol') || '{}')); } catch (e) { PS = Object.assign({}, PDEF); }
const savePS = () => { try { localStorage.setItem('mk-pol', JSON.stringify(PS)); } catch (e) {} };
let pView = 0, pTheme = null;

function polPrice(S) { return PRICES.polaroid[S.type][S.size] * S.qty; }
function polName(S) { return S.type === 'pinterest' ? 'Pinterest Polaroids' : 'Classic Polaroids'; }
function polLines(S, n) {
  const L = [`Size: ${S.size} (₹${PRICES.polaroid[S.type][S.size]} per print)`, `Quantity: ${S.qty} prints` + (S.qty > 30 ? ` (pack of 30 + ${S.qty - 30} extra)` : '')];
  if (S.type === 'classic') L.push('Print: ' + S.print);
  else { L.push('Background: ' + (S.bg === 'Custom' ? 'Custom ' + S.bgCustom : S.bg), 'Template: ' + S.template, 'Filter: ' + S.filter); if (S.text.trim()) L.push(`Text: “${S.text.trim()}” (${S.place.toLowerCase()}, ${S.font.toLowerCase()})`); }
  L.push(photoLine(n, S.qty, S.fill));
  if (S.notes.trim()) L.push('Instructions: ' + S.notes.trim());
  return L;
}
function photoLine(n, need, fill) {
  if (!n) return `Photos: ${need} needed (sending on WhatsApp)`;
  if (n >= need) return `Photos: ${need} added`;
  return `Photos: ${n} of ${need} added` + (fill ? ', repeat them to fill the rest' : ', rest on WhatsApp');
}
function polSpec(S, n) {
  const o = { Product: 'Polaroids', Type: S.type === 'pinterest' ? 'Pinterest-themed' : 'Classic', Size: S.size, Quantity: S.qty, Photos: n + ' of ' + S.qty + (S.fill && n < S.qty ? ' (repeat to fill)' : '') };
  if (S.type === 'classic') o.Print = S.print;
  else Object.assign(o, { Background: S.bg === 'Custom' ? S.bgCustom : S.bg, Template: S.template, Filter: S.filter, Text: S.text.trim(), 'Text placement': S.text.trim() ? S.place : '', 'Text style': S.text.trim() ? S.font : '' });
  o.Instructions = S.notes.trim(); return o;
}

function polView(el, theme) {
  pTheme = theme && MK.occById[theme] ? MK.occById[theme] : null;
  el.innerHTML = `<section class="band"><div class="wrap">
  <a class="back" href="${pTheme ? '#' + pTheme.id : '#diy'}">← ${pTheme ? esc(pTheme.name) : 'Personalised Prints'}</a>
  <div class="st-wrap">
   <div class="st-vis"><div class="st-stage"><canvas id="pcv" width="900" height="675" role="img" aria-label="Preview of your polaroid"></canvas>
     <div class="st-nav"><button type="button" id="pprev" aria-label="Previous photo">‹</button><span id="pnavl"></span><button type="button" id="pnext" aria-label="Next photo">›</button></div>
     <div class="st-mini" id="pmini"></div></div></div>
   <div class="st-form"><span class="tag">${pTheme ? esc(pTheme.name) + ' · ' : ''}Personalised Prints</span><h1>Polaroids</h1>
    <p class="d">Design your own polaroids: pick a style and size, add your photos, and order any quantity. The preview updates as you go.</p>
    <div id="psteps"></div><div class="sum" id="psum"></div></div>
  </div></div></section>
  <div class="sbar"><span>Total <b id="pbt"></b></span><button class="btn y" type="button" id="pba">Add to cart</button></div>`;
  $('pprev').onclick = () => { pView--; polDrawAll(); }; $('pnext').onclick = () => { pView++; polDrawAll(); };
  $('pba').onclick = polAdd;
  polSteps(); polUpdate();
  if (document.fonts) document.fonts.load('40px Caveat').then(() => document.fonts.load('40px "Special Elite"')).then(() => document.fonts.load('italic 700 40px "Playfair Display"')).then(() => polDrawAll()).catch(() => {});
}
function seg(name, val, opts) { return `<div class="seg2" data-seg="${name}">${opts.map(o => `<button type="button" data-v="${esc(o)}" aria-pressed="${o === val}">${esc(o)}</button>`).join('')}</div>`; }
function step(n, label, body, note) { return `<fieldset class="bstep"><legend><span class="num">${n}</span>${label}</legend>${note ? `<p class="small" style="margin-bottom:10px">${note}</p>` : ''}${body}</fieldset>`; }
function swatches(name, S) {
  return `<div class="swatches" data-sw="${name}">${Object.entries(BGS).map(([k, v]) => `<label class="sw"><input type="radio" name="${name}" value="${k}"${S.bg === k ? ' checked' : ''}><i style="background:${v}"></i>${k}</label>`).join('')}
   <label class="sw pick"><input type="radio" name="${name}" value="Custom"${S.bg === 'Custom' ? ' checked' : ''}><i style="${S.bg === 'Custom' ? 'background:' + S.bgCustom : ''}"></i>Custom<input type="color" value="${S.bgCustom}" aria-label="Pick a custom colour" data-color="${name}"></label></div>`;
}
function qtyBox(val, packs, priceOf, min) {
  return `<div class="qrow">${packs.map(n => `<button type="button" class="qchip" data-q="${n}" aria-pressed="${val === n}">${n}<small>₹${fmt(priceOf(n))}</small></button>`).join('')}
   <label class="qcustom">or any number <input type="number" inputmode="numeric" min="${min}" max="500" value="${val}" data-qin aria-label="Custom quantity"></label></div>`;
}
function polSteps() {
  const S = PS, P = S.type === 'pinterest', pr = PRICES.polaroid[S.type];
  let n = 0, h = '';
  h += step(++n, 'Choose your style', `<div class="opts">${[['classic', 'Classic Polaroids', 'White border, your photo as it is'], ['pinterest', 'Pinterest-themed Polaroids', 'Backgrounds, text, filters and templates']].map(([v, t, sub]) => `<label class="opt"><input type="radio" name="ptype" value="${v}"${S.type === v ? ' checked' : ''}><span><b>${t}</b><small>${sub}</small></span><em>from ₹${PRICES.polaroid[v].Mini}</em></label>`).join('')}</div>`);
  h += step(++n, 'Size', `<div class="opts">${Object.keys(pr).map(v => `<label class="opt"><input type="radio" name="psize" value="${v}"${S.size === v ? ' checked' : ''}><span><b>${v}</b><small>${{ Mini: '2.1 × 3.4 in', Classic: '3.5 × 4.2 in', Wide: '4.2 × 3.4 in' }[v]}</small></span><em>₹${pr[v]}/print</em></label>`).join('')}</div>`);
  if (!P) h += step(++n, 'Print', seg('print', S.print, ['Colour', 'Black & white']));
  else {
    h += step(++n, 'Background', swatches('pbg', S), 'The colour of your polaroid border.');
    h += step(++n, 'Template', `<div class="looks" data-looks="template">${POL_TPL.map(t => `<button type="button" class="look" data-v="${t}" aria-pressed="${S.template === t}"><canvas width="160" height="160" data-tpl="${t}"></canvas>${t}</button>`).join('')}</div>`);
    h += step(++n, 'Filter', `<div class="looks" data-looks="filter">${FILTERS.map(t => `<button type="button" class="look" data-v="${t}" aria-pressed="${S.filter === t}"><canvas width="160" height="160" data-fil="${t}"></canvas>${t}</button>`).join('')}</div>`);
    h += step(++n, 'Text <i>(optional)</i>', `<input id="ptext" maxlength="40" placeholder="${pTheme ? 'e.g. ' + esc(MK.TH[pTheme.id] ? MK.TH[pTheme.id].word.toLowerCase() : pTheme.name) : 'e.g. best day ever, Goa ’26, Riya ♥'}" value="${esc(S.text)}">
      <div class="row2" style="margin-top:12px"><div class="fl">Where${seg('place', S.place, ['Bottom border', 'Top of photo', 'Bottom of photo'])}</div><div class="fl">Style${seg('font', S.font, Object.keys(FONTS))}</div></div>`, 'Added to every polaroid in this order.');
  }
  h += step(++n, 'How many?', qtyBox(S.qty, [10, 20, 30], q => pr[S.size] * q, 1) + `<p class="qnote" id="pqn"></p>`);
  h += step(++n, 'Your photos', `<div id="ppick"></div>`, 'One photo per print. Add them all at once.');
  h += step(++n, 'Anything else? <i>(optional)</i>', `<textarea id="pnotes" maxlength="400" placeholder="e.g. Different captions for some photos, crop instructions…">${esc(S.notes)}</textarea>`);
  $('psteps').innerHTML = h;
  picker($('ppick'), 'pol', { need: S.qty, fill: true, fillVal: S.fill, onFill: v => { PS.fill = v; savePS(); polUpdate(); }, onChange: () => { polUpdate(); } });
  wirePol();
}
function wirePol() {
  const box = $('psteps');
  box.onchange = e => {
    const t = e.target;
    if (t.name === 'ptype') { PS.type = t.value; if (PS.type === 'classic') PS.filter = 'None'; }
    else if (t.name === 'psize') PS.size = t.value;
    else if (t.name === 'pbg') PS.bg = t.value;
    else if (t.dataset.qin !== undefined) { const v = Math.max(1, Math.min(500, parseInt(t.value) || 1)); t.value = v; if (v === PS.qty) return; PS.qty = v; }
    else return;
    savePS(); if (t.name === 'ptype' || t.name === 'psize') { polSteps(); } else refreshPol(); polUpdate();
  };
  box.oninput = e => {
    const t = e.target;
    if (t.id === 'ptext') { PS.text = t.value; savePS(); polUpdate(); }
    else if (t.id === 'pnotes') { PS.notes = t.value; savePS(); polUpdate(); }
    else if (t.dataset.color) { PS.bgCustom = t.value; PS.bg = 'Custom'; const r = box.querySelector('input[name=pbg][value=Custom]'); if (r) r.checked = true; t.previousElementSibling.style.background = t.value; savePS(); polUpdate(); }
    else if (t.dataset.qin !== undefined) { const v = parseInt(t.value); if (v >= 1) { PS.qty = Math.min(500, v); savePS(); refreshPol(); polUpdate(); } }
  };
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const sg = b.closest('[data-seg]'), lk = b.closest('[data-looks]');
    if (sg) { PS[sg.dataset.seg] = b.dataset.v; sg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (lk) { PS[lk.dataset.looks] = b.dataset.v; lk.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (b.dataset.q) { PS.qty = +b.dataset.q; const i = box.querySelector('[data-qin]'); if (i) i.value = PS.qty; }
    else return;
    savePS(); refreshPol(); polUpdate();
  };
}
function refreshPol() {
  $('psteps').querySelectorAll('.qchip').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === PS.qty));
  const pk = $('ppick'); if (pk && pk._set) pk._set(PS.qty);
}
function polPhotos() { return bag('pol').map(id => REC[id]).filter(Boolean); }
function polDrawAll() {
  const cv = $('pcv'); if (!cv) return;
  const S = PS, ph = polPhotos(), have = ph.length, list = have ? ph : SAMPLES;
  const total = have ? (S.fill ? Math.max(have, 1) : have) : list.length;
  pView = ((pView % total) + total) % total;
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#F7F0DE'; c.fillRect(0, 0, 900, 675); c.fillStyle = '#EFE5CC'; c.fillRect(0, 540, 900, 135);
  const D = POL[S.size], k = Math.min(560 / D.ch, 640 / D.cw) * .95, W = D.cw * k, H = D.ch * k;
  const redraw = () => sched(polDrawAll);
  // neighbours, faded
  if (total > 1) { c.save(); c.globalAlpha = .45; const k2 = k * .55; [[-1, 90], [1, 810]].forEach(([d, cx]) => { const r = list[(pView + d + total) % total]; c.save(); c.translate(cx, 338); c.rotate(d * .12); polDraw(c, -D.cw * k2 / 2, -D.ch * k2 / 2, k2, S, r, redraw, 11 + d); c.restore(); }); c.restore(); }
  c.save(); c.translate(450, 338); c.rotate(-.02); polDraw(c, -W / 2, -H / 2, k, S, list[pView], redraw, 5); c.restore();
  if (!have) { c.fillStyle = 'rgba(14,42,107,.6)'; c.font = '600 18px Poppins,sans-serif'; c.textAlign = 'center'; c.fillText('Sample photos · add yours to see them here', 450, 655); }
  $('pnavl').textContent = have ? `Photo ${pView + 1} of ${have}` : `Sample ${pView + 1} of ${list.length}`;
  $('pprev').disabled = $('pnext').disabled = total < 2;
  // mini strip of every photo
  const mini = $('pmini'); const items = have ? ph : [];
  if (mini.childElementCount !== items.length) mini.innerHTML = items.map((_, i) => `<canvas data-i="${i}" width="${Math.round(D.cw * 30)}" height="${Math.round(D.ch * 30)}"></canvas>`).join('');
  mini.querySelectorAll('canvas').forEach(m => { const i = +m.dataset.i; m.width = Math.round(D.cw * 30); m.height = Math.round(D.ch * 30); m.style.width = Math.round(96 * D.cw / D.ch) + 'px'; const x = m.getContext('2d'); x.clearRect(0, 0, m.width, m.height); polDraw(x, 0, 0, 30, S, items[i], redraw, 3); m.classList.toggle('on', i === pView); m.onclick = () => { pView = i; polDrawAll(); }; });
  // template + filter thumbnails
  const sr = have ? ph[0] : SAMPLES[0];
  document.querySelectorAll('#psteps canvas[data-tpl],#psteps canvas[data-fil]').forEach(m => {
    const x = m.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#F7F0DE'; x.fillRect(0, 0, 160, 160);
    const T = Object.assign({}, S, { size: 'Classic', text: '' }); if (m.dataset.tpl) T.template = m.dataset.tpl; else { T.filter = m.dataset.fil; T.template = 'Classic'; }
    if (m.dataset.fil) { drawPhoto(x, sr, 0, 0, 160, 160, T.filter, redraw); return; }
    const kk = 150 / 4.2; polDraw(x, (160 - 3.5 * kk) / 2, 5, kk, T, sr, redraw, 9);
  });
}
function polUpdate() {
  const S = PS, n = bag('pol').length, p = polPrice(S);
  const qn = $('pqn'); if (qn) qn.innerHTML = `<b>${S.qty} × ₹${PRICES.polaroid[S.type][S.size]} = ₹${fmt(p)}</b>` + (S.qty > 30 ? ` · pack of 30 + ${S.qty - 30} extra print${S.qty - 30 === 1 ? '' : 's'}` : '');
  $('psum').innerHTML = `<h3>Order summary</h3><ul><li>${esc(polName(S))}</li>${polLines(S, n).map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="tot"><span>Total</span><b>₹${fmt(p)}</b></div>
   ${editBar('pol')}<button class="btn y" type="button" id="padd2">${editing('pol') ? 'Save changes' : 'Add to cart'}</button><p class="small">Your photos are saved on this device and sent to us with your order.</p>`;
  $('padd2').onclick = polAdd; $('pbt').textContent = '₹' + fmt(p); $('pba').textContent = editing('pol') ? 'Save changes' : 'Add to cart'; wireCancel();
  polDrawAll();
}
function polAdd() {
  const S = PS, n = bag('pol').length;
  const it = { name: polName(S), lines: polLines(S, n), price: polPrice(S), qty: 1, pid: 'polaroids', spec: polSpec(S, n), need: S.qty, edit: { kind: 'pol', state: clone(S) } };
  attach(it, 'pol'); pView = 0;
  if (editing('pol')) { finishEdit(it); return; }
  MK.addCart(it); polSteps(); polUpdate();
}

/* ================= PHOTO STRIPS ================= */
const STRIP_TPL = ['Clean', 'Film', 'Hearts', 'Stars', 'Confetti', 'Washi tape', 'Date stamp', 'Scrapbook'];
const COLL = {
  'Classic Photobooth': { bg: 'White', template: 'Clean', filter: 'None', font: 'Bold', text: '' },
  'Vintage Film': { bg: 'Black', template: 'Film', filter: 'Vintage', font: 'Typewriter', text: '' },
  'Pink Pinterest': { bg: 'Pink', template: 'Hearts', filter: 'Warm', font: 'Handwritten', text: 'besties' },
  'Minimalist': { bg: 'Beige', template: 'Clean', filter: 'Faded', font: 'Typewriter', text: '' },
  'Birthday': { bg: 'Blue', template: 'Confetti', filter: 'None', font: 'Bold', text: 'happy birthday!' },
  'Couples': { bg: 'Lavender', template: 'Hearts', filter: 'Warm', font: 'Serif', text: 'you & me' },
  'Best Friends': { bg: 'Pink', template: 'Stars', filter: 'Film', font: 'Handwritten', text: 'best friends' },
  'Travel Diaries': { bg: 'Vintage', template: 'Date stamp', filter: 'Film', font: 'Typewriter', text: 'travel diaries' },
  'Scrapbook': { bg: 'Beige', template: 'Washi tape', filter: 'Grain', font: 'Handwritten', text: '' },
  'Custom Design': { bg: 'White', template: 'Clean', filter: 'None', font: 'Bold', text: '' }
};
const newDesign = (o = {}) => Object.assign({ id: 'd' + uid(), n: 10, layout: 4, orient: 'Vertical', finish: 'Glossy', print: 'Colour', collection: 'Classic Photobooth', bg: 'White', bgCustom: '#FFD1DC', template: 'Clean', filter: 'None', text: '', font: 'Bold', same: false, fill: false, idea: '' }, o);
const SDEF = { type: 'classic', designs: [newDesign()], cur: 0, notes: '' };
let SS; try { SS = JSON.parse(localStorage.getItem('mk-strip') || 'null') || JSON.parse(JSON.stringify(SDEF)); } catch (e) { SS = JSON.parse(JSON.stringify(SDEF)); }
if (!SS.designs || !SS.designs.length) SS = JSON.parse(JSON.stringify(SDEF));
const saveSS = () => { try { localStorage.setItem('mk-strip', JSON.stringify(SS)); } catch (e) {} };
let sPage = 0, sTheme = null;
const curD = () => SS.designs[Math.min(SS.cur, SS.designs.length - 1)];
const totalStrips = () => SS.designs.reduce((a, d) => a + d.n, 0);
const needOf = d => d.same ? d.layout : d.layout * d.n;
const sBag = d => 'strip-' + d.id;

/* strip geometry, in inches: classic 2 × 6 */
function stripDraw(c, x, y, k, d, type, photos, stripIdx, redraw, seed) {
  const V = d.orient === 'Vertical', L = d.layout, P = type === 'pinterest';
  const bg = P ? bgOf(d) : (d.print === 'Black & white' ? '#FFFFFF' : '#FFFFFF'), f = P ? d.filter : (d.print === 'Black & white' ? 'B&W' : 'None');
  const long = 6, short = 2, pad = .14, gap = .09, cap = (d.text.trim() || P) ? .62 : .3;
  const W = (V ? short : long) * k, H = (V ? long : short) * k;
  c.save(); c.shadowColor = 'rgba(30,20,10,.28)'; c.shadowBlur = k * .1; c.shadowOffsetY = k * .04; c.fillStyle = bg; c.fillRect(x, y, W, H); c.restore();
  if (P && d.bg === 'Vintage') vintageTexture(c, x, y, W, H);
  const holes = [], filmW = P && d.template === 'Film' ? .16 : 0;
  if (V) { const pw = (short - pad * 2 - filmW * 2) * k, ph = ((long - pad - cap - gap * (L - 1)) * k) / L; for (let i = 0; i < L; i++) holes.push([x + (pad + filmW) * k, y + pad * k + i * (ph + gap * k), pw, ph]); }
  else { const ph = (short - pad * 2) * k, pw = ((long - pad - cap - gap * (L - 1)) * k) / L; for (let i = 0; i < L; i++) holes.push([x + pad * k + i * (pw + gap * k), y + pad * k, pw, ph]); }
  holes.forEach((h, i) => { const r = photoFor(d, photos, stripIdx, i); drawPhoto(c, r, h[0], h[1], h[2], h[3], f, redraw); });
  if (P) decorate(c, d.template === 'Clean' ? '' : d.template, [x, y, W, H], holes, bg, k / 40, seed);
  const t = d.text.trim();
  if (t) {
    c.save(); c.fillStyle = inkOn(bg); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (V) { const p = fitText(c, t, d.font, k * .2, W * .86); c.font = font(d.font, p); c.fillText(t, x + W / 2, y + H - cap * k / 2); }
    else { c.translate(x + W - cap * k / 2, y + H / 2); c.rotate(-Math.PI / 2); const p = fitText(c, t, d.font, k * .18, H * .86); c.font = font(d.font, p); c.fillText(t, 0, 0); }
    c.restore();
  }
  if (d.finish === 'Glossy') gloss(c, x, y, W, H);
  return [W, H];
}
function photoFor(d, photos, s, i) {
  const L = d.layout, idx = d.same ? i : s * L + i;
  if (!photos.length) return SAMPLES[idx % SAMPLES.length];
  if (idx < photos.length) return photos[idx];
  return d.fill ? photos[idx % photos.length] : null;
}
function sPhotos(d) { return bag(sBag(d)).map(id => REC[id]).filter(Boolean); }
function sPrice() { return stripPrice(SS.type, totalStrips()); }
function sName() { return SS.type === 'pinterest' ? 'Pinterest Photo Strips' : 'Classic Photo Strips'; }
function sLines() {
  const L = [`Total: ${totalStrips()} strips`];
  SS.designs.forEach((d, i) => {
    const pre = SS.designs.length > 1 ? `Design ${i + 1} (${d.n} strips): ` : `${d.n} strips: `;
    const parts = [`${d.layout}-photo ${d.orient.toLowerCase()}`, d.finish.toLowerCase()];
    if (SS.type === 'classic') parts.push(d.print.toLowerCase());
    else { parts.push(d.collection, 'background ' + (d.bg === 'Custom' ? d.bgCustom : d.bg.toLowerCase()), 'template ' + d.template.toLowerCase(), 'filter ' + d.filter.toLowerCase()); }
    if (d.text.trim()) parts.push(`text “${d.text.trim()}” (${d.font.toLowerCase()})`);
    L.push(pre + parts.join(', '));
    const tag = SS.designs.length > 1 ? `Design ${i + 1} ` : '';
    L.push(tag + photoLine(sPhotos(d).length, needOf(d), d.fill).replace(/^Photos/, tag ? 'photos' : 'Photos') + (d.same ? ' (same photos on every strip)' : ''));
    if (d.collection === 'Custom Design' && d.idea.trim()) L.push(tag + (tag ? 'idea: ' : 'Design idea: ') + d.idea.trim());
  });
  if (SS.notes.trim()) L.push('Instructions: ' + SS.notes.trim());
  return L;
}
function sSpec() {
  return { Product: 'Photo strips', Type: SS.type === 'pinterest' ? 'Pinterest' : 'Classic', Quantity: totalStrips(),
    Designs: SS.designs.map((d, i) => `#${i + 1}: ${d.n} strips · ${d.layout} photos · ${d.orient} · ${d.finish}` + (SS.type === 'classic' ? ' · ' + d.print : ` · ${d.collection} · bg ${d.bg === 'Custom' ? d.bgCustom : d.bg} · ${d.template} · ${d.filter}`) + (d.text.trim() ? ` · text “${d.text.trim()}” (${d.font})` : '') + ` · photos ${sPhotos(d).length}/${needOf(d)}` + (d.same ? ' (same on every strip)' : '') + (d.fill ? ' (repeat to fill)' : '') + (d.idea.trim() ? ' · idea: ' + d.idea.trim() : '')).join('\n'),
    Instructions: SS.notes.trim() };
}

function stripView(el, theme) {
  sTheme = theme && MK.occById[theme] ? MK.occById[theme] : null;
  el.innerHTML = `<section class="band"><div class="wrap">
  <a class="back" href="${sTheme ? '#' + sTheme.id : '#diy'}">← ${sTheme ? esc(sTheme.name) : 'Personalised Prints'}</a>
  <div class="st-wrap">
   <div class="st-vis"><div class="st-stage"><canvas id="scv" width="900" height="675" role="img" aria-label="Preview of your photo strips"></canvas>
     <div class="st-nav"><button type="button" id="sprev" aria-label="Previous strips">‹</button><span id="snavl"></span><button type="button" id="snext" aria-label="Next strips">›</button></div></div></div>
   <div class="st-form"><span class="tag">${sTheme ? esc(sTheme.name) + ' · ' : ''}Personalised Prints</span><h1>Photo Strips</h1>
    <p class="d">Photobooth-style strips with your photos. Choose classic or Pinterest-style, pick a layout, and mix different designs in one order. From 5 strips.</p>
    <div id="ssteps"></div><div class="sum" id="ssum"></div></div>
  </div></div></section>
  <div class="sbar"><span>Total <b id="sbt"></b></span><button class="btn y" type="button" id="sba">Add to cart</button></div>`;
  $('sprev').onclick = () => { sPage--; sDrawAll(); }; $('snext').onclick = () => { sPage++; sDrawAll(); };
  $('sba').onclick = sAdd;
  sSteps(); sUpdate();
  if (document.fonts) document.fonts.load('40px Caveat').then(() => document.fonts.load('40px "Special Elite"')).then(() => document.fonts.load('italic 700 40px "Playfair Display"')).then(() => sDrawAll()).catch(() => {});
}
function sSteps() {
  const P = SS.type === 'pinterest', d = curD(); let n = 0, h = '';
  h += step(++n, 'Choose your style', `<div class="opts">${[['classic', 'Classic Photo Strips', 'Photobooth-style, colour or black & white'], ['pinterest', 'Pinterest Photo Strips', 'Aesthetic designs, backgrounds, text and filters']].map(([v, t, sub]) => `<label class="opt"><input type="radio" name="stype" value="${v}"${SS.type === v ? ' checked' : ''}><span><b>${t}</b><small>${sub}</small></span><em>5 for ₹${PRICES.strips[v][0][1]}</em></label>`).join('')}</div>`);
  const tabs = SS.designs.map((x, i) => `<button type="button" class="dtab" data-d="${i}" aria-pressed="${i === SS.cur}">Design ${i + 1} · ${x.n}</button>`).join('') + `<button type="button" class="dtab add" data-d="add">+ Add a different design</button>`;
  let body = `<div class="dtabs">${tabs}</div><div class="dbox">`;
  body += `<div class="dhead"><b>${SS.designs.length > 1 ? 'Design ' + (SS.cur + 1) : 'Your design'}</b>${SS.designs.length > 1 ? `<button type="button" class="rm" data-d="del">Remove this design</button>` : ''}</div>`;
  const T = PRICES.strips[SS.type];
  body += `<fieldset class="bstep"><legend>How many strips${SS.designs.length > 1 ? ' with this design' : ''}?</legend>${qtyBox(d.n, T.map(t => t[0]), q => T.find(t => t[0] === q)[1], 1)}<p class="qnote" id="sqn"></p></fieldset>`;
  body += `<fieldset class="bstep"><legend>Layout</legend><div class="row2"><div class="fl">Photos per strip${seg('layout', d.layout + ' photos', ['3 photos', '4 photos'])}</div><div class="fl">Orientation${seg('orient', d.orient, ['Vertical', 'Horizontal'])}</div><div class="fl">Finish${seg('finish', d.finish, ['Matte', 'Glossy'])}</div></div></fieldset>`;
  if (!P) body += `<fieldset class="bstep"><legend>Print</legend>${seg('print', d.print, ['Colour', 'Black & white'])}<p class="small" style="margin-top:8px">Same price for both.</p></fieldset>`;
  else {
    body += `<fieldset class="bstep"><legend>Design collection</legend><div class="chipset" data-coll>${Object.keys(COLL).map(k => `<button type="button" class="tchip${d.collection === k ? ' on' : ''}" data-c="${esc(k)}">${esc(k)}</button>`).join('')}</div>
      ${d.collection === 'Custom Design' ? `<label class="fl" style="margin-top:12px">Describe your design<textarea id="sidea" maxlength="400" placeholder="Colours, theme, doodles, a reference you like…">${esc(d.idea)}</textarea></label>` : ''}<p class="small" style="margin-top:8px">Picking a collection sets the look below. You can still change anything.</p></fieldset>`;
    body += `<fieldset class="bstep"><legend>Background</legend>${swatches('sbg', d)}</fieldset>`;
    body += `<fieldset class="bstep"><legend>Template</legend><div class="looks" data-looks="template">${STRIP_TPL.map(t => `<button type="button" class="look" data-v="${t}" aria-pressed="${d.template === t}"><canvas width="160" height="160" data-tpl="${t}"></canvas>${t}</button>`).join('')}</div></fieldset>`;
    body += `<fieldset class="bstep"><legend>Filter</legend><div class="looks" data-looks="filter">${FILTERS.map(t => `<button type="button" class="look" data-v="${t}" aria-pressed="${d.filter === t}"><canvas width="160" height="160" data-fil="${t}"></canvas>${t}</button>`).join('')}</div></fieldset>`;
  }
  body += `<fieldset class="bstep"><legend>Text <i>(optional)</i></legend><input id="stext" maxlength="32" placeholder="Names, a date or a caption, e.g. Riya & Kabir · 14.02.27" value="${esc(d.text)}"><div class="fl" style="margin-top:12px">Style${seg('font', d.font, Object.keys(FONTS))}</div></fieldset>`;
  body += `<fieldset class="bstep"><legend>Your photos</legend>${seg('same', d.same ? 'Same photos on every strip' : 'Different photos on each strip', ['Different photos on each strip', 'Same photos on every strip'])}<div id="spick" style="margin-top:12px"></div></fieldset></div>`;
  h += step(++n, 'Your designs', body, 'Want some strips to look different? Add another design. Price is based on your total strips.');
  h += step(++n, 'Anything else? <i>(optional)</i>', `<textarea id="snotes" maxlength="400" placeholder="e.g. Put the group photo first on every strip">${esc(SS.notes)}</textarea>`);
  $('ssteps').innerHTML = h;
  picker($('spick'), sBag(d), { need: needOf(d), fill: true, fillVal: d.fill, onFill: v => { curD().fill = v; saveSS(); sUpdate(); }, onChange: () => sUpdate() });
  wireStrip();
}
function wireStrip() {
  const box = $('ssteps');
  box.onchange = e => {
    const t = e.target, d = curD();
    if (t.name === 'stype') { SS.type = t.value; saveSS(); sSteps(); sUpdate(); return; }
    if (t.name === 'sbg') { d.bg = t.value; }
    else if (t.dataset.qin !== undefined) { const v = Math.max(1, Math.min(500, parseInt(t.value) || 1)); t.value = v; if (v === d.n) return; d.n = v; saveSS(); sSteps(); sUpdate(); return; }
    else return;
    saveSS(); sUpdate();
  };
  box.oninput = e => {
    const t = e.target, d = curD();
    if (t.id === 'stext') { d.text = t.value; }
    else if (t.id === 'snotes') { SS.notes = t.value; }
    else if (t.id === 'sidea') { d.idea = t.value; }
    else if (t.dataset.color) { d.bgCustom = t.value; d.bg = 'Custom'; const r = box.querySelector('input[name=sbg][value=Custom]'); if (r) r.checked = true; t.previousElementSibling.style.background = t.value; }
    else if (t.dataset.qin !== undefined) { const v = parseInt(t.value); if (v >= 1) { d.n = Math.min(500, v); box.querySelectorAll('.qchip').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === d.n)); const tab = box.querySelector(`.dtab[data-d="${SS.cur}"]`); if (tab) tab.textContent = `Design ${SS.cur + 1} · ${d.n}`; const pk = $('spick'); if (pk && pk._set) pk._set(needOf(d)); } else return; }
    else return;
    saveSS(); sUpdate();
  };
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = curD();
    const sg = b.closest('[data-seg]'), lk = b.closest('[data-looks]');
    if (b.dataset.d === 'add') { SS.designs.push(newDesign({ n: 5, collection: d.collection, bg: d.bg, template: d.template, filter: d.filter, font: d.font, layout: d.layout, orient: d.orient, finish: d.finish, print: d.print })); SS.cur = SS.designs.length - 1; sPage = 0; saveSS(); sSteps(); sUpdate(); return; }
    if (b.dataset.d === 'del') { const gone = SS.designs.splice(SS.cur, 1)[0]; bag(sBag(gone)).slice().forEach(() => removePhoto(sBag(gone), 0)); SS.cur = Math.max(0, SS.cur - 1); sPage = 0; saveSS(); sSteps(); sUpdate(); return; }
    if (b.dataset.d !== undefined) { SS.cur = +b.dataset.d; sPage = 0; saveSS(); sSteps(); sUpdate(); return; }
    if (b.dataset.c) { d.collection = b.dataset.c; Object.assign(d, COLL[d.collection]); saveSS(); sSteps(); sUpdate(); return; }
    if (sg) { const k = sg.dataset.seg, v = b.dataset.v;
      if (k === 'layout') d.layout = parseInt(v); else if (k === 'same') d.same = v.startsWith('Same'); else d[k] = v;
      sg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      if (k === 'layout' || k === 'same') { const pk = $('spick'); if (pk && pk._set) pk._set(needOf(d)); } }
    else if (lk) { d[lk.dataset.looks] = b.dataset.v; lk.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (b.dataset.q) { d.n = +b.dataset.q; saveSS(); sSteps(); sUpdate(); return; }
    else return;
    saveSS(); sUpdate();
  };
}
function sDrawAll() {
  const cv = $('scv'); if (!cv) return;
  const d = curD(), ph = sPhotos(d), V = d.orient === 'Vertical', per = V ? 3 : 3;
  const pages = Math.max(1, Math.ceil(d.n / per)); sPage = Math.max(0, Math.min(pages - 1, sPage));
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#F7F0DE'; c.fillRect(0, 0, 900, 675);
  const redraw = () => sched(sDrawAll), from = sPage * per, cnt = Math.min(per, d.n - from);
  if (V) { const k = 590 / 6, W = 2 * k, gap = 60, tot = cnt * W + (cnt - 1) * gap; for (let i = 0; i < cnt; i++) { c.save(); const x = 450 - tot / 2 + i * (W + gap), rot = (i - (cnt - 1) / 2) * .05; c.translate(x + W / 2, 340); c.rotate(rot); stripDraw(c, -W / 2, -3 * k, k, d, SS.type, ph, from + i, redraw, 5 + i); c.restore(); } }
  else { const k = Math.min(780 / 6, (cnt > 1 ? (630 - (cnt - 1) * 30) / cnt : 500) / 2), H = 2 * k, gap = 30, tot = cnt * H + (cnt - 1) * gap; for (let i = 0; i < cnt; i++) { c.save(); const y = 338 - tot / 2 + i * (H + gap); c.translate(450, y + H / 2); c.rotate((i - (cnt - 1) / 2) * .02); stripDraw(c, -3 * k, -H / 2, k, d, SS.type, ph, from + i, redraw, 5 + i); c.restore(); } }
  if (!ph.length) { c.fillStyle = 'rgba(14,42,107,.6)'; c.font = '600 18px Poppins,sans-serif'; c.textAlign = 'center'; c.fillText('Sample photos · add yours to see them here', 450, 662); }
  $('snavl').textContent = (SS.designs.length > 1 ? `Design ${SS.cur + 1} · ` : '') + (d.same ? `All ${d.n} strips look like this` : (cnt > 1 ? `Strips ${from + 1}–${from + cnt} of ${d.n}` : `Strip ${from + 1} of ${d.n}`));
  $('sprev').disabled = sPage === 0 || d.same; $('snext').disabled = sPage >= pages - 1 || d.same;
  const sr = ph[0] || SAMPLES[0];
  document.querySelectorAll('#ssteps canvas[data-tpl],#ssteps canvas[data-fil]').forEach(m => {
    const x = m.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#F7F0DE'; x.fillRect(0, 0, 160, 160);
    if (m.dataset.fil) { drawPhoto(x, sr, 0, 0, 160, 160, m.dataset.fil, redraw); return; }
    const T = Object.assign({}, d, { template: m.dataset.tpl, text: '', orient: 'Vertical', layout: 3, finish: 'Matte', same: true }), kk = 150 / 6;
    stripDraw(x, 80 - kk, 5, kk, T, 'pinterest', ph, 0, redraw, 9);
  });
}
function sUpdate() {
  const tot = totalStrips(), p = sPrice(), d = curD(), T = PRICES.strips[SS.type];
  const qn = $('sqn');
  if (qn) { let m = ''; if (tot < 5) m = `<b>Minimum order is 5 strips in total.</b>`; else { const nx = T.find(t => t[0] > tot); m = `<b>${tot} strips = ₹${fmt(p)}</b>` + (SS.designs.length > 1 ? ' (all designs together)' : '') + (nx && nx[1] - p <= Math.round(T[0][1] / 5) * 2 ? ` · ${nx[0]} strips are just ₹${fmt(nx[1])}` : ''); } qn.innerHTML = m; }
  const ok = tot >= 5;
  $('ssum').innerHTML = `<h3>Order summary</h3><ul><li>${esc(sName())}</li>${sLines().map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="tot"><span>Total</span><b>${ok ? '₹' + fmt(p) : '—'}</b></div>
   ${editBar('strip')}<button class="btn y" type="button" id="sadd2"${ok ? '' : ' disabled'}>${editing('strip') ? 'Save changes' : 'Add to cart'}</button><p class="small${ok ? '' : ' err'}">${ok ? 'Your photos are saved on this device and sent to us with your order.' : 'Add at least 5 strips to order.'}</p>`;
  $('sadd2').onclick = sAdd; $('sbt').textContent = ok ? '₹' + fmt(p) : 'Min. 5'; $('sba').disabled = !ok; $('sba').textContent = editing('strip') ? 'Save changes' : 'Add to cart'; wireCancel();
  sDrawAll();
}
function sAdd() {
  if (totalStrips() < 5) return;
  const it = { name: sName(), lines: sLines(), price: sPrice(), qty: 1, pid: 'photo-strips', spec: sSpec(), photos: [], need: SS.designs.reduce((a, d) => a + needOf(d), 0), edit: { kind: 'strip', state: clone(SS) } };
  SS.designs.forEach((d, i) => attach(it, sBag(d), SS.designs.length > 1 ? 'Design ' + (i + 1) : ''));
  sPage = 0;
  if (editing('strip')) { finishEdit(it); return; }
  MK.addCart(it); SS = JSON.parse(JSON.stringify(SDEF)); SS.designs = [newDesign()]; saveSS(); sPage = 0; sSteps(); sUpdate();
}

/* ================= photo picker UI ================= */
function picker(el, bagId, o) {
  let need = o.need || 0;
  el.innerHTML = `<div class="drop"><label class="up"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 16V4 M7 9l5-5 5 5 M4 20h16"/></svg><span>Add photos</span><input type="file" accept="image/*" multiple></label>
   <div class="pcount"><span class="pc"></span><span class="pl"></span></div><div class="pbar"><i></i></div><div class="pgrid"></div>
   ${o.fill ? `<label class="check" style="font-size:14px"><input type="checkbox" class="pfill"${o.fillVal ? ' checked' : ''}> Repeat my photos to fill the rest</label>` : ''}
   <p class="small pmsg" aria-live="polite">Select many photos at once. They stay on this device until you send your order.</p></div>`;
  const inp = el.querySelector('input[type=file]'), grid = el.querySelector('.pgrid'), drop = el.querySelector('.drop'), msg = el.querySelector('.pmsg');
  const draw = () => {
    const ids = bag(bagId), n = ids.length;
    el.querySelector('.pc').textContent = `${n} of ${need} photo${need === 1 ? '' : 's'} added`;
    const left = need - n, pl = el.querySelector('.pl');
    pl.className = 'pl ' + (left > 0 ? 'left' : 'done'); pl.textContent = left > 0 ? `${left} more needed` : (n > need ? `${n - need} extra, we’ll use the first ${need}` : 'All set ✓');
    el.querySelector('.pbar i').style.width = Math.min(100, need ? n / need * 100 : 100) + '%';
    const f = el.querySelector('.pfill'); if (f) f.closest('label').hidden = !n || n >= need;
    grid.innerHTML = ids.map((id, i) => `<div class="ph"><img alt="Photo ${i + 1}" data-id="${id}"><b>${i + 1}</b><button type="button" data-rm="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`).join('');
    grid.querySelectorAll('img').forEach(im => rec(im.dataset.id).then(r => { if (r) im.src = r.url; }));
  };
  el._set = v => { need = v; draw(); };
  const take = async files => {
    if (!files.length) return; msg.textContent = `Adding ${files.length} photo${files.length === 1 ? '' : 's'}…`;
    const bad = await addFiles(bagId, [...files], () => { draw(); o.onChange && o.onChange(); });
    msg.textContent = bad.length ? `Couldn’t read ${bad.length} file${bad.length === 1 ? '' : 's'} (${bad.slice(0, 2).join(', ')}). Try JPG or PNG.` : 'Photos added. They stay on this device until you send your order.';
    draw(); o.onChange && o.onChange();
  };
  inp.onchange = () => { take(inp.files); inp.value = ''; };
  grid.onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; removePhoto(bagId, +b.dataset.rm); draw(); o.onChange && o.onChange(); };
  const f = el.querySelector('.pfill'); if (f) f.onchange = () => o.onFill && o.onFill(f.checked);
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => take(e.dataTransfer.files));
  Promise.all(bag(bagId).map(rec)).then(() => { draw(); o.onChange && o.onChange(); });
  draw();
}

/* ================= cart integration ================= */
function attach(it, bagId, group) {
  it.photos = it.photos || [];
  bag(bagId).forEach(id => it.photos.push(group ? { id, g: group, b: bagId } : { id, b: bagId }));
  BAGS[bagId] = []; saveBags();
}
function drop(it) { if (EDIT && EDIT.uid === it.uid) restoreEdit(true); (it.photos || []).forEach(p => { del(p.id); delete REC[p.id]; }); }

/* ================= editing a cart item ================= */
const clone = o => JSON.parse(JSON.stringify(o));
let EDIT = null; try { EDIT = JSON.parse(localStorage.getItem('mk-edit') || 'null'); } catch (e) {}
const saveEdit = () => { try { EDIT ? localStorage.setItem('mk-edit', JSON.stringify(EDIT)) : localStorage.removeItem('mk-edit'); } catch (e) {} };
const editItem = () => EDIT && MK.getCart().find(c => c.uid === EDIT.uid);
function editing(kind, id) { if (!EDIT || EDIT.kind !== kind || (kind === 'b' && EDIT.id !== id)) return null; return editItem() ? EDIT : null; }
function editOwns(id) { const it = editItem(); return !!(it && (it.photos || []).some(p => p.id === id)); }
const routeOf = (k, id) => k === 'pol' ? 'polaroids' : k === 'strip' ? 'photo-strips' : id;
function bagsNow(k, id) { return k === 'pol' ? ['pol'] : k === 'strip' ? SS.designs.map(sBag) : ['b-' + id]; }
function setState(k, id, st) { if (k === 'pol') { PS = st; savePS(); } else if (k === 'strip') { SS = st; saveSS(); } else MK.setBuild(id, st); }
function getState(k, id) { return k === 'pol' ? PS : k === 'strip' ? SS : MK.getBuild(id); }
function startEdit(uid) {
  const it = MK.getCart().find(c => c.uid === uid); if (!it || !it.edit) return false;
  if (EDIT) restoreEdit(true);
  const k = it.edit.kind, id = it.edit.id, cur = getState(k, id), prev = { state: cur ? clone(cur) : null, bags: {} };
  const keys = new Set(bagsNow(k, id)); (it.photos || []).forEach(p => p.b && keys.add(p.b));
  setState(k, id, clone(it.edit.state));
  bagsNow(k, id).forEach(b => keys.add(b));
  keys.forEach(b => { prev.bags[b] = BAGS[b] || []; BAGS[b] = []; });
  (it.photos || []).forEach(p => { if (p.b) bag(p.b).push(p.id); });
  saveBags(); EDIT = { uid, kind: k, id, prev }; saveEdit();
  const r = routeOf(k, id); if (location.hash.slice(1) === r) MK.route(); else location.hash = r;
  return true;
}
function putBack(P) {
  if (P.state) setState(EDIT.kind, EDIT.id, P.state); else if (EDIT.kind === 'b') MK.setBuild(EDIT.id, null);
  Object.entries(P.bags).forEach(([b, ids]) => { BAGS[b] = ids; }); saveBags(); EDIT = null; saveEdit();
}
function restoreEdit(discardNew) {
  if (!EDIT) return;
  const it = editItem(), keep = new Set(((it && it.photos) || []).map(p => p.id)), P = EDIT.prev, old = new Set(Object.values(P.bags).flat());
  const now = new Set(bagsNow(EDIT.kind, EDIT.id).concat(Object.keys(P.bags)));
  now.forEach(b => (BAGS[b] || []).forEach(x => { if (discardNew && !keep.has(x) && !old.has(x)) { del(x); delete REC[x]; } }));
  now.forEach(b => { if (P.bags[b] === undefined) BAGS[b] = []; });
  putBack(P);
}
function finishEdit(newIt) {
  const cart = MK.getCart(), i = cart.findIndex(c => c.uid === EDIT.uid); if (i < 0) { putBack(EDIT.prev); MK.addCart(newIt); return; }
  const old = cart[i]; newIt.uid = old.uid; newIt.qty = old.qty;
  const keep = new Set((newIt.photos || []).map(p => p.id));
  (old.photos || []).forEach(p => { if (!keep.has(p.id)) { del(p.id); delete REC[p.id]; } });
  cart[i] = newIt; putBack(EDIT.prev);
  MK.saveCart(); MK.resetOrder(); MK.toast('Your changes are saved. <a href="#cart">View cart</a>');
  location.hash = 'cart';
}
function cancelEdit() { restoreEdit(true); location.hash = 'cart'; }
function editBar(kind, id) { return editing(kind, id) ? `<p class="editbar">✏️ You’re editing an item in your cart. <button type="button" class="ecancel">Cancel</button></p>` : ''; }
function wireCancel() { document.querySelectorAll('.ecancel').forEach(b => b.onclick = cancelEdit); }

function cartPhotos() { return MK.getCart().reduce((a, it) => a + (it.photos ? it.photos.length : 0), 0); }
function thumbs(el, it) {
  if (!it || !it.photos) return; const ph = it.photos, show = ph.slice(0, 8);
  el.innerHTML = show.map(() => '<img alt="">').join('') + `<span>${ph.length} photo${ph.length === 1 ? '' : 's'}</span>`;
  show.forEach((p, i) => rec(p.id).then(r => { if (r) el.children[i].src = r.url; }));
}
const b64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });
async function call(body) {
  const r = await fetch(CONFIG.uploadUrl, { method: 'POST', body: JSON.stringify(body) });
  if (!r.ok) throw new Error('server said ' + r.status);
  const j = await r.json(); if (!j.ok) throw new Error(j.error || 'upload refused'); return j;
}
async function upload(cart, meta, progress) {
  if (!CONFIG.uploadUrl) throw new Error('uploads are not set up');
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const id = 'MK-' + String(d.getFullYear()).slice(2) + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const items = cart.map((it, i) => ({ n: i + 1, uid: it.uid, name: it.name, qty: it.qty, price: it.price, lines: it.lines, spec: it.spec || {}, photos: (it.photos || []).length }));
  const start = await call({ a: 'start', id, meta, items });
  const jobs = []; cart.forEach((it, i) => { const cnt = {}; (it.photos || []).forEach(p => { const g = p.g || ''; cnt[g] = (cnt[g] || 0) + 1; jobs.push({ folder: start.folders[it.uid], p, name: (g ? g + ' - ' : '') + 'photo ' + String(cnt[g]).padStart(2, '0') + '.jpg' }); }); });
  const total = jobs.length; let done = 0; progress(0, total);
  const worker = async () => { while (jobs.length) { const j = jobs.shift(); const v = await get(j.p.id); if (v) { let tries = 0; for (;;) { try { await call({ a: 'photo', id, folder: j.folder, name: j.name, data: await b64(v.blob) }); break; } catch (e) { if (++tries >= 3) throw e; await new Promise(r => setTimeout(r, 1200 * tries)); } } } done++; progress(done, total); } };
  await Promise.all([worker(), worker(), worker()]);
  await call({ a: 'finish', id, meta, items, photos: total });
  return id;
}

/* ================= register ================= */
window.MKS = {
  views: { polaroids: polView, 'photo-strips': stripView },
  picker, attach, drop, thumbs, upload, cartPhotos, startEdit, editing, finishEdit, editBar, wireCancel,
  bagCount: id => bag(id).length,
  stripPrice
};
Promise.all(Object.values(BAGS).flat().map(rec)).catch(() => {});
const h = location.hash.slice(1); if (window.MKS.views[h] || /^cart$/.test(h) || MK.$('v-build') && !MK.$('v-build').hidden) MK.route();
})();

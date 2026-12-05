'use strict';
/* Orbe — graphiques maison (SVG + HTML), animés et interactifs au doigt. */

let GP = 'v', GN = 0;
const gid = () => GP + (GN++);
const pct = (v, a, b) => Math.max(0, Math.min(100, (v - a) / (b - a) * 100));

/* Anneau de progression en dégradé. Les couleurs viennent du domaine (--c1 / --c2) du parent. */
function ring(p, sz, w, o = {}) {
  const { inner = '', track = 'rgba(255,255,255,.08)', glow = false, ad = 150, c1 = 'var(--c1)', c2 = 'var(--c2)', live = '' } = o;
  p = Math.max(0, Math.min(100, p));
  const m = sz / 2, r = m - w / 2 - 1, C = 2 * Math.PI * r, off = C * (1 - p / 100), id = gid();
  return `<div class="rg${sz >= 100 ? ' swp' : ''}" style="width:${sz}px;height:${sz}px"><svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:${c1}"/><stop offset="1" style="stop-color:${c2}"/></linearGradient></defs><circle cx="${m}" cy="${m}" r="${r}" fill="none" stroke="${track}" stroke-width="${w}"/>${p > 0 ? `<circle class="arcp"${live ? ` data-l="${live}"` : ''} cx="${m}" cy="${m}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" style="--c:${C.toFixed(2)};--ad:${ad}ms;stroke-dashoffset:${off.toFixed(2)}${glow ? `;filter:drop-shadow(0 0 ${Math.round(w * .7)}px ${c1})` : ''}" transform="rotate(-90 ${m} ${m})"/>` : ''}</svg>${inner ? `<div class="in">${inner}</div>` : ''}</div>`;
}

/* Anneaux concentriques (objectifs du jour). L = [{p,c1,c2}] */
function rings3(L, sz, w = 13, gap = 5) {
  const m = sz / 2; let s = '', defs = '';
  L.forEach((o, k) => {
    const r = m - w / 2 - k * (w + gap) - 1, C = 2 * Math.PI * r, p = Math.max(0, Math.min(100, o.p)), id = gid();
    defs += `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${o.c1}"/><stop offset="1" stop-color="${o.c2}"/></linearGradient>`;
    s += `<circle cx="${m}" cy="${m}" r="${r}" fill="none" stroke="${o.c1}" stroke-opacity=".15" stroke-width="${w}"/>`;
    if (p > 0) s += `<circle class="arcp" cx="${m}" cy="${m}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" style="--c:${C.toFixed(2)};--ad:${200 + k * 140}ms;stroke-dashoffset:${(C * (1 - p / 100)).toFixed(2)};filter:drop-shadow(0 0 5px ${o.c1}88)" transform="rotate(-90 ${m} ${m})"/>`;
  });
  return `<div class="rg swp" style="width:${sz}px;height:${sz}px"><svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}"><defs>${defs}</defs>${s}</svg></div>`;
}

/* Courbe lissée monotone (pas de dépassement entre deux points). */
function mono(P) {
  const n = P.length; if (n < 2) return '';
  const dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; m[i] = (P[i + 1][1] - P[i][1]) / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${(P[i][0] + h).toFixed(1)} ${(P[i][1] + t[i] * h).toFixed(1)} ${(P[i + 1][0] - h).toFixed(1)} ${(P[i + 1][1] - t[i + 1] * h).toFixed(1)} ${P[i + 1][0].toFixed(1)} ${P[i + 1][1].toFixed(1)}`;
  }
  return d;
}

const scrubAttrs = (n, ys, tips, mode) => `data-n="${n}" data-mode="${mode}" data-y="${esc(JSON.stringify(ys))}" data-t="${esc(JSON.stringify(tips))}"`;
const scrubEls = '<div class="cur"></div><div class="cdot"></div><div class="tip"></div>';

/* Courbe interactive avec aire en dégradé, ligne de moyenne et point final lumineux. */
function lineChart(vals, o = {}) {
  const { h = 150, labels = [], tips = [], ymin, ymax, avg = true, area = true, band = null } = o;
  const w = 320, n = vals.length, lo = ymin ?? Math.min(...vals), hi = ymax ?? Math.max(...vals), pad = (hi - lo) * .18 || 1, A = lo - pad, B = hi + pad;
  const X = i => n < 2 ? w / 2 : i / (n - 1) * w, Y = v => h - (v - A) / (B - A) * h;
  const P = vals.map((v, i) => [X(i), Y(v)]), d = mono(P), g1 = gid(), g2 = gid();
  const mean = vals.reduce((a, b) => a + b, 0) / n, ys = P.map(p => +(p[1] / h).toFixed(4)), last = P[n - 1];
  let s = `<svg class="plot" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="height:${h}px"><defs>
<linearGradient id="${g1}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1);stop-opacity:.42"/><stop offset="1" style="stop-color:var(--c2);stop-opacity:0"/></linearGradient>
<linearGradient id="${g2}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--c2)"/><stop offset="1" style="stop-color:var(--c1)"/></linearGradient></defs>`;
  for (const f of [.25, .5, .75]) s += `<line x1="0" x2="${w}" y1="${h * f}" y2="${h * f}" stroke="rgba(255,255,255,.06)" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/>`;
  if (band) s += `<rect x="0" width="${w}" y="${Y(band[1])}" height="${Math.max(2, Y(band[0]) - Y(band[1]))}" fill="var(--c1)" opacity=".08"/>`;
  if (area) s += `<path class="area" d="${d}L${w} ${h}L0 ${h}Z" fill="url(#${g1})"/>`;
  if (avg) s += `<line x1="0" x2="${w}" y1="${Y(mean)}" y2="${Y(mean)}" stroke="rgba(255,255,255,.35)" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"/>`;
  s += `<path class="draw" pathLength="1" d="${d}" fill="none" stroke="url(#${g2})" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke" style="filter:drop-shadow(0 4px 8px var(--c1))"/></svg>`;
  const dot = `<span class="ldot" style="left:${last[0] / w * 100}%;top:${last[1]}px"></span>`;
  const xl = labels.length ? `<div class="xl">${labels.map(l => `<span>${l}</span>`).join('')}</div>` : '';
  return `<div class="chart" ${scrubAttrs(n, ys, tips, 'line')}>${s}${dot}${avg ? `<span class="avgt" style="top:${Y(mean)}px">moy.</span>` : ''}${xl}${scrubEls}</div>`;
}

/* Barres arrondies en dégradé ; la barre mise en avant brille. */
function barChart(vals, o = {}) {
  const { h = 150, hl = vals.length - 1, tips = [], labels = [], avg = null, max, cls = null, grid = false } = o;
  const n = vals.length, mx = max ?? Math.max(...vals) * 1.12, ys = vals.map(v => +(1 - v / mx).toFixed(4));
  const b = vals.map((v, i) => `<i class="bar ${i == hl ? 'hl' : ''} ${cls ? cls(v, i) : ''}" style="--i:${i};height:${Math.max(2.5, v / mx * 100).toFixed(2)}%"></i>`).join('');
  const xl = labels.length ? `<div class="xl ${grid ? 'g' : ''}" style="${grid ? `grid-template-columns:repeat(${n},1fr)` : ''}">${labels.map(l => `<span>${l}</span>`).join('')}</div>` : '';
  return `<div class="chart" ${scrubAttrs(n, ys, tips, 'bar')}><div class="plot bars" style="height:${h}px;--bm:${n > 14 ? 1.5 : 4}px">${b}${avg != null ? `<span class="avgl" style="bottom:${(avg / mx * 100).toFixed(2)}%"><em>moy.</em></span>` : ''}</div>${xl}${scrubEls}</div>`;
}

/* Petite courbe pour les cartes. */
function spark(vals, h = 46) {
  const w = 120, n = vals.length, lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * .2 || 1;
  const P = vals.map((v, i) => [i / (n - 1) * w, h - (v - lo + pad) / (hi - lo + 2 * pad) * h]), d = mono(P), g = gid(), l = P[n - 1];
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="height:${h}px"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1);stop-opacity:.4"/><stop offset="1" style="stop-color:var(--c1);stop-opacity:0"/></linearGradient></defs><path class="area" d="${d}L${w} ${h}L0 ${h}Z" fill="url(#${g})"/><path class="draw" pathLength="1" d="${d}" fill="none" style="stroke:var(--c1)" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}

/* Phases de sommeil (hypnogramme) en HTML : éveil, REM, léger, profond. */
const STAGES = [['Éveil', '#ffb36b'], ['REM', '#4fd6ff'], ['Léger', '#9b87ff'], ['Profond', '#5a3dff']];
function hypnoChart(H, h = 150, mini = false) {
  let t = 0, segs = '', joins = '', prev = null;
  H.segs.forEach((s, k) => {
    const x = t / H.total * 100, w = s.m / H.total * 100;
    segs += `<i style="left:${x.toFixed(2)}%;width:${w.toFixed(2)}%;top:${s.s * 25 + 4}%;background:${STAGES[s.s][1]};--i:${k}"></i>`;
    if (prev != null) { const a = Math.min(prev, s.s), b = Math.max(prev, s.s); joins += `<b style="left:${x.toFixed(2)}%;top:${a * 25 + 12}%;height:${(b - a) * 25}%"></b>`; }
    prev = s.s; t += s.m;
  });
  const rows = mini ? '' : STAGES.map((s, k) => `<span class="hr" style="top:${k * 25}%">${s[0]}</span>`).join('');
  return `<div class="hyp ${mini ? 'mini' : ''}" style="height:${h}px">${rows}<div class="hz">${joins}${segs}</div></div>`;
}

/* Stress heure par heure : calme, modéré, élevé. */
const stressCls = v => v < 35 ? 'lo' : v < 60 ? 'md' : 'hi';
function stressBars(v, h = 90, now = 24) {
  return `<div class="sbars" style="height:${h}px">${v.map((x, i) => `<i class="${i < now ? stressCls(x) : 'fut'}" style="height:${i < now ? Math.max(8, x) : 8}%;--i:${i}"></i>`).join('')}</div>`;
}

/* Roue du cycle sur 28 jours. */
function cycleWheel(day, sz = 230) {
  const m = sz / 2, r = m - 16, col = k => k < 5 ? '#ff6fae' : k < 11 ? '#9b87ff' : k < 16 ? '#2ee6c4' : '#ffb35a';
  let s = '';
  for (let k = 0; k < 28; k++) {
    const a0 = (k / 28) * 2 * Math.PI - Math.PI / 2 + .035, a1 = ((k + 1) / 28) * 2 * Math.PI - Math.PI / 2 - .035;
    s += `<path d="M${(m + r * Math.cos(a0)).toFixed(2)} ${(m + r * Math.sin(a0)).toFixed(2)}A${r} ${r} 0 0 1 ${(m + r * Math.cos(a1)).toFixed(2)} ${(m + r * Math.sin(a1)).toFixed(2)}" stroke="${col(k)}" stroke-width="${k == day ? 20 : 13}" fill="none" opacity="${k == day ? 1 : .55}" style="animation:fadein .5s ${k * 25}ms backwards"/>`;
  }
  const a = ((day + .5) / 28) * 2 * Math.PI - Math.PI / 2;
  s += `<circle cx="${(m + r * Math.cos(a)).toFixed(2)}" cy="${(m + r * Math.sin(a)).toFixed(2)}" r="6" fill="#fff" style="filter:drop-shadow(0 0 8px #fff)"/>`;
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}">${s}</svg>`;
}

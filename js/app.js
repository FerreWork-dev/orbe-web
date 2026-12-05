'use strict';
/* Orbe — moteur : affichage (mise à jour fine du DOM), navigation, gestes, transitions, retour Android. */

const app = $('#app'), view = $('#view'), scroll = $('#scroll'), topBar = $('#top'), dock = $('#dock'), qaEl = $('#qa'), layer = $('#layer'), sheet = $('#sheet'), snackEl = $('#snack'), hu = $('#hu'), pill = $('#pill'), obbar = $('#obbar'), ptrEl = $('#ptr'), splash = $('#splash');
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches, ambEl = $('.amb');
const vib = ms => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive) && matchMedia('(pointer:coarse)').matches) navigator.vibrate(ms); } catch (e) { } };
let lastKey = null;

/* ---------- mise à jour fine : seul ce qui change bouge ---------- */
function syncAttrs(x, y) {
  for (const a of [...y.attributes]) if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value);
  for (const a of [...x.attributes]) if (!y.hasAttribute(a.name) && !a.name.startsWith('data-rt')) x.removeAttribute(a.name);
}
function morphKids(a, b) {
  const ac = [...a.childNodes].filter(n => !(n.nodeType === 1 && n.hasAttribute('data-rt'))), bc = [...b.childNodes];
  for (let i = 0; i < bc.length; i++) {
    const x = ac[i], y = bc[i];
    if (!x) { a.appendChild(y); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && x.getAttribute('data-k') !== y.getAttribute('data-k'))) { a.replaceChild(y, x); continue; }
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    syncAttrs(x, y);
    if (x.tagName === 'INPUT') { const v = y.getAttribute('value') || ''; if (document.activeElement !== x && x.id !== 'ci' && x.value !== v) x.value = v; continue; }
    if (x.classList.contains('r3') || x.classList.contains('gl') || x.tagName === 'CANVAS') continue;
    morphKids(x, y);
  }
  for (let i = ac.length - 1; i >= bc.length; i--) if (ac[i].parentNode === a) a.removeChild(ac[i]);
}
function morph(el, html) { const t = document.createElement('div'); t.innerHTML = html; morphKids(el, t); }

/* ---------- écran courant ---------- */
const cur = () => U.stack.length ? U.stack[U.stack.length - 1] : null;
const screenKey = () => !S.done ? 'ob' : cur() ? 'm-' + cur().k : S.tab;
function ambKey() { if (!S.done) return 'home'; const c = cur(); return c ? M[c.k].amb : S.tab; }
/* Fond d'ambiance : une couche fixe par écran, la nouvelle se fond par-dessus l'ancienne (opacité seule). */
let ambNow = '';
function setAmb(k) {
  if (k === ambNow) return;
  const first = !ambNow; ambNow = k;
  const l = document.createElement('div'); l.className = 'ambl' + (first ? ' in' : ''); l.dataset.amb = k; l.innerHTML = '<i class="b1"></i><i class="b2"></i><i class="b3"></i>';
  const old = [...ambEl.children]; ambEl.appendChild(l);
  if (first) return;
  requestAnimationFrame(() => requestAnimationFrame(() => l.classList.add('in')));
  setTimeout(() => old.forEach(x => x.remove()), 1100);
}
function viewHTML() { if (!S.done) return vOnb(); const c = cur(); return c ? vMetric(c.k) : { home: vHome, bilan: vBilan, style: vStyle, moi: vMoi }[S.tab](); }
function topHTML() {
  if (!S.done) return '';
  const c = cur();
  if (c) return `<button class="ib" data-a="back" aria-label="Retour">${ic('back', 22)}</button><div class="tt" data-k="${c.k}">${M[c.k].n}<small>${dShort(S.di)}</small></div><button class="ib" data-a="ask" data-v="${M[c.k].q}" aria-label="Demander au coach">${ic('sparkles', 20)}</button>`;
  const t = { home: '', bilan: 'Bilan', style: 'Style', moi: 'Moi' }[S.tab], n = cartN();
  const right = S.tab == 'style' ? `<button class="ib" data-a="co" aria-label="Panier">${ic('bag', 21)}${n ? `<i class="cnt">${n}</i>` : ''}</button>`
    : S.tab == 'moi' ? `<button class="ib" data-a="edit" aria-label="Modifier le profil">${ic('edit', 20)}</button>`
      : `<button class="ib" data-a="notifs" aria-label="Notifications">${ic('bell', 21)}${U.unread ? '<i class="bdg"></i>' : ''}</button>`;
  return `<button class="logo-b" data-a="logo" aria-label="Orbe">${mark(32)}</button><div class="tt" data-k="${S.tab}">${t || `<span style="display:block;padding-top:4px">${wordmark(15)}</span>`}</div><button class="rpill" data-a="device" aria-label="Ma bague"><span class="d-mint">${ring(S.bat, 24, 3, { ad: 0, live: 'bat' })}</span><span class="num"><span data-l="bat">${S.bat}</span> %</span><i class="cd ${S.con == 1 ? 'on' : ''}"></i></button>${right}`;
}

/* cadre : dock, fond, classes d'état (mis à jour tout de suite au toucher, avant l'écran) */
function chrome() {
  app.classList.toggle('onb', !S.done);
  app.classList.toggle('nodock', !S.done || !!cur());
  setAmb(ambKey()); dockSync();
}
let dockX = null;
function dockSync() {
  const i = TABS.findIndex(t => t[0] == S.tab), ind = dock.firstElementChild;
  $$('.dk').forEach(b => b.classList.toggle('on', b.dataset.v == S.tab));
  if (!ind || i < 0) return;
  if (!dockX) { const bs = $$('.dk'); if (!bs.length || !bs[0].offsetWidth) return; dockX = bs.map(b => b.offsetLeft + b.offsetWidth / 2); }
  ind.style.transform = `translateX(${(dockX[i] - 27).toFixed(1)}px)`; ind.className = 'dk-ind ' + TABS[i][3];
  if (!dock.classList.contains('ready')) requestAnimationFrame(() => requestAnimationFrame(() => dock.classList.add('ready')));
}
window.addEventListener('resize', () => { dockX = null; dockSync(); });

function render(o = {}) {
  const key = screenKey(), fresh = key !== lastKey;
  /* sous un calque plein écran, la page cachée n'est remise à jour qu'à sa fermeture */
  const hid = !fresh && !!U.layer && app.classList.contains('under');
  GP = 'v'; GN = 0;
  const html = hid ? '' : viewHTML();
  chrome();
  if (fresh) {
    nav = null; view.getAnimations().forEach(a => a.cancel());
    view.innerHTML = html; view.className = o.back ? 'noani' : '';
    scroll.scrollTop = o.scroll || 0; lastKey = key; app.classList.remove('dock-hide'); onScroll();
    enter(o.dir);
  } else if (!hid) morph(view, html);
  if (!hid) { GP = 't'; GN = 0; morph(topBar, topHTML()); }
  GP = 'o'; GN = 0; morph(obbar, S.done ? '' : obBar());
  renderLayer(); renderSheet(); renderPill();
  save(); after();
}
function after() {
  const g = $('#view .gl[data-orb]'); if (g) GL.orb(g, mood(S.done ? T() : TD()));
  const r = $('#view .r3'); if (r) GL.ringLive(r, JSON.parse(r.dataset.o));
  $$('[data-cu]:not([data-rt-cu])').forEach(countUp);
  const m = $('#msgs'); if (m) { if (m.hasAttribute('data-rt-s')) m.scrollTo({ top: m.scrollHeight, behavior: 'smooth' }); else { m.setAttribute('data-rt-s', ''); m.scrollTop = m.scrollHeight; } }
}
function countUp(el) {
  el.setAttribute('data-rt-cu', '1');
  const to = +el.dataset.cu, D = 1300; let t0 = 0, v = -1;
  Tick.add(now => {
    if (!el.isConnected) return false;
    if (!booted) return;
    if (!t0) t0 = now;
    const p = Math.min(1, (now - t0) / D), n = Math.round(to * (1 - Math.pow(1 - p, 4)));
    if (n !== v) { v = n; el.textContent = n; }
    if (p >= 1) return false;
  });
}

/* ---------- navigation & transitions ----------
   L'écran qui part s'efface en 0,12 s, puis le nouveau arrive en glissant. Rien que de la transparence et
   du déplacement : la carte graphique les joue seule, même si le processeur construit l'écran suivant. */
const LEAVE = { r: 'translateX(-22px)', l: 'translateX(22px)', up: 'scale(.97)', down: 'translateY(26px)' };
const ENTER = { r: 'translateX(28px)', l: 'translateX(-28px)', up: 'translateY(44px) scale(.98)', down: 'scale(.97)' };
let nav = null;
function enter(dir) {
  if (REDUCE || !ENTER[dir]) return;
  view.animate([{ opacity: 0, transform: ENTER[dir] }, { opacity: 1, transform: 'none' }], { duration: dir == 'up' ? 480 : 380, easing: 'cubic-bezier(.05,.7,.1,1)' });
}
function go(mut, dir, o = {}) {
  mut(); o.dir = dir;
  if (REDUCE || lastKey === null || !booted) { render(o); return; }
  chrome();
  if (nav) { nav.o = o; return; }
  const n = nav = { o };
  n.a = view.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: LEAVE[dir] || 'none' }], { duration: 120, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
  n.a.onfinish = () => { if (nav === n) render(n.o); };
}
U.mem = {};
function push(k) { U.mem[S.tab] = scroll.scrollTop; vib(8); go(() => { U.stack.push({ k }); }, 'up'); }
function pop() { if (!cur()) return; const y = U.mem[S.tab] || 0; go(() => { U.stack.pop(); }, 'down', { scroll: y, back: true }); }
function qaToggle(on) { U.qa = on; app.classList.toggle('qa-open', on); vib(on ? 12 : 6); }
function openLayer(t) { U.layer = t; vib(10); render(); }
function closeSheet() { U.sheet = null; render(); }

/* ---------- calques & panneaux ---------- */
function renderLayer() {
  const t = U.layer; let el = layer.lastElementChild;
  if (!t) {
    if (el && !el.classList.contains('out')) {
      el.classList.add('out'); el.classList.remove('in'); app.classList.remove('under'); clearTimeout(U.undT);
      setTimeout(() => { if (!U.layer && layer.lastElementChild === el) layer.innerHTML = ''; }, 650);
    }
    return;
  }
  GP = 'l'; GN = 0; const html = LAYERS[t]();
  if (!el || el.dataset.t !== t || el.classList.contains('out')) {
    const o = U.ox == null ? '50% 50%' : `${U.ox.toFixed(0)}px ${U.oy.toFixed(0)}px`;
    const old = el && !el.classList.contains('out') ? el : null, nu = document.createElement('div');
    nu.className = 'full'; nu.dataset.t = t;
    nu.innerHTML = `<div class="lc" style="transform-origin:${o}">${html}</div>`;
    if (old) setTimeout(() => old.remove(), 650); else layer.innerHTML = '';
    layer.appendChild(nu); el = nu;
    requestAnimationFrame(() => requestAnimationFrame(() => nu.classList.add('in')));
    clearTimeout(U.undT); U.undT = setTimeout(() => { if (U.layer && nu.isConnected && !nu.classList.contains('out')) app.classList.add('under'); }, 750);
    if (t == 'breath') startBreath();
    if (t == 'result') setTimeout(() => confetti($('#layer canvas.conf')), 350);
  } else morph(el.lastElementChild, html);
}
function renderSheet() {
  const sh = U.sheet;
  if (!sh) {
    if (sheet.dataset.t) { sheet.classList.remove('in'); sheet.dataset.t = ''; setTimeout(() => { if (!U.sheet && !sheet.dataset.t) { sheet.innerHTML = ''; sheet.className = ''; } }, 500); }
    return;
  }
  GP = 's'; GN = 0; const r = SHEETS[sh.t](sh);
  if (sheet.dataset.t !== sh.t) {
    sheet.className = r.box || '';
    sheet.innerHTML = `<div class="scrim" data-a="close"></div><div class="panel"><div class="handle"><i></i></div><div class="pc">${r.body}</div></div>`;
    sheet.dataset.t = sh.t;
    requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('in')));
  } else { morph(sheet.querySelector('.pc'), r.body); sheet.classList.add('in'); }
}
function renderPill() {
  const on = !!U.ses && U.layer !== 'live';
  if (!U.ses) { pill.innerHTML = ''; pill.classList.remove('in'); app.classList.remove('has-pill'); return; }
  if (!pill.firstChild || pill.dataset.i != U.ses.i) { pill.dataset.i = U.ses.i; pill.innerHTML = `<button class="lpill d-act" data-a="lopen"><span class="lp-i">${ic(SPORTS[U.ses.i][1], 15)}</span><span id="pt">00:00</span><span class="h">${icf('heart', 14)}<span id="ph">--</span></span></button>`; }
  pill.classList.toggle('in', on); app.classList.toggle('has-pill', on);
}

/* ---------- séance en direct ----------
   Chrono réel (×1), ou accéléré ×10 / ×60 pour la démo. Tout bouge à chaque image, sans redessiner l'écran. */
const hrAt = (k, s) => 84 + Math.min(1, s / 180) * k * 5.2 + Math.sin(s / 9) * 4 + Math.sin(s * 1.7) * 1.1 + Math.sin(s * .63) * .8;
const sesSec = () => { const s = U.ses; return s.sim + (s.paused ? 0 : (Date.now() - s.t0) / 1000 * s.x); };
const mmss = s => (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
const put = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
let liveOn = false;
function liveTick() {
  if (!U.ses) { liveOn = false; return false; }
  const s = sesSec(), sp = SPORTS[U.ses.i], t = mmss(Math.floor(s)), hr = String(Math.round(hrAt(sp[2], s))), kc = String(Math.floor(sp[2] * s / 60));
  put('lt', t); put('lh', hr); put('lk', kc); put('pt', t); put('ph', hr);
  const a = document.getElementById('lsec'); if (a) a.style.transform = `rotate(${((s % 60) * 6).toFixed(2)}deg)`;
}
function liveStart() { if (!liveOn) { liveOn = true; Tick.add(liveTick); } }
/* valeurs qui avancent en continu (charge, mise à jour) : seuls le nombre et l'arc bougent */
function liveSet(k, v, txt = String(v)) {
  document.querySelectorAll(`[data-l="${k}"]`).forEach(e => {
    if (e.tagName == 'circle') e.style.strokeDashoffset = (+e.getAttribute('stroke-dasharray') * (1 - Math.max(0, Math.min(100, v)) / 100)).toFixed(2);
    else if (e.textContent !== txt) e.textContent = txt;
  });
}
function ramp(from, to, perMs, step, done) {
  let v = from, last = 0;
  Tick.add(now => {
    const dt = last ? Math.min(50, now - last) : 0; last = now;
    v = Math.min(to, v + dt * perMs);
    if (step(v) === false) return false;
    if (v >= to) { done(); return false; }
  });
}

/* ---------- respiration guidée ---------- */
function startBreath() {
  (U.brT || []).forEach(clearTimeout); U.brT = [];
  const T0 = (f, ms) => U.brT.push(setTimeout(f, ms)), N = 6;
  const step = (n, t) => {
    T0(() => {
      const c = $('#bc'), tx = $('#bt'), sb = $('#bs'), bn = $('#bn'); if (!c) return;
      if (n >= N) { tx.textContent = 'Bravo'; sb.textContent = 'Ta respiration a ralenti. Ton stress estimé vient de baisser.'; c.style.transitionDuration = '1.5s'; c.classList.remove('big'); const d = TD(); d.sc = Math.max(12, d.sc - 10); save(); vib([15, 40, 15]); return; }
      bn.textContent = `Cycle ${n + 1} / ${N}`;
      c.style.transitionDuration = '4s'; c.classList.add('big'); tx.textContent = 'Inspire'; sb.textContent = '4 secondes par le nez…'; vib(8);
      T0(() => { c.style.transitionDuration = '6s'; c.classList.remove('big'); tx.textContent = 'Expire'; sb.textContent = '6 secondes, tout doucement…'; }, 4000);
      step(n + 1, 10000);
    }, t);
  };
  step(0, 1200);
}

/* ---------- messages ---------- */
let snT, huT;
function snack(m, icon = 'check', dom = 'd-aur') {
  snackEl.innerHTML = `<div class="snk ${dom}"><span class="si">${ic(icon, 16)}</span>${m}</div>`;
  const s = snackEl.firstChild; requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('in')));
  clearTimeout(snT); snT = setTimeout(() => s.classList.remove('in'), 2600);
}
function headsUp(t, b) {
  GP = "h"; GN = 0; hu.innerHTML = `<div class="hu">${mark(36)}<div style="flex:1"><small>Orbe · maintenant</small><b>${t}</b><p>${b}</p></div></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => hu.classList.add('in'))); vib([10, 40, 10]);
  clearTimeout(huT); huT = setTimeout(() => hu.classList.remove('in'), 4400);
}
function confetti(cv) {
  if (!cv) return;
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const C = ['#8b5cff', '#ff4d8d', '#ffb347', '#6cffc4', '#22b8ff', '#f0c48a'], P = Array.from({ length: 130 }, () => ({ x: r.width / 2, y: r.height * .3, vx: (Math.random() - .5) * 13, vy: -Math.random() * 13 - 4, s: 5 + Math.random() * 6, c: C[Math.random() * C.length | 0], a: Math.random() * 6, va: (Math.random() - .5) * .4, q: Math.random() < .55 }));
  let t0 = 0;
  Tick.add(now => {
    if (!t0) t0 = now;
    const t = now - t0; x.clearRect(0, 0, r.width, r.height);
    P.forEach(p => { p.vy += .3; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.globalAlpha = Math.max(0, 1 - t / 2800); x.fillStyle = p.c; if (p.q) x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); else { x.beginPath(); x.arc(0, 0, p.s / 2.4, 0, 7); x.fill(); } x.restore(); });
    if (t >= 2800 || !cv.isConnected) return false;
  });
}

/* ---------- actions ---------- */
/* coach : la réponse s'écrit mot à mot (seul le texte de la bulle change, rien d'autre n'est redessiné) */
function send(t) {
  t = (t || '').trim(); if (!t || U.typing || U.stream) return;
  const now = new Date(), at = clk(now.getHours() + now.getMinutes() / 60), ci = $('#ci');
  S.chat.push({ u: 1, t, at }); U.pop = S.chat.length; U.typing = true; U.draft = ''; if (ci) ci.value = '';
  const r = Coach.reply(t);
  render(); vib(6);
  setTimeout(() => {
    S.chat.push({ t: r.t, c: r.c, at }); U.pop = S.chat.length; U.typing = false; U.sugg = r.s || null;
    U.stream = { i: S.chat.length - 1, w: r.t.split(' '), n: 1 };
    render(); vib([6, 30, 6]);
    let t0 = 0;
    Tick.add(now => {
      const st = U.stream; if (!st) return false;
      if (!t0) t0 = now;
      const n = Math.min(st.w.length, 1 + Math.floor((now - t0) / 38));
      if (n !== st.n) { st.n = n; const e = document.getElementById('strm'); if (e) { e.textContent = st.w.slice(0, n).join(' '); const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight; } }
      if (n >= st.w.length) { U.stream = null; render(); if (r.go) setTimeout(() => coachGo(r.go), 450); return false; }
    });
  }, 450 + Math.min(900, r.t.length * 5));
}
function coachGo(o) {
  if (o == 'breath') { openLayer('breath'); return; }
  if (o == 'sp') { U.sheet = { t: 'sport' }; render(); return; }
  if (o == 'sync') A.sync();
}
function doSync() { const d = TD(); d.st += Math.round(150 + Math.random() * 500); d.hr = 56 + Math.round(Math.random() * 4); d.hrv = 60 + Math.round(Math.random() * 16); S.bat = Math.max(5, S.bat - 1); S.sync = Date.now(); calc(d); }
const A = {
  tab(v) {
    if (U.qa) qaToggle(false);
    if (v == S.tab && !U.stack.length) { scroll.scrollTo({ top: 0, behavior: 'smooth' }); return true; }
    const f = TABS.findIndex(t => t[0] == S.tab), to = TABS.findIndex(t => t[0] == v);
    vib(6); go(() => { S.tab = v; U.stack = []; }, to > f ? 'r' : 'l'); return true;
  },
  day(v) { S.di = +v; vib(5); GL.poke(); },
  open(v, el) { if (U.qa) qaToggle(false); push(v, el); return true; },
  back() { pop(); return true; },
  coach() { if (U.qa) qaToggle(false); GL.poke(); openLayer('coach'); return true; },
  ask(v) { if (!U.layer) openLayer('coach'); setTimeout(() => send(v), 420); return true; },
  send(v) { send(v || ($('#ci') || {}).value); return true; },
  chatclear() { S.chat = []; U.pop = 1e9; U.sugg = null; U.stream = null; Coach.reset(); },
  lclose() { if (U.layer == 'breath') (U.brT || []).forEach(clearTimeout); if (U.layer == 'result') U.last = null; if (U.layer == 'live') { U.layer = null; return; } U.layer = null; },
  lmin() { U.layer = null; },
  lopen() { U.layer = 'live'; },
  qa() { qaToggle(!U.qa); return true; },
  sp() { if (U.qa) qaToggle(false); U.sheet = { t: 'sport' }; },
  sps(v) { U.sheet = null; U.ses = { i: +v, t0: Date.now(), sim: 0, x: 1, paused: false }; U.layer = 'live'; vib([10, 30, 10]); liveStart(); },
  spp() { const s = U.ses; if (s.paused) { s.t0 = Date.now(); s.paused = false; } else { s.sim = sesSec(); s.paused = true; } vib(10); },
  spx(v) { const s = U.ses; s.sim = sesSec(); s.t0 = Date.now(); s.x = +v; vib(5); },
  spe() {
    const sec = Math.floor(sesSec()), sp = SPORTS[U.ses.i], min = Math.max(1, Math.round(sec / 60)), st = Math.round(sp[3] * min), kc = Math.round(sp[2] * min), hr = Math.round(hrAt(sp[2], sec / 2));
    S.acts.push({ sport: sp[0], ic: sp[1], min, kc, hr, st, day: isoDay(29) }); TD().st += st;
    const xp = 25 + min; S.xp += xp; U.last = { n: sp[0], min, kc, hr, xp }; U.ses = null; U.layer = 'result'; vib([20, 40, 20, 40, 60]);
  },
  breath() { if (U.qa) qaToggle(false); openLayer('breath'); return true; },
  sync() {
    if (U.qa) qaToggle(false);
    if (S.con != 1) { snack('Connecte d’abord ta bague', 'bt', 'd-calm'); return true; }
    if (U.syncing) return true;
    U.syncing = true; render();
    setTimeout(() => { doSync(); U.syncing = false; render(); snack('Synchronisé : données à jour', 'sync', 'd-mint'); }, 1500);
    return true;
  },
  find() { if (U.finding) return true; U.finding = true; vib([90, 60, 90, 60, 90]); snack('Ta bague vibre… regarde autour de toi', 'radar', 'd-calm'); setTimeout(() => { U.finding = false; render(); }, 3200); },
  chg() {
    if (U.chg || S.bat >= 100) return true;
    U.chg = true; render();
    ramp(S.bat, 100, .0125, b => { const v = Math.floor(b); if (v !== S.bat) { S.bat = v; liveSet('bat', v); liveSet('batd', v, dec(v / 100 * 8.5)); } },
      () => { U.chg = null; S.bat = 100; render(); snack('Bague chargée à 100 %', 'bolt', 'd-mint'); vib([10, 30, 10]); });
    return true;
  },
  con() { if (S.con == 1) { S.con = 0; snack('Bague déconnectée', 'bt', 'd-calm'); return; } S.con = 2; render(); setTimeout(() => { S.con = 1; S.sync = Date.now(); render(); snack('Bague connectée', 'bt', 'd-mint'); vib(15); }, 1300); return true; },
  fw() {
    U.fw = 0; U.fwp = 0; U.sheet = { t: 'fw' }; render();
    setTimeout(() => {
      if (!U.sheet || U.sheet.t != 'fw') return;
      U.fw = 1; U.fwp = 1; render();
      ramp(1, 100, .042, p => { if (!U.sheet || U.sheet.t != 'fw') return false; const v = Math.floor(p); if (v !== U.fwp) { U.fwp = v; liveSet('fwp', v); } },
        () => { U.fw = 2; U.fwp = 100; S.fw = '1.5.0'; vib([10, 30, 10]); render(); });
    }, 900);
    return true;
  },
  hand() { S.hand = S.hand == 'G' ? 'D' : 'G'; },
  device() { U.sheet = { t: 'device' }; },
  notifs() { U.unread = false; U.sheet = { t: 'notifs' }; },
  logo() { const l = $('.logo-b'); if (l) { l.classList.remove('hold'); void l.offsetWidth; l.classList.add('hold'); } return true; },
  presenter() { U.sheet = { t: 'presenter' }; },
  fps() { S.fps = S.fps ? 0 : 1; vib(6); fpsMeter(); },
  sim(v) {
    const d = TD();
    if (v == 'short') { d.sl = 5.4; d.hrv = 47; d.hr = 63; d.sc = 58; }
    if (v == 'good') { d.sl = 8.3; d.hrv = 79; d.hr = 55; }
    if (v == 'walk') d.st += 2000;
    if (v == 'stress') d.sc = 82;
    if (v == 'perfect') Object.assign(d, { sl: 8.2, hrv: 84, hr: 53, st: 12400, sc: 16 });
    calc(d); S.di = 29; U.sheet = null;
    if (v == 'low') { S.bat = 12; setTimeout(() => headsUp('Batterie faible', 'Ta bague est à 12 %. Pose-la sur son boîtier ce soir.'), 500); }
    else if (v == 'notif') setTimeout(() => headsUp('Ta nuit est analysée', `${fh(d.sl)} de sommeil, score ${d.ss}. Récupération ${d.rec} : belle journée en vue !`), 500);
    else snack('Simulation appliquée', 'sparkles');
    if (S.done && !cur() && S.tab != 'home' && v != 'low' && v != 'notif') { render(); A.tab('home'); return true; }
  },
  co() { U.co = 1; U.sheet = { t: 'cart' }; },
  add(v) { S.cart[v] = (S.cart[v] || 0) + 1; vib(10); snack('Ajouté au panier', 'bag', 'd-gold'); },
  bundle() { ['box', 'case'].forEach(v => S.cart[v] = (S.cart[v] || 0) + 1); vib(10); snack('Pack voyage ajouté au panier', 'bag', 'd-gold'); },
  prod(v) { U.pq = 1; U.sheet = { t: 'product', id: v }; },
  pq(v) { U.pq = Math.max(1, Math.min(9, U.pq + +v)); },
  padd(v) { S.cart[v] = (S.cart[v] || 0) + U.pq; U.sheet = null; vib(10); snack(`${U.pq > 1 ? U.pq + ' articles ajoutés' : 'Ajouté au panier'}`, 'bag', 'd-gold'); },
  qty(v) { const [i, q] = v.split(':'), n = (S.cart[i] || 0) + +q; if (n > 0) S.cart[i] = n; else delete S.cart[i]; vib(5); },
  pay() { Object.keys(S.cart).forEach(id => { if (id.startsWith('sh') && !S.own.includes(+id.slice(2))) S.own.push(+id.slice(2)); }); S.cart = {}; U.co = 2; S.xp += 10; render(); vib([20, 40, 20]); setTimeout(() => confetti($('#sheet canvas.conf')), 200); return true; },
  cshop() { U.sheet = null; S.bs = 'shop'; if (S.tab != 'style') { render(); A.tab('style'); return true; } },
  bs(v) { S.bs = v; if (v == 'shells' && S.pv == null) S.pv = S.shell; vib(5); },
  pv(v) { S.pv = +v; S.bs = 'shells'; vib(5); scroll.scrollTo({ top: 0, behavior: 'smooth' }); },
  wear(v) { S.shell = +v; vib([10, 30, 10]); snack(`Coque ${SHELLS[+v][0]} installée`, 'check', 'd-gold'); },
  lb(v) { const [k, x] = v.split(':'); S.lab[k] = +x; vib(4); },
  lbled() { S.lab.led = S.lab.led ? 0 : 1; },
  lbcopy() { try { navigator.clipboard.writeText(brief()).then(() => snack('Brief copié', 'copy'), () => snack('Copie impossible ici', 'info')); } catch (e) { snack('Copie impossible ici', 'info'); } return true; },
  goal(v) { S.goals = S.goals.includes(v) ? S.goals.filter(x => x != v) : S.goals.concat(v); vib(6); },
  tn(v) { S.n[v] = S.n[v] ? 0 : 1; vib(6); },
  cyc() { S.cycle = S.cycle ? 0 : 1; vib(6); if (!S.cycle && cur() && cur().k == 'cycle') U.stack.pop(); },
  join(v) { S.join[v] = !S.join[v]; vib(8); snack(S.join[v] ? 'Défi rejoint, bonne chance !' : 'Tu as quitté le défi', 'trophy', 'd-gold'); },
  test() { setTimeout(() => headsUp('Le conseil du coach', tips()[1]), 300); return true; },
  export() { try { navigator.clipboard.writeText(JSON.stringify(S.d)).then(() => snack('Données copiées', 'copy'), () => snack('Copie impossible ici', 'info')); } catch (e) { snack('Copie impossible ici', 'info'); } return true; },
  reset() { U.sheet = { t: 'reset' }; },
  resetok() { S = def(); S.done = 1; U.stack = []; U.sheet = null; U.layer = null; U.pop = 1e9; lastKey = null; snack('Démo réinitialisée', 'reset'); },
  edit() { U.sheet = { t: 'edit' }; },
  age(v) { S.age = Math.max(13, Math.min(99, S.age + +v)); vib(4); },
  per(v) { U.per = v; vib(5); },
  rng(v) { S.rng = +v; vib(5); },
  close() { U.sheet = null; },
  obn() {
    if (S.ob < 3) { S.ob++; vib(6); return; }
    U.pair = 0; vib([10, 30, 10]); go(() => { S.done = 1; S.tab = 'home'; S.con = 1; }, 'r');
    setTimeout(() => snack(`Bienvenue${S.name ? ' ' + S.name : ''} !`, 'sparkles'), 700); return true;
  },
  obp() { if (S.ob > 0) S.ob--; U.pair = 0; },
  skip() { go(() => { S.done = 1; S.tab = 'home'; }, 'r'); return true; },
  pair() { U.pair = 1; render(); setTimeout(() => { U.pair = 2; vib(15); render(); }, 2400); return true; },
  pairgo() { U.pair = 3; render(); setTimeout(() => { U.pair = 4; S.con = 1; S.sync = Date.now(); vib([20, 40, 20]); render(); }, 1700); return true; }
};

/* ---------- événements ---------- */
let lpT = 0, lpFired = false, ptrMoved = false;
const RIPPLE = '.btn,.chip,.ib,.li,.cb,.wd,.dk,.gc,.prod,.nc,.act,.ask,.story,.demo-g button,.lbtn,.send,.rpill,.spb,.actb,.seg button,.qty button,.stp button';
document.addEventListener('pointerdown', e => {
  ptrMoved = false;
  const r = app.getBoundingClientRect(); U.ox = e.clientX - r.left; U.oy = e.clientY - r.top;
  const t = e.target.closest(RIPPLE);
  if (t && !t.disabled) {
    const b = t.getBoundingClientRect(), d = Math.max(b.width, b.height) * 2.2, s = document.createElement('span');
    s.className = 'rpl'; s.setAttribute('data-rt', ''); s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - b.left - d / 2}px;top:${e.clientY - b.top - d / 2}px`;
    if (getComputedStyle(t).position == 'static') t.style.position = 'relative';
    t.appendChild(s); setTimeout(() => s.remove(), 650);
  }
  const lg = e.target.closest('.logo-b');
  if (lg) { lpFired = false; lpT = setTimeout(() => { lpFired = true; lg.classList.add('hold'); vib([15, 30, 15]); U.sheet = { t: 'presenter' }; render(); }, 600); }
  const ch = e.target.closest('.chart'); if (ch) scrub(ch, e);
}, { passive: true });
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { clearTimeout(lpT); if (scrubCh) { const c = scrubCh; setTimeout(() => { if (scrubCh === c) { c.classList.remove('act'); c.querySelectorAll('.bar.sel').forEach(b => b.classList.remove('sel')); scrubCh = null; } }, 1600); } }));
document.addEventListener('click', e => {
  if (ptrMoved) { ptrMoved = false; e.preventDefault(); e.stopPropagation(); return; }
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const a = el.dataset.a; if (a == 'logo' && lpFired) { lpFired = false; return; }
  const f = A[a]; if (!f) return;
  e.preventDefault();
  if (f(el.dataset.v, el, e) !== true) render();
});
document.addEventListener('input', e => {
  const t = e.target, i = t.dataset.i;
  if (t.id == 'ci') { U.draft = t.value.trim(); const b = $('.send'); if (b) b.disabled = !U.draft; return; }
  if (i == 'name') { S.name = t.value.slice(0, 20); render(); }
  if (i == 'cs' && t.value) { S.cs = t.value; render(); }
  save();
});
document.addEventListener('keydown', e => {
  if (e.key == 'Enter' && e.target.id == 'ci') send(e.target.value);
  if (e.key == 'Escape') backBtn();
});

/* courbes : valeur au doigt */
let scrubCh = null, lastI = -1;
function scrub(ch, e) {
  const pl = ch.querySelector('.plot'); if (!pl) return;
  if (!ch._d) ch._d = { y: JSON.parse(ch.dataset.y), t: JSON.parse(ch.dataset.t || '[]') };
  const r = pl.getBoundingClientRect(), cr = ch.getBoundingClientRect(), n = +ch.dataset.n, bar = ch.dataset.mode == 'bar';
  const fx = Math.max(0, Math.min(.9999, (e.clientX - r.left) / r.width)), i = bar ? Math.floor(fx * n) : Math.round(fx * (n - 1));
  const x = (bar ? (i + .5) / n : (n < 2 ? .5 : i / (n - 1))) * r.width + (r.left - cr.left), y = ch._d.y[i] * r.height + (r.top - cr.top);
  ch.querySelector('.cur').style.cssText = `left:${x}px;top:${r.top - cr.top}px;height:${r.height}px`;
  ch.querySelector('.cdot').style.cssText = `left:${x}px;top:${y}px`;
  const tip = ch.querySelector('.tip'); tip.innerHTML = ch._d.t[i] || ''; tip.style.left = Math.max(56, Math.min(cr.width - 56, x)) + 'px'; tip.style.top = y + 'px';
  ch.classList.add('act'); if (bar) ch.querySelectorAll('.bar').forEach((b, k) => b.classList.toggle('sel', k == i));
  if (i !== lastI) { lastI = i; vib(3); }
  scrubCh = ch;
}
document.addEventListener('pointermove', e => { const ch = e.target.closest && e.target.closest('.chart'); if (ch && (e.pointerType != 'mouse' || e.buttons || true)) scrub(ch, e); }, { passive: true });
document.addEventListener('pointerout', e => { if (e.pointerType == 'mouse' && scrubCh && !scrubCh.contains(e.relatedTarget)) { scrubCh.classList.remove('act'); scrubCh.querySelectorAll('.bar.sel').forEach(b => b.classList.remove('sel')); scrubCh = null; } });

/* défilement : barre du haut en verre, dock qui se cache */
let lastY = 0;
function onScroll() {
  const y = scroll.scrollTop; app.classList.toggle('scrolled', y > 8);
  if (y > lastY + 6 && y > 140) app.classList.add('dock-hide'); else if (y < lastY - 6 || y < 60) app.classList.remove('dock-hide');
  lastY = y;
}
scroll.addEventListener('scroll', onScroll, { passive: true });

/* glisser entre onglets, glisser depuis le bord pour revenir, tirer pour synchroniser */
let sw = null, pr = null;
const NOSWIPE = '.hs,.chips,.chart,.r3,.week,.seg,.sws,input,.gl';
scroll.addEventListener('touchstart', e => {
  const t = e.touches[0];
  sw = (S.done && !U.layer && !U.sheet && !e.target.closest(NOSWIPE)) ? { x: t.clientX, y: t.clientY, t: Date.now() } : null;
  ptrStart(t.clientY, e.target);
}, { passive: true });
scroll.addEventListener('touchmove', e => ptrMove(e.touches[0].clientY, e), { passive: false });
scroll.addEventListener('touchend', e => {
  ptrEnd();
  if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y, x0 = sw.x - app.getBoundingClientRect().left; sw = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > 50) return;
  if (cur()) { if (dx > 0 && x0 < 40) pop(); return; }
  const i = TABS.findIndex(x => x[0] == S.tab) + (dx < 0 ? 1 : -1); if (i >= 0 && i < TABS.length) A.tab(TABS[i][0]);
}, { passive: true });
scroll.addEventListener('mousedown', e => ptrStart(e.clientY, e.target));
window.addEventListener('mousemove', e => { if (pr) ptrMove(e.clientY, e); });
window.addEventListener('mouseup', () => ptrEnd());
function ptrStart(y, target) {
  if (!S.done || cur() || !['home', 'bilan'].includes(S.tab) || scroll.scrollTop > 0 || U.syncing || target.closest('.chart,.r3,.week,.hs,.chips,.gl')) { pr = null; return; }
  pr = { y0: y, d: 0 };
}
function ptrMove(y, e) {
  if (!pr) return;
  pr.d = Math.max(0, (y - pr.y0) * .5);
  if (pr.d > 6) { if (e && e.cancelable) e.preventDefault(); ptrMoved = true; }
  const p = Math.min(1, pr.d / 70);
  ptrEl.style.cssText = `transform:translateY(${Math.min(pr.d, 96) - 60}px) scale(${.6 + p * .4});opacity:${p}`;
  ptrEl.firstElementChild.style.transform = `rotate(${p * 300}deg)`;
  view.style.transform = `translateY(${Math.min(pr.d, 96) * .55}px)`;
}
function ptrEnd() {
  if (!pr) return; const okk = pr.d > 70; pr = null;
  view.style.transition = 'transform .6s cubic-bezier(.34,1.56,.64,1)'; view.style.transform = ''; setTimeout(() => { view.style.transition = ''; }, 600);
  if (okk) { ptrEl.classList.add('run'); ptrEl.style.cssText = 'transform:translateY(16px) scale(1);opacity:1;transition:transform .4s'; vib(14); A.sync(); setTimeout(() => { ptrEl.classList.remove('run'); ptrEl.style.cssText = 'transition:transform .4s,opacity .4s'; }, 1600); }
  else ptrEl.style.cssText = 'transition:transform .3s,opacity .3s';
}

/* panneaux : glisser vers le bas pour fermer */
let sd = null;
sheet.addEventListener('pointerdown', e => { const h = e.target.closest('.handle'); if (!h) return; sd = { y: e.clientY, d: 0 }; sheet.classList.add('drag'); h.setPointerCapture(e.pointerId); });
sheet.addEventListener('pointermove', e => { if (!sd) return; sd.d = Math.max(0, e.clientY - sd.y); sheet.querySelector('.panel').style.transform = `translateY(${sd.d}px)`; });
const sdEnd = () => { if (!sd) return; const d = sd.d; sd = null; sheet.classList.remove('drag'); sheet.querySelector('.panel').style.transform = ''; if (d > 110) closeSheet(); };
sheet.addEventListener('pointerup', sdEnd); sheet.addEventListener('pointercancel', sdEnd);

/* bouton retour (Android) et touche Échap */
function backBtn() {
  if (U.qa) { qaToggle(false); return true; }
  if (U.sheet) { closeSheet(); return true; }
  if (U.layer) { A.lclose(); render(); return true; }
  if (cur()) { pop(); return true; }
  if (S.done && S.tab != 'home') { A.tab('home'); return true; }
  if (!S.done && S.ob > 0) { S.ob--; U.pair = 0; render(); return true; }
  return false;
}
try { const CA = (window.capacitorApp && window.capacitorApp.App) || (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App); if (CA && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) CA.addListener('backButton', () => { if (!backBtn()) CA.exitApp(); }); } catch (e) { }

/* ---------- compteur d'images (mode présentateur) ----------
   Mesure les vraies images affichées par l'écran : moyenne par seconde, pire image, et saccades
   (images de plus de 25 ms, celles qu'on voit). Mis à jour deux fois par seconde. */
let fpsEl = null;
function fpsMeter() {
  if (!S.fps) { if (fpsEl) { fpsEl.remove(); fpsEl = null; } return; }
  if (fpsEl) return;
  fpsEl = document.createElement('div'); fpsEl.id = 'fps'; app.appendChild(fpsEl);
  let last = 0, t0 = 0, n = 0, worst = 0, jank = 0;
  const f = now => {
    if (!fpsEl) return;
    requestAnimationFrame(f);
    if (last) { const dt = now - last; n++; worst = Math.max(worst, dt); if (dt > 25) jank++; }
    last = now; if (!t0) t0 = now;
    if (now - t0 >= 500) {
      const fps = Math.round(n * 1000 / (now - t0));
      fpsEl.innerHTML = `<b class="${fps >= 55 ? 'ok' : fps >= 40 ? 'mid' : 'bad'}">${fps}</b> i/s · pire ${Math.round(worst)} ms · ${jank} saccade${jank > 1 ? 's' : ''}`;
      t0 = now; n = 0; worst = 0; jank = 0;
    }
  };
  requestAnimationFrame(f);
}

/* ---------- démarrage ---------- */
function init() {
  const QA = [['sp', 'flame', 'Séance', 'd-act'], ['breath', 'wind', 'Respirer', 'd-calm'], ['coach', 'sparkles', 'Coach', 'd-aur'], ['sync', 'sync', 'Synchro', 'd-mint']], ang = [155, 115, 65, 25];
  const dk = t => `<button class="dk ${t[3]}" data-a="tab" data-v="${t[0]}" aria-label="${t[2]}"><span class="dki">${ic(t[1], 22, "o")}${icf(t[1], 22, "f")}</span><span class="dkl">${t[2]}</span></button>`;
  dock.innerHTML = `<i class="dk-ind"></i><div class="dk-s">${TABS.slice(0, 2).map(dk).join('')}</div><div class="dk-c"><button class="orbbtn" data-a="qa" aria-label="Actions rapides"><span class="pl">${ic('plus', 26)}</span></button></div><div class="dk-s">${TABS.slice(2).map(dk).join('')}</div>`;
  qaEl.innerHTML = `<div class="scrim" data-a="qa"></div>` + QA.map((q, i) => { const a = ang[i] * Math.PI / 180; return `<button class="qb ${q[3]}" style="--i:${i};--x:${Math.round(Math.cos(a) * 122)}px;--y:${Math.round(-Math.sin(a) * 122)}px" data-a="${q[0]}"><i>${ic(q[1], 24)}</i><b>${q[2]}</b></button>`; }).join('');
  ptrEl.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="2.6"/><circle cx="12" cy="12" r="9" fill="none" stroke="#6cffc4" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="40 100" transform="rotate(-90 12 12)"/></svg>`;
  GP = "x"; GN = 0; splash.innerHTML = `<div class="sp-b"></div><div class="mk">${mark(104, true)}<span class="wm">${wordmark(30)}</span><span class="tag2">Ton cercle, ton rythme</span></div>`;
  splash.addEventListener('click', boot);
  setTimeout(warmUI, 1280); setTimeout(boot, 1750);
  render(); fpsMeter();
}
/* Pendant l'écran de démarrage (quand il ne reste que des animations jouées par la carte graphique) : le coach,
   la respiration et les panneaux sont construits une fois en coulisse, invisibles, puis jetés. Le code, la police
   et la mise en page sont ainsi prêts : la première ouverture ne saccade plus. */
function warmUI() {
  if (booted) return;
  const hide = 'visibility:hidden;pointer-events:none', mk = (box, h) => { const w = document.createElement('div'); w.style.cssText = hide; w.className = 'full'; w.innerHTML = h; box.appendChild(w); return w; };
  const one = f => { try { return f(); } catch (e) { return ''; } };
  GP = 'w'; GN = 0;
  const a = mk(layer, ['coach', 'breath'].map(k => `<div class="lc">${one(() => LAYERS[k]())}</div>`).join(''));
  const b = mk(sheet, ['device', 'notifs', 'sport'].map(k => `<div class="panel"><div class="pc">${one(() => SHEETS[k]({ t: k }).body)}</div></div>`).join(''));
  a.offsetHeight; a.remove(); b.remove();
}
/* Fin de l'écran de démarrage : la 3D est préparée pendant qu'il est encore là, puis l'accueil s'anime. */
let booted = false;
function boot() {
  if (booted) return;
  try { GL.warm(stageQ()); } catch (e) { console.error(e); }
  booted = true; GL.wake();
  requestAnimationFrame(() => { splash.classList.add('out'); app.classList.remove('boot'); });
  setTimeout(() => { splash.innerHTML = ''; }, 800); // fini de s'effacer : ses animations s'arrêtent
}
GL.cover = () => !booted || !!layer.querySelector('.full.in');
document.fonts && document.fonts.load('600 20px Outfit').finally(init) || init();

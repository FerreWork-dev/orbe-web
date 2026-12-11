'use strict';
/* Orbe — 3D : la sphère vivante (shader maison) et la bague (studio éclairé). Three.js r128 en local. */

/* Horloge commune : une seule boucle d'images pour toute l'appli, plafonnée à
   60 par seconde (un écran 120/144 Hz d'iPhone ou de PC n'en dessine pas plus).
   Une fonction ajoutée reçoit l'heure de l'image ; elle se retire en renvoyant false. */
const Tick = (() => {
  const fns = new Set(), STEP = 1000 / 60;
  let raf = 0, next = 0;
  const loop = now => {
    if (!fns.size) { raf = 0; return; }
    raf = requestAnimationFrame(loop);
    if (now < next - 2) return;
    next = Math.max(next + STEP, now + STEP / 2);
    for (const f of [...fns]) { let r; try { r = f(now); } catch (e) { r = false; console.error(e); } if (r === false) fns.delete(f); }
  };
  return {
    add(f) { fns.add(f); if (!raf) { next = 0; raf = requestAnimationFrame(loop); } return f; },
    del(f) { fns.delete(f); }
  };
})();

const GL = (() => {
  /* Le contexte 3D créé pour le test sert ensuite au premier dessin : jeté, il serait détruit plus tard
     par le ramasse-miettes, ce qui bloque l'appli de longues millisecondes en pleine navigation. */
  let OK = null, spare = null;
  const CTX = { antialias: true, alpha: true };
  const ok = () => {
    if (OK !== null) return OK;
    try { const c = document.createElement('canvas'), g = window.THREE && (c.getContext('webgl2', CTX) || c.getContext('webgl', CTX)); OK = !!g; if (g) spare = { c, g }; } catch (e) { OK = false; }
    return OK;
  };
  const newR = () => { const o = Object.assign({}, CTX); if (spare) { o.canvas = spare.c; o.context = spare.g; spare = null; } return new THREE.WebGLRenderer(o); };
  const DPR = (m = 2) => Math.min(m, window.devicePixelRatio || 1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Rien n'est dessiné pour rien : ni hors de l'écran, ni sous un calque plein écran (cover, réglé par app.js).
     Une 3D qui n'a rien à faire quitte la boucle d'images ; elle y revient quand elle réapparaît (wake). */
  const api = { cover: () => false };
  const seen = new WeakMap(), wakes = new WeakMap();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { seen.set(e.target, e.isIntersecting); if (e.isIntersecting) { const f = wakes.get(e.target); if (f) f(); } })) : null;
  const watch = (el, wake) => { seen.set(el, true); wakes.set(el, wake); if (io) { io.unobserve(el); io.observe(el); } };
  const shown = el => seen.get(el) !== false && !api.cover();

  /* ================= sphère vivante ================= */
  const NOISE = `vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;
  const VS = `uniform float t,amp,sp,press;varying vec3 vN;varying float vZ;varying vec3 vV;${NOISE}
float nz(vec3 p){return snoise(p*0.9+vec3(0.0,t*0.22*sp,t*0.12*sp));}
void main(){vec3 p=normalize(position);vec3 tg=normalize(cross(p,abs(p.y)<0.99?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0)));vec3 bt=cross(p,tg);
float k=amp*0.9*(1.0+press*1.4),b=1.0+press*0.05;vec3 p1=normalize(p+tg*0.015);vec3 p2=normalize(p+bt*0.015);
float n0=nz(p);vec3 q0=p*(b+n0*k);vec3 q1=p1*(b+nz(p1)*k);vec3 q2=p2*(b+nz(p2)*k);
vec3 nn=normalize(cross(q1-q0,q2-q0));if(dot(nn,q0)<0.0)nn=-nn;
vZ=n0;vec4 mv=modelViewMatrix*vec4(q0,1.0);vN=normalize(normalMatrix*nn);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`;
  const FS = `uniform vec3 c1,c2,c3;uniform float t;varying vec3 vN;varying float vZ;varying vec3 vV;
void main(){vec3 N=normalize(vN);vec3 V=normalize(vV);float fr=pow(1.0-max(dot(N,V),0.0),2.2);
float g=N.y*0.55+N.x*0.3+vZ*0.6;vec3 col=mix(c3,c2,smoothstep(-0.8,0.25,g));col=mix(col,c1,smoothstep(0.2,0.95,g));
vec3 L=normalize(vec3(-0.45,0.7,0.6));col*=0.62+max(dot(N,L),0.0)*0.45;vec3 H=normalize(L+V);col+=pow(max(dot(N,H),0.0),46.0)*0.7;
col+=fr*mix(c2,c1,0.4)*1.25;gl_FragColor=vec4(col,1.0);}`;

  let O = null;
  function orbInit() {
    const R = newR();
    R.setPixelRatio(DPR(1.75)); R.setClearColor(0, 0);
    const scn = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .1, 20); cam.position.z = 4.3;
    const u = { t: { value: 0 }, c1: { value: new THREE.Color('#EBD3CD') }, c2: { value: new THREE.Color('#B07A73') }, c3: { value: new THREE.Color('#7E4F4B') }, amp: { value: .15 }, sp: { value: 1 }, press: { value: 0 } };
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 12), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS }));
    scn.add(mesh);
    O = { R, scn, cam, u, mesh, tg: { c: ['#EBD3CD', '#B07A73', '#7E4F4B'].map(c => new THREE.Color(c)), amp: .15, sp: 1 }, press: 0, on: false, t: 0, last: 0, drawn: false, el: null };
    R.domElement.addEventListener('pointerdown', () => { O.press = 1; });
    return O;
  }
  function orbDraw(G, now, force) {
    const u = G.u, k = .045, dt = G.last ? Math.min(50, now - G.last) : 16.7; G.last = now;
    u.c1.value.lerp(G.tg.c[0], k); u.c2.value.lerp(G.tg.c[1], k); u.c3.value.lerp(G.tg.c[2], k);
    u.amp.value += (G.tg.amp - u.amp.value) * k; u.sp.value += (G.tg.sp - u.sp.value) * k;
    G.press *= .92; u.press.value = G.press;
    if (!reduce) G.t += dt / 1000;
    u.t.value = G.t; G.mesh.rotation.y = G.t * .12; G.mesh.rotation.z = Math.sin(G.t * .2) * .1;
    G.R.render(G.scn, G.cam); G.drawn = true;
  }
  function orb(host, m) {
    if (!ok()) return false;
    const G = O || orbInit();
    G.tg.c = m.c.map(c => new THREE.Color(c)); G.tg.amp = m.amp; G.tg.sp = m.sp;
    /* première image : directement l'humeur du jour, sans transition depuis les réglages de départ */
    if (!G.drawn) { const u = G.u; u.c1.value.copy(G.tg.c[0]); u.c2.value.copy(G.tg.c[1]); u.c3.value.copy(G.tg.c[2]); u.amp.value = m.amp; u.sp.value = m.sp; }
    const sz = host.clientWidth || 250;
    if (G.el !== host || !G.R.domElement.isConnected) { G.R.setSize(sz, sz); host.appendChild(G.R.domElement); G.el = host; watch(G.R.domElement, () => orbArm(G)); }
    orbArm(G);
    return true;
  }
  function orbArm(G) {
    if (G.on) return;
    G.on = true; G.last = 0;
    Tick.add(now => {
      if (!G.R.domElement.isConnected || !shown(G.R.domElement)) { G.on = false; return false; }
      orbDraw(G, now);
    });
  }
  const poke = () => { if (O) O.press = 1; };

  /* ================= bague 3D ================= */
  function studio() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#f5efe6'); g.addColorStop(.42, '#97908a'); g.addColorStop(.56, '#4a4560'); g.addColorStop(1, '#100e1c');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    x.filter = 'blur(16px)';
    x.fillStyle = '#fff'; [[80, 50, 260, 90], [600, 30, 300, 70], [860, 160, 120, 230], [320, 300, 280, 40]].forEach(r => x.fillRect(...r));
    x.fillStyle = '#ffd9a8'; x.fillRect(430, 190, 160, 54);
    x.fillStyle = '#b9a6ff'; x.fillRect(40, 330, 200, 40);
    x.filter = 'none';
    return c;
  }
  function rig(R) {
    const scn = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50); cam.position.set(0, 0, 5.6);
    const tex = new THREE.CanvasTexture(studio()); tex.mapping = THREE.EquirectangularReflectionMapping; tex.encoding = THREE.sRGBEncoding;
    const pm = new THREE.PMREMGenerator(R); scn.environment = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose();
    const k = new THREE.DirectionalLight(0xffffff, .6); k.position.set(2, 3, 4); scn.add(k);
    const rim = new THREE.DirectionalLight(0xc9b6ff, .55); rim.position.set(-3, 1, -2); scn.add(rim);
    const spin = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.x = 1.12; spin.add(tilt); scn.add(spin);
    return { R, scn, cam, spin, tilt, model: null, shape: '', mat: null, tgCol: null };
  }
  function mkRenderer() {
    const R = newR();
    R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.08; R.setClearColor(0, 0);
    return R;
  }
  function prof(ri, ro, hw, cr) {
    const p = [], a = (cx, cy, s, e) => { for (let i = 0; i <= 6; i++) { const t = s + (e - s) * i / 6; p.push(new THREE.Vector2(cx + Math.cos(t) * cr, cy + Math.sin(t) * cr)); } };
    a(ri + cr, -hw + cr, Math.PI, 1.5 * Math.PI); a(ro - cr, -hw + cr, 1.5 * Math.PI, 2 * Math.PI); a(ro - cr, hw - cr, 0, .5 * Math.PI); a(ri + cr, hw - cr, .5 * Math.PI, Math.PI);
    p.push(p[0].clone()); return p;
  }
  const lin = c => new THREE.Color(c).convertSRGBToLinear();
  function build(G, q) {
    if (G.model) { G.tilt.remove(G.model); G.model.traverse(o => { o.geometry && o.geometry.dispose(); }); }
    const m = new THREE.Group(), hw = [.2, .24, .3][q.w], f = q.f, seg = q.t == 2 ? 24 : 160;
    const M = new THREE.MeshPhysicalMaterial({ color: lin(q.c), metalness: [.35, .9, 1, .55][f], roughness: [.5, .14, .38, .2][f], clearcoat: [0, .8, 0, 1][f], clearcoatRoughness: .08, side: THREE.DoubleSide, flatShading: q.t == 2 });
    const D = new THREE.MeshStandardMaterial({ color: 0x15131f, metalness: .5, roughness: .4, side: THREE.DoubleSide });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9b45a, metalness: 1, roughness: .18 }), dk = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .9 });
    const tor = (y, r, mt) => { const t = new THREE.Mesh(new THREE.TorusGeometry(1.002, r, 8, 200), mt); t.rotation.x = Math.PI / 2; t.position.y = y; return t; };
    m.add(new THREE.Mesh(new THREE.LatheGeometry(prof(.86, .945, hw - .005, .04), seg), D), new THREE.Mesh(new THREE.LatheGeometry(prof(.935, 1, hw, .045), seg), M));
    if (q.a == 2) m.add(tor(0, .012, gold));
    if (q.a == 3) m.add(tor(hw * .55, .007, gold), tor(-hw * .55, .007, gold));
    if (q.a == 1) { const s = new THREE.Mesh(new THREE.SphereGeometry(.065, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xf4efff, metalness: 0, roughness: .02, clearcoat: 1 })); s.scale.set(.5, 1, 1); s.position.set(1, 0, 0); m.add(s); }
    if (q.t == 1) [-.4, 0, .4].forEach(v => m.add(tor(v * hw * 1.6, .004, dk)));
    if (q.t == 3) { const bg = new THREE.SphereGeometry(.04, 16, 12); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * Math.PI, b = new THREE.Mesh(bg, M); b.position.set(Math.cos(a), 0, Math.sin(a)); m.add(b); } }
    [-.09, 0, .09].forEach(y => { const s = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshStandardMaterial({ color: q.led ? 0x1dffa0 : 0x0b0b0e, emissive: q.led ? 0x1dffa0 : 0, emissiveIntensity: 1.6, metalness: .3, roughness: .2 })); s.position.set(y, 0, -.855); s.scale.set(1, 1, .6); m.add(s); });
    G.model = m; G.mat = M; G.tilt.add(m); G.dirty = true;
  }
  const shapeKey = q => [q.w, q.f, q.t, q.a, q.led].join();
  function apply(G, q, tween) {
    const sk = shapeKey(q);
    if (G.shape !== sk || !G.model) { build(G, q); G.shape = sk; G.tgCol = null; return; }
    const c = lin(q.c);
    if (tween) G.tgCol = c; else { G.mat.color.copy(c); G.dirty = true; }
  }

  /* bague en direct (on la fait tourner au doigt, avec inertie) */
  let L = null;
  function ringMake() {
    if (L) return L;
    L = rig(mkRenderer()); L.R.setPixelRatio(DPR()); L.drag = { x: 0, y: 0, v: 0, dn: false, lx: 0, ly: 0 }; L.on = false; L.el = null;
    const el = L.R.domElement, d = L.drag;
    el.addEventListener('pointerdown', e => { d.dn = true; d.lx = e.clientX; d.ly = e.clientY; d.v = 0; el.setPointerCapture(e.pointerId); vib(4); ringArm(); });
    el.addEventListener('pointermove', e => { if (!d.dn) return; const dx = (e.clientX - d.lx) * .012; d.x += dx; d.v = dx; d.y += (e.clientY - d.ly) * .008; d.lx = e.clientX; d.ly = e.clientY; });
    const up = () => { d.dn = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return L;
  }
  /* La bague ne se redessine que si elle bouge (doigt, élan, couleur qui change) :
     immobile, elle quitte la boucle d'images et ne coûte plus rien. */
  function ringDraw(force) {
    const d = L.drag, col = L.tgCol;
    let moving = force || L.dirty || d.dn || Math.abs(d.v) > .0004 || Math.abs(d.y) > .002;
    if (!d.dn) { d.x += d.v; d.v *= .94; d.y *= .9; }
    d.y = Math.max(-.5, Math.min(.5, d.y));
    if (col) { const c = L.mat.color; c.lerp(col, .1); if (Math.abs(c.r - col.r) + Math.abs(c.g - col.g) + Math.abs(c.b - col.b) < .004) { c.copy(col); L.tgCol = null; } moving = true; }
    if (!moving) return false;
    L.dirty = false;
    L.spin.rotation.y = .55 + d.x; L.tilt.rotation.x = 1.12 + d.y; L.spin.position.y = 0;
    L.R.render(L.scn, L.cam);
    return true;
  }
  function ringSize(sz) { if (L.sz !== sz) { L.sz = sz; L.R.setSize(sz, sz); L.cam.aspect = 1; L.cam.updateProjectionMatrix(); L.dirty = true; } }
  function ringLive(host, q) {
    if (!ok()) return false;
    ringMake();
    apply(L, q, L.el && L.R.domElement.isConnected);
    const sz = host.clientWidth || 260;
    if (L.el !== host || !L.R.domElement.isConnected) {
      ringSize(sz); host.appendChild(L.R.domElement); L.el = host; watch(L.R.domElement, ringArm);
      /* entrée : la bague arrive en tournant, freine et s'arrête de face */
      const d = L.drag; d.x = reduce ? 0 : -2.1; d.v = reduce ? 0 : .126; d.y = 0; L.dirty = true;
    }
    ringArm();
    return true;
  }
  function ringArm() {
    if (!L || L.on) return;
    L.on = true;
    Tick.add(() => {
      if (!L.R.domElement.isConnected || !shown(L.R.domElement) || !ringDraw(false)) { L.on = false; return false; }
    });
  }
  /* après l'écran de démarrage ou un calque : la 3D visible reprend */
  const wake = () => { if (O && O.el && O.R.domElement.isConnected) orbArm(O); if (L && L.el && L.R.domElement.isConnected) ringArm(); };

  /* images fixes (vignettes), mises en cache */
  let SH = null; const cache = new Map();
  function snap(q, z) {
    const k = JSON.stringify([q, z]);
    if (cache.has(k)) return cache.get(k);
    if (!SH) { SH = rig(mkRenderer()); SH.R.setPixelRatio(1); }
    apply(SH, q, false);
    const px = Math.round(z * DPR());
    SH.R.setSize(px, px, false); SH.cam.aspect = 1; SH.cam.updateProjectionMatrix();
    SH.spin.rotation.y = .55; SH.spin.position.y = 0; SH.tilt.rotation.x = 1.12;
    SH.R.render(SH.scn, SH.cam);
    const u = SH.R.domElement.toDataURL('image/png'); cache.set(k, u); return u;
  }
  /* Tout le travail lourd (compilation des programmes, éclairage studio, vignettes) se fait
     pendant l'écran de démarrage, pas à la première ouverture d'un onglet. */
  function warm(ringQ0, snaps) {
    if (!ok()) return;
    if (O && !O.drawn) orbDraw(O, performance.now());
    if (ringQ0) { ringMake(); apply(L, ringQ0, false); ringSize(270); L.R.compile(L.scn, L.cam); ringDraw(true); }
    (snaps || []).forEach(a => snap(a[0], a[1]));
  }
  return Object.assign(api, { ok, orb, poke, ringLive, snap, warm, wake });
})();

/* Bague : version 3D en direct, vignette 3D, ou dessin SVG si la 3D est indisponible. */
const ringQ = (c, o = {}) => ({ c, w: o.w ?? 1, f: o.f ?? 1, t: o.t ?? 0, a: o.a ?? 0, led: o.led ?? 1 });
function ring3(q, z = 250) {
  return GL.ok() ? `<div class="r3" style="width:${z}px;height:${z}px" data-o='${JSON.stringify(q)}'></div>` : ringSvg(q.c, z);
}
/* Photos de la bague : rendues une fois pour toutes (tools/make-images.mjs) et fournies avec l'appli ;
   une forme sur mesure de l'Atelier est seule calculée sur place. */
function ringImg(q, z = 90) {
  const i = SHELLS.findIndex(s => s[1] == q.c), std = q.w == 1 && q.f == 1 && !q.t && !q.a && q.led == 1;
  if (i >= 0 && std) return `<img alt="" width="${z}" height="${z}" src="img/rings/${i}.webp" decoding="async" draggable="false">`;
  return GL.ok() ? `<img alt="" width="${z}" height="${z}" src="${GL.snap(q, z)}" draggable="false">` : ringSvg(q.c, z);
}
function ringSvg(c, z) {
  return `<svg width="${z}" height="${z}" viewBox="0 0 200 200"><defs><linearGradient id="rsv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs><ellipse cx="100" cy="100" rx="72" ry="72" fill="${c}"/><ellipse cx="100" cy="100" rx="72" ry="72" fill="url(#rsv)"/><circle cx="100" cy="100" r="53" fill="#0d0b1c"/><circle cx="100" cy="100" r="53" fill="none" stroke="${c}" stroke-opacity=".5" stroke-width="3"/></svg>`;
}

const $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 599px)');
const hasGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();

// One data source: the plain lists below. The 3D view reads them.
const LAYERS = [...document.querySelectorAll('.layer')].map(l => ({ i: +l.dataset.layer, name: l.querySelector('h3').textContent, desc: l.querySelector('div p').textContent }));
const PARTS = [...document.querySelectorAll('.part')].map(p => ({
  id: p.dataset.id, status: p.dataset.status, layer: +p.closest('.layer').dataset.layer,
  name: p.querySelector('h4').firstChild.textContent.trim(), statusText: p.querySelector('.status').textContent,
  rows: [...p.querySelectorAll('dt')].map(dt => [dt.textContent, dt.nextElementSibling.textContent])
}));
const byId = Object.fromEntries(PARTS.map(p => [p.id, p]));
const REQS = [...document.querySelectorAll('.request')].map((r, k) => ({
  id: r.dataset.req, k, color: r.dataset.color, stops: r.dataset.stops.split(' ').map(id => byId[id]),
  name: r.querySelector('h3').textContent.trim(), steps: r.querySelector('ol').innerHTML
}));
document.querySelectorAll('.request').forEach((r, k) => r.style.setProperty('--c', REQS[k].color));
REQS.forEach(r => r.stops.forEach(p => (p.by ||= []).push(r)));

// legend: one toggle per request type
const legend = $('#legend'), follow = $('#follow');
let followed = null, onFollow = () => {};
REQS.forEach(r => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'req'; b.dataset.req = r.id;
  b.style.setProperty('--c', r.color); b.setAttribute('aria-pressed', 'false');
  b.innerHTML = '<i></i>'; b.append(r.name);
  b.addEventListener('click', () => setFollow(followed === r ? null : r));
  legend.append(b);
});
function setFollow(r, quiet) {
  followed = r;
  legend.querySelectorAll('.req').forEach(b => b.setAttribute('aria-pressed', String(!!r && b.dataset.req === r.id)));
  follow.innerHTML = r ? `<p><strong>${r.name}</strong>, in the order it really runs:</p><ol>${r.steps}</ol>` : '<p>Showing all six. Each color is one kind of request.</p>';
  const h = r ? '#follow=' + r.id : '';
  if (!quiet && location.hash !== h) history.replaceState(null, '', h || location.pathname);
  onFollow();
}
const fromHash = () => { const m = /follow=([a-z]+)/.exec(location.hash); return m ? REQS.find(r => r.id === m[1]) || null : null; };

let started = false;
function maybeStart() {
  if (started || small.matches) return;
  started = true;
  if (!hasGL) { $('#stage').insertAdjacentHTML('beforeend', '<p class="fail">Your browser cannot show the 3D view. Every part is listed below.</p>'); return; }
  init3D().catch(err => { console.warn('3D view failed:', err); $('#stage').insertAdjacentHTML('beforeend', '<p class="fail">The 3D view could not load. Every part is listed below.</p>'); });
}
small.addEventListener('change', maybeStart);
maybeStart();
setFollow(fromHash(), true);

async function init3D() {
  const T = await import('three');
  const stage = $('#stage'), labelsEl = $('#labels'), card = $('#ncard');
  const PW = 24, PD = 4.6, GAP = 4.3, LY = i => (2.5 - i) * GAP;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setClearColor(0, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true'); stage.prepend(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 500);

  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const glow = (color, s, o) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); sp.scale.setScalar(s); return sp; };

  // six translucent layer planes
  LAYERS.forEach(L => {
    const g = new T.Group(); g.position.y = LY(L.i); scene.add(g);
    const plate = new T.Mesh(new T.PlaneGeometry(PW, PD), new T.MeshBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: .045, side: T.DoubleSide, depthWrite: false }));
    plate.rotation.x = -Math.PI / 2; g.add(plate);
    const edge = new T.LineSegments(new T.EdgesGeometry(plate.geometry), new T.LineBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: .32 }));
    edge.rotation.x = -Math.PI / 2; g.add(edge);
    L.anchor = new T.Vector3(-PW / 2 - .4, LY(L.i), 0);
  });

  // parts: spread evenly along the middle of each plane
  const parts = LAYERS.map(L => PARTS.filter(p => p.layer === L.i));
  parts.forEach(list => list.forEach((p, k) => {
    const n = list.length, x0 = -PW / 2 + 2, x1 = PW / 2 - 1.6;
    const x = n === 1 ? (x0 + x1) / 2 : x0 + k * (x1 - x0) / (n - 1), z = 0;
    p.pos = new T.Vector3(x, LY(p.layer), z);
    const live = p.status === 'live';
    const m = live ? new T.Mesh(new T.SphereGeometry(.24, 18, 12), new T.MeshBasicMaterial({ color: 0xcfe6ff }))
                   : new T.Mesh(new T.TorusGeometry(.24, .035, 6, 32), new T.MeshBasicMaterial({ color: 0x8494aa }));
    m.position.copy(p.pos).setY(p.pos.y + .22); scene.add(m);
    p.halo = glow(0x8fd3ff, live ? 1.2 : .7, live ? .3 : .12); p.halo.position.copy(m.position); scene.add(p.halo);
    p.lit = 0; p.litColor = new T.Color(0x8fd3ff); p.base = p.halo.material.opacity;
  }));

  // HTML labels: layer names, and one button per part
  LAYERS.forEach(L => { const el = document.createElement('span'); el.className = 'llabel'; el.textContent = L.name; el.setAttribute('aria-hidden', 'true'); labelsEl.append(el); L.el = el; });
  PARTS.forEach(p => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nlabel' + (p.status === 'live' ? '' : ' designed');
    b.textContent = p.name; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'ncard');
    b.setAttribute('aria-label', `${p.name}, ${LAYERS[p.layer].name} layer, ${p.statusText}. Open its card.`);
    b.addEventListener('click', () => openCard(p)); labelsEl.append(b); p.el = b;
  });

  // node card: opens in place, never a modal
  let open = null;
  function openCard(p) {
    if (open) open.el.setAttribute('aria-expanded', 'false');
    if (open === p) { closeCard(); return; }
    open = p; p.el.setAttribute('aria-expanded', 'true');
    $('#ncard-title').textContent = p.name;
    const body = $('#ncard-body'); body.innerHTML = '';
    const st = document.createElement('span'); st.className = 'status'; st.innerHTML = `<span class="dot${p.status === 'live' ? '' : ' designed'}"></span>`; st.append(`${p.statusText}, ${LAYERS[p.layer].name} layer`); body.append(st);
    const dl = document.createElement('dl');
    p.rows.forEach(([k, v]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); });
    body.append(dl);
    const by = document.createElement('p'); by.className = 'by';
    if (p.by?.length) { by.append('Touched by:'); p.by.forEach(r => { const s = document.createElement('span'); s.style.setProperty('--c', r.color); s.innerHTML = '<i></i>'; s.append(r.name); by.append(s); }); }
    else by.append('No request reaches it yet: it is planned.');
    body.append(by);
    card.hidden = false; dirty = true;
  }
  function closeCard() { if (open) { open.el.setAttribute('aria-expanded', 'false'); open.el.focus(); } open = null; card.hidden = true; }
  $('#ncard-close').addEventListener('click', closeCard);
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) closeCard(); });

  // routes: a ball falls top to bottom; on each plane it slides to every part it touches and pauses there
  const SPEED = 3.4, PAUSE = .9;
  REQS.forEach(r => {
    const ox = (r.k - 2.5) * .1, oz = (r.k - 2.5) * .08, off = p => new T.Vector3(p.pos.x + ox, p.pos.y + .3, p.pos.z + oz);
    const segs = [], line = [];
    let cur = off(r.stops.reduce((a, b) => a.layer <= b.layer ? a : b)).setY(LY(0) + 3.4);
    line.push(cur.clone());
    for (let L = 0; L < 6; L++) {
      const here = r.stops.filter(p => p.layer === L); if (!here.length) continue;
      const drop = cur.clone().setY(LY(L) + .3); segs.push({ a: cur, b: drop }); cur = drop; line.push(cur.clone());
      const left = [...here];
      while (left.length) { left.sort((a, b) => Math.abs(a.pos.x - cur.x) - Math.abs(b.pos.x - cur.x)); const p = left.shift();
        const to = off(p); segs.push({ a: cur, b: to }); segs.push({ pause: PAUSE, p }); cur = to; line.push(cur.clone()); }
    }
    const out = cur.clone().setY(LY(5) - 3); segs.push({ a: cur, b: out, fade: true }); line.push(out);
    let t = 0; segs.forEach(s => { s.t0 = t; s.d = s.pause ?? Math.max(.05, s.a.distanceTo(s.b) / SPEED); t += s.d; }); r.dur = t; r.segs = segs;
    r.line = new T.Line(new T.BufferGeometry().setFromPoints(line), new T.LineBasicMaterial({ color: r.color, transparent: true, opacity: 0, depthWrite: false }));
    scene.add(r.line);
  });

  // balls
  const balls = [], ballGeo = new T.SphereGeometry(.3, 16, 10);
  function spawn(r, age = 0) {
    const g = new T.Group(); const core = new T.Mesh(ballGeo, new T.MeshBasicMaterial({ color: r.color, transparent: true }));
    const h = glow(r.color, 2.4, .85); g.add(core, h); scene.add(g);
    const trail = [1.4, 1.1, .8].map(s => { const sp = glow(r.color, s, 0); scene.add(sp); return sp; });
    balls.push({ r, g, core, h, trail, hist: [], t: age, at: -1 });
  }
  function moveBall(b) {
    const s = b.r.segs.find(s => b.t < s.t0 + s.d) || b.r.segs[b.r.segs.length - 1], u = Math.min(1, (b.t - s.t0) / s.d);
    if (s.pause) { if (b.at !== s.p) { b.at = s.p; s.p.lit = 1; s.p.litColor.set(b.r.color); } }
    else { b.at = -1; const e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; b.g.position.lerpVectors(s.a, s.b, s.fade ? u : e); }
    const dim = followed && followed !== b.r ? .12 : 1, fade = s.fade ? 1 - u : 1;
    b.core.material.opacity = dim * fade; b.h.material.opacity = .85 * dim * fade;
    b.hist.unshift(b.g.position.clone()); b.hist.length = Math.min(b.hist.length, 13); // a short tail shows which way it moves
    b.trail.forEach((sp, k) => { const q = b.hist[(k + 1) * 4]; sp.visible = !!q; if (q) { sp.position.copy(q); sp.material.opacity = (.32 - k * .09) * dim * fade; } });
  }
  const EVERY = 4.8, next = REQS.map(r => r.k * 1.2);

  // camera: about 20 degrees down onto the stack, slow sway, drag to turn (from the B2 transit prototype)
  const cur = { az: -.2, el: .36, d: 60 };
  let W = 1, H = 1, sway = 0, drag = null, dirty = true;
  const corners = []; for (const x of [-PW / 2, PW / 2]) for (const y of [LY(5), LY(0) + 2]) for (const z of [-PD / 2, PD / 2]) corners.push(new T.Vector3(x, y, z));
  function place(extra = 0) { const az = cur.az + extra;
    camera.position.set(cur.d * Math.cos(cur.el) * Math.sin(az), -1 + cur.d * Math.sin(cur.el), cur.d * Math.cos(cur.el) * Math.cos(az));
    camera.lookAt(0, -1, 0); camera.updateMatrixWorld(); }
  function fit() { const v = new T.Vector3(); for (let k = 0; k < 6; k++) { place(); let mx = 0; for (const p of corners) { v.copy(p).project(camera); mx = Math.max(mx, Math.abs(v.x) / .9, Math.abs(v.y) / .86); } cur.d *= Math.pow(mx, .9); } }
  function resize() { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H); camera.aspect = W / H; camera.clearViewOffset(); fit(); camera.setViewOffset(W, H, -60, 0, W, H); dirty = true; }
  new ResizeObserver(resize).observe(stage);
  renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
  renderer.domElement.addEventListener('pointermove', e => { if (!drag) return;
    cur.az -= (e.clientX - drag.x) * .004; cur.el = Math.min(1.1, Math.max(.12, cur.el + (e.clientY - drag.y) * .003)); drag.x = e.clientX; drag.y = e.clientY; dirty = true; });
  addEventListener('pointerup', () => { drag = null; stage.classList.remove('drag'); });

  // labels: project every frame; on a crowded plane a name that would touch its left neighbour drops to the next free row
  const v = new T.Vector3();
  function placeLabels() {
    LAYERS.forEach(L => { v.copy(L.anchor).project(camera); L.el.style.transform = `translate(${(v.x * .5 + .5) * W}px, ${(-v.y * .5 + .5) * H}px) translate(-100%,-50%)`; });
    parts.forEach(list => {
      const rows = [-1e9, -1e9, -1e9];
      list.map(p => { v.copy(p.pos).project(camera); return { p, x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * H + 14 }; }).sort((a, b) => a.x - b.x).forEach(o => {
        o.p.w ||= o.p.el.offsetWidth; const left = o.x - o.p.w / 2;
        let row = rows.findIndex(r => left > r + 6); if (row < 0) row = 0; rows[row] = left + o.p.w;
        o.p.el.style.transform = `translate(${left}px, ${o.y + row * 24}px)`;
        o.p.el.classList.toggle('dim', !!followed && !o.p.by?.includes(followed));
      });
    });
  }
  onFollow = () => { REQS.forEach(r => r.line.material.opacity = reduce ? (!followed ? .55 : followed === r ? .95 : .06) : followed === r ? .5 : 0); dirty = true; };
  onFollow();

  // pause control
  let paused = reduce;
  const pauseBtn = $('#pause');
  function setPaused(p) { paused = p; pauseBtn.setAttribute('aria-pressed', String(p)); pauseBtn.querySelector('span').textContent = p ? 'Play motion' : 'Pause motion';
    $('#pause-ico').setAttribute('d', p ? 'M8 5l11 7-11 7z' : 'M9 6v12M15 6v12'); }
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  if (reduce) pauseBtn.hidden = true; else setPaused(false);

  // loop. Reduced motion: no balls, no sway; the routes are drawn as still lines, a static diagram.
  let last = 0;
  function update(dt) {
    REQS.forEach((r, k) => { next[k] -= dt; if (next[k] <= 0) { spawn(r); next[k] += EVERY; } });
    for (let j = balls.length - 1; j >= 0; j--) { const b = balls[j]; b.t += dt * (followed === b.r ? .45 : 1);
      if (b.t >= b.r.dur) { scene.remove(b.g, ...b.trail); [b.core, b.h, ...b.trail].forEach(o => o.material.dispose()); balls.splice(j, 1); } else moveBall(b); }
    PARTS.forEach(p => { if (!p.halo) return; p.lit = Math.max(0, p.lit - dt * 1.1); p.halo.material.color.lerpColors(new T.Color(0x8fd3ff), p.litColor, Math.min(1, p.lit * 1.5)); p.halo.material.opacity = p.base + p.lit * .9; p.halo.scale.setScalar((p.status === 'live' ? 1.2 : .7) + p.lit * 1.3); });
    sway += dt;
  }
  if (!reduce) for (let k = 0; k < 60; k++) update(.1); // start mid-flow, not empty
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = last ? Math.min(.05, (ts - last) / 1000) : 0; last = ts;
    if (!paused && !document.hidden) { update(dt); dirty = true; }
    if (!dirty) return; dirty = false;
    place(reduce ? 0 : Math.sin(sway * Math.PI * 2 / 40) * .07);
    renderer.render(scene, camera); placeLabels();
  }
  resize(); requestAnimationFrame(frame);
  { const m = /part=([a-z]+)/.exec(location.hash); if (m && byId[m[1]]) openCard(byId[m[1]]); } // deep link to one part's card
  $('#hint').hidden = false;
  document.documentElement.dataset.view = 'ready';
}
if (small.matches || !hasGL) $('.list').open = true

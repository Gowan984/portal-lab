/* Ruang lab 3D: 39 PC, 43 meja, 47 kursi, 40 monitor, 1 proyektor, 2 switch, 1 server.
   Satu kanvas dipakai ulang tiap kali Beranda dibuka. Menggambar hanya saat ada perubahan. */
const Room = (() => {
  const W = 11, D = 13, DW = 1.15, tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let R, scene, cam, canvas, atlas, actx, tex, layar, lctx, ltex, hemi, sun, beam, led = [], pick, tanda, onPick = () => {}, onHover = () => {}, ok = false, kotak, daftar;
  let az = 0.6, pol = 0.92, zoom = 1, tx = 5.6, tz = 6.4, terang = 1, tuju = null, jalan = 0, w = 1, h = 1, rackPick;
  const kursi = [], meja = [], posPC = {};

  /* Nomor PC per baris: 3 kiri, 4 kanan; baris belakang hanya blok kanan. */
  const kolX = [0.8, 0.8 + DW, 0.8 + 2 * DW, 5.6, 5.6 + DW, 5.6 + 2 * DW, 5.6 + 3 * DW].map(x => x + DW / 2);
  let n = 1;
  for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) {
    const x = kolX[k], z = 3.5 + r * 1.55, adaPC = r < 5 || k > 2;
    meja.push([x, z, adaPC ? n : 0]);
    if (adaPC) posPC[n++] = { x, z, r, k };
  }
  meja.push([9.3, 1.5, -1]);
  meja.forEach(([x, z, p]) => kursi.push([x, p === -1 ? z - 0.55 : z + 0.62, p === -1 ? 1 : 0]));
  for (let i = 0; i < 4; i++) kursi.push([0.5, 11.3 - i * 0.0 - i * 0.55, 2]);

  function build() {
    const C = c => new THREE.Color(c).convertSRGBToLinear();
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(24, 1, 1, 120);
    hemi = new THREE.HemisphereLight(0xffffff, 0xb9a99a, 0.78); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff4e6, 0.72); sun.position.set(13, 17, 15); sun.target.position.set(5.5, 0, 6);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
    scene.add(sun, sun.target);

    const B = [];
    const box = (x, y, z, a, b, c, warna) => B.push([x, y, z, a, b, c, warna]);
    /* lantai dan dinding */
    box(W / 2, -0.12, D / 2, W, 0.24, D, '#cfcec9');
    for (let i = 1; i < 11; i++) box(i, 0.002, D / 2, 0.015, 0.004, D, '#b7b6b0');
    for (let i = 1; i < 13; i++) box(W / 2, 0.002, i, W, 0.004, 0.015, '#b7b6b0');
    box(W / 2, 1.38, -0.09, W + 0.18, 3.0, 0.18, '#dcdbd5'); box(-0.09, 1.38, D / 2, 0.18, 3.0, D, '#d2d1cb');
    box(W / 2, 0.07, 0.015, W, 0.14, 0.03, '#6f7679'); box(0.015, 0.07, D / 2, 0.03, 0.14, D, '#6f7679');
    /* pintu ganda, papan tulis, layar proyektor */
    box(1.55, 1.12, 0.03, 1.9, 2.24, 0.08, '#3d1f19'); box(1.09, 1.08, 0.08, 0.82, 2.08, 0.05, '#542a21'); box(2.01, 1.08, 0.08, 0.82, 2.08, 0.05, '#542a21');
    [1.44, 1.66].forEach(x => box(x, 1.1, 0.13, 0.04, 0.6, 0.04, '#c9c4bb'));
    box(7.35, 1.55, 0.03, 3.5, 1.3, 0.05, '#7a4a30'); box(6.5, 1.55, 0.065, 1.68, 1.18, 0.03, '#f7f8fb'); box(8.2, 1.55, 0.065, 1.68, 1.18, 0.03, '#f7f8fb');
    box(4.45, 1.55, 0.16, 2.5, 1.92, 0.03, '#26242c'); box(4.45, 2.56, 0.16, 2.7, 0.1, 0.12, '#ecece8');
    /* proyektor: menggantung pada tiang */
    box(4.45, 2.72, 3.2, 0.05, 0.62, 0.05, '#2b2a30'); box(4.45, 2.34, 3.2, 0.5, 0.17, 0.36, '#f0f0ee'); box(4.33, 2.34, 3.01, 0.13, 0.11, 0.04, '#33323a');
    /* meja */
    meja.forEach(([x, z, p]) => {
      box(x, 0.735, z, DW - 0.015, 0.04, 0.62, '#a9643f'); box(x, 0.4, z - 0.27, DW - 0.06, 0.6, 0.03, '#8f5033');
      box(x - DW / 2 + 0.03, 0.36, z, 0.035, 0.72, 0.58, '#2e2f37'); box(x + DW / 2 - 0.03, 0.36, z, 0.035, 0.72, 0.58, '#2e2f37');
      if (p) {
        const zz = p === -1 ? -1 : 1;
        box(x, 0.765, z - 0.1 * zz, 0.26, 0.015, 0.18, '#16151a'); box(x, 0.86, z - 0.13 * zz, 0.05, 0.2, 0.03, '#16151a');
        box(x, 1.12, z - 0.11 * zz, 0.62, 0.38, 0.035, '#1b1a20');
        box(x - 0.03, 0.765, z + 0.16 * zz, 0.42, 0.018, 0.14, '#232229'); box(x + 0.28, 0.768, z + 0.16 * zz, 0.06, 0.024, 0.1, '#232229');
        if (p > 0) box(x + 0.36, 0.24, z - 0.02, 0.17, 0.4, 0.4, '#1d1c22');
      }
    });
    /* kursi */
    kursi.forEach(([x, z, m]) => {
      const s = m === 1 ? -1 : 1, c = '#4b302b', k = '#b9b9bf';
      box(x, 0.45, z, 0.42, 0.06, 0.42, c);
      if (m === 2) box(x - 0.2, 0.72, z, 0.04, 0.46, 0.4, c); else box(x, 0.72, z + 0.2 * s, 0.4, 0.46, 0.04, c);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(x + a * 0.18, 0.21, z + b * 0.18, 0.025, 0.42, 0.025, k));
    });
    /* rak server dan switch, di luar ruang karena jalur fisiknya belum dipastikan */
    box(13.1, -0.12, 2.6, 2.2, 0.24, 2.4, '#cfcec9'); box(13.1, 0.85, 2.4, 0.95, 1.7, 0.85, '#24232b');
    for (let i = 0; i < 5; i++) box(13.1, 0.28 + i * 0.22, 2.83, 0.84, 0.17, 0.03, '#4a4855');
    box(13.1, 1.4, 2.83, 0.84, 0.1, 0.03, '#6d6a7c'); box(13.1, 1.54, 2.83, 0.84, 0.1, 0.03, '#6d6a7c');
    for (let i = 0; i < 4; i++) box(11.3 + i * 0.22, 0.0, 2.6, 0.12, 0.02, 0.05, '#8e9599');

    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), B.length), M = new THREE.Matrix4();
    B.forEach(([x, y, z, a, b, c, warna], i) => { M.makeScale(a, b, c); M.setPosition(x, y, z); m.setMatrixAt(i, M); m.setColorAt(i, C(warna)); });
    m.castShadow = m.receiveShadow = true; scene.add(m); kotak = m; daftar = B;

    /* layar PC: satu atlas gambar */
    atlas = document.createElement('canvas'); atlas.width = 2048; atlas.height = 800; actx = atlas.getContext('2d');
    tex = new THREE.CanvasTexture(atlas); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const pos = [], uv = [], idx = [];
    for (let i = 1; i <= 39; i++) {
      const { x, z } = posPC[i], zz = z - 0.09, a = 0.285, y0 = 0.955, y1 = 1.285, c = (i - 1) % 8, r = Math.floor((i - 1) / 8), o = pos.length / 3;
      pos.push(x - a, y0, zz, x + a, y0, zz, x + a, y1, zz, x - a, y1, zz);
      const u0 = c / 8, u1 = (c + 1) / 8, v1 = 1 - r / 5, v0 = 1 - (r + 1) / 5; uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex })));

    /* layar proyektor menampilkan sesi yang sedang berjalan */
    layar = document.createElement('canvas'); layar.width = 640; layar.height = 480; lctx = layar.getContext('2d');
    ltex = new THREE.CanvasTexture(layar); ltex.encoding = THREE.sRGBEncoding;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.78), new THREE.MeshBasicMaterial({ map: ltex })); s.position.set(4.45, 1.55, 0.18); scene.add(s);
    const bp = new Float32Array([4.33, 2.34, 2.98, 3.3, 2.4, 0.2, 5.6, 2.4, 0.2, 4.33, 2.34, 2.98, 5.6, 0.7, 0.2, 3.3, 0.7, 0.2, 4.33, 2.34, 2.98, 3.3, 0.7, 0.2, 3.3, 2.4, 0.2, 4.33, 2.34, 2.98, 5.6, 2.4, 0.2, 5.6, 0.7, 0.2]);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })); scene.add(beam);

    /* lampu rak */
    for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0xf26a1b })); l.position.set(13.42, i < 5 ? 0.28 + i * 0.22 : i === 5 ? 1.4 : 1.54, 2.855); led.push(l); scene.add(l); }

    /* bidang klik dan penanda pilihan */
    pick = new THREE.InstancedMesh(new THREE.BoxGeometry(DW, 1.4, 1.3), new THREE.MeshBasicMaterial(), 39); pick.visible = false;
    for (let i = 1; i <= 39; i++) { M.makeTranslation(posPC[i].x, 0.7, posPC[i].z + 0.2); pick.setMatrixAt(i - 1, M); }
    rackPick = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.9, 1.3)); rackPick.position.set(13.1, 0.9, 2.5); rackPick.visible = false;
    scene.add(pick, rackPick);
    tanda = new THREE.Group();
    const lt = new THREE.Mesh(new THREE.PlaneGeometry(DW, 1.45), new THREE.MeshBasicMaterial({ color: C('#f26a1b'), transparent: true, opacity: 0.55 })); lt.rotation.x = -Math.PI / 2; lt.position.set(0, 0.012, 0.25);
    const kr = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), new THREE.MeshBasicMaterial({ color: C('#f26a1b') })); kr.rotation.x = Math.PI; kr.position.y = 1.72; tanda.add(lt, kr); tanda.visible = false; scene.add(tanda);
  }

  function pasangKamera() {
    cam.aspect = w / h; const dir = new THREE.Vector3(Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)), t = new THREE.Vector3(tx, 0.7, tz);
    const sudut = []; for (const x of [-0.1, 13.9]) for (const y of [0, 2.9]) for (const z of [0, D]) if (!(x > 12 && z > 5)) sudut.push(new THREE.Vector3(x, y, z)); sudut.push(new THREE.Vector3(W, 0, D));
    const t0 = new THREE.Vector3(5.9, 0.7, 6.1); let lo = 10, hi = 110;
    for (let i = 0; i < 14; i++) { const d = (lo + hi) / 2; cam.position.copy(t0).addScaledVector(dir, d); cam.lookAt(t0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sudut.every(p => { const q = p.clone().project(cam); return Math.abs(q.x) < 0.98 && Math.abs(q.y) < 0.97; }) ? hi = d : lo = d; }
    const tt = zoom > 1.01 ? t : t0; cam.position.copy(tt).addScaledVector(dir, hi / zoom); cam.lookAt(tt); cam.updateMatrixWorld();
  }
  function gambar() {
    if (!ok) return; pasangKamera();
    hemi.intensity = 0.1 + 0.56 * terang; sun.intensity = 0.66 * terang; beam.material.opacity = 0.1 * terang * (beam.userData.on ? 1 : 0);
    R.render(scene, cam);
  }
  function tween(ke, ms = 650) {
    const dari = { az, pol, zoom, tx, tz, terang }, t0 = performance.now(), k = ++jalan; if (tenang) ms = 0;
    (function f(now) { if (k !== jalan) return; const p = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, e = 1 - (1 - p) ** 3, v = x => ke[x] === undefined ? dari[x] : dari[x] + (ke[x] - dari[x]) * e;
      az = v('az'); pol = v('pol'); zoom = v('zoom'); tx = v('tx'); tz = v('tz'); terang = v('terang'); gambar(); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  function sasaran(e) {
    const b = canvas.getBoundingClientRect(), v = new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), rc = new THREE.Raycaster(); rc.setFromCamera(v, cam);
    const a = rc.intersectObject(pick)[0], c = rc.intersectObject(rackPick)[0]; if (c && (!a || c.distance < a.distance)) return 'server'; return a ? a.instanceId + 1 : 0;
  }
  function acara() {
    let d = null, geser = 0;
    canvas.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, az, pol }; geser = 0; jalan++; });
    canvas.addEventListener('pointermove', e => {
      if (d && e.buttons) { geser = Math.max(geser, Math.hypot(e.clientX - d.x, e.clientY - d.y)); if (geser > 5) { canvas.setPointerCapture?.(e.pointerId); az = Math.min(1.35, Math.max(-0.1, d.az - (e.clientX - d.x) * 0.006)); if (e.pointerType === 'mouse') pol = Math.min(1.25, Math.max(0.25, d.pol - (e.clientY - d.y) * 0.005)); gambar(); onHover(0); } return; }
      if (e.pointerType === 'mouse') { const s = sasaran(e); canvas.style.cursor = s ? 'pointer' : 'grab'; onHover(s, e.clientX, e.clientY); }
    });
    canvas.addEventListener('pointerup', e => { if (d && geser <= 5) { const s = sasaran(e); if (s) onPick(s); } d = null; });
    canvas.addEventListener('pointercancel', () => d = null); canvas.addEventListener('pointerleave', () => onHover(0));
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: ['az', -0.12], ArrowRight: ['az', 0.12], ArrowUp: ['pol', -0.1], ArrowDown: ['pol', 0.1] }[e.key]; if (!k) return; e.preventDefault(); if (k[0] === 'az') az = Math.min(1.35, Math.max(-0.1, az + k[1])); else pol = Math.min(1.25, Math.max(0.25, pol + k[1])); gambar(); });
    canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => gambar());
  }

  return {
    posPC,
    init(pilih, sorot) {
      onPick = pilih; onHover = sorot;
      try {
        if (!window.THREE) throw 0; canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.className = 'room3d'; canvas.setAttribute('aria-label', 'Model 3D ruang lab dengan 39 PC. Pakai tombol panah untuk memutar. Nomor PC juga bisa dipilih dari daftar di samping.'); canvas.setAttribute('role', 'img');
        R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setPixelRatio(Math.min(2, devicePixelRatio || 1));
        build(); acara(); ok = true; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; beam.userData.on = true;
        this.ro = new ResizeObserver(() => this.ukur());
      } catch (e) { ok = false; }
      return ok;
    },
    get ok() { return ok; },
    ukur() { const el = canvas.parentElement; if (!el || !canvas.clientWidth) return; w = canvas.clientWidth; h = canvas.clientHeight; R.setSize(w, h, false); gambar(); },
    pasang(el) { if (!ok || !el || canvas.parentElement === el) return; this.ro.disconnect(); el.prepend(canvas); this.ro.observe(el); this.ukur(); },
    /* sel: {n: {bg, fg, ikon}} */
    lukis(sel) {
      if (!ok) return;
      for (let i = 1; i <= 39; i++) { const s = sel[i], c = (i - 1) % 8 * 256, r = Math.floor((i - 1) / 8) * 160; actx.fillStyle = s.bg; actx.fillRect(c, r, 256, 160); if (s.mati) continue;
        actx.fillStyle = s.fg; actx.globalAlpha = 0.28; for (let a = 0; a < 2; a++) for (let b = 0; b < 4; b++) actx.fillRect(c + 16 + a * 26, r + 18 + b * 30, 15, 15); actx.fillRect(c, r + 146, 256, 14); actx.globalAlpha = 1;
        actx.font = '700 124px "Barlow Condensed",Arial,sans-serif'; actx.textAlign = 'center'; actx.textBaseline = 'middle'; actx.fillText(i, c + 158, r + 78); }
      tex.needsUpdate = true; gambar();
    },
    tayang(besar, kecil, on) {
      if (!ok) return; beam.userData.on = on; lctx.fillStyle = on ? '#fff' : '#d9dad4'; lctx.fillRect(0, 0, 640, 480);
      if (on) { lctx.fillStyle = '#1a1a1a'; lctx.textAlign = 'center'; lctx.font = '500 140px "Barlow Condensed",Arial,sans-serif'; lctx.fillText(besar, 320, 250); lctx.font = '400 60px "Barlow Condensed",Arial,sans-serif'; lctx.fillText(kecil, 320, 350); }
      ltex.needsUpdate = true; gambar();
    },
    /* tema: {warnaAsal: warnaBaru} untuk lantai dan dinding, aksen untuk penanda PC terpilih */
    tema(peta, aksen) { if (!ok) return; const c = x => new THREE.Color(x).convertSRGBToLinear(); daftar.forEach((b, i) => { if (peta[b[6]]) kotak.setColorAt(i, c(peta[b[6]])); }); kotak.instanceColor.needsUpdate = true; tanda.children.forEach(x => x.material.color.copy(c(aksen))); led.forEach(l => l.material.color.copy(c(aksen))); gambar(); },
    keadaan({ listrik = true, server = true, switchOn = true }) { if (!ok) return; led.forEach((l, i) => l.material.color.set((i < 5 ? server : switchOn) ? 0xf26a1b : 0xbdbdbd)); const t = listrik ? 1 : 0.06; if (t !== terang || jalan) tween({ terang: t }, 500); },
    pilih(no) { if (!ok) return; tanda.visible = !!no; if (no) tanda.position.set(posPC[no].x, 0, posPC[no].z); gambar(); },
    fokus(no) { if (!ok) return; this.pilih(no); tween({ zoom: 2, tx: posPC[no].x, tz: posPC[no].z, pol: 0.85 }); },
    reset() { if (ok) tween({ zoom: 1, az: 0.6, pol: 0.92 }); },
    zum(f) { if (ok) { if (zoom <= 1.01) { tx = 5.9; tz = 6.1; } tween({ zoom: Math.min(3.2, Math.max(1, zoom * f)) }, 250); } },
    putar(d) { if (ok) tween({ az: Math.min(1.35, Math.max(-0.1, az + d)) }, 300); },
    gambar
  };
})();

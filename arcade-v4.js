/* Ring Toss VR PRO V4 — ajuste de pegs, score assist, escena cyber y música procedural.
   Complemento para la versión escolar derivada de msub2/ring-toss-vr (MIT). */
(() => {
  'use strict';
  if (window.__RING_TOSS_V4__) return;
  window.__RING_TOSS_V4__ = true;

  const scene = document.querySelector('a-scene');
  if (!scene || !window.AFRAME || !window.THREE) return;
  const $ = id => document.getElementById(id);
  const PEG_LAYOUT = [
    [-0.92, -2.03], [-0.46, -2.07], [0.00, -2.09], [0.46, -2.07], [0.92, -2.03],
    [-1.00, -2.55], [-0.50, -2.63], [0.00, -2.66], [0.50, -2.63], [1.00, -2.55],
    [-1.02, -3.02], [-0.51, -3.12], [0.00, -3.18], [0.51, -3.12], [1.02, -3.02]
  ];
  const ACTIVE_COLORS = ['#62f7e0', '#c39bff', '#ffd782'];

  function e(tag, attrs = {}, parent = scene) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    parent.appendChild(node);
    return node;
  }

  function placePegs() {
    for (let i = 1; i <= 15; i++) {
      const peg = $(`peg${i}`);
      if (!peg) continue;
      const [x, z] = PEG_LAYOUT[i - 1];
      const y = peg.object3D.position.y || 0;
      peg.object3D.position.set(x, y, z);
      peg.setAttribute('rotation', '0 0 0');
      peg.dataset.v4Layout = 'true';
    }
  }

  function buildSceneFX() {
    if (scene.dataset.v4VisualsBuilt) return;
    scene.dataset.v4VisualsBuilt = 'true';
    scene.setAttribute('background', 'color: #070b1e');
    scene.setAttribute('fog', 'type: linear; color: #0a1030; near: 3; far: 18');
    const sky = scene.querySelector('a-sky');
    if (sky) sky.setAttribute('color', '#070a18');

    e('a-entity', { light: 'type: hemisphere; color: #7ea8ff; groundColor: #071221; intensity: .42' });
    e('a-entity', { light: 'type: point; color: #8f67ff; intensity: .95; distance: 10', position: '-2.4 3.5 -3.2' });
    e('a-entity', { light: 'type: point; color: #55ffe5; intensity: 1.05; distance: 10', position: '2.5 3.0 -2.4' });

    const decor = e('a-entity', { id: 'v4-decor' });
    e('a-plane', {
      position: '0 3.4 -8.5', width: '13', height: '5.5',
      material: 'shader: flat; color: #101a4f; opacity: .55; transparent: true'
    }, decor);
    e('a-ring', {
      position: '0 2.7 -4.0', radiusInner: '1.68', radiusOuter: '1.75', rotation: '0 0 0',
      material: 'shader: flat; color: #8b6cff; emissive: #8b6cff; emissiveIntensity: .8; side: double; opacity: .55; transparent: true'
    }, decor).setAttribute('animation', 'property: rotation; to: 0 360 0; loop: true; dur: 26000; easing: linear');
    e('a-ring', {
      position: '0 2.72 -4.03', radiusInner: '1.34', radiusOuter: '1.39', rotation: '0 0 0',
      material: 'shader: flat; color: #5bf7e1; emissive: #5bf7e1; emissiveIntensity: .9; side: double; opacity: .6; transparent: true'
    }, decor).setAttribute('animation', 'property: rotation; to: 0 -360 0; loop: true; dur: 18000; easing: linear');

    // Columnas laterales y carteles brillantes.
    [['-2.55 1.8 -3.25', '#51f6e3'], ['2.55 1.8 -3.25', '#b383ff']].forEach(([pos, color]) => {
      e('a-cylinder', { position: pos, radius: '.08', height: '3.4', material: `color: ${color}; emissive: ${color}; emissiveIntensity: .85` }, decor);
    });
    e('a-box', { position: '0 3.95 -3.34', width: '5.1', height: '.08', depth: '.18', material: 'color: #57e8df; emissive: #57e8df; emissiveIntensity: .7' }, decor);
    e('a-box', { position: '0 4.25 -3.36', width: '4.2', height: '.55', depth: '.08', material: 'color: #0c1333; metalness: .2; roughness: .45' }, decor);
    e('a-text', { value: 'CYBER  ARCADE  /  PRO', position: '0 4.22 -3.27', align: 'center', width: '8.0', color: '#8ffdf0', material: 'shader: flat' }, decor);

    // Carriles de luz y estrellas.
    for (let i = 0; i < 10; i++) {
      const z = -1.0 - i * 0.34;
      e('a-box', { position: `0 .022 ${z.toFixed(2)}`, width: '3.2', height: '.005', depth: '.012', material: `color: ${i % 2 ? '#263f74' : '#2f215f'}; opacity: .62; transparent: true` }, decor);
    }
    for (let i = 0; i < 70; i++) {
      const x = (Math.random() * 12 - 6).toFixed(2);
      const y = (Math.random() * 4 + 1.5).toFixed(2);
      const z = (-Math.random() * 9 - 4).toFixed(2);
      const c = i % 3 === 0 ? '#90ccff' : (i % 3 === 1 ? '#7cffe8' : '#cab4ff');
      e('a-sphere', { radius: '0.03', position: `${x} ${y} ${z}`, material: `shader: flat; color: ${c}; opacity: .95; transparent: true` }, decor);
    }

    // Etiquetas de rondas cerca de las filas de postes.
    const labels = [
      ['CLASICA', '-1.45 0.82 -1.82', '#62f7e0'],
      ['NEON', '-1.45 1.36 -2.34', '#c39bff'],
      ['FINAL', '-1.45 1.85 -2.82', '#ffd782']
    ];
    labels.forEach(([value, position, color]) => {
      e('a-text', { value, position, rotation: '-16 0 0', width: '2.1', color, material: 'shader: flat' }, decor);
    });
  }

  function hookRoundGlow() {
    const vrMain = $('arcade-vr-main');
    if (!vrMain || vrMain.dataset.v4Watched) return;
    vrMain.dataset.v4Watched = 'true';
    const apply = () => {
      const text = vrMain.getAttribute('value') || '';
      const round = Math.max(1, Math.min(3, Number((text.match(/RONDA\s+(\d)/i) || [,'1'])[1])));
      const color = ACTIVE_COLORS[round - 1];
      for (let i = 1; i <= 3; i++) {
        const lamp = $(`arcade-lamp-${i}`);
        if (lamp) lamp.setAttribute('material', `color: ${i === round ? color : '#27365a'}; emissive: ${i === round ? color : '#1a2340'}; emissiveIntensity: .85`);
      }
    };
    new MutationObserver(apply).observe(vrMain, { attributes: true, attributeFilter: ['value'] });
    apply();
  }

  function startMusic() {
    if (window.__ringTossV4MusicStarted) return;
    window.__ringTossV4MusicStarted = true;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.035;
    master.connect(ctx.destination);

    function pulse(freq, when, dur, type = 'triangle', gainValue = 0.12) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(gainValue, when + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      osc.connect(gain).connect(master);
      osc.start(when); osc.stop(when + dur + 0.04);
    }

    let step = 0;
    const bass = [110, 110, 146.83, 98];
    const lead = [659.25, 587.33, 783.99, 523.25, 587.33, 659.25];
    function schedule() {
      const base = ctx.currentTime + 0.06;
      pulse(bass[step % bass.length], base, 0.55, 'sawtooth', 0.055);
      pulse(lead[step % lead.length], base + 0.18, 0.22, 'triangle', 0.03);
      pulse(lead[(step + 2) % lead.length] / 2, base + 0.45, 0.18, 'triangle', 0.02);
      step++;
    }
    schedule();
    window.__ringTossV4MusicTimer = setInterval(schedule, 880);
    window.addEventListener('beforeunload', () => clearInterval(window.__ringTossV4MusicTimer), { once: true });
  }

  function bindMusicStart() {
    ['arcade-start', 'arcade-vr-action'].forEach(id => {
      $(id)?.addEventListener('click', startMusic, { once: true });
    });
    scene.addEventListener('enter-vr', startMusic, { once: true });
  }

  AFRAME.registerComponent('arcade-v4-scoreassist', {
    init: function () {
      this.pegs = [];
      this.refreshAt = 0;
      this.lastRoundHint = 0;
    },
    tick: function (time, dt) {
      const now = performance.now();
      if (!this.pegs.length || now > this.refreshAt) {
        this.pegs = [];
        for (let i = 1; i <= 15; i++) {
          const peg = $(`peg${i}`);
          if (peg) this.pegs.push({ num: i, position: peg.object3D.getWorldPosition(new THREE.Vector3()) });
        }
        this.refreshAt = now + 2500;
      }
      const rings = document.querySelectorAll('.arcade-ring');
      rings.forEach(el => {
        const g = el.components?.grabbable;
        const rb = g?.body?.rigidBody;
        const shot = g?._arcadeLastReleaseAt || 0;
        if (!g || !rb || g.grabbed || !shot || g._arcadeV32ScoredAt === shot || now - shot < 90) return;
        const pos = rb.translation();
        let best = null, bestSq = Infinity;
        this.pegs.forEach(peg => {
          const dx = pos.x - peg.position.x;
          const dz = pos.z - peg.position.z;
          const sq = dx * dx + dz * dz;
          if (sq < 0.19 * 0.19 && pos.y > peg.position.y - 0.38 && pos.y < peg.position.y + 0.30 && sq < bestSq) {
            best = peg; bestSq = sq;
          }
        });
        if (!best) { g._arcadeV4Candidate = null; return; }
        const c = g._arcadeV4Candidate;
        const duration = c && c.peg === best.num ? c.duration + Math.min(dt, 100) : 0;
        g._arcadeV4Candidate = { peg: best.num, duration };
        if (duration < 45) return;
        g._arcadeV32ScoredAt = shot;
        g._arcadeV4Candidate = null;
        document.dispatchEvent(new CustomEvent('arcade-peg-scored', { detail: { peg: best.num, ringId: el.id, source: 'assist-v4' } }));
      });
    }
  });

  function install() {
    buildSceneFX();
    placePegs();
    hookRoundGlow();
    bindMusicStart();
    scene.setAttribute('arcade-v4-scoreassist', '');
    window.RING_TOSS_V4_INFO = Object.freeze({ version: '4.0', reachableFinalRow: true, music: 'procedural' });
  }

  scene.addEventListener('loaded', install, { once: true });
  if (scene.hasLoaded) install();
})();

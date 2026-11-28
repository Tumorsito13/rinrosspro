/* Ring Toss VR PRO 3.2 - reparación del marcador y recuperación de aros.
   Código adicional de la versión escolar derivada del proyecto de msub2 (MIT).
   El cronómetro A-Frame se instala en arcade-pro.js por instalar_v32.py.
*/
(() => {
  'use strict';
  const scene = document.querySelector('a-scene');
  if (!scene || !window.AFRAME || !window.THREE) {
    console.warn('[V3.2] No se encontró A-Frame o la escena VR.');
    return;
  }
  const rings = () => [...document.querySelectorAll('.arcade-ring')];
  const pegs = () => [...document.querySelectorAll('[id^="peg"]')]
    .filter(el => /^peg(?:[1-9]|1[0-5])$/.test(el.id));
  const zero = { x: 0, y: 0, z: 0 };

  function recycle(el, component) {
    const body = component.body && component.body.rigidBody;
    const home = component._arcadeHome;
    const homeRotation = component._arcadeHomeRotation;
    if (!body || !home || !homeRotation || component.grabbed) return false;

    clearTimeout(component._arcadeRespawnTimer);
    component._arcadeRespawnTimer = null;
    component._arcadeRingToken = (component._arcadeRingToken || 0) + 1;
    body.setLinvel(zero, true);
    body.setAngvel(zero, true);
    body.setTranslation({ x: home.x, y: home.y, z: home.z }, true);
    body.setRotation({ x: homeRotation.x, y: homeRotation.y,
      z: homeRotation.z, w: homeRotation.w }, true);
    el.object3D.position.copy(home);
    el.object3D.quaternion.copy(homeRotation);
    component.released = false;
    component._arcadeLastReleaseAt = 0;
    component._arcadeHasBeenThrown = false;
    component._arcadeV32Candidate = null;
    component._arcadeV32AwaySince = 0;
    document.dispatchEvent(new CustomEvent('ring-reset', { detail: { ringId: el.id } }));
    return true;
  }

  function detectRingScore(el, component, pegData, now, dt) {
    const body = component.body && component.body.rigidBody;
    const shot = component._arcadeLastReleaseAt || 0;
    if (!body || component.grabbed || !shot || (now - shot) < 90 ||
        component._arcadeV32ScoredAt === shot) return;

    const pos = body.translation();
    let closest = null;
    let bestSq = Infinity;
    for (const peg of pegData) {
      const dx = pos.x - peg.position.x;
      const dz = pos.z - peg.position.z;
      const distanceSq = dx * dx + dz * dz;
      if (distanceSq < 0.14 * 0.14 &&
          pos.y > peg.position.y - 0.34 && pos.y < peg.position.y + 0.26 &&
          distanceSq < bestSq) {
        closest = peg;
        bestSq = distanceSq;
      }
    }
    if (!closest) { component._arcadeV32Candidate = null; return; }
    const c = component._arcadeV32Candidate;
    const duration = c && c.peg === closest.num ? c.duration + Math.min(dt, 100) : 0;
    component._arcadeV32Candidate = { peg: closest.num, duration };
    if (duration < 75) return; // El aro debe permanecer brevemente en posición.

    component._arcadeV32ScoredAt = shot; // Un solo acierto por lanzamiento.
    component._arcadeV32Candidate = null;
    document.dispatchEvent(new CustomEvent('arcade-peg-scored', {
      detail: { peg: closest.num, ringId: el.id, source: 'spatial-v32' }
    }));
  }

  AFRAME.registerComponent('arcade-v32-monitor', {
    init: function () {
      this.pegData = [];
      this._refreshAt = 0;
      this.totalRecovered = 0;
      this.scanned = 0;
      window.RING_TOSS_V32_STATUS = { version: '3.2', recovered: 0, rings: 0 };
    },
    tick: function (time, dt) {
      const now = performance.now();
      if (!this.pegData.length || now > this._refreshAt) {
        this.pegData = pegs().map(el => ({
          num: Number(el.id.slice(3)),
          position: el.object3D.getWorldPosition(new THREE.Vector3())
        }));
        this._refreshAt = now + 4000;
      }
      const allRings = rings();
      window.RING_TOSS_V32_STATUS.rings = allRings.length;
      for (const el of allRings) {
        const g = el.components && el.components.grabbable;
        const body = g && g.body && g.body.rigidBody;
        if (!g || !body || !g._arcadeHome) continue;
        if (g.grabbed) {
          g._arcadeV32AwaySince = 0;
          g._arcadeV32Candidate = null;
          continue;
        }
        detectRingScore(el, g, this.pegData, now, dt);

        // También recuperar aros desplazados por CHOQUES (sin soltarlos).
        // La V3 solo programaba su retorno dentro de release().
        if (!g._arcadeHasBeenThrown && !g._arcadeRespawnTimer) {
          const pos = body.translation();
          const h = g._arcadeHome;
          const d = (pos.x - h.x) ** 2 + (pos.y - h.y) ** 2 + (pos.z - h.z) ** 2;
          const tooFar = d > 0.26 * 0.26 || pos.y < 0.57;
          if (tooFar) {
            if (!g._arcadeV32AwaySince) g._arcadeV32AwaySince = now;
            if (now - g._arcadeV32AwaySince >= 900 && recycle(el, g)) {
              this.totalRecovered++;
              window.RING_TOSS_V32_STATUS.recovered = this.totalRecovered;
            }
          } else {
            g._arcadeV32AwaySince = 0;
          }
        } else {
          g._arcadeV32AwaySince = 0;
        }
      }
    }
  });
  scene.setAttribute('arcade-v32-monitor', '');
})();

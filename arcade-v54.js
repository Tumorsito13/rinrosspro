/* Ring Toss VR PRO V5.4 — control suave de orientación, rondas 2 y 3.
   Mejora educativa de Ring Toss VR (base original: msub2, MIT).
   No modifica contador, detector de puntos, cronómetro, música, respawn, modelos,
   controles ni fuerza lineal del lanzamiento.
*/
(() => {
  'use strict';
  const scene = document.querySelector('a-scene');
  if (!scene || !window.AFRAME || !window.THREE) return;
  if (window.RING_TOSS_V54_INSTALLED) return;
  window.RING_TOSS_V54_INSTALLED = true;
  window.RING_TOSS_V54_ENABLED = true;

  const THREE = window.THREE;
  const localNormal = new THREE.Vector3(0, 0, 1);
  const worldUp = new THREE.Vector3(0, 1, 0);
  const normal = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const visualQ = new THREE.Quaternion();
  const currentQ = new THREE.Quaternion();
  const correction = new THREE.Quaternion();
  const partial = new THREE.Quaternion();
  const result = new THREE.Quaternion();

  const status = {
    version: '5.4',
    round: 1,
    adjustedFrames: 0,
    dampenedFrames: 0,
    active: false
  };
  window.RING_TOSS_V54_STATUS = status;

  function currentRound() {
    const label = document.getElementById('arcade-vr-main')?.getAttribute('value') || '';
    const match = /RONDA\s+(\d)/i.exec(label);
    return match ? Math.max(1, Math.min(3, Number(match[1]))) : 1;
  }

  function approachingPeg(position) {
    for (let i = 1; i <= 15; i++) {
      const peg = document.getElementById(`peg${i}`);
      if (!peg) continue;
      const pegPos = peg.object3D.position;
      const dx = position.x - pegPos.x;
      const dz = position.z - pegPos.z;
      // No intervenir cerca de un posible enceste: dejamos el aro a Rapier.
      if (dx*dx + dz*dz < 0.24*0.24 && position.y < pegPos.y + 0.47) {
        return true;
      }
    }
    return false;
  }

  AFRAME.registerComponent('arcade-v54-stability', {
    tick: function (_t, rawDt) {
      if (!window.RING_TOSS_V54_ENABLED) return;
      const round = currentRound();
      status.round = round;
      status.active = round >= 2;
      // El nivel 1 ya funcionaba bien; lo dejamos intacto.
      if (round < 2) return;

      const now = performance.now();
      const dt = Math.min(Math.max(rawDt || 16, 1), 50) / 1000;
      const angularDamping = Math.exp(-2.8 * dt);
      const straighten = Math.min(0.10, 3.7 * dt);

      for (const el of scene.querySelectorAll('.arcade-ring')) {
        const grabbed = el.components?.grabbable;
        const rb = grabbed?.body?.rigidBody;
        const shot = grabbed?._arcadeLastReleaseAt;
        if (!grabbed || !rb || grabbed.grabbed || !shot ||
            grabbed._arcadeV32ScoredAt === shot) continue;

        const elapsed = now - shot;
        if (elapsed < 110 || elapsed > 1000) continue;
        const pos = rb.translation();
        if (approachingPeg(pos)) continue;
        const velocity = rb.linvel();
        const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
        if (speed < 0.18) continue;

        // Reducimos los trompos exagerados, pero sin anular todo el giro.
        const a = rb.angvel();
        const magnitude = Math.hypot(a.x, a.y, a.z);
        if (magnitude > 0.12) {
          rb.setAngvel({
            x: a.x * angularDamping,
            y: a.y * angularDamping,
            z: a.z * angularDamping
          }, true);
          status.dampenedFrames++;
        }

        // Ayuda MUY gradual a mantener el plano del aro horizontal en vuelo.
        // El torus de A-Frame tiene su normal en el eje local Z.
        el.object3D.getWorldQuaternion(visualQ);
        normal.copy(localNormal).applyQuaternion(visualQ).normalize();
        const verticalDot = normal.dot(worldUp);
        if (Math.abs(verticalDot) >= 0.91) continue;
        desired.copy(worldUp).multiplyScalar(verticalDot >= 0 ? 1 : -1);
        correction.setFromUnitVectors(normal, desired);
        partial.identity().slerp(correction, straighten);
        const r = rb.rotation();
        currentQ.set(r.x, r.y, r.z, r.w);
        result.multiplyQuaternions(partial, currentQ).normalize();
        rb.setRotation({ x: result.x, y: result.y, z: result.z, w: result.w }, true);
        status.adjustedFrames++;
      }
    }
  });

  scene.setAttribute('arcade-v54-stability', '');
})();

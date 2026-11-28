/* Ring Toss VR PRO V5.2 — detección geométrica de enceste.
 * Conserva la API RingTossV5Core usada por arcade-v5.js (V5.1).
 * Copyright de esta ampliación: elaboración educativa; base original msub2 MIT.
 * Solo se cuenta si la parte interior del aro rodea el eje del poste y el
 * aro queda abajo de la punta o la cruza hacia abajo.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RingTossV5Core = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  // Geometría del juego: a-torus radius .102, radius-tubular .015;
  // poste con radio .025 m, alto .5 m.
  const RING_RADIUS = 0.102;
  const RING_TUBE = 0.015;
  const PEG_RADIUS = 0.025;
  const CLEARANCE = RING_RADIUS - RING_TUBE - PEG_RADIUS + 0.014;  // .076 m
  const CENTERED_CLEARANCE = CLEARANCE;
  const MIN_UP_DOT = 0.53;  // admite una ligera inclinación, no aros de canto
  const SETTLE_MS = 100;
  const MAX_SAMPLE_GAP_MS = 200;

  function createState() {
    return {shot: null, scored: false, prev: null, candidate: null,
      bestDistance: Infinity, reason: 'esperando lanzamiento'};
  }
  function resetForShot(state, shot) {
    if (state.shot !== shot) {
      state.shot = shot;
      state.scored = false;
      state.prev = null;
      state.candidate = null;
      state.bestDistance = Infinity;
      state.reason = 'nuevo lanzamiento';
    }
  }
  function observe(state, frame, pegs) {
    if (!state || frame.grabbed || !frame.thrown || !frame.shot) return null;
    resetForShot(state, frame.shot);
    if (state.scored) return null;
    const pos = frame.position || {};
    const x = Number(pos.x), y = Number(pos.y), z = Number(pos.z);
    const time = Number(frame.now);
    const tilt = Math.abs(Number(frame.upDot));
    if (![x, y, z, time, tilt].every(Number.isFinite)) {
      state.reason = 'posición no disponible';
      return null;
    }
    const previous = state.prev;
    state.prev = {x, y, z, time, tilt};
    let best = null;
    let closest = Infinity;
    for (const peg of pegs || []) {
      const px=Number(peg.x), py=Number(peg.y), pz=Number(peg.z);
      const tip = Number.isFinite(peg.topY) ? Number(peg.topY) : py + .25;
      if (![px,py,pz,tip].every(Number.isFinite)) continue;
      const radial = Math.hypot(x-px, z-pz);
      if (radial < closest) {closest=radial;state.bestDistance=radial;}
      const close = radial <= CENTERED_CLEARANCE;
      const almostHorizontal = tilt >= MIN_UP_DOT;
      // Debe bajar por el poste; tocar la punta desde arriba no vale.
      // El poste real va de tip-.5 hasta tip; toleramos la altura de la mesa.
      const threadedHeight = y >= tip - .53 && y <= tip - .032;
      if (close && almostHorizontal && threadedHeight) {
        if (!best || radial < best.radial) best = {id:peg.id, radial};
      }
      // Para lanzamientos rápidos que atraviesan la punta entre dos frames.
      if (!previous || time - previous.time > MAX_SAMPLE_GAP_MS || time <= previous.time) continue;
      if (tilt < MIN_UP_DOT || previous.tilt < .48) continue;
      const crossingY = tip - .032;
      if (previous.y < crossingY || y > crossingY || previous.y - y < .018) continue;
      const t = (previous.y-crossingY)/(previous.y-y);
      if (t < 0 || t > 1) continue;
      const cx = previous.x + (x-previous.x)*t;
      const cz = previous.z + (z-previous.z)*t;
      if (Math.hypot(cx-px,cz-pz) <= CENTERED_CLEARANCE) {
        state.scored = true;
        state.candidate = null;
        state.reason = 'enceste: cruce descendente';
        return peg.id;
      }
    }
    if (!best) {
      state.candidate = null;
      state.reason = closest <= .15 ? 'roce o aro desalineado' : 'buscando poste';
      return null;
    }
    const old = state.candidate;
    // El aro debe permanecer ALREDEDOR del poste unos 100 ms.
    // Esto detecta también un aro que cae y se asienta sin atravesar la punta
    // en un fotograma reconocible (habitual en física Rapier/WebXR).
    if (!old || old.id !== best.id || time < old.since || time - old.last > MAX_SAMPLE_GAP_MS) {
      state.candidate = {id:best.id, since:time, last:time};
      state.reason = 'aro dentro: confirmando';
      return null;
    }
    old.last = time;
    if (time - old.since >= SETTLE_MS) {
      state.scored = true;
      state.candidate = null;
      state.reason = 'enceste: aro alrededor del poste';
      return best.id;
    }
    state.reason = 'aro dentro: confirmando';
    return null;
  }
  return {createState, resetForShot, observe, CLEARANCE,
    MIN_UP_DOT, SETTLE_MS, version:'5.2'};
});

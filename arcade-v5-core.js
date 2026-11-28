/* Ring Toss VR PRO 5.1 — geometric scoring, based on a real downward threading event.
   The ring must descend across the peg tip, centered and mostly horizontal.
   All lengths in meters, times in milliseconds. Does not score on a sideways touch.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RingTossV5Core = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const RING_RADIUS = .102;
  const RING_TUBE = .015;
  const PEG_RADIUS = .025;
  // 7mm tracking tolerance; the peg must still pass through the opening.
  const CLEARANCE = RING_RADIUS - RING_TUBE - PEG_RADIUS + .007;
  const MIN_UP_DOT = .68;   // within 47 degrees of horizontal
  function createState() { return {shot: null, scored: false, prev: null, candidates: new Map()}; }
  function resetForShot(state, shot) {
    if (state.shot !== shot) {
      state.shot = shot;
      state.scored = false;
      state.prev = null;
      state.candidates.clear();
    }
  }
  function observe(state, frame, pegs) {
    if (frame.grabbed || !frame.thrown || !frame.shot) return null;
    resetForShot(state, frame.shot);
    if (state.scored) return null;
    const {x, y, z} = frame.position || {};
    const current = {x, y, z, t: frame.now, tilt: Math.abs(frame.upDot)};
    if (![x, y, z, frame.upDot, frame.vy, frame.now].every(Number.isFinite)) return null;
    const previous = state.prev;
    state.prev = current;
    if (!previous || !(current.t > previous.t) || current.t - previous.t > 170) return null;
    // A ring crossing the peg from ABOVE to BELOW, rather than sliding in sideways.
    if (current.tilt < MIN_UP_DOT || previous.tilt < .54 || frame.vy > .3) return null;
    for (const peg of pegs) {
      const tip = Number.isFinite(peg.topY) ? peg.topY : peg.y + .25;
      const crossingY = tip - .005;
      // Must be a genuine downward crossing of the peg tip.
      if (previous.y < crossingY || current.y > crossingY || previous.y - current.y < .012) continue;
      if (previous.y > tip + .48 || current.y < tip - .30) continue;
      const fraction = (previous.y-crossingY) / (previous.y-current.y);
      if (fraction < 0 || fraction > 1) continue;
      const atX = previous.x + (current.x-previous.x)*fraction;
      const atZ = previous.z + (current.z-previous.z)*fraction;
      if (Math.hypot(atX-peg.x, atZ-peg.z) > CLEARANCE) continue;
      // Require downward motion and the circle nearly flat. Avoid scoring by an edge hit.
      if (frame.vy >= .12) continue;
      state.scored = true;
      return peg.id;
    }
    return null;
  }
  return {createState, resetForShot, observe, CLEARANCE, MIN_UP_DOT};
});

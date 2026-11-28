/* Ring Toss VR PRO V5 - geometric scoring rules (authored for this project).
 * The score requires the ring to descend THROUGH the top of a peg, centered and roughly horizontal.
 * No points for a side impact or proximity alone. Can also run under Node for tests.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RingTossV5Core = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const RING_RADIUS = 0.102;
  const RING_TUBE = 0.015;
  const PEG_RADIUS = 0.025;
  // Allow < 6cm center offset: the inner hole must surround the 5cm peg.
  const CLEARANCE = RING_RADIUS - RING_TUBE - PEG_RADIUS - 0.005;
  function createState() { return { shot: null, armed: new Map(), scored: false }; }
  function resetForShot(state, shot) {
    if (state.shot !== shot) { state.shot = shot; state.armed.clear(); state.scored = false; }
  }
  function observe(state, frame, pegs) {
    // frame: { shot, now, position:{x,y,z}, upDot, vy, thrown, grabbed }
    if (frame.grabbed || !frame.thrown || !frame.shot) return null;
    resetForShot(state, frame.shot);
    if (state.scored) return null;
    const { x, y, z } = frame.position;
    if (![x,y,z,frame.upDot,frame.vy,frame.now].every(Number.isFinite)) return null;
    if (Math.abs(frame.upDot) < 0.79) return null; // ring must be almost horizontal
    for (const p of pegs) {
      const dx = x-p.x, dz = z-p.z;
      const d = Math.hypot(dx,dz);
      if (d > CLEARANCE) continue;
      const top = p.y + 0.25; // peg height = 0.5m
      const bottom = p.y - 0.25;
      // Must have approached over the top of this particular peg while descending.
      if (y > top + 0.028 && y < top + 0.38 && frame.vy < 0.4) {
        state.armed.set(p.id, frame.now);
      }
      const armedAt = state.armed.get(p.id);
      if (armedAt === undefined || frame.now - armedAt > 620) continue;
      // The ring center has passed below the top edge, into the peg's length.
      if (y < top - 0.018 && y > bottom + 0.045 && frame.vy < -0.025) {
        state.scored = true;
        return p.id;
      }
    }
    return null;
  }
  return { createState, resetForShot, observe, CLEARANCE };
});

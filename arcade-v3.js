/* Ring Toss VR PRO V3 — control de fuerza, sólo complemento de interfaz.
   Proyecto derivado de msub2/ring-toss-vr (MIT). */
(() => {
  'use strict';
  const STORAGE_KEY = 'ringTossV3Strength';
  const choices = [0.78, 1.0, 1.22];
  const buttons = [...document.querySelectorAll('[data-v3-strength]')];
  const label = document.getElementById('v3-mode-label');
  const labels = ['SUAVE', 'NORMAL', 'FUERTE'];
  let stored = 0.78;
  try { stored = Number(localStorage.getItem(STORAGE_KEY)) || 0.78; } catch (_) {}
  function select(value) {
    const idx = choices.findIndex(x => Math.abs(x - value) < 0.01);
    const chosen = idx >= 0 ? choices[idx] : choices[0];
    window.RING_TOSS_PRO_V3_STRENGTH = chosen;
    buttons.forEach(el => {
      const active = Math.abs(Number(el.dataset.v3Strength) - chosen) < 0.01;
      el.classList.toggle('is-selected', active);
      el.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (label) label.textContent = labels[choices.indexOf(chosen)];
    try { localStorage.setItem(STORAGE_KEY, String(chosen)); } catch (_) {}
  }
  buttons.forEach(b => b.addEventListener('click', () => select(Number(b.dataset.v3Strength))));
  select(stored);
  // Información de diagnóstico en consola: sin afectar la jugabilidad.
  window.RING_TOSS_V3_INFO = Object.freeze({ version: '3.0', ringSlots: 12, respawnMs: 1250, presets: labels });
})();

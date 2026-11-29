/* RING TOSS VR PRO V2 — Menu, niveles, HUD y efectos visuales.
   Personalizacion sobre Ring Toss VR de msub2 (licencia MIT).
   Conservar la atribucion a Kevin MacLeod por la musica (CC BY 4.0). */
(() => {
  'use strict';
  const LEVELS = [
    { title: 'FERIA CLÁSICA', range: [1, 5], seconds: 100, required: 3, points: 25, color: '#60f9dd', hint: 'Primera ronda · Postes cercanos' },
    { title: 'NEON CHALLENGE', range: [6, 10], seconds: 85, required: 3, points: 50, color: '#b58aff', hint: 'Segunda ronda · Postes intermedios' },
    { title: 'GRAN FINAL', range: [11, 15], seconds: 70, required: 3, points: 100, color: '#ffd581', hint: 'Ronda final · Postes lejanos' }
  ];
  const RING_COUNT = 12;
  const $ = id => document.getElementById(id);
  const scene = document.querySelector('a-scene');
  if (!scene) { console.warn('[Ring Toss V2] No se encontró la escena.'); return; }
  const screen = $('arcade-overlay');
  const overlayTitle = $('arcade-title');
  const overlayDescription = $('arcade-description');
  const startButton = $('arcade-start');
  const miniHud = $('arcade-mini-hud');
  const toast = $('arcade-toast');
  const vrHud = $('arcade-hud');
  const vrMain = $('arcade-vr-main');
  const vrSub = $('arcade-vr-sub');
  const vrAction = $('arcade-vr-action');
  const vrActionLabel = $('arcade-vr-action-label');
  let state = 'menu';
  let level = 0, hits = 0, score = 0, timeRemaining = LEVELS[0].seconds;
  let lastFrame = 0, lastSecond = -1, toastTimer = 0, nextLevelTimer = 0;
  let best = 0, wired = false;
  try { best = Number(localStorage.getItem('ringTossPROBest') || 0); } catch (_) {}

  function setScreen(title, description, buttonLabel) {
    if (!screen) return;
    if (overlayTitle) overlayTitle.innerHTML = title;
    if (overlayDescription) overlayDescription.textContent = description;
    if (startButton) startButton.innerHTML = `<span>${buttonLabel}</span><b aria-hidden="true">↗</b>`;
    screen.classList.remove('is-hidden');
  }
  function hideScreen() { screen?.classList.add('is-hidden'); }
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2100);
  }
  function paintPegs() {
    const active = LEVELS[level];
    for (let i = 1; i <= 15; i++) {
      const peg = $(`peg${i}`);
      if (!peg) continue;
      const enabled = i >= active.range[0] && i <= active.range[1];
      // Material del poste original (mixin): solo cambia el color, NO la física.
      peg.setAttribute('material', {
        color: enabled ? active.color : '#45526d',
        emissive: enabled ? active.color : '#090c1a',
        emissiveIntensity: enabled ? 0.48 : 0.05,
        metalness: 0.18,
        roughness: 0.48
      });
    }
    for (let i = 0; i < LEVELS.length; i++) {
      const lamp = $(`arcade-lamp-${i + 1}`);
      if (lamp) lamp.setAttribute('material', 'color', i === level ? active.color : '#263254');
    }
  }
  function setVrAction(visible, label='REINICIAR') {
    if (vrAction) vrAction.setAttribute('visible', visible);
    if (vrActionLabel) vrActionLabel.setAttribute('value', label);
  }
  function updateHUD() {
    const current = LEVELS[level];
    const secs = Math.max(0, Math.ceil(timeRemaining));
    const progress = Math.min(100, Math.round(hits / current.required * 100));
    if (vrMain) vrMain.setAttribute('value', `RONDA ${level + 1}/3  |  ${current.title}`);
    if (vrSub) vrSub.setAttribute('value', `${score} PTS  |  ${hits}/${current.required} ACIERTOS  |  ${secs} SEG  |  AROS CONTINUOS`);
    if (miniHud) {
      // Los textos de este bloque provienen de constantes del juego, no de entradas externas.
      miniHud.innerHTML = `<div class="arcade-hud-strip">
        <div class="arcade-hud-logo">◉ RING TOSS / PRO</div>
        <div class="arcade-hud-group"><span class="arcade-hud-label">RONDA</span><strong class="arcade-hud-level">${level + 1} / 3</strong></div>
        <div class="arcade-hud-group"><span class="arcade-hud-label">PUNTOS</span><strong class="arcade-hud-number">${score}</strong></div>
        <div class="arcade-hud-group"><span class="arcade-hud-label">ACIERTOS</span><strong class="arcade-hud-number">${hits}/${current.required}</strong></div>
        <div class="arcade-hud-group"><span class="arcade-hud-label">TIEMPO</span><strong class="arcade-hud-number">${secs}s</strong></div>
        <div class="arcade-hud-group"><span class="arcade-hud-label">AROS</span><strong class="arcade-hud-number">∞</strong></div>
      </div><div class="arcade-hud-meter"><span style="width:${progress}%"></span></div>`;
    }
    lastSecond = secs;
  }
  function setupLevel(i) {
    level = i;
    hits = 0;
    timeRemaining = LEVELS[level].seconds;
    lastFrame = 0;
    state = 'playing';
    paintPegs();
    setVrAction(false);
    vrHud?.setAttribute('visible', true);
    miniHud?.classList.remove('is-hidden');
    hideScreen();
    updateHUD();
    showToast(LEVELS[i].hint + ' · ¡A lanzar!');
    document.dispatchEvent(new CustomEvent('ring-reset'));
  }
  function start() {
    clearTimeout(nextLevelTimer);
    score = 0;
    setupLevel(0);
  }
  function finish(won) {
    state = won ? 'victory' : 'game-over';
    setVrAction(true, 'OTRA PARTIDA');
    if (score > best) {
      best = score;
      try { localStorage.setItem('ringTossPROBest', String(best)); } catch (_) {}
    }
    miniHud?.classList.add('is-hidden');
    const title = won ? '¡CAMPEÓN <em>VR!</em>' : '¡TIEMPO <em>FUERA!</em>';
    const description = `Lograste ${score} puntos y tu récord es ${best}. Tus aros se recargan continuamente para volver a intentarlo.`;
    if (typeof scene.is === 'function' && scene.is('vr-mode')) {
      if (vrMain) vrMain.setAttribute('value', won ? '¡CAMPEON VR!' : '¡TIEMPO FUERA!');
      if (vrSub) vrSub.setAttribute('value', `${score} PUNTOS | ACERCATE AL BOTON PARA REINICIAR`);
      showToast(`${won ? '¡VICTORIA!' : 'FIN DE PARTIDA'} · ${score} PUNTOS`);
    } else {
      setScreen(title, description, 'VOLVER A JUGAR');
    }
  }
  function scored(peg) {
    if (state !== 'playing') return;
    const active = LEVELS[level];
    if (peg < active.range[0] || peg > active.range[1]) {
      showToast('¡Busca los postes iluminados de esta ronda!');
      return;
    }
    hits++;
    score += active.points;
    updateHUD();
    showToast(`+${active.points} PUNTOS   •   ${hits}/${active.required} ACIERTOS`);
    if (hits >= active.required) {
      state = 'transition';
      showToast(level === 2 ? '¡RETO COMPLETADO!' : '¡RONDA SUPERADA!');
      clearTimeout(nextLevelTimer);
      if (level === LEVELS.length - 1) {
        nextLevelTimer = setTimeout(() => finish(true), 1600);
      } else {
        nextLevelTimer = setTimeout(() => setupLevel(level + 1), 1700);
      }
    }
  }
  // RING_TOSS_PRO_V56_API: puente a la lógica REAL del juego, sin duplicarla.
  // Menú para cambiar de jugador sin salir del visor VR.
  function v56ShowMenu() {
    clearTimeout(nextLevelTimer);
    nextLevelTimer = 0;
    state = 'menu';
    level = 0; hits = 0; score = 0; timeRemaining = LEVELS[0].seconds;
    lastFrame = 0; lastSecond = -1;
    paintPegs();
    setVrAction(false);
    updateHUD();
    miniHud?.classList.add('is-hidden');
    vrHud?.setAttribute('visible', false);
    setScreen('RING TOSS <em>VR PRO</em>',
      'Preparado para el siguiente jugador. Selecciona COMENZAR PARTIDA.',
      'COMENZAR PARTIDA');
    if (scene.is?.('vr-mode')) hideScreen();
    document.dispatchEvent(new CustomEvent('ringtoss-v56-menu'));
  }
  function v56Pause() {
    if (state === 'transition') {
      clearTimeout(nextLevelTimer); nextLevelTimer = 0;
      state = 'paused-transition'; lastFrame = 0; return true;
    }
    if (state !== 'playing') return false;
    state = 'paused'; lastFrame = 0;
    return true;
  }
  function v56Resume() {
    if (state === 'paused-transition') {
      if (level === LEVELS.length - 1) finish(true);
      else setupLevel(level + 1);
      return true;
    }
    if (state !== 'paused') return false;
    state = 'playing'; lastFrame = 0;
    return true;
  }
  window.RING_TOSS_PRO_V56_API = Object.freeze({
    restart: () => start(),
    showMenu: v56ShowMenu,
    pause: v56Pause, resume: v56Resume,
    getState: () => state
  });

  document.addEventListener('arcade-peg-scored', e => scored(Number(e.detail?.peg ?? 0)));
  startButton?.addEventListener('click', start);
  document.addEventListener('keydown', e => {
    const isVR = typeof scene.is === 'function' && scene.is('vr-mode');
    if (e.code === 'KeyP' && !isVR && state === 'playing') scored(LEVELS[level].range[0]);
    if (e.code === 'KeyR' && !isVR) start();
  });
  scene.addEventListener('enter-vr', () => {
    hideScreen();
    if (state === 'menu') start();
    if (state === 'victory' || state === 'game-over') setVrAction(true, 'OTRA PARTIDA');
  });
  scene.addEventListener('exit-vr', () => {
    if (state === 'victory' || state === 'game-over') {
      setScreen('FIN DE <em>PARTIDA</em>', `Puntaje: ${score}. Récord: ${best}.`, 'VOLVER A JUGAR');
    } else if (state === 'menu') {
      screen?.classList.remove('is-hidden');
    }
  });
  vrAction?.addEventListener('click', () => {
    if (state === 'victory' || state === 'game-over') start();
  });
  function wireVRRay(hand) {
    if (!hand) return;
    hand.setAttribute('raycaster', 'objects: .vr-button; far: 4; showLine: true');
    hand.setAttribute('line', 'color: #69f5de; opacity: 0.85');
    const use = () => {
      if (state !== 'victory' && state !== 'game-over') return;
      const intersections = hand.components?.raycaster?.intersectedEls || [];
      if (intersections.includes(vrAction)) vrAction?.emit('click');
    };
    hand.addEventListener('triggerdown', use);
  }
  function setupScene() {
    if (wired) return;
    wired = true;
    wireVRRay($('leftHand'));
    wireVRRay($('rightHand'));
    vrHud?.setAttribute('visible', false);
    setVrAction(false);
    paintPegs();
  }
  scene.addEventListener('loaded', setupScene, { once: true });
  if (scene.hasLoaded) setupScene();
// V3.2: A-Frame usa el ciclo WebXR al entrar a realidad virtual.
  // window.requestAnimationFrame puede detenerse al entrar al visor.
  AFRAME.registerComponent('arcade-v32-clock', {
    tick: function (time, dt) {
      if (state !== 'playing') return;
      const elapsed = Math.min(Math.max(dt, 0) / 1000, 1.5);
      timeRemaining = Math.max(0, timeRemaining - elapsed);
      if (Math.ceil(timeRemaining) !== lastSecond) updateHUD();
      if (timeRemaining <= 0) finish(false);
    }
  });
  scene.setAttribute('arcade-v32-clock', '');
  // Diagnóstico accesible desde la consola sin modificar el estado del juego.
  window.RING_TOSS_V2_INFO = Object.freeze({ version:'2.0', ringCount:RING_COUNT, levelCount:LEVELS.length });
})();

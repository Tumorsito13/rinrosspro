/* Ring Toss VR PRO - personalización educativa. Mantener créditos originales. */
(() => {
  'use strict';
  const LEVELS = [
    { title: 'FERIA CLASICA', range: [1, 5], seconds: 90, required: 3, points: 25, color: '#41e8c8' },
    { title: 'NEON CHALLENGE', range: [6, 10], seconds: 75, required: 3, points: 50, color: '#ac83ff' },
    { title: 'DESAFIO FINAL', range: [11, 15], seconds: 60, required: 3, points: 100, color: '#ffd26b' }
  ];
  const $ = id => document.getElementById(id);
  const scene = document.querySelector('a-scene');
  if (!scene) { console.warn('Arcade PRO: escena A-Frame no encontrada.'); return; }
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
  let best = 0;
  try { best = Number(localStorage.getItem('ringTossPROBest') || 0); } catch (_) {}

  function setScreen(title, description, buttonLabel) {
    if (!screen) return;
    overlayTitle.textContent = title;
    overlayDescription.textContent = description;
    startButton.textContent = buttonLabel;
    screen.classList.remove('is-hidden');
  }
  function hideScreen() { screen?.classList.add('is-hidden'); }
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
  }
  function paintPegs() {
    const active = LEVELS[level];
    for (let i = 1; i <= 15; i++) {
      const peg = $(`peg${i}`);
      if (!peg) continue;
      const enabled = i >= active.range[0] && i <= active.range[1];
      peg.setAttribute('material', 'color', enabled ? active.color : '#586678');
      peg.setAttribute('material', 'emissive', enabled ? active.color : '#000000');
      peg.setAttribute('material', 'emissiveIntensity', enabled ? 0.35 : 0);
    }
  }
  function setVrAction(visible, text) {
    if (!vrAction) return;
    vrAction.setAttribute('visible', visible);
    if (vrActionLabel) vrActionLabel.setAttribute('value', text || 'REINICIAR');
  }
  function updateHUD() {
    const current = LEVELS[level];
    const sec = Math.max(0, Math.ceil(timeRemaining));
    const mainText = `NIVEL ${level + 1}/3  |  ${current.title}`;
    const subText = `PUNTOS ${score}  |  ACIERTOS ${hits}/${current.required}  |  TIEMPO ${sec}s`;
    if (vrMain) vrMain.setAttribute('value', mainText);
    if (vrSub) vrSub.setAttribute('value', subText);
    if (miniHud) {
      miniHud.innerHTML = `<span>${mainText}</span><span>${subText}</span>`;
    }
    lastSecond = sec;
  }
  function setupLevel(i) {
    level = i;
    hits = 0;
    timeRemaining = LEVELS[level].seconds;
    lastFrame = 0;
    state = 'playing';
    paintPegs();
    setVrAction(false);
    vrHud?.setAttribute('visible', 'true');
    miniHud?.classList.remove('is-hidden');
    hideScreen();
    updateHUD();
    showToast(`Nivel ${i + 1}: apunta a los postes iluminados`);
  }
  function start() {
    clearTimeout(nextLevelTimer);
    score = 0;
    setupLevel(0);
  }
  function finish(won) {
    state = won ? 'victory' : 'game-over';
    setVrAction(true, 'VOLVER A JUGAR');
    if (score > best) {
      best = score;
      try { localStorage.setItem('ringTossPROBest', String(best)); } catch (_) {}
    }
    const title = won ? '¡CAMPEON ARCADE!' : '¡SE ACABO EL TIEMPO!';
    const text = `Conseguiste ${score} puntos. Tu récord es ${best}. Puedes intentarlo otra vez.`;
    if (scene.is('vr-mode')) {
      showToast(title + ` | ${score} puntos`);
      if (vrMain) vrMain.setAttribute('value', title);
      if (vrSub) vrSub.setAttribute('value', `${score} PUNTOS | REINICIA CON EL BOTON`);
    } else {
      setScreen(title, text, 'JUGAR OTRA VEZ');
    }
    miniHud?.classList.add('is-hidden');
  }
  function scored(peg) {
    if (state !== 'playing') return;
    const active = LEVELS[level];
    if (peg < active.range[0] || peg > active.range[1]) {
      showToast('Ese poste no puntua en este nivel');
      return;
    }
    hits++;
    score += active.points;
    updateHUD();
    showToast(`+${active.points} PUNTOS  |  ${hits}/${active.required}`);
    if (hits >= active.required) {
      state = 'transition';
      if (level === LEVELS.length - 1) {
        nextLevelTimer = setTimeout(() => finish(true), 1500);
      } else {
        nextLevelTimer = setTimeout(() => setupLevel(level + 1), 1600);
      }
    }
  }
  document.addEventListener('arcade-peg-scored', e => scored(Number(e.detail?.peg || 0)));
  startButton?.addEventListener('click', start);
  document.addEventListener('keydown', e => {
    if (e.code === 'KeyP' && !scene.is('vr-mode') && state === 'playing') {
      // Prueba de la puntuación desde la computadora; no sustituye el control VR.
      scored(LEVELS[level].range[0]);
    }
    if (e.code === 'KeyR' && !scene.is('vr-mode')) start();
  });
  scene.addEventListener('enter-vr', () => {
    hideScreen();
    if (state === 'menu') start();
    if (state === 'victory' || state === 'game-over') setVrAction(true, 'VOLVER A JUGAR');
  });
  scene.addEventListener('exit-vr', () => {
    if (state === 'victory' || state === 'game-over') {
      setScreen('FIN DE PARTIDA', `Puntuacion: ${score}. Record: ${best}.`, 'JUGAR OTRA VEZ');
    }
  });
  vrAction?.addEventListener('click', () => {
    if (state === 'victory' || state === 'game-over') start();
  });

  function wireVRRay(hand) {
    if (!hand) return;
    hand.setAttribute('raycaster', 'objects: .vr-button; far: 4; showLine: true');
    hand.setAttribute('line', 'color: #40eac9; opacity: 0.8');
    const use = e => {
      if (e?.type === 'buttondown' && e.detail?.id !== 0) return;
      if (state !== 'victory' && state !== 'game-over') return;
      const intersections = hand.components?.raycaster?.intersectedEls || [];
      if (intersections.includes(vrAction)) vrAction.emit('click');
    };
    hand.addEventListener('triggerdown', use);
    hand.addEventListener('buttondown', use);
  }
  scene.addEventListener('loaded', () => {
    wireVRRay($('leftHand'));
    wireVRRay($('rightHand'));
    vrHud?.setAttribute('visible', 'false');
    setVrAction(false);
    paintPegs();
  }, { once: true });
  if (scene.hasLoaded) {
    wireVRRay($('leftHand'));
    wireVRRay($('rightHand'));
    vrHud?.setAttribute('visible', 'false');
    setVrAction(false);
    paintPegs();
  }
  function frame(now) {
    if (state === 'playing') {
      if (lastFrame) {
        const elapsed = Math.min((now - lastFrame) / 1000, 0.25);
        timeRemaining -= elapsed;
        if (timeRemaining <= 0) {
          timeRemaining = 0;
          updateHUD();
          finish(false);
        } else if (Math.ceil(timeRemaining) !== lastSecond) updateHUD();
      }
      lastFrame = now;
    } else {
      lastFrame = 0;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

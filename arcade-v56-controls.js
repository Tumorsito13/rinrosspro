/* Ring Toss VR PRO V5.6 — controles para múltiples jugadores.
 * Reiniciar / volver al menú dentro del visor. No cambia la jugabilidad.
 * Basado en Ring Toss VR de msub2 (MIT), conservar créditos.
 */
(() => {
  'use strict';
  if (window.RING_TOSS_V56_CONTROLS) return;
  const scene = document.querySelector('a-scene');
  const api = window.RING_TOSS_PRO_V56_API;
  if (!scene || !api || !window.AFRAME || !window.THREE) {
    console.warn('[Ring Toss V5.6] Faltan escena o API de menú.');
    return;
  }
  const $ = id => document.getElementById(id);
  const rings = () => [...document.querySelectorAll('.arcade-ring')];
  const pending = new Set();
  let panel = null, toggle = null, visible = false, pausedByPanel = false, lastPress = 0;
  let restoreLegacyButton = false;
  const buttons = {};
  window.RING_TOSS_V56_CONTROLS = { version:'5.6', ready:false, getState:()=>api.getState(), open:()=>openPanel(), close:()=>closePanel(), restart:()=>restartRound(), nextPlayer:()=>nextPlayer(), getPending:()=>pending.size };

  function af(tag, attrs, parent) {
    const el = document.createElement(tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    parent.appendChild(el);
    return el;
  }
  function txt(parent, value, x, y, z, width, color='#e8fcff') {
    return af('a-text', { value, position:`${x} ${y} ${z}`, width, align:'center', color,
      material:'shader: flat; side: double' }, parent);
  }
  function rect(parent,x,y,z,w,h,color,opacity=1) {
    return af('a-plane', { position:`${x} ${y} ${z}`, width:w,height:h,
      material:`shader: flat; side: double; color: ${color}; transparent: ${opacity<1}; opacity: ${opacity}` },parent);
  }
  function makeButton(parent,key,label,y,color) {
    const button = rect(parent,0,y,.035,1.54,.30,color);
    button.setAttribute('class','vr-button v56-ui');
    button.setAttribute('data-v56-action',key);
    txt(parent,label,0,y,.058,2.15,'#061329');
    buttons[key] = button;
    return button;
  }
  function makeWorldUI() {
    if (panel) return;
    toggle = af('a-entity',{id:'v56-menu-toggle', position:'2.02 2.40 -1.85'},scene);
    const little=rect(toggle,0,0,0,.86,.27,'#67ffe3');
    little.setAttribute('class','vr-button v56-ui');
    little.setAttribute('data-v56-action','toggle');
    txt(toggle,'MENU / RESET',0,0,.021,1.55,'#07162c');

    panel = af('a-entity',{id:'v56-vr-menu', position:'0 1.65 -1.55', visible:false},scene);
    rect(panel,0,0,0,1.90,2.00,'#071127',.97);
    rect(panel,0,.97,.012,1.91,.034,'#70ffe6');
    rect(panel,0,-.97,.012,1.91,.030,'#b18cff');
    txt(panel,'NEON COLOSSEUM',0,.78,.03,2.14,'#72ffe8');
    txt(panel,'CONTROL DE PARTIDA',0,.57,.03,1.68,'#c5d3f4');
    makeButton(panel,'resume','CONTINUAR',.31,'#7cffe8');
    makeButton(panel,'restart','REINICIAR DE CERO',-.10,'#ffda88');
    makeButton(panel,'menu','SIGUIENTE JUGADOR',-.51,'#c9a2ff');
    makeButton(panel,'close','CERRAR',-.83,'#86a7ce');
    window.RING_TOSS_V56_CONTROLS.ready = true;
  }

  function aimAtPlayer() {
    if (!panel) return;
    const camera = scene.camera || scene.querySelector('[camera]')?.object3D;
    if (!camera || !window.THREE) return;
    const origin = camera.getWorldPosition(new THREE.Vector3());
    const direction = camera.getWorldDirection(new THREE.Vector3());
    direction.y = 0;
    if (direction.lengthSq()<.01) direction.set(0,0,-1);
    direction.normalize();
    panel.object3D.position.set(origin.x+direction.x*1.45,Math.max(1.45,origin.y),origin.z+direction.z*1.45);
    panel.object3D.rotation.set(0,-Math.atan2(direction.x,-direction.z),0);
  }

  function refreshButtons() {
    if (!panel) return;
    const state = api.getState();
    const captions=panel.querySelectorAll('a-text');
    // Fourth a-text in menu is the first button caption; third is header.
    // Labels are created in order, so [2] is the first button label.
    if (captions[2]) captions[2].setAttribute('value',state==='menu'?'COMENZAR PARTIDA':state==='paused'?'CONTINUAR PARTIDA':state==='victory'||state==='game-over'?'VOLVER A JUGAR':'CONTINUAR');
    if (captions[4]) captions[4].setAttribute('value',state==='menu'?'LISTO PARA JUGAR':'SIGUIENTE JUGADOR');
  }
  function openPanel() {
    if (!panel) makeWorldUI();
    if (visible) return;
    pausedByPanel = api.pause();
    // Evita que el antiguo boton OTRA PARTIDA reciba el mismo gatillo
    // a traves del menu en 3D cuando la partida ya termino.
    const legacy = $('arcade-vr-action');
    restoreLegacyButton = !!legacy && legacy.getAttribute('visible') !== false &&
      (api.getState()==='victory' || api.getState()==='game-over');
    if (restoreLegacyButton) legacy.setAttribute('visible',false);
    aimAtPlayer();
    refreshButtons();
    visible=true;
    panel.setAttribute('visible',true);
  }
  function closePanel() {
    if (!panel) return;
    visible=false;
    panel.setAttribute('visible',false);
    if (pausedByPanel) api.resume();
    pausedByPanel=false;
    if (restoreLegacyButton && (api.getState()==='victory' || api.getState()==='game-over')) {
      $('arcade-vr-action')?.setAttribute('visible',true);
    }
    restoreLegacyButton=false;
  }

  function resetRing(el) {
    const grab=el?.components?.grabbable;
    const body=grab?.body?.rigidBody;
    const home=grab?._arcadeHome;
    const rotation=grab?._arcadeHomeRotation;
    if (!grab || !body || !home || !rotation) return false;
    if (grab.grabbed) { pending.add(el);return false; }
    clearTimeout(grab._arcadeRespawnTimer);
    grab._arcadeRespawnTimer = null;
    grab._arcadeRingToken = (grab._arcadeRingToken || 0) + 1;
    body.setLinvel({x:0,y:0,z:0},true);
    body.setAngvel({x:0,y:0,z:0},true);
    body.setTranslation({x:home.x,y:home.y,z:home.z},true);
    body.setRotation({x:rotation.x,y:rotation.y,z:rotation.z,w:rotation.w},true);
    el.object3D.position.copy(home);
    el.object3D.quaternion.copy(rotation);
    grab.released=false;
    grab._arcadeLastReleaseAt=0;
    grab._arcadeHasBeenThrown=false;
    grab._arcadeV32Candidate=null;
    grab._arcadeV4Candidate=null;
    pending.delete(el);
    return true;
  }
  function resetAllRings() { rings().forEach(resetRing); }

  function restartRound() {
    // El motor existente de la partida reinicia ronda, tiempo, puntos y aciertos.
    api.restart();
    resetAllRings();
    closePanel();
  }
  function nextPlayer() {
    // Detiene la partida, limpia puntuación e inicializa un menú DENTRO de VR.
    api.showMenu();
    resetAllRings();
    pausedByPanel=false;
    if (!visible) openPanel();
    refreshButtons();
  }
  function resumeOrStart() {
    const state = api.getState();
    if (state==='menu' || state==='victory' || state==='game-over') restartRound();
    else closePanel();
  }
  function command(action) {
    if (action==='toggle') { visible?closePanel():openPanel(); return; }
    if (action==='close') { closePanel();return; }
    if (action==='restart') { restartRound();return; }
    if (action==='menu') { nextPlayer();return; }
    if (action==='resume') { resumeOrStart();return; }
  }
  function wireHands() {
    for (const id of ['leftHand','rightHand']) {
      const hand=$(id); if (!hand || hand.dataset.v56Wired) continue;
      hand.dataset.v56Wired='true';
      hand.addEventListener('triggerdown', () => {
        if (!scene.is?.('vr-mode')) return;
        const intersections=hand.components?.raycaster?.intersectedEls || [];
        const el=intersections.find(node=>node?.classList?.contains('v56-ui') &&
          (node.dataset?.v56Action==='toggle' || visible));
        if (!el || performance.now()-lastPress<240) return;
        lastPress=performance.now();
        command(el.dataset.v56Action);
      });
      // Meta Quest: B (derecho) o Y (izquierdo), sin usar el gatillo de lanzamiento.
      hand.addEventListener(id==='rightHand'?'bbuttondown':'ybuttondown', () => {
        if (scene.is?.('vr-mode')) command('toggle');
      });
    }
  }
  function makeDesktopButtons() {
    if ($('v56-desktop-buttons')) return;
    const bar=document.createElement('div');bar.id='v56-desktop-buttons';
    const restart=document.createElement('button');restart.type='button';restart.textContent='REINICIAR';restart.addEventListener('click',restartRound);
    const menu=document.createElement('button');menu.type='button';menu.textContent='MENÚ PRINCIPAL';menu.addEventListener('click',()=>{api.showMenu();resetAllRings();});
    bar.append(restart,menu);document.body.appendChild(bar);
  }
  function install() {
    makeWorldUI(); wireHands(); makeDesktopButtons();
    window.AFRAME.registerComponent('arcade-v56-resets', {
      tick: function () {
        // Si se reinició con un aro en la mano, se restaura al soltarlo.
        if (!pending.size) return;
        for (const el of [...pending]) resetRing(el);
      }
    });
    scene.setAttribute('arcade-v56-resets','');
  }
  scene.addEventListener('loaded',install,{once:true});
  if (scene.hasLoaded) install();
})();

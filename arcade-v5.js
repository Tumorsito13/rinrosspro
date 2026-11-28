/* Ring Toss VR PRO V5.1 — Neon Coliseum
 * New elements: actual 3D meshes, accurate hoop scoring, auto-respawn, original synthesized soundtrack.
 * Designed as a drop-in layer on the user's working V3.2/V4 school fork.
 */
(() => {
  'use strict';
  if (window.__RING_TOSS_V5_RUNNING) return;
  window.__RING_TOSS_V5_RUNNING = true;
  const scene = document.querySelector('a-scene');
  const THREE = window.THREE;
  const AFRAME = window.AFRAME;
  const core = window.RingTossV5Core;
  if (!scene || !THREE || !AFRAME || !core) {
    console.error('[V5] Faltan scene, A-Frame, THREE o arcade-v5-core.js');
    return;
  }
  const $ = id => document.getElementById(id);
  const CYAN = 0x62f8ee, PURPLE = 0xa98bfa, GOLD = 0xffc66b;
  const zero = {x:0,y:0,z:0};
  const pegLayout = Array.from({length: 15}, (_, i) => ({
    id: i+1,
    x: [-.80,-.40,0,.40,.80][i % 5],
    y: [.50,.76,1.00][Math.floor(i/5)],
    z: [-1.90,-2.35,-2.73][Math.floor(i/5)]
  }));
  const ringStates = new WeakMap();
  const q = new THREE.Quaternion();
  const axis = new THREE.Vector3(0,0,1);
  let arena, portal, accentLights = [], burst = [], music = null;
  let lastLevel = -1;
  const shared = [];
  const mat = (color, emissive = 0x000000, power = 0, metalness = .35, roughness = .42) => {
    const m = new THREE.MeshStandardMaterial({color, emissive, emissiveIntensity: power, metalness, roughness});
    shared.push(m); return m;
  };
  const dark = mat(0x101b36), steel = mat(0x1e2b4a), side = mat(0x0a142c),
        edge = mat(0x0b2431, CYAN, 1.25), edge2 = mat(0x20162f, PURPLE, 1.15),
        gold = mat(0x352815, GOLD, 1.3), screen = mat(0x0b1233, 0x14285b, .9);

  function box(parent, x,y,z,w,h,d, material, rz=0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
    mesh.position.set(x,y,z); mesh.rotation.z = rz; parent.add(mesh); return mesh;
  }
  function cyl(parent,x,y,z,rt,rb,h, material, radial=12) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,radial), material);
    mesh.position.set(x,y,z); parent.add(mesh); return mesh;
  }
  function halo(parent,x,y,z,r,tube,material) {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(r,tube,7,46),material);
    mesh.position.set(x,y,z); parent.add(mesh); return mesh;
  }

  function makeArchitecture() {
    if (arena) return;
    // Designed from geometric meshes, not AI imagery or an unlicensed model.
    arena = new THREE.Group(); arena.name='V5_Neon_Coliseum';
    scene.object3D.add(arena);
    scene.setAttribute('background','color: #050b19');
    scene.setAttribute('fog','type: linear; color: #08132a; near: 8; far: 25');
    const sky=scene.querySelector('a-sky'); if (sky) sky.setAttribute('color','#070d21');
    // Keep legacy A-Frame lighting but tone it down to suit a night-time arena.
    scene.querySelectorAll('[light]').forEach(el => {
      const light=el.getAttribute('light');
      if(light?.type === 'directional')el.setAttribute('light','intensity',.32);
      if(light?.type === 'ambient')el.setAttribute('light','intensity',.28);
    });
    // Three-dimensional stage / monumental rear facade.
    box(arena,0,0,-5.6,9,.28,5.9,dark);
    box(arena,0,2.0,-8.2,10.8,4.3,.34,side);
    box(arena,-4.7,2.05,-4.9,.32,4.1,7.2,steel);
    box(arena,4.7,2.05,-4.9,.32,4.1,7.2,steel);
    for (let sign of [-1,1]) {
      const x=sign*3.42;
      for (let z of [-3.3,-5.3,-7.3]) {
        box(arena,x,2.15,z,.46,4.3,.48,dark);
        box(arena,x,2.16,z,.075,3.8,.55,sign<0?edge:edge2);
        box(arena,x,4.35,z,.95,.20,.90,steel);
        box(arena,x,.35,z,.86,.72,.85,steel);
        cyl(arena,x,4.55,z,.2,.2,.22,sign<0?edge:edge2);
      }
      for (let z of [-4.3,-6.3]) {
        box(arena,x,.9,z,.53,.16,1.4,side);
        box(arena,x,1.0,z,.57,.04,1.45,sign<0?edge:edge2);
      }
      box(arena,sign*4.5,3.84,-4.85,.24,.12,7.6,sign<0?edge:edge2);
    }
    // Arena grandstands and tiered risers.
    for (let step=0;step<3;step++) {
      const y=.38+step*.46, z=-6.35-step*.65;
      box(arena,0,y,z,7.1,.38,.78,step%2?steel:dark);
      box(arena,0,y+.22,z+.37,7.1,.055,.055,step%2?edge2:edge);
    }
    // Stage side stairways; physical pegs are separately maintained.
    for (let sign of [-1,1]) {
      for (let i=0;i<4;i++) {
        box(arena,sign*(2.0+i*.42),.22+i*.1,-3.15-i*.2,.37,.2+i*.2,.9,steel);
      }
    }
    // Tall portal with layered metal arches; a true modeled structure.
    for (let r of [1.5,1.76,2.03]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(r,.055,8,54,Math.PI),r===1.76?edge:steel);
      arch.position.set(0,2.1,-7.91); arena.add(arch);
    }
    for (let x of [-2.05,2.05]) {
      box(arena,x,1.95,-7.92,.25,3.55,.29,dark);
      box(arena,x,1.95,-7.75,.07,3.45,.07,edge2);
    }
    portal=halo(arena,0,2.1,-7.70,1.20,.047,edge2);
    // Overhead structural trusses, spot canisters and interior details.
    box(arena,0,4.5,-4.5,8.6,.25,.48,steel);
    box(arena,0,4.57,-4.2,8.6,.055,.07,edge);
    for (let x of [-3,-1.5,0,1.5,3]) {
      const can=cyl(arena,x,4.2,-4.4,.12,.18,.36,steel);
      can.rotation.x=-.36;
      cyl(arena,x,3.96,-4.34,.12,.12,.05,Math.abs(x)<1?gold:edge2);
    }
    // Floor tracks, thin and outside the throwing path.
    for (let x of [-2.85,2.85]) box(arena,x,.018,-3.2,.052,.019,6.5,x<0?edge:edge2);
    for (let z=-2.0; z>=-7.7;z-=.58) box(arena,0,.015,z,5.6,.012,.03,side);
    // Ceiling stars in one efficient draw call.
    const vertices=[];
    for(let i=0;i<160;i++) {
      const a=i*2.39996, radius=3.5+(i%17)*.50;
      vertices.push(Math.cos(a)*radius,4.0+(i%13)*.27,-8-(i%29)*.45);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    arena.add(new THREE.Points(geo,new THREE.PointsMaterial({color:0xaad8ff,size:.037,transparent:true,opacity:.75,sizeAttenuation:true})));
    // Small lighting budget for standalone Quest rendering.
    for(let i=0;i<2;i++) {
      const light=new THREE.PointLight(i===0?CYAN:PURPLE,.82,9);
      light.position.set(i===0?-2.8:2.8,3.2,-5.1);arena.add(light);accentLights.push(light);
    }
    const logo=document.createElement('a-text');
    logo.setAttribute('value','NEON COLOSSEUM  /  RING TOSS PRO');
    logo.setAttribute('position','0 4.33 -7.82');
    logo.setAttribute('align','center');logo.setAttribute('width','9');
    logo.setAttribute('color','#bdfaff');logo.setAttribute('material','shader: flat');
    logo.setAttribute('id','v5-3d-sign');scene.appendChild(logo);
  }

  function placePegsAndPlatforms() {
    // The original peg mixin is 0.5m tall, therefore stages align to peg-bottom.
    // setAttribute before scene load initializes Rapier in the correct position.
    const stageZ=[-1.90,-2.35,-2.73], stageY=[0,.26,.50];
    const oldStages = [...scene.querySelectorAll('a-box[rapier-body]')].filter(el => {
      const w=Number(el.getAttribute('width')), h=Number(el.getAttribute('height')), d=Number(el.getAttribute('depth'));
      return Math.abs(w-2)<.02 && Math.abs(h-.5)<.02 && Math.abs(d-.4)<.02;
    });
    for(let r=0;r<3;r++) {
      let stage=oldStages[r];
      if(!stage) {
        stage=document.createElement('a-box');stage.id='v5-target-stand-'+(r+1);
        stage.setAttribute('width','2');stage.setAttribute('height','.5');stage.setAttribute('depth','.4');
        stage.setAttribute('material',`color: ${r===0?'#213958':r===1?'#2e2755':'#3a2a48'}; metalness: .35; roughness: .45`);
        stage.setAttribute('rapier-body','shape: cuboid; type: fixed');
        scene.appendChild(stage);
      }
      const pos={x:0,y:stageY[r],z:stageZ[r]};
      stage.setAttribute('position',pos);
      if(stage.components?.['rapier-body']?.rigidBody) stage.components['rapier-body'].rigidBody.setTranslation(pos,true);
    }
    for(const peg of pegLayout) {
      const el=$('peg'+peg.id);
      if(!el) continue;
      const pos={x:peg.x,y:peg.y,z:peg.z};
      el.setAttribute('position',pos);
      if(el.components?.['rapier-body']?.rigidBody) el.components['rapier-body'].rigidBody.setTranslation(pos,true);
      const lx=$('peg'+peg.id+'Left'), rx=$('peg'+peg.id+'Right');
      for(const [child,dx] of [[lx,-.1],[rx,.1]]) if(child) {
        const c={x:peg.x+dx,y:peg.y-.25,z:peg.z};child.setAttribute('position',c);
        if(child.components?.['rapier-body']?.rigidBody) child.components['rapier-body'].rigidBody.setTranslation(c,true);
      }
    }
  }

  function stopOriginalMusic() {
    const bgm=$('bgm');
    if(bgm) {
      try { bgm.setAttribute('sound','volume',0);bgm.components?.sound?.stopSound(); }catch(_){ }
      try { bgm.removeAttribute('delayed-start'); }catch(_){ }
    }
    const audio=$('bgmFile'); if(audio){ audio.muted=true;try{audio.pause();}catch(_){ } }
  }

  function spawnBurst(peg) {
    if(!arena) return;
    const c=[CYAN,PURPLE,GOLD][Math.floor((peg.id-1)/5)];
    const material=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:1});
    const geometry=new THREE.SphereGeometry(.038,6,5);
    for(let i=0;i<9;i++) {
      const mesh=new THREE.Mesh(geometry,material);
      mesh.position.set(peg.x,peg.y+.23,peg.z);arena.add(mesh);
      const angle=i*Math.PI*2/9;
      burst.push({mesh,age:0,life:.53,vx:Math.cos(angle)*1.05,vy:.55+Math.sin(i*2)*.30,vz:Math.sin(angle)*.8});
    }
    setTimeout(()=>{geometry.dispose();material.dispose();},950);
  }

  // V5.1: a real audio file, started by a user gesture, instead of an oscillator loop.
  // HTMLAudio keeps playing while the headset is in WebXR on supported browsers.
  class OriginalMusic {
    constructor() {
      this.player = new Audio('ringtoss-theme-v51.wav?v=51');
      this.player.loop = true;
      this.player.preload = 'auto';
      this.player.volume = .68;
      this.muted = false;
      this.ctx = null;
      this.master = null;
      this.running = false;
      this.playError = '';
      this.startRequests = 0;
      this.player.addEventListener('playing', () => {
        this.running = true; this.playError = '';
        window.RING_TOSS_V51_STATUS.audio = 'sonando';
        const b = $('v51-audio-test'); if (b) b.textContent = '♪ AUDIO FUNCIONANDO';
      });
      this.player.addEventListener('pause', () => {
        this.running = false;
        window.RING_TOSS_V51_STATUS.audio = 'pausado';
      });
      this.player.addEventListener('error', () => {
        this.running = false;
        this.playError = 'No se pudo cargar ringtoss-theme-v51.wav';
        window.RING_TOSS_V51_STATUS.audio = 'archivo-no-encontrado';
        const b = $('v51-audio-test'); if(b) b.textContent = 'ERROR: ARCHIVO DE MUSICA';
      });
    }
    start() {
      this.startRequests++;
      if (this.muted) return Promise.resolve(false);
      this.player.muted = false;
      this.player.volume = .68;
      if (this.player.paused) {
        let attempt;
        try { attempt = this.player.play(); }
        catch (err) { this.playError = String(err); return Promise.resolve(false); }
        if (attempt && typeof attempt.then === 'function') {
          return attempt.then(() => {
            this.running = true;
            window.RING_TOSS_V51_STATUS.audio = 'sonando';
            return true;
          }).catch(err => {
            this.playError = String(err);
            window.RING_TOSS_V51_STATUS.audio = 'bloqueado-por-navegador';
            const b = $('v51-audio-test'); if(b) b.textContent = '▶ TOCAR PARA ACTIVAR';
            return false;
          });
        }
      }
      return Promise.resolve(true);
    }
    toggle() {
      this.muted = !this.muted;
      if (this.muted) this.player.pause();
      else this.start();
      const b = $('v5-audio-toggle');
      if(b) b.textContent = this.muted ? 'MÚSICA: OFF' : 'MÚSICA: ON';
      window.RING_TOSS_V51_STATUS.audio = this.muted ? 'silenciado' : 'activando';
    }
    // Keep the original score feedback as a small visual burst; no dependency on AudioContext.
    score() { /* scoring visuals are handled by spawnBurst */ }
    schedule() { /* WAV loops natively; WebXR does not need browser timers */ }
  }
  window.RING_TOSS_V51_STATUS = {version:'5.1', audio:'pendiente', score:0, shots:0, pegCount:0, lastPeg:0};
  music=new OriginalMusic();
  window.RING_TOSS_V5_MUSIC=music;
  function installMusic() {
    stopOriginalMusic();
    const startButton=$('arcade-start');
    // Audio must be unlocked from a real user gesture. The Enter VR control is
    // also watched because players may enter straight into VR without pressing START.
    startButton?.addEventListener('pointerdown', () => music.start());
    startButton?.addEventListener('click', () => music.start());
    scene.addEventListener('enter-vr', () => { stopOriginalMusic(); music.start(); });
    document.addEventListener('pointerdown', evt => {
      if (evt.target.closest?.('.a-enter-vr-button')) music.start();
    }, true);
    for (const id of ['leftHand','rightHand']) {
      $(id)?.addEventListener('triggerdown', () => { if (!music.running && !music.muted) music.start(); });
    }
    const controls = document.querySelector('.arcade-v3-controls');
    if (controls && !$('v51-audio-test')) {
      const test = document.createElement('button');
      test.type = 'button'; test.className = 'v5-audio-btn'; test.id = 'v51-audio-test';
      test.textContent = '▶ PROBAR MÚSICA';
      test.addEventListener('pointerdown', () => music.start());
      test.addEventListener('click', () => music.start());
      controls.appendChild(test);
    }
    // Music is created in-browser from original oscillator patterns, no external soundtrack.
    if(controls && !$('v5-audio-toggle')) {
      const b=document.createElement('button');b.id='v5-audio-toggle';b.className='v5-audio-btn';b.type='button';
      b.textContent='MÚSICA: ON';b.addEventListener('click',()=>{if(!music.ctx)music.start();music.toggle();});
      controls.appendChild(b);
    }
    document.addEventListener('keydown',e=>{if(e.code==='KeyM')music.toggle();});
    document.addEventListener('arcade-peg-scored',e=>{
      const p=pegLayout.find(p=>p.id===Number(e.detail?.peg));
      if(p){spawnBurst(p);music.score();}
    });
  }

  function recoverRing(el,g,rb) {
    const home=g._arcadeHome, rot=g._arcadeHomeRotation;
    if(!home||!rot||g.grabbed)return;
    clearTimeout(g._arcadeRespawnTimer);g._arcadeRespawnTimer=null;
    g._arcadeRingToken=(g._arcadeRingToken||0)+1;
    rb.setLinvel(zero,true);rb.setAngvel(zero,true);
    rb.setTranslation({x:home.x,y:home.y,z:home.z},true);
    rb.setRotation({x:rot.x,y:rot.y,z:rot.z,w:rot.w},true);
    el.object3D.position.copy(home);el.object3D.quaternion.copy(rot);
    g.released=false;g._arcadeLastReleaseAt=0;g._arcadeHasBeenThrown=false;
    document.dispatchEvent(new CustomEvent('ring-reset',{detail:{ringId:el.id}}));
  }

  AFRAME.registerComponent('arcade-v5-system', {
    init(){this.since=new Map();this._lastPegs=0;window.RING_TOSS_V5_STATUS={ready:true,ringCount:0,realScores:0,recovered:0};},
    tick(time,dt){
      const now=performance.now();
      const rings=[...scene.querySelectorAll('.arcade-ring')];
      window.RING_TOSS_V5_STATUS.ringCount=rings.length;
      for(const el of rings) {
        const g=el.components?.grabbable,rb=g?.body?.rigidBody;
        if(!g||!rb||!g._arcadeHome)continue;
        if(g.grabbed){this.since.delete(el.id);continue;}
        const shot=g._arcadeLastReleaseAt||0;
        if(shot&&g._arcadeHasBeenThrown) {
          let s=ringStates.get(el);
          if(!s){s=core.createState();ringStates.set(el,s);}
          const visualPos=el.object3D.getWorldPosition(new THREE.Vector3());
          const p={x:visualPos.x,y:visualPos.y,z:visualPos.z},v=rb.linvel();
          // The torus is rotated 90 degrees in A-Frame. Rapier's body
          // quaternion can omit that baked-in mesh rotation, falsely claiming
          // every flat ring is vertical. Read the VISUAL world quaternion.
          el.object3D.getWorldQuaternion(q);
          const upDot=axis.clone().applyQuaternion(q).dot(new THREE.Vector3(0,1,0));
          // Query the ACTUAL peg positions, not only the intended layout.
          // This matters because the physics component may initialize after the DOM.
          const realPegs = pegLayout.map(plan => {
            const pegEl = $('peg'+plan.id);
            const pegBody = pegEl?.components?.['rapier-body']?.rigidBody;
            const position = pegEl ? pegEl.object3D.getWorldPosition(new THREE.Vector3()) :
              pegBody ? pegBody.translation() : plan;
            return {id: plan.id, x: position.x, y: position.y, z: position.z,
              topY: position.y + .25};
          });
          window.RING_TOSS_V51_STATUS.pegCount = realPegs.length;
          const pegId=core.observe(s,{shot,now,position:p,upDot,vy:v.y,thrown:true,grabbed:false},realPegs);
          if(pegId) {
            g._arcadeV32ScoredAt=shot;
            document.dispatchEvent(new CustomEvent('arcade-peg-scored',{detail:{peg:pegId,ringId:el.id,source:'thread-through-v5'}}));
            window.RING_TOSS_V5_STATUS.realScores++;
            window.RING_TOSS_V51_STATUS.score++;
            window.RING_TOSS_V51_STATUS.lastPeg=pegId;
          }
        }
        // Recover rings knocked off the tray, even if they were NEVER grabbed.
        if(!g._arcadeHasBeenThrown&&!g._arcadeRespawnTimer) {
          const p=rb.translation(),h=g._arcadeHome;
          const away=Math.hypot(p.x-h.x,p.y-h.y,p.z-h.z)>.28 || p.y<.55;
          if(away){
            if(!this.since.has(el.id))this.since.set(el.id,now);
            if(now-this.since.get(el.id) > 640){recoverRing(el,g,rb);this.since.delete(el.id);window.RING_TOSS_V5_STATUS.recovered++;}
          } else this.since.delete(el.id);
        }
      }
      if(portal) portal.rotation.z+=dt*.00008;
      if (music?.ctx?.state === 'running') music.schedule();
      for(let i=burst.length-1;i>=0;i--) {
        const b=burst[i];b.age+=Math.min(dt,100)/1000;
        b.mesh.position.x+=b.vx*dt/1000;b.mesh.position.y+=b.vy*dt/1000;b.mesh.position.z+=b.vz*dt/1000;
        b.mesh.scale.setScalar(Math.max(.01,1-b.age/b.life));
        if(b.age>=b.life){arena.remove(b.mesh);burst.splice(i,1);}
      }
      const name=$('arcade-vr-main')?.getAttribute('value')||'';
      const found=name.match(/RONDA\s+(\d)/i), level=found?Number(found[1]):1;
      if(level!==lastLevel){lastLevel=level;const c=[CYAN,PURPLE,GOLD][Math.max(0,Math.min(2,level-1))];
        accentLights.forEach((light,i)=>light.color.setHex(i===0?CYAN:c));}
    }
  });

  function init() {
    placePegsAndPlatforms();
    makeArchitecture();
    installMusic();
    scene.setAttribute('arcade-v5-system','');
    document.querySelector('.arcade-kicker')?.replaceChildren(document.createTextNode('V5.1  /  NEON COLOSSEUM'));
    const hint=$('arcade-description');
    if(hint) hint.innerHTML='Una arena 3D, tres rondas y aros infinitos. <strong>Solo los encestes verdaderos suman puntos.</strong> ¡Conquista el Coliseo Neón!';
    window.RING_TOSS_V5_INFO={version:'5.1',physics:'preserved',score:'peg-top-crossing',arena:'3D modeled',music:'original WAV'};
  }
  // Defer script is executed after HTML parse, and before scene loaded.
  init();
})();

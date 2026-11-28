/* Ring Toss VR PRO V5.3 — Neon Colosseum PRO (visual only)
   Capa visual extra para la versión estable V5.x.
   No modifica físicas, puntuación ni cronómetro. */
(() => {
  'use strict';
  if (window.__RING_TOSS_V53__) return; window.__RING_TOSS_V53__ = true;
  const scene = document.querySelector('a-scene');
  if (!scene || !window.THREE) return;
  const THREE = window.THREE;
  const CYAN = 0x68ffe6, PURPLE = 0xb388ff, GOLD = 0xffd67a, STEEL = 0x202847, DARK = 0x0b1227;

  function makeMats() {
    return {
      dark: new THREE.MeshStandardMaterial({ color: DARK, metalness: .18, roughness: .82 }),
      steel: new THREE.MeshStandardMaterial({ color: STEEL, metalness: .45, roughness: .42 }),
      cyan: new THREE.MeshStandardMaterial({ color: CYAN, emissive: CYAN, emissiveIntensity: .9, metalness: .25, roughness: .35 }),
      purple: new THREE.MeshStandardMaterial({ color: PURPLE, emissive: PURPLE, emissiveIntensity: .85, metalness: .25, roughness: .38 }),
      gold: new THREE.MeshStandardMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: .75, metalness: .25, roughness: .42 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x5e7cff, emissive: 0x2746c5, emissiveIntensity: .22, metalness: .05, roughness: .15, transparent: true, opacity: .22 }),
      holoCyan: new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: .48 }),
      holoPurple: new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity: .44 }),
      holoGold: new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .38 })
    };
  }

  function add(parent, mesh) { parent.add(mesh); return mesh; }
  function box(parent, mat, x,y,z,w,h,d, rx=0,ry=0,rz=0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); return add(parent,m);
  }
  function cyl(parent, mat, x,y,z, rt,rb,h, radial=16, rx=0,ry=0,rz=0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,radial), mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); return add(parent,m);
  }
  function torus(parent, mat, x,y,z, r,tube, arc=Math.PI*2, rx=0,ry=0,rz=0) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r,tube,10,60,arc), mat); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); return add(parent,m);
  }

  function build() {
    if (scene.object3D.getObjectByName('V53_NeonColosseumPro')) return;
    const mats = makeMats();
    const root = new THREE.Group(); root.name='V53_NeonColosseumPro';
    scene.object3D.add(root);

    // Slightly richer atmosphere only.
    scene.setAttribute('fog', 'type: linear; color: #070d1f; near: 7; far: 28');
    const sky=scene.querySelector('a-sky'); if (sky) sky.setAttribute('color','#050914');

    // Outer stadium ring / bowl around the player.
    for (let i=0;i<24;i++) {
      const a = (i/24)*Math.PI*2;
      const r = 9.7;
      const x = Math.cos(a)*r, z = Math.sin(a)*r - 4.6;
      const h = 2.2 + (i%3)*.35;
      const c = i%3===0 ? mats.steel : mats.dark;
      box(root, c, x, h/2, z, .6, h, 1.8, 0, -a, 0);
      box(root, i%2?mats.cyan:mats.purple, x, h+.08, z, .64, .06, 1.86, 0,-a,0);
    }
    // Grandstands as wide wedges.
    for (let row=0; row<5; row++) {
      const radius = 7.2 + row*.65;
      const y = .45 + row*.34;
      const depth = .50;
      for (let seg=0; seg<18; seg++) {
        const a = -Math.PI*.88 + (seg/17)*Math.PI*1.76;
        const x = Math.cos(a)*radius;
        const z = Math.sin(a)*radius - 5.1;
        box(root, row%2?mats.dark:mats.steel, x, y, z, .9, .22, depth, 0, -a, 0);
      }
    }

    // Huge side towers.
    for (const sign of [-1,1]) {
      const x = sign*6.4;
      box(root, mats.dark, x, 2.9, -5.2, 1.1, 5.8, 1.1);
      box(root, sign<0?mats.cyan:mats.purple, x, 5.95, -5.2, 1.25, .12, 1.25);
      cyl(root, mats.gold, x, 6.45, -5.2, .23, .23, .38, 18);
      // vertical strips
      for (let j=0;j<3;j++) box(root, sign<0?mats.cyan:mats.purple, x + sign*.23, 1.4+j*1.5, -4.67, .06, 1.05, .06);
    }

    // Floating hologram billboards left and right.
    const panels = [];
    for (const [x,mat,label] of [[-4.2,mats.holoCyan,'RING'],[4.2,mats.holoPurple,'TOSS']]) {
      const g = new THREE.Group(); g.position.set(x,2.6,-3.6); root.add(g); panels.push(g);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.25), mat); g.add(plane);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.35,.06,.06), mats.steel); frame.position.y=.66; g.add(frame);
      const frame2 = frame.clone(); frame2.position.y=-.66; g.add(frame2);
      const v1 = new THREE.Mesh(new THREE.BoxGeometry(.06,1.38,.06), mats.steel); v1.position.x=-1.14; g.add(v1);
      const v2 = v1.clone(); v2.position.x=1.14; g.add(v2);
      // fake lines on display
      for(let i=0;i<5;i++) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(1.55,.05,.01), i%2?mats.holoGold:mat);
        l.position.set(0,.35-i*.18,.01); g.add(l);
      }
      g.userData.spin = x<0 ? .005 : -.005;
    }

    // Crown rings and overhead halo.
    const crown = new THREE.Group(); crown.position.set(0,4.3,-4.8); root.add(crown);
    const ringA = torus(crown, mats.cyan, 0,0,0, 4.6,.08, Math.PI*2, Math.PI/2,0,0);
    const ringB = torus(crown, mats.purple, 0,.2,0, 3.4,.06, Math.PI*2, Math.PI/2,0,0);
    const ringC = torus(crown, mats.gold, 0,-.1,0, 2.3,.05, Math.PI*2, Math.PI/2,0,0);
    crown.userData.animate = true;

    // Laser beams / light bars in the roof.
    for (let i=0;i<10;i++) {
      const x = -4.5 + i;
      box(root, i%2?mats.cyan:mats.purple, x, 4.9, -4.7, .05, .05, 5.8, 0,0,0);
    }

    // Distant skyline silhouettes so turning around looks filled.
    for (let side=0; side<2; side++) {
      const zBase = side===0 ? 3.5 : -13.0;
      for(let i=0;i<18;i++) {
        const x = -12 + i*1.35;
        const h = 1.5 + (i%5)*.7 + (side? .7:0);
        box(root, mats.dark, x, h/2, zBase + ((i%2)*.25), .9, h, .9);
        box(root, i%3===0?mats.cyan:(i%3===1?mats.purple:mats.gold), x, h+.03, zBase + ((i%2)*.25), .94, .045, .94);
      }
    }

    // Floor accents surrounding play lane only.
    for (let i=0;i<26;i++) {
      const z = .7 - i*.55;
      box(root, i%2?mats.cyan:mats.purple, -3.05,.012,z,.28,.008,.04);
      box(root, i%2?mats.cyan:mats.purple,  3.05,.012,z,.28,.008,.04);
    }
    // Decorative side hoops
    for (const sign of [-1,1]) {
      for (let i=0;i<4;i++) torus(root, i%2?mats.cyan:mats.gold, sign*5.45, 1.3+i*.72, -6.7, .34,.03, Math.PI*2, 0,Math.PI/2,0);
    }

    // Create stars particle cloud.
    const verts = [];
    for (let i=0;i<240;i++) {
      const x = (Math.random()*30)-15;
      const y = 3.2 + Math.random()*5.3;
      const z = -16 + Math.random()*24;
      verts.push(x,y,z);
    }
    const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.Float32BufferAttribute(verts,3));
    const pmat = new THREE.PointsMaterial({ color: 0xb8dfff, size: .045, transparent:true, opacity:.8, sizeAttenuation:true });
    const stars = new THREE.Points(pgeo, pmat); root.add(stars);

    // Extra lights.
    const l1 = new THREE.PointLight(CYAN, .95, 11); l1.position.set(-3.8,3.1,-3.7); root.add(l1);
    const l2 = new THREE.PointLight(PURPLE, .95, 11); l2.position.set(3.8,3.1,-3.7); root.add(l2);
    const l3 = new THREE.PointLight(GOLD, .72, 9); l3.position.set(0,4.6,-7.2); root.add(l3);

    // animated update
    const clock = new THREE.Clock();
    function tick() {
      const t = clock.getElapsedTime();
      crown.rotation.y = t*.16;
      ringA.rotation.z = t*.12; ringB.rotation.z = -t*.18; ringC.rotation.z = t*.24;
      panels.forEach((g, idx) => {
        g.rotation.y = Math.sin(t*0.55 + idx)*.22 + (idx===0? .20 : -.20);
        g.position.y = 2.55 + Math.sin(t*1.2 + idx)*.08;
      });
      const logo = document.getElementById('v5-3d-sign');
      if (logo) {
        const hue = 180 + Math.sin(t*.6)*35;
        logo.setAttribute('color', `hsl(${hue}, 100%, 82%)`);
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  if (scene.hasLoaded) build(); else scene.addEventListener('loaded', build, { once: true });
})();

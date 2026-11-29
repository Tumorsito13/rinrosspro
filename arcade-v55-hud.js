/* Ring Toss VR PRO V5.5 — Neon Champion HUD.
   Actualización exclusivamente de presentación (datos leídos, nunca modificados).
   Compatible con la interfaz de V5.2–V5.4 / Meta Quest 3S.
   Base: Ring Toss VR de msub2 (MIT); conservar los créditos correspondientes.
*/
(() => {
  'use strict';
  if (window.RING_TOSS_V55_HUD) return;
  const scene = document.querySelector('a-scene');
  if (!scene || !window.AFRAME) return;

  const $ = (id) => document.getElementById(id);
  const COLORS = ['#63fbe2', '#c6a2ff', '#ffdc82'];
  const LAST = { score: null, round: 1, sec: 100, hits: 0, required: 3, won: false };
  const els = {};
  const root = $('arcade-hud');
  const main = $('arcade-vr-main');
  const sub = $('arcade-vr-sub');
  if (!root || !main || !sub) return;
  window.RING_TOSS_V55_HUD = {version:'5.5', ready:false, renderCount:0, data:LAST};

  function af(tag, attrs, parent) {
    const node = document.createElement(tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent.appendChild(node);
    return node;
  }
  function plane(parent, id, x,y,z,w,h,color,opacity=1) {
    return af('a-plane', {
      id, position:`${x} ${y} ${z}`, width:w, height:h,
      material:`shader: flat; color: ${color}; opacity: ${opacity}; transparent: ${opacity<1}; side: double`
    },parent);
  }
  function text(parent,id,value,x,y,z,width,color,align='center') {
    return af('a-text', {
      id, value, position:`${x} ${y} ${z}`, width,
      color, align, 'side':'double', material:'shader: flat'
    },parent);
  }

  function buildBoard() {
    if ($('v55-vr-board')) return;
    const board = af('a-entity', {id:'v55-vr-board', position:'0 0 0'}, root);
    // Opaque panel is slightly in front of the original HUD text, which remains
    // in the DOM as the authoritative read-only source of score/time/round.
    plane(board,'v55-shadow',0,-.018,.045,3.63,1.00,'#030918',.97);
    plane(board,'v55-glass',0,0,.051,3.53,.94,'#0a1531',1);
    plane(board,'v55-line-top',0,.456,.063,3.54,.028,'#6dffe8');
    plane(board,'v55-line-bottom',0,-.459,.063,3.54,.020,'#ac88ff');
    plane(board,'v55-line-left',-1.752,0,.065,.016,.89,'#61fce3');
    plane(board,'v55-line-right',1.752,0,.065,.016,.89,'#ba8aff');
    text(board,'v55-brand','NEON COLOSSEUM    /    MARCADOR EN VIVO',0,.363,.092,3.1,'#a6ffe8');
    plane(board,'v55-header-sep',0,.275,.075,3.31,.012,'#274469');
    for (let i=0;i<3;i++) {
      const x=(i-1)*1.13;
      plane(board,`v55-cell-${i}`,x,-.011,.075,1.035,.508,i===0?'#112c39':(i===1?'#241b42':'#182947'),.97);
    }
    text(board,'v55-label-score','PUNTOS',-1.13,.155,.098,.84,'#91c5d7');
    text(board,'v55-label-time','TIEMPO',0,.155,.098,.84,'#b8aee2');
    text(board,'v55-label-hits','ACIERTOS',1.13,.155,.098,.84,'#d9caa4');
    els.score=text(board,'v55-number-score','000',-1.13,-.060,.103,1.38,'#6affec');
    els.time=text(board,'v55-number-time','100s',0,-.060,.103,1.38,'#f7f8ff');
    els.hits=text(board,'v55-number-hits','0/3',1.13,-.060,.103,1.38,'#ffd881');
    els.round=text(board,'v55-round','RONDA 1/3   -   FERIA CLASICA',-.94,-.360,.099,2.05,'#d2defd','left');
    const dots=[];
    for (let i=0;i<3;i++) dots.push(plane(board,`v55-stage-${i+1}`, .61+i*.30,-.351,.098,.255,.082,i===0?COLORS[0]:'#293653'));
    els.stages=dots;
    els.popup=text(board,'v55-popup','+25',0,-.707,.11,1.1,'#6affe7');
    els.popup.setAttribute('visible',false);
    els.glass=$('v55-glass');
    window.RING_TOSS_V55_HUD.ready=true;
  }

  function parseNow() {
    const line = String(main.getAttribute('value') || '');
    const metrics = String(sub.getAttribute('value') || '');
    const round = /RONDA\s*(\d)\s*\/\s*3/i.exec(line);
    const pts = /([\d.,]+)\s*(?:PTS|PUNTOS)/i.exec(metrics);
    const time = /(\d+)\s*SEG\b/i.exec(metrics);
    const hits = /(\d+)\s*\/\s*(\d+)\s*ACIERTOS/i.exec(metrics);
    const won = /CAMPE[ÓO]N|VICTORIA/i.test(line);
    const lost = /TIEMPO FUERA|GAME OVER/i.test(line);
    return {
      round:round ? Math.max(1,Math.min(3,Number(round[1]))) : LAST.round,
      score:pts ? Number(pts[1].replace(/,/g,'')) : (LAST.score ?? 0),
      seconds:time ? Number(time[1]) : LAST.sec,
      hits:hits ? Number(hits[1]) : LAST.hits,
      required:hits ? Number(hits[2]) : LAST.required,
      won,lost
    };
  }

  function render(timeMs) {
    if (!els.score) return;
    const s=parseNow();
    if (s.score !== LAST.score) {
      if (LAST.score !== null && s.score>LAST.score && !s.won) {
        els.popup.setAttribute('value',`+${s.score-LAST.score} PTS`);
        els.popup.setAttribute('visible',true);
        window.RING_TOSS_V55_HUD.flashUntil=timeMs+1100;
      }
      els.score.setAttribute('value',String(s.score).padStart(3,'0'));
      LAST.score=s.score;
    }
    if (LAST.sec!==s.seconds) {
      els.time.setAttribute('value',`${s.seconds}s`);
      els.time.setAttribute('color',s.seconds<=15?'#ff798d':'#f7f8ff');
      LAST.sec=s.seconds;
    }
    if (LAST.hits!==s.hits || LAST.required!==s.required || LAST.round!==s.round) {
      els.hits.setAttribute('value',`${s.hits}/${s.required}`);
      LAST.hits=s.hits; LAST.required=s.required;
    }
    if (LAST.round!==s.round || LAST.won!==s.won || LAST.lost!==s.lost) {
      const label=s.won?'VICTORIA  -  CAMPEON VR':s.lost?'TIEMPO FUERA':
        `RONDA ${s.round}/3   -   ${['FERIA CLASICA','NEON CHALLENGE','GRAN FINAL'][s.round-1]}`;
      els.round.setAttribute('value',label);
      els.round.setAttribute('color',COLORS[s.round-1]);
      els.stages.forEach((dot,i)=>dot.setAttribute('color',i<s.round?COLORS[s.round-1]:'#293653'));
      LAST.round=s.round; LAST.won=s.won; LAST.lost=s.lost;
    }
    if (window.RING_TOSS_V55_HUD.flashUntil && timeMs>window.RING_TOSS_V55_HUD.flashUntil) {
      els.popup.setAttribute('visible',false);
      window.RING_TOSS_V55_HUD.flashUntil=0;
    }
    // Desktop HUD is *only* styled; all figures still come from arcade-pro.js.
    const desktop=document.querySelector('#arcade-mini-hud .arcade-hud-strip');
    if(desktop) desktop.classList.toggle('v55-danger-time',s.seconds<=15);
    window.RING_TOSS_V55_HUD.renderCount++;
  }

  window.AFRAME.registerComponent('arcade-v55-scoreboard',{
    init:function(){ buildBoard(); this.lastRender=-999; },
    tick:function(time){ if(time-this.lastRender<160)return;this.lastRender=time;render(time); }
  });
  scene.setAttribute('arcade-v55-scoreboard','');
})();

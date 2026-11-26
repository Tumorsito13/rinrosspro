#!/usr/bin/env python3
"""Instala Arcade PRO sobre una copia local de msub2/ring-toss-vr.
No descarga nada, conserva lib/, res/ y el archivo LICENSE.
Crea copias de seguridad antes de sobrescribir.
"""
from pathlib import Path
import re
import shutil
import sys

ROOT = Path(__file__).resolve().parent

INTRO = '''
<div id="arcade-overlay" role="dialog" aria-labelledby="arcade-title">
  <section class="arcade-shell">
    <div class="arcade-kicker">Meta Quest 3S · Proyecto VR</div>
    <h1 id="arcade-title">RING TOSS <em>PRO</em></h1>
    <p id="arcade-description" class="arcade-subtitle">Tres niveles, tres desafios y una sola mision: encestar los aros en los postes iluminados. En tu Quest, entra en VR para comenzar.</p>
    <div class="arcade-pills"><span>🎯 3 niveles</span><span>⏱️ Contrarreloj</span><span>🏆 Record personal</span></div>
    <button type="button" id="arcade-start" class="arcade-button">COMENZAR JUEGO</button>
    <p class="arcade-foot">En la laptop: tecla P = simular acierto · tecla R = reiniciar<br>En los Quest: usa los controles para lanzar aros</p>
  </section>
</div>
<div id="arcade-mini-hud" class="is-hidden" aria-live="polite"></div>
<div id="arcade-toast" role="status"></div>
'''

VR_HUD = '''
<!-- HUD arcade en realidad virtual -->
<a-entity id="arcade-hud" position="0 2.38 -1.65" visible="false">
  <a-plane width="2.65" height="0.55" color="#08142a" opacity="0.92" material="shader: flat; side: double"></a-plane>
  <a-text id="arcade-vr-main" value="RING TOSS PRO" align="center" width="2.5" color="#41e8c8" position="0 0.11 0.015"></a-text>
  <a-text id="arcade-vr-sub" value="LISTO" align="center" width="2.45" color="#f5fbff" position="0 -0.13 0.015"></a-text>
  <a-plane id="arcade-vr-action" class="vr-button" width="1.35" height="0.3" color="#20bfa6" position="0 -0.5 0" visible="false" material="shader: flat">
    <a-text id="arcade-vr-action-label" value="VOLVER A JUGAR" width="1.75" color="#08142a" align="center" position="0 0 0.03"></a-text>
  </a-plane>
</a-entity>
'''

LAUNCH = '''applyVelocity: function () {
    // La posición del aro NO da una lectura fiable cuando está sujeto a la mano.
    // Usamos la velocidad muestreada del control y una ayuda frontal moderada.
    const forward = this._proForward || new THREE.Vector3(0, 0, -1);
    const handSpeed = this._proSpeed ? this._proSpeed.clone() : new THREE.Vector3();
    const forwardAssist = window.RING_TOSS_PRO_THROW_ASSIST ?? 3.8;
    const upwardAssist = window.RING_TOSS_PRO_UP_ASSIST ?? 2.2;
    const velocity = handSpeed.multiplyScalar(0.65).addScaledVector(forward, forwardAssist);
    velocity.y = Math.max(velocity.y + upwardAssist, 1.9);
    velocity.clampLength(0, 9);
    if (this.body?.rigidBody) {
        this.body.rigidBody.setLinvel({ x: velocity.x, y: velocity.y, z: velocity.z }, true);
    }
}'''


def replace_once(source: str, pattern: str, replacement: str, explanation: str, flags=0):
    new, n = re.subn(pattern, replacement, source, count=1, flags=flags)
    if n != 1:
        raise ValueError(f'No se encontró exactamente una vez: {explanation}. No se ha guardado nada.')
    return new


def update_index(html):
    if 'arcade-pro.js' in html:
        raise ValueError('El archivo index.html ya incluye Arcade PRO. No lo apliques dos veces.')
    html = replace_once(html, r'</head>',
                        '<link rel="stylesheet" href="arcade-pro.css">\n<script src="arcade-pro.js" defer></script>\n</head>',
                        'cierre de head', re.I)
    html = replace_once(html, r'<title>.*?</title>', '<title>Ring Toss VR PRO · Arcade Challenge</title>', 'título', re.I | re.S)
    html = replace_once(html, r'<body[^>]*>', lambda m: m.group(0) + '\n' + INTRO, 'apertura de body', re.I)
    html = replace_once(html, r'</a-scene>', VR_HUD + '\n</a-scene>', 'cierre de escena', re.I)
    # No eliminar score: sigue siendo parte del proyecto original.
    html = replace_once(html, r'(<a-text\s+id="score"[^>]*)(></a-text>)',
                        lambda m: m.group(1) + ' visible="false"' + m.group(2), 'marcador original')
    for i in range(1, 16):
        pattern = rf'(<a-entity\s+id="peg{i}"[^>]*)(></a-entity>)'
        def add_score(m, num=i):
            attr = m.group(1)
            if 'score-increaser=' not in attr:
                attr += f' score-increaser="peg: {num}"'
            return attr + m.group(2)
        html = replace_once(html, pattern, add_score, f'poste {i}')
    # Actualiza el query de cacheo para que Quest use la física nueva.
    html = re.sub(r'(<script\s+src="rapier\.js)(?:\?v=[^"\']+)?("\s+type="module")',
                  r'\g<1>?v=pro1\2', html)
    return html


def update_physics(js):
    if 'RING_TOSS_PRO_THROW_ASSIST' in js:
        raise ValueError('Arcade PRO ya fue instalado en rapier.js.')
    marker = "AFRAME.registerComponent('score-increaser',"
    pos = js.find(marker)
    if pos < 0: raise ValueError('No encontré el componente score-increaser.')
    prefix = js[:pos]
    if not re.search(r'\}\);\s*$', prefix):
        # En el GitHub mostrado, después de applyVelocity falta el cierre del componente.
        js = prefix + '\n});\n\n' + js[pos:]
    js = replace_once(
        js,
        r'applyVelocity\s*:\s*function\s*\([^)]*\)\s*\{.*?\n\s*\}(?=\s*\n\s*\}\);\s*\n\s*AFRAME\.registerComponent\(\s*[\'\"]score-increaser)',
        LAUNCH,
        'función applyVelocity al final del componente grabbable',
        re.S
    )
    js = replace_once(
        js,
        r'this\.prevDelta\s*=\s*dt\s*;\s*this\.prevPos\.copy\(this\.el\.object3D\.position\)\s*;',
        '''this.prevDelta = dt;
            // Medir directamente el movimiento del control en coordenadas globales.
            if (this.parent) {
                const position = this.parent.getWorldPosition(new THREE.Vector3());
                if (this._proPrevPosition) {
                    const seconds = Math.max(dt / 1000, 0.008);
                    const sample = position.clone().sub(this._proPrevPosition).divideScalar(seconds);
                    if (this._proSpeed) this._proSpeed.lerp(sample, 0.4);
                    else this._proSpeed = sample;
                }
                this._proPrevPosition = position;
            }''',
        'captura de posición del control'
    )
    js = replace_once(
        js,
        r'(grab\s*:\s*function\s*\(parent\)\s*\{\s*this\.grabbed\s*=\s*true\s*;)',
        r'\1\n        this._proSpeed = null;\n        this._proPrevPosition = null;',
        'función grab'
    )
    js = replace_once(
        js,
        r'(release\s*:\s*function\s*\(\)\s*\{\s*this\.grabbed\s*=\s*false\s*;\s*this\.released\s*=\s*true\s*;)',
        r'\1\n        const handQuat = this.parent ? this.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();\n        this._proForward = new THREE.Vector3(0, 0, -1).applyQuaternion(handQuat).normalize();',
        'función release'
    )
    # En vez de sumar 25 puntos indiscriminadamente, avisar qué poste recibió el aro.
    js = replace_once(
        js,
        r'document\.querySelector\(\s*[\'\"]#score[\'\"]\s*\)\.components\.score\.increaseScore\(25\)\s*;',
        "document.dispatchEvent(new CustomEvent('arcade-peg-scored', { detail: { peg: this.data.peg } }));",
        'suma de puntos del componente score-increaser'
    )
    return js


def main():
    index = ROOT / 'index.html'
    rapier = ROOT / 'rapier.js'
    if not index.is_file() or not rapier.is_file():
        print('ERROR: Copia este kit dentro de la carpeta original del juego (con index.html y rapier.js).')
        sys.exit(1)
    try:
        patched_html = update_index(index.read_text(encoding='utf-8'))
        patched_rapier = update_physics(rapier.read_text(encoding='utf-8'))
    except ValueError as error:
        print(f'ERROR: {error}')
        sys.exit(1)
    for file in (index, rapier):
        backup = file.with_suffix(file.suffix + '.antes_de_pro.bak')
        if not backup.exists(): shutil.copyfile(file, backup)
    index.write_text(patched_html, encoding='utf-8')
    rapier.write_text(patched_rapier, encoding='utf-8')
    print('LISTO: Ring Toss VR PRO instalado.')
    print('Se conservaron las carpetas lib/, res/, LICENSE y el README original.')
    print('Se crearon respaldos *.antes_de_pro.bak.')
    print('Abre index.html con Live Server en VS Code para probarlo.')
    print('En la computadora pulsa P para SIMULAR un enceste y comprobar los niveles.')
    print('En Meta Quest 3S comprueba los lanzamientos reales y ajusta fuerza si hace falta.')

if __name__ == '__main__':
    main()

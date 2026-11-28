#!/usr/bin/env python3
"""Aplica Ring Toss VR PRO V3.1 a una copia local de la V2.
El parche es intencionalmente conservador: no reescribe la geometría ni el sistema de grab.
Se conserva la licencia del juego original. Crea respaldos antes de modificar.
"""
from pathlib import Path
import re
import shutil
import sys

ROOT = Path(__file__).resolve().parent

PHYSICS_V3 = '''applyVelocity: function () {
    // V3: velocidad del control suavizada, sin lanzamiento artificial exagerado.
    const hand = this._proSpeed ? this._proSpeed.clone() : new THREE.Vector3();
    if (![hand.x, hand.y, hand.z].every(Number.isFinite)) hand.set(0, 0, 0);
    hand.clampLength(0, 3.4); // Limita lecturas erráticas del seguimiento VR.
    const forward = (this._proForward || new THREE.Vector3(0, 0, -1)).clone().normalize();
    const scale = Math.max(0.55, Math.min(1.3, Number(window.RING_TOSS_PRO_V3_STRENGTH) || 0.78));
    // Menos empuje por defecto, más dependencia del movimiento real de la mano.
    const velocity = hand.multiplyScalar(0.87).addScaledVector(forward, 0.90);
    velocity.y += 0.58;
    velocity.clampLength(0, 3.9).multiplyScalar(scale);
    const rb = this.body && this.body.rigidBody;
    if (rb) {
      rb.setLinvel({ x: velocity.x, y: velocity.y, z: velocity.z }, true);
      // Evita que la simulación añada giros extremos al soltar el aro.
      const spin = rb.angvel();
      rb.setAngvel({ x: spin.x * 0.4, y: spin.y * 0.4, z: spin.z * 0.4 }, true);
    }
  }'''

# Memoriza al construir cada aro el punto de estacionamiento, no al lanzarlo.
CAPTURE_SPAWN = '''this.body = this.el.components['rapier-body'];
    // V3: guardar el lugar ORIGINAL de este aro (antes de cualquier lanzamiento).
    this._arcadeHome = this.el.object3D.position.clone();
    this._arcadeHomeRotation = this.el.object3D.quaternion.clone();
    this._arcadeRespawnTimer = null;
    this._arcadeRingToken = 0;'''

# Tras la suelta, el cuerpo sigue volando 1,25 s, luego vuelve a su casilla.
# El temporizador comprueba token+grabbed para no teletransportar un aro en la mano.
RESPAWN_V3 = '''// V3: recarga automática por ranura, con posición inicial persistente.
        // No se crean cuerpos físicos nuevos: la escena mantiene exactamente 12 aros.
        clearTimeout(this._arcadeRespawnTimer);
        const token = ++this._arcadeRingToken;
        const ring = this;
        const recycle = () => {
          if (token !== ring._arcadeRingToken) return;
          const rb = ring.body && ring.body.rigidBody;
          if (!rb || ring.grabbed) {
            ring._arcadeRespawnTimer = setTimeout(recycle, 220);
            return;
          }
          const home = ring._arcadeHome;
          const q = ring._arcadeHomeRotation;
          rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
          rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
          rb.setTranslation({ x: home.x, y: home.y, z: home.z }, true);
          rb.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
          ring.el.object3D.position.copy(home);
          ring.el.object3D.quaternion.copy(q);
          ring.released = false;
          document.dispatchEvent(new CustomEvent('ring-reset', { detail: { ringId: ring.el.id } }));
        };
        this._arcadeRespawnTimer = setTimeout(recycle, 1250);'''

BUTTONS_V3 = '''<div class="arcade-v3-controls" aria-label="Ajustar lanzamiento">
        <div class="arcade-v3-heading"><span>CONTROL DE LANZAMIENTO</span><strong id="v3-mode-label">SUAVE</strong></div>
        <div class="arcade-v3-presets" role="group" aria-label="Fuerza de lanzamiento">
          <button type="button" data-v3-strength="0.78" class="is-selected">SUAVE</button>
          <button type="button" data-v3-strength="1.00">NORMAL</button>
          <button type="button" data-v3-strength="1.22">FUERTE</button>
        </div>
        <p>Selecciona una fuerza ANTES de entrar a VR. Puedes cambiarla después de las pruebas.</p>
      </div>
      '''

def replace_one(source, pattern, replacement, description, flags=0):
    text, count = re.subn(pattern, replacement, source, count=1, flags=flags)
    if count != 1:
        raise ValueError(f'No encontré la sección necesaria: {description}. No se modificaron archivos.')
    return text


def update_index(html):
    if 'RING TOSS VR PRO V3' in html:
        raise ValueError('La versión V3 ya se aplicó a index.html.')
    if 'RING TOSS VR PRO V2: dispensador' not in html:
        raise ValueError('No identifiqué el dispensador de V2; utiliza la carpeta V2 que probaste.')
    html = replace_one(html,
        r'(?=<button\s+type="button"\s+id="arcade-start")',
        BUTTONS_V3, 'botón Comenzar partida')
    html = replace_one(html, r'(<link\s+rel="stylesheet"\s+href="arcade-pro\.css\?v=2"\s*/?>)',
        r'\1\n<link rel="stylesheet" href="arcade-v3.css?v=3">', 'carga de CSS V2')
    html = replace_one(html, r'(<script\s+src="arcade-pro\.js\?v=2"\s+defer></script>)',
        r'\1\n<script src="arcade-v3.js?v=3" defer></script>', 'carga de JS V2')
    html = html.replace('Ring Toss VR PRO V2 | Arcade Challenge', 'Ring Toss VR PRO V3 | Endless Arcade', 1)
    html = html.replace('V2.0 — Lanzamientos continuos', 'V3.0 — Aros ilimitados', 1)
    html = html.replace('Ahora tienes <strong>12 aros disponibles</strong> con reposición automática.',
                        'Juega sin quedarte sin aros: <strong>12 espacios que se recargan continuamente</strong>.', 1)
    html = html.replace('◉ 12 AROS', '◉ AROS ILIMITADOS', 1)
    html = html.replace('RING DEPOT / 12 AROS', 'RING DEPOT / AROS ILIMITADOS', 1)
    html = html.replace('12 AROS | 3 RONDAS', 'AROS INFINITOS | 3 RONDAS', 1)
    # Preserva el lanzamiento y los recursos externos; cambia solo el cachebuster.
    html = html.replace('rapier.js?v=pro2', 'rapier.js?v=pro3', 1)
    html = html.replace('arcade-pro.js?v=2', 'arcade-pro.js?v=3', 1)
    return html.replace('<head>', '<head>\n<!-- RING TOSS VR PRO V3 -->', 1)


def update_rapier(js):
    if 'V3: guardar el lugar ORIGINAL' in js:
        raise ValueError('V3 ya está aplicada a rapier.js.')
    if '_arcadeRespawnTimer' not in js or 'RING_TOSS_PRO_THROW_ASSIST' not in js:
        raise ValueError('No se reconoce la física V2 de este archivo rapier.js.')
    js = replace_one(js,
        r"this\.body\s*=\s*this\.el\.components\[['\"]rapier-body['\"]\]\s*;",
        CAPTURE_SPAWN, 'inicialización de grabbable')
    # Cuando se vuelve a agarrar, invalida un timer pendiente (de la liberación anterior).
    # V3.1: la V1 añadió _proSpeed y _proPrevPosition dentro de grab().
    # Por eso NO debe exigirse que this.released siga inmediatamente a this.grabbed.
    # Limitamos la búsqueda al inicio de grab(), evitando modificar otra función.
    js = replace_one(js,
        r'(grab\s*:\s*function\s*\(\s*parent\s*\)\s*\{\s*this\.grabbed\s*=\s*true\s*;)',
        r'\1\n    clearTimeout(this._arcadeRespawnTimer);\n    ++this._arcadeRingToken;',
        'inicio de función grab (compatible con PRO V1 y V2)')
    js = replace_one(js,
        r'const spawn = this\.el\.getAttribute\([\'"]position[\'"]\);[\s\S]*?\}\s*,\s*2800\s*\)\s*;',
        RESPAWN_V3, 'temporizador de reposición de V2')
    js = replace_one(js,
        r'applyVelocity\s*:\s*function\s*\(\s*\)\s*\{[\s\S]*?\n[ \t]*\}(?=\s*\n\s*\}\);\s*\n\s*AFRAME\.registerComponent\([\'"]score-increaser)',
        PHYSICS_V3, 'función applyVelocity')
    return js


def update_arcade_js(script):
    # El inventario se muestra como continuo; siguen siendo 12 aros físicos.
    if 'AROS CONTINUOS' in script:
        raise ValueError('El marcador V3 ya está aplicado a arcade-pro.js.')
    marker = "${RING_COUNT} AROS"
    if marker not in script:
        raise ValueError('No encontré el texto del HUD de V2.')
    script = script.replace(marker, 'AROS CONTINUOS', 1)
    script = script.replace('Tienes 12 aros con reposición automática para volver a intentarlo.',
                            'Tus aros se recargan continuamente para volver a intentarlo.', 1)
    script = script.replace('<span class="arcade-hud-label">AROS EN JUEGO</span><strong class="arcade-hud-number">${RING_COUNT}</strong>',
                            '<span class="arcade-hud-label">AROS</span><strong class="arcade-hud-number">∞</strong>', 1)
    return script


def main():
    names = ['index.html', 'rapier.js', 'arcade-pro.js', 'arcade-pro.css', 'arcade-v3.js', 'arcade-v3.css']
    paths = [ROOT / x for x in names]
    if not all(p.is_file() for p in paths):
        print('ERROR: coloca los cuatro archivos nuevos en la carpeta V2, junto a index.html y rapier.js.')
        sys.exit(1)
    try:
        before_html, before_js = paths[0].read_text(encoding='utf-8'), paths[1].read_text(encoding='utf-8')
        next_html = update_index(before_html)
        next_js = update_rapier(before_js)
        next_arcade = update_arcade_js(paths[2].read_text(encoding='utf-8'))
    except ValueError as ex:
        print('ERROR:', ex)
        sys.exit(1)
    for p in paths[:3]:
        backup = p.with_name(p.name + '.antes_de_v3.bak')
        if not backup.exists():
            shutil.copyfile(p, backup)
    paths[0].write_text(next_html, encoding='utf-8')
    paths[1].write_text(next_js, encoding='utf-8')
    paths[2].write_text(next_arcade, encoding='utf-8')
    print('¡LISTO! Ring Toss VR PRO V3.1 instalada correctamente.')
    print('12 aros con retorno por ranura a los 1.25 segundos; suministro continuo.')
    print('Lanzamientos suaves por defecto, ajustables desde el menú antes de VR.')
    print('Se guardaron respaldos de index.html, rapier.js y arcade-pro.js.')
    print('Prueba con Live Server y después con Quest 3S. NO se han probado las físicas en visor real.')

if __name__ == '__main__':
    main()

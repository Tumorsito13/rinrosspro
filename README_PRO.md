# Ring Toss VR PRO — primer paquete de personalización

Este kit **modifica una copia local** del juego Ring Toss VR que ya descargaste. NO incluye los modelos o bibliotecas del juego original. Conserva `lib/`, `res/`, `LICENSE`, y el README original.

## INSTALACIÓN (Windows)

1. Haz una COPIA de la carpeta original donde Ring Toss VR ya funciona (puedes descomprimir otra vez el ZIP original de GitHub; es la base más estable).
2. Abre la carpeta de esta descarga y copia los cuatro archivos de este kit (`aplicar_mejoras.py`, `arcade-pro.js`, `arcade-pro.css`, `README_PRO.md`) dentro de la carpeta copiada del juego, **al lado de `index.html` y `rapier.js`**.
3. En esa carpeta, abre una terminal de VS Code y ejecuta `py aplicar_mejoras.py` (o `python aplicar_mejoras.py`).
4. Abre `index.html` con **Live Server**. La primera pantalla debe decir Ring Toss PRO.
5. Presiona `COMENZAR JUEGO`. En la laptop usa `P` para simular un acierto y comprobar marcador, temporizador y cambio de nivel. Presiona `R` para reiniciar. La simulación no comprueba las físicas VR.
6. Para publicar la actualización: sube/actualiza `index.html`, `rapier.js`, `arcade-pro.js`, `arcade-pro.css` a tu repositorio. Puedes usar `Add file > Upload files` con los nuevos archivos y editar/reemplazar los antiguos, conservando la raíz. NO subas los `.bak` ni `aplicar_mejoras.py` si no quieres.
7. Prueba en tus Quest 3S. Los botones HTML solo aparecen en la vista normal; en VR verás el panel 3D y el menú de reinicio cuando termine la partida.

## ¿QUÉ CAMBIA?

- Menú arcade estilizado y tablero de puntuaciones.
- Nivel 1: postes 1–5, 90 s, 3 aciertos, 25 puntos por acierto.
- Nivel 2: postes 6–10, 75 s, 3 aciertos, 50 puntos por acierto.
- Nivel 3: postes 11–15, 60 s, 3 aciertos, 100 puntos por acierto.
- Indicadores en VR, temporizador y récord local.
- Medición de movimiento desde el control y ayuda de lanzamiento configurable.
- Corrige el cierre de componente faltante en una modificación previa de `rapier.js`.
- Agrega `score-increaser` a los 15 postes (originalmente solo había uno conectado).

## AJUSTE DE FUERZA DE LANZAMIENTO

En `arcade-pro.js` antes de la lógica del juego puedes modificar la fuerza con un bloque en `index.html` antes del script `rapier.js`:

```html
<script>
window.RING_TOSS_PRO_THROW_ASSIST = 3.8; // adelante, en metros/segundo aprox.
window.RING_TOSS_PRO_UP_ASSIST = 2.2;    // altura adicional
</script>
```

Es una asistencia que todavía necesita prueba con controles de Meta Quest 3S. Si los aros quedan cortos, cambia la primera variable gradualmente, por ejemplo a 4.3; si se van muy altos, reduce la segunda. Evita cambiar varios valores a la vez.

## LIMITACIONES

Este primer paquete no ha sido probado físicamente en Quest 3S. Las colisiones y el lanzamiento se basan en el juego original y deben verificarse en el visor. En el PC, la tecla `P` permite probar la lógica del marcador aunque no tengas controles VR. La licencia MIT de Ring Toss VR y la atribución musical CC BY 4.0 deben mantenerse; conserva `LICENSE` y los créditos de `README.md`.

## Créditos

Basado en **Ring Toss VR**, creado por **msub2**: https://github.com/msub2/ring-toss-vr — licencia MIT.
Música original acreditada como “Carnivale Intrigue” de Kevin MacLeod — CC BY 4.0. Estas atribuciones deben preservarse al distribuir/publicar el juego modificado.

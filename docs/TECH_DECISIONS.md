# Decisiones técnicas

Cada decisión con su motivo. Si cambia, se actualiza acá.

## Base
- **TypeScript** — tipos para los datos de contenido (ratas, armas, perks) evitan errores tontos.
- **Vite** — dev server instantáneo y build sin configuración.
- **Babylon.js 9 con `@babylonjs/core` e imports específicos** — el bundle solo incluye lo que se usa.
- **Inspector solo en dev (import dinámico)** — herramienta de depuración valiosa que no debe pesar en producción.

## Física
- **Havok diferido** — el jugador no se mueve y las ratas caminan en línea recta sobre un
  piso plano; proyectil↔rata se resuelve barriendo el tramo que recorrió el proyectil en el
  frame contra un cilindro vertical por rata (sin tunneling). Un motor de física sería
  complejidad sin beneficio. Se reevalúa si aparecen armas que lo requieran (rebotes,
  explosiones con empuje, ragdolls).

## Render
- **Ratas con `SpriteManager`** — dibuja miles de sprites animados en un solo draw call; el
  GIF se convierte a spritesheet y se reproduce frame por frame, fiel al meme.
- **Spritesheet generado con `tools/gif_to_spritesheet.py` (Python + Pillow)** — conversión
  reproducible que además limpia el chroma key verde que trae el GIF; celdas de 128 px
  (suficiente para el look PS1 y textura de 1664², liviana).
- **Contraste de las ratas** — borde claro agregado al spritesheet con `tools/add_outline.py`, sprite
  aclarado (`BRIGHTNESS`) y piso algo apagado: las ratas son lo más claro de la escena.
- **Arma en la mano** — hija de la cámara y en `renderingGroupId = 1`, que se dibuja encima de la
  escena. La bala real sale del centro de la cámara y pega en la mira; solo su dibujo sale del caño.
- **Tinte y tamaño por sprite** — `sprite.color` y `sprite.size` dan variedad de ratas con un solo asset.
- **Look PS1 por render a baja resolución** — `engine.setHardwareScalingLevel(n)` + texturas
  con filtrado `NEAREST`; auténtico y prácticamente gratis. Se dibuja a 360 líneas (`RENDER_HEIGHT`
  en `main.ts`) y el CSS lo agranda con `image-rendering: pixelated`.
- **Escenario generado por código** — geometría simple y texturas pintadas en un canvas: sin assets
  que descargar. Los props van contra las paredes, fuera del camino de las ratas.
- **Luces sin destellos** — los focos cambian de color de forma gradual y el piso es fijo; con `prefers-reduced-motion` la discoteca queda quieta.
- **Proyectiles y chispas se crean y destruyen por uso** — lo más simple; con la cantidad
  actual no se nota. Si el disparo automático o los perks (abanico, explosiones) lo hacen
  pesar, se pasa a un pool.

## Cámara y control
- **Cámara fija, solo rotación** — el diseño es estacionario; no hay movimiento del jugador.
- **Pointer lock activado por click** — requisito del navegador; el mismo click desbloquea el audio.

## UI
- **HUD y menús en HTML/CSS sobre el canvas** — familiar, rápido de iterar y no suma
  `@babylonjs/gui` como dependencia. Estilos en `src/style.css`.
- **Sin librería de UI** — las de componentes (HeroUI y similares) son para apps; las retro
  (NES.css, PSone.css) no calzan con el estilo y están abandonadas. CSS propio.
- **Fuentes guardadas en el repo** (`src/assets/fonts/`, OFL): Press Start 2P para el HUD (dígitos claros) y
  Monoton para carteles; ~29 KB, sin pedidos a Google en runtime.
- **Estilo de HUD "mezcla"** — base PS1 quieta y legible; el caos (neón, tambaleo, colores
  que ciclan) solo en cartel de oleada, daño y game over. Respeta `prefers-reduced-motion`.

## Audio
- **Web Audio API directa (no el audio de Babylon)** — los efectos se sintetizan con
  osciladores (sin archivos) y la música usa `loopStart`/`loopEnd` para sonar intro + loop
  sin cortes; una capa de Babylon encima no aporta. Se inicia al capturar el mouse
  (política de autoplay) y se suspende en pausa.

## Persistencia
- **`localStorage` con clave versionada** — (`ratdance.save.v1`) solo guardamos queso, desbloqueos y
  selección; no justifica backend. Lo inválido se ignora al cargar.
- **Opciones en `localStorage` (`ratdance.settings.v1`)** — si el storage falla (modo privado),
  se usan valores por defecto y el juego sigue andando.

## Calidad
- **`tsc --noEmit` como chequeo** — sin framework de tests por ahora; si la lógica de oleadas
  o perks se complica, proponer Vitest (requiere aprobación de dependencia).

## Simulador de balance (`npm run sim`)
Corre cientos de partidas en segundos con los sistemas reales del juego sobre `NullEngine` (el motor de
Babylon sin gráficos) y un bot que apunta. Las reglas de la partida viven en `src/game/Run.ts`, que usan el
juego y el simulador, así no se desfasan. Los niveles del bot (novato, medio, bueno) son estimaciones:
sirve para **comparar** builds entre sí, no para saber qué porcentaje de jugadores reales gana.

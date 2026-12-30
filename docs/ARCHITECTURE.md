# Arquitectura

Objetivo: que se entienda leyendo. Pocas capas, sin ECS ni frameworks propios.

## Estructura de carpetas
```
index.html
src/
  main.ts            # crea Engine + Scene, arranca Game, render loop, inspector en dev
  game/
    Game.ts          # dueño de los sistemas, máquina de estados, update(dt) por frame
    events.ts        # bus de eventos tipado y mínimo
  scene/
    environment.ts   # luz ambiente; arma el escenario y devuelve su animación
    pantry.ts        # paredes, estantes y comida low-poly (estático, fusionado por material)
    disco.ts         # piso de cocina, bola de espejos y focos de colores al ritmo de la música
    shapes.ts        # contornos extruidos con la textura derecha (comida y armas)
    weaponModels.ts  # armas low-poly en la mano
    projectileModels.ts # lo que tira cada arma
    textures.ts      # texturas chicas pintadas por código
  systems/
    PlayerView.ts    # cámara fija en primera persona + pointer lock
    WaveSystem.ts    # qué ratas aparecen, cuándo y dónde
    RatSystem.ts     # sprites de ratas, movimiento hacia el jugador, vida
    WeaponSystem.ts  # disparo y proyectiles, colisión proyectil↔rata
    WeaponView.ts    # el arma en la mano: retroceso, arrastre y vaivén (solo visual)
    PerkSystem.ts    # perks activos de la partida y sus modificadores
    AudioSystem.ts   # música (intro + loop) + efectos sintetizados
    HitEffects.ts    # chispas en el mundo + hitmarker al impactar
  shuffle.ts         # mezcla al azar (oleadas y perks)
  ui/
    hud.ts           # overlay HTML/CSS: vida, oleada, queso
    screens.ts       # menú, elección de perk, game over, tienda (HTML)
    threats.ts       # flechas y pasitos de las ratas fuera de la vista
    settings.ts      # panel de opciones (sensibilidad, volumen) + guardado en localStorage
  data/
    characters.ts    # stats de personajes
    weapons.ts       # stats de armas
    rats.ts          # tipos de rata (color, tamaño, vida, velocidad, daño, recompensa)
    perks.ts         # definiciones de perks
    themes.ts        # temas que se eligen antes de algunas oleadas
    gear.ts          # accesorios de las ratas con facha
    jobs.ts          # encargos de la Rata Rambo
    room.ts          # tamaño de la alacena y ratoneras (las usan el escenario y las ratas)
    waves.ts         # composición de cada oleada
    audio.ts         # archivos de audio y sus marcas (loop de la música, tramo útil de cada efecto)
  save/
    progress.ts      # queso, desbloqueos y selección en localStorage (con versión)
  assets/            # spritesheets, texturas, audio (importados desde el código → URL con hash)
tools/               # scripts locales de preparación de assets (no forman parte del juego)
```
Las carpetas se crean cuando hacen falta, no antes.

## Comunicación entre sistemas
- **Game** crea los sistemas y llama `update(dt)` de cada uno en un orden fijo:
  `WaveSystem → RatSystem → WeaponSystem → PerkSystem → hud`.
- **Referencias directas** cuando un sistema necesita datos de otro
  (ej. `WeaponSystem` recibe `RatSystem` para consultar ratas vivas). Se pasan por constructor.
- **Eventos** (`events.ts`) solo para avisos que interesan a varios sistemas sin que el
  emisor los conozca. Lista cerrada y tipada, por ejemplo:
  - `ratKilled { type, position, reward }` → queso, audio (chillido), HUD
  - `playerDamaged { amount }` → HUD, audio
  - `waveCleared { index }` → Game (pasa a elección de perk)
  - `playerDied` → Game (pasa a game over)
- **Datos** (`src/data/`) son objetos planos de solo lectura; los sistemas los leen, nunca
  los modifican. Los perks producen modificadores que se aplican al calcular stats.

## Estados de juego
```
Boot ──► Menu ──► Playing ◄──► Paused
          ▲  ▲       │
          │  │       ├──► PerkChoice ──► Playing   (entre oleadas)
          │  │       │
          │  └────── GameOver ◄─ (muerte o última oleada)
          │            │
          └─ Armory ◄──┘
```
- **Boot**: carga de assets.
- **Menu**: pantalla inicial; "Jugar" lleva a la armería.
- **Playing**: oleadas activas; solo acá corre la simulación.
- **Paused**: se entra al perder el pointer lock (Esc); click para volver.
- **PerkChoice**: oleada terminada, elegir perk; simulación congelada.
- **GameOver**: resumen, queso ganado se guarda; cambiar equipo o reintentar.
- **Armory**: elegir (o comprar) arma y personaje antes de la partida.

Implementación: un `state` string en `Game` + un `switch` en `update` y en las transiciones.
Sin clases por estado hasta que haga falta.

**Estado actual (hito 9):** existen `menu` (pantalla inicial: "Jugar" y "Opciones"; sin HUD, con `scene/party.ts` bailando de fondo),
`paused` ("Seguir", "Opciones" y "Menú", más los datos de la partida: el HUD se oculta; Opciones es un panel que tapa el menú y vuelve con
"Volver"), `playing` y `gameOver` (cubre derrota y victoria; botones "Reintentar", "Armería" y "Menú").
"Menú" solo limpia la escena (`clearRun`); la partida arranca (`startRun`, oleada 1 con su
cartel) al capturar el mouse desde `menu` o `gameOver`. Ratas, oleadas, arma y personaje ya salen
de `src/data/` (valores placeholder).

`armory` se abre desde el menú (con un vuelo por la ratonera) o el fin de partida. La maneja `game/Armory.ts`: pasos,
compras y frases. El cuartito (`scene/armory.ts`) es otra `Scene` de Babylon en el mismo motor; `Game.currentScene`
dice cuál se dibuja. `Progress` guarda el queso, los desbloqueos y la selección; `Run` arma los stats con lo elegido.

La sala de pruebas (`src/dev/Lab.ts`) se engancha a `Game` por `game.lab`, que en el juego normal no existe: cambia cómo
arranca la partida, qué se abre al soltar el mouse y cuánto tiempo pasa por cuadro.

`intro` presenta a una jefa (`src/ui/bossIntro.ts`): congela la simulación y la mirada, sin soltar el mouse. Termina sola,
con un click o tecla, o con Esc (que además pausa); recién después sale el cartel de la oleada.

`choice` se activa cada `PERK_EVERY` oleadas (`src/data/waves.ts`) para los perks y antes de las de
`THEME_WAVES` (`src/data/themes.ts`) para los temas; en las demás la siguiente
arranca sola. Al activarse suelta el mouse y congela la simulación. Al elegir,
arranca la oleada siguiente cuando se recaptura el mouse (si el navegador lo rechaza, queda en
pausa). `PerkSystem` calcula los stats del arma a partir de los datos base y `Game` se los pasa a
`WeaponSystem`. El HTML de las pantallas está en `ui/screens.ts`.

Todavía no hay bus de eventos: los sistemas avisan por callbacks del constructor y `Game` los
conecta. `WeaponSystem` avisa disparos e impactos (efectos y audio), `RatSystem` avisa cada muerte
y `WaveSystem` avisa el inicio de oleada, la oleada limpia y el final. El daño al jugador lo devuelve
`RatSystem.update()`. La vida, el queso y las kills de la partida los lleva `Game`.

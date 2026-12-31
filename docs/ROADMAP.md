# Roadmap

Cada hito termina en algo jugable/visible en el navegador. Se trabaja de a uno.

- [x] **1. Mirar alrededor** — escena con piso y luz; cámara en primera persona fija con
  pointer lock por click y mirada 360° con el mouse.
- [x] **2. Una rata** — sprite animado que aparece lejos y camina hacia el jugador
  (ya usa el spritesheet real del meme; al llegar reaparece en otro ángulo, temporal).
- [x] **3. Disparar** — click dispara un proyectil placeholder; al impactar, la rata muere.
- [x] **4. Oleada y muerte** — ratas aparecen en 360°; el jugador tiene vida, recibe daño y
  hay game over con reintento.
- [x] **5. HUD** — vida, número de oleada y queso en overlay HTML (incluye oleadas numeradas
  con fórmula simple y $1 por rata).
- [x] **6. Oleadas y bosses por datos** — pasar la fórmula de oleadas a `waves.ts` y `rats.ts`; tipos de rata por color,
  tamaño y stats; boss en oleadas 5 y 10; victoria al final.
- [x] **7. Audio** — música del meme en loop (intro + loop sin cortes), disparo, impacto y
  chillido al morir sintetizados; volumen en Opciones.
- [x] **8. Perks** — cada 2 oleadas, elegir 1 de 3 perks; se pierden al morir.
  Primera tanda de 6 perks simples con 3 niveles; el resto del catálogo está en `posibles_perks.md`.
  Incluye disparo automático al mantener el click y vida/daño en escala ×10.
- [x] **9. Meta-progresión** — queso persistente en `localStorage`, tienda y selección de
  personaje/arma (3 y 3, valores placeholder).
- [x] **10. Sprite del meme** — spritesheet real de la rata bailando, fiel al GIF.
- [x] **11. Look PS1 + alacena discoteca** — baja resolución, props low-poly (queso, comida
  mordida), luces de colores que cambian. Las ratas salen de ratoneras en las paredes.

Extras hechos fuera del plan:
- [x] Menú de opciones en inicio/pausa: sensibilidad del mouse (se guarda en el navegador).
- [x] Menú inicial con botón "Jugar" y pantalla final con "Reintentar" / "Menú";
  "Menú" también en la pausa para abandonar la partida; Opciones pasa a ser un botón.

Próximas mejoras (ideas, sin definir del todo):

El plan completo de contenido, con su análisis, está en `PLAN_CONTENIDO.md` (propuesta, sin decidir).

- [x] **Lanzadora** (oleada 5) — se frena, avisa y tira 2 corredoras cerca del jugador.
- [x] **Gemelas** (oleada 10) — salen de paredes opuestas; si muere una, la otra se enfurece.
- [x] **Aviso de atrás** — flechas alrededor de la mira y pasitos en estéreo.
- [x] **Armas visibles** — modelos por código de las tres, con retroceso, arrastre y vaivén.
  Cada una tiene su proyectil, sus pedacitos al pegar y sus sonidos.
- [x] **Tostadora** — cuarta arma: dos tostadas en arco que explotan en área (`gravity` y `splash` son
  datos del arma, listos para reusar).
- [x] **Vinilo** — quinta arma: atraviesa a las ratas, pega la vuelta y les pega de nuevo (`returns`).
- [x] **Tímida** — solo avanza cuando no la mirás.
- [x] **VIP dorada** — no ataca: cruza de una ratonera a otra y suelta mucho queso si la matás.
- [x] **Conga** — fila de ratas; si matás a la primera, el resto acelera.
- [x] **Murciélaga** — avanza por el techo cabeza abajo (`sprite.invertV`), chilla y se descuelga cerca.
- [x] **Jefa DJ** — corta la música y apaga las luces: todas se congelan. Si disparás en el silencio,
  se enfurecen (reusar `enraged`). Necesita casi un segundo de aviso, porque se dispara manteniendo.
- [x] **15 oleadas** — lanzadora en la 5, gemelas en la 10, DJ en la 15; cada rata nueva se presenta en
  su propia oleada. Perk cada 3 oleadas, para que sigan siendo 4 por partida.
- [x] **Más perks** — siete que cambian cómo se juega (ver `PLAN_NOCHES.md`).
- [x] **Pasivas de personajes** — perk inicial, empujón y racha (`PLAN_NOCHES.md`, hito 2).
- [x] **Elegir el próximo tema** — cinco temas, antes de las oleadas 9, 12 y 14 (hito 3).
- [x] **Ratas con facha** — anteojos, vincha, gorro de chef y auriculares, desde la oleada 7 (hito 4).
- [x] **Encargos de la Rata Rambo** — ocho; tres desbloquean un perk (hito 5). Falta decidir los precios.
- [x] **Vida por tramo** — las ratas aguantan más desde las oleadas 6 y 11, con menos ratas por oleada.
- [x] **Menú de pausa** — afiche de boliche: tajos en diagonal, rata gigante, letras recortadas y tarjeta con la
  partida (oleada, vida, equipo y perks). La música sigue, ahogada.
- [x] **Armería** — "Jugar" entra por una ratonera al cuartito de la Rata Rambo: arma y personaje sobre una lata
  giratoria, con ficha y barras. Reemplaza a la tienda; "Reintentar" no pasa por ahí y "Armería", en el fin de partida, sí.
- [x] **Menú principal** — título en letras recortadas al compás, cámara que gira y ratas bailando en la pista; al
  darle a "Jugar" se abren para dejarte pasar.
- [x] **Perks y fin de partida** — perks como papeles repartidos; el final es el afiche en rojo o, si ganaste, en verde.
- [x] **Presentación de las jefas** — afiche de pelea entre tu personaje y la jefa, antes de las oleadas 5, 10 y 15.
- [x] **Sala de pruebas** — `/#pruebas`: arma cualquier situación sin jugar hasta ella.
- [x] **Reina de la Conga** (oleada 5) — con su fila adelante no recibe daño; sin fila, se frena y es el momento de pegarle.
- [x] **Rey Rata** (oleada 15) — seis atadas por la cola; solo recibe daño la coronada y con cada caída giran más rápido.
- [x] **Sorteo de jefas** — en la 5, Lanzadora o Reina; en la 10, Gemelas o DJ (`bosses` en `waves.ts`). El Rey cierra siempre.
- [ ] **Balance** — ajustar vida, cantidad de ratas, armas, personajes y precios según esas partidas.
- [x] **Detalles** — efecto al curarse y chillido de las corredoras al asomarse.

Antes de publicar:
- [ ] Decidir si la sala de pruebas (`/#pruebas`) sigue pública. Se deja así por ahora, para facilitar las pruebas; para
  que exista solo en desarrollo, sumar `import.meta.env.DEV &&` a la condición de `testing` en `src/main.ts`.
- [ ] Volver a poner precios en la armería: `FREE_SHOP = false` en `src/data/shop.ts` (hoy está todo
  gratis para probar más cómodo). Los precios siguen en `weapons.ts` y `characters.ts`; revisarlos.

Después: definir armas, personajes, ratas y perks reales (según diseño del usuario).

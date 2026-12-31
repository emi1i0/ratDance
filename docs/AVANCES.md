# Avances

## 2026-12-30 — Rey Rata y sorteo de la oleada 10

- Seis ratas albinas atadas por la cola giran alrededor del nudo. Solo recibe daño la coronada, que se ve dorada; las
  otras tapan los tiros. Al caer, el nudo tropieza 1,2 s, la corona pasa a la de al lado y gira más rápido. La última
  queda suelta y enfurecida. Son datos: `ring` en `src/data/rats.ts`; las colas, en `src/scene/ratTails.ts`.
- La DJ pasa a la 10, sorteada con las Gemelas. El encargo de las Gemelas ahora depende de que toquen.
- Partidas ganadas por el bot "medio" con el Rey (100 por arma): Lanzaqueso 56%, Escopeta 55%, Ballesta 63%, Vinilo 65%,
  Tostadora 82%. Con la DJ de cierre daba 55, 57, 63, 65 y 83%: la noche no se hizo más difícil.
- En la 10, promedio de las cinco armas (50 por fila): 60% con Gemelas y 69% con la DJ. El bot nunca dispara en el
  silencio; con una persona la diferencia debería ser menor.

## 2026-12-30 — Reina de la Conga y sorteo de la oleada 5

- La cubre una fila de 6 que serpentea adelante. Con alguna viva no recibe daño (suena a vidrio). Sin fila se queda quieta
  4,5 s, brilla y se avisa en pantalla; después llama a otra. Son datos: `court` en `src/data/rats.ts`.
- La idea original era que la fila la tapara, pero mide el triple que ellas: se le podía tirar por arriba.
- En la oleada 5 sale ella o la Lanzadora (`bosses` en `src/data/waves.ts`). `npm run sim -- jefas` las compara.

Partidas ganadas por el bot "medio" según la jefa de la 5 (60 por fila, margen de ±12 puntos):

| Arma | Lanzadora | Reina |
|---|---|---|
| Lanzaqueso | 53% | 62% |
| Escopeta de Migas | 65% | 52% |
| Ballesta de Escarbadientes | 68% | 67% |
| Vinilo | 67% | 70% |
| Tostadora | 83% | 90% |

El bot sabe que primero va la fila; una persona lo tiene que descubrir con la pista del afiche.

## 2026-12-30 — Sala de pruebas

- `/#pruebas` abre un panel para arrancar en cualquier oleada o tema, soltar ratas (con o sin accesorio), presentar
  jefas, abrir pantallas y cambiar arma, personaje, perks, vida y velocidad. Tab vuelve al panel desde cualquier lado.
- No guarda progreso ni cobra encargos. Lo elegido se recuerda al recargar, mientras la pestaña siga abierta.
- También anda en el sitio publicado, pero se baja solo si se la pide. No hay ningún enlace que lleve ahí.
- Al agregar una rata, un arma, un perk, un tema o una jefa en `src/data/`, aparece sola en el panel.

## 2026-12-30 — Presentación de las jefas

- Antes de las oleadas 5, 10 y 15, afiche de pelea: tu personaje contra la jefa, con "VS" y una pista. Dura 3 s y se
  saltea con un click (que no dispara) o una tecla, pasados 0,6 s. La DJ se presenta cortando la música.
- Título, pista y color de cada una están en `boss` (`src/data/rats.ts`); acompañantes y música salen de sus mecánicas.
- Las ratas se dibujan en un canvas (`src/ui/portrait.ts`), para teñirlas y ponerles el accesorio del personaje.
- Probado en Firefox: tres tamaños de pantalla, sin animaciones, Esc, saltear, salir al menú y una noche completa.

## 2026-12-29 — Encargos de la Rata Rambo

- Ocho encargos (`src/data/jobs.ts`), uno en curso por vez.
- Se arreglan charlando: el botón "Encargos" de la armería acerca la cámara a la Rata, que cuenta por qué lo pide, da
  consejos u ofrece otro. Mirar no cambia el que está en curso; aceptar, sí. Después de cobrar, te lo comenta.
- El progreso se ve en el HUD, debajo del queso. Se cobra al terminar o abandonar la partida.
- Espejito, Barra Libre y Lista de Invitados no salen en las cartas hasta cumplir el suyo. El simulador los tiene todos.
- El perk que trae el Cocinero no cuenta para "sin perks de daño", salvo que lo subas de nivel.
- **Precios, sin decidir:** una noche del bot deja 730 a 800 de queso (antes 570) y todo cuesta 1.650; los encargos
  suman 1.750. Propuesta: Escopeta 300, Ballesta 500, Vinilo 700, Tostadora 900, Patovica y DJ 400 (3.200 en total).

## 2026-12-29 — Ratas con facha

- Algunas Comunes, Corredoras y Gorditas llevan un accesorio que les da una maña y duplica su queso. Reglas en
  `src/data/gear.ts`, detalle en `PLAN_NOCHES.md`.
- `scene/ratGear.ts` los dibuja como sprites, siguiendo la lista de ratas vivas: no hay que avisarle cuando una muere.
- Bot "medio", 60 partidas por casillero, promedio de las cinco armas: Cocinero 67%, Patovica 58%, DJ 60%.

## 2026-12-29 — Elegir el próximo tema

- Antes de las oleadas 9, 12 y 14 se elige entre dos temas: uno tranquilo y uno bravo. Detalle en `PLAN_NOCHES.md`.
- Apagón: uno de los tres focos hace de linterna (los materiales ya usan sus cuatro luces).
- `npm run sim -- temas` juega cada tema las tres veces que se elige. Bot "medio", 60 partidas por arma, promedio de
  las cinco: Tranquila 75%, Gordas 82%, Conga 81%, Apagón 81%, Hora Loca 61%.
- El bot tampoco ve a las ratas a oscuras, pero no se pone nervioso: a una persona el Apagón le va a costar más.
- Arreglado: en Firefox, a veces el fondo no pasaba a blanco y negro detrás de las tarjetas (`:has` no se
  recalculaba). Ahora `Game` marca la pantalla en `body[data-screen]`.

## 2026-12-29 — Pasivas de los personajes

- **Cocinero:** empieza con un perk al azar (nunca Barra Libre); el cartel de la oleada 1 dice cuál.
- **Patovica:** si lo muerden, las que tiene a menos de 4 salen volando a 9. Recarga de 20 s, a la vista en el HUD.
- **DJ:** +2% de cadencia por muerte, hasta +50%; una mordida corta la racha. Se ve en el HUD.

Bot "medio", 100 partidas por casillero:

| | Lanzaqueso | Escopeta | Ballesta | Vinilo | Tostadora | Promedio |
|---|---|---|---|---|---|---|
| Cocinero | 57% | 73% | 79% | 70% | 84% | 73% |
| Patovica | 56% | 64% | 72% | 72% | 71% | 67% |
| DJ | 49% | 55% | 70% | 74% | 69% | 63% |

- Los personajes quedaron parejos, pero el juego está más fácil que antes (el Cocinero ganaba 51% al azar). No se tocó
  la dificultad: los temas la suben y falta saber cómo les va a personas.

## 2026-12-29 — Siete perks nuevos

Espejito, Colado, Explosión de Levadura, Paren la Música, Último Tema, Lista de Invitados y Barra Libre.
Detalle y próximos hitos en `PLAN_NOCHES.md`.

Bot "medio", Cocinero, 100 partidas por casillero (margen de unos 10 puntos). Barra Libre y Paren la Música se midieron
antes de los últimos retoques a los otros perks.

| Tres niveles del mismo perk, el resto al azar | Lanzaqueso | Escopeta | Ballesta | Vinilo | Tostadora |
|---|---|---|---|---|---|
| Todo al azar | 43% | 51% | 54% | 55% | 54% |
| Espejito | 8% | 17% | 77% | 85% | 41% |
| Colado | 33% | 54% | 60% | - | - |
| Explosión de Levadura | 43% | 53% | 85% | 53% | - |
| Paren la Música | 54% | 55% | 68% | 60% | 50% |
| Último Tema | 25% | 23% | 58% | 36% | 50% |
| Lista de Invitados | 65% | 51% | 27% | 49% | 64% |
| Barra Libre (un nivel) | 61% | 64% | 56% | 57% | 69% |

- Espejito rinde con armas lentas y fuertes. Con el Lanzaqueso, un nivel solo no molesta (40%); los tres, sí.
- El bot no guarda vida baja para Último Tema: a una persona le puede rendir más.
- Arreglado: a las congeladas les quedaba prendido el destello del impacto; las que entraban congeladas bailaban; y al
  volver de la pausa la música sonaba con todas congeladas.

## 2026-12-29 — Perks y fin de partida

- Los perks se reparten como cartas de papel, con los casilleros del nivel que vas a tener.
- El fin de partida es el afiche de la pausa: rojo si perdiste; verde y con la rata patas para arriba si ganaste.
  Muestra también tiempo, queso total, equipo y perks.
- El HUD se oculta en todas las pantallas. "Cambiar equipo" ahora se llama "Armería".

## 2026-12-29 — Menú principal

- Una multitud de ratas baila sincronizada alrededor (`scene/party.ts`, solo decorado) mientras la cámara gira lento.
- "Jugar" hace que se abran hacia los costados y la cámara pase volando a la ratonera.

## 2026-12-29 — Armería

- "Jugar" vuela hacia la ratonera grande y entra al cuartito de la Rata Rambo (cualquier tecla o click lo saltea).
- Se elige arma y después personaje, con flechas o mouse. Lo que no es tuyo se ve en silueta y se compra ahí.
- La tienda desapareció. "Reintentar" va directo a la partida; "Cambiar equipo" vuelve a la armería.
- La ficha compara daño, cadencia y velocidad del tiro contra la mejor arma de cada cosa. No muestra alcance porque
  todas llegan a las paredes, salvo el Vinilo por muy poco.
- Los accesorios (vincha, gorro, anteojos, auriculares) siguen la cabeza con posiciones medidas por `tools/rat_head.py`.

## 2026-12-29 — Menú de pausa

Primera parte del rediseño de menús, inspirado en el ritmo del Persona 5 pero con identidad propia (afiche de
boliche). Todo es HTML y CSS (`pauseScreen` en `screens.ts`), con el spritesheet de la rata. Se maneja con mouse o flechas.

## 2026-12-29 — Tímidas (después de jugar)

- Avanzan en zigzag: al volver a mirar ya no están donde las dejaste.
- Salen a mitad de la oleada y nunca sin otra rata en la sala.

## 2026-12-29 — Salva y Hi-Hat

- **Salva:** los tiros de más pegan el 20% (antes 30%). Con la Ballesta ganaba el 82%; ahora 61%, y 23% si se mezcla con Cheddar.
- **Hi-Hat:** +20/40/60% de cadencia (antes +12/24/36%). Era el más flojo combinado con daño.
- **Ballesta:** vuelve a 1,5 tiros/s: con Salva más floja ya no hacía falta bajarla.
- **Vaso y Bajón no se tocaron.** Solos rinden poco, pero con dos niveles de Cheddar ganan 35-42% con el Lanzaqueso
  y 67-70% con la Escopeta; reforzarlos llevaba a la Escopeta a 78-84%.

Bot "medio", 300 partidas, perks al azar: Lanzaqueso 37%, Escopeta 43%, Ballesta 37%, Vinilo 44%, Tostadora 53%.

- **Salva ya no se ofrece** con las armas que tiran en abanico: sola ganaba 8% con la Escopeta y 11% con la Tostadora.

## 2026-12-29 — Vida de las ratas por tramo

- La vida se multiplica por 1 / 1,2 / 1,4 en las oleadas 1-5, 6-10 y 11-15. Las jefas no crecen.
- La Común pide dos tiros de 10 recién desde la oleada 11; el cartel lo avisa.
- Menos ratas desde la oleada 6, para compensar. Ganar lleva unos 30 s menos.
- Escopeta 2,2 tiros/s (antes 2), Ballesta 1,4 (antes 1,5), Tostadora 1,3 (antes 1,35).

| Bot "medio", 300 partidas, perks al azar | Antes | Ahora |
|---|---|---|
| Lanzaqueso | 32% | 38% |
| Escopeta de Migas | 31% | 43% |
| Ballesta de Escarbadientes | 39% | 37% |
| Vinilo | 36% | 45% |
| Tostadora | 41% | 48% |

Lanzaqueso con un solo perk al máximo: Cheddar 18% → 37%, Especias 33% → 50%, pero Hi-Hat 31% → 11%,
Bajón 40% → 12% y Vaso 23% → 2%. Con más vida (1 / 1,3 / 1,6), Hi-Hat, Vaso y Bajón quedaban en 3-4%.

Salva con la Ballesta siguió muy fuerte (82%): se corrigió después, ver arriba.

## 2026-12-28 — Sesión autónoma

Todo está en la rama `nuevas-ratas-y-jefas`, en commits locales. **No se hizo push** ni se agregaron dependencias.

### Qué hay de nuevo
**Armas**
- **Tostadora** (450): dos tostadas en arco que explotan en área. Las tostadas saltan de verdad al disparar.
- **Vinilo** (350): atraviesa a las ratas, pega la vuelta y les pega otra vez al volver.
- Las mecánicas son datos del arma (`gravity`, `splash`, `returns`), listas para otras armas o perks.

**Ratas**
- **Tímida:** solo se mueve y muerde mientras no la mirás. Se ve translúcida.
- **VIP dorada:** cruza de una ratonera a otra sin atacar. Da 25 de queso si la matás.
- **Conga:** fila de 5 que serpentea. Si matás a la primera, las demás se enfurecen.
- **Murciélaga:** viene por el techo cabeza abajo, chilla y se descuelga cerca.

**Jefa DJ** (oleada 15): avisa 1 s, corta la música y apaga las luces 2 s. Si disparás en el silencio, las
demás ratas se enfurecen.

**Partida**
- 15 oleadas, con jefa en la 5, la 10 y la 15, y un perk cada 3 oleadas (siguen siendo 4).
- El cartel de cada oleada con algo nuevo explica en una línea cómo enfrentarlo.
- Sonido y destello al curarse, y chillido de las Corredoras al asomarse.

**Ajustes de balance**
- Vaso Descartable Extra: 40/80/120 de vida (antes 20/40/60). Era el perk más flojo.
- Gemelas: 220 de vida (antes 260), con menos ratas alrededor. La oleada 10 mataba a casi la mitad de las partidas.
- El simulador ahora muestra en qué oleadas se muere más.

### Balance medido
`npm run sim -- --runs=300`, bot "medio", perks al azar. Sirve para comparar armas, no para saber cuánta gente gana.

| Arma | Gana | Segundos al ganar | Muere más en |
|---|---|---|---|
| Lanzaqueso | 32% | 321 | 14, 15 y 10 |
| Escopeta de Migas | 31% | 332 | 14, 15 y 13 |
| Ballesta de Escarbadientes | 39% | 308 | 14, 15 y 12 |
| Vinilo | 36% | 327 | 14, 15 y 13 |
| Tostadora | 41% | 327 | 15, 10 y 14 |

Límites del bot: siempre respeta el silencio de la DJ y no sabe que conviene matar la Conga de atrás para adelante.

### Cómo se probó
- Cada rata, arma y jefa, por separado en Firefox: comportamiento, puntería y capturas.
- Partidas completas de 15 oleadas ganadas por un bot en Firefox con cada una de las cinco armas, sin errores.
- **Sin probar:** los sonidos nuevos al oído, y la dificultad y la diversión con una persona jugando.

### Para decidir
1. **Vida de las ratas por oleada** (hecho el 2026-12-29, ver arriba). Las Comunes tienen 8 de vida toda la partida, así que subir el daño casi no
   sirve: Cheddar Caliente al máximo gana menos que elegir al azar con el Lanzaqueso, la Escopeta y la Ballesta.
   Propuesta: que la vida crezca por tramo. Cambia todo el balance, por eso no se tocó.
2. **Salva de Boliche** sigue muy fuerte con la Ballesta (74% contra 35% al azar) y muy floja con la Escopeta (8%).
   Lo de arriba probablemente corrija la primera, porque el tiro extra dejaría de matar Comunes de un golpe.
3. **Patovica** rinde menos que los demás personajes con casi todas las armas; **DJ**, más.
4. **¿15 oleadas se hacen largas?** Son unos 5 minutos y medio contra unos 3 de antes.

### Qué mirar al jugar
- Si se entiende sola cada rata nueva con el texto del cartel.
- Si la Murciélaga es justa: obliga a mirar arriba. La flecha hacia arriba avisa que está en el techo.
- Si 1 s alcanza para soltar el click cuando la DJ raya el disco.

### Qué sigue en el roadmap
Perks nuevos (los ideás vos), balance después de jugar y, antes de publicar, `FREE_SHOP = false` con los
precios revisados.

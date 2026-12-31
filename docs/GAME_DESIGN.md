# Game Design — ratDance

## Concepto
FPS *stationary horde shooter* single player para navegador. El jugador está fijo en el
centro de una alacena convertida en discoteca y oleadas de ratas bailarinas (el meme de la
rata que baila) avanzan hacia él desde todas las direcciones. El tono es gracioso hasta el
punto de ser molesto.

**Referencias**
- Genome Guardian — jugador estacionario, solo apuntar y disparar.
- Deep Rock Galactic — hordas de bichos que te rodean.
- Vampire Survivors — personajes y armas con atributos, perks durante la partida,
  meta-progresión con dinero.

## Loop
1. **Menú → armería** → la Rata Rambo ofrece arma y personaje (desbloqueados con queso).
2. **Partida** → oleadas de ratas; matar ratas da queso.
3. **Cada 3 oleadas** → elegir un perk (mejora incremental, dura solo esa partida).
4. **Boss** en oleadas clave.
5. **Muerte o victoria** → se pierden los perks, se conserva el queso ganado.
6. Volver a 1.

Nivel por defecto (ajustable): **15 oleadas, jefa en la 5, la 10 y la 15**. Unos 5 minutos de juego.
La 5 y la 10 se sortean: Lanzadora o Reina de la Conga, y Gemelas o DJ. La 15 es siempre el Rey Rata.
Cada jefa se presenta con un afiche de pelea de 3 segundos, con la partida congelada; un click o una tecla lo saltea.

## Mecánicas

### Jugador
- Posición **totalmente fija**. Sin sprint, salto, agacharse ni WASD.
- Controles: mouse para mirar 360° (pointer lock, se activa con click), click para disparar
  (mantener apretado dispara en automático, según la cadencia del arma).
- Tiene vida; las ratas lo dañan al llegar.
- **Aviso de lo que no ve**: flechas alrededor de la mira para las ratas a menos de 12 unidades fuera de
  la vista (las jefas, siempre) y pasitos en estéreo, más graves si vienen de atrás.

### Personajes
- Varios, cada uno con atributos distintos (vida, daño, cadencia, etc. — por definir).
- Son datos (stats + nombre). En primera persona no se ven; lo visual queda para después.
- Tres, con una pasiva cada uno: **Cocinero** (empieza con un perk al azar), **Patovica** (más vida; si lo muerden,
  las saca volando) y **DJ** (poca vida; gana cadencia con cada muerte hasta que lo muerden).

### Armas
- Varias, disparan **proyectiles** (no hitscan) porque algunas tendrán mecánicas dinámicas.
- Por ahora, cinco: Lanzaqueso (base), Escopeta de Migas (abanico), Ballesta de Escarbadientes
  (mucho daño, lenta), Vinilo (atraviesa y vuelve pegando otra vez) y Tostadora (dos tostadas en arco que
  explotan en área). Las definitivas están pendientes.

### Ratas
- Salen de 12 ratoneras (3 por pared, 360°) y caminan hacia el jugador; cada una frena en su propio
  punto alrededor de él. Las jefas solo salen por la ratonera grande del centro de cada pared.
- Las corredoras no usan ratoneras: se asoman a un estante y saltan. Se les puede pegar en el aire.
- Varios tipos con atributos distintos (vida, velocidad, daño, recompensa — por definir).
- **Todas usan el mismo sprite animado**; se diferencian por color (tinte) y tamaño.
- **Tímida** (translúcida): solo se mueve y muerde mientras no la mirás. Avanza en zigzag, y sale a mitad de
  la oleada con otras ratas ya en la sala: sola es un blanco quieto.
- **VIP dorada:** no ataca. Cruza a la vista hasta la ratonera de una pared vecina, con flecha y brillito propios.
  Si se escapa no da nada; si la matás, 25 de queso.
- **Conga:** fila de 5 que serpentea. Si muere la primera (la clara), el resto se enfurece. Conviene ir de atrás.
- **Murciélaga:** llega por el techo cabeza abajo, chilla y se descuelga a 5 unidades del jugador.
- **Lanzadora** (oleada 5): cada unos 5 s se frena, titila casi un segundo y tira 2 corredoras que caen
  a 8 unidades del jugador. Se les puede pegar en el aire. De cerca deja de tirar y ataca.
- **Gemelas** (oleada 10): salen a la vez de paredes opuestas. Al morir una, la otra se pone roja y
  camina 2,2 veces más rápido: conviene bajarlas parejo.
- **DJ** (oleada 15): cada unos 5 s raya el disco (1 s de aviso), corta la música y apaga las luces 2 s.
  Nadie se mueve. Si disparás antes de que vuelva la música, todas menos ella se enfurecen.
- La vida de las ratas crece por tramo (×1, ×1,2 y ×1,4: `TIER_HEALTH` en `waves.ts`); la de las jefas no.
  Desde la oleada 11 la Común ya no muere de un tiro de 10 de daño, y ahí sirven los perks de daño.
- El cartel de cada oleada con algo nuevo dice en una línea cómo enfrentarlo (`notice` en `waves.ts`).

### Perks
- Se eligen durante la partida y se mejoran de forma incremental.
- Cada 3 oleadas (tras la 3, 6, 9 y 12) se elige 1 de 3 al azar; cada perk tiene 3 niveles.
- Implementados: Cheddar Caliente, Golpe de Hi-Hat, Especias de Frasco, Vaso Descartable Extra,
  Salva de Boliche, Bajón de Medianoche (cura directo, sin migaja) y Rallador de Precisión. Todos salen con la misma
  probabilidad: todavía no hay rareza.
- **Salva:** los tiros de más pegan el 20%; los propios del arma no pierden daño.
  No se ofrece con las armas que ya tiran en abanico (Escopeta y Tostadora).
- **Especias:** el tiro más rápido también pega más fuerte (siempre menos que Cheddar).
- **Bajón:** lo que cura de más queda de reserva sobre la vida máxima (número y borde verdes). Sin eso no
  servía: se mata con la vida llena y las jefas pegan todo junto.
- **Rallador:** cierra el abanico y da críticos (×1,8, X amarilla y campanita). Solo se ofrece si el arma
  tira más de un proyectil, de fábrica o por Salva.
- **Espejito, Colado, Levadura, Paren la Música, Último Tema, Lista de Invitados y Barra Libre:** números y
  detalles en `PLAN_NOCHES.md`.
- Se pierden al morir.

### Ratas con facha
- Desde la oleada 7, algunas llevan un accesorio que les da una maña y pagan el doble. Se ve en la cabeza, así
  se decide a cuál tirarle primero. Detalle en `PLAN_NOCHES.md`.

### Temas
- Antes de las oleadas 9, 12 y 14 se elige qué suena entre dos temas. Cambian esa oleada (ratas, tamaño, velocidad o
  luces) y pagan más queso; los bravos, además, curan al limpiarla. Números en `PLAN_NOCHES.md`.

### Encargos
- Charlando con la Rata Rambo en la armería se acepta un encargo, uno por vez. Paga al terminar la partida, aunque
  pierdas. Tres desbloquean un perk: Espejito, Barra Libre y Lista de Invitados. Lista en `PLAN_NOCHES.md`.

### Meta-progresión
- La moneda del juego es el **queso** (ícono: cuña de queso). Cada rata muerta da queso.
- Entre partidas persisten el **queso**, lo desbloqueado y lo elegido.
- El queso se guarda al morir, al ganar o al abandonar desde la pausa (no si se cierra la pestaña).
- El queso compra personajes y armas nuevos.

## Estilo
- **Visual**: low-poly estética PS1, caótico. Una alacena con queso y comida mordisqueada,
  luces de discoteca de colores que cambian de forma molesta.
- **Ratas**: sprite animado sacado del GIF del meme, fiel frame por frame al baile original.
- **Audio**: loop infinito de la música del meme; encima, disparos y chillidos de ratas al morir.

## Fuera de alcance
- Multijugador y rankings online
- Móvil / táctil y gamepad (solo mouse + teclado en escritorio)
- Backend y cuentas (el progreso vive en el navegador)
- Movimiento del jugador (sprint, salto, agacharse, WASD)
- Modelos 3D animados para enemigos (todo es sprite)
- Editor de niveles

## Pendiente de definir
- Lista de armas, personajes, tipos de rata y perks con sus números
- Sistema de puntaje (sin referencia todavía)
- Asset final del sprite y la música (verificar que se puedan usar si se publica)

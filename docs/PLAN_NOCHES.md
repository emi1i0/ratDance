# ratDance — Que cada noche sea distinta

Un hito por vez, en este orden. El 1 está hecho y medido. **Los números de los hitos 2 a 5 son para arrancar: no
están probados.** Después de cada hito: `npm run build`, `npm run sim` (y `-- personajes` en el 2), jugar una
partida y anotar en `AVANCES.md`.

**El queso como premio.** Hoy todo es gratis (`FREE_SHOP`), y con precios se compra todo en unas tres partidas
(1.650 contra unos 570 por noche). Pagar solo con queso no motiva a nadie: por eso los temas premian dentro de la
partida y algunos encargos desbloquean cosas.

## 1. Perks que cambian cómo jugás — hecho

| Perk | Nivel 1 | Nivel 2 | Nivel 3 |
|---|---|---|---|
| **Espejito** | Cada 6 s, el tiro también sale hacia la más cercana de atrás | cada 4 s | cada 2,5 s |
| **Colado** | El tiro que mata sigue a 1 rata más | a 2, +10% de daño | a 4, +20% de daño |
| **Explosión de Levadura** | Al morir, 6 de daño a 3 | 10 a 3,25, +5% de daño | 14 a 3,5, +10% de daño |
| **Paren la Música** | Se congelan 3 s cada 18 muertes | 3,5 s cada 14 | 4 s cada 10 |
| **Último Tema** | Con menos de la mitad de la vida, +50% de cadencia | +100% | +150% |
| **Lista de Invitados** | Una VIP más por oleada; cada una suma 5% de daño | 8% | 12% |
| **Barra Libre** (un solo nivel) | +40% de daño, -40 de vida máxima | | |

- Colado no se ofrece con la Tostadora ni el Vinilo: ya explotan o atraviesan. Levadura, tampoco con la Tostadora.
- Espejito apunta solo porque nadie puede apuntar hacia atrás. Va por tiempo y no por porcentaje de daño: al 20%,
  la Ballesta ya mataba Comunes de un tiro y ganaba el 98%.
- Barra Libre iba a ser "no te curás más", pero lo único que cura es Bajón: sin él salía gratis.
- Lista de Invitados primero curaba y ganaba 1-12%. Sumando daño, 27-65%.

## 2. Pasivas de los personajes

Va antes que los temas porque es corto y corrige un desbalance: el DJ ganaba el 64%, el Cocinero el 44% y el
Patovica el 36% (promedio de las cinco armas, medido antes de los perks nuevos).

| Personaje | Vida | Cadencia | Pasiva |
|---|---|---|---|
| **Cocinero** | 100 | 1 | Empieza con un perk al azar de nivel 1 (nunca Barra Libre) |
| **Patovica** | 160 | 0,9 | Cuando lo muerden, manda a 9 unidades a las que estén a menos de 4. Recarga: 20 s |
| **DJ** | 70 | 1 | +2% de cadencia por muerte, hasta +50%. Si lo muerden, vuelve a cero |

Dónde: datos en `characters.ts`; la racha del DJ y el perk inicial en `Run.ts` (así los toma el simulador); el
empujón en `RatSystem`. Las jefas no se empujan. A las de la Conga hay que sumarles `remaining`, no moverlas.

- El empujón puede reusar `leap` (el arco de las Corredoras): las ratas vuelan y no hace falta animar nada. Ya lo
  aleja del peligro, así que el segundo sin daño del plan original sobra.
- El daño llega de a poco, en cada cuadro: "lo muerden" es cualquier cuadro con daño. La racha del DJ tiene que verse
  en el HUD, o nadie va a entender por qué dispara más lento.
- El perk del Cocinero se tiene que mostrar al arrancar, y el simulador tiene que sortearlo con su semilla.

## 3. Elegir el próximo tema

Antes de las oleadas **9, 12 y 14** salen dos afiches y se elige uno. No caen junto a un perk, una jefa ni la
presentación de una rata nueva. La pantalla puede salir de `perkScreen`.

| Tema | Qué cambia | Queso de la oleada | Al limpiarla |
|---|---|---|---|
| **Noche Tranquila** | Nada | x1 | - |
| **Hora Loca** | Tamaño x0,6, velocidad x1,35 | x1,5 | +15 de vida |
| **Noche de Gordas** | Un tercio de las ratas, todas Gorditas | x1,5 | +15 de vida |
| **Conga General** | Una conga cada 5 ratas de la oleada | x1,75 | +25 de vida |
| **Apagón** | Focos apagados; las ratas a más de 10 unidades se ven al 25% y cada disparo ilumina 0,15 s | x2 | +30 de vida |

- La vida es lo que más escasea en una partida: da un motivo para arriesgarse aunque sobre el queso.
- El afiche dice qué cambia y qué paga. Si no, se elige a ciegas.
- El simulador no se queda a oscuras: el Apagón hay que probarlo a mano.
- Los afiches salen al azar, siempre uno de x1 o x1,5 y otro de más.
- Hora Loca y las Gordas se arman con una copia del tipo antes de `spawn` (`{ ...type, size, speed }`): la
  zona de impacto y la distancia de mordida ya salen de `type.size`.
- "Que se vean solo los bordes" no se puede con el sprite actual: el tinte oscurece también el borde.
- Para apagar los focos ya existe el parámetro `dark` de `createEnvironment`.

## 4. Ratas con facha

Un accesorio le cambia el comportamiento a la rata y duplica su queso. Desde la oleada 6, 15% de las ratas;
desde la 11, 25%. No llevan: jefas, VIP, Tímidas, Murciélagas ni Congas.

| Accesorio | Efecto |
|---|---|
| **Anteojos** (`shades`) | Absorben los primeros 10 de daño (sonido y chispa propios) |
| **Vincha** (`rambo`) | Velocidad x1,4 |
| **Gorro de chef** (`chefHat`) | Cura 4 de vida por segundo a las que estén a menos de 4 unidades, no a sí misma |
| **Auriculares** (`headphones`) | No escucha: sigue caminando cuando se corta la música. Solo salen en la oleada 15 o si tenés Paren la Música |

- Los Anteojos absorben daño y no "un impacto": si no, la Escopeta los rompe con una miga y la Ballesta pierde un tiro
  entero. Con 10, la Ballesta igual mata a una Común con anteojos.
- Los Auriculares fuera de esos dos casos no harían nada: sería un adorno que confunde.
- No conviene reusar `Accessory`: es un plano por rata, pensado para la cámara fija de la armería. Mejor pintar los
  cuatro en una hoja y dibujarlos con un segundo `SpriteManager`: miran solos a la cámara, van todos en un solo dibujo
  y toman el color de la rata (se oscurecen al salir de la ratonera). Solo hay que correrlos sobre los ejes derecha y
  arriba de la cámara, con las medidas de `RAT_HEAD`.
- Al estar congeladas, `RatSystem.update` vuelve sin mover a nadie: para los auriculares hay que decidirlo por rata.
- Hay que sacar el accesorio en toda salida de la rata: muerte, escape y `clear`.
- La curación del Gorro nunca pasa de la vida con la que salió cada una.

## 5. Encargos de la Rata Rambo

Un encargo activo por vez. Se lee en la armería, en el diálogo de la Rata, y se cobra al terminar la partida.
Se cumple aunque pierdas, salvo que diga "ganá".

| Encargo | Premio |
|---|---|
| Matá 3 VIP en una noche | 100 |
| Pasá la oleada 5 sin que te muerdan | 150 |
| Matá una Conga de atrás para adelante | 150 |
| Matá 100 ratas en una noche | 150 |
| Matá a las dos Gemelas con menos de 5 s de diferencia | 200 |
| Ganá con la Ballesta | 300 |
| Ganá con el Patovica | 300 |
| Ganá sin Cheddar, Especias, Lista de Invitados ni Barra Libre | 400 |

- Los contadores van en `Run`; el encargo activo y los cumplidos, en `Progress` (campo nuevo, la clave no cambia:
  lo que falta al cargar se ignora).
- Los tres "Ganá" desbloquean un perk además de pagar, desde el arranque: así el encargo vale aunque ya hayas
  comprado todo. Qué perks quedan cerrados al principio lo decide el usuario.
- La Conga de atrás para adelante casi no se puede con Levadura o la Tostadora: el texto tiene que avisarlo.
- Al cerrar este hito: `FREE_SHOP = false` y revisar precios (ver arriba).

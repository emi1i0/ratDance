# ratDance — Que cada noche sea distinta

Un hito por vez, en este orden. Los cuatro primeros están hechos y medidos. **Los números del hito 5 son para arrancar: no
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

## 2. Pasivas de los personajes — hecho

Corrige un desbalance: el DJ ganaba el 64%, el Cocinero el 44% y el
Patovica el 36% (promedio de las cinco armas, antes de los perks nuevos).
Quedaron en 63%, 73% y 67%.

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

## 3. Elegir el próximo tema — hecho

Antes de las oleadas **9, 12 y 14** salen dos afiches y se elige uno. No caen junto a un perk, una jefa ni la
presentación de una rata nueva.

| Tema | Qué cambia | Queso de la oleada | Al limpiarla |
|---|---|---|---|
| **Noche Tranquila** | Nada | x1 | - |
| **Noche de Gordas** | La mitad de las ratas, todas Gorditas, velocidad x1,3 | x1,5 | - |
| **Conga General** | Una conga cada 3 ratas de la oleada | x1,5 | - |
| **Apagón** | A oscuras: se ve lo que está a menos de 10 unidades y lo que ilumina la linterna | x2 | +20 de vida |
| **Hora Loca** | Tamaño x0,7, velocidad x1,2 | x2 | +30 de vida |

- Siempre salen uno de los tres primeros y uno de los dos últimos, sin repetir los jugados mientras queden otros.
- Con otra cantidad de ratas, salen más o menos espaciadas para que la oleada dure lo mismo.
- El premio se paga al limpiar la oleada: si perdés en el medio, no se cobra.
- El Apagón iba a iluminarse con cada disparo. Serían 5 a 7 destellos por segundo (riesgo para personas
  fotosensibles) y con el Lanzaqueso no estarías nunca a oscuras. La linterna trata igual a todas las armas.

## 4. Ratas con facha — hecho

Un accesorio le da una maña a la rata y duplica su queso. Llevan las Comunes, Corredoras y Gorditas: 15% desde la
oleada 7 (la 6 presenta a la Conga) y 25% desde la 11.

| Accesorio | Efecto |
|---|---|
| **Anteojos** (`shades`) | Absorben los primeros 10 de daño y se rompen |
| **Vincha** (`rambo`) | Velocidad x1,4 |
| **Gorro de chef** (`chefHat`) | Cura 5 por segundo a las que estén a menos de 6 unidades, hasta 1,5 veces su vida. No a sí misma |
| **Auriculares** (`headphones`) | Sigue caminando cuando se corta la música. Solo sale en la oleada 15 o con Paren la Música |

- Los Anteojos absorben daño y no "un impacto": si no, la Escopeta los rompe con una miga y la Ballesta pierde un tiro
  entero.
- El Gorro pasa de la vida inicial porque la mayoría muere de un tiro: curarla a tope no cambiaría nada. Las pasadas
  de comida se ven tostadas.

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

# ratDance — Plan de contenido

Registro de ideas del usuario (2026-12-28). **Es una propuesta: nada de esto está decidido.** Se va
completando de a poco. Al final está el análisis, con lo que falta definir.

Objetivo: que las partidas duren más, que no salgan siempre iguales y que la tienda valga la pena.

Los números son valores iniciales para probar. Todas las ratas siguen usando el mismo sprite; se
diferencian por tinte, tamaño, orientación y comportamiento.

## Estructura de la partida

- **15 oleadas** (hoy 10), con jefa en la **5, 10 y 15**.
- **Un perk por oleada** (hoy uno cada 2).
- Después de cada jefa, el premio es un **perk legendario**.
- Al ganar se abre **After**, un modo infinito.

## Ratas

Ya existen: Común, Corredora, Gordita y Jefa.

| Rata nueva | Qué hace | Vida | Desde la oleada |
|---|---|---|---|
| **VIP dorada** | No ataca: cruza de ratonera a ratonera y se escapa. Da 25 de queso | 24 | 2 |
| **Tímida** | Solo avanza si no la mirás | 16 | 3 |
| **Conga** | Fila de 5. Si matás a la primera, el resto acelera | 8 c/u | 4 |
| **Murciélaga** | Va cabeza abajo por el techo y se te tira encima | 8 | 6 |
| **Mamushka** | Al morir salen 2 más chicas | 20 | 7 |
| **Animadora** | Acelera a las que tiene cerca | 16 | 8 |
| **Tapada** | Lleva una tapa de olla: hay que darle en la cabeza | 24 | 11 |

**Requisito previo:** avisar qué viene de atrás, con sonido direccional o un indicador en pantalla.
Hoy no hay ninguno de los dos, y la Tímida y Las Gemelas dependen de eso para ser justas.

## Jefas

En la 5 y en la 10 sale una de dos al azar.

| Oleada | Jefa | Mecánica |
|---|---|---|
| 5 | **La DJ** | Corta la música y todas se congelan. Si disparás durante el silencio, se enfurecen |
| 5 | **La Reina de la Conga** | Su fila de ratas la cubre |
| 10 | **Las Gemelas** | Salen de paredes opuestas. Si no las matás casi juntas, la viva revive a la otra |
| 10 | **Mamushka Madre** | Se divide 3 veces |
| 15 | **El Rey Rata** | Seis ratas atadas por la cola que giran en ronda. Con cada una que cae, giran más rápido |

## Armas

Ya existen: Lanzaqueso (gratis), Escopeta de Migas (150) y Ballesta de Escarbadientes (300).

| Arma nueva | Cómo se usa | Precio |
|---|---|---|
| **Sifón** | Chorro corto que empuja | 250 |
| **Vinilo** | Atraviesa y vuelve | 350 |
| **Tostadora** | Dos tostadas en arco que explotan | 450 |
| **Batidora** | Tarda en arrancar, después no para | 600 |
| **Champagne** | Mantenés para agitar, soltás el corchazo | 800 |

### Modelos de las armas

Hoy las armas no se ven. Van como **modelos 3D low-poly armados por código**, igual que la alacena:
mismo look PS1, los focos los tiñen y no hacen falta assets. Se dibuja a 360 líneas, así que importa
la silueta: 4 a 8 piezas por arma.

- **Lanzaqueso:** cuña de queso con agujeros como cuerpo, caño de lata y mango de madera.
- **Escopeta de Migas:** pan flauta mordido con dos caños.
- **Ballesta de Escarbadientes:** broche de ropa como base, dos palitos cruzados y el escarbadientes cargado.
- **Tostadora, Batidora y Champagne:** el objeto tal cual.
- **Sifón y Vinilo:** por definir.

Animación, también por código:

- **Retroceso** con cada tiro. Es lo que más se nota.
- **Arrastre:** queda un poco atrasada al girar.
- **Vaivén suave** cuando está quieta.
- **Un gesto propio:** las tostadas saltan, la batidora gira, el queso se achica.

Detalles técnicos:

- El arma es hija de la cámara y usa `renderingGroupId = 1`, que la dibuja encima de todo. Así no se
  mete en las ratas.
- La bala real sigue saliendo del centro de la cámara. Solo su dibujo arranca en el caño y se junta
  con la trayectoria en unos 0,15 s. Hoy la colisión usa la posición de la malla: hay que separar
  las dos cosas en `WeaponSystem.ts`.
- `systems/WeaponView.ts` para el movimiento y `scene/weaponModels.ts` para las formas. La posición
  del caño y la fuerza del retroceso van en `data/weapons.ts`.
- Empezar solo con el Lanzaqueso, hasta que se sienta bien disparar, y después pasar a las demás.

## Personajes

Cada uno tiene una pasiva, no solo números distintos.

| Personaje | Pasiva | Precio |
|---|---|---|
| **Cocinero** (ya existe) | Empieza con un perk al azar | Gratis |
| **Patovica** (ya existe) | Empuja a la primera rata que lo toca, con recarga | 200 |
| **DJ** (ya existe) | Gana cadencia por cada muerte sin recibir daño | 200 |
| **Abuela** | Se cura entre oleadas, pero sus tiros son lentos | 300 |
| **Mozo** | +50% de queso, con poca vida | 300 |
| **Bromatólogo** | Mucho daño a jefas y Gorditas, menos a Comunes | 400 |
| **Infiltrado** | Disfrazado de rata: tardan 3 s en morderlo. Tiene 50 de vida | 600 |

## Perks

Ya existen: Cheddar Caliente, Golpe de Hi-Hat, Especias de Frasco, Vaso Descartable Extra, Salva de
Boliche y Bajón de Medianoche.

**Próximos, del catálogo (`posibles_perks.md`):** Explosión de Levadura, Rebote en Estantería, Salsa
Picante en el Ojo, Pista Resbaladiza y Bajos Saturados (Subwoofer).

**Legendarios, solo como premio de jefa:** Bola de Discoteca Orbital, Paso Prohibido (Conga Line) y
Lluvia de Parmesano Divino.

**Nuevos, con trampa:**

- **Barra Libre:** +50% de daño, pero no te curás más.
- **Happy Hour:** más ratas, doble queso.

**No encajan todavía:** Máquina de Humo Denso necesita recarga y Empuje de Pogo necesita retroceso
sobre las ratas. El segundo se habilita con la mecánica de empujar.

## Tienda

Hoy todo cuesta 850 de queso y una victoria da unos 436: con dos ganadas ya se compró todo. Además
de más armas y personajes, suma gastos que se repiten:

- **Mejoras de arma:** 3 niveles cada una; el último cambia cómo funciona.
- **Tragos:** un efecto que dura una sola partida, como un perk inicial o volver a tirar las cartas.

Los precios se revisan al final, cuando se sepa cuánto queso da una partida de 15 oleadas.

## Orden de trabajo

- [ ] **0. Mecánicas compartidas** — daño en área, atravesar, empujar y frenar/aturdir. Con estas
  cuatro sale buena parte de las armas y los perks.
- [ ] **1. Ratas y 15 oleadas** — incluye el aviso de qué viene de atrás.
- [ ] **2. Perks** — uno por oleada, los nuevos y los legendarios.
- [ ] **3. Jefas** — las cinco, con sorteo en la 5 y la 10.
- [ ] **4. Armas y personajes** — el modelo visible del Lanzaqueso se puede adelantar, no depende del resto.
- [ ] **5. Tienda y precios** — mejoras, tragos y `FREE_SHOP = false`.
- [ ] **6. After** — modo infinito.

## Para después: ritmo y entorno

Se retoma con el contenido definido.

- Sincronizar el baile y las luces con la música.
- Que las ratas avancen a pasos con el golpe, cada tipo con su ritmo: Común uno por golpe, Corredora
  a contratiempo, Gordita cada 2, Jefa cada 4 con un pisotón que sacude la alacena.
- El jugador siempre dispara libre.

---

# Análisis (Claude, 2026-12-28)

Opinión sobre lo anterior, para decidir. Tampoco es definitivo.

## A decidir primero

1. **Perks por oleada.** Uno por oleada son 14 por partida, más los legendarios. Con 9 ya se sentía
   demasiado fuerte. Propuesta: uno cada 2 oleadas y el legendario tras las jefas de la 5 y la 10.
2. **Vida de las ratas por oleada.** Hoy la Común tiene 8 de vida toda la partida y cualquier arma
   saca 10 o más: subir el daño no cambia nada contra ella. Con 15 oleadas la vida tiene que crecer
   (por ejemplo 8, 14 y 22 por tramo). Sin esto fallan varias ideas: Explosión de Levadura (40% de 8
   no mata a nadie), la penalidad del Bromatólogo y Barra Libre.
3. **La Lanzadora no figura en la lista** y ya está hecha.
4. **Gemelas: enfurecer o revivir.** Hoy la viva se enfurece. Revivir castiga a las armas lentas y
   puede trabar la partida. Si se prueba, que reviva una sola vez.

## Ratas
- **Van:** VIP, Tímida, Conga, Murciélaga y Mamushka.
- **Animadora:** va, pero necesita un aura visible para que se entienda a quién apuntarle.
- **Tapada:** es viable: al bailar, la cabeza no se sale de la zona de impacto. De lejos son muy pocos
  píxeles y castiga a la escopeta. Falta resolver cómo se ve la tapa.
- **Aviso de atrás:** de acuerdo, y va antes que todo. Haría las dos cosas: sonido estéreo e indicador.
- **Riesgo:** con 11 tipos el tinte solo no alcanza. Cada uno necesita otra señal (tamaño, forma de
  moverse, accesorio).

## Jefas
- Propuesta de sorteo: 5, Lanzadora o Reina de la Conga; 10, Gemelas o DJ; 15, Rey Rata.
  El usuario lo confirmó como idea el 2026-12-30, para cuando haya más jefas. Con dos nuevas (Reina y Rey) alcanza.
  Se sortea dentro de cada puesto y no todas con todas: la vida de cada jefa está pensada para su oleada. La
  presentación ya depende de la jefa (`boss` en `rats.ts`) y no de la oleada, así que no hay que tocarla.
- **DJ** en la 10: combina música, luces y castigo; en la 5 todavía se está aprendiendo.
- **Mamushka Madre:** para después; repite la idea de la Mamushka.
- **Rey Rata:** el mejor cierre. Tiene que quedar claro a cuál de las seis pegarle.

## Armas
- **Primero:** modelo del Lanzaqueso, Tostadora (área) y Vinilo (atravesar).
- **Batidora:** va; con la DJ genera un conflicto divertido, porque cuesta frenarla.
- **Sifón:** depende de que empujar sea divertido. Las jefas tendrían que resistirlo.
- **Champagne:** hay que definir qué hace la cadencia ahí (cargar más rápido).
- Los detalles técnicos de los modelos son correctos: hoy la colisión usa la posición de la malla.

## Personajes
- Buena dirección: pasivas en vez de números.
- **Patovica, DJ e Infiltrado:** hoy el daño es continuo, no por mordida. Hay que definir "tocar" y
  "recibir daño" antes.
- **Cocinero:** es el gratuito, y el perk al azar hace que cada partida arranque distinta. Sirve, pero
  deja sin personaje neutro para balancear.

## Perks
- **Legendarios:** los números del catálogo están pensados para ratas con mucha más vida; hay que
  reescalarlos.
- **Barra Libre:** no ofrecerla si ya tenés Bajón de Medianoche, y al revés.
- **Happy Hour:** muy buena, riesgo a cambio de queso.
- **Escopeta contra las gemelas (decidido con el usuario):** no se sube el arma base, se resuelve con
  perks. Candidato: **Rallador de Precisión** (ya está en `posibles_perks.md`), que cierra el abanico y suma
  críticos. Ahora es posible porque la dispersión es un dato de cada arma. Solo ofrecerlo si el arma tira
  más de un proyectil; si no, la mitad del perk no hace nada. **Hecho**, con números más altos que los del
  catálogo (medidos con `npm run sim`), y se bajó Salva: era muy superior a todo lo demás.

## Tienda
- **Tragos:** es lo mejor de la sección, un gasto que nunca se termina.
- **Mejoras de arma:** 8 armas por 3 niveles son 24 efectos para diseñar y balancear. Empezar con un
  solo nivel especial por arma.

## Orden sugerido
Las mecánicas compartidas no se hacen todas juntas al principio: cada una entra con lo primero que la
usa, así se prueba jugando.

1. Aviso de qué viene de atrás y modelo del Lanzaqueso.
2. Tímida, VIP y Conga.
3. 15 oleadas con vida creciente y el ritmo de perks definido.
4. Murciélaga, Mamushka y perks de frenar y de área.
5. Jefas: Reina de la Conga, DJ y Rey Rata.
6. Armas, personajes, legendarios y tienda.
7. After: es barato si las oleadas salen de una fórmula, pero necesita el balance resuelto.

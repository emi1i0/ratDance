# Avances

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
1. **Vida de las ratas por oleada.** Las Comunes tienen 8 de vida toda la partida, así que subir el daño casi no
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

import { CHARACTERS } from "../data/characters";
import { PERKS } from "../data/perks";
import { WEAPONS } from "../data/weapons";
import type { Run } from "../game/Run";
import type { ArmoryItem } from "../scene/armory";
import type { PerkChoice } from "../systems/PerkSystem";

// HTML de las pantallas del overlay. Los botones llevan `data-action`; `Game` atiende los clicks.

/** La fiesta de fondo queda a la vista: el afiche es solo una franja arriba y las opciones. */
export const menuScreen = (): string =>
  `<div class="shapes band"><i></i><i></i><i></i></div>` +
  `<h1 class="title" aria-label="ratDance">${cutout("ratDance")}</h1>` +
  `<div class="poster">` +
  posterButton("armory", "Jugar") +
  posterButton("options", "Opciones") +
  `</div>` +
  `<p class="controls">Mouse: apuntar · Click: disparar · Esc: pausa</p>`;

/** Afiche de boliche: formas en diagonal, la rata gigante, opciones en letras recortadas y tu partida. */
export const pauseScreen = (run: Run, wave: number, totalWaves: number): string =>
  `<div class="shapes"><i></i><i></i><i></i></div>` +
  `<div class="big-rat"></div>` +
  `<div class="poster">` +
  `<h1 aria-label="Pausa">${cutout("Pausa")}</h1>` +
  posterButton("play", "Seguir") +
  posterButton("options", "Opciones") +
  posterButton("menu", "Menú") +
  `<p class="hint">Click en cualquier lado para seguir</p>` +
  `</div>` +
  `<aside class="ticket">` +
  `<h2>Tu noche</h2>` +
  `<dl>` +
  `<dt>Oleada</dt><dd>${wave}/${totalWaves}</dd>` +
  `<dt>Vida</dt><dd>${Math.ceil(run.health)}/${run.maxHealth}</dd>` +
  `<dt>Ratas</dt><dd>${run.kills}</dd>` +
  `<dt>Queso</dt><dd>${run.money}</dd>` +
  `</dl>` +
  `<p>${CHARACTERS[run.characterId].name}<br>${run.weapon.name}</p>` +
  `<ul>` +
  (run.perks.active
    .map(({ id, level }) => {
      const { name, levels } = PERKS[id];
      return `<li><span>${name}</span><b aria-label="nivel ${level}">${levels.map((_, i) => `<i${i < level ? ' class="on"' : ""}></i>`).join("")}</b></li>`;
    })
    .join("") || `<li>Sin perks todavía</li>`) +
  `</ul>` +
  `</aside>`;

const posterButton = (action: string, text: string): string =>
  `<button data-action="${action}" aria-label="${text}">${cutout(text)}</button>`;

/** Cada letra en su propio papelito, como recortada de una revista. El CSS los varía por posición. */
const cutout = (text: string): string =>
  `<span class="cutout" aria-hidden="true">${[...text].map((letter) => (letter === " " ? `<i class="gap"></i>` : `<i>${letter}</i>`)).join("")}</span>`;

/** Los botones arrancan deshabilitados: `Game` los habilita después de una pausa corta. */
export const endScreen = (
  won: boolean,
  s: { wave: number; seconds: number; kills: number; money: number; total: number },
): string =>
  `<h1 class="sign">${won ? "Sobreviviste" : "Te bailaron"}</h1>` +
  `<dl class="stats panel">` +
  `<dt>Oleada</dt><dd>${s.wave}</dd>` +
  `<dt>Tiempo</dt><dd>${s.seconds} s</dd>` +
  `<dt>Ratas</dt><dd>${s.kills}</dd>` +
  `<dt>Queso</dt><dd>+${s.money}</dd>` +
  `<dt>Queso total</dt><dd>${s.total}</dd>` +
  `</dl>` +
  `<div class="menu">` +
  `<button data-action="play" disabled>${won ? "Jugar de nuevo" : "Reintentar"}</button>` +
  `<button data-action="armory" disabled>Cambiar equipo</button>` +
  `<button data-action="menu" disabled>Menú</button>` +
  `</div>`;

/** Igual que en el final: los botones arrancan deshabilitados. */
export const perkScreen = (choices: PerkChoice[]): string =>
  `<h1 class="sign">Elegí un perk</h1>` +
  `<div class="menu perks">` +
  choices
    .map(({ id, level }) => {
      const perk = PERKS[id];
      return (
        `<button data-action="perk" data-perk="${id}" disabled>` +
        `<small>${level === 1 ? "Nuevo" : `Nivel ${level}`}</small>` +
        `<strong>${perk.name}</strong>` +
        `<span>${perk.levels[level - 1].text}</span>` +
        `<em>${perk.flavor}</em>` +
        `</button>`
      );
    })
    .join("") +
  `</div>`;

/** Armería: el cuartito 3D queda a la vista en el medio. `Armory` completa la ficha, el contador y la frase. */
export const armoryScreen = (step: ArmoryItem["kind"]): string =>
  `<div class="shapes slim"><i></i><i></i><i></i></div>` +
  `<div class="poster">` +
  `<h1 aria-label="${step === "weapon" ? "Fierros" : "¿Quién?"}">${cutout(step === "weapon" ? "Fierros" : "¿Quién?")}</h1>` +
  // Un texto por situación; el CSS muestra el que corresponde a data-mode.
  `<button data-action="pick">` +
  `<span data-for="take">${cutout("Llevar")}</span><span data-for="go">${cutout("A bailar")}</span><span data-for="buy">${cutout("Comprar")}</span>` +
  `</button>` +
  posterButton("back", "Volver") +
  `</div>` +
  `<div class="picker"><button data-action="prev" aria-label="Anterior"></button><span></span><button data-action="next" aria-label="Siguiente"></button></div>` +
  `<p class="speech"><span></span><span class="unsaid"></span></p>` +
  `<aside class="ticket"></aside>`;

const most = (values: number[]): number => Math.max(...values);
const MAX = {
  damage: most(Object.values(WEAPONS).map((w) => w.damage * w.projectiles)),
  weaponRate: most(Object.values(WEAPONS).map((w) => w.fireRate)),
  speed: most(Object.values(WEAPONS).map((w) => w.projectileSpeed)),
  health: most(Object.values(CHARACTERS).map((c) => c.maxHealth)),
  characterRate: most(Object.values(CHARACTERS).map((c) => c.fireRate)),
};

/** La ficha del objeto: qué hace, sus barras (contra el mejor de cada cosa), su historia y el precio. */
export function armoryTicket(item: ArmoryItem, owned: boolean, cheese: number): string {
  const def = item.kind === "weapon" ? WEAPONS[item.id] : CHARACTERS[item.id];
  let bars: string;
  if (item.kind === "weapon") {
    const { damage, projectiles, fireRate, projectileSpeed } = WEAPONS[item.id];
    bars = bar("Daño", (damage * projectiles) / MAX.damage) + bar("Cadencia", fireRate / MAX.weaponRate) + bar("Velocidad", projectileSpeed / MAX.speed);
  } else {
    const { maxHealth, fireRate } = CHARACTERS[item.id];
    bars = bar("Vida", maxHealth / MAX.health) + bar("Cadencia", fireRate / MAX.characterRate);
  }
  return (
    `<h2>${def.name}</h2>` +
    `<p class="what">${def.text}</p>` +
    `<dl class="bars">${bars}</dl>` +
    `<p>${def.legend}</p>` +
    `<footer>${owned ? "Es tuyo" : `Sale ${def.price} de queso`}<br>Tenés ${cheese}</footer>`
  );
}

const bar = (label: string, value: number): string =>
  `<dt>${label}</dt><dd><i style="width: ${Math.round(value * 100)}%"></i></dd>`;

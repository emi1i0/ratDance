import { CHARACTERS, type CharacterId } from "../data/characters";
import { PERKS } from "../data/perks";
import { WEAPONS, type WeaponId } from "../data/weapons";
import type { Run } from "../game/Run";
import type { Progress } from "../save/progress";
import type { PerkChoice } from "../systems/PerkSystem";

// HTML de las pantallas del overlay. Los botones llevan `data-action`; `Game` atiende los clicks.

export const menuScreen = (): string =>
  `<h1 class="sign">ratDance</h1>` +
  `<div class="menu">` +
  `<button data-action="play">Jugar</button>` +
  `<button data-action="shop">Tienda</button>` +
  `<button data-action="options">Opciones</button>` +
  `</div>` +
  `<p class="controls">Mouse: apuntar · Click (mantener): disparar · Esc: pausa</p>`;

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
  `<span class="cutout" aria-hidden="true">${[...text].map((letter) => `<i>${letter}</i>`).join("")}</span>`;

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
  `<button data-action="shop" disabled>Tienda</button>` +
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

export const shopScreen = (progress: Progress): string =>
  `<h1 class="sign">Tienda</h1>` +
  `<p class="balance">Tenés ${progress.cheese} de queso</p>` +
  `<div class="menu shop">` +
  (Object.keys(WEAPONS) as WeaponId[])
    .map((id) => shopItem("weapon", id, WEAPONS[id], progress.ownsWeapon(id), progress.weapon === id, progress.cheese))
    .join("") +
  (Object.keys(CHARACTERS) as CharacterId[])
    .map((id) =>
      shopItem("character", id, CHARACTERS[id], progress.ownsCharacter(id), progress.character === id, progress.cheese),
    )
    .join("") +
  `</div>` +
  `<div class="menu">` +
  `<button data-action="play">Jugar</button>` +
  `<button data-action="menu">Volver</button>` +
  `</div>`;

function shopItem(
  action: "weapon" | "character",
  id: string,
  item: { name: string; text: string; price: number },
  owned: boolean,
  selected: boolean,
  cheese: number,
): string {
  const status = selected ? "Elegido" : owned ? "Elegir" : `Comprar: ${item.price}`;
  const disabled = !owned && cheese < item.price ? " disabled" : "";
  return (
    `<button data-action="${action}" data-id="${id}" aria-pressed="${selected}"${disabled}>` +
    `<strong>${item.name}</strong>` +
    `<span>${item.text}</span>` +
    `<small>${status}</small>` +
    `</button>`
  );
}

import { PERKS } from "../data/perks";
import type { PerkChoice } from "../systems/PerkSystem";

// HTML de las pantallas del overlay. Los botones llevan `data-action`; `Game` atiende los clicks.

export const menuScreen = (): string =>
  `<h1 class="sign">ratDance</h1>` +
  `<div class="menu">` +
  `<button data-action="play">Jugar</button>` +
  `<button data-action="options">Opciones</button>` +
  `</div>` +
  `<p class="controls">Mouse: apuntar · Click (mantener): disparar · Esc: pausa</p>`;

export const pauseScreen = (): string =>
  `<h1 class="sign">Pausa</h1>` +
  `<div class="menu">` +
  `<button data-action="play">Seguir</button>` +
  `<button data-action="options">Opciones</button>` +
  `<button data-action="menu">Menú</button>` +
  `</div>` +
  `<p class="hint">Click para seguir</p>`;

/** Los botones arrancan deshabilitados: `Game` los habilita después de una pausa corta. */
export const endScreen = (won: boolean, s: { wave: number; seconds: number; kills: number; money: number }): string =>
  `<h1 class="sign">${won ? "Sobreviviste" : "Te bailaron"}</h1>` +
  `<dl class="stats panel">` +
  `<dt>Oleada</dt><dd>${s.wave}</dd>` +
  `<dt>Tiempo</dt><dd>${s.seconds} s</dd>` +
  `<dt>Ratas</dt><dd>${s.kills}</dd>` +
  `<dt>Queso</dt><dd>${s.money}</dd>` +
  `</dl>` +
  `<div class="menu">` +
  `<button data-action="play" disabled>${won ? "Jugar de nuevo" : "Reintentar"}</button>` +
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

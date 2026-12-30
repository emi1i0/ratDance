import type { BossType } from "../data/rats";
import { CHARACTERS } from "../data/characters";
import { JOBS, type JobDef, type JobId } from "../data/jobs";
import { PERKS, type PerkId } from "../data/perks";
import { THEMES, type ThemeId } from "../data/themes";
import { WEAPONS } from "../data/weapons";
import type { Run } from "../game/Run";
import type { ArmoryItem } from "../scene/armory";
import type { PerkChoice } from "../systems/PerkSystem";
import { PORTRAIT } from "./portrait";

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
  POSTER_BACK +
  `<div class="poster">` +
  `<h1 aria-label="Pausa">${cutout("Pausa")}</h1>` +
  posterButton("play", "Seguir") +
  posterButton("options", "Opciones") +
  posterButton("menu", "Menú") +
  `<p class="hint">Click en cualquier lado para seguir</p>` +
  `</div>` +
  runTicket(run, "Tu noche", {
    Oleada: `${wave}/${totalWaves}`,
    Vida: `${Math.ceil(run.health)}/${run.maxHealth}`,
    Ratas: run.kills,
    Queso: run.money,
  });

/** El mismo afiche al terminar; `job` es el encargo que se acaba de cumplir. Los botones arrancan deshabilitados: `Game` los habilita después de una pausa corta. */
export const endScreen = (won: boolean, run: Run, wave: number, totalWaves: number, cheese: number, job: JobDef | null): string => {
  const [first, second] = won ? ["Sobre", "viviste"] : ["Te", "bailaron"];
  const seconds = Math.floor(run.survived);
  return (
    POSTER_BACK +
    `<div class="poster">` +
    `<h1 aria-label="${won ? "Sobreviviste" : "Te bailaron"}">${cutout(first)}<br>${cutout(second)}</h1>` +
    posterButton("play", won ? "Otra vez" : "Reintentar", true) +
    posterButton("armory", "Armería", true) +
    posterButton("menu", "Menú", true) +
    `</div>` +
    runTicket(run, won ? "Alta noche" : "Fin de la noche", {
      Oleada: `${wave}/${totalWaves}`,
      Tiempo: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
      Ratas: run.kills,
      Queso: `+${run.money}`,
      "Queso total": cheese,
    }, job && `Encargo cumplido: +${job.reward}${job.unlocks ? `<br>Perk nuevo: ${PERKS[job.unlocks].name}` : ""}`)
  );
};

const POSTER_BACK = `<div class="shapes"><i></i><i></i><i></i></div><div class="big-rat"></div>`;

/** Afiche de pelea. `BossIntro` dibuja las ratas en los canvas: primero tu personaje y después las `cast` de la jefa. */
export const bossScreen = ({ boss }: BossType, cast: number, player: string): string => {
  const portrait = `<canvas width="${PORTRAIT.width}" height="${PORTRAIT.height}"></canvas>`;
  return (
    `<div class="versus">` +
    `<div class="half you"><i></i>${portrait}<h2 aria-label="${player}">${cutout(player)}</h2></div>` +
    `<div class="half boss"><i></i>${portrait.repeat(cast)}<h2 aria-label="${boss.title}">${cutout(boss.title)}</h2><p>${boss.hint}</p></div>` +
    `<div class="vs" aria-hidden="true">${cutout("VS")}</div>` +
    `</div>`
  );
};

/** Papel rasgado con los números, el equipo y los perks de la partida. */
const runTicket = (run: Run, title: string, rows: Record<string, string | number>, prize: string | null = null): string =>
  `<aside class="ticket">` +
  `<h2>${title}</h2>` +
  `<dl>${Object.entries(rows).map(([label, value]) => `<dt>${label}</dt><dd>${value}</dd>`).join("")}</dl>` +
  (prize ? `<p class="prize">${prize}</p>` : "") +
  `<p>${CHARACTERS[run.characterId].name}<br>${run.weapon.name}</p>` +
  `<ul>` +
  (run.perks.active.map(({ id, level }) => `<li><span>${PERKS[id].name}</span>${levelBoxes(id, level)}</li>`).join("") ||
    `<li>Sin perks todavía</li>`) +
  `</ul>` +
  `</aside>`;

const levelBoxes = (id: PerkId, level: number): string =>
  `<b class="level" aria-label="nivel ${level}">${PERKS[id].levels.map((_, i) => `<i${i < level ? ' class="on"' : ""}></i>`).join("")}</b>`;

const posterButton = (action: string, text: string, disabled = false): string =>
  `<button data-action="${action}" aria-label="${text}"${disabled ? " disabled" : ""}>${cutout(text)}</button>`;

/** Cada letra en su propio papelito, como recortada de una revista. El CSS los varía por posición. */
const cutout = (text: string): string =>
  `<span class="cutout" aria-hidden="true">${[...text].map((letter) => (letter === " " ? `<i class="gap"></i>` : `<i>${letter}</i>`)).join("")}</span>`;

/** Tres papeles repartidos como cartas. Igual que en el final, arrancan deshabilitados. */
export const perkScreen = (choices: PerkChoice[], wave: number): string =>
  `<div class="shapes band"><i></i><i></i><i></i></div>` +
  `<h1 class="title" aria-label="Elegí un perk">${cutout("Elegí uno")}</h1>` +
  `<div class="cards">` +
  choices
    .map(({ id, level }) => {
      const { name, levels, flavor } = PERKS[id];
      return (
        `<button data-action="perk" data-perk="${id}" disabled><span class="paper">` +
        `<small>${level === 1 ? "Nuevo" : `Nivel ${level}`}</small>` +
        `<strong>${name}</strong>` +
        `<span>${levels[level - 1].text}</span>` +
        levelBoxes(id, level) +
        `<em>${flavor}</em>` +
        `</span></button>`
      );
    })
    .join("") +
  `</div>` +
  `<p class="controls">Oleada ${wave} limpia</p>`;

/** Afiches para elegir qué suena en la próxima oleada, con el mismo aspecto que los perks. */
export const themeScreen = (choices: ThemeId[], wave: number): string =>
  `<div class="shapes band"><i></i><i></i><i></i></div>` +
  `<h1 class="title" aria-label="¿Qué suena?">${cutout("¿Qué suena?")}</h1>` +
  `<div class="cards">` +
  choices
    .map((id) => {
      const { name, text, flavor, cheese, heal } = THEMES[id];
      return (
        `<button data-action="theme" data-theme="${id}" disabled><span class="paper">` +
        `<small>Queso x${String(cheese).replace(".", ",")}</small>` +
        `<strong>${name}</strong>` +
        `<span>${text}</span>` +
        (heal ? `<span class="prize">Al limpiarla: +${heal} de vida</span>` : "") +
        `<em>${flavor}</em>` +
        `</span></button>`
      );
    })
    .join("") +
  `</div>` +
  `<p class="controls">Sigue la oleada ${wave}</p>`;

/** Armería: el cuartito 3D queda a la vista en el medio. `Armory` completa la ficha, el contador y la frase. */
export const armoryScreen = (step: ArmoryItem["kind"]): string =>
  `<div class="shapes slim"><i></i><i></i><i></i></div>` +
  `<div class="poster">` +
  `<h1 aria-label="${step === "weapon" ? "Fierros" : "¿Quién?"}">${cutout(step === "weapon" ? "Fierros" : "¿Quién?")}</h1>` +
  // Un texto por situación; el CSS muestra el que corresponde a data-mode.
  `<button data-action="pick">` +
  `<span data-for="take">${cutout("Llevar")}</span><span data-for="go">${cutout("A bailar")}</span><span data-for="buy">${cutout("Comprar")}</span>` +
  `</button>` +
  posterButton("talk", "Encargos") +
  posterButton("back", "Volver") +
  `</div>` +
  `<div class="picker"><button data-action="prev" aria-label="Anterior"></button><span></span><button data-action="next" aria-label="Siguiente"></button></div>` +
  `<p class="speech"><span></span><span class="unsaid"></span></p>` +
  `<aside class="ticket"></aside>`;

/** La charla de encargos: Rambo en primer plano y, al costado, lo que dice, el trato y tus respuestas. */
export const chatScreen = (id: JobId | null, active: boolean, pending: number): string => {
  const total = Object.keys(JOBS).length;
  const job = id && JOBS[id];
  const reply = (answer: string, text: string) => `<button data-action="reply" data-reply="${answer}">${text}</button>`;
  const perk = job && job.unlocks && PERKS[job.unlocks];
  return (
    `<div class="chat">` +
    `<p class="speech"><span></span><span class="unsaid"></span></p>` +
    (job
      ? `<div class="deal">` +
        `<h2>${job.name}${active ? `<small>En curso</small>` : ""}</h2>` +
        `<p>${job.ask}</p>` +
        `<p class="pay">Paga ${job.reward} de queso${perk ? ` y el perk <b>${perk.name}</b>` : ""}</p>` +
        (perk ? `<p class="pay">${perk.levels[0].text}</p>` : "") +
        `</div>`
      : "") +
    `<div class="replies">` +
    (job && !active ? reply("accept", "Dale, lo hago") : "") +
    (job ? reply("tip", "¿Algún consejo?") : "") +
    (pending > 1 ? reply("next", "¿Qué más tenés?") : "") +
    `<button data-action="back">Después hablamos</button>` +
    `</div>` +
    `<p class="count">Encargos cumplidos: ${total - pending}/${total}</p>` +
    `</div>`
  );
};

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

import type { Run } from "../game/Run";
import type { PerkId } from "./perks";

// Encargos de la Rata Rambo: uno activo por vez. Se cobra al terminar la partida, aunque pierdas.

export interface JobDef {
  name: string;
  pitch: string; // por qué lo pide la Rata
  ask: string; // qué hay que hacer, exacto
  tip: string; // su consejo
  thanks: string; // lo que dice la próxima vez que pasás, ya cobrado
  short: (run: Run) => string; // cómo va, para el HUD
  done: (run: Run) => boolean;
  reward: number; // queso
  unlocks?: PerkId; // perk que no sale en las cartas hasta cumplirlo
}

export type JobId = "vips" | "clean5" | "hundred" | "conga" | "twins" | "crossbow" | "bouncer" | "noDamage";

const DAMAGE_PERKS: PerkId[] = ["cheddar", "spices", "guestList", "openBar"];
const count = (value: number, goal: number) => `${Math.min(value, goal)}/${goal}`;
/** Sin perks de daño. El que trae el Cocinero no cuenta, salvo que lo subas de nivel. */
const noDamagePerks = (run: Run) =>
  run.perks.active.every(({ id, level }) => !DAMAGE_PERKS.includes(id) || (id === run.gift && level === 1));

export const JOBS: Record<JobId, JobDef> = {
  vips: {
    name: "Caza de doradas",
    pitch: "Las doradas entran gratis, se cruzan la pista y se me ríen en la cara. Estoy podrido.",
    ask: "Matá 3 VIP en una noche",
    tip: "Salen en las oleadas 4, 8, 11 y 14. No muerden: cruzan y se rajan. Seguí la flecha dorada y dale con todo.",
    thanks: "Tres doradas menos. Hoy duermo como un lirón.",
    short: (run) => `VIP: ${count(run.vips, 3)}`,
    done: (run) => run.vips >= 3,
    reward: 100,
  },
  clean5: {
    name: "Sin un rasguño",
    pitch: "La Lanzadora me debe plata y encima se hace la mala. Quiero que la humilles.",
    ask: "Pasá la oleada 5 sin que te muerdan",
    tip: "Cada cuatro segundos se frena, titila y te revolea Corredoras. Barré primero lo que cae y recién después pegale a ella.",
    thanks: "Ni te despeinaste. La Lanzadora no sale de la cama.",
    short: () => "Oleada 5 sin mordidas",
    done: (run) => run.cleanWaves.has(5),
    reward: 150,
  },
  hundred: {
    name: "Cien colas",
    pitch: "Tengo un cliente que junta colas. No le pregunté para qué, y vos tampoco.",
    ask: "Matá 100 ratas en una noche",
    tip: "No hace falta ganar: por la oleada 9 ya las tenés. Aguantá y no dejes escapar ninguna.",
    thanks: "Cien colas, contadas. El cliente lloró de la emoción.",
    short: (run) => `Ratas: ${count(run.kills, 100)}`,
    done: (run) => run.kills >= 100,
    reward: 150,
  },
  conga: {
    name: "Trencito al revés",
    pitch: "La que va adelante se cree la dueña del trencito. Quiero que se dé vuelta y no haya nadie.",
    ask: "Matá una Conga entera, de atrás para adelante",
    tip: "Aparece en la oleada 6. Serpentea, así que las de atrás asoman por los costados. Nada que explote: ni Tostadora ni Levadura.",
    thanks: "Me contaron la cara que puso la de adelante. Impagable.",
    short: () => "Conga de atrás para adelante",
    done: (run) => run.feats.has("conga"),
    reward: 150,
  },
  twins: {
    name: "Hermanitas",
    pitch: "Nacieron juntas, bailan juntas... Que se vayan juntas. Soy un sentimental.",
    ask: "Matá a las dos Gemelas con menos de 5 segundos de diferencia",
    tip: "Algunas noches salen en la oleada 10, de paredes opuestas. Repartí los tiros, dejá a las dos al borde y ahí rematá.",
    thanks: "Las dos a la vez. Casi se me pianta un lagrimón.",
    short: () => "Gemelas en menos de 5 s",
    done: (run) => run.feats.has("twins"),
    reward: 200,
  },
  crossbow: {
    name: "Pulso firme",
    pitch: "Esa Ballesta era de mi abuelo. Todos la agarran para la foto, nadie cerró una noche con ella.",
    ask: "Ganá una noche con la Ballesta",
    tip: "Un tiro, una rata. Si errás, lo pagás. Con Colado, ese mismo tiro se lleva a varias.",
    thanks: "El abuelo estaría orgulloso. Bueno, no. Pero yo sí.",
    short: () => "Ganar con la Ballesta",
    done: (run) => run.won && run.weaponId === "toothpickCrossbow",
    reward: 300,
    unlocks: "mirror",
  },
  bouncer: {
    name: "Noche de Patovica",
    pitch: "Al Patovica lo cargan porque nunca llegó al cierre. Es buen pibe. Haceme quedar bien.",
    ask: "Ganá una noche con el Patovica",
    tip: "El empujón sale solo cuando te muerden y tarda 20 segundos en volver. Es para respirar, no para confiarse.",
    thanks: "Lo vieras al Patovica, anda sacando pecho por todo el boliche.",
    short: () => "Ganar con el Patovica",
    done: (run) => run.won && run.characterId === "bouncer",
    reward: 300,
    unlocks: "openBar",
  },
  noDamage: {
    name: "Pura muñeca",
    pitch: "Hoy cualquiera gana echándole Cheddar a todo. Quiero ver a alguien que sepa bailar.",
    ask: "Ganá sin Cheddar, Especias, Lista de Invitados ni Barra Libre",
    tip: "Hi-Hat, Colado y Paren la Música valen. Si el Cocinero te trae uno prohibido no pasa nada, pero no lo subas.",
    thanks: "Sin una gota de Cheddar. Me saco la vincha.",
    short: (run) => (noDamagePerks(run) ? "Ganar sin perks de daño" : "Sin perks de daño: ya elegiste uno"),
    done: (run) => run.won && noDamagePerks(run),
    reward: 400,
    unlocks: "guestList",
  },
};

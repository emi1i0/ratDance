// Tipos de rata. Todas usan el mismo sprite; cambian tinte, tamaño y stats.
// Valores placeholder hasta que se definan los tipos reales.
// La vida es la de las oleadas 1 a 5; después crece por tramo (TIER_HEALTH en waves.ts).
// No es múltiplo justo del daño base (10) a propósito: la Común muere de un tiro en los dos primeros
// tramos, y en el tercero (11,2) hace falta un nivel de Cheddar o dos de Especias.

import type { AccessoryId } from "../scene/accessories";
import type { GearId } from "./gear";

export interface RatType {
  name: string;
  tint: [r: number, g: number, b: number]; // multiplica el color del sprite (1,1,1 = original)
  size: number; // alto del sprite en unidades de mundo
  health: number; // vida en el primer tramo; cada impacto saca el `damage` del arma
  speed: number; // unidades por segundo
  damagePerSecond: number;
  reward: number; // queso al morir
  boss?: BossCard; // solo jefas: su presentación. Salen por las ratoneras grandes
  leaps?: boolean; // salta desde un estante en vez de salir de una ratonera
  // Cada `every` segundos se frena y tira `count` ratas que caen a `landDistance` del jugador.
  throws?: { type: RatTypeId; count: number; every: number; landDistance: number };
  shy?: boolean; // solo se mueve y muerde mientras no la mirás; se ve translúcida
  flees?: boolean; // no ataca: cruza hasta otra ratonera y se escapa
  conga?: number; // sale una fila de tantas; si muere la primera, las demás se enfurecen
  ceiling?: boolean; // llega caminando por el techo y se descuelga
  // Cada `every` segundos avisa y corta la música `duration` segundos: nadie se mueve, y si disparás
  // antes de que vuelva, todas las demás se enfurecen.
  silences?: { every: number; duration: number };
  // La cubre una fila de `count` ratas que serpentea adelante: mientras quede alguna no recibe daño. Sin fila se
  // frena `alone` segundos y después llama a otra.
  court?: { type: RatTypeId; count: number; alone: number };
  // Salen `count` atadas por la cola, girando a `radius` del nudo. Solo recibe daño la coronada (`wears`); al caer,
  // pasa la corona, se frenan `stumble` segundos y giran más rápido. La última queda suelta y enfurecida.
  // `turn` y `faster` son radianes por segundo: al principio y lo que suma cada caída.
  ring?: { count: number; radius: number; turn: number; faster: number; stumble: number };
  wears?: AccessoryId; // accesorio de adorno, sin maña
  gear?: GearId; // lo que lleva puesto; se lo pone WaveSystem
  twins?: boolean; // salen dos juntas, de paredes opuestas; si muere una, la otra se enfurece
}

/** Afiche con el que se presenta una jefa. */
export interface BossCard {
  title: string;
  hint: string; // cómo pelearle, en una línea
  color: string; // su lado del afiche; que contraste con el tinte
}

export type BossType = RatType & { boss: BossCard };

export const isBoss = (type: RatType): type is BossType => !!type.boss;

export type RatTypeId = "common" | "runner" | "chonk" | "thrower" | "twins" | "shy" | "vip" | "conga" | "bat" | "congaQueen" | "djBoss" | "ratKing";

export const RAT_TYPES: Record<RatTypeId, RatType> = {
  common: { name: "Común", tint: [1, 1, 1], size: 2, health: 8, speed: 3, damagePerSecond: 10, reward: 1 },
  runner: {
    name: "Corredora",
    tint: [1, 0.55, 0.8],
    size: 1.5,
    health: 8,
    speed: 5.5,
    damagePerSecond: 6,
    reward: 2,
    leaps: true,
  },
  chonk: { name: "Gordita", tint: [0.6, 1, 0.45], size: 2.8, health: 34, speed: 1.8, damagePerSecond: 20, reward: 4 },
  shy: {
    name: "Tímida",
    tint: [0.8, 1.05, 1.25],
    size: 1.9,
    health: 16,
    speed: 4.5,
    damagePerSecond: 12,
    reward: 3,
    shy: true,
  },
  vip: { name: "VIP dorada", tint: [1.5, 1.1, 0.25], size: 2, health: 24, speed: 4, damagePerSecond: 0, reward: 25, flees: true },
  conga: { name: "Conga", tint: [1.3, 0.7, 0.25], size: 2, health: 8, speed: 2.8, damagePerSecond: 8, reward: 1, conga: 5 },
  bat: { name: "Murciélaga", tint: [0.5, 0.6, 1.5], size: 2.4, health: 8, speed: 5, damagePerSecond: 10, reward: 2, ceiling: true },
  thrower: {
    name: "Lanzadora",
    tint: [1, 0.35, 0.3],
    size: 6,
    health: 300,
    speed: 1.2,
    damagePerSecond: 40,
    reward: 50,
    boss: { title: "La Lanzadora", hint: "Cuando se frena, te tira corredoras", color: "#2a9df4" },
    throws: { type: "runner", count: 2, every: 4, landDistance: 8 },
  },
  congaQueen: {
    name: "Reina de la Conga",
    tint: [1.4, 0.6, 0.15],
    size: 6,
    health: 260,
    speed: 1.2,
    damagePerSecond: 40,
    reward: 50,
    boss: { title: "La Reina", hint: "Con la conga adelante no le entra nada", color: "#12a89d" },
    court: { type: "conga", count: 6, alone: 4.5 },
    wears: "crown",
  },
  djBoss: {
    name: "DJ",
    tint: [0.25, 1.3, 1.2],
    size: 6,
    health: 420,
    speed: 1.1,
    damagePerSecond: 40,
    reward: 80,
    boss: { title: "La DJ", hint: "Si corta la música, no dispares", color: "#ff2bd6" },
    silences: { every: 5, duration: 2 },
  },
  ratKing: {
    name: "Rey Rata",
    tint: [1.15, 1.15, 1.3],
    size: 3.8,
    health: 70, // cada una
    speed: 1.1,
    damagePerSecond: 35, // toda la ronda junta, o la última
    reward: 15,
    boss: { title: "El Rey Rata", hint: "Pegale a la que lleva la corona", color: "#d3203c" },
    ring: { count: 6, radius: 2.8, turn: 0.8, faster: 0.35, stumble: 1.2 },
    wears: "crown",
  },
  twins: {
    name: "Gemela",
    tint: [0.7, 0.5, 1],
    size: 5,
    health: 220,
    speed: 1.2,
    damagePerSecond: 35,
    reward: 50,
    boss: { title: "Las Gemelas", hint: "Si cae una, la otra se enfurece", color: "#18b85a" },
    twins: true,
  },
};

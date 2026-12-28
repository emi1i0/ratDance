// Tipos de rata. Todas usan el mismo sprite; cambian tinte, tamaño y stats.
// Valores placeholder hasta que se definan los tipos reales.
// La vida no es múltiplo justo del daño base (10) a propósito: las de 8 siguen muriendo de un
// impacto con la penalidad de Salva de Boliche, y la de 34 pasa de 4 a 3 impactos con +15% de daño.

export interface RatType {
  name: string;
  tint: [r: number, g: number, b: number]; // multiplica el color del sprite (1,1,1 = original)
  size: number; // alto del sprite en unidades de mundo
  health: number; // vida; cada impacto saca el `damage` del arma
  speed: number; // unidades por segundo
  damagePerSecond: number;
  reward: number; // queso al morir
  boss?: string; // solo jefas: aviso en el cartel de la oleada. Salen por las ratoneras grandes
  leaps?: boolean; // salta desde un estante en vez de salir de una ratonera
  // Cada `every` segundos se frena y tira `count` ratas que caen a `landDistance` del jugador.
  throws?: { type: RatTypeId; count: number; every: number; landDistance: number };
  twins?: boolean; // salen dos juntas, de paredes opuestas; si muere una, la otra se enfurece
}

export type RatTypeId = "common" | "runner" | "chonk" | "thrower" | "twins";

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
  thrower: {
    name: "Lanzadora",
    tint: [1, 0.35, 0.3],
    size: 6,
    health: 300,
    speed: 1.2,
    damagePerSecond: 40,
    reward: 50,
    boss: "Viene la lanzadora",
    throws: { type: "runner", count: 2, every: 4, landDistance: 8 },
  },
  twins: {
    name: "Gemela",
    tint: [0.7, 0.5, 1],
    size: 5,
    health: 260,
    speed: 1.2,
    damagePerSecond: 35,
    reward: 50,
    boss: "Vienen las gemelas",
    twins: true,
  },
};

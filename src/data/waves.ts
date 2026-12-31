import type { RatTypeId } from "./rats";

// Composición de cada oleada. Las ratas de una oleada salen mezcladas al azar.
// 15 oleadas, con jefa en la 5, la 10 y la 15. Cada rata nueva se presenta en su propia oleada.

export interface WaveDef {
  rats: Partial<Record<RatTypeId, number>>; // tipo → cantidad (twins: 1 son las dos; conga: 1 es la fila entera)
  spawnInterval: number; // segundos entre ratas
  bosses?: RatTypeId[]; // sale una de estas, al azar
  notice?: string; // se lee en el cartel; las jefas tienen su propia presentación
}

// Cada cuántas oleadas se elige un perk. Con 3 salen 4 por partida: tras la 3, 6, 9 y 12.
export const PERK_EVERY = 3;
export const PERK_CHOICES = 3; // cartas para elegir

// Por cuánto se multiplica la vida de las ratas en cada tramo de oleadas (1 a 5, 6 a 10, 11 a 15).
// Las jefas no crecen: su vida ya está pensada para la oleada en la que salen. Por eso se sortean por puesto.
export const WAVES_PER_TIER = 5;
export const TIER_HEALTH = [1, 1.2, 1.4];

export const WAVES: WaveDef[] = [
  { rats: { common: 6 }, spawnInterval: 1.4 },
  { rats: { common: 8, runner: 2 }, spawnInterval: 1.3, notice: "Corredoras: saltan de los estantes" },
  { rats: { common: 7, shy: 3 }, spawnInterval: 1.3, notice: "Tímidas: avanzan si no las mirás" },
  { rats: { common: 8, runner: 3, chonk: 2, vip: 1 }, spawnInterval: 1.2, notice: "Hay una VIP: que no se escape" },
  { rats: { common: 8 }, bosses: ["thrower", "congaQueen"], spawnInterval: 1.2 },
  { rats: { common: 6, runner: 2, conga: 1 }, spawnInterval: 1.1, notice: "Conga: no mates a la primera" },
  { rats: { common: 6, runner: 4, chonk: 2, shy: 3 }, spawnInterval: 1, notice: "Ratas con facha: traen mañas y pagan doble" },
  { rats: { common: 6, bat: 4, chonk: 2, vip: 1 }, spawnInterval: 1, notice: "Murciélagas: mirá el techo" },
  { rats: { common: 7, runner: 4, bat: 3, conga: 1 }, spawnInterval: 0.9 },
  { rats: { common: 5, runner: 2, chonk: 1 }, bosses: ["twins", "djBoss"], spawnInterval: 1.1 },
  { rats: { common: 7, shy: 4, chonk: 3, vip: 1 }, spawnInterval: 0.8, notice: "Ahora las ratas aguantan más" },
  { rats: { common: 8, runner: 4, conga: 2 }, spawnInterval: 0.9 },
  { rats: { common: 8, bat: 5, chonk: 4, shy: 3 }, spawnInterval: 0.75 },
  { rats: { common: 9, runner: 6, chonk: 4, conga: 1, bat: 3, vip: 1 }, spawnInterval: 0.7 },
  { rats: { common: 10, runner: 4, conga: 1, bat: 3 }, bosses: ["ratKing"], spawnInterval: 0.9 },
];

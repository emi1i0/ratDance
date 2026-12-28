import type { RatTypeId } from "./rats";

// Composición de cada oleada. Las ratas de una oleada salen mezcladas al azar.
// 15 oleadas, con jefa en la 5, la 10 y la 15. Cada rata nueva se presenta en su propia oleada.

export interface WaveDef {
  rats: Partial<Record<RatTypeId, number>>; // tipo → cantidad (twins: 1 son las dos; conga: 1 es la fila entera)
  spawnInterval: number; // segundos entre ratas
  notice?: string; // se lee en el cartel; las jefas ya traen el suyo
}

// Cada cuántas oleadas se elige un perk. Con 3 salen 4 por partida: tras la 3, 6, 9 y 12.
export const PERK_EVERY = 3;
export const PERK_CHOICES = 3; // cartas para elegir

export const WAVES: WaveDef[] = [
  { rats: { common: 6 }, spawnInterval: 1.4 },
  { rats: { common: 8, runner: 2 }, spawnInterval: 1.3, notice: "Corredoras: saltan de los estantes" },
  { rats: { common: 7, shy: 3 }, spawnInterval: 1.3, notice: "Tímidas: avanzan si no las mirás" },
  { rats: { common: 8, runner: 3, chonk: 2, vip: 1 }, spawnInterval: 1.2, notice: "Hay una VIP: que no se escape" },
  { rats: { thrower: 1, common: 8 }, spawnInterval: 1.2 },
  { rats: { common: 8, runner: 3, conga: 1 }, spawnInterval: 1.1, notice: "Conga: no mates a la primera" },
  { rats: { common: 8, runner: 5, chonk: 3, shy: 3 }, spawnInterval: 1 },
  { rats: { common: 8, bat: 4, chonk: 2, vip: 1 }, spawnInterval: 1, notice: "Murciélagas: mirá el techo" },
  { rats: { common: 10, runner: 6, bat: 3, conga: 1 }, spawnInterval: 0.9 },
  { rats: { twins: 1, common: 7, runner: 3, chonk: 1 }, spawnInterval: 1.1 },
  { rats: { common: 10, shy: 5, chonk: 4, vip: 1 }, spawnInterval: 0.8 },
  { rats: { common: 10, runner: 5, conga: 2 }, spawnInterval: 0.9 },
  { rats: { common: 10, bat: 6, chonk: 5, shy: 3 }, spawnInterval: 0.75 },
  { rats: { common: 12, runner: 8, chonk: 4, conga: 1, bat: 4, vip: 1 }, spawnInterval: 0.7 },
  { rats: { djBoss: 1, common: 12, runner: 4, conga: 1, bat: 3 }, spawnInterval: 0.9 },
];

import { RAT_TYPES, type RatTypeId } from "../data/rats";
import { TIER_HEALTH, WAVES, WAVES_PER_TIER } from "../data/waves";
import { shuffle } from "../shuffle";
import type { RatSystem } from "./RatSystem";

const CLEAR_DELAY = 1; // segundos entre la última muerte y el aviso de oleada limpia

export const TOTAL_WAVES = WAVES.length;

export class WaveSystem {
  wave = 0; // 1-based; 0 = todavía no arrancó
  private queue: RatTypeId[] = []; // ratas que faltan salir en esta oleada
  private spawnTimer = 0;
  private clearTimer = CLEAR_DELAY;

  constructor(
    private rats: RatSystem,
    private onWaveStart: (wave: number, notice?: string) => void,
    /** Oleada limpia (salvo la última): no sigue hasta que se llame a `next`. */
    private onWaveCleared: () => void,
    private onAllCleared: () => void,
  ) {}

  update(dt: number): void {
    if (this.queue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.rats.spawn(RAT_TYPES[this.queue.pop()!]);
        this.spawnTimer = WAVES[this.wave - 1].spawnInterval;
      }
    } else if (this.rats.rats.length === 0) {
      if (this.wave >= TOTAL_WAVES) return this.onAllCleared();
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) this.onWaveCleared();
    }
  }

  /** Arranca la partida desde la oleada 1 (muestra su cartel). */
  start(): void {
    this.clear();
    this.startWave(1);
  }

  /** Arranca la oleada siguiente. */
  next(): void {
    this.startWave(this.wave + 1);
  }

  /** Deja todo en cero sin arrancar nada (para volver al menú). */
  clear(): void {
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
  }

  private startWave(wave: number): void {
    this.wave = wave;
    const def = WAVES[wave - 1];
    this.rats.healthScale = TIER_HEALTH[Math.floor((wave - 1) / WAVES_PER_TIER)];
    this.queue = [];
    for (const [id, count] of Object.entries(def.rats) as [RatTypeId, number][]) {
      for (let i = 0; i < count; i++) this.queue.push(id);
    }
    shuffle(this.queue);
    this.spawnTimer = 0;
    this.clearTimer = CLEAR_DELAY;
    this.onWaveStart(wave, def.notice ?? this.queue.map((id) => RAT_TYPES[id].boss).find(Boolean));
  }
}

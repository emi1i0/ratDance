import { GEAR, GEAR_REWARD, gearShare, type GearId } from "../data/gear";
import { type BossType, isBoss, RAT_TYPES, type RatType, type RatTypeId } from "../data/rats";
import type { ThemeDef } from "../data/themes";
import { TIER_HEALTH, WAVES, WAVES_PER_TIER, type WaveDef } from "../data/waves";
import { shuffle } from "../shuffle";
import { PerkSystem } from "./PerkSystem";
import type { RatSystem } from "./RatSystem";

const CLEAR_DELAY = 1; // segundos entre la última muerte y el aviso de oleada limpia

export const TOTAL_WAVES = WAVES.length;

export class WaveSystem {
  wave = 0; // 1-based; 0 = todavía no arrancó
  perks = new PerkSystem(); // los de la partida: algunos cambian lo que sale
  private gearLeft = 0; // cuántas con facha faltan salir
  private theme: ThemeDef | null = null; // tema de esta oleada
  private boss?: BossType; // la de esta oleada
  private spawnInterval = 0;
  private queue: RatTypeId[] = []; // ratas que faltan salir en esta oleada
  private spawnTimer = 0;
  private clearTimer = CLEAR_DELAY;

  constructor(
    private rats: RatSystem,
    private onWaveStart: (wave: number, notice?: string, boss?: BossType) => void,
    /** Oleada limpia (salvo la última): no sigue hasta que se llame a `next`. */
    private onWaveCleared: () => void,
    private onAllCleared: () => void,
  ) {}

  update(dt: number): void {
    if (this.queue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const id = this.takeNext();
        const type = RAT_TYPES[id];
        const { size = 1, speed = 1 } = this.theme ?? {};
        this.rats.spawn(dress({ ...type, size: type.size * size, speed: type.speed * speed }, this.pickGear(id)));
        this.spawnTimer = this.spawnInterval;
      }
    } else if (this.rats.rats.length === 0) {
      if (this.wave >= TOTAL_WAVES) return this.onAllCleared();
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) this.onWaveCleared();
    }
  }

  /** Arranca la partida (muestra el cartel). Solo la sala de pruebas la empieza en otra oleada o con un tema. */
  start(perks: PerkSystem, wave = 1, theme: ThemeDef | null = null): void {
    this.clear();
    this.perks = perks;
    this.theme = theme;
    this.startWave(wave);
  }

  /** No sale ninguna más en esta oleada. Solo para la sala de pruebas. */
  skipRest(): void {
    this.queue = [];
  }

  /** Arranca la oleada siguiente, con un tema si se eligió alguno. */
  next(theme: ThemeDef | null = null): void {
    this.theme = theme;
    this.startWave(this.wave + 1);
  }

  /** Deja todo en cero sin arrancar nada (para volver al menú). */
  clear(): void {
    this.wave = 0;
    this.theme = null;
    this.rats.dark = false;
    this.queue = [];
    this.spawnTimer = 0;
  }

  /** Saca la próxima de la cola. Una tímida nunca entra sin compañía: deja pasar antes a otra. */
  private takeNext(): RatTypeId {
    const accompanied = this.rats.rats.some((rat) => !rat.type.shy);
    // Se saca del final: la que cede el turno tiene que ser la más próxima a salir.
    const other = this.queue.map((id) => !RAT_TYPES[id].shy).lastIndexOf(true);
    if (accompanied || other < 0) return this.queue.pop()!;
    return this.queue.splice(other, 1)[0];
  }

  /** Sortea si la que sale lleva algo, de modo que al terminar la oleada hayan salido exactamente `gearLeft`. */
  private pickGear(id: RatTypeId): GearId | undefined {
    if (!canWear(id) || Math.random() * (this.queue.filter(canWear).length + 1) >= this.gearLeft) return undefined;
    this.gearLeft--;
    const options: GearId[] = ["shades", "rambo", "chefHat"];
    // Los auriculares solo hacen algo si se puede cortar la música.
    if (this.boss?.silences || this.perks.total("freezeEvery") > 0) options.push("headphones");
    return options[Math.floor(Math.random() * options.length)];
  }

  private startWave(wave: number): void {
    this.wave = wave;
    const def = WAVES[wave - 1];
    this.rats.healthScale = TIER_HEALTH[Math.floor((wave - 1) / WAVES_PER_TIER)];
    this.rats.dark = this.theme?.dark ?? false;
    const rats = this.theme?.rats?.(headCount(def)) ?? def.rats;
    // Con menos ratas (o filas enteras) salen más espaciadas: la oleada dura lo mismo.
    this.spawnInterval = (def.spawnInterval * entries(def.rats)) / entries(rats);
    this.queue = [];
    for (const [id, count] of Object.entries(rats) as [RatTypeId, number][]) {
      for (let i = 0; i < count; i++) this.queue.push(id);
    }
    const boss = def.bosses?.[Math.floor(Math.random() * def.bosses.length)];
    if (boss) this.queue.push(boss);
    this.boss = this.queue.map((id) => RAT_TYPES[id]).find(isBoss);
    for (let i = 0; i < this.perks.total("extraVips"); i++) this.queue.push("vip");
    shuffle(this.queue);
    this.queue = shyInTheMiddle(this.queue);
    this.gearLeft = Math.round(this.queue.filter(canWear).length * gearShare(wave));
    this.spawnTimer = 0;
    this.clearTimer = CLEAR_DELAY;
    this.onWaveStart(wave, this.theme?.name ?? def.notice, this.boss);
  }
}

/** Le pone un accesorio a un tipo de rata, con su maña y su queso. */
export const dress = (type: RatType, gear?: GearId): RatType => ({
  ...type,
  speed: type.speed * ((gear && GEAR[gear].speed) ?? 1),
  reward: type.reward * (gear ? GEAR_REWARD : 1),
  gear,
});

/** Las que pueden salir con facha: las comunes de a pie. */
const canWear = (id: RatTypeId) => id === "common" || id === "runner" || id === "chonk";

/** Cuántas veces sale algo por una puerta (una conga entera es una). */
const entries = (rats: WaveDef["rats"]) => Object.values(rats).reduce((sum, count) => sum + count, 0);

/** Cuántas ratas trae una oleada, contando a todas las de cada conga. */
const headCount = ({ rats }: WaveDef) =>
  (Object.entries(rats) as [RatTypeId, number][]).reduce((sum, [id, count]) => sum + count * (RAT_TYPES[id].conga ?? 1), 0);

/** Las tímidas solas son un blanco quieto: salen con otras ya en la sala y otras por venir. */
function shyInTheMiddle(queue: RatTypeId[]): RatTypeId[] {
  const result = queue.filter((id) => !RAT_TYPES[id].shy);
  const others = result.length;
  for (let i = others; i < queue.length; i++) {
    result.splice(Math.round(others * (0.3 + Math.random() * 0.4)), 0, "shy");
  }
  return result;
}

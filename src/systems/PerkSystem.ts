import { PERKS, type PerkId, type PerkModifiers } from "../data/perks";
import type { WeaponDef } from "../data/weapons";
import { shuffle } from "../shuffle";

export interface PerkChoice {
  id: PerkId;
  level: number; // nivel que se obtiene al elegirlo (1-based)
}

/** Perks activos de la partida. No modifica los datos base: calcula stats nuevos a partir de ellos. */
export class PerkSystem {
  private levels = new Map<PerkId, number>();

  /** Hasta `count` perks distintos al azar, sin los que ya están al máximo. */
  roll(count: number): PerkChoice[] {
    const available = (Object.keys(PERKS) as PerkId[])
      .map((id) => ({ id, level: (this.levels.get(id) ?? 0) + 1 }))
      .filter(({ id, level }) => level <= PERKS[id].levels.length);
    shuffle(available);
    return available.slice(0, count);
  }

  /** Suma un nivel del perk. */
  take(id: PerkId): void {
    this.levels.set(id, (this.levels.get(id) ?? 0) + 1);
  }

  clear(): void {
    this.levels.clear();
  }

  /** Total de un modificador entre todos los perks activos. */
  total(key: keyof PerkModifiers): number {
    let sum = 0;
    for (const [id, level] of this.levels) sum += PERKS[id].levels[level - 1].mods[key] ?? 0;
    return sum;
  }

  /** Stats del arma con los perks aplicados. */
  applyToWeapon(base: WeaponDef): WeaponDef {
    return {
      ...base,
      damage: base.damage * (1 + this.total("damage")),
      fireRate: base.fireRate * (1 + this.total("fireRate")),
      projectileSpeed: base.projectileSpeed * (1 + this.total("projectileSpeed")),
      projectiles: base.projectiles + this.total("projectiles"),
    };
  }
}

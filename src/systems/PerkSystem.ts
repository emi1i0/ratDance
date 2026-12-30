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

  /** `locked`: los que todavía no se desbloquearon; no se ofrecen. */
  constructor(private locked: readonly PerkId[] = []) {}

  /** Los que se pueden ofrecer: sin los que ya están al máximo ni los que no le sirven al arma. */
  available(weapon: WeaponDef): PerkChoice[] {
    const projectiles = weapon.projectiles + (weapon.extraProjectiles ?? 0);
    return (Object.keys(PERKS) as PerkId[])
      .map((id) => ({ id, level: (this.levels.get(id) ?? 0) + 1 }))
      .filter(({ id, level }) => {
        const { levels, needsFan, singleShot, directHit, noSplash } = PERKS[id];
        if (this.locked.includes(id)) return false;
        if (noSplash && weapon.splash) return false;
        if (directHit && (weapon.splash || weapon.returns)) return false;
        return level <= levels.length && (projectiles > 1 || !needsFan) && (weapon.projectiles === 1 || !singleShot);
      });
  }

  /** Hasta `count` perks distintos al azar. */
  roll(count: number, weapon: WeaponDef): PerkChoice[] {
    const choices = this.available(weapon);
    shuffle(choices);
    return choices.slice(0, count);
  }

  /** Suma un nivel del perk. */
  take(id: PerkId): void {
    this.levels.set(id, (this.levels.get(id) ?? 0) + 1);
  }

  /** Deja un perk en un nivel exacto; 0 lo saca. Solo para la sala de pruebas. */
  set(id: PerkId, level: number): void {
    if (level > 0) this.levels.set(id, level);
    else this.levels.delete(id);
  }

  /** Los que ya tenés, en el orden en que los elegiste. */
  get active(): PerkChoice[] {
    return [...this.levels].map(([id, level]) => ({ id, level }));
  }

  /** Total de un modificador entre todos los perks activos. */
  total(key: keyof PerkModifiers): number {
    let sum = 0;
    for (const [id, level] of this.levels) sum += PERKS[id].levels[level - 1].mods[key] ?? 0;
    return sum;
  }

  /** Stats del arma con los perks aplicados. */
  applyToWeapon(base: WeaponDef): WeaponDef {
    const damage = base.damage * (1 + this.total("damage"));
    return {
      ...base,
      damage,
      fireRate: base.fireRate * (1 + this.total("fireRate")),
      projectileSpeed: base.projectileSpeed * (1 + this.total("projectileSpeed")),
      spread: base.spread * (1 + this.total("spread")),
      extraProjectiles: this.total("projectiles"),
      extraDamage: damage * this.total("extraDamage"),
      critChance: this.total("critChance"),
      backEvery: this.total("backEvery"),
      pierce: this.total("pierce"),
      deathBlast: this.total("blastDamage") > 0 ? { damage: this.total("blastDamage"), radius: this.total("blastRadius") } : undefined,
    };
  }
}

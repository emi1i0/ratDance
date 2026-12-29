import { CHARACTERS, type CharacterId } from "../data/characters";
import type { PerkId } from "../data/perks";
import type { RatType } from "../data/rats";
import { WEAPONS, type WeaponDef, type WeaponId } from "../data/weapons";
import { PerkSystem } from "../systems/PerkSystem";

const LOW_HEALTH = 0.5; // fracción de la vida máxima desde la que vale Último Tema

/**
 * Las reglas de una partida: vida, queso, perks y stats del arma. Sin gráficos ni pantallas, así
 * las comparten el juego (`Game`) y el simulador de balance (`tools/sim`).
 */
export class Run {
  health: number;
  survived = 0; // segundos
  kills = 0;
  private vips = 0; // doradas muertas
  money = 0; // queso ganado en esta partida
  readonly perks = new PerkSystem();

  constructor(private weaponId: WeaponId, readonly characterId: CharacterId) {
    this.health = this.maxHealth;
  }

  get maxHealth(): number {
    return CHARACTERS[this.characterId].maxHealth + this.perks.total("maxHealth");
  }

  /** Stats del arma con la cadencia del personaje y los perks aplicados. */
  get weapon(): WeaponDef {
    const weapon = WEAPONS[this.weaponId];
    const lastStand = this.health < this.maxHealth * LOW_HEALTH ? this.perks.total("lastStand") : 0;
    const fireRate = weapon.fireRate * CHARACTERS[this.characterId].fireRate * (1 + lastStand);
    return this.perks.applyToWeapon({ ...weapon, fireRate, damage: weapon.damage * (1 + this.vips * this.perks.total("vipDamage")) });
  }

  /** Devuelve true si con esta muerte toca congelar a las demás (Paren la Música). */
  ratKilled(type: RatType): boolean {
    this.kills++;
    this.money += type.reward;
    if (Math.random() < this.perks.total("healChance")) {
      this.health = Math.min(this.maxHealth + this.perks.total("overheal"), this.health + this.perks.total("healAmount"));
    }
    if (type.flees) this.vips++;
    const freezeEvery = this.perks.total("freezeEvery");
    return freezeEvery > 0 && this.kills % freezeEvery === 0;
  }

  takePerk(id: PerkId): void {
    const previousMax = this.maxHealth;
    this.perks.take(id);
    this.health = Math.max(1, this.health + this.maxHealth - previousMax); // la vida máxima nueva viene llena
  }
}

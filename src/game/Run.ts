import { CHARACTERS, type CharacterId } from "../data/characters";
import type { PerkId } from "../data/perks";
import type { RatType } from "../data/rats";
import { WEAPONS, type WeaponDef, type WeaponId } from "../data/weapons";
import { PerkSystem } from "../systems/PerkSystem";

/**
 * Las reglas de una partida: vida, queso, perks y stats del arma. Sin gráficos ni pantallas, así
 * las comparten el juego (`Game`) y el simulador de balance (`tools/sim`).
 */
export class Run {
  health: number;
  survived = 0; // segundos
  kills = 0;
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
    return this.perks.applyToWeapon({ ...weapon, fireRate: weapon.fireRate * CHARACTERS[this.characterId].fireRate });
  }

  ratKilled(type: RatType): void {
    this.kills++;
    this.money += type.reward;
    if (Math.random() < this.perks.total("healChance")) {
      this.health = Math.min(this.maxHealth + this.perks.total("overheal"), this.health + this.perks.total("healAmount"));
    }
  }

  takePerk(id: PerkId): void {
    const previousMax = this.maxHealth;
    this.perks.take(id);
    this.health += this.maxHealth - previousMax; // la vida máxima nueva viene llena
  }
}

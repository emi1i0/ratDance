import { CHARACTERS, type CharacterId, type Shove } from "../data/characters";
import type { PerkId } from "../data/perks";
import type { RatType } from "../data/rats";
import type { Feat } from "../systems/RatSystem";
import { THEMES, type ThemeDef, type ThemeId } from "../data/themes";
import { WEAPONS, type WeaponDef, type WeaponId } from "../data/weapons";
import { shuffle } from "../shuffle";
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
  vips = 0; // doradas muertas
  won = false;
  gift: PerkId | null = null; // el que trajo el Cocinero
  readonly feats = new Set<Feat>(); // hazañas de la partida, para los encargos
  readonly cleanWaves = new Set<number>(); // oleadas pasadas sin mordidas
  private bitten = false; // en esta oleada
  private streak = 0; // muertes desde la última mordida
  private shoveAt = 0; // en qué segundo de la partida vuelve a estar listo el empujón
  money = 0; // queso ganado en esta partida
  private theme: ThemeDef | null = null;
  private moneyBefore = 0; // queso al empezar el tema
  private played = new Set<ThemeId>();
  readonly perks: PerkSystem;

  constructor(readonly weaponId: WeaponId, readonly characterId: CharacterId, lockedPerks: readonly PerkId[] = []) {
    this.perks = new PerkSystem(lockedPerks);
    if (CHARACTERS[characterId].startingPerk) {
      // Barra Libre no: que el regalo no te saque vida.
      const gift = this.perks.roll(Infinity, this.weapon).find(({ id }) => id !== "openBar");
      if (gift) {
        this.gift = gift.id;
        this.perks.take(gift.id);
      }
    }
    this.health = this.maxHealth;
  }

  get maxHealth(): number {
    return CHARACTERS[this.characterId].maxHealth + this.perks.total("maxHealth");
  }

  /** Stats del arma con la cadencia del personaje y los perks aplicados. */
  get weapon(): WeaponDef {
    const weapon = WEAPONS[this.weaponId];
    const lastStand = this.health < this.maxHealth * LOW_HEALTH ? this.perks.total("lastStand") : 0;
    const fireRate = weapon.fireRate * CHARACTERS[this.characterId].fireRate * (1 + lastStand) * (1 + this.streakBonus);
    return this.perks.applyToWeapon({ ...weapon, fireRate, damage: weapon.damage * (1 + this.vips * this.perks.total("vipDamage")) });
  }

  private get streakBonus(): number {
    const { streak } = CHARACTERS[this.characterId];
    return streak ? Math.min(streak.max, this.streak * streak.perKill) : 0;
  }

  /** Estado de la pasiva para el HUD; vacío si el personaje no tiene nada que mostrar. */
  get passive(): string {
    const { shove, streak } = CHARACTERS[this.characterId];
    const wait = Math.ceil(this.shoveAt - this.survived);
    if (shove) return wait > 0 ? `Empujón: ${wait} s` : "Empujón listo";
    return streak ? `Racha +${Math.round(this.streakBonus * 100)}%` : "";
  }

  /** Aplica una mordida. Devuelve el empujón si el personaje lo tiene listo. */
  hurt(damage: number): Shove | null {
    this.health -= damage;
    this.streak = 0;
    this.bitten = true;
    const { shove } = CHARACTERS[this.characterId];
    return shove && this.survived >= this.shoveAt ? shove : null;
  }

  /** El empujón le pegó a alguna: arranca la recarga. */
  shoved({ cooldown }: Shove): void {
    this.shoveAt = this.survived + cooldown;
  }

  /** Devuelve true si con esta muerte toca congelar a las demás (Paren la Música). */
  ratKilled(type: RatType, feat?: Feat): boolean {
    if (feat) this.feats.add(feat);
    this.kills++;
    this.streak++;
    this.money += type.reward;
    if (Math.random() < this.perks.total("healChance")) {
      this.health = Math.min(this.maxHealth + this.perks.total("overheal"), this.health + this.perks.total("healAmount"));
    }
    if (type.flees) this.vips++;
    const freezeEvery = this.perks.total("freezeEvery");
    return freezeEvery > 0 && this.kills % freezeEvery === 0;
  }

  /** Dos temas al azar, uno tranquilo y uno bravo. No repite los ya jugados mientras queden otros. */
  rollThemes(): ThemeId[] {
    return [false, true].map((hard) => {
      const all = (Object.keys(THEMES) as ThemeId[]).filter((id) => THEMES[id].hard === hard);
      const fresh = all.filter((id) => !this.played.has(id));
      const options = fresh.length ? fresh : all;
      shuffle(options);
      return options[0];
    });
  }

  playTheme(id: ThemeId): ThemeDef {
    this.played.add(id);
    this.theme = THEMES[id];
    this.moneyBefore = this.money;
    return this.theme;
  }

  waveCleared(wave: number): void {
    if (!this.bitten) this.cleanWaves.add(wave);
    this.bitten = false;
    this.collectTheme();
  }

  /** Paga el tema, si había. La vida no pasa del máximo ni baja la reserva de Bajón. */
  private collectTheme(): void {
    if (!this.theme) return;
    this.money += Math.round((this.money - this.moneyBefore) * (this.theme.cheese - 1));
    this.health = Math.max(this.health, Math.min(this.maxHealth, this.health + this.theme.heal));
    this.theme = null;
  }

  takePerk(id: PerkId): void {
    const previousMax = this.maxHealth;
    this.perks.take(id);
    this.health = Math.max(1, this.health + this.maxHealth - previousMax); // la vida máxima nueva viene llena
  }
}

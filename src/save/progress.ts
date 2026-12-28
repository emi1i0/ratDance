import { CHARACTERS, DEFAULT_CHARACTER, type CharacterId } from "../data/characters";
import { DEFAULT_WEAPON, WEAPONS, type WeaponId } from "../data/weapons";

const STORAGE_KEY = "ratdance.save.v1";

/** Lo que persiste entre partidas: queso, desbloqueos y lo elegido. Se guarda con cada cambio. */
export class Progress {
  cheese = 0;
  weapon: WeaponId = DEFAULT_WEAPON;
  character: CharacterId = DEFAULT_CHARACTER;
  private weapons = new Set<WeaponId>([DEFAULT_WEAPON]);
  private characters = new Set<CharacterId>([DEFAULT_CHARACTER]);

  constructor() {
    this.load();
  }

  earn(amount: number): void {
    this.cheese += amount;
    this.save();
  }

  ownsWeapon(id: WeaponId): boolean {
    return this.weapons.has(id);
  }

  ownsCharacter(id: CharacterId): boolean {
    return this.characters.has(id);
  }

  /** Elige un arma; si no está desbloqueada, la compra (si alcanza el queso). */
  pickWeapon(id: WeaponId): void {
    if (!this.unlock(this.weapons, id, WEAPONS[id].price)) return;
    this.weapon = id;
    this.save();
  }

  /** Igual que `pickWeapon`, para personajes. */
  pickCharacter(id: CharacterId): void {
    if (!this.unlock(this.characters, id, CHARACTERS[id].price)) return;
    this.character = id;
    this.save();
  }

  private unlock<T>(owned: Set<T>, id: T, price: number): boolean {
    if (owned.has(id)) return true;
    if (this.cheese < price) return false;
    this.cheese -= price;
    owned.add(id);
    return true;
  }

  /** Lee lo guardado e ignora lo que no sea válido (JSON roto, ids que ya no existen). */
  private load(): void {
    let saved: Record<string, unknown>;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") ?? {};
    } catch {
      return; // sin storage o JSON roto: progreso de cero
    }
    const cheese = Number(saved.cheese);
    if (Number.isFinite(cheese) && cheese > 0) this.cheese = Math.floor(cheese);
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      if (Array.isArray(saved.weapons) && saved.weapons.includes(id)) this.weapons.add(id);
      if (saved.weapon === id && this.weapons.has(id)) this.weapon = id;
    }
    for (const id of Object.keys(CHARACTERS) as CharacterId[]) {
      if (Array.isArray(saved.characters) && saved.characters.includes(id)) this.characters.add(id);
      if (saved.character === id && this.characters.has(id)) this.character = id;
    }
  }

  private save(): void {
    const { cheese, weapon, character } = this;
    const data = { cheese, weapon, character, weapons: [...this.weapons], characters: [...this.characters] };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Sin storage: el progreso vale solo para esta sesión.
    }
  }
}

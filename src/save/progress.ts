import { CHARACTERS, DEFAULT_CHARACTER, type CharacterId } from "../data/characters";
import { JOBS, type JobDef, type JobId } from "../data/jobs";
import type { PerkId } from "../data/perks";
import { priceOf } from "../data/shop";
import { DEFAULT_WEAPON, WEAPONS, type WeaponId } from "../data/weapons";

const STORAGE_KEY = "ratdance.save.v1";
const JOB_IDS = Object.keys(JOBS) as JobId[];

/** Lo que persiste entre partidas: queso, desbloqueos, encargos y lo elegido. Se guarda con cada cambio. */
export class Progress {
  cheese = 0;
  weapon: WeaponId = DEFAULT_WEAPON;
  character: CharacterId = DEFAULT_CHARACTER;
  private weapons = new Set<WeaponId>([DEFAULT_WEAPON]);
  private jobsDone = new Set<JobId>();
  jobId: JobId | null = JOB_IDS[0]; // el encargo en curso; null si no quedan
  justPaid: JobId | null = null; // el último cobrado, hasta que la Rata lo comente
  private characters = new Set<CharacterId>([DEFAULT_CHARACTER]);

  /** `persist` en false: lee lo guardado pero no lo cambia (sala de pruebas). */
  constructor(private persist = true) {
    this.load();
  }

  earn(amount: number): void {
    this.cheese += amount;
    this.save();
  }

  /** Lo que cuesta 0 cuenta como propio, sin guardarlo como comprado. */
  ownsWeapon(id: WeaponId): boolean {
    return this.weapons.has(id) || priceOf(WEAPONS[id]) === 0;
  }

  ownsCharacter(id: CharacterId): boolean {
    return this.characters.has(id) || priceOf(CHARACTERS[id]) === 0;
  }

  /** Elige un arma; si no está desbloqueada, la compra (si alcanza el queso). */
  pickWeapon(id: WeaponId): void {
    if (!this.ownsWeapon(id) && !this.buy(this.weapons, id, priceOf(WEAPONS[id]))) return;
    this.weapon = id;
    this.save();
  }

  /** Igual que `pickWeapon`, para personajes. */
  pickCharacter(id: CharacterId): void {
    if (!this.ownsCharacter(id) && !this.buy(this.characters, id, priceOf(CHARACTERS[id]))) return;
    this.character = id;
    this.save();
  }

  get job(): JobDef | null {
    return this.jobId && JOBS[this.jobId];
  }

  get pendingJobs(): JobId[] {
    return JOB_IDS.filter((id) => !this.jobsDone.has(id));
  }

  /** Acepta un encargo; reemplaza al que estaba en curso. */
  takeJob(id: JobId): void {
    this.jobId = id;
    this.save();
  }

  /** Paga el encargo activo. Queda en curso el primero de los que faltan, por si no pasás a hablar. */
  completeJob(): void {
    if (!this.jobId) return;
    this.cheese += JOBS[this.jobId].reward;
    this.jobsDone.add(this.jobId);
    this.justPaid = this.jobId;
    this.jobId = this.pendingJobs[0] ?? null;
    this.save();
  }

  /** Perks que todavía no se ganaron con un encargo. */
  get lockedPerks(): PerkId[] {
    return this.pendingJobs.flatMap((id) => JOBS[id].unlocks ?? []);
  }

  private buy<T>(owned: Set<T>, id: T, price: number): boolean {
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
    for (const id of JOB_IDS) if (Array.isArray(saved.jobsDone) && saved.jobsDone.includes(id)) this.jobsDone.add(id);
    this.jobId = this.pendingJobs.find((id) => id === saved.job) ?? this.pendingJobs[0] ?? null;
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      if (Array.isArray(saved.weapons) && saved.weapons.includes(id)) this.weapons.add(id);
      if (saved.weapon === id && this.ownsWeapon(id)) this.weapon = id;
    }
    for (const id of Object.keys(CHARACTERS) as CharacterId[]) {
      if (Array.isArray(saved.characters) && saved.characters.includes(id)) this.characters.add(id);
      if (saved.character === id && this.ownsCharacter(id)) this.character = id;
    }
  }

  private save(): void {
    if (!this.persist) return;
    const { cheese, weapon, character, jobId } = this;
    const data = { cheese, weapon, character, job: jobId, jobsDone: [...this.jobsDone], weapons: [...this.weapons], characters: [...this.characters] };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Sin storage: el progreso vale solo para esta sesión.
    }
  }
}

// Una partida completa sin gráficos, con los sistemas reales del juego y un bot que apunta.
// Lo empaqueta y ejecuta run.mjs.
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Logger } from "@babylonjs/core/Misc/logger";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Scene } from "@babylonjs/core/scene";
import type { CharacterId } from "../../src/data/characters";
import type { PerkId } from "../../src/data/perks";
import type { RatTypeId } from "../../src/data/rats";
import { PERK_CHOICES, PERK_EVERY, WAVES } from "../../src/data/waves";
import { THEME_WAVES, type ThemeDef, type ThemeId } from "../../src/data/themes";
import type { WeaponId } from "../../src/data/weapons";
import { Run } from "../../src/game/Run";
import { PlayerView } from "../../src/systems/PlayerView";
import { isImmune, type Rat, RatSystem } from "../../src/systems/RatSystem";
import { WaveSystem } from "../../src/systems/WaveSystem";
import { WeaponSystem } from "../../src/systems/WeaponSystem";

export { CHARACTERS } from "../../src/data/characters";
export { PERKS } from "../../src/data/perks";
export { THEMES } from "../../src/data/themes";
export { RAT_TYPES } from "../../src/data/rats";
export { WAVES } from "../../src/data/waves";
export { WEAPONS } from "../../src/data/weapons";

Logger.LogLevels = Logger.WarningLogLevel | Logger.ErrorLogLevel; // sin el saludo de cada motor

const DT = 1 / 60;
const MAX_TIME = 900; // segundos: corta partidas trabadas
const AIM_REFRESH = 0.25; // cada cuánto cambia el error de puntería
const WARN_DISTANCE = 12; // desde acá el jugador se entera de lo que tiene atrás (igual que ui/threats.ts)

/** Qué tan bien juega el bot. Son estimaciones, no mediciones de jugadores reales. */
export interface Skill {
  turnSpeed: number; // radianes por segundo
  reaction: number; // segundos hasta moverse hacia un blanco nuevo
  error: number; // desvío típico de la puntería, en radianes
}

export const SKILLS: Record<string, Skill> = {
  novato: { turnSpeed: 3, reaction: 0.45, error: 0.045 },
  medio: { turnSpeed: 5, reaction: 0.28, error: 0.025 },
  bueno: { turnSpeed: 8, reaction: 0.18, error: 0.012 },
  perfecto: { turnSpeed: Infinity, reaction: 0, error: 0 },
};

export interface SimOptions {
  weapon: WeaponId;
  character: CharacterId;
  /** Perks que busca, en orden: los toma siempre que le toque elegir. Después, cartas al azar. */
  perks: PerkId[];
  /** Tema que pone siempre que le toque elegir; sin esto, uno de los dos afiches al azar. */
  theme?: ThemeId;
  /** Jefa que sale siempre en su puesto; sin esto, sorteada. */
  boss?: RatTypeId;
  skill: string;
  seed: number;
}

export interface SimResult {
  won: boolean;
  wave: number;
  time: number;
  damageTaken: number;
  money: number;
}

export function simulate(options: SimOptions): SimResult {
  const { boss } = options;
  const slot = WAVES.find(({ bosses }) => boss && bosses?.includes(boss));
  const drawn = slot?.bosses;
  if (slot && boss) slot.bosses = [boss];
  const originalRandom = Math.random;
  Math.random = seededRandom(options.seed); // misma semilla = misma partida
  const engine = new NullEngine();
  try {
    return play(options, new Scene(engine));
  } finally {
    engine.dispose();
    if (slot) slot.bosses = drawn;
    Math.random = originalRandom;
  }
}

function play({ weapon, character, perks, theme, skill, seed }: SimOptions, scene: Scene): SimResult {
  const canvas = fakeCanvas();
  const player = new PlayerView(scene, canvas.element, () => {});
  const run = new Run(weapon, character);
  const wanted = [...perks];
  let won = false;
  let damageTaken = 0;

  const rats: RatSystem = new RatSystem(scene, player, (type, feat) => void (run.ratKilled(type, feat) && rats.freeze(run.perks.total("freezeTime"))), () => {});
  const waves: WaveSystem = new WaveSystem(
    rats,
    () => {},
    () => {
      run.waveCleared(waves.wave);
      let next: ThemeDef | null = null;
      if (THEME_WAVES.includes(waves.wave + 1)) next = run.playTheme(theme ?? run.rollThemes()[Math.random() < 0.5 ? 0 : 1]);
      if (waves.wave % PERK_EVERY === 0) {
        const offered = run.perks.available(run.weapon).map((perk) => perk.id);
        const index = wanted.findIndex((id) => offered.includes(id)); // el Rallador, por ejemplo, puede no estar aún
        const id = index >= 0 ? wanted.splice(index, 1)[0] : run.perks.roll(PERK_CHOICES, run.weapon)[0]?.id;
        if (id) run.takePerk(id);
        weapons.weapon = run.weapon;
      }
      waves.next(next);
    },
    () => (won = true),
  );
  const weapons = new WeaponSystem(scene, player, rats, run.weapon, canvas.element, () => null, () => {}, () => {}, () => {});
  const bot = new Bot(player, SKILLS[skill], seededRandom(seed + 1_000_003), () => weapons.weapon.projectileSpeed, () => rats.silent);

  waves.start(run.perks);
  while (!won && run.health > 0 && run.survived < MAX_TIME) {
    run.survived += DT;
    weapons.weapon = run.weapon;
    if (bot.update(DT, rats.rats)) canvas.press();
    else weapons.releaseTrigger();
    waves.update(DT);
    const damage = rats.update(DT);
    weapons.update(DT);
    if (damage > 0) {
      const shove = run.hurt(damage);
      if (shove && rats.shove(shove.radius, shove.distance)) run.shoved(shove);
    }
    damageTaken += damage;
  }
  return { won, wave: waves.wave, time: run.survived, damageTaken, money: run.money };
}

/** Apunta a la rata que antes va a llegar, de las que ve o le avisan, con reacción y pulso humanos. */
class Bot {
  private target: Rat | null = null;
  private wait = 0;
  private refresh = 0;
  private error = { yaw: 0, pitch: 0 };
  private last: Vector3 | null = null;
  private lastTarget: Rat | null = null;

  constructor(private player: PlayerView, private skill: Skill, private random: () => number, private projectileSpeed: () => number,
    private silent: () => boolean,
  ) {}

  /** Mueve la mira y devuelve si aprieta el gatillo. */
  update(dt: number, rats: readonly Rat[]): boolean {
    const best = this.pick(rats);
    if (best !== this.target) {
      this.target = best;
      this.wait = this.skill.reaction;
    }
    if (!best) return false;
    this.wait -= dt;
    this.refresh -= dt;
    if (this.refresh <= 0) {
      this.refresh = AIM_REFRESH;
      this.error = { yaw: this.gauss() * this.skill.error, pitch: this.gauss() * this.skill.error };
    }
    if (this.wait > 0 || this.silent()) return false; // el aviso de la DJ dura más que cualquier reacción

    // Apunta adelante de la que se mueve de costado, según lo que tarda en llegar el tiro.
    const now = best.sprite.position;
    const flight = now.length() / this.projectileSpeed();
    const lead = this.last && best === this.lastTarget ? now.subtract(this.last).scale(flight / dt) : Vector3.Zero();
    this.last = now.clone();
    this.lastTarget = best;
    const { x, y, z } = now.add(lead);
    const { camera } = this.player;
    const distance = Math.hypot(x, z);
    const yaw = this.player.angleTo(x, z) + this.error.yaw;
    const pitch = -Math.atan2(y - camera.position.y, distance) + this.error.pitch - camera.rotation.x;
    const angle = Math.hypot(yaw, pitch);
    const step = Math.min(1, (this.skill.turnSpeed * dt) / Math.max(angle, 1e-6));
    camera.rotation.y += yaw * step;
    camera.rotation.x += pitch * step;
    // Dispara cuando cree estar apuntando bien: el error de pulso no lo nota.
    return angle * (1 - step) < Math.max(0.03, (best.type.size * 0.25) / distance);
  }

  private pick(rats: readonly Rat[]): Rat | null {
    let best: Rat | null = null;
    let bestTime = Infinity;
    for (const rat of rats) {
      if (isImmune(rat)) continue; // primero, la fila de la Reina o la coronada del Rey
      const { x, z } = rat.sprite.position;
      const distance = Math.hypot(x, z);
      const seen = this.player.sees(rat.sprite.position) && rat.sprite.color.a > 0.3; // en el apagón, las lejanas no
      if (!seen && distance > WARN_DISTANCE && !rat.type.boss) continue;
      // Cambiar de blanco cuesta: solo si el otro llega bastante antes.
      const time = (distance / rat.type.speed) * (rat === this.target ? 0.7 : 1);
      if (time < bestTime) {
        best = rat;
        bestTime = time;
      }
    }
    // Sin nada a la vista, gira hacia lo más cercano (como quien escucha y busca).
    return best ?? [...rats].sort((a, b) => a.sprite.position.length() - b.sprite.position.length())[0] ?? null;
  }

  /** Número al azar con distribución normal (Box-Muller). */
  private gauss(): number {
    return Math.sqrt(-2 * Math.log(1 - this.random())) * Math.cos(2 * Math.PI * this.random());
  }
}

/** Lo mínimo del navegador que usan PlayerView y WeaponSystem. */
function fakeCanvas(): { element: HTMLCanvasElement; press(): void } {
  const listeners: ((e: unknown) => void)[] = [];
  const element = {
    clientWidth: 1280,
    clientHeight: 720,
    addEventListener: (_type: string, listener: (e: unknown) => void) => listeners.push(listener),
  } as unknown as HTMLCanvasElement;
  const noop = () => {};
  Object.assign(globalThis, {
    document: { addEventListener: noop, removeEventListener: noop, pointerLockElement: element },
    window: { addEventListener: noop, removeEventListener: noop },
  });
  return { element, press: () => listeners.forEach((listener) => listener({ button: 0 })) };
}

/** Generador con semilla (mulberry32). */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

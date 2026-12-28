import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { SpriteManager } from "@babylonjs/core/Sprites/spriteManager";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Sprite } from "@babylonjs/core/Sprites/sprite";
import { RAT_TYPES, type RatType } from "../data/rats";
import { HOLES, ROOM_HALF, SHELF_DEPTH, SHELF_HEIGHTS, SHELF_THICKNESS } from "../data/room";
import type { BossCue } from "./AudioSystem";
// Importar el asset hace que Vite le agregue un hash a la URL en el build (evita caché vieja).
import ratSheetUrl from "../assets/rat_dance.png";

// Datos del spritesheet generado con tools/gif_to_spritesheet.py desde el GIF del meme.
const CELL_SIZE = 128;
const FRAME_COUNT = 157;
const FRAME_MS = 30;
const FEET_RATIO = 0.97; // los pies están al 97% de la altura del frame

const WALL_GAP = 0.6; // distancia a la pared al salir de la ratonera
const GOAL_SPREAD = 0.3; // radianes: cuánto se abre cada rata respecto de la línea de su ratonera
const EMERGE_TIME = 0.7; // segundos que tarda en pasar de la oscuridad de la ratonera a la luz
// Salto desde el estante: se asoma, baila un instante (aviso) y cae en arco.
const PERCH_TIME = 0.8; // segundos asomada
const LEAP_TIME = 0.8; // segundos en el aire
const LEAP_DISTANCE = 5; // cuánto avanza al saltar
const LEAP_HOP = 1.5; // altura extra del arco
// Tiro de la lanzadora.
const WINDUP_TIME = 0.9; // segundos frenada y titilando antes de tirar (aviso)
const THROW_TIME = 1.2; // segundos de vuelo de la rata tirada
const THROW_HOP = 4; // altura extra del arco
const THROW_SPREAD = 0.45; // radianes entre las ratas de un mismo tiro
// Enfurecida: más rápida y al rojo.
const ENRAGED_SPEED = 2.2; // multiplica la velocidad
const ENRAGED_TINT: RatType["tint"] = [1.3, 0.25, 0.2];
const PERCH_SPREAD = 16; // hasta dónde se aleja del centro del estante
const MAX_RATS = 200;
const HIT_FLASH_TIME = 0.08; // segundos que la rata queda blanca al recibir un impacto
const BRIGHTNESS = 1.4; // aclara el sprite para que se distinga del fondo
const HIT_FLASH_BRIGHTNESS = 3; // el color del sprite multiplica la textura: >1 la aclara

export interface Rat {
  sprite: Sprite;
  type: RatType;
  health: number;
  flash: number; // segundos de destello restantes
  emerging: number; // segundos que le quedan saliendo de la ratonera (de negro a su color)
  goal: Vector3; // punto junto al jugador donde se frena
  leap?: Leap; // solo mientras está asomada al estante o en el aire
  throwTimer: number; // segundos hasta el próximo tiro (solo si el tipo tira ratas)
  sibling?: Rat; // la otra gemela, mientras viva
  enraged: boolean;
}

interface Leap {
  time: number; // arranca negativo si primero se queda asomada
  duration: number;
  hop: number;
  from: Vector3;
  to: Vector3;
}

// El sprite se posiciona por su centro: esto es lo que hay de ahí a los pies.
const feetOffset = (type: RatType) => type.size * (FEET_RATIO - 0.5);

// Zona de impacto: cilindro vertical desde los pies (el sprite es más ancho que el cuerpo).
export const hitRadius = (rat: Rat) => rat.type.size * 0.25;
export const feetHeight = (rat: Rat) => rat.sprite.position.y - feetOffset(rat.type);
export const hitHeight = (rat: Rat) => rat.type.size * 0.9;
// A esta distancia la rata se queda bailando y hace daño; las grandes se frenan antes.
const reachDistance = (type: RatType) => 1.2 + type.size * 0.2;

/** Ratas que caminan hacia el jugador (en el origen) y le hacen daño al llegar. */
export class RatSystem {
  private alive: Rat[] = [];
  private manager: SpriteManager;
  private lastHole = -1;

  /** `onKill` se llama en toda muerte, sin importar qué la causó; `onBossCue`, cuando una jefa avisa algo. */
  constructor(
    scene: Scene,
    private onKill: (type: RatType) => void,
    private onBossCue: (cue: BossCue) => void,
  ) {
    // SpriteManager: dibuja muchos sprites de un mismo spritesheet en un solo draw call.
    this.manager = new SpriteManager("rats", ratSheetUrl, MAX_RATS, CELL_SIZE, scene, 0.01, Texture.NEAREST_SAMPLINGMODE);
  }

  /** Ratas vivas, solo para consultar: se agregan con `spawn` y se sacan con `damage`. */
  get rats(): readonly Rat[] {
    return this.alive;
  }

  /** Mueve las ratas y devuelve el daño total que le hicieron al jugador en este frame. */
  update(dt: number): number {
    let damage = 0;
    for (const rat of this.alive) {
      if (rat.flash > 0) {
        rat.flash -= dt;
      } else {
        rat.emerging = Math.max(0, rat.emerging - dt);
        rat.sprite.color = currentColor(rat);
      }

      if (rat.leap) {
        updateLeap(rat, dt);
        continue;
      }
      if (rat.type.throws && this.updateThrow(rat, dt)) continue; // frenada, preparando el tiro

      const toGoal = rat.goal.subtract(rat.sprite.position);
      const distance = toGoal.length();
      const step = rat.type.speed * (rat.enraged ? ENRAGED_SPEED : 1) * dt;
      if (distance > step) {
        rat.sprite.position.addInPlace(toGoal.scaleInPlace(step / distance));
      } else {
        rat.sprite.position.copyFrom(rat.goal);
        damage += rat.type.damagePerSecond * dt;
      }
    }
    return damage;
  }

  /** Hace entrar una rata: por una ratonera, asomada a un estante o, si son gemelas, dos a la vez. */
  spawn(type: RatType): void {
    if (type.twins) {
      const wall = Math.floor(Math.random() * 4);
      const [a, b] = [wall, wall + 2].map((w) => this.create(type, wallPoint(w, 0, ROOM_HALF - WALL_GAP)));
      if (a && b) {
        a.sibling = b;
        b.sibling = a;
      }
      return;
    }
    if (!type.leaps) {
      this.create(type, this.pickHole(type));
      return;
    }
    const start = this.pickPerch();
    const rat = this.create(type, start);
    if (!rat) return;
    const forward = new Vector3(rat.goal.x - start.x, 0, rat.goal.z - start.z).normalize();
    this.leap(rat, start.add(forward.scale(LEAP_DISTANCE)), { time: -PERCH_TIME, duration: LEAP_TIME, hop: LEAP_HOP });
  }

  /** Crea la rata con los pies en `feet`; null si ya hay demasiadas. */
  private create(type: RatType, feet: Vector3): Rat | null {
    if (this.alive.length >= MAX_RATS) return null;
    const sprite = new Sprite("rat", this.manager);
    sprite.size = type.size;
    // playAnimation(desde, hasta, loop, ms por frame): recorre las celdas del spritesheet.
    // Arrancar en un frame al azar evita que todas bailen sincronizadas.
    sprite.playAnimation(0, FRAME_COUNT - 1, true, FRAME_MS);
    sprite.cellIndex = Math.floor(Math.random() * FRAME_COUNT);

    const y = feetOffset(type);
    sprite.position = new Vector3(feet.x, feet.y + y, feet.z);
    // Cada una frena en su propio punto alrededor del jugador: si no, se apilarían en 12 líneas.
    const angle = Math.atan2(feet.x, feet.z) + (Math.random() * 2 - 1) * GOAL_SPREAD;
    const reach = reachDistance(type);
    const goal = new Vector3(Math.sin(angle) * reach, y, Math.cos(angle) * reach);
    const rat: Rat = {
      sprite,
      type,
      health: type.health,
      flash: 0,
      emerging: EMERGE_TIME,
      goal,
      throwTimer: type.throws?.every ?? 0,
      enraged: false,
    };
    sprite.color = currentColor(rat);
    this.alive.push(rat);
    return rat;
  }

  /** Manda la rata en arco desde donde está hasta `landing` (en el piso). */
  private leap(rat: Rat, landing: Vector3, arc: Pick<Leap, "time" | "duration" | "hop">): void {
    const to = new Vector3(landing.x, feetOffset(rat.type), landing.z);
    rat.leap = { ...arc, from: rat.sprite.position.clone(), to };
  }

  /** Cuenta hasta el próximo tiro y lo hace. Devuelve true mientras está frenada preparándolo. */
  private updateThrow(rat: Rat, dt: number): boolean {
    const { type, count, every, landDistance } = rat.type.throws!;
    const pos = rat.sprite.position;
    // Ya está más cerca que donde caen: deja de tirar y va directo al jugador.
    if (rat.throwTimer > WINDUP_TIME && Math.hypot(pos.x, pos.z) <= landDistance) return false;

    const wasWalking = rat.throwTimer > WINDUP_TIME;
    rat.throwTimer -= dt;
    if (rat.throwTimer > WINDUP_TIME) return false;
    if (wasWalking) this.onBossCue("windup");
    if (rat.throwTimer > 0) return true;

    rat.throwTimer = every + WINDUP_TIME;
    const angle = Math.atan2(pos.x, pos.z);
    for (let i = 0; i < count; i++) {
      const a = angle + (i - (count - 1) / 2) * THROW_SPREAD * 2;
      const landing = new Vector3(Math.sin(a) * landDistance, 0, Math.cos(a) * landDistance);
      const thrown = this.create(RAT_TYPES[type], landing); // con su destino final calculado desde donde cae
      if (!thrown) return true;
      thrown.emerging = 0;
      thrown.sprite.position.copyFrom(pos); // sale de la jefa
      this.leap(thrown, landing, { time: 0, duration: THROW_TIME, hop: THROW_HOP });
    }
    return true;
  }

  /** Una ratonera al azar, nunca dos veces seguidas la misma. Devuelve el punto en el piso. */
  private pickHole(type: RatType): Vector3 {
    // Las 4 paredes tienen las mismas ratoneras: `index` recorre pared por pared.
    let index: number;
    do index = Math.floor(Math.random() * HOLES.length * 4);
    while (index === this.lastHole || (type.boss && !HOLES[index % HOLES.length].big));
    this.lastHole = index;
    return wallPoint(Math.floor(index / HOLES.length), HOLES[index % HOLES.length].offset, ROOM_HALF - WALL_GAP);
  }

  /** Un punto al azar en el borde del estante de abajo de cualquier pared. */
  private pickPerch(): Vector3 {
    const wall = Math.floor(Math.random() * 4);
    const point = wallPoint(wall, (Math.random() * 2 - 1) * PERCH_SPREAD, ROOM_HALF - SHELF_DEPTH);
    point.y = SHELF_HEIGHTS[0] + SHELF_THICKNESS / 2;
    return point;
  }

  /** Aplica daño; devuelve true si la rata murió. */
  damage(rat: Rat, amount: number): boolean {
    rat.health -= amount;
    if (rat.health <= 0) {
      this.kill(rat);
      return true;
    }
    rat.flash = HIT_FLASH_TIME;
    rat.sprite.color = new Color4(HIT_FLASH_BRIGHTNESS, HIT_FLASH_BRIGHTNESS, HIT_FLASH_BRIGHTNESS, 1);
    return false;
  }

  clear(): void {
    for (const rat of this.alive) rat.sprite.dispose();
    this.alive.length = 0;
  }

  private kill(rat: Rat): void {
    rat.sprite.dispose();
    this.alive.splice(this.alive.indexOf(rat), 1);
    if (rat.sibling) {
      rat.sibling.enraged = true;
      rat.sibling.sibling = undefined;
      this.onBossCue("enrage");
    }
    this.onKill(rat.type);
  }
}

/** Punto en el piso frente a una pared (0 a 3), corrido `offset` del centro y a `depth` del jugador. */
function wallPoint(wall: number, offset: number, depth: number): Vector3 {
  const angle = (wall * Math.PI) / 2;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return new Vector3(offset * cos + depth * sin, 0, depth * cos - offset * sin);
}

/** Avanza el salto; al tocar el piso lo termina y la rata sigue caminando como las demás. */
function updateLeap(rat: Rat, dt: number): void {
  const leap = rat.leap!;
  leap.time += dt;
  const t = Math.min(1, Math.max(0, leap.time / leap.duration));
  Vector3.LerpToRef(leap.from, leap.to, t, rat.sprite.position);
  rat.sprite.position.y = leap.from.y + (leap.to.y - leap.from.y) * t * t + leap.hop * 4 * t * (1 - t);
  if (t === 1) rat.leap = undefined;
}

/** Color del sprite: el tinte del tipo, más oscuro al salir de la ratonera y titilando al preparar un tiro. */
function currentColor(rat: Rat): Color4 {
  const [r, g, b] = rat.enraged ? ENRAGED_TINT : rat.type.tint;
  let light = BRIGHTNESS * (1 - rat.emerging / EMERGE_TIME);
  if (rat.type.throws && rat.throwTimer < WINDUP_TIME) light *= 1.4 + 0.6 * Math.sin(rat.throwTimer * 20);
  return new Color4(r * light, g * light, b * light, 1);
}

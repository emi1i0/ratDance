import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { SpriteManager } from "@babylonjs/core/Sprites/spriteManager";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Sprite } from "@babylonjs/core/Sprites/sprite";
import { GEAR } from "../data/gear";
import { RAT_TYPES, type RatType } from "../data/rats";
import { HOLES, ROOM_HALF, ROOM_HEIGHT, SHELF_DEPTH, SHELF_HEIGHTS, SHELF_THICKNESS } from "../data/room";
import type { RatCue } from "./AudioSystem";
import type { AccessoryId } from "../scene/accessories";
import type { PlayerView } from "./PlayerView";
import { CELL_SIZE, FRAME_COUNT, FRAME_MS, ratSheetUrl } from "../scene/ratSheet";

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
// Empujón del Patovica.
const SHOVE_TIME = 0.6; // segundos en el aire
const SHOVE_HOP = 1.8;
const SILENCE_WARNING = 1; // segundos de aviso antes de cortar la música
// Enfurecida: más rápida y al rojo.
const ENRAGED_SPEED = 2.2; // multiplica la velocidad
const ENRAGED_TINT: RatType["tint"] = [1.3, 0.25, 0.2];
// Conga: la fila serpentea, así las de atrás asoman por los costados.
const CONGA_GAP = 1.7; // distancia entre una y la siguiente
const CONGA_SWAY = 1.3; // cuánto se corre a cada lado
const KING_TINT: RatType["tint"] = [1.7, 1.25, 0.35]; // la coronada, dorada: a esa hay que pegarle
const LEADER_TINT: RatType["tint"] = [1.5, 1.4, 1.1];
// Fila que cubre a la Reina: va y viene en un ocho acostado delante de ella.
const COURT_SPEED = 1.1; // radianes por segundo sobre el ocho
const COURT_GAP = 0.65; // radianes entre una y la siguiente
const COURT_WIDTH = 3; // cuánto se abre a cada lado
const COURT_AHEAD = 3; // cuánto se adelanta
const COURT_GATHER = 1; // segundos que tarda en salir de atrás de ella
// Murciélaga: a esta distancia se queda colgada, chilla y salta.
const DROP_DISTANCE = 11;
const DROP_LANDING = 5;
const FED_TINT = [1.25, 0.95, 0.55]; // pasada de comida: tiene más vida que al salir
const SHY_ALPHA = 0.6;
// Apagón.
const NIGHT_DISTANCE = 10; // más lejos que esto, solo con la linterna
const NIGHT_ALPHA = 0.12;
export const BEAM_ANGLE = 0.3; // radianes de la mira al borde de la luz
// Tímida: avanza en zigzag, así al volver a mirar no está donde la dejaste.
const SHY_ANGLE = 0.8; // radianes que se desvía a cada lado
const SHY_LEG = 4; // cuánto se acerca antes de cambiar de lado
const SHY_STRAIGHT = 3; // desde esta distancia va derecho
const PERCH_SPREAD = 16; // hasta dónde se aleja del centro del estante
const TWINS_GAP = 5; // segundos entre una gemela y la otra para que cuente como hazaña
const MAX_RATS = 200;
const HIT_FLASH_TIME = 0.08; // segundos que la rata queda blanca al recibir un impacto
const BRIGHTNESS = 1.4; // aclara el sprite para que se distinga del fondo
const HIT_FLASH_BRIGHTNESS = 3; // el color del sprite multiplica la textura: >1 la aclara

/** Hazañas que se premian: la conga matada de atrás para adelante y las gemelas casi juntas. */
export type Feat = "conga" | "twins";

export interface Rat {
  sprite: Sprite;
  type: RatType;
  health: number;
  maxHealth: number; // con la que salió
  armor: number; // daño que todavía absorben los anteojos
  flash: number; // segundos de destello restantes
  emerging: number; // segundos que le quedan saliendo de la ratonera (de negro a su color)
  goal: Vector3; // punto junto al jugador donde se frena
  leap?: Leap; // solo mientras está asomada al estante o en el aire
  actionTimer: number; // segundos hasta la próxima acción de la jefa (tirar ratas o cortar la música)
  sibling?: Rat; // la otra gemela, mientras viva
  alone: number; // segundos desde que murió la otra
  enraged: boolean;
  still: boolean; // con el baile frenado
  ceiling: boolean; // todavía va por el techo
  court?: { line: Rat[]; time: number }; // la Reina: la fila que la cubre y hace cuánto
  ring?: Ring; // atada a otras por la cola; todas comparten el mismo
  wears?: AccessoryId; // adorno; la corona del Rey pasa de una a otra
  slot: number; // radianes: su lugar en la ronda
  escort: boolean; // está en esa fila: la mueve la Reina
  conga?: { line: Rat[]; order: { broken: boolean }; remaining: number; length: number; back: Vector3 }; // `back`: del destino a la ratonera
}

interface Ring {
  line: Rat[]; // las vivas, en el orden de la ronda
  center: Vector3; // el nudo
  start: number; // a cuánto del jugador arrancó
  angle: number;
  turn: number; // radianes por segundo
  stumble: number; // segundos que le faltan para volver a andar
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

/** Ratas que van hacia el jugador (en el origen) y le hacen daño al llegar. */
export class RatSystem {
  dark = false; // apagón: las lejanas casi no se ven fuera de la linterna; lo cambia WaveSystem
  healthScale = 1; // multiplica la vida de las que salen, salvo las jefas; lo cambia WaveSystem
  private alive: Rat[] = [];
  private manager: SpriteManager;
  private lastHole = -1;
  private silence = 0; // segundos que faltan para que vuelva la música
  private safe = false; // la cortó el perk del jugador: se puede disparar

  /** `onKill` se llama en toda muerte, sin importar qué la causó; `onCue`, cuando una avisa algo con sonido. */
  constructor(
    scene: Scene,
    private player: PlayerView,
    private onKill: (type: RatType, feat?: Feat) => void,
    private onCue: (cue: RatCue) => void,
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
    // Va antes del corte de música: a las congeladas también se les apaga el destello de un impacto.
    for (const rat of this.alive) {
      if (rat.type.twins && !rat.sibling) rat.alone += dt;
      if (rat.flash > 0) {
        rat.flash -= dt;
      } else {
        rat.emerging = Math.max(0, rat.emerging - dt);
        rat.sprite.color = currentColor(rat);
        if (this.dark) rat.sprite.color.a *= this.visibility(rat);
      }
    }
    if (this.silence > 0) {
      this.silence -= dt;
      if (this.silence <= 0) this.endSilence();
    }
    const frozen = this.silence > 0;
    let damage = 0;
    // Se copia la lista: las que se escapan se sacan de la original mientras la recorremos.
    for (const rat of [...this.alive]) {
      if (frozen && !isDeaf(rat)) continue;
      this.feed(rat, dt);
      if (rat.leap) {
        updateLeap(rat, dt);
        continue;
      }
      if (rat.escort) continue;
      if (rat.ring) {
        if (rat.ring.line[0] === rat) damage += this.updateRing(rat.ring, rat.type, dt); // una sola mueve la ronda
        continue;
      }
      if (rat.court && this.updateCourt(rat, rat.court, dt)) continue; // sola: ni camina ni muerde
      if (rat.type.shy) setStill(rat, this.player.sees(rat.sprite.position));
      if (rat.still) continue;
      if (rat.type.throws && this.updateThrow(rat, dt)) continue; // frenada, preparando el tiro

      if (rat.type.silences && this.updateSilence(rat, dt)) return damage;

      if (!this.advance(rat, rat.type.speed * (rat.enraged ? ENRAGED_SPEED : 1) * dt)) continue;
      if (rat.type.flees) this.remove(rat);
      else damage += rat.type.damagePerSecond * dt;
    }
    return damage;
  }

  /** Gorro de chef: engorda a las que tiene cerca, no a sí misma ni a las jefas. */
  private feed(cook: Rat, dt: number): void {
    const feeds = cook.type.gear && GEAR[cook.type.gear].feeds;
    if (!feeds) return;
    for (const rat of this.alive) {
      if (rat === cook || rat.type.boss) continue;
      const { x, z } = rat.sprite.position.subtract(cook.sprite.position);
      if (Math.hypot(x, z) > feeds.radius) continue;
      rat.health = Math.max(rat.health, Math.min(rat.maxHealth * feeds.upTo, rat.health + feeds.perSecond * dt));
    }
  }

  /** Cuánto se ve una rata en el apagón: entera si está cerca o en la linterna, con bordes suaves. */
  private visibility(rat: Rat): number {
    const { camera } = this.player;
    const { position } = rat.sprite;
    const near = clamp01((NIGHT_DISTANCE - Math.hypot(position.x, position.z)) / 2);
    const toRat = position.subtract(camera.position).normalize();
    const off = Math.acos(Math.min(1, Vector3.Dot(toRat, camera.getDirection(Vector3.Forward()))));
    const lit = clamp01((BEAM_ANGLE - off) / 0.08);
    return Math.max(NIGHT_ALPHA, near, lit);
  }

  /** Avanza `step` hacia su destino; devuelve true si ya llegó. */
  private advance(rat: Rat, step: number): boolean {
    const { position } = rat.sprite;
    if (rat.conga) {
      const left = (rat.conga.remaining -= step);
      if (left <= 0) {
        position.copyFrom(rat.goal);
        return true;
      }
      congaPointToRef(rat, left, position);
      return false;
    }

    const toGoal = rat.goal.subtract(position);
    if (rat.ceiling) {
      toGoal.y = 0;
      if (Math.hypot(position.x, position.z) <= DROP_DISTANCE) {
        rat.ceiling = false;
        const landing = new Vector3(position.x, 0, position.z).normalize().scaleInPlace(DROP_LANDING);
        this.leap(rat, landing, { time: -PERCH_TIME, duration: LEAP_TIME, hop: 0 });
        this.onCue("screech");
        return false;
      }
    }
    const distance = toGoal.length();
    // La que se escapa se pierde en lo oscuro de la ratonera.
    if (rat.type.flees && distance < 2.5) rat.emerging = EMERGE_TIME * (1 - distance / 2.5);
    if (distance <= step) {
      position.copyFrom(rat.goal);
      return true;
    }
    toGoal.scaleInPlace(step / distance);
    if (rat.type.shy && distance > SHY_STRAIGHT) {
      const angle = Math.floor(distance / SHY_LEG) % 2 ? SHY_ANGLE : -SHY_ANGLE;
      const { x, z } = toGoal;
      toGoal.x = x * Math.cos(angle) + z * Math.sin(angle);
      toGoal.z = z * Math.cos(angle) - x * Math.sin(angle);
    }
    position.addInPlace(toGoal);
    const limit = ROOM_HALF - WALL_GAP; // el zigzag no la mete en la pared
    position.x = Math.max(-limit, Math.min(limit, position.x));
    position.z = Math.max(-limit, Math.min(limit, position.z));
    return false;
  }

  /** Hace entrar una rata (o dos, si son gemelas, o una fila, si es la conga) según su tipo. */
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
    if (type.ring) return this.spawnRing(type, type.ring);
    if (type.conga) return this.spawnConga(type, type.conga);
    if (type.flees) {
      const { wall, point } = this.pickHole(type);
      const rat = this.create(type, point);
      if (!rat) return;
      // Se va por la ratonera grande de una pared vecina: cruza a la vista sin pasar por encima del jugador.
      const exit = wallPoint(wall + (Math.random() < 0.5 ? 1 : 3), 0, ROOM_HALF - WALL_GAP);
      rat.goal.set(exit.x, rat.goal.y, exit.z);
      this.onCue("vip");
      return;
    }
    if (type.ceiling) {
      const point = wallPoint(Math.floor(Math.random() * 4), (Math.random() * 2 - 1) * PERCH_SPREAD, ROOM_HALF - SHELF_DEPTH);
      const rat = this.create(type, point);
      if (!rat) return;
      rat.ceiling = true;
      rat.sprite.invertV = true; // cabeza abajo
      rat.sprite.position.y = ROOM_HEIGHT - feetOffset(type);
      return;
    }
    if (!type.leaps) {
      this.create(type, this.pickHole(type).point);
      return;
    }
    const start = this.pickPerch();
    const rat = this.create(type, start);
    if (!rat) return;
    this.onCue("peek");
    const forward = new Vector3(rat.goal.x - start.x, 0, rat.goal.z - start.z).normalize();
    this.leap(rat, start.add(forward.scale(LEAP_DISTANCE)), { time: -PERCH_TIME, duration: LEAP_TIME, hop: LEAP_HOP });
  }

  /** Fila que sale de una misma ratonera, una atrás de otra (las últimas arrancan detrás de la pared). */
  private spawnConga(type: RatType, count: number): void {
    const { point } = this.pickHole(type);
    const line: Rat[] = [];
    const order = { broken: false }; // compartido por la fila: si murió una con alguien atrás
    for (let i = 0; i < count; i++) {
      const rat = this.create(type, point);
      if (!rat) return;
      const angle = Math.atan2(point.x, point.z) + (i - (count - 1) / 2) * 0.3; // al llegar se abren en abanico
      const reach = reachDistance(type);
      rat.goal.set(Math.sin(angle) * reach, rat.goal.y, Math.cos(angle) * reach);
      const back = new Vector3(point.x - rat.goal.x, 0, point.z - rat.goal.z);
      const length = back.length();
      rat.conga = { line, order, length, remaining: length + i * CONGA_GAP, back: back.normalize() };
      rat.emerging = EMERGE_TIME + (i * CONGA_GAP) / type.speed;
      this.advance(rat, 0); // la ubica en su lugar de la fila
      line.push(rat);
    }
  }

  /** El Rey Rata: salen amontonadas de la ratonera y la ronda se abre al alejarse de la pared. */
  private spawnRing(type: RatType, { count, turn }: NonNullable<RatType["ring"]>): void {
    const { point } = this.pickHole(type);
    const ring: Ring = { line: [], center: point, start: point.length(), angle: 0, turn, stumble: 0 };
    for (let i = 0; i < count; i++) {
      const rat = this.create(type, point);
      if (!rat) break;
      rat.ring = ring;
      rat.slot = (i / count) * Math.PI * 2;
      rat.wears = i === 0 ? type.wears : undefined;
      ring.line.push(rat);
    }
  }

  /** Gira y acerca la ronda. Devuelve el daño de este cuadro, si ya llegó. */
  private updateRing(ring: Ring, type: RatType, dt: number): number {
    const { center } = ring;
    ring.stumble -= dt;
    const moving = ring.stumble <= 0;
    const distance = center.length();
    const arrived = distance <= type.ring!.radius + reachDistance(type);
    if (moving) {
      ring.angle += ring.turn * dt;
      if (!arrived) center.scaleInPlace(1 - (type.speed * dt) / distance);
    }
    const radius = Math.min(type.ring!.radius, 0.4 + ring.start - distance); // no se mete en la pared
    for (const rat of ring.line) {
      rat.sprite.position.x = center.x + Math.sin(ring.angle + rat.slot) * radius;
      rat.sprite.position.z = center.z + Math.cos(ring.angle + rat.slot) * radius;
    }
    return arrived && moving ? type.damagePerSecond * dt : 0;
  }

  /** Cayó la coronada: hereda la de al lado, o queda suelta si es la última. */
  private passCrown(rat: Rat, ring: Ring): void {
    const { faster, stumble } = rat.type.ring!;
    const index = ring.line.indexOf(rat);
    ring.line.splice(index, 1);
    const heir = ring.line[index % ring.line.length];
    if (!heir) return;
    heir.wears = rat.wears;
    if (ring.line.length === 1) {
      heir.ring = undefined;
      heir.enraged = true;
      const { position } = heir.sprite;
      const reach = reachDistance(heir.type) / Math.hypot(position.x, position.z);
      heir.goal.set(position.x * reach, position.y, position.z * reach);
      return this.onCue("enrage");
    }
    ring.turn += faster;
    ring.stumble = stumble;
    this.onCue("stumble");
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
    const health = type.boss ? type.health : type.health * this.healthScale;
    const rat: Rat = {
      sprite,
      type,
      health,
      maxHealth: health,
      armor: (type.gear && GEAR[type.gear].armor) ?? 0,
      flash: 0,
      emerging: EMERGE_TIME,
      goal,
      actionTimer: type.throws?.every ?? type.silences?.every ?? 0,
      enraged: false,
      alone: 0,
      still: false,
      ceiling: false,
      court: type.court && { line: [], time: 0 },
      wears: type.wears,
      slot: 0,
      escort: false,
    };
    sprite.color = currentColor(rat);
    if (this.silence > 0 && !isDeaf(rat)) setStill(rat, true); // entra con la música cortada
    this.alive.push(rat);
    return rat;
  }

  /** Manda la rata en arco desde donde está hasta `landing` (en el piso). */
  private leap(rat: Rat, landing: Vector3, arc: Pick<Leap, "time" | "duration" | "hop">): void {
    const to = new Vector3(landing.x, feetOffset(rat.type), landing.z);
    rat.leap = { ...arc, from: rat.sprite.position.clone(), to };
  }

  /** Manda volando a `distance` del jugador a las que tenga a menos de `radius`, salvo jefas. False si no había. */
  shove(radius: number, distance: number): boolean {
    let any = false;
    for (const rat of this.alive) {
      const { x, z } = rat.sprite.position;
      const current = Math.hypot(x, z);
      if (rat.type.boss || rat.type.flees || rat.escort || rat.leap || current > radius) continue;
      const landing = new Vector3(x, 0, z).scaleInPlace(distance / current);
      if (rat.conga) {
        // La fila camina sobre su curva: retrocede en ella y cae justo en ese punto, para seguir desde ahí.
        rat.conga.remaining = distance - reachDistance(rat.type);
        congaPointToRef(rat, rat.conga.remaining, landing);
      }
      this.leap(rat, landing, { time: 0, duration: SHOVE_TIME, hop: SHOVE_HOP });
      any = true;
    }
    if (any) this.onCue("shove");
    return any;
  }

  /** Cuenta hasta el próximo tiro y lo hace. Devuelve true mientras está frenada preparándolo. */
  private updateThrow(rat: Rat, dt: number): boolean {
    const { type, count, every, landDistance } = rat.type.throws!;
    const pos = rat.sprite.position;
    // Ya está más cerca que donde caen: deja de tirar y va directo al jugador.
    if (rat.actionTimer > WINDUP_TIME && Math.hypot(pos.x, pos.z) <= landDistance) return false;

    const wasWalking = rat.actionTimer > WINDUP_TIME;
    rat.actionTimer -= dt;
    if (rat.actionTimer > WINDUP_TIME) return false;
    if (wasWalking) this.onCue("windup");
    if (rat.actionTimer > 0) return true;

    rat.actionTimer = every + WINDUP_TIME;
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

  /** Mueve la fila que cubre a la Reina. Devuelve true mientras está sola y frenada, esperando a la próxima. */
  private updateCourt(queen: Rat, court: NonNullable<Rat["court"]>, dt: number): boolean {
    const { type, count, alone } = queen.type.court!;
    if (court.line.length && !isCovered(queen)) {
      court.line = [];
      queen.actionTimer = alone;
      this.onCue("alone");
    }
    queen.actionTimer -= dt;
    setStill(queen, queen.actionTimer > 0);
    if (queen.actionTimer > 0) return true;

    const { position } = queen.sprite;
    if (!court.line.length) {
      court.time = 0;
      for (let i = 0; i < count; i++) {
        const rat = this.create(RAT_TYPES[type], new Vector3(position.x, 0, position.z));
        if (!rat) break;
        rat.escort = true;
        court.line.push(rat);
      }
      this.onCue("covered");
    }
    court.time += dt;
    const distance = Math.hypot(position.x, position.z);
    const [x, z] = [-position.x / distance, -position.z / distance]; // hacia el jugador
    const gather = Math.min(1, court.time / COURT_GATHER);
    court.line.forEach((rat, i) => {
      const phase = court.time * COURT_SPEED - i * COURT_GAP;
      const side = Math.sin(phase) * COURT_WIDTH * gather;
      // Cerca del jugador se aprieta contra ella, para no pasarle por encima.
      const ahead = Math.min(COURT_AHEAD + Math.sin(phase * 2) * 0.8, distance - reachDistance(rat.type)) * gather;
      rat.sprite.position.x = position.x + x * ahead + z * side;
      rat.sprite.position.z = position.z + z * ahead - x * side;
    });
    return false;
  }

  /** Cuenta hasta cortar la música. Devuelve true cuando la corta. */
  private updateSilence(rat: Rat, dt: number): boolean {
    const { every, duration } = rat.type.silences!;
    const before = rat.actionTimer;
    rat.actionTimer -= dt;
    if (before > SILENCE_WARNING && rat.actionTimer <= SILENCE_WARNING) this.onCue("scratch");
    if (rat.actionTimer > 0) return false;
    rat.actionTimer = every + SILENCE_WARNING;
    this.silence = duration;
    for (const other of this.alive) setStill(other, !isDeaf(other));
    this.onCue("silence");
    return true;
  }

  /** Congela a todas a favor del jugador: a diferencia del silencio de la DJ, disparar no las enfurece. */
  freeze(duration: number): void {
    if (this.silence > 0 || this.alive.length === 0) return;
    this.silence = duration;
    this.safe = true;
    for (const rat of this.alive) setStill(rat, !isDeaf(rat));
    this.onCue("freeze");
  }

  private endSilence(): void {
    this.silence = 0;
    this.safe = false;
    for (const rat of this.alive) setStill(rat, false);
    this.onCue("music");
  }

  /** Lo llama el arma con cada disparo: hacer ruido en el silencio enfurece a todas menos a la jefa. */
  hearShot(): void {
    if (this.silence <= 0 || this.safe) return;
    for (const rat of this.alive) rat.enraged ||= !rat.type.boss;
    this.endSilence();
    this.onCue("enrage");
  }

  /** Si la música está cortada, por la DJ o por el perk. */
  get musicOff(): boolean {
    return this.silence > 0;
  }

  /** Si la DJ cortó la música: disparar tiene castigo. */
  get silent(): boolean {
    return this.silence > 0 && !this.safe;
  }

  /** Una ratonera al azar, nunca dos veces seguidas la misma. Devuelve la pared y el punto en el piso. */
  private pickHole(type: RatType): { wall: number; point: Vector3 } {
    // Las 4 paredes tienen las mismas ratoneras: `index` recorre pared por pared.
    let index: number;
    do index = Math.floor(Math.random() * HOLES.length * 4);
    while (index === this.lastHole || (type.boss && !HOLES[index % HOLES.length].big));
    this.lastHole = index;
    const wall = Math.floor(index / HOLES.length);
    return { wall, point: wallPoint(wall, HOLES[index % HOLES.length].offset, ROOM_HALF - WALL_GAP) };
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
    if (isImmune(rat)) {
      this.onCue("clink");
      return false;
    }
    const absorbed = Math.min(rat.armor, amount);
    if (absorbed > 0) {
      rat.armor -= absorbed;
      this.onCue("clink");
    }
    rat.health -= amount - absorbed;
    if (rat.health <= 0) {
      this.kill(rat);
      return true;
    }
    rat.flash = HIT_FLASH_TIME;
    rat.sprite.color = new Color4(HIT_FLASH_BRIGHTNESS, HIT_FLASH_BRIGHTNESS, HIT_FLASH_BRIGHTNESS, 1);
    return false;
  }

  clear(): void {
    this.silence = 0;
    this.safe = false;
    for (const rat of this.alive) rat.sprite.dispose();
    this.alive.length = 0;
  }

  private remove(rat: Rat): void {
    rat.sprite.dispose();
    this.alive.splice(this.alive.indexOf(rat), 1);
  }

  private kill(rat: Rat): void {
    this.remove(rat);
    if (rat.ring) this.passCrown(rat, rat.ring);
    if (rat.court) this.onCue("covered"); // saca el aviso de que está sola
    if (rat.type.silences) this.endSilence(); // también corta un aviso a medias
    if (isLeader(rat) && !rat.enraged) {
      const followers = rat.conga!.line.filter((other) => this.alive.includes(other));
      for (const other of followers) other.enraged = true;
      if (followers.length) this.onCue("enrage");
    }
    let feat: Feat | undefined;
    if (rat.conga) {
      const { line, order } = rat.conga;
      order.broken ||= line.slice(line.indexOf(rat) + 1).some((other) => this.alive.includes(other));
      if (isLeader(rat) && !order.broken) feat = "conga";
    }
    if (rat.type.twins && !rat.sibling && rat.alone < TWINS_GAP) feat = "twins";
    if (rat.sibling) {
      rat.sibling.enraged = true;
      rat.sibling.sibling = undefined;
      this.onCue("enrage");
    }
    this.onKill(rat.type, feat);
  }
}

/** Punto en el piso frente a una pared (0 a 3), corrido `offset` del centro y a `depth` del jugador. */
function wallPoint(wall: number, offset: number, depth: number): Vector3 {
  const angle = (wall * Math.PI) / 2;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return new Vector3(offset * cos + depth * sin, 0, depth * cos - offset * sin);
}

/** Punto de la curva de la conga a `left` del destino. Todas siguen la misma; se endereza en la ratonera y al llegar. */
function congaPointToRef(rat: Rat, left: number, result: Vector3): void {
  const { back, length } = rat.conga!;
  const sway = Math.sin(left * 0.55) * CONGA_SWAY * clamp01(left / 6) * clamp01((length - left) / 4);
  result.set(rat.goal.x + back.x * left + back.z * sway, rat.goal.y, rat.goal.z + back.z * left - back.x * sway);
}

/** Avanza el salto; al tocar el piso lo termina y la rata sigue caminando como las demás. */
function updateLeap(rat: Rat, dt: number): void {
  const leap = rat.leap!;
  leap.time += dt;
  if (leap.time > 0) rat.sprite.invertV = false; // la murciélaga se da vuelta al soltarse
  const t = Math.min(1, Math.max(0, leap.time / leap.duration));
  Vector3.LerpToRef(leap.from, leap.to, t, rat.sprite.position);
  rat.sprite.position.y = leap.from.y + (leap.to.y - leap.from.y) * t * t + leap.hop * 4 * t * (1 - t);
  if (t === 1) rat.leap = undefined;
}

/** Color del sprite: el tinte del tipo, más oscuro al salir de la ratonera y titilando al preparar un tiro. */
function currentColor(rat: Rat): Color4 {
  const [r, g, b] = rat.enraged ? ENRAGED_TINT : rat.ring && rat.wears ? KING_TINT : isLeader(rat) ? LEADER_TINT : rat.type.tint;
  let light = BRIGHTNESS * clamp01(1 - rat.emerging / EMERGE_TIME);
  if (rat.type.throws && rat.actionTimer < WINDUP_TIME) light *= 1.4 + 0.6 * Math.sin(rat.actionTimer * 20);
  if (rat.court && !rat.court.line.length) light *= 1.5 + 0.3 * Math.sin(rat.actionTimer * 6); // sola: brilla, es el momento
  const [fr, fg, fb] = rat.health > rat.maxHealth ? FED_TINT : [1, 1, 1];
  return new Color4(r * fr * light, g * fg * light, b * fb * light, rat.type.shy ? SHY_ALPHA : 1);
}

const isDeaf = (rat: Rat) => !!rat.type.gear && !!GEAR[rat.type.gear].deaf;

/** La Reina con alguna de su fila viva: no recibe daño. */
const isCovered = (rat: Rat) => !!rat.court?.line.some((other) => other.health > 0);

/** Si un tiro no le hace nada: la Reina cubierta o las del Rey que no llevan la corona. */
export const isImmune = (rat: Rat) => isCovered(rat) || (!!rat.ring && !rat.wears);

const isLeader = (rat: Rat) => rat.conga?.line[0] === rat;

/** Frena o retoma el baile, sin saltar de cuadro. */
function setStill(rat: Rat, still: boolean): void {
  if (rat.still === still) return;
  rat.still = still;
  const { sprite } = rat;
  if (still) return sprite.stopAnimation();
  const frame = sprite.cellIndex;
  sprite.playAnimation(0, FRAME_COUNT - 1, true, FRAME_MS);
  sprite.cellIndex = frame;
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

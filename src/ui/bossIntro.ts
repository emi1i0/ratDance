import { CHARACTERS, type CharacterId } from "../data/characters";
import { RAT_TYPES, type BossType, type RatType } from "../data/rats";
import { FRAME_COUNT, FRAME_MS } from "../scene/ratSheet";
import { drawPortrait } from "./portrait";
import { bossScreen } from "./screens";

const DURATION = 3; // segundos en total, contando la salida
const LEAVE = 0.28; // lo que tarda en abrirse el afiche (igual que en el CSS)
const SKIP_AFTER = 0.6; // antes de esto no se saltea: el click puede ser de la oleada anterior

/** Presentación de una jefa: afiche de pelea entre tu personaje y ella. `Game` la avanza cuadro a cuadro. */
export class BossIntro {
  private time = 0;
  private cast: RatType[]; // la jefa y quienes la acompañan, de adelante para atrás

  constructor(private overlay: HTMLElement, boss: BossType, private character: CharacterId, private calm: boolean) {
    this.cast = [boss];
    if (boss.twins) this.cast.push(boss);
    if (boss.throws) for (let i = 0; i < boss.throws.count; i++) this.cast.push(RAT_TYPES[boss.throws.type]);
    const uncrowned = { ...boss, wears: undefined };
    if (boss.ring) this.cast.push(uncrowned, uncrowned);
    if (boss.court) this.cast.push(RAT_TYPES[boss.court.type], RAT_TYPES[boss.court.type]);
    overlay.style.setProperty("--boss", boss.boss.color);
    overlay.innerHTML = bossScreen(boss, this.cast.length, CHARACTERS[character].name);
    this.draw();
  }

  /** Devuelve true cuando terminó. */
  update(dt: number): boolean {
    this.time += dt;
    this.overlay.firstElementChild!.classList.toggle("leaving", this.time >= DURATION - LEAVE);
    if (!this.calm) this.draw();
    return this.time >= DURATION;
  }

  skip(): void {
    if (this.time >= SKIP_AFTER) this.time = Math.max(this.time, DURATION - LEAVE);
  }

  private draw(): void {
    const frame = Math.floor((this.time * 1000) / FRAME_MS) % FRAME_COUNT;
    const [player, ...bosses] = this.overlay.querySelectorAll("canvas");
    drawPortrait(player, frame, [1, 1, 1], CHARACTERS[this.character].accessory);
    bosses.forEach((canvas, i) => drawPortrait(canvas, frame, this.cast[i].tint, this.cast[i].wears));
  }
}

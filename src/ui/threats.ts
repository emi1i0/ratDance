import type { PlayerView } from "../systems/PlayerView";
import type { Rat, RatSystem } from "../systems/RatSystem";

const WARN_DISTANCE = 12; // desde acá se avisa de una rata fuera de la vista (las jefas y la VIP, siempre)
const SOUND_DISTANCE = 9; // desde acá suena, una vez por rata
const SOUND_GAP = 0.25; // segundos mínimos entre avisos sonoros
const MAX_ARROWS = 6;
const MIN_SEPARATION = 0.4; // radianes: dos ratas más juntas que esto comparten flecha

/** Flechas alrededor de la mira y pasitos en estéreo para las ratas que se acercan fuera de la vista. */
export class Threats {
  private arrows: HTMLElement[] = [];
  private heard = new WeakSet<Rat>();
  private soundTimer = 0;

  constructor(
    root: HTMLElement,
    private player: PlayerView,
    private rats: RatSystem,
    /** `pan` va de -1 (izquierda) a 1 (derecha); `behind`, si está más atrás que al costado. */
    private onApproach: (pan: number, behind: boolean) => void,
  ) {
    for (let i = 0; i < MAX_ARROWS; i++) {
      const arrow = document.createElement("i");
      root.append(arrow);
      this.arrows.push(arrow);
    }
  }

  update(dt: number): void {
    this.soundTimer -= dt;
    const hidden = this.rats.rats
      .map((rat) => {
        const { x, z } = rat.sprite.position;
        return { rat, distance: Math.hypot(x, z), angle: this.player.angleTo(x, z) };
      })
      .filter(({ rat, distance }) => {
        const near = distance <= WARN_DISTANCE || rat.type.boss || rat.type.flees;
        return near && !this.player.sees(rat.sprite.position);
      })
      .sort((a, b) => a.distance - b.distance);

    const shown: typeof hidden = [];
    for (const threat of hidden) {
      if (shown.length === MAX_ARROWS) break;
      if (shown.every((other) => angleBetween(other.angle, threat.angle) > MIN_SEPARATION)) shown.push(threat);
    }
    this.arrows.forEach((arrow, i) => {
      const threat = shown[i];
      arrow.classList.toggle("on", !!threat);
      if (!threat) return;
      const closeness = 1 - Math.min(1, threat.distance / WARN_DISTANCE); // 0 lejos, 1 encima
      arrow.style.setProperty("--angle", `${threat.angle}rad`);
      arrow.style.setProperty("--closeness", closeness.toFixed(2));
      arrow.classList.toggle("boss", !!threat.rat.type.boss);
      arrow.classList.toggle("vip", !!threat.rat.type.flees);
    });

    const next = hidden.find(({ rat, distance }) => distance <= SOUND_DISTANCE && !rat.type.flees && !this.heard.has(rat));
    if (next && this.soundTimer <= 0) {
      this.heard.add(next.rat);
      this.soundTimer = SOUND_GAP;
      this.onApproach(Math.sin(next.angle), Math.abs(next.angle) > (Math.PI * 2) / 3);
    }
  }
}

function angleBetween(a: number, b: number): number {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return Math.min(d, Math.PI * 2 - d);
}

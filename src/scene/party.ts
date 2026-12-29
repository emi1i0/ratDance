import type { Scene } from "@babylonjs/core/scene";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Sprite } from "@babylonjs/core/Sprites/sprite";
import { SpriteManager } from "@babylonjs/core/Sprites/spriteManager";
import { RAT_TYPES, type RatTypeId } from "../data/rats";
import { CELL_SIZE, FRAME_COUNT, FRAME_MS, ratSheetUrl } from "./ratSheet";
import { noise } from "./textures";

// Rondas de ratas alrededor del jugador, de adentro hacia afuera.
const RINGS: { radius: number; count: number; types: RatTypeId[] }[] = [
  { radius: 5.5, count: 8, types: ["common", "runner"] },
  { radius: 8.5, count: 13, types: ["common", "chonk", "common", "conga"] },
  { radius: 12, count: 19, types: ["common", "bat", "common", "chonk", "vip"] },
  { radius: 16, count: 24, types: ["common", "runner", "chonk", "common", "bat"] },
  { radius: 20, count: 3, types: ["thrower", "djBoss", "twins"] },
];
const BRIGHTNESS = 1.4; // como en la partida: que resalten del fondo
const PATH = 4.2; // medio ancho del pasillo que abren hacia la ratonera
const STEP_ASIDE = 7; // más alto = se corren más rápido

/** La fiesta del menú: ratas que bailan todas a la vez, sin atacar. Son solo decorado. */
export class Party {
  private dancers: { sprite: Sprite; home: number; aside: number }[] = []; // x en su lugar y x corrida

  constructor(scene: Scene) {
    const total = RINGS.reduce((sum, ring) => sum + ring.count, 0);
    const manager = new SpriteManager("party", ratSheetUrl, total, CELL_SIZE, scene, 0.01, Texture.NEAREST_SAMPLINGMODE);
    RINGS.forEach(({ radius, count, types }, ring) => {
      for (let i = 0; i < count; i++) {
        const { size, tint } = RAT_TYPES[types[i % types.length]];
        const angle = ((i + ring * 0.5 + noise(ring * 40 + i) * 0.4) / count) * Math.PI * 2;
        const sprite = new Sprite("dancer", manager);
        sprite.size = size;
        sprite.position = new Vector3(Math.sin(angle) * radius, size * 0.47, Math.cos(angle) * radius);
        sprite.color = new Color4(tint[0] * BRIGHTNESS, tint[1] * BRIGHTNESS, tint[2] * BRIGHTNESS, 1);
        const { x, z } = sprite.position;
        const inTheWay = z > 0 && Math.abs(x) < PATH; // la ratonera grande está en +Z
        this.dancers.push({ sprite, home: x, aside: inTheWay ? (x < 0 ? -PATH : PATH) : x });
      }
    });
  }

  setVisible(visible: boolean): void {
    if (visible === this.dancers[0].sprite.isVisible && this.dancers[0].sprite.animationStarted) return;
    for (const { sprite, home } of this.dancers) {
      sprite.isVisible = visible;
      sprite.position.x = home;
      // Arrancan todas en el mismo cuadro: es una coreografía.
      if (visible) sprite.playAnimation(0, FRAME_COUNT - 1, true, FRAME_MS);
    }
  }

  /** Con `opening` se corren para dejar pasar hacia la ratonera. */
  update(dt: number, opening: boolean): void {
    const step = 1 - Math.exp(-STEP_ASIDE * dt);
    for (const { sprite, home, aside } of this.dancers) sprite.position.x += ((opening ? aside : home) - sprite.position.x) * step;
  }
}

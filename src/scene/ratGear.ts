import type { Scene } from "@babylonjs/core/scene";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Sprite } from "@babylonjs/core/Sprites/sprite";
import { SpriteManager } from "@babylonjs/core/Sprites/spriteManager";
import { RAT_HEAD } from "../data/ratHead";
import type { Rat } from "../systems/RatSystem";
import { ACCESSORIES, ACCESSORY_SIZE, type AccessoryId, FOREHEAD, paintAccessory } from "./accessories";
import { CELL_SIZE } from "./ratSheet";

const MAX_WORN = 60;
const IDS = Object.keys(ACCESSORIES) as AccessoryId[];
const wornBy = ({ type, armor, wears }: Rat) => (type.gear === "shades" && armor <= 0 ? undefined : (type.gear ?? wears));

/**
 * Lo que llevan puesto las ratas de la partida. Son sprites, como ellas: miran solos a la cámara y van todos
 * en un solo dibujo. Se guía por la lista de ratas vivas: la que se fue pierde el suyo sin que nadie avise.
 */
export class RatGear {
  private manager: SpriteManager;
  private worn = new Map<Rat, Sprite>();

  constructor(private scene: Scene) {
    const canvas = document.createElement("canvas");
    canvas.width = ACCESSORY_SIZE * IDS.length;
    canvas.height = ACCESSORY_SIZE;
    const ctx = canvas.getContext("2d")!;
    IDS.forEach((id, i) => paintAccessory(ctx, id, i * ACCESSORY_SIZE));
    this.manager = new SpriteManager("gear", canvas.toDataURL(), MAX_WORN, ACCESSORY_SIZE, scene, 0.01, Texture.NEAREST_SAMPLINGMODE);
  }

  /** Va después de mover y matar ratas. */
  update(rats: readonly Rat[]): void {
    const wearing = new Set(rats.filter(wornBy));
    for (const [rat, sprite] of this.worn) {
      if (wearing.has(rat)) continue;
      sprite.dispose();
      this.worn.delete(rat);
    }
    const camera = this.scene.activeCamera!;
    // Un sprite se dibuja paralelo a la pantalla: para correrlo hay que usar los ejes de la cámara.
    const right = camera.getDirection(Vector3.Right());
    const up = camera.getDirection(Vector3.Up());
    const forward = camera.getDirection(Vector3.Forward());
    for (const rat of wearing) {
      let sprite = this.worn.get(rat);
      if (!sprite) {
        if (this.worn.size >= MAX_WORN) return;
        sprite = new Sprite("gear", this.manager);
        sprite.cellIndex = IDS.indexOf(wornBy(rat)!);
        this.worn.set(rat, sprite);
      }
      const { position, width, height, cellIndex, color } = rat.sprite;
      const [x, y, tilt] = RAT_HEAD[cellIndex];
      sprite.width = (width * ACCESSORY_SIZE) / CELL_SIZE;
      sprite.height = (height * ACCESSORY_SIZE) / CELL_SIZE;
      sprite.position
        .copyFrom(position)
        .addInPlace(right.scale((x / CELL_SIZE - 0.5) * width))
        .addInPlace(up.scale((0.5 - (y + FOREHEAD) / CELL_SIZE) * height))
        .subtractInPlace(forward.scale(0.05)); // apenas adelante de la rata
      sprite.angle = -Math.atan(tilt);
      const light = Math.min(1, Math.max(color.r, color.g, color.b)); // sale de la ratonera a oscuras, como ella
      sprite.color = new Color4(light, light, light, color.a);
    }
  }
}

import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import type { Sprite } from "@babylonjs/core/Sprites/sprite";
import { RAT_HEAD } from "../data/ratHead";
import { CELL_SIZE } from "./ratSheet";
import { pixelMaterial } from "./textures";

// Lo que lleva puesto la rata del meme. Cada accesorio es un papelito pintado a la misma escala que el
// sprite: su centro va en la frente (FOREHEAD píxeles bajo las orejas) y sigue el baile cuadro a cuadro.

export const ACCESSORY_SIZE = 64; // píxeles del papelito
export const FOREHEAD = 8;

export type AccessoryId = "rambo" | "chefHat" | "shades" | "headphones" | "crown";

type Rect = [color: string, x: number, y: number, width: number, height: number]; // desde el centro, y hacia abajo

export const ACCESSORIES: Record<AccessoryId, Rect[]> = {
  rambo: [
    ["#7d0f16", -15, -2, 30, 6],
    ["#e0242f", -15, -2, 30, 4], // vincha
    ["#e0242f", 14, -1, 4, 5], // nudo
    ["#e0242f", 17, 2, 3, 8],
    ["#b3161f", 20, 4, 3, 10],
    ["#1c1a22", -9, 6, 6, 2], // ceño
    ["#1c1a22", 3, 6, 6, 2],
  ],
  chefHat: [
    ["#c9c3b4", -12, -7, 24, 7],
    ["#ffffff", -12, -7, 22, 5],
    ["#c9c3b4", -15, -20, 30, 13],
    ["#ffffff", -15, -20, 26, 11],
    ["#ffffff", -10, -24, 18, 5],
    ["#c9c3b4", -5, -17, 2, 9],
    ["#c9c3b4", 4, -17, 2, 9],
  ],
  shades: [
    ["#08070b", -15, 2, 30, 3],
    ["#08070b", -13, 2, 12, 8],
    ["#08070b", 1, 2, 12, 8],
    ["#7f8aa8", -11, 4, 3, 2], // reflejo
    ["#7f8aa8", 3, 4, 3, 2],
  ],
  crown: [
    ["#b8740f", -13, -8, 26, 9],
    ["#ffc93c", -13, -8, 26, 6],
    ["#ffc93c", -13, -15, 5, 8], // puntas
    ["#ffc93c", -3, -18, 6, 11],
    ["#ffc93c", 8, -15, 5, 8],
    ["#ff2bd6", -12, -18, 3, 3], // piedras
    ["#2ef2ff", -2, -21, 4, 3],
    ["#ff2bd6", 9, -18, 3, 3],
    ["#e0242f", -2, -6, 4, 3],
  ],
  headphones: [
    ["#2ef2ff", -14, -13, 28, 4], // arco
    ["#2ef2ff", -17, -10, 4, 10],
    ["#2ef2ff", 13, -10, 4, 10],
    ["#17131c", -20, -1, 8, 13],
    ["#ff2bd6", -20, 1, 4, 9],
    ["#17131c", 12, -1, 8, 13],
    ["#ff2bd6", 16, 1, 4, 9],
  ],
};

/** Pinta un accesorio en un cuadrado que empieza en `left`. */
export function paintAccessory(ctx: Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect">, id: AccessoryId, left = 0): void {
  for (const [color, x, y, width, height] of ACCESSORIES[id]) {
    ctx.fillStyle = color;
    ctx.fillRect(left + ACCESSORY_SIZE / 2 + x, ACCESSORY_SIZE / 2 + y, width, height);
  }
}

/** El de la armería: un plano suelto, para una cámara fija. En la partida se usa `RatGear`. */
export class Accessory {
  private plane: Mesh;
  private material: StandardMaterial;

  constructor(scene: Scene, id: AccessoryId, private sprite: Sprite) {
    this.material = pixelMaterial(scene, id, ACCESSORY_SIZE, (ctx) => paintAccessory(ctx, id));
    this.material.diffuseTexture!.hasAlpha = true; // lo no pintado queda calado
    this.material.disableLighting = true; // como los sprites: no recibe luz
    this.plane = CreatePlane(id, { size: 1 }, scene);
    this.plane.material = this.material;
  }

  setVisible(visible: boolean, silhouette = false): void {
    this.plane.setEnabled(visible);
    this.material.emissiveColor = silhouette ? Color3.Black() : Color3.White();
  }

  /** Lo acomoda en la cabeza según el cuadro del baile. La cámara tiene que mirar hacia +Z. */
  update(): void {
    const { position, width, height, cellIndex } = this.sprite;
    const [x, y, tilt] = RAT_HEAD[cellIndex];
    this.plane.scaling.set((width * ACCESSORY_SIZE) / CELL_SIZE, (height * ACCESSORY_SIZE) / CELL_SIZE, 1);
    this.plane.position.set(
      position.x + (x / CELL_SIZE - 0.5) * width,
      position.y + (0.5 - (y + FOREHEAD) / CELL_SIZE) * height,
      position.z - 0.02, // apenas adelante de la rata
    );
    this.plane.rotation.z = -Math.atan(tilt);
  }
}

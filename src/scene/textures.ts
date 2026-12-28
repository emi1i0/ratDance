import "@babylonjs/core/Engines/Extensions/engine.dynamicTexture"; // habilita DynamicTexture con imports por archivo
import type { Scene } from "@babylonjs/core/scene";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";

type Painter = (ctx: CanvasRenderingContext2D, size: number) => void;

/** Textura chica pintada por código. NEAREST: los píxeles se ven duros, como en PS1. */
export function pixelTexture(scene: Scene, name: string, size: number, paint: Painter): DynamicTexture {
  // DynamicTexture: textura respaldada por un canvas 2D (como CanvasTexture en three.js).
  const texture = new DynamicTexture(name, size, scene, false, Texture.NEAREST_SAMPLINGMODE);
  paint(texture.getContext() as CanvasRenderingContext2D, size);
  texture.update();
  return texture;
}

/** Material mate con textura pintada por código. */
export function pixelMaterial(scene: Scene, name: string, size: number, paint: Painter): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.specularColor = Color3.Black();
  material.diffuseTexture = pixelTexture(scene, name, size, paint);
  return material;
}

/** Fondo liso con píxeles sueltos más claros y más oscuros. */
export function speckle(color: string, amount = 0.25): Painter {
  return (ctx, size) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < size * size * amount; i++) {
      ctx.fillStyle = i % 2 ? "rgba(0,0,0,0.18)" : "rgba(255,255,255,0.14)";
      ctx.fillRect(Math.floor(noise(i) * size), Math.floor(noise(i + 999) * size), 1, 1);
    }
  };
}

/** Tablas de madera. */
export const woodPaint: Painter = (ctx, size) => {
  speckle("#6b4326")(ctx, size);
  ctx.fillStyle = "#3a2113";
  for (let y = 0; y < size; y += 8) ctx.fillRect(0, y, size, 1); // juntas entre tablas
};

/** Queso con agujeros. */
export const cheesePaint: Painter = (ctx, size) => {
  speckle("#ffc93c", 0.1)(ctx, size);
  ctx.fillStyle = "#c07f12";
  for (const [x, y, r] of [[7, 8, 4], [22, 6, 3], [15, 19, 5], [27, 23, 3], [5, 27, 3]]) ctx.fillRect(x - r / 2, y - r / 2, r, r);
};

/** Tostada de frente: miga dorada con borde de corteza. */
export const toastPaint: Painter = (ctx, size) => {
  speckle("#e0a24e")(ctx, size);
  ctx.strokeStyle = "#8a4b1c";
  ctx.lineWidth = size / 6;
  ctx.strokeRect(0, 0, size, size);
};

/** Número pseudoaleatorio fijo (0 a 1) para cada n: el escenario sale siempre igual. */
export function noise(n: number): number {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

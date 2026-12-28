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

/** Número pseudoaleatorio fijo (0 a 1) para cada n: el escenario sale siempre igual. */
export function noise(n: number): number {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { createDisco } from "./disco";
import { createPantry } from "./pantry";

/** Alacena discoteca. Devuelve la función que anima las luces en cada frame (`dark` apaga los focos; `blackout`, casi todo). */
export function createEnvironment(scene: Scene): (dt: number, dark: boolean, blackout: boolean) => void {
  // Luz ambiente que ilumina desde "arriba" con un color de suelo para las caras de abajo
  // (equivalente a HemisphereLight de three.js). Tenue: el color lo ponen los focos.
  const light = new HemisphericLight("light", new Vector3(0.3, 1, 0.2), scene);
  light.groundColor = new Color3(0.4, 0.25, 0.5);

  createPantry(scene);
  const updateDisco = createDisco(scene);
  return (dt, dark, blackout) => {
    light.intensity = blackout ? 0.12 : 0.55;
    updateDisco(dt, dark, blackout);
  };
}

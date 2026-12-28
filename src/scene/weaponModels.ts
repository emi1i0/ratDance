import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { extrudeFlat } from "./shapes";
import { cheesePaint, pixelMaterial, speckle, woodPaint } from "./textures";

// Armas low-poly armadas por código, apuntando a +Z y con el origen en el medio del cuerpo.
// Se dibujan a 360 líneas: importa la silueta, no el detalle.

export interface WeaponModel {
  root: TransformNode;
  squash: TransformNode; // la parte que se achica con cada tiro
}

export type WeaponModelId = "cheeseGun";

export const WEAPON_MODELS: Record<WeaponModelId, (scene: Scene) => WeaponModel> = { cheeseGun: createCheeseGun };

/** Cuña de queso con caño de lata y mango de madera. */
function createCheeseGun(scene: Scene): WeaponModel {
  const cheese = pixelMaterial(scene, "gunCheese", 32, cheesePaint);
  const metal = pixelMaterial(scene, "gunMetal", 16, speckle("#a9adb8"));
  const wood = pixelMaterial(scene, "gunWood", 32, woodPaint);
  const hole = pixelMaterial(scene, "gunHole", 16, speckle("#a8660c"));
  // Brillo propio: los focos apuntan a las paredes y no llegan al jugador.
  for (const material of [cheese, metal, wood, hole]) material.emissiveColor = new Color3(0.4, 0.4, 0.4);

  const root = new TransformNode("cheeseGun", scene);
  const squash = new TransformNode("cheeseGunBody", scene);
  squash.parent = root;
  const add = (mesh: Mesh, material: StandardMaterial, parent: TransformNode, x: number, y: number, z: number): Mesh => {
    mesh.convertToFlatShadedMesh();
    mesh.material = material;
    mesh.parent = parent;
    mesh.position.set(x, y, z);
    // Grupo 1: se dibuja después de toda la escena y encima, así el arma no se mete en las ratas.
    mesh.renderingGroupId = 1;
    return mesh;
  };

  // Perfil de la cuña visto de costado: fina atrás y alta adelante, así desde atrás se ve la cara
  // inclinada de arriba. Se gira para que apunte a +Z.
  const profile = [[-0.3, -0.1], [0.24, -0.1], [0.24, 0.12], [-0.3, -0.05], [-0.3, -0.1]].map(([x, y]) => new Vector3(x, y, 0));
  add(extrudeFlat(scene, profile, 0.24, 0.3), cheese, squash, 0, 0, 0).rotation.y = -Math.PI / 2;

  const tube = (height: number, diameter: number) => CreateCylinder("tube", { height, diameter, tessellation: 8 }, scene);
  // Agujeros: discos hundidos en la cara de arriba, con su misma inclinación.
  const slope = Math.atan2(0.17, 0.54);
  for (const [x, z, diameter] of [[-0.05, 0.12, 0.09], [0.06, 0, 0.07], [-0.04, -0.12, 0.06], [0.07, 0.17, 0.05]]) {
    add(tube(0.01, diameter), hole, squash, x, -0.05 + (z + 0.3) * Math.tan(slope), z).rotation.x = -slope;
  }
  add(tube(0.34, 0.1), metal, root, 0, 0.02, 0.38).rotation.x = Math.PI / 2;
  add(tube(0.06, 0.15), metal, root, 0, 0.02, 0.53).rotation.x = Math.PI / 2;
  add(CreateBox("grip", { width: 0.09, height: 0.28, depth: 0.11 }, scene), wood, root, 0, -0.2, -0.1).rotation.x = 0.3;
  return { root, squash };
}

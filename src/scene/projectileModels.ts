import "@babylonjs/core/Meshes/instancedMesh"; // habilita createInstance con imports por archivo
import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreatePolyhedron } from "@babylonjs/core/Meshes/Builders/polyhedronBuilder";
import { extrudeFlat, toastOutline } from "./shapes";
import { cheesePaint, pixelMaterial, speckle, toastPaint } from "./textures";

// Lo que tira cada arma. Solo es el dibujo: la colisión es un punto, así que el tamaño no cambia el juego.

export type ProjectileId = "cheese" | "crumb" | "toothpick" | "toast" | "record";

interface ProjectileDef {
  spin: number; // radianes por segundo que gira en el aire; 0 = vuela derecho
  chip: number; // tamaño de los pedacitos que saltan al pegar, relativo al proyectil
  paint: Parameters<typeof pixelMaterial>[3];
  build: (scene: Scene) => Mesh; // apuntando a +Z
}

export const PROJECTILES: Record<ProjectileId, ProjectileDef> = {
  cheese: {
    spin: 14,
    chip: 0.45,
    paint: cheesePaint,
    build: (scene) => {
      const wedge = [[-0.13, -0.08], [0.13, -0.08], [0.13, 0.09], [-0.13, -0.08]].map(([x, y]) => new Vector3(x, y, 0));
      return extrudeFlat(scene, wedge, 0.14, 0.14);
    },
  },
  crumb: {
    spin: 20,
    chip: 0.6,
    paint: speckle("#f0cf92"),
    // Octaedro deforme: una miga despareja.
    build: (scene) => CreatePolyhedron("crumb", { type: 1, sizeX: 0.08, sizeY: 0.055, sizeZ: 0.1 }, scene),
  },
  toothpick: {
    spin: 0,
    chip: 0.3,
    paint: speckle("#f3dca6", 0.1),
    build: (scene) => {
      const mesh = CreateCylinder("toothpick", { height: 1, diameterBottom: 0.07, diameterTop: 0, tessellation: 6 }, scene);
      mesh.rotation.x = Math.PI / 2; // el cilindro nace parado
      return mesh.bakeCurrentTransformIntoVertices(); // deja el giro fijo en la forma
    },
  },
  record: {
    spin: 0,
    chip: 0.22,
    paint: speckle("#3a3348", 0.4),
    build: (scene) => CreateCylinder("record", { height: 0.05, diameter: 0.75, tessellation: 10 }, scene),
  },
  toast: {
    spin: 9,
    chip: 0.4,
    paint: toastPaint,
    build: (scene) => extrudeFlat(scene, toastOutline(0.36), 0.09, 0.18),
  },
};

const templates = new Map<ProjectileId, Mesh>();

/** Copia liviana del proyectil: las instancias comparten geometría y material (como InstancedMesh). */
export function createProjectile(scene: Scene, id: ProjectileId): AbstractMesh {
  let template = templates.get(id);
  if (!template) {
    template = PROJECTILES[id].build(scene).convertToFlatShadedMesh();
    const material = pixelMaterial(scene, `projectile-${id}`, 32, PROJECTILES[id].paint);
    material.emissiveColor = new Color3(0.65, 0.65, 0.65); // brilla para seguirlo con la vista en lo oscuro
    template.material = material;
    template.isVisible = false; // el molde no se dibuja, sus copias sí
    templates.set(id, template);
  }
  return template.createInstance(id);
}

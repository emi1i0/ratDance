import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { extrudeFlat, toastOutline } from "./shapes";
import { cheesePaint, pixelMaterial, speckle, toastPaint, woodPaint } from "./textures";

// Armas low-poly armadas por código, apuntando a +Z y con el origen en el medio del cuerpo.
// Se dibujan a 360 líneas: importa la silueta, no el detalle.

export interface WeaponModel {
  root: TransformNode;
  squash: TransformNode; // la parte que se aplasta con cada tiro
  /** Recarga a la vista: 0 = recién disparada, 1 = lista. */
  setCharge?: (charge: number) => void;
}

export type WeaponModelId = "cheeseGun" | "crumbShotgun" | "toothpickCrossbow" | "toaster" | "vinyl";

export const WEAPON_MODELS: Record<WeaponModelId, (scene: Scene) => WeaponModel> = {
  cheeseGun: createCheeseGun,
  crumbShotgun: createCrumbShotgun,
  toothpickCrossbow: createToothpickCrossbow,
  toaster: createToaster,
  vinyl: createVinyl,
};

/** Cuña de queso con caño de lata y mango de madera. */
function createCheeseGun(scene: Scene): WeaponModel {
  const { root, squash, add, tube, box, material } = kit(scene, "cheeseGun");
  const cheese = material("cheese", 32, cheesePaint);
  const metal = material("metal", 16, metalPaint);
  const wood = material("wood", 32, woodPaint);
  const hole = material("hole", 16, speckle("#a8660c"));

  // Perfil de la cuña visto de costado: fina atrás y alta adelante, así desde atrás se ve la cara
  // inclinada de arriba. Se gira para que apunte a +Z.
  const profile = [[-0.3, -0.1], [0.24, -0.1], [0.24, 0.12], [-0.3, -0.05], [-0.3, -0.1]].map(([x, y]) => new Vector3(x, y, 0));
  add(extrudeFlat(scene, profile, 0.24, 0.3), cheese, squash, 0, 0, 0).rotation.y = -Math.PI / 2;

  // Agujeros: discos hundidos en la cara de arriba, con su misma inclinación.
  const slope = Math.atan2(0.17, 0.54);
  for (const [x, z, diameter] of [[-0.05, 0.12, 0.09], [0.06, 0, 0.07], [-0.04, -0.12, 0.06], [0.07, 0.17, 0.05]]) {
    add(tube(0.01, diameter), hole, squash, x, -0.05 + (z + 0.3) * Math.tan(slope), z).rotation.x = -slope;
  }
  add(tube(0.34, 0.1), metal, root, 0, 0.02, 0.38).rotation.x = Math.PI / 2;
  add(tube(0.06, 0.15), metal, root, 0, 0.02, 0.53).rotation.x = Math.PI / 2;
  add(box(0.09, 0.28, 0.11), wood, root, 0, -0.2, -0.1).rotation.x = 0.3;
  return { root, squash };
}

/** Pan flauta mordido con dos caños de lata. */
function createCrumbShotgun(scene: Scene): WeaponModel {
  const { root, squash, add, tube, box, material } = kit(scene, "crumbShotgun");
  const crust = material("crust", 32, speckle("#c8792e"));
  const crumb = material("crumb", 16, speckle("#f6e3b4"));
  const metal = material("metal", 16, metalPaint);

  add(tube(0.44, 0.24), crust, squash, 0, 0, 0.06).rotation.x = Math.PI / 2;
  add(tube(0.1, 0.24, 0.15), crust, squash, 0, 0, 0.33).rotation.x = Math.PI / 2;
  // Cortes en diagonal de la corteza.
  for (const z of [-0.04, 0.09, 0.22]) add(box(0.17, 0.02, 0.045), crumb, squash, 0, 0.112, z).rotation.y = 0.5;
  // Extremo mordido, del lado del jugador: miga despareja a la vista.
  add(tube(0.03, 0.2), crumb, squash, 0, 0, -0.17).rotation.x = Math.PI / 2;
  for (const [x, y, size] of [[-0.05, 0.05, 0.08], [0.05, 0.03, 0.06], [0, -0.05, 0.09]]) {
    add(box(size, size, 0.05), crumb, squash, x, y, -0.19).rotation.z = x * 9;
  }
  for (const x of [-0.055, 0.055]) {
    add(tube(0.36, 0.095), metal, root, x, 0.03, 0.5).rotation.x = Math.PI / 2;
    add(tube(0.04, 0.125), metal, root, x, 0.03, 0.67).rotation.x = Math.PI / 2;
  }
  return { root, squash };
}

/** Broche de ropa con dos palitos cruzados y un escarbadientes cargado. */
function createToothpickCrossbow(scene: Scene): WeaponModel {
  const { root, squash, add, tube, box, material } = kit(scene, "toothpickCrossbow");
  const wood = material("wood", 32, speckle("#d9a866"));
  const stick = material("stick", 32, woodPaint);
  const metal = material("metal", 16, metalPaint);
  const pick = material("pick", 16, speckle("#f3dca6", 0.1));

  // Las dos mitades del broche: juntas adelante, abiertas atrás.
  add(box(0.11, 0.055, 0.7), wood, squash, 0, 0.03, 0.05).rotation.x = 0.08;
  add(box(0.11, 0.055, 0.7), wood, squash, 0, -0.06, 0.05).rotation.x = -0.12;
  add(tube(0.17, 0.1), metal, root, 0, -0.01, 0.02).rotation.z = Math.PI / 2; // resorte
  for (const angle of [1.05, -1.05]) add(box(0.05, 0.04, 0.72), stick, root, 0, 0.045, 0.3).rotation.y = angle;
  add(box(0.07, 0.05, 0.07), metal, root, 0, 0.06, 0.3); // atadura del cruce

  const loaded = new TransformNode("toothpick", scene);
  loaded.parent = root;
  add(tube(0.56, 0.035), pick, loaded, 0, 0.1, 0.2).rotation.x = Math.PI / 2;
  add(tube(0.1, 0.035, 0), pick, loaded, 0, 0.1, 0.53).rotation.x = Math.PI / 2;

  // Elástico: dos tiras desde las puntas de los palitos hasta la cola del escarbadientes.
  const rubber = material("rubber", 16, speckle("#e23b4e", 0.1));
  const tips = [-0.31, 0.31].map((x) => new Vector3(x, 0.075, 0.48));
  const bands = tips.map(() => add(box(0.025, 0.025, 1), rubber, root, 0, 0, 0));
  for (const tip of tips) add(box(0.05, 0.05, 0.05), rubber, root, tip.x, tip.y, tip.z); // nudos

  const setCharge = (charge: number) => {
    // Suelto, el elástico queda recto entre las puntas; cargado, tira de la cola hacia atrás.
    const nock = new Vector3(0, 0.1, 0.48 - 0.56 * charge);
    bands.forEach((band, i) => {
      const reach = nock.subtract(tips[i]);
      band.position.copyFrom(tips[i]).addInPlace(reach.scale(0.5));
      band.rotation.set(-Math.atan2(reach.y, Math.hypot(reach.x, reach.z)), Math.atan2(reach.x, reach.z), 0);
      band.scaling.z = reach.length();
    });
    loaded.setEnabled(charge > 0);
    loaded.position.z = nock.z + 0.08; // el escarbadientes viaja apoyado en el elástico
  };
  setCharge(1);
  return { root, squash, setCharge };
}

/** Tostadora de lata con tapas rojas; las dos tostadas saltan al disparar y vuelven a asomarse. */
function createToaster(scene: Scene): WeaponModel {
  const { root, squash, add, tube, box, material } = kit(scene, "toaster");
  const metal = material("metal", 16, metalPaint);
  const red = material("red", 16, speckle("#d8402f", 0.1));
  const dark = material("dark", 16, speckle("#2a2028"));
  const toast = material("toast", 32, toastPaint);

  add(box(0.3, 0.24, 0.4), metal, squash, 0, -0.02, 0.05);
  for (const z of [-0.17, 0.27]) add(box(0.33, 0.27, 0.05), red, squash, 0, -0.02, z);
  for (const x of [-0.07, 0.07]) add(box(0.065, 0.01, 0.34), dark, squash, x, 0.102, 0.05); // ranuras
  add(box(0.04, 0.12, 0.012), dark, squash, 0.1, -0.02, -0.2); // riel de la palanca
  const lever = add(box(0.09, 0.035, 0.06), dark, root, 0.1, 0, -0.22);
  add(tube(0.03, 0.07), metal, squash, -0.08, -0.06, -0.2).rotation.x = Math.PI / 2; // perilla

  const toasts = new TransformNode("toasts", scene);
  toasts.parent = root;
  for (const x of [-0.07, 0.07]) {
    add(extrudeFlat(scene, toastOutline(0.28), 0.045, 0.14), toast, toasts, x, 0, 0.05).rotation.y = Math.PI / 2;
  }
  const setCharge = (charge: number) => {
    toasts.setEnabled(charge > 0);
    toasts.position.y = -0.04 + 0.17 * charge; // se van asomando por las ranuras
    lever.position.y = -0.06 + 0.1 * charge;
  };
  setCharge(1);
  return { root, squash, setCharge };
}

/** Tocadiscos de madera: el disco sale volando y aparece otro en el plato. */
function createVinyl(scene: Scene): WeaponModel {
  const { root, squash, add, tube, box, material } = kit(scene, "vinyl");
  const wood = material("wood", 32, woodPaint);
  const metal = material("metal", 16, metalPaint);
  const black = material("black", 16, speckle("#2b2536", 0.4));
  const label = material("label", 16, speckle("#ff4fa0", 0.1));

  add(box(0.42, 0.12, 0.46), wood, squash, 0, -0.06, 0.08);
  add(tube(0.02, 0.34), metal, squash, -0.02, 0.01, 0.1); // plato
  for (const x of [0.1, 0.16]) add(tube(0.03, 0.05), label, squash, x, -0.06, -0.16).rotation.x = Math.PI / 2; // perillas
  add(tube(0.07, 0.05), metal, root, 0.17, 0.03, 0.26); // brazo de la púa
  add(box(0.02, 0.02, 0.24), metal, root, 0.14, 0.07, 0.16).rotation.y = 0.3;

  const record = new TransformNode("record", scene);
  record.parent = root;
  add(tube(0.02, 0.38), black, record, 0, 0, 0);
  add(tube(0.026, 0.13), label, record, 0, 0, 0);
  const setCharge = (charge: number) => {
    record.setEnabled(charge > 0);
    record.position.set(-0.02, 0.035 + 0.12 * (1 - charge), 0.1); // baja hasta el plato
    record.rotation.y = charge * 5;
  };
  setCharge(1);
  return { root, squash, setCharge };
}

const metalPaint = speckle("#a9adb8");

/** Lo que comparten todos los modelos: nodos, formas básicas y materiales. */
function kit(scene: Scene, name: string) {
  const root = new TransformNode(name, scene);
  const squash = new TransformNode(`${name}Body`, scene);
  squash.parent = root;
  return {
    root,
    squash,
    add(mesh: Mesh, material: StandardMaterial, parent: TransformNode, x: number, y: number, z: number): Mesh {
      mesh.convertToFlatShadedMesh();
      mesh.material = material;
      mesh.parent = parent;
      mesh.position.set(x, y, z);
      // Grupo 1: se dibuja después de toda la escena y encima, así el arma no se mete en las ratas.
      mesh.renderingGroupId = 1;
      return mesh;
    },
    /** Cilindro de 8 caras; con `tip` se afina hacia arriba (adelante, una vez acostado). */
    tube: (height: number, diameter: number, tip = diameter): Mesh =>
      CreateCylinder("tube", { height, diameterBottom: diameter, diameterTop: tip, tessellation: 8 }, scene),
    box: (width: number, height: number, depth: number): Mesh => CreateBox("box", { width, height, depth }, scene),
    material(part: string, size: number, paint: Parameters<typeof pixelMaterial>[3]): StandardMaterial {
      const material = pixelMaterial(scene, `${name}-${part}`, size, paint);
      // Brillo propio: los focos apuntan a las paredes y no llegan al jugador.
      material.emissiveColor = new Color3(0.4, 0.4, 0.4);
      return material;
    },
  };
}

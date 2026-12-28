import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { ExtrudeShape } from "@babylonjs/core/Meshes/Builders/shapeBuilder";
import { HOLES, ROOM_HALF, SHELF_DEPTH, SHELF_HEIGHTS, SHELF_THICKNESS, type Hole } from "../data/room";
import { noise, pixelMaterial, speckle } from "./textures";

// La alacena vista desde el tamaño de una rata: todo es gigante. Las ratas salen de
// ratoneras en las paredes; los objetos van contra la pared y dejan libre el paso de cada una.
export const ROOM_HEIGHT = 24;
const ITEM_SPACING = 5.4;
const ITEMS_PER_ROW = 7;
const HOLE_CLEARANCE = 4; // a menos de esto de una ratonera no se apoya nada en el piso

/** Paredes, estantes y comida. Todo es estático: se fusiona en una malla por material. */
export function createPantry(scene: Scene): void {
  const wood = pixelMaterial(scene, "wood", 32, (ctx, size) => {
    speckle("#6b4326")(ctx, size);
    ctx.fillStyle = "#3a2113";
    for (let y = 0; y < size; y += 8) ctx.fillRect(0, y, size, 1); // juntas entre tablas
  });
  const wall = pixelMaterial(scene, "wall", 64, (ctx, size) => {
    speckle("#5a3350", 0.15)(ctx, size);
    ctx.fillStyle = "#351b35";
    for (let x = 0; x < size; x += 8) ctx.fillRect(x, 0, 1, size);
  });
  const cheese = pixelMaterial(scene, "cheese", 32, (ctx, size) => {
    speckle("#ffc93c", 0.1)(ctx, size);
    ctx.fillStyle = "#c07f12";
    for (const [x, y, r] of [[7, 8, 4], [22, 6, 3], [15, 19, 5], [27, 23, 3], [5, 27, 3]]) ctx.fillRect(x - r / 2, y - r / 2, r, r);
  });
  const bread = pixelMaterial(scene, "bread", 32, speckle("#e2b878"));
  const cookie = pixelMaterial(scene, "cookie", 32, (ctx, size) => {
    speckle("#b97a3d")(ctx, size);
    ctx.fillStyle = "#3b1d10";
    for (let i = 0; i < 14; i++) ctx.fillRect(Math.floor(noise(i) * 29), Math.floor(noise(i + 50) * 29), 3, 3);
  });
  const plaster = pixelMaterial(scene, "plaster", 16, speckle("#b08aa0"));
  const dark = new StandardMaterial("dark", scene);
  dark.disableLighting = true; // negro puro: el fondo de las ratoneras
  const metal = pixelMaterial(scene, "metal", 16, speckle("#a9adb8"));
  const labels = ["#d8402f", "#2f9e5b", "#2f6fd8", "#d857b0"].map((color, i) =>
    pixelMaterial(scene, `label${i}`, 32, (ctx, size) => {
      speckle(color, 0.08)(ctx, size);
      ctx.fillStyle = "#fff3d0";
      ctx.fillRect(0, 11, size, 10); // franja clara
      ctx.fillStyle = "#2a1633";
      for (let x = 2; x < size; x += 6) ctx.fillRect(x, 14, 4, 4); // "letras"
    }),
  );
  const contents = ["#9c2f3f", "#c98a1e", "#4c7a2c"].map((c, i) => pixelMaterial(scene, `jar${i}`, 16, speckle(c)));

  const parts: Mesh[] = [];
  const add = (mesh: Mesh, material: StandardMaterial, parent: TransformNode, x: number, y: number, z: number): Mesh => {
    mesh.material = material;
    mesh.parent = parent;
    mesh.position.set(x, y, z);
    parts.push(mesh);
    return mesh;
  };
  const cylinder = (height: number, diameter: number) => CreateCylinder("item", { height, diameter, tessellation: 8 }, scene);

  /** Un producto apoyado en el origen de `at`; `kind` elige cuál y `seed` lo hace variar. */
  const addItem = (at: TransformNode, kind: number, seed: number): void => {
    const label = labels[Math.floor(noise(seed) * labels.length)];
    if (kind === 0) {
      // Lata
      add(cylinder(3.6, 2.8), label, at, 0, 1.9, 0);
      add(cylinder(3.9, 2.5), metal, at, 0, 1.95, 0);
    } else if (kind === 1) {
      // Frasco
      const content = contents[Math.floor(noise(seed + 7) * contents.length)];
      add(cylinder(3.4, 2.6), content, at, 0, 1.7, 0);
      add(cylinder(0.7, 2.8), metal, at, 0, 3.75, 0);
    } else if (kind === 2) {
      // Caja de cereal
      add(CreateBox("item", { width: 3.4, height: 5, depth: 1.6 }, scene), label, at, 0, 2.5, 0);
    } else if (kind === 3) {
      add(slice(scene, triangle, 2.6, 1.6), cheese, at, 0, 1.3, 0);
    } else if (kind === 4) {
      add(slice(scene, roundedSquare, 1.9, 0.7), bread, at, 0, 1.9, 0);
    } else {
      add(slice(scene, circle, 2, 0.6), cookie, at, 0, 2, 0);
    }
  };

  for (let side = 0; side < 4; side++) {
    // TransformNode: nodo vacío para agrupar (como Group). Cada pared se arma mirando a +Z y se gira.
    const root = new TransformNode("side", scene);
    root.rotation.y = (side * Math.PI) / 2;

    const panel = CreateBox("wall", { width: ROOM_HALF * 2, height: ROOM_HEIGHT, depth: 1 }, scene);
    add(panel, wall, root, 0, ROOM_HEIGHT / 2, ROOM_HALF + 0.5);

    const shelfZ = ROOM_HALF - SHELF_DEPTH / 2;
    for (const y of SHELF_HEIGHTS) {
      add(CreateBox("shelf", { width: ROOM_HALF * 2, height: SHELF_THICKNESS, depth: SHELF_DEPTH }, scene), wood, root, 0, y, shelfZ);
    }
    for (const x of [-ROOM_HALF + 1, -6, 6]) {
      add(CreateBox("post", { width: 0.8, height: ROOM_HEIGHT, depth: SHELF_DEPTH }, scene), wood, root, x, ROOM_HEIGHT / 2, shelfZ);
    }

    HOLES.forEach((hole, i) => {
      add(archway(scene, hole, 0.5, side * 10 + i), plaster, root, hole.offset, 0, ROOM_HALF - 0.05);
      add(archway(scene, hole, 0, side * 10 + i), dark, root, hole.offset, 0, ROOM_HALF - 0.15);
    });

    [0, ...SHELF_HEIGHTS.map((y) => y + SHELF_THICKNESS / 2)].forEach((y, row) => {
      for (let i = 0; i < ITEMS_PER_ROW; i++) {
        const seed = side * 100 + row * 20 + i;
        if (noise(seed + 300) < 0.15) continue; // huecos, para que no parezca una grilla
        const x = (i - (ITEMS_PER_ROW - 1) / 2) * ITEM_SPACING + noise(seed + 400) - 0.5;
        if (row === 0 && HOLES.some((hole) => Math.abs(hole.offset - x) < HOLE_CLEARANCE)) continue;
        const at = new TransformNode("item", scene);
        at.parent = root;
        at.position.set(x, y, shelfZ);
        at.rotation.y = (noise(seed + 500) - 0.5) * 0.8;
        addItem(at, Math.floor(noise(seed + 600) * 6), seed);
      }
    });
  }

  const ceilingRoot = new TransformNode("ceiling", scene);
  add(CreateBox("ceiling", { width: ROOM_HALF * 2, height: 1, depth: ROOM_HALF * 2 }, scene), wood, ceilingRoot, 0, ROOM_HEIGHT + 0.5, 0);

  mergeByMaterial(parts);
}

/** Une las mallas que comparten material: pocas llamadas de dibujo en vez de cientos. */
function mergeByMaterial(parts: Mesh[]): void {
  for (const material of new Set(parts.map((mesh) => mesh.material))) {
    const merged = Mesh.MergeMeshes(parts.filter((mesh) => mesh.material === material), true, true);
    // Sombreado plano: cada cara con su propia normal, para que se noten los polígonos.
    merged?.convertToFlatShadedMesh();
    merged?.freezeWorldMatrix(); // no se mueve: Babylon no recalcula su posición por frame
  }
}

/** Contorno de una ratonera apoyada en el piso. `rim` la agranda para dibujar el borde roto de la pared. */
function archway(scene: Scene, hole: Hole, rim: number, seed: number): Mesh {
  const halfWidth = (hole.big ? 2.6 : 1.6) + rim;
  const height = (hole.big ? 7 : 3.6) + rim;
  const rough = hole.big ? 0.7 : 0.2; // la grande está rota a mordiscones
  const steps = 14;
  const shape = [new Vector3(-halfWidth, 0, 0)];
  for (let i = 0; i <= steps; i++) {
    // Medio óvalo sobre un tramo recto: la forma clásica de ratonera.
    const angle = Math.PI - (i / steps) * Math.PI;
    const bite = rough * noise(seed * 31 + i);
    const straight = height - halfWidth;
    shape.push(new Vector3(Math.cos(angle) * (halfWidth - bite), straight + Math.sin(angle) * (halfWidth - bite), 0));
  }
  shape.push(new Vector3(halfWidth, 0, 0), shape[0].clone());
  const path = [Vector3.Zero(), new Vector3(0, 0, 0.05)];
  return ExtrudeShape("hole", { shape, path, cap: Mesh.CAP_ALL, sideOrientation: Mesh.DOUBLESIDE }, scene);
}

// --- Comida mordida: el contorno se define por su radio en cada ángulo.

type Outline = (angle: number) => number;
const circle: Outline = () => 1;
const roundedSquare: Outline = (a) => (Math.cos(a) ** 6 + Math.sin(a) ** 6) ** (-1 / 6);
const triangle: Outline = (a) => {
  const third = (Math.PI * 2) / 3;
  const fromCorner = (((a - Math.PI / 2) % third) + third) % third;
  return 0.5 / Math.cos(fromCorner - third / 2);
};

const OUTLINE_POINTS = 36;
const BITE = { x: 0.85, y: 0.6, radius: 0.5 }; // círculo que falta, relativo al tamaño

/** Rebanada vertical con un mordisco arriba a la derecha. */
function slice(scene: Scene, outline: Outline, size: number, thickness: number): Mesh {
  const shape: Vector3[] = [];
  for (let i = 0; i <= OUTLINE_POINTS; i++) {
    const angle = (i / OUTLINE_POINTS) * Math.PI * 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    // Si el rayo desde el centro entra al círculo del mordisco, el contorno termina ahí.
    const along = dx * BITE.x + dy * BITE.y;
    const inside = along ** 2 - (BITE.x ** 2 + BITE.y ** 2 - BITE.radius ** 2);
    const bite = along > 0 && inside > 0 ? along - Math.sqrt(inside) : Infinity;
    const r = Math.min(outline(angle), bite) * size;
    shape.push(new Vector3(dx * r, dy * r, 0));
  }
  // ExtrudeShape: estira un contorno a lo largo de un camino (como ExtrudeGeometry).
  const path = [new Vector3(0, 0, -thickness / 2), new Vector3(0, 0, thickness / 2)];
  const mesh = ExtrudeShape(
    "item",
    { shape, path, cap: Mesh.CAP_ALL, sideOrientation: Mesh.DOUBLESIDE },
    scene,
  );
  // ExtrudeShape enrolla la textura en las tapas: la proyectamos de frente para que se vea derecha.
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const uvs: number[] = [];
  for (let i = 0; i < positions.length; i += 3) uvs.push(positions[i] / size / 2 + 0.5, positions[i + 1] / size / 2 + 0.5);
  mesh.setVerticesData(VertexBuffer.UVKind, uvs);
  return mesh;
}

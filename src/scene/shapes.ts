import type { Scene } from "@babylonjs/core/scene";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { ExtrudeShape } from "@babylonjs/core/Meshes/Builders/shapeBuilder";

/**
 * Contorno plano (en XY, cerrado) estirado a lo largo de Z, con la textura vista de frente.
 * `uvSize` es la mitad del ancho que cubre la textura.
 */
export function extrudeFlat(scene: Scene, shape: Vector3[], thickness: number, uvSize: number): Mesh {
  // ExtrudeShape: estira un contorno a lo largo de un camino (como ExtrudeGeometry).
  const path = [new Vector3(0, 0, -thickness / 2), new Vector3(0, 0, thickness / 2)];
  const mesh = ExtrudeShape("item", { shape, path, cap: Mesh.CAP_ALL, sideOrientation: Mesh.DOUBLESIDE }, scene);
  // ExtrudeShape enrolla la textura en las tapas: la proyectamos de frente para que se vea derecha.
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const uvs: number[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    uvs.push(positions[i] / uvSize / 2 + 0.5, positions[i + 1] / uvSize / 2 + 0.5);
  }
  mesh.setVerticesData(VertexBuffer.UVKind, uvs);
  return mesh;
}

/** Contorno de una tostada de `size` de ancho: base recta y la panza de arriba redondeada. */
export function toastOutline(size: number): Vector3[] {
  const points = [[-0.42, -0.5], [0.42, -0.5], [0.42, 0.1], [0.5, 0.25], [0.42, 0.45], [0.2, 0.5], [-0.2, 0.5], [-0.42, 0.45], [-0.5, 0.25], [-0.42, 0.1], [-0.42, -0.5]];
  return points.map(([x, y]) => new Vector3(x * size, y * size, 0));
}

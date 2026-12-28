import type { Scene } from "@babylonjs/core/scene";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";
import { createProjectile, PROJECTILES, type ProjectileId } from "../scene/projectileModels";

const CHIP_COUNT_KILL = 10;
const CHIP_COUNT_HIT = 3; // impacto que no mata
const CHIP_SPEED_MIN = 2;
const CHIP_SPEED_MAX = 6;
const CHIP_LIFETIME = 0.45; // segundos
const CHIP_SPIN = 15; // radianes por segundo
const GRAVITY = 15;
const BLAST_TIME = 0.28; // segundos

interface Chip {
  mesh: AbstractMesh;
  velocity: Vector3;
  size: number;
  age: number;
}

/** Feedback de impacto: pedacitos del proyectil en el mundo + hitmarker en la mira. */
export class HitEffects {
  private chips: Chip[] = [];
  private blasts: { mesh: Mesh; radius: number; age: number }[] = [];
  private blastMaterial?: StandardMaterial;

  constructor(private scene: Scene, private hitmarker: HTMLElement) {}

  hit(position: Vector3, killed: boolean, projectile: ProjectileId, critical: boolean): void {
    const count = killed ? CHIP_COUNT_KILL : CHIP_COUNT_HIT;
    for (let i = 0; i < count; i++) {
      const mesh = createProjectile(this.scene, projectile);
      const size = PROJECTILES[projectile].chip * (0.7 + Math.random() * 0.6);
      mesh.scaling.setAll(size);
      mesh.rotation.set(Math.random() * 6, Math.random() * 6, 0);
      mesh.position = position.clone();
      // Dirección al azar, sesgada hacia arriba para que "salten".
      const dir = new Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize();
      const speed = CHIP_SPEED_MIN + Math.random() * (CHIP_SPEED_MAX - CHIP_SPEED_MIN);
      this.chips.push({ mesh, velocity: dir.scale(speed), size, age: 0 });
    }

    this.hitmarker.classList.toggle("critical", critical);
    // Reiniciar la animación CSS: sacar la clase, forzar reflow y volver a ponerla.
    this.hitmarker.classList.remove("show");
    void this.hitmarker.offsetWidth;
    this.hitmarker.classList.add("show");
  }

  /** Explosión: una bola facetada que crece hasta el radio real del daño y se desvanece. */
  explode(center: Vector3, radius: number): void {
    if (!this.blastMaterial) {
      this.blastMaterial = new StandardMaterial("blast", this.scene);
      this.blastMaterial.disableLighting = true;
      this.blastMaterial.emissiveColor = new Color3(1, 0.62, 0.2);
    }
    const mesh = CreateIcoSphere("blast", { radius: 1, subdivisions: 1 }, this.scene);
    mesh.material = this.blastMaterial;
    mesh.position = center.clone();
    this.blasts.push({ mesh, radius, age: 0 });
  }

  update(dt: number): void {
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const { mesh, radius } = this.blasts[i];
      const t = (this.blasts[i].age += dt) / BLAST_TIME;
      if (t >= 1) {
        mesh.dispose();
        this.blasts.splice(i, 1);
        continue;
      }
      mesh.scaling.setAll(radius * (1 - (1 - t) ** 3)); // rápido al principio
      mesh.visibility = 0.75 * (1 - t); // visibility: opacidad propia de cada malla
    }
    for (let i = this.chips.length - 1; i >= 0; i--) {
      const s = this.chips[i];
      s.age += dt;
      if (s.age >= CHIP_LIFETIME) {
        s.mesh.dispose();
        this.chips.splice(i, 1);
        continue;
      }
      s.velocity.y -= GRAVITY * dt;
      s.mesh.position.addInPlace(s.velocity.scale(dt));
      s.mesh.rotation.x += CHIP_SPIN * dt;
      s.mesh.scaling.setAll(s.size * (1 - s.age / CHIP_LIFETIME)); // se encogen hasta desaparecer
    }
  }
}

import type { Scene } from "@babylonjs/core/scene";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { createProjectile, PROJECTILES, type ProjectileId } from "../scene/projectileModels";

const CHIP_COUNT_KILL = 10;
const CHIP_COUNT_HIT = 3; // impacto que no mata
const CHIP_SPEED_MIN = 2;
const CHIP_SPEED_MAX = 6;
const CHIP_LIFETIME = 0.45; // segundos
const CHIP_SPIN = 15; // radianes por segundo
const GRAVITY = 15;

interface Chip {
  mesh: AbstractMesh;
  velocity: Vector3;
  size: number;
  age: number;
}

/** Feedback de impacto: pedacitos del proyectil en el mundo + hitmarker en la mira. */
export class HitEffects {
  private chips: Chip[] = [];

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

  update(dt: number): void {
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

import type { Scene } from "@babylonjs/core/scene";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { WeaponDef } from "../data/weapons";
import { createProjectile, PROJECTILES } from "../scene/projectileModels";
import type { PlayerView } from "./PlayerView";
import { feetHeight, hitHeight, hitRadius, type Rat, type RatSystem } from "./RatSystem";

// Un click corto durante la espera se ignora, salvo que falte menos que esto (apenas adelantado).
const CLICK_BUFFER = 0.08; // segundos
const MUZZLE_OFFSET = 0.5; // distancia delante de la cámara donde nace el proyectil

const CRIT_MULTIPLIER = 1.8;
const MUZZLE_BLEND_TIME = 0.15; // segundos que tarda el dibujo en juntarse con el recorrido real

interface Projectile {
  mesh: AbstractMesh; // solo el dibujo: la colisión usa `position`
  position: Vector3;
  drawOffset: Vector3; // del recorrido real al caño del arma; se achica hasta desaparecer
  velocity: Vector3;
  spin: number; // radianes por segundo, solo visual
  damage: number;
  age: number;
}

/** Disparo, proyectiles y colisión. Avisa cada disparo e impacto; `Game` decide qué suena y qué se ve. */
export class WeaponSystem {
  private projectiles: Projectile[] = [];
  private triggerHeld = false;
  private shotQueued = false; // un click corto dispara aunque se suelte antes de que toque
  private cooldown = 0; // segundos hasta poder disparar de nuevo

  constructor(
    private scene: Scene,
    private player: PlayerView,
    private rats: RatSystem,
    /** Stats actuales; `Game` los reemplaza cuando cambian los perks. */
    public weapon: WeaponDef,
    canvas: HTMLCanvasElement,
    private muzzle: () => Vector3 | null, // punta del caño, si el arma se ve
    private onShoot: () => void,
    private onHit: (point: Vector3, killed: boolean, critical: boolean) => void,
  ) {
    // El primer click solo captura el mouse; se dispara recién con el mouse capturado.
    canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || !this.player.isLocked) return;
      this.triggerHeld = true;
      this.shotQueued = this.cooldown <= CLICK_BUFFER;
    });
    window.addEventListener("mouseup", (e) => {
      if (e.button === 0) this.triggerHeld = false;
    });
  }

  update(dt: number): void {
    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      if (this.triggerHeld || this.shotQueued) this.fire();
      else this.cooldown = 0;
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const from = p.position.clone();
      p.position.addInPlace(p.velocity.scale(dt));
      p.age += dt;
      const blend = Math.max(0, 1 - p.age / MUZZLE_BLEND_TIME);
      p.mesh.position.copyFrom(p.position).addInPlace(p.drawOffset.scale(blend));
      p.mesh.rotation.x += p.spin * dt; // da vueltas hacia adelante

      // Si el tramo cruza varias ratas, le pega a la primera en el camino (menor t).
      let hit: { rat: Rat; point: Vector3; t: number } | null = null;
      for (const rat of this.rats.rats) {
        const h = segmentHit(from, p.position, rat);
        if (h && (!hit || h.t < hit.t)) hit = { rat, ...h };
      }
      if (hit) {
        const critical = Math.random() < (this.weapon.critChance ?? 0);
        const killed = this.rats.damage(hit.rat, p.damage * (critical ? CRIT_MULTIPLIER : 1));
        this.onHit(hit.point, killed, critical);
      }
      if (hit || p.age > this.weapon.projectileLifetime || p.position.y < 0) this.remove(i);
    }
  }

  /** Suelta el gatillo. Al perder el mouse capturado puede no llegar el `mouseup`. */
  releaseTrigger(): void {
    this.triggerHeld = false;
    this.shotQueued = false;
  }

  clear(): void {
    this.releaseTrigger();
    this.cooldown = 0;
    for (const p of this.projectiles) p.mesh.dispose();
    this.projectiles.length = 0;
  }

  private fire(): void {
    this.shotQueued = false;
    this.cooldown += 1 / this.weapon.fireRate; // += conserva el sobrante del frame: la cadencia queda exacta
    this.onShoot();
    const camera = this.player.camera;
    // getDirection: convierte un eje local a mundo. En Babylon "adelante" es +Z (mano izquierda).
    const forward = camera.getDirection(Vector3.Forward());
    const right = camera.getDirection(Vector3.Right());
    const { projectiles, damage, spread, extraProjectiles = 0, extraDamage = 0 } = this.weapon;
    for (let i = 0; i < projectiles + extraProjectiles; i++) {
      // El primero va siempre a la mira; los demás se abren alternando lados: 0, +1, -1, +2...
      const angle = Math.ceil(i / 2) * (i % 2 === 1 ? 1 : -1) * spread;
      const direction = forward.scale(Math.cos(angle)).addInPlace(right.scale(Math.sin(angle)));
      this.launch(direction, i < projectiles ? damage : extraDamage); // los de más quedan en las puntas
    }
  }

  private launch(direction: Vector3, damage: number): void {
    const { projectileSpeed, projectile } = this.weapon;
    const mesh = createProjectile(this.scene, projectile);
    // La bala real sale del centro de la cámara, así pega justo en la mira; el dibujo sale del caño.
    const position = this.player.camera.position.add(direction.scale(MUZZLE_OFFSET));
    const drawOffset = this.muzzle()?.subtract(position) ?? Vector3.Zero();
    mesh.position = position.add(drawOffset);
    mesh.lookAt(mesh.position.add(direction)); // punta hacia adelante
    const velocity = direction.scale(projectileSpeed);
    this.projectiles.push({ mesh, position, drawOffset, velocity, spin: PROJECTILES[projectile].spin, damage, age: 0 });
  }

  private remove(index: number): void {
    this.projectiles[index].mesh.dispose();
    this.projectiles.splice(index, 1);
  }
}

/**
 * Si el tramo recorrido por el proyectil en este frame toca el cilindro de la rata, devuelve
 * el punto de impacto y su posición en el tramo (t de 0 a 1); si no, null. Revisar el tramo
 * (y no solo la posición final) evita que un proyectil rápido la atraviese.
 */
function segmentHit(from: Vector3, to: Vector3, rat: Rat): { point: Vector3; t: number } | null {
  const ratPos = rat.sprite.position;
  // Punto del tramo más cercano al eje vertical de la rata (calculado en el plano XZ).
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const lenSq = dx * dx + dz * dz;
  const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((ratPos.x - from.x) * dx + (ratPos.z - from.z) * dz) / lenSq));
  const closest = Vector3.Lerp(from, to, t);

  const horizontal = Math.hypot(closest.x - ratPos.x, closest.z - ratPos.z);
  const height = closest.y - feetHeight(rat);
  const inside = horizontal <= hitRadius(rat) && height >= 0 && height <= hitHeight(rat);
  return inside ? { point: closest, t } : null;
}

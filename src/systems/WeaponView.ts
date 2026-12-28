import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { WeaponDef } from "../data/weapons";
import { WEAPON_MODELS, type WeaponModel, type WeaponModelId } from "../scene/weaponModels";
import type { PlayerView } from "./PlayerView";

const REST = new Vector3(0.34, -0.34, 0.86); // posición en reposo, relativa a la cámara
const REST_YAW = -0.06; // apenas girada hacia la mira
const RECOIL_BACK = 0.13; // cuánto retrocede con cada tiro
const RECOIL_PITCH = 0.22; // radianes que se levanta la punta
const RECOIL_RECOVERY = 14; // más alto = vuelve más rápido
const DRAG = 0.9; // cuánto queda atrasada al girar la cámara
const MAX_DRAG = 0.1; // radianes
const DRAG_RECOVERY = 10;
const BOB = 0.006; // vaivén en reposo

/** El arma en la mano: solo se mira. El disparo y las colisiones son de `WeaponSystem`. */
export class WeaponView {
  private models = new Map<WeaponModelId, WeaponModel>();
  private current: WeaponModel | null = null;
  private weapon: WeaponDef | null = null;
  private recoil = 0; // 0 = reposo, 1 = recién disparada
  private sinceShot = Infinity; // segundos
  private drag = { yaw: 0, pitch: 0 };
  private last = { yaw: 0, pitch: 0 };
  private time = 0;
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // sin vaivén ni arrastre

  constructor(private scene: Scene, private player: PlayerView) {}

  /** Muestra el arma; null la esconde. Las que todavía no tienen modelo no se ven. */
  show(weapon: WeaponDef | null): void {
    this.current?.root.setEnabled(false);
    this.current = null;
    this.weapon = weapon;
    if (!weapon?.view) return;
    const id = weapon.view.model;
    let model = this.models.get(id);
    if (!model) {
      model = WEAPON_MODELS[id](this.scene);
      model.root.parent = this.player.camera; // hija de la cámara: se mueve con la mirada
      this.models.set(id, model);
    }
    this.current = model;
    model.root.setEnabled(true);
    this.recoil = 0;
    this.sinceShot = Infinity;
    this.pose();
  }

  kick(): void {
    this.recoil = 1;
    this.sinceShot = 0;
  }

  /** Punta del caño en el mundo, o null si el arma no tiene modelo. */
  muzzle(): Vector3 | null {
    const view = this.weapon?.view;
    if (!view) return null;
    return Vector3.TransformCoordinates(Vector3.FromArray(view.muzzle), this.player.camera.getWorldMatrix());
  }

  update(dt: number): void {
    this.time += dt;
    this.sinceShot += dt;
    this.recoil *= Math.exp(-RECOIL_RECOVERY * dt);
    const { x: pitch, y: yaw } = this.player.camera.rotation;
    if (!this.calm) {
      const settle = Math.exp(-DRAG_RECOVERY * dt);
      this.drag.yaw = clamp(this.drag.yaw * settle - (yaw - this.last.yaw) * DRAG);
      this.drag.pitch = clamp(this.drag.pitch * settle - (pitch - this.last.pitch) * DRAG);
    }
    this.last = { yaw, pitch };
    this.pose();
  }

  private pose(): void {
    if (!this.current || !this.weapon?.view) return;
    const kick = this.recoil * this.weapon.view.recoil;
    const bob = this.calm ? 0 : BOB;
    const { root, squash, setCharge } = this.current;
    root.position.set(
      REST.x + this.drag.yaw * 0.5 + Math.sin(this.time * 1.3) * bob,
      REST.y - this.drag.pitch * 0.5 + Math.sin(this.time * 2.6) * bob,
      REST.z - (this.weapon.view.closer ?? 0) - kick * RECOIL_BACK,
    );
    root.rotation.set(this.drag.pitch - kick * RECOIL_PITCH, REST_YAW + this.drag.yaw, 0);
    squash.scaling.set(1 + kick * 0.12, 1 - kick * 0.18, 1 - kick * 0.12); // el cuerpo se aplasta y vuelve
    // Se carga en la segunda mitad de la espera entre tiros.
    setCharge?.(Math.max(0, Math.min(1, this.sinceShot * this.weapon.fireRate * 2 - 1)));
  }
}

const clamp = (value: number) => Math.max(-MAX_DRAG, Math.min(MAX_DRAG, value));

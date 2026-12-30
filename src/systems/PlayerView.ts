import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";

const EYE_HEIGHT = 1.7;
const BASE_SENSITIVITY = 0.002; // radianes por píxel con sensibilidad 1x
const MAX_PITCH = Math.PI / 2 - 0.05;

/** Cámara en primera persona fija en el centro: solo gira con el mouse (pointer lock). */
export class PlayerView {
  readonly camera: FreeCamera;
  sensitivity = 1; // multiplicador elegido en Opciones
  still = false; // la mirada no sigue al mouse (presentación de una jefa)

  constructor(scene: Scene, private canvas: HTMLCanvasElement, private onLockChange: (locked: boolean) => void) {
    // FreeCamera: cámara con posición + rotación (euler) libres, como una PerspectiveCamera.
    this.camera = new FreeCamera("playerCamera", new Vector3(0, EYE_HEIGHT, 0), scene);
    this.camera.minZ = 0.05;
    this.camera.fov = 1.2; // radianes (vertical)
    // Sin attachControl: el jugador no se mueve y la mirada la manejamos a mano.
    this.camera.inputs.clear();

    document.addEventListener("pointerlockchange", () => this.onLockChange(this.isLocked));
    document.addEventListener("mousemove", (e) => this.look(e));
  }

  /** Ángulo horizontal hasta un punto: 0 = al frente, positivo = derecha, ±π = atrás. */
  angleTo(x: number, z: number): number {
    const angle = Math.atan2(x, z) - this.camera.rotation.y;
    return Math.atan2(Math.sin(angle), Math.cos(angle)); // lo lleva a [-π, π]
  }

  /** Si un punto entra en la pantalla (sin contar lo que tenga adelante). */
  sees({ x, y, z }: Vector3): boolean {
    const elevation = Math.atan2(y - EYE_HEIGHT, Math.hypot(x, z));
    const vertical = Math.abs(elevation + this.camera.rotation.x); // rotation.x positiva = mirar abajo
    return Math.abs(this.angleTo(x, z)) < this.halfViewAngle && vertical < this.camera.fov / 2;
  }

  /** Mitad del ángulo que entra a lo ancho de la pantalla (`fov` es el vertical). */
  get halfViewAngle(): number {
    const aspect = this.canvas.clientWidth / this.canvas.clientHeight;
    return Math.atan(Math.tan(this.camera.fov / 2) * aspect);
  }

  get isLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  /** Captura el mouse. Tiene que llamarse desde un click (el navegador lo exige); lo usan los botones del overlay. */
  lock(onFail: () => void = () => {}): void {
    // El navegador rechaza el pedido si se hace justo después de salir con Esc (~1 s de espera).
    if (!this.isLocked) Promise.resolve(this.canvas.requestPointerLock()).catch(onFail);
  }

  private look(e: MouseEvent): void {
    if (!this.isLocked || this.still) return;
    const k = BASE_SENSITIVITY * this.sensitivity;
    const rot = this.camera.rotation;
    rot.y += e.movementX * k;
    rot.x = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, rot.x + e.movementY * k));
  }
}

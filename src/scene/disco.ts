import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { SpotLight } from "@babylonjs/core/Lights/spotLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { ROOM_HALF, ROOM_HEIGHT } from "../data/room";
import { BEAM_ANGLE } from "../systems/RatSystem";
import { noise, pixelTexture } from "./textures";

const BEAT = 0.5587; // segundos por golpe de la música (ver data/audio.ts)
const FLOOR_TILES = 16; // baldosas por lado (par: la textura es un damero de 2x2 repetido)
const BALL_HEIGHT = ROOM_HEIGHT - 5;
const SPOT_INTENSITY = 2.2;
const SPOT_ANGLE = 1.1;
const FLOOR_GLOW = 0.32;
const SPOT_SPIN = 0.5; // radianes por segundo
const SPOT_COLORS = ["#ff2bd6", "#2ef2ff", "#ffc93c", "#7dff4a", "#ff4a3d"].map((c) => Color3.FromHexString(c));

/** Piso, bola de espejos y luces de colores. Devuelve la función que las anima en cada frame. `dark` las apaga; en `blackout` una hace de linterna. */
export function createDisco(scene: Scene): (dt: number, dark: boolean, blackout: boolean) => void {
  // Piso de cocina: damero blanco y negro, un píxel por baldosa. Fijo; solo lo tiñen los focos.
  const floor = CreateGround("floor", { width: ROOM_HALF * 2, height: ROOM_HALF * 2 }, scene);
  const floorTexture = pixelTexture(scene, "floor", 2, (ctx) => {
    ctx.fillStyle = "#f2eee2";
    ctx.fillRect(0, 0, 2, 2);
    ctx.fillStyle = "#17131c";
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillRect(1, 1, 1, 1);
  });
  floorTexture.wrapU = Texture.WRAP_ADDRESSMODE; // DynamicTexture no se repite por defecto
  floorTexture.wrapV = Texture.WRAP_ADDRESSMODE;
  floorTexture.uScale = FLOOR_TILES / 2; // uScale/vScale: cuántas veces se repite (como texture.repeat)
  floorTexture.vScale = FLOOR_TILES / 2;
  const floorMaterial = new StandardMaterial("floor", scene);
  floorMaterial.diffuseTexture = floorTexture;
  // El blanco queda algo apagado a propósito: las ratas tienen que ser lo más claro de la escena.
  floorMaterial.emissiveColor = new Color3(FLOOR_GLOW, FLOOR_GLOW, FLOOR_GLOW);
  floorMaterial.diffuseColor = new Color3(0.35, 0.35, 0.35);
  floorMaterial.specularColor = Color3.Black();
  floor.material = floorMaterial;

  const ball = CreateSphere("ball", { diameter: 5, segments: 4 }, scene);
  ball.position.y = BALL_HEIGHT;
  const ballMaterial = new StandardMaterial("ball", scene);
  ballMaterial.disableLighting = true;
  ballMaterial.emissiveTexture = pixelTexture(scene, "ball", 16, (ctx, size) => {
    for (let i = 0; i < size * size; i++) {
      const light = 90 + Math.floor(noise(i) * 165);
      ctx.fillStyle = `rgb(${light}, ${light}, ${Math.min(255, light + 25)})`;
      ctx.fillRect(i % size, Math.floor(i / size), 1, 1);
    }
  });
  ball.material = ballMaterial;
  ball.convertToFlatShadedMesh();
  const cord = CreateCylinder("cord", { height: ROOM_HEIGHT - BALL_HEIGHT, diameter: 0.2, tessellation: 4 }, scene);
  cord.position.y = (ROOM_HEIGHT + BALL_HEIGHT) / 2;
  cord.material = ballMaterial;

  // Tres focos que giran desde la bola. StandardMaterial calcula hasta 4 luces: estos y la ambiente.
  const spots = [0, 1, 2].map((i) => {
    const spot = new SpotLight(`spot${i}`, new Vector3(0, BALL_HEIGHT, 0), Vector3.Down(), SPOT_ANGLE, 6, scene);
    spot.intensity = SPOT_INTENSITY;
    return spot;
  });
  const aim = (angle: number) =>
    spots.forEach((spot, i) => {
      const a = angle + (i * Math.PI * 2) / spots.length;
      spot.direction.set(Math.sin(a), -0.45, Math.cos(a));
    });
  const colorAt = (i: number, step: number) => SPOT_COLORS[(i * 2 + step) % SPOT_COLORS.length];
  spots.forEach((spot, i) => spot.diffuse.copyFrom(colorAt(i, 0)));
  aim(0);

  // Los materiales ya calculan sus 4 luces: la linterna es uno de los focos, prestado por un rato.
  const [torch] = spots;
  const light = (dark: boolean, blackout: boolean) => {
    spots.forEach((spot) => (spot.intensity = dark || blackout ? 0 : SPOT_INTENSITY));
    floorMaterial.emissiveColor.setAll(blackout ? 0.05 : FLOOR_GLOW);
    ballMaterial.emissiveColor.setAll(blackout ? 0.25 : 0);
    torch.angle = blackout ? BEAM_ANGLE * 2 : SPOT_ANGLE;
    const camera = scene.activeCamera;
    if (blackout && camera) {
      torch.intensity = 3;
      torch.position.copyFrom(camera.position);
      camera.getDirectionToRef(Vector3.Forward(), torch.direction);
      torch.diffuse.set(1, 0.95, 0.8);
    } else {
      torch.position.set(0, BALL_HEIGHT, 0);
    }
  };

  // Con "reducir movimiento" activado en el sistema, la discoteca queda quieta.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return (_dt, dark, blackout) => {
      light(dark, blackout);
      if (!blackout) {
        aim(0);
        torch.diffuse.copyFrom(colorAt(0, 0));
      }
    };
  }

  let time = 0;
  return (dt, dark, blackout) => {
    light(dark, blackout);
    if (dark || blackout) return; // sin música, la bola se frena
    time += dt;
    ball.rotation.y = time * SPOT_SPIN;
    aim(time * SPOT_SPIN);

    // Los focos pasan de un color a otro de forma gradual (sin destellos bruscos), cada 4 golpes.
    const phase = time / (BEAT * 4);
    const step = Math.floor(phase);
    spots.forEach((spot, i) => Color3.LerpToRef(colorAt(i, step), colorAt(i, step + 1), phase - step, spot.diffuse));
  };
}

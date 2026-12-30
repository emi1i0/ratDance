import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { Scene } from "@babylonjs/core/scene";
import { Sprite } from "@babylonjs/core/Sprites/sprite";
import { SpriteManager } from "@babylonjs/core/Sprites/spriteManager";
import { CHARACTERS, type CharacterId } from "../data/characters";
import { WEAPONS, type WeaponId } from "../data/weapons";
import { Accessory } from "./accessories";
import { CELL_SIZE, FRAME_COUNT, FRAME_MS, ratSheetUrl } from "./ratSheet";
import { cheesePaint, pixelMaterial, speckle, woodPaint } from "./textures";
import { WEAPON_MODELS } from "./weaponModels";

const BEAT = 0.5587; // segundos por golpe de la música (ver data/audio.ts)
const CAMERA = new Vector3(0.15, 1.95, -3.7);
const FOV = 0.9; // radianes, vertical
const CAMERA_START = new Vector3(0.15, 0.9, -8); // la boca del túnel
const CAMERA_CHAT = new Vector3(1.95, 1.85, -0.9); // Rambo en primer plano, a la izquierda
const DOLLY_TIME = 0.7; // segundos en llegar desde el túnel
const CAN_TOP = 1.34;
const CAN_X = -0.4;
const RAMBO = { x: 1.05, z: 1.2, size: 2.75 };
const SPIN = 0.9; // radianes por segundo
const SPIN_KICK = 16; // giro extra al cambiar de objeto

export type ArmoryItem = { kind: "weapon"; id: WeaponId } | { kind: "character"; id: CharacterId };

/**
 * El cuartito de la Rata Rambo, detrás de la ratonera. Es otra `Scene` del mismo motor, con su cámara y
 * sus luces: se dibuja en lugar de la alacena mientras se elige equipo.
 */
export class ArmoryScene {
  readonly scene: Scene;
  private camera: FreeCamera;
  private lamp: TransformNode;
  private lampLight: PointLight;
  private discoLight: PointLight;
  private pedestal: TransformNode; // gira con el arma arriba
  private weapons = new Map<WeaponId, { root: TransformNode; meshes: { mesh: AbstractMesh; material: Mesh["material"] }[] }>();
  private shadow: StandardMaterial; // lo que todavía no compraste
  private rambo: Sprite;
  private ramboHeadband: Accessory;
  private model: Sprite; // la rata que muestra a los personajes
  private outfits = new Map<CharacterId, Accessory>();
  private time = 0;
  private entered = 0;
  private talking = false;
  private closeness = 0; // 0 = todo el cuarto, 1 = charlando
  private sinceChange = Infinity;
  private hop = 0;
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(engine: AbstractEngine) {
    const scene = (this.scene = new Scene(engine));
    scene.clearColor = new Color4(0, 0, 0, 1);
    this.camera = new FreeCamera("armoryCamera", CAMERA.clone(), scene);
    this.camera.inputs.clear();
    this.camera.minZ = 0.05;
    this.camera.rotation.x = 0.06;

    const ambient = new HemisphericLight("ambient", new Vector3(0, 1, -0.3), scene);
    ambient.intensity = 0.45;
    ambient.diffuse = new Color3(0.75, 0.6, 0.95);
    ambient.groundColor = new Color3(0.25, 0.12, 0.3);
    this.lampLight = new PointLight("lampLight", new Vector3(-0.2, 2.9, -0.3), scene);
    this.lampLight.diffuse = new Color3(1, 0.78, 0.42);
    this.lampLight.range = 9;
    this.discoLight = new PointLight("discoLight", new Vector3(-3.6, 0.8, -2.6), scene); // lo que se cuela de la pista
    this.discoLight.diffuse = new Color3(1, 0.17, 0.84);
    this.discoLight.range = 8;

    this.lamp = new TransformNode("lamp", scene);
    this.buildRoom();
    this.shadow = new StandardMaterial("shadow", scene);
    this.shadow.disableLighting = true; // sin luz ni brillo propio: negro

    this.pedestal = new TransformNode("pedestal", scene);
    this.pedestal.position.set(CAN_X, CAN_TOP + 0.08, 0); // flota apenas sobre la lata
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      const root = this.buildWeapon(id);
      // El origen de cada modelo está en el agarre: se corre para que gire sobre su centro y apoye abajo.
      const { min, max } = root.getHierarchyBoundingVectors();
      root.position.set(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
      root.parent = this.pedestal;
      this.weapons.set(id, { root, meshes: root.getChildMeshes().map((mesh) => ({ mesh, material: mesh.material })) });
    }

    const sprites = new SpriteManager("armoryRats", ratSheetUrl, 2, CELL_SIZE, scene, 0.01, Texture.NEAREST_SAMPLINGMODE);
    const rat = (name: string, size: number, x: number, feet: number, z: number): Sprite => {
      const sprite = new Sprite(name, sprites);
      sprite.width = sprite.height = size;
      sprite.position = new Vector3(x, feet + size * 0.47, z);
      sprite.playAnimation(0, FRAME_COUNT - 1, true, FRAME_MS);
      return sprite;
    };
    this.rambo = rat("rambo", RAMBO.size, RAMBO.x, 0, RAMBO.z);
    this.rambo.width *= 1.25; // ancho de espaldas
    this.rambo.color = new Color4(1.35, 1.1, 0.9, 1);
    this.ramboHeadband = new Accessory(scene, "rambo", this.rambo);
    this.ramboHeadband.setVisible(true);
    this.model = rat("model", 1.62, CAN_X, CAN_TOP, 0);
    for (const id of Object.keys(CHARACTERS) as CharacterId[]) {
      this.outfits.set(id, new Accessory(scene, CHARACTERS[id].accessory, this.model));
    }
  }

  /** Arranca la entrada: la cámara llega desde el túnel. */
  enter(): void {
    this.closeness = 0;
    this.entered = this.calm ? DOLLY_TIME : 0;
  }

  /** Acerca la cámara a Rambo para charlar, o la devuelve a su lugar. */
  talk(close: boolean): void {
    this.talking = close;
    this.hop = 1;
    if (this.calm) this.closeness = close ? 1 : 0;
  }

  /** Pone algo sobre la lata; lo que no es tuyo se ve en silueta. */
  show(item: ArmoryItem, owned: boolean): void {
    this.sinceChange = 0;
    this.hop = 1;
    for (const [id, { root, meshes }] of this.weapons) {
      root.setEnabled(item.kind === "weapon" && item.id === id);
      for (const { mesh, material } of meshes) mesh.material = owned ? material : this.shadow;
    }
    this.model.isVisible = item.kind === "character";
    this.model.color = owned ? new Color4(1.4, 1.4, 1.4, 1) : new Color4(0, 0, 0, 1);
    for (const [id, outfit] of this.outfits) outfit.setVisible(item.kind === "character" && item.id === id, !owned);
  }

  update(dt: number): void {
    this.time += dt;
    this.sinceChange += dt;
    this.entered = Math.min(DOLLY_TIME, this.entered + dt);
    const arrival = 1 - (1 - this.entered / DOLLY_TIME) ** 3; // llega rápido y frena
    Vector3.LerpToRef(CAMERA_START, CAMERA, arrival, this.camera.position);
    this.closeness += ((this.talking ? 1 : 0) - this.closeness) * (1 - Math.exp(-7 * dt));
    Vector3.LerpToRef(this.camera.position, CAMERA_CHAT, this.closeness, this.camera.position);

    // En pantallas angostas abre el ángulo, para que Rambo no quede tapado por la ficha.
    const aspect = this.scene.getEngine().getAspectRatio(this.camera);
    this.camera.fov = 2 * Math.atan(Math.tan(FOV / 2) * Math.max(1, 1.75 / aspect));

    // Lo nuevo entra girando rápido y creciendo de golpe.
    this.pedestal.rotation.y += (SPIN + (this.calm ? 0 : SPIN_KICK * Math.exp(-6 * this.sinceChange))) * dt;
    const grow = this.calm ? 1 : Math.min(1, this.sinceChange / 0.16);
    this.pedestal.scaling.setAll(1.35 * grow * (1 + 0.35 * Math.max(0, 1 - Math.abs(this.sinceChange - 0.16) / 0.12)));

    this.hop = Math.max(0, this.hop - dt / 0.28); // Rambo pega un saltito al ofrecer algo
    this.rambo.position.y = RAMBO.size * 0.47 + (this.calm ? 0 : Math.sin(this.hop * Math.PI) * 0.22);
    this.ramboHeadband.update();
    for (const outfit of this.outfits.values()) outfit.update();

    if (!this.calm) this.lamp.rotation.z = Math.sin(this.time * 1.4) * 0.09;
    this.lampLight.position.x = -0.2 + this.lamp.rotation.z * 2;
    this.lampLight.intensity = 1.05;
    // La pista late del otro lado de la pared, al ritmo de la música.
    this.discoLight.intensity = this.calm ? 0.6 : 0.35 + 0.75 * Math.exp((-3 * (this.time % BEAT)) / BEAT);
  }

  private buildWeapon(id: WeaponId): TransformNode {
    const { root } = WEAPON_MODELS[WEAPONS[id].view!.model](this.scene);
    // En la mano se dibujan encima de todo (grupo 1); acá son un objeto más del cuarto.
    for (const mesh of root.getChildMeshes()) mesh.renderingGroupId = 0;
    return root;
  }

  private buildRoom(): void {
    const { scene } = this;
    const planks = pixelMaterial(scene, "planks", 32, woodPaint);
    const wall = pixelMaterial(scene, "brick", 32, (ctx, size) => {
      speckle("#6d3a4a", 0.2)(ctx, size);
      ctx.fillStyle = "#2f1626";
      for (let y = 0; y < size; y += 8) {
        ctx.fillRect(0, y, size, 1);
        for (let x = (y / 8) % 2 ? 8 : 0; x < size; x += 16) ctx.fillRect(x, y, 1, 8);
      }
    });
    const metal = pixelMaterial(scene, "tin", 16, speckle("#a9adb8"));
    const label = pixelMaterial(scene, "tuna", 32, (ctx, size) => {
      speckle("#2f6fd8", 0.08)(ctx, size);
      ctx.fillStyle = "#fff3d0";
      ctx.fillRect(0, 9, size, 14);
      ctx.fillStyle = "#d8402f";
      for (let x = 2; x < size; x += 8) ctx.fillRect(x, 13, 5, 6);
    });
    const cheese = pixelMaterial(scene, "cheeseBlock", 32, cheesePaint);
    const pick = pixelMaterial(scene, "picks", 16, speckle("#f3dca6", 0.1));
    const matchbox = pixelMaterial(scene, "matchbox", 32, (ctx, size) => {
      speckle("#d8402f", 0.08)(ctx, size);
      ctx.fillStyle = "#ffc93c";
      ctx.fillRect(4, 8, 24, 16);
      ctx.fillStyle = "#2a1633";
      ctx.fillRect(8, 12, 16, 8);
    });
    const glow = new StandardMaterial("glow", scene);
    glow.disableLighting = true;
    glow.emissiveColor = new Color3(1, 0.9, 0.6);

    const add = (mesh: Mesh, material: StandardMaterial, x: number, y: number, z: number, parent: TransformNode | null = null): Mesh => {
      mesh.convertToFlatShadedMesh();
      mesh.material = material;
      mesh.parent = parent;
      mesh.position.set(x, y, z);
      return mesh;
    };
    const box = (width: number, height: number, depth: number) => CreateBox("box", { width, height, depth, wrap: true }, scene);
    const tube = (height: number, diameter: number, tip = diameter, sides = 10) =>
      CreateCylinder("tube", { height, diameterBottom: diameter, diameterTop: tip, tessellation: sides }, scene);

    add(box(11, 0.2, 14), planks, 0, -0.1, -4);
    add(box(11, 0.2, 14), planks, 0, 4.6, -4);
    // Paredes en paños, para que los ladrillos no se estiren.
    for (let x = -4; x <= 4; x += 2) for (const y of [1.15, 3.45]) add(box(2, 2.3, 0.2), wall, x, y, 2.6);
    for (const x of [-4.6, 4.6]) {
      for (let z = 1.5; z > -9; z -= 2) for (const y of [1.15, 3.45]) add(box(0.2, 2.3, 2), wall, x, y, z);
    }

    add(box(5.4, 0.14, 1.1), planks, 0.4, 0.95, 0.1); // mostrador
    for (let x = -1.8; x <= 2.7; x += 0.9) add(box(0.82, 0.88, 0.8), matchbox, x, 0.44, 0.15);
    add(tube(0.28, 1.25, 1.25, 14), label, CAN_X, 1.16, 0); // lata de atún
    add(tube(0.05, 1.32, 1.32, 14), metal, CAN_X, 1.045, 0);
    add(tube(0.05, 1.32, 1.32, 14), metal, CAN_X, CAN_TOP - 0.04, 0);

    // Estante con las armas colgadas al fondo, y cosas de depósito.
    add(box(4.4, 0.1, 0.5), planks, -1.6, 2.35, 2.3);
    (Object.keys(WEAPONS) as WeaponId[]).forEach((id, i) => {
      const root = this.buildWeapon(id);
      root.position.set(-3.2 + i * 0.85, 2.72, 2.2);
      root.rotation.y = Math.PI / 2 + 0.25;
      root.scaling.setAll(0.75);
    });
    add(box(1.1, 0.9, 1.1), cheese, -3.3, 0.45, 1.5).rotation.y = 0.4;
    add(box(0.8, 0.6, 0.8), cheese, -3.2, 1.2, 1.5).rotation.y = -0.2;
    add(tube(1.5, 0.9), metal, 3.6, 0.75, 1.6);
    for (let i = 0; i < 7; i++) add(tube(1.7, 0.07, 0.02, 5), pick, 3.4 + i * 0.07, 1.8, 1.5 + (i % 3) * 0.1).rotation.z = (i - 3) * 0.09;

    this.lamp.position.set(-0.2, 4.5, -0.1);
    add(tube(1.1, 0.03, 0.03, 4), metal, 0, -0.55, 0, this.lamp);
    add(tube(0.28, 0.75, 0.16, 8), metal, 0, -1.15, 0, this.lamp);
    add(tube(0.16, 0.2, 0.2, 6), glow, 0, -1.32, 0, this.lamp);
  }
}

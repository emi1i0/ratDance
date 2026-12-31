import type { Scene } from "@babylonjs/core/scene";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import type { Rat } from "../systems/RatSystem";
import { pixelMaterial, speckle } from "./textures";

const TAIL_HEIGHT = 0.35;

/** Las colas del Rey Rata: de cada una al nudo del medio. Como `RatGear`, se guía por las ratas vivas. */
export class RatTails {
  private tails: Mesh[] = []; // se crean una vez y se reusan

  constructor(private scene: Scene) {}

  update(rats: readonly Rat[]): void {
    const tied = rats.filter((rat) => rat.ring);
    tied.forEach((rat, i) => {
      const tail = (this.tails[i] ??= this.create());
      const { center } = rat.ring!;
      const { x, z } = rat.sprite.position;
      tail.setEnabled(true);
      tail.position.set((x + center.x) / 2, TAIL_HEIGHT, (z + center.z) / 2);
      tail.scaling.z = Math.max(0.01, Math.hypot(x - center.x, z - center.z));
      tail.rotation.y = Math.atan2(x - center.x, z - center.z);
    });
    for (let i = tied.length; i < this.tails.length; i++) this.tails[i].setEnabled(false);
  }

  private create(): Mesh {
    const tail = CreateBox("tail", { width: 0.28, height: 0.2, depth: 1 }, this.scene);
    tail.material = this.tails[0]?.material ?? pixelMaterial(this.scene, "tail", 16, speckle("#e58aa0"));
    return tail;
  }
}

import "./style.css";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { createEnvironment } from "./scene/environment";
import { Game } from "./game/Game";

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;

// Engine: envuelve el contexto WebGL (como WebGLRenderer). Scene: el grafo de objetos.
const engine = new Engine(canvas, false); // sin antialias: bordes dentados, como en PS1

// Look PS1: se dibuja con pocas líneas y el navegador lo agranda sin suavizar (ver #renderCanvas en el CSS).
const RENDER_HEIGHT = 360; // píxeles de alto internos
const resize = () => {
  // setHardwareScalingLevel(n): cada píxel dibujado ocupa n píxeles de pantalla.
  engine.setHardwareScalingLevel(Math.max(1, canvas.clientHeight / RENDER_HEIGHT));
  engine.resize();
};
resize();
const scene = new Scene(engine);
scene.clearColor = new Color4(0.08, 0.05, 0.12, 1);

// Sala de pruebas: `/#pruebas`. Se baja solo si se la pide, y no guarda progreso.
const testing = location.hash === "#pruebas";
window.addEventListener("hashchange", () => location.reload());

const updateEnvironment = createEnvironment(scene);
const overlay = document.getElementById("overlay") as HTMLDivElement;
const game = new Game(scene, canvas, {
  overlay,
  damage: document.getElementById("damage") as HTMLDivElement,
  hitmarker: document.getElementById("hitmarker") as HTMLDivElement,
  hud: document.getElementById("hud") as HTMLDivElement,
  threats: document.getElementById("threats") as HTMLDivElement,
  settings: document.getElementById("settings") as HTMLDivElement,
}, testing);
if (testing) void import("./dev/Lab").then(({ Lab }) => new Lab(game, overlay));

engine.runRenderLoop(() => {
  // getDeltaTime(): ms desde el frame anterior; lo acotamos para evitar saltos tras cambiar de pestaña.
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.1);
  game.update(dt);
  updateEnvironment(dt, game.silent, game.blackout);
  game.currentScene.render();
});
window.addEventListener("resize", resize);

if (import.meta.env.DEV) {
  // Inspector de Babylon: árbol de escena + propiedades editables. Toggle con la tecla "I".
  let inspector: { dispose(): void } | null = null;
  window.addEventListener("keydown", async (e) => {
    if (e.key.toLowerCase() !== "i") return;
    if (inspector) {
      inspector.dispose();
      inspector = null;
      return;
    }
    const { ShowInspector } = await import("@babylonjs/inspector");
    document.exitPointerLock();
    inspector = ShowInspector(scene);
  });
}

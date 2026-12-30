import { RAT_HEAD } from "../data/ratHead";
import { type AccessoryId, ACCESSORY_SIZE, FOREHEAD, paintAccessory } from "../scene/accessories";
import { CELL_SIZE, ratSheetUrl } from "../scene/ratSheet";

// La rata bailando en un canvas 2D, para pantallas que necesitan teñirla o ponerle un accesorio.

const HEADROOM = 24; // píxeles de más arriba, para que entre el gorro de chef
export const PORTRAIT = { width: CELL_SIZE, height: CELL_SIZE + HEADROOM };

const sheet = new Image();
sheet.src = ratSheetUrl;

/** Dibuja un cuadro del baile en un canvas de tamaño PORTRAIT. */
export function drawPortrait(canvas: HTMLCanvasElement, frame: number, tint: [number, number, number], accessory?: AccessoryId): void {
  if (!sheet.complete) return;
  const ctx = canvas.getContext("2d")!;
  const columns = sheet.width / CELL_SIZE;
  const drawRat = () =>
    ctx.drawImage(
      sheet,
      (frame % columns) * CELL_SIZE,
      Math.floor(frame / columns) * CELL_SIZE,
      CELL_SIZE,
      CELL_SIZE,
      0,
      HEADROOM,
      CELL_SIZE,
      CELL_SIZE,
    );
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRat();
  // Multiplicar tiñe también lo transparente: después se vuelve a recortar con la rata.
  const brightest = Math.max(...tint);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = `rgb(${tint.map((c) => Math.round((c / brightest) * 255)).join(" ")})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-in";
  drawRat();
  ctx.globalCompositeOperation = "source-over";
  if (!accessory) return;
  const [x, y, tilt] = RAT_HEAD[frame];
  ctx.save();
  ctx.translate(x, HEADROOM + y + FOREHEAD);
  ctx.rotate(Math.atan(tilt));
  ctx.translate(-ACCESSORY_SIZE / 2, -ACCESSORY_SIZE / 2);
  paintAccessory(ctx, accessory);
  ctx.restore();
}

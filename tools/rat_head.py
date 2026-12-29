"""Mide dónde está la cabeza de la rata en cada cuadro del baile, para colgarle accesorios.

Uso: python tools/rat_head.py > src/data/ratHead.ts
Correr de nuevo si cambia src/assets/rat_dance.png. Requiere Pillow (herramienta local, no del juego).
"""
from pathlib import Path

from PIL import Image

CELL, FRAMES = 128, 157
SHEET = Path(__file__).parent.parent / "src/assets/rat_dance.png"


def measure(cell: Image.Image) -> tuple[float, int, float]:
    """Centro x, tope y e inclinación (pendiente entre las orejas) de la cabeza."""
    px = cell.load()
    solid = lambda x, y: px[x, y][3] > 128
    # El tope es la primera fila con cuerpo: algunos cuadros traen una rayita suelta arriba.
    top = next(y for y in range(CELL) if sum(solid(x, y) for x in range(CELL)) >= 8)
    row = [x for x in range(CELL) if solid(x, top + 6)]
    center = (row[0] + row[-1]) / 2
    # Las orejas son lo único rojizo de esa altura.
    ears = [(x, y) for y in range(top, top + 13) for x in range(CELL)
            if solid(x, y) and px[x, y][0] > max(70, px[x, y][1] * 1.5)]
    left, right = [e for e in ears if e[0] < center], [e for e in ears if e[0] >= center]
    if len(left) <= 3 or len(right) <= 3:
        return center, top, 0
    (lx, ly), (rx, ry) = [(sum(e[0] for e in ear) / len(ear), sum(e[1] for e in ear) / len(ear)) for ear in (left, right)]
    return (lx + rx) / 2, top, (ry - ly) / max(6, rx - lx)


def main() -> None:
    sheet = Image.open(SHEET).convert("RGBA")
    columns = sheet.width // CELL
    raw = [measure(sheet.crop((f % columns * CELL, f // columns * CELL, f % columns * CELL + CELL, f // columns * CELL + CELL)))
           for f in range(FRAMES)]
    # Mediana con los cuadros vecinos: saca los saltos de los que se midieron mal.
    smooth = lambda f, key, reach: sorted(raw[(f + d) % FRAMES][key] for d in range(-reach, reach + 1))[reach]
    print("// Generado por tools/rat_head.py: no editar a mano.")
    print("// Cabeza de la rata en cada cuadro del baile: centro x y tope y (píxeles de la celda), y pendiente.")
    print("export const RAT_HEAD: [x: number, y: number, tilt: number][] = [")
    for f in range(0, FRAMES, 8):
        print("  " + " ".join(f"[{smooth(i, 0, 2):.1f}, {smooth(i, 1, 2)}, {smooth(i, 2, 3):.2f}]," for i in range(f, min(f + 8, FRAMES))))
    print("];")


main()

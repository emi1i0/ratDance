"""Agrega un borde claro a cada celda de un spritesheet, para que la rata se distinga del fondo.

Uso: python tools/add_outline.py <entrada.png> <salida.png> [tamaño_celda]
Se corre una sola vez sobre la salida de gif_to_spritesheet.py (repetirlo suma otro borde).
Requiere Pillow (herramienta local, no es dependencia del juego).
"""
import sys

from PIL import Image, ImageChops, ImageFilter

OUTLINE = 1  # píxeles de grosor
OUTLINE_COLOR = (255, 255, 255, 255)
FILL_COLOR = (34, 32, 40, 255)  # tapa los agujeritos que dejó el chroma key en las patas


def largest_blob(mask: Image.Image) -> Image.Image:
    """Deja solo la mancha más grande: los píxeles sueltos no tienen que llevar borde."""
    w, h = mask.size
    data = mask.tobytes()
    seen = bytearray(w * h)
    best: list[int] = []
    for start in range(w * h):
        if not data[start] or seen[start]:
            continue
        seen[start] = 1
        blob = [start]
        for i in blob:  # la lista crece mientras se recorre
            x = i % w
            for j, ok in ((i - 1, x > 0), (i + 1, x < w - 1), (i - w, i >= w), (i + w, i < w * (h - 1))):
                if ok and data[j] and not seen[j]:
                    seen[j] = 1
                    blob.append(j)
        if len(blob) > len(best):
            best = blob
    out = bytearray(w * h)
    for i in best:
        out[i] = 255
    return Image.frombytes("L", (w, h), bytes(out))


def add_outline(cell: Image.Image) -> Image.Image:
    solid = cell.getchannel("A").point(lambda a: 255 if a > 100 else 0)
    # Agrandar y achicar cierra los agujeritos sin cambiar la silueta.
    closed = largest_blob(solid.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)))
    grown = closed.filter(ImageFilter.MaxFilter(OUTLINE * 2 + 1))
    out = Image.new("RGBA", cell.size, (0, 0, 0, 0))
    out.paste(OUTLINE_COLOR, mask=grown)
    out.paste(FILL_COLOR, mask=closed)
    body = cell.copy()
    body.putalpha(ImageChops.multiply(solid, closed))
    out.alpha_composite(body)
    return out


def main() -> None:
    src, dst = sys.argv[1], sys.argv[2]
    size = int(sys.argv[3]) if len(sys.argv) > 3 else 128
    sheet = Image.open(src).convert("RGBA")
    for y in range(0, sheet.height, size):
        for x in range(0, sheet.width, size):
            cell = sheet.crop((x, y, x + size, y + size))
            if cell.getchannel("A").getbbox():
                sheet.paste(add_outline(cell), (x, y))
    sheet.save(dst, optimize=True)


if __name__ == "__main__":
    main()

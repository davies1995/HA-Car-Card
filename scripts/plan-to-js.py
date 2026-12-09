"""Turn a vehicle plan PNG into the src/vehicles/<id>-plan.js module the card imports.

Plans are black lines on a transparent background. This keeps only the transparency, rounded to
16 levels, and saves the result as a small palette PNG: about a quarter of the size, with no
visible change. Needs Pillow (pip install pillow).

    python3 scripts/plan-to-js.py plan.png SMART_FORFOUR_PLAN > src/vehicles/smart-forfour-plan.js
"""
import base64
import io
import sys

from PIL import Image

LEVELS = 16


def shrink(data, levels=LEVELS):
    image = Image.open(io.BytesIO(data)).convert("RGBA")
    step = 255 / (levels - 1)
    alpha = image.getchannel("A").point(lambda value: round(value / step))
    indices = Image.frombytes("P", image.size, alpha.tobytes())
    indices.putpalette([0, 0, 0] * levels)
    out = io.BytesIO()
    indices.save(out, "PNG", optimize=True, transparency=bytes(round(i * step) for i in range(levels)))
    return out.getvalue()


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    source, name = sys.argv[1:]
    with open(source, "rb") as handle:
        png = shrink(handle.read())
    encoded = base64.b64encode(png).decode("ascii")
    print(f'export const {name} = "data:image/png;base64,{encoded}";')


if __name__ == "__main__":
    main()

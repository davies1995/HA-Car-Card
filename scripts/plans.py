"""Make and maintain the vehicle plans the card draws.

A vehicle is a drawing, stored as a PNG inside src/vehicles/<id>-plan.js, and a data module,
src/vehicles/<id>.js, giving the highlight zones and the charge port position in the drawing's pixels.
The zones are traced from the drawing's enclosed shapes, as named in a spec, scripts/zones/<id>.json.

Needs the packages in scripts/requirements.txt (pip install -r scripts/requirements.txt).

Commands

  new <id> --label "Name" --art drawing.svg   Start a vehicle: plan, data module, spec, and registration.
  render drawing.svg src/vehicles/<id>-plan.js  Render an SVG drawing into a plan module.
  encode drawing.png src/vehicles/<id>-plan.js  Store a PNG drawing as a plan module.
  regions src/vehicles/<id>-plan.js regions.png  Number the drawing's enclosed shapes, with a point in each.
  zones scripts/zones/<id>.json [--preview zones.png] [--write]  Trace the zones a spec names.
  check [specs...]                              Fail if any vehicle module differs from its spec.

Drawings are black lines on a transparent background, front at the top, about 800 pixels tall.

Spec

  {
    "plan": "src/vehicles/my-car-plan.js",
    "vehicle": "src/vehicles/my-car.js",
    "windows": {"front-left": [[60, 375]], "rear-left": [[60, 500], [61, 580]]},
    "doors": {"front": [304, 446], "rear": [452, 608]},
    "boot": [[175, 734]],
    "headlights": [[[74, 45]]],
    "charge_port": [35, 224],
    "wheels": [157, 611],
    "bonnet": [[176, 162]]
  }

  - windows: points inside the glass of each side window. Several points join several pieces of glass,
    such as a door window and its quarter light.
  - doors: the top and bottom rows of the front and rear doors. Each door is the strip between the body's
    outer edge and that side's window.
  - boot: points inside the boot lid. With several points, the zone is one outline around them all.
    Or "boot_points": the outline as "x,y x,y ...", for a boot that is not an enclosed shape.
  - headlights: points inside each lamp. Or "headlight_points": the left lamp's outline as "x,y x,y ...".
  - charge_port: the point the charge connector sits beside. Its side of the car and height are written
    into the vehicle module.
  - wheels: optional, the rows of the front and rear axles, such as [150, 640]. Tyre pressures are shown
    beside them.
  - bonnet, sunroof: optional, points inside the bonnet (or frunk) lid and the opening roof glass. Leave
    them out for a vehicle without one. With several points, the zone is one outline around them all.
  - Left only: right-hand windows and the right headlight may be left out. They are then the mirror image
    of the left, about "centre_x", which defaults to the middle of the drawing.

Coordinates are pixels of the plan image, the same space as the vehicle module's polygons.
"""
import argparse
import base64
import io
import json
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SIDES = ["front-left", "front-right", "rear-left", "rear-right"]
LINE_ALPHA = 60  # Pixels more opaque than this are lines.
LINE_GROW = 1  # Thicken lines by this many pixels, so small gaps in them still close a shape.
ALPHA_LEVELS = 16  # Transparency steps kept when a plan is stored.

# The card's highlight colours (see src/style.js), as BGR with opacity.
ZONE_COLOURS = {
    "door": ((53, 57, 229), 0.62),
    "window": ((53, 57, 229), 0.62),
    "boot": ((0, 140, 251), 0.5),
    "light": ((176, 243, 255), 0.92),
}


class SpecError(Exception):
    pass


# --- Plans ------------------------------------------------------------------------------------------


def plan_const(vehicle_id):
    return re.sub(r"[^A-Z0-9]+", "_", vehicle_id.upper()).strip("_")


def shrink_png(data):
    """Black line art as a palette PNG with ALPHA_LEVELS transparency steps: a quarter of the size."""
    image = Image.open(io.BytesIO(data)).convert("RGBA")
    step = 255 / (ALPHA_LEVELS - 1)
    alpha = image.getchannel("A").point(lambda value: round(value / step))
    indices = Image.frombytes("P", image.size, alpha.tobytes())
    indices.putpalette([0, 0, 0] * ALPHA_LEVELS)
    out = io.BytesIO()
    indices.save(out, "PNG", optimize=True, transparency=bytes(round(i * step) for i in range(ALPHA_LEVELS)))
    return out.getvalue(), image.size


def render_svg(path):
    import resvg_py

    data = resvg_py.svg_to_bytes(svg_path=str(path))
    return bytes(data)


def drawing_png(path):
    path = Path(path)
    if path.suffix.lower() == ".svg":
        return render_svg(path)
    return path.read_bytes()


def write_plan(png, target, const):
    small, size = shrink_png(png)
    encoded = base64.b64encode(small).decode("ascii")
    Path(target).write_text(f'export const {const} = "data:image/png;base64,{encoded}";\n')
    shown = Path(target).resolve()
    shown = shown.relative_to(ROOT) if shown.is_relative_to(ROOT) else shown
    print(f"Wrote {shown}: {size[0]} x {size[1]}, {len(small) // 1024} KB")
    return size


def plan_const_for(target):
    return plan_const(Path(target).name.removesuffix(".js"))


def load_plan(path):
    """The RGBA image in a *-plan.js module, or a PNG or SVG file."""
    path = Path(path)
    if path.suffix == ".js":
        match = re.search(r"base64,([A-Za-z0-9+/=]+)", path.read_text())
        if not match:
            raise SpecError(f"{path}: no base64 PNG found")
        data = base64.b64decode(match.group(1))
    else:
        data = drawing_png(path)
    image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_UNCHANGED)
    if image is None:
        raise SpecError(f"{path}: not an image")
    if image.ndim == 2 or image.shape[2] != 4:
        raise SpecError(f"{path}: the drawing needs a transparent background")
    return image


# --- Shapes -----------------------------------------------------------------------------------------


def label_regions(image):
    lines = (image[:, :, 3] > LINE_ALPHA).astype(np.uint8)
    size = 2 * LINE_GROW + 1
    lines = cv2.dilate(lines, np.ones((size, size), np.uint8))
    _, labels = cv2.connectedComponents((1 - lines).astype(np.uint8), connectivity=4)
    return labels


def outside_labels(labels):
    edges = np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])
    return set(int(v) for v in np.unique(edges)) - {0}


def inside_point(mask):
    """The point deepest inside a shape."""
    distance = cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 3)
    y, x = np.unravel_index(np.argmax(distance), distance.shape)
    return int(x), int(y)


def nearest_shape(labels, x, y, outside):
    """A suggestion for a point that landed on a line: the nearest point inside a shape."""
    for radius in range(1, 15):
        y0, y1 = max(0, y - radius), min(labels.shape[0], y + radius + 1)
        x0, x1 = max(0, x - radius), min(labels.shape[1], x + radius + 1)
        window = labels[y0:y1, x0:x1]
        hits = np.argwhere((window != 0) & ~np.isin(window, list(outside)))
        if len(hits):
            dy, dx = hits[np.argmin(np.hypot(hits[:, 0] + y0 - y, hits[:, 1] + x0 - x))]
            label = labels[y0 + dy, x0 + dx]
            return inside_point(labels == label)
    return None


def points_text(points):
    return " ".join(f"{int(x)},{int(y)}" for x, y in points)


def parse_points(text):
    return [tuple(int(v) for v in pair.split(",")) for pair in text.split()]


def outline(mask, hull=False):
    """A polygon around a shape, out to the middle of its border lines. With hull, one convex outline
    around every piece."""
    mask = cv2.dilate(mask.astype(np.uint8), np.ones((5, 5), np.uint8))
    # Join pieces split by a thin line, such as a door window and its quarter light.
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    # Pieces too far apart to join share one outline.
    contour = contours[0] if len(contours) == 1 and not hull else cv2.convexHull(np.concatenate(contours))
    contour = cv2.approxPolyDP(contour, 1.2, True)
    return points_text(point[0] for point in contour)


def door_strip(labels, outside, side, top, bottom, window):
    """The strip between the body's outer edge and the window, from top to bottom."""
    left = side.endswith("left")
    is_outside = np.isin(labels, list(outside))
    rows = list(range(top, bottom, 3)) + [bottom]
    outer, inner = [], []
    for y in rows:
        body = np.where(~is_outside[y])[0]
        outer.append(body.min() if left else body.max())
        glass = np.where(window[y])[0]
        inner.append((glass.min() - 3 if left else glass.max() + 3) if len(glass) else None)
    # The mirror sticks out from the body: replace rows whose edge jumps outwards.
    outer = np.array(outer, float)
    median = np.median(outer)
    jumped = outer < median - 4 if left else outer > median + 4
    outer[jumped] = np.interp(np.where(jumped)[0], np.where(~jumped)[0], outer[~jumped])
    known = [i for i, value in enumerate(inner) if value is not None]
    if not known:
        raise SpecError(f"{side} door: the window does not reach rows {top} to {bottom}")
    inner = np.interp(range(len(rows)), known, [inner[i] for i in known])
    strip = [(outer[i], y) for i, y in enumerate(rows)] + [(inner[i], y) for i, y in reversed(list(enumerate(rows)))]
    polygon = cv2.approxPolyDP(np.array([[[round(x), y]] for x, y in strip], np.int32), 1.0, True)
    return points_text(point[0] for point in polygon)


# --- Tracing ----------------------------------------------------------------------------------------


class Tracer:
    def __init__(self, spec, name):
        self.spec = spec
        self.name = name
        self.image = load_plan(ROOT / spec["plan"])
        self.labels = label_regions(self.image)
        self.outside = outside_labels(self.labels)
        self.height, self.width = self.labels.shape
        self.warnings = []
        opaque = np.where(self.image[:, :, 3].max(axis=0) > LINE_ALPHA)[0]
        self.centre_x = float(spec.get("centre_x", (opaque.min() + opaque.max()) / 2))

    def warn(self, message):
        self.warnings.append(message)

    def mirror_x(self, x):
        return int(round(2 * self.centre_x - x))

    def mirror_points(self, points):
        return [[self.mirror_x(x), y] for x, y in points]

    def shape(self, points, what, max_share=0.06):
        """The shapes containing the given points, checked for likely mistakes. A shape covering more than
        max_share of the drawing is probably the body rather than the part."""
        if not points:
            raise SpecError(f"{what}: no points given. Pick them from the regions image.")
        mask = np.zeros(self.labels.shape, bool)
        for point in points:
            if not (isinstance(point, list) and len(point) == 2 and all(isinstance(v, (int, float)) for v in point)):
                raise SpecError(f"{what}: {point!r} is not a point. Write points as [x, y].")
            x, y = int(point[0]), int(point[1])
            if not (0 <= x < self.width and 0 <= y < self.height):
                raise SpecError(f"{what}: {x},{y} is off the {self.width} x {self.height} drawing")
            label = int(self.labels[y, x])
            if label == 0:
                near = nearest_shape(self.labels, x, y, self.outside)
                hint = f" The nearest shape has a point at {near[0]},{near[1]}." if near else ""
                raise SpecError(f"{what}: {x},{y} is on a line, not inside a shape.{hint}")
            if label in self.outside:
                raise SpecError(f"{what}: {x},{y} is outside the car")
            piece = self.labels == label
            share = piece.sum() / piece.size
            if share > max_share:
                self.warn(f"{what}: the shape at {x},{y} covers {share:.0%} of the drawing. Is it the body instead of the part?")
            mask |= piece
        return mask

    def side_points(self, section, side):
        given = self.spec.get(section, {}).get(side)
        if given is not None:
            return given
        if side.endswith("right"):
            left = self.spec.get(section, {}).get(side.replace("right", "left"))
            if left is not None:
                return self.mirror_points(left)
        raise SpecError(f'{section}.{side} is not filled in. Pick points from the regions image.')

    def compare_sides(self, what, masks):
        left, right = masks
        a, b = int(left.sum()), int(right.sum())
        if min(a, b) and max(a, b) / min(a, b) > 1.4:
            self.warn(f"left and right {what} differ in size ({a} and {b} pixels). Is one the wrong shape?")

    def trace(self):
        spec = self.spec
        zones = {"doors": {}, "windows": {}}
        doors = spec.get("doors") or {}
        masks = {}
        for side in SIDES:
            masks[side] = window = self.shape(self.side_points("windows", side), f"{side} window")
            zones["windows"][side] = outline(window)
            part = "front" if side.startswith("front") else "rear"
            if not doors.get(part):
                raise SpecError(f"doors.{part} is not filled in: give its top and bottom rows, such as [300, 440].")
            top, bottom = doors[part]
            rows = np.where(window.any(axis=1))[0]
            if rows.min() < top - 12 or rows.max() > bottom + 12:
                self.warn(f"{side} window runs from row {rows.min()} to {rows.max()}, outside its door's rows {top} to {bottom}")
            zones["doors"][side] = door_strip(self.labels, self.outside, side, top, bottom, window)
        self.compare_sides("front windows", (masks["front-left"], masks["front-right"]))
        self.compare_sides("rear windows", (masks["rear-left"], masks["rear-right"]))

        if "boot_points" in spec:
            zones["boot"] = spec["boot_points"]
        else:
            boot = spec.get("boot")
            # A boot lid is one panel. Where the drawing splits it into pieces, such as a hatch's window,
            # spoiler, and lower glass, one outline goes around them all.
            zones["boot"] = outline(self.shape(boot, "boot"), hull=bool(boot) and len(boot) > 1)

        if "headlight_points" in spec:
            left = spec["headlight_points"]
            right = spec.get("headlight_points_right") or points_text((self.mirror_x(x), y) for x, y in parse_points(left))
            zones["headlights"] = [left, right]
        else:
            lamps = list(spec.get("headlights") or [])
            if not lamps:
                raise SpecError("headlights is not filled in. Pick a point inside the left lamp.")
            if len(lamps) == 1:
                lamps.append(self.mirror_points(lamps[0]))
            lights = [self.shape(points, f"headlight {i + 1}") for i, points in enumerate(lamps)]
            self.compare_sides("headlights", lights)
            zones["headlights"] = [outline(mask) for mask in lights]

        port = spec.get("charge_port")
        if port is None:
            raise SpecError("charge_port is not filled in: give the point the charge connector sits beside.")
        zones["chargePort"] = self.charge_port(port)

        for part in ("bonnet", "sunroof"):
            points = spec.get(part)
            if points:
                zones[part] = outline(self.shape(points, part, max_share=0.2), hull=len(points) > 1)
        wheels = spec.get("wheels")
        if wheels:
            if not (isinstance(wheels, list) and len(wheels) == 2):
                raise SpecError("wheels: give the front and rear axle rows, such as [150, 640]")
            zones["wheels"] = {"front": self.percent_down(wheels[0], "wheels"), "rear": self.percent_down(wheels[1], "wheels")}
        return zones

    def percent_down(self, y, what):
        view = vehicle_view_box(ROOT / self.spec["vehicle"]) or (0, 0, self.width, self.height)
        share = (y - view[1]) / view[3] * 100
        if not 0 <= share <= 100:
            raise SpecError(f"{what}: row {y} is outside the drawing's viewBox")
        return f"{round(share)}%"

    def charge_port(self, point):
        x, y = point
        return {"side": "left" if x < self.centre_x else "right", "top": self.percent_down(y, "charge_port")}


# --- Vehicle modules --------------------------------------------------------------------------------

POLYGON_BLOCKS = {
    "doors": r"  doors: \{.*?\n  \},",
    "windows": r"  windows: \{.*?\n  \},",
    "headlights": r"  headlights: \[.*?\n  \],",
    "boot": r'  boot: "[^"]*",',
    "chargePort": r"  chargePort: \{[^}]*\},",
    "wheels": r"  wheels: \{[^}]*\},",
    "bonnet": r'  bonnet: "[^"]*",',
    "sunroof": r'  sunroof: "[^"]*",',
}
OPTIONAL_BLOCKS = {"wheels", "bonnet", "sunroof"}


def vehicle_view_box(path):
    match = re.search(r'viewBox: "([^"]+)"', Path(path).read_text())
    return tuple(float(v) for v in match.group(1).split()) if match else None


def render_block(key, value):
    if key in ("doors", "windows"):
        return f"  {key}: {{\n" + "".join(f'    "{side}": "{value[side]}",\n' for side in SIDES) + "  },"
    if key == "headlights":
        return "  headlights: [\n" + "".join(f'    "{points}",\n' for points in value) + "  ],"
    if key in ("boot", "bonnet", "sunroof"):
        return f'  {key}: "{value}",'
    if key == "wheels":
        return f'  wheels: {{ front: "{value["front"]}", rear: "{value["rear"]}" }},'
    return f'  chargePort: {{ side: "{value["side"]}", top: "{value["top"]}" }},'


def read_vehicle(path):
    """The zones and charge port currently in a vehicle module."""
    text = Path(path).read_text()
    current = {}
    for key, pattern in POLYGON_BLOCKS.items():
        match = re.search(pattern, text, re.S)
        if not match:
            continue
        block = match.group(0)
        if key in ("doors", "windows"):
            current[key] = dict(re.findall(r'"([a-z-]+)": "([^"]*)"', block))
        elif key == "headlights":
            current[key] = re.findall(r'"([^"]*)"', block)
        elif key in ("boot", "bonnet", "sunroof"):
            current[key] = re.search(r'"([^"]*)"', block).group(1)
        else:
            current[key] = dict(re.findall(r'(side|top|front|rear): "([^"]*)"', block))
    return current


def write_vehicle(path, zones):
    text = Path(path).read_text()
    for key, pattern in POLYGON_BLOCKS.items():
        if key not in zones:
            # A part the spec no longer gives, such as a sunroof, is removed.
            text = re.sub(pattern + r"\n", "", text, count=1, flags=re.S)
            continue
        replacement = render_block(key, zones[key])
        text, count = re.subn(pattern, lambda _: replacement, text, count=1, flags=re.S)
        if count == 1:
            continue
        if key not in OPTIONAL_BLOCKS:
            raise SpecError(f"{path}: could not find its {key}")
        # A new optional part goes after the boot, at the end of the vehicle.
        text, count = re.subn(POLYGON_BLOCKS["boot"], lambda m: m.group(0) + "\n" + replacement, text, count=1)
        if count != 1:
            raise SpecError(f"{path}: could not find its boot to add {key} after")
    Path(path).write_text(text)


# --- Preview ----------------------------------------------------------------------------------------


def preview(tracer, zones, path, scale=2, margin=150):
    """The drawing with the zones in the card's colours, each labelled in the margin beside it."""
    height, width = tracer.image.shape[:2]
    canvas = np.full((height * scale, width * scale + 2 * margin, 3), 255, np.uint8)
    car = canvas[:, margin:margin + width * scale]

    entries = []
    for kind, key in (("door", "doors"), ("window", "windows")):
        for side, points in zones[key].items():
            entries.append((f"{side} {kind}", kind, points))
    for index, points in enumerate(zones["headlights"]):
        entries.append((("left" if index == 0 else "right") + " headlight", "light", points))
    entries.append(("boot", "boot", zones["boot"]))
    if "bonnet" in zones:
        entries.append(("bonnet", "boot", zones["bonnet"]))
    if "sunroof" in zones:
        entries.append(("sunroof", "window", zones["sunroof"]))

    for _, kind, points in entries:
        polygon = (np.array(parse_points(points), np.float64) * scale).astype(np.int32)
        colour, opacity = ZONE_COLOURS[kind]
        layer = car.copy()
        cv2.fillPoly(layer, [polygon], colour)
        cv2.addWeighted(layer, opacity, car, 1 - opacity, 0, dst=car)
    alpha = cv2.resize(tracer.image[:, :, 3], (width * scale, height * scale), interpolation=cv2.INTER_AREA)
    car[:] = (car * (1 - alpha[:, :, None] / 255.0)).astype(np.uint8)
    for _, kind, points in entries:
        polygon = (np.array(parse_points(points), np.float64) * scale).astype(np.int32)
        cv2.polylines(car, [polygon], True, (90, 90, 90), 1, cv2.LINE_AA)

    font = cv2.FONT_HERSHEY_SIMPLEX
    used = {"left": [], "right": []}
    for label, kind, points in entries:
        pts = np.array(parse_points(points), np.float64)
        cx, cy = pts.mean(axis=0) * scale
        on_left = cx < tracer.centre_x * scale
        column = used["left" if on_left else "right"]
        y = int(cy)
        while any(abs(y - other) < 16 for other in column):
            y += 16
        column.append(y)
        text_x = 6 if on_left else margin + width * scale + 6
        anchor_x = margin - 4 if on_left else margin + width * scale + 4
        cv2.line(canvas, (anchor_x, y), (int(cx) + margin, int(cy)), (150, 150, 150), 1, cv2.LINE_AA)
        cv2.putText(canvas, label, (text_x, y + 4), font, 0.4, (40, 40, 40), 1, cv2.LINE_AA)

    for axle in tracer.spec.get("wheels") or []:
        y = int(axle * scale)
        cv2.line(canvas, (margin - 30, y), (margin + width * scale + 30, y), (180, 120, 40), 1, cv2.LINE_AA)
        cv2.putText(canvas, "axle", (margin + width * scale - 30, y - 4), font, 0.4, (180, 120, 40), 1, cv2.LINE_AA)
    port = tracer.spec.get("charge_port")
    if port:
        centre = (int(port[0] * scale) + margin, int(port[1] * scale))
        cv2.circle(canvas, centre, 9, (71, 160, 67), 2, cv2.LINE_AA)
        cv2.putText(canvas, "charge port", (centre[0] - 40, centre[1] - 14), font, 0.4, (71, 160, 67), 1, cv2.LINE_AA)
    cv2.imwrite(str(path), canvas)


# --- Commands ---------------------------------------------------------------------------------------


def load_spec(path):
    path = Path(path)
    try:
        return json.loads(path.read_text())
    except json.JSONDecodeError as error:
        raise SpecError(f"{path}: {error}") from error


def trace_spec(path):
    spec = load_spec(path)
    tracer = Tracer(spec, Path(path).stem)
    zones = tracer.trace()
    return spec, tracer, zones


def print_warnings(name, tracer):
    for message in tracer.warnings:
        print(f"warning: {name}: {message}", file=sys.stderr)


def cmd_render(args):
    write_plan(render_svg(args.svg), args.plan, args.name or plan_const_for(args.plan))


def cmd_encode(args):
    write_plan(Path(args.png).read_bytes(), args.plan, args.name or plan_const_for(args.plan))


def cmd_regions(args):
    image = load_plan(args.plan)
    labels = label_regions(image)
    outside = outside_labels(labels)
    rng = np.random.default_rng(3)
    scale = 2
    view = np.full(image.shape[:2] + (3,), 255, np.uint8)
    found = []
    for label in range(1, labels.max() + 1):
        mask = labels == label
        area = int(mask.sum())
        if area < 100 or label in outside:
            continue
        view[mask] = rng.integers(110, 250, 3)
        found.append((label, inside_point(mask), area))
    view[image[:, :, 3] > LINE_ALPHA] = 0
    view = cv2.resize(view, None, fx=scale, fy=scale, interpolation=cv2.INTER_NEAREST)
    for label, (x, y), _ in found:
        cv2.circle(view, (x * scale, y * scale), 3, (0, 0, 0), -1)
        cv2.putText(view, f"{x},{y}", (x * scale + 5, y * scale + 5), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 0, 0), 1)
    cv2.imwrite(str(args.out), view)
    print(f"Wrote {args.out}. Each shape is marked with a point inside it, at twice the drawing's size.")
    print("  point      area")
    for _, (x, y), area in sorted(found, key=lambda item: (item[1][1], item[1][0])):
        print(f"  {x:>3},{y:<4} {area:>7}")


def cmd_zones(args):
    spec, tracer, zones = trace_spec(args.spec)
    print_warnings(Path(args.spec).stem, tracer)
    if args.preview:
        preview(tracer, zones, args.preview)
        print(f"Wrote {args.preview}")
    if args.write:
        write_vehicle(ROOT / spec["vehicle"], zones)
        print(f"Wrote zones to {spec['vehicle']}")
    if not args.preview and not args.write:
        print(json.dumps(zones, indent=2))


def cmd_check(args):
    specs = [Path(p) for p in args.specs] or sorted((ROOT / "scripts" / "zones").glob("*.json"))
    failures = 0
    for path in specs:
        name = path.stem
        try:
            spec, tracer, zones = trace_spec(path)
        except SpecError as error:
            print(f"{name}: {error}")
            failures += 1
            continue
        print_warnings(name, tracer)
        current = read_vehicle(ROOT / spec["vehicle"])
        differences = []
        for key in POLYGON_BLOCKS:
            want, have = zones.get(key), current.get(key)
            if isinstance(want, dict) and isinstance(have, dict):
                differences += [f"{key}.{part}" for part in want if want[part] != have.get(part)]
            elif want != have:
                differences.append(key)
        if differences:
            failures += 1
            print(f"{name}: {spec['vehicle']} differs from its spec in {', '.join(differences)}")
        else:
            print(f"{name}: up to date")
    if failures:
        print("\nRun: python3 scripts/plans.py zones scripts/zones/<id>.json --write")
        sys.exit(1)


def compact_json(data):
    """JSON with each point, and each short list of points, on one line."""
    text = json.dumps(data, indent=2)
    text = re.sub(r"\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]", r"[\1, \2]", text)
    text = re.sub(r"\[\s+((?:\[-?[\d.]+, -?[\d.]+\],?\s*)+)\]", lambda m: "[" + re.sub(r",\s+", ", ", m.group(1).strip()) + "]", text)
    text = re.sub(r"\[\s+((?:\[\[.*?\]\],?\s*)+)\]", lambda m: "[" + re.sub(r"\]\],\s+\[\[", "]], [[", m.group(1).strip()) + "]", text)
    assert json.loads(text) == data
    return text + "\n"


VEHICLE_TEMPLATE = """import {{ {plan_const} }} from "./{id}-plan.js";

// Zones and charge port: python3 scripts/plans.py zones scripts/zones/{id}.json --write
export const {const} = {{
  id: "{id}",
  label: "{label}",
  art: {plan_const},
  width: {width},
  height: {height},
  viewBox: "0 0 {width} {height}",
  chargePort: {{ side: "right", top: "50%" }},
  wheels: {{ front: "20%", rear: "80%" }},
  doors: {{
    "front-left": "0,0 1,0 0,1",
    "front-right": "0,0 1,0 0,1",
    "rear-left": "0,0 1,0 0,1",
    "rear-right": "0,0 1,0 0,1",
  }},
  windows: {{
    "front-left": "0,0 1,0 0,1",
    "front-right": "0,0 1,0 0,1",
    "rear-left": "0,0 1,0 0,1",
    "rear-right": "0,0 1,0 0,1",
  }},
  headlights: [
    "0,0 1,0 0,1",
    "0,0 1,0 0,1",
  ],
  boot: "0,0 1,0 0,1",
}};
"""


def cmd_new(args):
    vehicle_id = args.id
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", vehicle_id):
        raise SpecError("the id must be lower case words joined by hyphens, such as my-car")
    vehicles = ROOT / "src" / "vehicles"
    module = vehicles / f"{vehicle_id}.js"
    plan = vehicles / f"{vehicle_id}-plan.js"
    spec_path = ROOT / "scripts" / "zones" / f"{vehicle_id}.json"
    for path in (module, plan, spec_path):
        if path.exists():
            raise SpecError(f"{path.relative_to(ROOT)} already exists")
    const = plan_const(vehicle_id)
    width, height = write_plan(drawing_png(args.art), plan, f"{const}_PLAN")
    module.write_text(VEHICLE_TEMPLATE.format(id=vehicle_id, const=const, plan_const=f"{const}_PLAN",
                                              label=args.label.replace('"', '\\"'), width=width, height=height))
    print(f"Wrote {module.relative_to(ROOT)}")

    index = vehicles / "index.js"
    text = index.read_text()
    imports = list(re.finditer(r'^import .*;\n', text, re.M))
    text = text[:imports[-1].end()] + f'import {{ {const} }} from "./{vehicle_id}.js";\n' + text[imports[-1].end():]
    text, count = re.subn(r"export const VEHICLES = \[(.*?)\];", lambda m: f"export const VEHICLES = [{m.group(1)}, {const}];", text, count=1)
    if count != 1:
        raise SpecError(f"{index}: could not find the VEHICLES list")
    index.write_text(text)
    print(f"Added {const} to {index.relative_to(ROOT)}")

    spec = {
        "plan": str(plan.relative_to(ROOT)),
        "vehicle": str(module.relative_to(ROOT)),
        "windows": {"front-left": None, "rear-left": None},
        "doors": {"front": None, "rear": None},
        "boot": None,
        "headlights": None,
        "charge_port": None,
        "wheels": None,
    }
    spec_path.write_text(compact_json(spec))
    print(f"Wrote {spec_path.relative_to(ROOT)}")

    regions = Path(args.regions or f"{vehicle_id}-regions.png")
    cmd_regions(argparse.Namespace(plan=plan, out=regions))
    print(f"""
Next:
  1. Fill in {spec_path.relative_to(ROOT)} with points from {regions}. See the spec notes in
     python3 scripts/plans.py --help.
  2. python3 scripts/plans.py zones {spec_path.relative_to(ROOT)} --preview zones.png
  3. python3 scripts/plans.py zones {spec_path.relative_to(ROOT)} --write
  4. npm test && npm run build""")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)

    new = commands.add_parser("new", help="start a vehicle from a drawing")
    new.add_argument("id", help="lower case id, such as my-car")
    new.add_argument("--label", required=True, help="name shown in the editor, such as \"My Car\"")
    new.add_argument("--art", required=True, help="the drawing, SVG or PNG")
    new.add_argument("--regions", help="where to write the regions image")
    new.set_defaults(run=cmd_new)

    render = commands.add_parser("render", help="render an SVG drawing into a plan module")
    render.add_argument("svg")
    render.add_argument("plan", help="such as src/vehicles/my-car-plan.js")
    render.add_argument("--name", help="exported constant, such as MY_CAR_PLAN")
    render.set_defaults(run=cmd_render)

    encode = commands.add_parser("encode", help="store a PNG drawing as a plan module")
    encode.add_argument("png")
    encode.add_argument("plan", help="such as src/vehicles/my-car-plan.js")
    encode.add_argument("--name", help="exported constant, such as MY_CAR_PLAN")
    encode.set_defaults(run=cmd_encode)

    regions = commands.add_parser("regions", help="number a drawing's enclosed shapes")
    regions.add_argument("plan", help="a *-plan.js module, or a PNG or SVG drawing")
    regions.add_argument("out", help="PNG to write, at twice the drawing's size")
    regions.set_defaults(run=cmd_regions)

    zones = commands.add_parser("zones", help="trace the zones a spec names")
    zones.add_argument("spec", help="such as scripts/zones/my-car.json")
    zones.add_argument("--preview", help="PNG of the zones over the drawing")
    zones.add_argument("--write", action="store_true", help="write the zones into the vehicle module")
    zones.set_defaults(run=cmd_zones)

    check = commands.add_parser("check", help="fail if a vehicle module differs from its spec")
    check.add_argument("specs", nargs="*", help="specs to check; all of scripts/zones/ by default")
    check.set_defaults(run=cmd_check)

    args = parser.parse_args()
    try:
        args.run(args)
    except SpecError as error:
        sys.exit(f"error: {error}")


if __name__ == "__main__":
    main()

"""Trace a vehicle's highlight zones from the enclosed shapes in its plan drawing.

Needs OpenCV and NumPy (pip install -r scripts/requirements.txt).

1. See the enclosed regions of a plan, numbered, with a point inside each:

       python3 scripts/trace-zones.py regions src/vehicles/bmw-3-series-plan.js bmw-regions.png

2. Write a spec that names the regions by a point inside them, such as scripts/zones/bmw-3-series.json:

       {
         "plan": "src/vehicles/bmw-3-series-plan.js",
         "vehicle": "src/vehicles/bmw-3-series.js",
         "windows": {"front-left": [[60, 375]], "rear-left": [[60, 500], [61, 580]], ...},
         "doors": {"front": [304, 446], "rear": [452, 608]},
         "boot": [[175, 734]],
         "headlights": [[[74, 45]], [[276, 45]]]
       }

   - windows: points inside the glass for each side window. Several points join several pieces of glass.
   - doors: the top and bottom of the front and rear doors. A door is the strip between the body's outer
     edge and that side's window.
   - boot: points inside the boot lid. With several points, the zone is one outline around them all.
     Or "boot_points" with the outline as "x,y x,y ...", for a boot that is not an enclosed shape.
   - headlights: points inside each lamp, or "headlight_points" with the left lamp's outline as
     "x,y x,y ..." and "centre_x" to mirror it for the right lamp.

3. Trace the zones and check them over the drawing, then write them into the vehicle module:

       python3 scripts/trace-zones.py zones scripts/zones/bmw-3-series.json --preview bmw-zones.png
       python3 scripts/trace-zones.py zones scripts/zones/bmw-3-series.json --write

Coordinates are pixels of the plan image, the same space as the vehicle module's polygons.
"""
import argparse
import base64
import json
import re
import sys
from pathlib import Path

import cv2
import numpy as np

SIDES = ["front-left", "front-right", "rear-left", "rear-right"]
LINE_ALPHA = 60  # Pixels more opaque than this are lines.
LINE_GROW = 1  # Thicken lines by this many pixels, so small gaps in them still close a region.


def load_plan(path):
    """The RGBA image in a *-plan.js module, or a PNG file."""
    path = Path(path)
    if path.suffix == ".js":
        match = re.search(r"base64,([A-Za-z0-9+/=]+)", path.read_text())
        if not match:
            sys.exit(f"{path}: no base64 PNG found")
        data = np.frombuffer(base64.b64decode(match.group(1)), np.uint8)
    else:
        data = np.fromfile(path, np.uint8)
    image = cv2.imdecode(data, cv2.IMREAD_UNCHANGED)
    if image is None or image.ndim != 3 or image.shape[2] != 4:
        sys.exit(f"{path}: expected a PNG with transparency")
    return image


def label_regions(image):
    lines = (image[:, :, 3] > LINE_ALPHA).astype(np.uint8)
    size = 2 * LINE_GROW + 1
    lines = cv2.dilate(lines, np.ones((size, size), np.uint8))
    _, labels = cv2.connectedComponents((1 - lines).astype(np.uint8), connectivity=4)
    return labels


def inside_point(mask):
    """The point deepest inside a region."""
    distance = cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 3)
    y, x = np.unravel_index(np.argmax(distance), distance.shape)
    return int(x), int(y)


def region_at(labels, point, what):
    x, y = point
    label = labels[y, x]
    if label == 0:
        sys.exit(f"{what}: point {x},{y} is on a line, not inside a region")
    return labels == label


def regions_at(labels, points, what):
    mask = np.zeros(labels.shape, bool)
    for point in points:
        mask |= region_at(labels, point, what)
    return mask


def points_text(points):
    return " ".join(f"{int(x)},{int(y)}" for x, y in points)


def outline(mask, hull=False):
    """A polygon around a region, out to the middle of its border lines. With hull, one convex outline
    around every piece."""
    mask = cv2.dilate(mask.astype(np.uint8), np.ones((5, 5), np.uint8))
    # Join pieces split by a thin line, such as a door window and its quarter light.
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    # Pieces too far apart to join, such as a hatch's window, spoiler, and lower glass, share one outline.
    contour = contours[0] if len(contours) == 1 and not hull else cv2.convexHull(np.concatenate(contours))
    contour = cv2.approxPolyDP(contour, 1.2, True)
    return points_text(point[0] for point in contour)


def door_strip(labels, side, top, bottom, window):
    """The strip between the body's outer edge and the window, from top to bottom."""
    left = side.endswith("left")
    edges = np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]])
    outside = np.isin(labels, list(set(np.unique(edges)) - {0}))
    rows = list(range(top, bottom, 3)) + [bottom]
    outer, inner = [], []
    for y in rows:
        body = np.where(~outside[y])[0]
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
        sys.exit(f"{side} door: the window does not reach rows {top} to {bottom}")
    inner = np.interp(range(len(rows)), known, [inner[i] for i in known])
    strip = [(outer[i], y) for i, y in enumerate(rows)] + [(inner[i], y) for i, y in reversed(list(enumerate(rows)))]
    polygon = cv2.approxPolyDP(np.array([[[round(x), y]] for x, y in strip], np.int32), 1.0, True)
    return points_text(point[0] for point in polygon)


def mirror(points, centre_x):
    return points_text((centre_x - int(x), int(y)) for x, y in (pair.split(",") for pair in points.split()))


def trace(spec):
    image = load_plan(spec["plan"])
    labels = label_regions(image)
    zones = {"doors": {}, "windows": {}}
    door_rows = spec["doors"]
    for side in SIDES:
        window = regions_at(labels, spec["windows"][side], f"{side} window")
        zones["windows"][side] = outline(window)
        top, bottom = door_rows["front" if side.startswith("front") else "rear"]
        zones["doors"][side] = door_strip(labels, side, top, bottom, window)
    if "boot_points" in spec:
        zones["boot"] = spec["boot_points"]
    else:
        # A boot lid is one panel. Where the drawing splits it into pieces, such as a hatch's window,
        # spoiler, and lower glass, one outline goes around them all.
        zones["boot"] = outline(regions_at(labels, spec["boot"], "boot"), hull=len(spec["boot"]) > 1)
    if "headlight_points" in spec:
        zones["headlights"] = [spec["headlight_points"], mirror(spec["headlight_points"], spec["centre_x"])]
    else:
        zones["headlights"] = [
            outline(regions_at(labels, points, f"headlight {index + 1}"))
            for index, points in enumerate(spec["headlights"])
        ]
    return image, zones


def preview(image, zones, path, scale=2):
    """The plan on white with the zones filled in: blue doors, red windows, yellow lights, orange boot."""
    base = np.full(image.shape[:2] + (3,), 255, np.uint8)
    overlay = base.copy()

    def fill(points, colour):
        polygon = np.array([[int(v) for v in pair.split(",")] for pair in points.split()], np.int32)
        cv2.fillPoly(overlay, [polygon], colour)

    for points in zones["doors"].values():
        fill(points, (255, 140, 60))
    for points in zones["windows"].values():
        fill(points, (60, 60, 230))
    for points in zones["headlights"]:
        fill(points, (0, 200, 255))
    fill(zones["boot"], (0, 150, 250))
    out = cv2.addWeighted(overlay, 0.55, base, 0.45, 0)
    alpha = image[:, :, 3:4].astype(float) / 255
    out = (out * (1 - alpha)).astype(np.uint8)
    out = cv2.resize(out, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(path), out)


def write_vehicle(path, zones):
    """Replace the doors, windows, headlights, and boot in a vehicle module."""
    text = Path(path).read_text()

    def block(values):
        return "{\n" + "".join(f'    "{side}": "{values[side]}",\n' for side in SIDES) + "  }"

    replacements = [
        (r"  doors: \{.*?\n  \},", "  doors: " + block(zones["doors"]) + ","),
        (r"  windows: \{.*?\n  \},", "  windows: " + block(zones["windows"]) + ","),
        (r"  headlights: \[.*?\n  \],", "  headlights: [\n" + "".join(f'    "{p}",\n' for p in zones["headlights"]) + "  ],"),
        (r'  boot: "[^"]*",', f'  boot: "{zones["boot"]}",'),
    ]
    for pattern, replacement in replacements:
        text, count = re.subn(pattern, lambda _: replacement, text, count=1, flags=re.S)
        if count != 1:
            sys.exit(f"{path}: could not find the part matching {pattern!r}")
    Path(path).write_text(text)


def show_regions(plan, out):
    image = load_plan(plan)
    labels = label_regions(image)
    rng = np.random.default_rng(3)
    scale = 2
    view = np.full(image.shape[:2] + (3,), 255, np.uint8)
    found = []
    for label in range(1, labels.max() + 1):
        mask = labels == label
        area = int(mask.sum())
        if area < 100:
            continue
        view[mask] = rng.integers(110, 250, 3)
        found.append((label, inside_point(mask), area))
    view[image[:, :, 3] > LINE_ALPHA] = 0
    view = cv2.resize(view, None, fx=scale, fy=scale, interpolation=cv2.INTER_NEAREST)
    for label, (x, y), _ in found:
        cv2.circle(view, (x * scale, y * scale), 3, (0, 0, 0), -1)
        cv2.putText(view, str(label), (x * scale + 5, y * scale + 5), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 0), 1)
    cv2.imwrite(str(out), view)
    print("region  point inside   area")
    for label, (x, y), area in sorted(found, key=lambda item: (item[1][1], item[1][0])):
        print(f"{label:>6}  {x:>4},{y:<4}  {area:>8}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    regions = commands.add_parser("regions", help="number the enclosed regions of a plan")
    regions.add_argument("plan", help="a *-plan.js module or a PNG")
    regions.add_argument("out", help="PNG to write, at twice the plan's size")
    zones = commands.add_parser("zones", help="trace zones from a spec")
    zones.add_argument("spec", help="JSON spec, such as scripts/zones/bmw-3-series.json")
    zones.add_argument("--preview", help="PNG of the zones over the drawing")
    zones.add_argument("--write", action="store_true", help="write the zones into the spec's vehicle module")
    args = parser.parse_args()

    if args.command == "regions":
        show_regions(args.plan, args.out)
        return
    spec = json.loads(Path(args.spec).read_text())
    image, traced = trace(spec)
    if args.preview:
        preview(image, traced, args.preview)
    if args.write:
        write_vehicle(spec["vehicle"], traced)
        print(f"Wrote zones to {spec['vehicle']}")
    else:
        print(json.dumps(traced, indent=2))


if __name__ == "__main__":
    main()

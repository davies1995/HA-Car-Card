"""Draw top-down line-art plans in the card's house style, from measured proportions in cars.py.

  python3 scripts/lineart/draw.py [ids...]

writes art/<id>.svg and scripts/zones/<id>.json for each car (all of them by default). Then store the
drawing and trace its zones:

  python3 scripts/plans.py render art/<id>.svg src/vehicles/<id>-plan.js
  python3 scripts/plans.py zones scripts/zones/<id>.json --preview zones.png --write

Every drawing is 400 px wide, the body spanning x 31..369, front at the top. The left half is drawn in
<g id="side"> and mirrored; parts that cross the centre are drawn as halves meeting at x = 200.
Fractions are of the body length, from the nose.
"""
import json
import math
import sys
from pathlib import Path

X0, CX, TOP = 31.0, 200.0, 28.0
BODY_W = 2 * (CX - X0)


def bez(p0, p1, p2, p3, n=48):
    out = []
    for i in range(n + 1):
        t = i / n
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t * t
        d = t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out


def path_poly(points, closed=False):
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in points)
    return d + (" Z" if closed else "")


def lerp(a, b, t):
    return a + (b - a) * t


# Simplified line-art maker's badges, centred on 0,0 and about 20 to 30 px across.
BADGES = {
    "tesla": '<path d="M-11,-6 Q0,-11 11,-6"/><path d="M-7,-3 Q0,-5.5 7,-3 L1.3,-1.6 L0,10 L-1.3,-1.6 Z"/>',
    "hyundai": '<ellipse rx="13" ry="7.5"/><path d="M-5.5,5 L-1.5,-5 M5.5,-5 L1.5,5 M-3.5,0.6 L3.5,-0.6" stroke-width="1.5"/>',
    "kia": '<path d="M-15,6 L-12,-6 M-6,-6 L-12.6,0.4 L-9.4,6 M-3.5,6 L-0.5,-6 M2.5,6 L8,-6 L11,6"/>',
    "skoda": '<circle r="10"/><path d="M-7,5 C-6,-1.5 -1.5,-4.5 5.5,-4 M2.2,-7.4 L6,-4 L2.2,-0.6 M-7,5 C-3.5,3.2 -0.5,1.6 2.2,-0.6" stroke-width="1.4"/><circle cx="-1" cy="-1" r="1" stroke-width="1"/>',
    "vw": '<circle r="9.5"/><path d="M-3.4,-8.8 L0,-1.2 L3.4,-8.8 M-8,-4.2 L-3.2,7 L0,0.4 L3.2,7 L8,-4.2" stroke-width="1.4"/>',
    "mg": '<path d="M-4.2,-10 L4.2,-10 L10,-4.2 L10,4.2 L4.2,10 L-4.2,10 L-10,4.2 L-10,-4.2 Z"/>'
          '<path d="M-7,4 L-7,-4 L-4.5,0.8 L-2,-4 L-2,4 M6.6,-2.6 A3.6,4 0 1,0 6.8,2.4 L6.8,0.4 L4.4,0.4" stroke-width="1.3"/>',
    "nissan": '<path d="M-8.8,-3 A9.5,9.5 0 0,1 8.8,-3 M-8.8,3 A9.5,9.5 0 0,0 8.8,3"/><rect x="-14" y="-3" width="28" height="6" rx="0.5"/>',
    "polestar": '<path d="M-5,-0.5 L-0.8,-11 L3.4,-0.5 L-0.8,-4.5 Z M5,0.5 L0.8,11 L-3.4,0.5 L0.8,4.5 Z"/>',
    "bmw": '<circle r="10"/><circle r="6.5" stroke-width="1.3"/>'
           '<path d="M0,0 L0,-6.5 A6.5,6.5 0 0,0 -6.5,0 Z M0,0 L0,6.5 A6.5,6.5 0 0,0 6.5,0 Z" fill="#000" fill-opacity="0.45" stroke-width="1"/>',
    "pony": '<path d="M-14,-7 L-10.5,-11.5 L-9.8,-14 L-8.2,-11.5 L-4,-4.5 L3,-3.5 L8,-4 L12,-7.5 L15,-7 L11.5,-3 L9,-1 L14,3 L13,4.5 L6,1.5 L-4,1.5 L-12,3.8 L-12.5,2.2 L-7,-0.5 L-7.5,-2.5 L-10,-6.5 L-13,-5 Z" fill="#000" stroke-width="1"/>',
    "volvo": '<circle r="8.5"/><path d="M6,-6 L10.5,-10.5 M6.5,-10.5 L10.5,-10.5 L10.5,-6.5"/><path d="M-14,-6.5 L14,6.5" stroke-width="2.2"/>',
    "renault": '<path d="M0,-11 L7,0 L0,11 L-7,0 Z M0,-5.5 L3.5,0 L0,5.5 L-3.5,0 Z" stroke-width="1.4"/>',
}


class Car:
    def __init__(self, p):
        self.p = p
        self.L = BODY_W * p["L"] / p["W"]
        self.bottom = TOP + self.L
        self.height = int(round(self.bottom + 29))
        self.side = []  # (d, width) in the mirrored half
        self.centre = []  # drawn once
        self.extra_svg = []
        self.spec = {}

    def F(self, f):
        return TOP + f * self.L

    # --- outline ---------------------------------------------------------------------------------
    def outline(self):
        p = self.p
        # nose: (x offset of the corner start from the side, its drop below the nose centre, corner depth)
        ao, nd, nr = p.get("nose", (37, 13, 61))
        to, td, tr = p.get("tail", (55, 5, 46))
        ft, rt = p.get("taper", (2, 4))
        A = (X0 + ao, TOP + nd)
        front = bez((CX, TOP), (CX - 60, TOP), (A[0] + 0.7 * ao, TOP + 0.23 * nd), A)
        B = (X0 + ft, A[1] + nr)
        corner = bez(A, (A[0] - 0.6 * ao, A[1] + 0.7 * nd), (X0 + ft + 0.3, A[1] + 0.47 * nr), B)
        E = (X0 + to, self.bottom - td)
        D = (X0 + rt, E[1] - tr)
        side1 = bez(B, (B[0] - 0.3, B[1] + 38), (X0, B[1] + 78), (X0, B[1] + 118), 10)
        side2 = [(X0, D[1] - 120)]
        side3 = bez((X0, D[1] - 120), (X0, D[1] - 70), (D[0] - 0.4, D[1] - 34), D, 10)
        rcorner = bez(D, (D[0] + 0.3 * rt + 1, D[1] + 0.6 * tr), (E[0] - 0.6 * to, E[1] - 0.1 * tr), E)
        back = bez(E, (E[0] + 0.65 * to, E[1] + 0.8 * td), (CX - 38, self.bottom), (CX, self.bottom))
        pts = front + corner[1:] + side1[1:] + side2 + side3[1:] + rcorner[1:] + back[1:]
        self.out = pts
        self.side.append((path_poly(pts), 3))
        # Inward offset of the outline, for lamps.
        off = []
        self.normals = []
        for i, (x, y) in enumerate(pts):
            a = pts[max(0, i - 1)]
            b = pts[min(len(pts) - 1, i + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            n = math.hypot(dx, dy) or 1
            nx, ny = -dy / n, dx / n
            # point the normal into the car
            mid = (CX, TOP + self.L / 2)
            if (mid[0] - x) * nx + (mid[1] - y) * ny < 0:
                nx, ny = -nx, -ny
            off.append((x + nx * 3.5, y + ny * 3.5))
            self.normals.append((nx, ny))
        self.off = off
        self.Brow = B[1]
        self.Drow = D[1]

    def idx_nose_x(self, x):
        for i, (px, py) in enumerate(self.off):
            if px <= x:
                return i
        return 0

    def idx_side_y(self, y, from_end=False):
        rng = range(len(self.off) - 1, -1, -1) if from_end else range(len(self.off))
        for i in rng:
            px, py = self.off[i]
            if (not from_end and py >= y) or (from_end and py <= y):
                return i
        return 0

    def idx_tail_x(self, x):
        for i in range(len(self.off) - 1, -1, -1):
            if self.off[i][0] <= x:
                return i
        return len(self.off) - 1

    # --- lamps -----------------------------------------------------------------------------------
    def lamp(self, i1, i2, depth, style, bulge=0.5):
        """A lamp as a band along the outline from i1 to i2, `depth` px deep, tapered at the ends."""
        edge = self.off[i1:i2 + 1]
        n = len(edge) - 1
        inner = []
        for k, (x, y) in enumerate(edge):
            t = k / n
            if style == "angular":
                prof = min(1, t / 0.18) * (1 if t < bulge else max(0, (1 - t) / (1 - bulge)))
            elif style == "block":
                prof = 1.0
            else:
                prof = min(1, math.sin(math.pi * min(1, max(0, t))) * 1.7)
            d = depth * prof
            nx, ny = self.normals[i1 + k]
            inner.append((x + nx * d, y + ny * d))
        if style == "block":
            pts = edge + [inner[-1], inner[0]]
            inner = [inner[0], inner[-1]]
        else:
            pts = edge + inner[::-1][1:-1]
        return pts, inner  # inner runs from the i1 end to the i2 end

    def outline_x(self, y, rear=True):
        """x of the inner-offset outline on the left at row y."""
        mid = TOP + self.L / 2
        cands = [(abs(py - y), px) for px, py in self.off if px < 170 and ((py > mid) == rear)]
        return min(cands)[1]

    def headlights(self):
        p = self.p
        h = p.get("head", {})
        style = h.get("style", "wrap")
        i1 = self.idx_nose_x(h.get("x", 112))
        i2 = self.idx_side_y(self.F(h.get("to", 0.12)))
        pts, inner = self.lamp(i1, i2, h.get("depth", 12) * 1.7, style, h.get("bulge", 0.5))
        self.side.append((path_poly(pts, True), 2.5))
        self.head_inner = inner
        k = (i1 + i2) // 2
        e = self.off[k]
        nx, ny = self.normals[k]
        dep = h.get("depth", 12) * 1.7
        prof = 1 if style == "block" else 0.45
        pt = (round(e[0] + nx * dep * prof), round(e[1] + ny * dep * prof))
        if style == "angular":
            kk = i1 + int((i2 - i1) * h.get("bulge", 0.5))
            e = self.off[kk]; nx, ny = self.normals[kk]
            pt = (round(e[0] + nx * dep * 0.5), round(e[1] + ny * dep * 0.5))
        self.spec["headlights"] = [[list(pt)]]
        if style == "block":
            x0, x1 = min(q[0] for q in pts), max(q[0] for q in pts)
            y0, y1 = min(q[1] for q in pts), max(q[1] for q in pts)
            for j in range(3):
                sx = lerp(x0, x1, 0.5) + j * 10 - 10
                sy = lerp(y0, y1, 0.5) - 3
                self.side.append((f"M{sx:.1f},{sy:.1f} h6 v6 h-6 Z", 1.2))
            self.spec["headlights"] = [[[round(lerp(x0, x1, 0.3)), round(lerp(y0, y1, 0.75))]]]
        if style == "hammer":
            # A Volvo-style T inside the lamp, not touching it
            kk = i1 + int((i2 - i1) * 0.5)
            e = self.off[kk]; nx, ny = self.normals[kk]
            m1 = (e[0] + nx * dep * 0.25, e[1] + ny * dep * 0.25)
            t = (-ny, nx)
            self.side.append((f"M{m1[0] - t[0] * 9:.1f},{m1[1] - t[1] * 9:.1f} L{m1[0] + t[0] * 9:.1f},{m1[1] + t[1] * 9:.1f}", 1.5))
            self.spec["headlights"] = [[[round(e[0] + nx * dep * 0.6), round(e[1] + ny * dep * 0.6)]]]

    def taillights(self):
        p = self.p
        t = p.get("tail_light", {})
        style = t.get("style", "corner")
        i1 = self.idx_side_y(self.F(t.get("from", 0.90)))
        i2 = self.idx_tail_x(t.get("x", 112))
        pts, inner = self.lamp(i1, i2, t.get("depth", 9) * 1.6, "angular" if style == "angular" else "wrap", 0.4)
        self.side.append((path_poly(pts, True), 2.5))
        self.tail_inner = inner
        if style == "bar":
            # A light bar from the lamp's inner end across to the middle
            a = self.off[i2]
            nx, ny = self.normals[i2]
            y = a[1] + ny * 4
            self.side.append((f"M{a[0]:.1f},{y:.1f} L{CX},{y:.1f}", 2))

    # --- glass -----------------------------------------------------------------------------------
    def greenhouse(self):
        p = self.p
        self.wsF = self.F(p["fs"])
        cb = p.get("bulge", 26)
        self.cb = cb
        ax = p.get("ax", 66)
        self.ax = ax
        self.y1 = self.F(p["ws1"])
        self.rx = p.get("rx", 92)
        self.y2 = self.F(p["roof_end"])
        self.rxr = p.get("rxr", 96)
        y1, y2, rx, rxr, wsF = self.y1, self.y2, self.rx, self.rxr, self.wsF

        # Cowl
        cowl_end = (ax - 8, wsF - 12)
        self.cowl_end = cowl_end
        cowl = bez((CX, wsF - cb - 14), (130, wsF - cb - 14), (cowl_end[0] + 26, cowl_end[1] - 10), cowl_end, 16)
        self.side.append((path_poly(cowl), 2))
        self.cowl_top = wsF - cb - 14

        # Windscreen frame
        fr = bez((CX, wsF - cb), (130, wsF - cb), (ax + 18, wsF - 10), (ax, wsF), 16)
        self.side.append((path_poly(fr + [(rx, y1), (CX, y1)]), 3))
        # Glass
        g0 = self.F(p["ws0"])
        gb = y1 - 10
        gx0 = self.frame_x(g0) + 13
        gxb = rx + 10
        glass = bez((CX, g0 - cb + 4), (135, g0 - cb + 4), (gx0 + 16, g0 - 8), (gx0, g0), 16)
        glass += [(gxb, gb), (CX - 22, gb), (CX - 18, gb - 12), (CX, gb - 12)] if p.get("notch", True) else [(gxb, gb), (CX, gb)]
        self.side.append((path_poly(glass), 2))

        # Roof
        roof = [(CX, y1), (rx, y1)] + bez((rx, y1), (rx - 2, lerp(y1, y2, 0.35)), (rxr - 2, lerp(y1, y2, 0.7)), (rxr, y2 - 8), 12)[1:]
        roof += bez((rxr, y2 - 8), (rxr + 1, y2 - 2), (rxr + 10, y2), (rxr + 20, y2 + 1), 6)[1:]
        roof += bez((rxr + 20, y2 + 1), (rxr + 50, y2 + 4), (150, y2 + 6), (CX, y2 + 6), 10)[1:]
        self.side.append((path_poly(roof), 2.5))
        kind = p.get("roof", "glass")
        if kind in ("glass", "split"):
            inner = [(CX, y1 + 10), (rx + 10, y1 + 10)] + bez((rx + 10, y1 + 10), (rx + 8, lerp(y1, y2, 0.35)), (rxr + 8, lerp(y1, y2, 0.7)), (rxr + 10, y2 - 12), 12)[1:]
            inner += bez((rxr + 10, y2 - 12), (rxr + 40, y2 - 6), (150, y2 - 4), (CX, y2 - 4), 10)[1:]
            self.side.append((path_poly(inner), 1.5))
            if kind == "split":
                ys = self.F(p["split"])
                self.side.append((f"M{self.roof_x(ys) + 10:.1f},{ys:.1f} L{CX},{ys:.1f}", 2))
                self.side.append((f"M{self.roof_x(ys + 8) + 10:.1f},{ys + 8:.1f} L{CX},{ys + 8:.1f}", 2))
        if p.get("rails"):
            a, b = y1 + 18, y2 - 14
            self.side.append((path_poly([(self.roof_x(y) + 7, y) for y in (a, lerp(a, b, 0.5), b)]), 2))
        sun = p.get("sunroof")
        if sun:
            s0, s1 = self.F(sun[0]), self.F(sun[1])
            sx = sun[2] if len(sun) > 2 else rx + 18
            pts = [(CX, s0), (sx + 6, s0)] + bez((sx + 6, s0), (sx, s0), (sx, s0 + 6), (sx, s0 + 6), 2)[1:]
            pts += [(sx, s1 - 6)] + bez((sx, s1 - 6), (sx, s1), (sx + 6, s1), (sx + 6, s1), 2)[1:] + [(CX, s1)]
            self.side.append((path_poly(pts), 2.5))
            ins = [(CX, s0 + 8), (sx + 8, s0 + 8), (sx + 8, s1 - 8), (CX, s1 - 8)]
            self.side.append((path_poly(ins), 1.5))
            self.spec["sunroof"] = [[round(lerp(sx, CX, 0.5)), round(lerp(s0, s1, 0.5))]]

        # Rear glass
        r0, r1 = self.F(p["rg0"]), self.F(p["rg1"])
        rgx, rgx2 = p.get("rgx", 86), p.get("rgx2", 82)
        rear = bez((CX, r0 - 6), (150, r0 - 6), (rgx + 10, r0 - 2), (rgx + 4, r0), 10)
        rear += bez((rgx + 4, r0), (rgx - 1, r0 + 1), (rgx - 2, r0 + 5), (rgx - 1, r0 + 10), 4)[1:]
        rear += bez((rgx - 1, r0 + 10), (rgx - 1, r0 + 10), (rgx2, r1), (rgx2, r1), 2)[1:]
        rear += bez((rgx2, r1), (rgx2 + 40, r1 + 6), (150, r1 + 8), (CX, r1 + 8), 10)[1:]
        self.side.append((path_poly(rear), 2.5))
        self.r0, self.r1, self.rgx, self.rgx2 = r0, r1, rgx, rgx2
        if p.get("wiper", True):
            self.centre.append((f"M{CX},{r0 + 6:.1f} L{CX},{r1 - 4:.1f}", 2))
        if p.get("spoiler"):
            ys = self.F(p["spoiler"])
            self.side.append((f"M{rxr + 4:.1f},{ys:.1f} C{rxr + 40:.1f},{ys + 4:.1f} 150,{ys + 6:.1f} {CX},{ys + 6:.1f}", 2))

    def frame_x(self, y):
        t = (y - self.wsF) / (self.y1 - self.wsF)
        return lerp(self.ax, self.rx, max(0, min(1, t)))

    def roof_x(self, y):
        t = (y - self.y1) / (self.y2 - self.y1)
        t = max(0, min(1, t))
        return lerp(self.rx, self.rxr, t)

    def limit(self, y):
        """The inner limit for side glass at row y."""
        if y < self.y1:
            return self.frame_x(y)
        if y <= self.y2:
            return self.roof_x(y)
        return min(self.rxr, self.p.get("rgx", 86) - 4)

    def side_glass(self):
        p = self.p
        xo = p.get("xo", 53)
        gap = 8
        g = p["glass"]
        pieces = [("front", g[0], g[1], "front"), ("rear", g[2], g[3], p.get("rear_taper", "none"))]
        if p.get("quarter"):
            pieces.append(("quarter", p["quarter"][0], p["quarter"][1], "rear"))
        self.windows = {}
        for name, a, b, taper in pieces:
            ya, yb = self.F(a), self.F(b)
            rows = [ya + (yb - ya) * i / 20 for i in range(21)]
            inner = []
            for y in rows:
                x = self.limit(y) - gap
                if taper == "front":
                    x = min(x, xo + 3 + (y - ya) * 0.9)
                if taper == "rear" or taper == "point":
                    x = min(x, xo + 3 + (yb - y) * (0.9 if taper == "rear" else 0.5))
                inner.append(max(x, xo + 2))
            outer = [xo + (2 if name != "front" else 0)] * 21
            pts = [(outer[i], rows[i]) for i in range(21)] + [(inner[i], rows[i]) for i in range(20, -1, -1)]
            self.side.append((path_poly(pts, True), 2.5))
            # point inside: the widest row
            j = max(range(3, 18), key=lambda i: inner[i] - outer[i])
            self.windows[name] = [round((outer[j] + inner[j]) / 2), round(rows[j])]
        self.spec["windows"] = {"front-left": [self.windows["front"]], "rear-left": [self.windows["rear"]]}

    def doors(self):
        p = self.p
        g = p["glass"]
        d0 = self.F(p.get("d0", g[0] - 0.02))
        d1 = self.F(p.get("d1", (g[1] + g[2]) / 2))
        d2 = self.F(p.get("d2", g[3] + 0.015))
        for y in (d0, d1, d2):
            self.side.append((f"M{X0:.1f},{y:.1f} L46,{y:.1f}", 2.5))
        # Shoulder line
        top = self.wsF + 6
        bot = self.F(p.get("shoulder_end", 0.9))
        self.side.append((f"M44,{top:.1f} C46,{lerp(top, bot, 0.3):.1f} 46,{lerp(top, bot, 0.7):.1f} 46,{bot:.1f}", 2))
        # Handles
        for y in (d1 - 34, d2 - 30):
            self.side.append((f"M36,{y:.1f} L36,{y + 18:.1f}", 2.5))
        self.spec["doors"] = {"front": [round(d0), round(d1)], "rear": [round(d1) + 6, round(d2)]}

    def mirror(self):
        y = self.F(self.p["mirror"])
        self.side.append((f"M48,{y:.1f} L20,{y + 16:.1f} C10,{y + 22:.1f} 5,{y + 30:.1f} 7,{y + 36:.1f} C9,{y + 41:.1f} 16,{y + 41:.1f} 24,{y + 38:.1f} L48,{y + 26:.1f}", 3))
        self.side.append((f"M14,{y + 30:.1f} L42,{y + 14:.1f}", 2))

    def wheels(self):
        p = self.p
        oh = p.get("front_overhang", 0.45 * (p["L"] - p["WB"]))
        fa = self.F(oh / p["L"])
        ra = self.F((oh + p["WB"]) / p["L"])
        r = 340 / p["L"] * self.L
        for y in (fa, ra):
            self.side.append((f"M{X0 + 1:.1f},{y - r:.1f} C{X0 + 5:.1f},{y - r * 0.45:.1f} {X0 + 7:.1f},{y + r * 0.35:.1f} {X0 + 5:.1f},{y + r:.1f}", 2))
        self.spec["wheels"] = [round(fa), round(ra)]

    def bonnet(self):
        """The bonnet's leading edge from lamp to lamp, and wing lines from the lamps to the cowl."""
        p = self.p
        inner = self.head_inner  # from the nose end to the side end
        nose_y = TOP + p.get("nose_line", 30)
        # start where the lamp's inner edge is closest to that row, in its nose half
        half = inner[: max(2, len(inner) // 2)] if len(inner) > 2 else inner
        start = min(half, key=lambda q: abs(q[1] - nose_y))
        if len(inner) == 2:  # block lamp: from its inner bottom corner
            start = inner[0]
            nose_y = max(nose_y, start[1])
        self.side.append((f"M{start[0]:.1f},{start[1]:.1f} C{lerp(start[0], CX, 0.35):.1f},{nose_y - 6:.1f} 160,{nose_y - 8:.1f} {CX},{nose_y - 8:.1f}", 2.5))
        top = nose_y - 8
        if p.get("nose_bar"):
            self.side.append((f"M{start[0] + 4:.1f},{start[1] + 9:.1f} C{lerp(start[0], CX, 0.35):.1f},{nose_y + 2:.1f} 160,{nose_y:.1f} {CX},{nose_y:.1f}", 2))
            top = nose_y
        w = inner[-1] if len(inner) == 2 else inner[int(len(inner) * 0.8)]
        ce = self.cowl_end
        self.side.append((f"M{w[0]:.1f},{w[1]:.1f} C{w[0] + 4:.1f},{lerp(w[1], ce[1], 0.4):.1f} {ce[0] - 6:.1f},{lerp(w[1], ce[1], 0.75):.1f} {ce[0]:.1f},{ce[1]:.1f}", 2))
        point_y = lerp(top, self.cowl_top, 0.6)
        brand = p.get("brand")
        if brand:
            # The maker's badge where the maker puts it: on the bonnet's leading edge, or on the nose panel
            # in front of the bonnet. Either way clear of every other line.
            if p.get("badge_at", "bonnet") == "nose":
                y = (TOP + (nose_y - 8)) / 2 + 1
                scale = 0.8
            else:
                y = top + 18
                scale = 1
                point_y = max(point_y, y + 22)
            # Seen from above with the front at the top, a badge's top edge points back up the bonnet, so it
            # reads upside down.
            self.extra_svg.append(f'<g transform="translate({CX:g},{y:.1f}) rotate(180) scale({scale:g})" stroke-width="{1.6 / scale:.2f}">{BADGES[brand]}</g>')
        self.spec["bonnet"] = [[int(CX), round(point_y)]]
        for crease in p.get("creases", []):
            x1, f1, x2, f2 = crease
            y1, y2 = max(self.F(f1), top + 8), min(self.F(f2), self.cowl_top - 8)
            self.side.append((f"M{x1},{y1:.1f} Q{(x1 + x2) / 2 - 4:.1f},{(y1 + y2) / 2:.1f} {x2},{y2:.1f}", 1.8))

    def tail(self):
        """Tailgate shut line and bumper line, each starting at the body edge of its own row, and the boot outline."""
        p = self.p
        tg = p.get("tailgate", None)
        tgy = self.F(tg) if tg is not None else self.r1 + 16
        bump = self.bottom - p.get("bumper", 14)
        tx = self.outline_x(tgy) + 3
        bx = self.outline_x(bump) + 4
        self.side.append((f"M{tx:.1f},{tgy:.1f} C{lerp(tx, CX, 0.35):.1f},{tgy + 6:.1f} 160,{tgy + 7:.1f} {CX},{tgy + 7:.1f}", 2.5))
        self.side.append((f"M{bx:.1f},{bump:.1f} C{lerp(bx, CX, 0.35):.1f},{bump + 4:.1f} 160,{bump + 5:.1f} {CX},{bump + 5:.1f}", 2))
        if p.get("boot_from", "glass") == "glass":
            top_left = [(self.rgx - 1, self.r0 + 10), (self.rgx + 4, self.r0), (CX, self.r0 - 6)]
        else:  # saloon: the lid starts behind the rear glass
            top_left = [(self.rgx2 - 2, self.r1 + 4), (CX, self.r1 + 8)]
        edge = max(self.rgx2 - 6, tx + 8)
        side_pts = [(edge, tgy + 2), (max(self.rgx2 - 4, bx + 8), bump - 2)]
        poly = side_pts[::-1] + top_left + [(400 - x, y) for x, y in top_left[:-1][::-1]] + [(400 - x, y) for x, y in side_pts] + [(CX, bump + 3)]
        poly = [(round(x), round(y)) for x, y in poly]
        self.spec["boot_points"] = " ".join(f"{x},{y}" for x, y in poly)

    def charge(self):
        side, f = self.p["charge"]
        y = self.F(f)
        x = X0 + 4 if side == "left" else 400 - X0 - 4
        self.spec["charge_port"] = [int(x), round(y)]

    def build(self):
        self.outline()
        self.greenhouse()
        self.headlights()
        self.taillights()
        self.bonnet()
        self.side_glass()
        self.doors()
        self.mirror()
        self.wheels()
        self.tail()
        self.charge()

    def svg(self):
        p = self.p
        lines = [
            f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="400" height="{self.height}" viewBox="0 0 400 {self.height}">',
            f'  <!-- Top-down plan of {p["desc"]}, front at the top, {p["L"]} x {p["W"]} mm. Source for src/vehicles/{p["id"]}-plan.js. -->',
            '  <g fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">',
        ]
        for d, w in self.centre:
            lines.append(f'    <path d="{d}" stroke-width="{w}"/>')
        for element in self.extra_svg:
            lines.append(f"    {element}")
        lines.append("  </g>")
        lines.append('  <g id="side" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">')
        for d, w in self.side:
            lines.append(f'    <path d="{d}"' + ("" if w == 3 else f' stroke-width="{w}"') + "/>")
        lines.append("  </g>")
        lines.append('  <use xlink:href="#side" transform="matrix(-1 0 0 1 400 0)"/>')
        lines.append("</svg>")
        return "\n".join(lines) + "\n"


def main():
    here = Path(__file__).resolve().parent
    root = here.parent.parent
    sys.path.insert(0, str(here))
    sys.path.insert(0, str(root / "scripts"))
    from cars import CARS
    from plans import compact_json

    only = set(sys.argv[1:])
    for p in CARS:
        if only and p["id"] not in only:
            continue
        car = Car(p)
        car.build()
        (root / "art" / f'{p["id"]}.svg').write_text(car.svg())
        spec = {
            "plan": f'src/vehicles/{p["id"]}-plan.js',
            "vehicle": f'src/vehicles/{p["id"]}.js',
            "windows": car.spec["windows"],
            "doors": car.spec["doors"],
            "boot_points": car.spec["boot_points"],
            "headlights": car.spec["headlights"],
            "charge_port": car.spec["charge_port"],
            "wheels": car.spec["wheels"],
            "bonnet": car.spec["bonnet"],
        }
        if "sunroof" in car.spec:
            spec["sunroof"] = car.spec["sunroof"]
        (root / "scripts" / "zones" / f'{p["id"]}.json').write_text(compact_json(spec))
        print(f'Wrote art/{p["id"]}.svg and scripts/zones/{p["id"]}.json')


if __name__ == "__main__":
    main()

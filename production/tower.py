"""Tokyo Tower • parametric editorial reconstruction, in metres, Z up.

Run in Blender 4.5 LTS. See production/README.md for export and render steps.
Structural stations follow Miyaji Technical Report 18, Fig. 1. Small members,
fittings and the neighbourhood are representative. This is not an as-built BIM.
"""

import random
import sys
from collections import defaultdict
from functools import partial
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import prepare_studio

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "work"
OUT.mkdir(exist_ok=True)
rng = random.Random(1958)
V = Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Tokyo Tower | Shiba"
scene.unit_settings.system = "METRIC"
scene.render.engine = "CYCLES"

# Main chords: station z, distance from centre to outer chord.
LOWER = [
    (4.6, 42.55),
    (6, 41.87),
    (10, 39.85),
    (14, 37.75),
    (19, 35.2),
    (25, 32.45),
    (32, 29.25),
    (40, 25.6),
]
BODY = [
    (40, 25.6),
    (53.8, 20.4),
    (66, 16.68),
    (77.8, 14.5),
    (88.4, 12.85),
    (97.5, 11.65),
    (106.4, 10.72),
    (113.65, 10.15),
    (120, 9.68),
    (125, 9.3),
    (130, 8.98),
]
UPPER = [
    (130, 8.98),
    (141.1, 8.24),
    (151.7, 7.60),
    (161.95, 7.05),
    (171.84, 6.55),
    (181.3, 6.08),
    (190.2, 5.74),
    (199.0, 5.3),
    (207.55, 5),
    (215.64, 4.63),
    (223.55, 4.19),
    (231, 4.03),
    (238.4, 3.8),
    (245.7, 3.54),
    (252.65, 3.31),
]
RED, WHITE = "Enamel", "Porcelain"
DARK, GREY, STEEL = "Iron", "Silver", "Zinc"
GLASS, GLASS2, LAMP, BEACON = "Glass", "Glint", "Lamp", "Beacon"
PALETTE = {
    RED: ("EE451B", 0.29, 0.29),
    WHITE: ("F6F1E6", 0.25, 0.31),
    "Oxide": ("982715", 0.33, 0.4),
    "Concrete": ("BEB7A5", 0.03, 0.84),
    "Basalt": ("6F7371", 0.15, 0.71),
    "Limestone": ("DADBD1", 0.15, 0.62),
    DARK: ("263438", 0.53, 0.38),
    GREY: ("BCC4BE", 0.61, 0.37),
    STEEL: ("707B7E", 0.49, 0.4),
    GLASS: ("243E50", 0.47, 0.13),
    GLASS2: ("486678", 0.48, 0.14),
    LAMP: ("FFE6AE", 0.05, 0.21),
    BEACON: ("FF3610", 0.1, 0.3),
    "Roof": ("567B74", 0.18, 0.44),
}
mats = {}
for name, (hexcode, metal, rough) in PALETTE.items():
    m = bpy.data.materials.new(name)
    rgb = [int(hexcode[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    color = tuple(
        x / 12.92 if x < 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in rgb
    ) + (1,)
    m.diffuse_color = color
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    for key, val in [("Base Color", color), ("Metallic", metal), ("Roughness", rough)]:
        bs.inputs[key].default_value = val
    if name in [LAMP, BEACON]:
        bs.inputs["Emission Color"].default_value = color
        bs.inputs["Emission Strength"].default_value = 1.2 if name == LAMP else 5
    mats[name] = m

# Group by subassembly and finish. Each bucket becomes one editable mesh.
batches = defaultdict(lambda: [[], []])
group = "Ground"


def shape(points, faces, mat):
    verts, indices = batches[(group, mat)]
    start = len(verts)
    verts.extend(tuple(p) for p in points)
    indices.extend(tuple(start + i for i in face) for face in faces)


def join_rings(a, b, mat):
    n = len(a)
    sides = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    shape(a + b, [tuple(reversed(range(n))), tuple(range(n, 2 * n)), *sides], mat)


def box(x, y, z, dx, dy, dz, mat=RED, turn=0, taper=1):
    a, b = dx * 0.5, dy * 0.5
    c, s = cos(turn), sin(turn)

    def ring(h, k):
        return [
            (x + k * (i * c - j * s), y + k * (i * s + j * c), h)
            for i, j in ((-a, -b), (a, -b), (a, b), (-a, b))
        ]

    join_rings(ring(z - dz * 0.5, 1), ring(z + dz * 0.5, taper), mat)


def beam(a, b, w, mat=RED, d=None):
    # Rectangular stock. Normals are shared only within one flat face.
    a, b = V(a), V(b)
    n = (b - a).normalized()
    if n.length_squared < 0.5:
        return
    u = n.cross(V((0, 0, 1)) if abs(n.z) < 0.99 else V((1, 0, 0))).normalized()
    v = n.cross(u) * ((d or w) * 0.5)
    u *= w * 0.5

    def cap(p):
        return [p - u - v, p + u - v, p + u + v, p - u + v]

    join_rings(cap(a), cap(b), mat)


def tube(a, b, r, mat=RED, sides=12, r2=None):
    a, b = V(a), V(b)
    n = (b - a).normalized()
    u = n.cross(V((0, 0, 1)) if abs(n.z) < 0.999 else V((1, 0, 0))).normalized()
    v = n.cross(u)
    R = [
        u * cos(i * 2 * pi / sides) + v * sin(i * 2 * pi / sides) for i in range(sides)
    ]
    join_rings(
        [a + p * r for p in R], [b + p * (r if r2 is None else r2) for p in R], mat
    )


def drum(z, h, r, mat=WHITE, r2=None, sides=40):
    tube((0, 0, z), (0, 0, z + h), r, mat, sides, r2)


def local(k, x, y, z):
    return [(x, -y, z), (y, x, z), (-x, y, z), (-y, -x, z)][k % 4]


def paint(z):
    return RED if z < 130 or int((z - 130) / 29) % 2 == 0 else WHITE


def panel_beam(a, b, w, depth=None):
    # Keep both sides of a paint boundary exactly on the same plane.
    a, b = V(a), V(b)
    if a.z > b.z:
        a, b = b, a
    if b.z - a.z > 0.001:
        for h in (159, 188, 217, 246, 275, 304):
            if a.z < h < b.z:
                c = a.lerp(b, (h - a.z) / (b.z - a.z))
                beam(a, c, w, paint((a.z + c.z) * 0.5), depth)
                a = c
    beam(a, b, w, paint((a.z + b.z) * 0.5), depth)


def catwalk(z, r, opening, mat, railing=True):
    for k in range(4):
        t = k * pi / 2
        box(*local(k, 0, r - opening * 0.5, z), 2 * r - opening, opening, 0.19, mat, t)
        if not railing:
            continue
        for h in (0.52, 1.07):
            beam(local(k, -r, r, z + h), local(k, r, r, z + h), 0.052, mat)
        n = int(2 * r / 1.42) + 1
        for i in range(n):
            x = -r + i * 2 * r / n
            beam(local(k, x, r, z), local(k, x, r, z + 1.07), 0.048, mat)
        box(*local(k, 0, r + 0.03, z - 0.12), r * 2, 0.13, 0.29, mat, t)


def face_plate(k, x, y, z, w, h, m=RED, bolts=False):
    box(*local(k, x, y - 0.065, z), w, 0.24, h, m, k * pi / 2)
    if bolts:
        for i in (-1, 1):
            for j in (-1, 0, 1):
                u = x + i * w * 0.32
                v = z + j * h * 0.33
                tube(
                    local(k, u, y + 0.052, v),
                    local(k, u, y + 0.105, v),
                    0.047,
                    m,
                    6,
                    0.038,
                )


def foundations():
    global group
    group = "Ground"
    for x in [-40, 40]:
        for y in [-40, 40]:
            box(x, y, 0.42, 12, 12, 0.84, "Basalt")
            box(x, y, 2.56, 10.8, 10.8, 3.55, "Concrete", taper=0.75)
            box(x, y, 4.42, 8.6, 8.6, 0.34, STEEL)
            for i in [-3.4, 3.4]:
                for j in [-3.4, 3.4]:
                    box(x + i, y + j, 4.68, 1.3, 1.3, 0.34, "Oxide")
    group = "FootTown"
    box(0, 0, 10.25, 43.7, 43.7, 20.5, "Limestone")
    box(0, 0, 0.53, 47.2, 47.2, 1.06, "Basalt")
    for k in range(4):
        t = k * pi / 2
        for z in [3.1, 8.35, 13.1, 17.85]:
            box(*local(k, 0, 21.95, z), 43.4, 0.32, 3.1, GLASS, t)
            for j in range(-15, 16):
                box(*local(k, j * 1.38, 22.17, z), 0.085, 0.24, 3.2, STEEL, t)
            box(*local(k, 0, 22.35, z + 1.81), 44.85, 1.35, 0.44, "Limestone", t)
            box(*local(k, 0, 22.3, z - 1.61), 44.42, 0.84, 0.17, GREY, t)
        for j in [-20.8, -10.4, 0, 10.4, 20.8]:
            box(*local(k, j, 22.47, 10.85), 0.61, 1.38, 19.76, "Concrete", t)
        box(*local(k, 0, 24, 5.31), 23, 5, 0.73, WHITE, t)
        for j in (-10.3, 10.3):
            box(*local(k, j, 25.5, 3), 0.48, 0.48, 4.08, DARK, t)
        for j in range(-2, 3):
            box(*local(k, j * 4.1, 16.4, 21.07), 3.68, 4.2, 1.45, STEEL, t)
            for f in range(4):
                box(
                    *local(k, j * 4.1, 15.2 + f * 0.76, 21.82), 3.4, 0.43, 0.22, DARK, t
                )
        for j in (-18.3, 18.3):
            box(*local(k, j, 18.7, 22), 5.55, 6.5, 4.1, "Limestone", t)
            box(*local(k, j, 18.7, 24.09), 5.77, 6.6, 0.33, DARK, t)
    catwalk(20.64, 22.4, 2, STEEL)
    box(0, 0, 20.54, 40, 40, 0.29, "Roof")


def girder(a, b, w, mat=RED, deep=None):
    """Rolled section, built with a web and two flanges."""
    a, b = V(a), V(b)
    n = (b - a).normalized()
    v = n.cross(n.cross(V((0, 0, 1))).normalized()).normalized()
    height = deep or w
    dist = v * (height * 0.435)
    beam(a, b, w * 0.28, mat, height * 0.78)
    for sign in [-1, 1]:
        beam(a + dist * sign, b + dist * sign, w, mat, height * 0.14)


def arch():
    global group
    group = "Legs"
    inner = [37.65, 36.72, 33.89, 31.03, 27.51, 23, 17.84, 12.3]
    for k in range(4):
        F = partial(local, k)
        for i, ((z, r), (zt, rt)) in enumerate(pairwise(LOWER)):
            a, b = inner[i], inner[i + 1]
            beam(F(r, r, z), F(rt, rt, zt), 0.87, RED, 0.98)
            # Cover straps on the outer corners and continuous flange lips.
            for s in (-1, 1):
                beam(
                    F(r + s * 0.355, r - s * 0.355, z),
                    F(rt + s * 0.355, rt - s * 0.355, zt),
                    0.14,
                    RED,
                    1.11,
                )
            for s in (-1, 1):
                beam(F(s * r, r + 0.55, z), F(s * rt, rt + 0.55, zt), 0.205, RED, 0.13)
                if i > 1:
                    for j in range(5):
                        f = (j + 0.5) / 5
                        rr = r * (1 - f) + rt * f
                        zz = z * (1 - f) + zt * f
                        tube(
                            F(s * rr, rr + 0.565, zz),
                            F(s * rr, rr + 0.68, zz),
                            0.048,
                            RED,
                            6,
                            0.039,
                        )
            beam(F(a, a, z), F(b, b, zt), 0.51, "Oxide")
            beam(F(a, a, z), F(a, r, z), 0.4)
            beam(F(a, a, z), F(r, a, z), 0.4)
            if i == 6:
                beam(F(b, b, zt), F(b, rt, zt), 0.31)
                beam(F(b, b, zt), F(rt, b, zt), 0.31)
            beam(F(a, r, z), F(b, b, zt), 0.26, "Oxide")
            beam(F(r, a, z), F(b, b, zt), 0.26, "Oxide")
            for s in [-1, 1]:
                p, q, u, v = (
                    F(s * r, r, z),
                    F(s * a, r, z),
                    F(s * rt, rt, zt),
                    F(s * b, rt, zt),
                )
                beam(p, q, 0.46, RED, 0.43)
                girder(q, v, 0.74)
                girder(q, u, 0.46) if i % 2 else girder(p, v, 0.46)
                face_plate(k, s * a, r + 0.37, z, 1.04, 0.85, RED, i >= 2)
                face_plate(k, s * r, r + 0.54, z, 0.99, 0.87, RED, i >= 2)
        # The arch intrados meets the chord at the 40 m station.
        for s in [-1, 1]:
            a = F(s * 23, 32.45, 25)
            for x, y, z in [
                (18.2, 29.25, 31.4),
                (12.6, 27.1, 35.55),
                (6.2, 25.97, 38.81),
                (0, 25.6, 40),
            ]:
                b = F(s * x, y, z)
                girder(a, b, 0.67)
                a = b
            beam(F(s * 12.3, 25.6, 40), F(s * 12.6, 27.1, 35.55), 0.25)
            beam(F(s * 12.3, 25.6, 40), F(s * 6.2, 25.97, 38.81), 0.25)
            beam(F(s * 12.6, 27.1, 35.55), F(s * 17.84, 29.25, 32), 0.28)


def truss():
    global group
    group = "Lattice"
    for k in range(4):
        F = partial(local, k)
        for i, ((z, r), (zt, rt)) in enumerate(pairwise(BODY)):
            main = 0.79 - 0.026 * i
            beam(F(r, r, z), F(rt, rt, zt), main)
            girder(F(-r, r, z), F(r, r, z), 0.47 if i < 6 else 0.35)
            if i < 5:
                for s in [-1, 1]:
                    beam(F(s * r, r + 0.37, z), F(s * rt, rt + 0.37, zt), 0.19)
            # Two stacked Warren trusses sharing a centre post and secondary ties.
            for j in (-1, -0.5, 0, 0.5, 1):
                wid = 0.26 if abs(j) == 0.5 else 0.19
                if abs(j) < 1:
                    beam(F(j * r, r, z), F(j * rt, rt, zt), wid)
                face_plate(
                    k, j * r, r + 0.255, z, 1.07 if i < 6 else 0.72, 0.86, RED, i < 5
                )
            for j in range(4):
                x0, x1 = -1 + j * 0.5, -0.5 + j * 0.5
                a, b, c, d = (
                    F(x0 * r, r, z),
                    F(x1 * r, r, z),
                    F(x0 * rt, rt, zt),
                    F(x1 * rt, rt, zt),
                )
                up = (j + i) % 2 == 0
                w = 0.51 if i < 6 else 0.4
                girder(a if up else b, d if up else c, w) if i < 6 else beam(
                    a if up else b, d if up else c, w
                )
                if i < 1 or i < 8 and j in (0, 3):
                    beam(b if up else a, c if up else d, 0.21, "Oxide")
            if i % 2 == 0:
                beam(F(-r, r, z), F(r * 0.5, -r, z), 0.18, "Oxide")
                beam(F(r, r, z), F(r * 0.19, r * 0.19, z), 0.21, "Oxide")
        for i, ((z, r), (zt, rt)) in enumerate(pairwise(UPPER)):
            # A succession of V bracing above the main deck.
            u = 0.43 if z < 190 else 0.32
            panel_beam(F(r, r, z), F(rt, rt, zt), u)
            panel_beam(F(-r, r, z), F(r, r, z), u * 0.56)
            for s in [-1, 1]:
                panel_beam(F(0, r, z), F(s * rt, rt, zt), u * 0.81)
                panel_beam(
                    F(s * r, r, z),
                    F(s * 0.5 * (r + rt) * 0.5, (r + rt) * 0.5, (z + zt) * 0.5),
                    u * 0.36,
                )
                panel_beam(F(0, r, z), F(s * 0.48 * rt, rt, zt), u * 0.22)
                face_plate(k, s * r, r + 0.2, z, 0.61, 0.74, paint(z))
            face_plate(k, 0, r + 0.16, z, 0.84, 0.77, paint(z))
            panel_beam(F(r, r, z), F(-r * 0.5, r * 0.5, z), 0.105)
        beam(F(-3.31, 3.31, 252.65), F(3.31, 3.31, 252.65), 0.24, RED)
    group = "Galleries"
    for z, r, w in [
        (65.85, 18.4, 1.86),
        (97.35, 12.9, 1.45),
        (106.6, 11.8, 1.4),
        (112.85, 10.84, 1.2),
        (135.35, 10.52, 2.26),
        (170.6, 7.51, 1.14),
        (190, 6.84, 1.3),
        (198.8, 6.4, 1.21),
        (215.43, 5.88, 1.2),
        (220.5, 6.24, 1.8),
        (231.1, 5.48, 1.67),
        (238.6, 5.1, 1.44),
        (246.20, 5.2, 1.47),
        (252.68, 4.65, 1.34),
    ]:
        catwalk(z, r, w, paint(z))
        for k in range(4):
            for s in [-1, 1]:
                beam(
                    local(k, s * 0.84 * r, r, z - 0.08),
                    local(k, s * 0.84 * r, r - 0.84 * w, z - 1.6),
                    0.095,
                    paint(z),
                )
            # Small deck and work lights along gallery edges.
            box(*local(k, 0, r - 0.2, z + 0.32), 0.57, 0.42, 0.43, DARK, k * pi / 2)
            box(*local(k, 0, r + 0.014, z + 0.34), 0.49, 0.04, 0.28, LAMP, k * pi / 2)


def shafts():
    global group
    group = "Lift"
    box(0, 0, 72, 6.5, 6.5, 103.3, "Oxide")
    for k in range(4):
        F = partial(local, k)
        t = k * pi / 2
        box(*F(0, 3.3, 71.87), 5.43, 0.26, 101.6, DARK, t)
        for s in [-1, 0, 1]:
            box(*F(s * 2.02, 3.45, 71.9), 1.68, 0.27, 101.6, STEEL, t)
        for j in (-1.5, -0.5, 0.5, 1.5):
            box(*F(j * 2, 3.69, 72), 0.19, 0.42, 103.2, RED, t)
        for j in range(26):
            z = 21 + 3.92 * j
            beam(F(-3.6, 3.84, z), F(3.6, 3.84, z), 0.14)
            beam(F(-3.6, 3.84, z), F(0, 3.84, z + 3.92), 0.14)
            beam(F(3.6, 3.84, z), F(0, 3.84, z + 3.92), 0.14)
            beam(F(3.6, 3.84, z), F(3.6, 3.84, z + 3.92), 0.21)
        for j in range(23):
            z = 130 + j * 4.07
            mat = paint(z + 1.96)
            box(*F(0, 1.34, z + 2), 2.75, 0.22, 4.08, STEEL, t)
            panel_beam(F(1.49, 1.5, z), F(1.49, 1.5, z + 4.07), 0.135)
            beam(F(-1.5, 1.5, z), F(1.5, 1.5, z), 0.1, mat)
            panel_beam(F(-1.5, 1.52, z), F(1.5, 1.52, z + 4.07), 0.11)
            panel_beam(F(1.5, 1.52, z), F(-1.5, 1.52, z + 4.07), 0.11)
    group = "Stairs"
    # Representative open stair. 40 flights, 15 risers each, with handrails.
    rise = (120 - 20.7) / 600
    for i in range(40):
        k = i % 4
        z = 20.7 + i * rise * 15
        for j in range(15):
            box(
                *local(k, (j - 7) * 0.5, 4.84, z + (j + 1) * rise),
                0.514,
                1.45,
                0.089,
                RED,
                k * pi / 2,
            )
        for y in (4.12, 5.56):
            beam(
                local(k, -3.75, y, z - 0.08),
                local(k, 3.75, y, z + rise * 15 - 0.08),
                0.15,
                RED,
                0.24,
            )
            beam(
                local(k, -3.75, y, z + 1.05),
                local(k, 3.75, y, z + rise * 15 + 1.05),
                0.056,
            )
            for j in range(6):
                pos = (j - 2.5) * 1.5
                zf = z + (3 * j) * rise
                beam(local(k, pos, y, zf), local(k, pos, y, zf + 1.06), 0.052)
        box(*local(k, 4.66, 4.66, z + 15 * rise), 1.85, 1.85, 0.18, RED)
        beam(local(k, 5.55, 5.55, z), local(k, 5.55, 5.55, z + 15 * rise), 0.166)
        beam(
            local(k, 3.75, 5.55, z + 15 * rise + 1.05),
            local(k, 5.55, 5.55, z + 15 * rise + 1.05),
            0.058,
        )
        beam(
            local(k, 5.55, 3.75, z + 15 * rise + 1.05),
            local(k, 5.55, 5.55, z + 15 * rise + 1.05),
            0.058,
        )


def main_deck():
    global group
    group = "MainDeck"
    # Lower service floors, louvres and raking cantilever struts.
    box(0, 0, 113.61, 19.25, 19.25, 12.1, "Oxide")
    for k in range(4):
        F = partial(local, k)
        t = k * pi / 2
        for i in range(19):
            z = 108.12 + i * 0.56
            box(*F(0, 9.69, z), 19.14, 0.23, 0.26, RED, t)
        for j in range(-4, 5):
            beam(F(j * 2.48, 10, 113.69), F(j * 3.24, 13.5, 120), 0.35, RED)
            if j < 4:
                beam(F(j * 2.48, 10, 113.69), F((j + 1) * 3.24, 13.5, 120), 0.152)
    box(0, 0, 125, 26.63, 26.63, 10, GLASS, taper=1.077)
    for z, width, h, color in [
        (119.95, 27.45, 0.53, GREY),
        (120.51, 27.46, 0.58, WHITE),
        (123.76, 28.17, 0.67, WHITE),
        (124.54, 28.39, 0.98, STEEL),
        (125.22, 28.59, 0.39, GREY),
        (128.68, 29.14, 0.65, WHITE),
        (129.36, 29.42, 0.72, GREY),
        (130.02, 29.78, 0.77, WHITE),
    ]:
        box(0, 0, z, width, width, h, color)
    for k in range(4):
        for z, w in [(120.88, 13.51), (125.45, 13.99)]:
            F = partial(local, k)
            for i in range(28):
                u = i / 14 - 1
                a, b = F(u * w, w, z), F(u * (w + 0.31), w + 0.31, z + 2.91)
                beam(a, b, 0.105, GREY)
                if rng.random() < 0.34:
                    x = (u + 1 / 28) * (w + 0.16)
                    box(*F(x, w + 0.18, z + 1.24), 0.88, 0.05, 2.32, GLASS2, k * pi / 2)
            beam(
                F(-w - 0.17, w + 0.21, z + 1.56),
                F(w + 0.17, w + 0.21, z + 1.56),
                0.074,
                GREY,
            )
        for j in range(-13, 14):
            box(*local(k, j * 1.03, 14.33, 124.43), 0.89, 0.12, 0.39, DARK, k * pi / 2)
        for j in range(-6, 7):
            box(
                *local(k, j * 2.11, 14.755, 129.53), 1.64, 0.14, 0.205, LAMP, k * pi / 2
            )
    catwalk(130.4, 14.68, 1.39, GREY)
    box(0, 0, 131.52, 17.4, 17.4, 2.23, WHITE)
    drum(137.65, 1.9, 6.02, GLASS)
    drum(139.55, 0.27, 6.38, GREY)
    drum(139.82, 1.36, 6.35, WHITE, 2.9)
    for i in range(20):
        t = pi * i / 10
        box(6.07 * cos(t), 6.07 * sin(t), 138.57, 0.165, 0.16, 2.1, WHITE, t)


def top_deck():
    global group
    group = "TopDeck"
    drum(221.4, 1.94, 3.2, WHITE, 6.48)
    drum(223.34, 0.47, 6.73, GREY)
    drum(223.81, 2.89, 6.57, GLASS, 7.02)
    drum(226.7, 0.24, 7.12, LAMP)
    drum(226.94, 0.91, 7.07, WHITE, 5.37)
    drum(227.85, 0.93, 5.27, GLASS2)
    drum(228.78, 0.45, 5.51, WHITE)
    for j in range(40):
        a = j * pi / 20
        beam(
            (6.61 * cos(a), 6.61 * sin(a), 223.75),
            (7.09 * cos(a), 7.09 * sin(a), 226.79),
            0.095,
            GREY,
        )
        if j % 4 == 0:
            beam(
                (3.18 * cos(a), 3.18 * sin(a), 221.35),
                (6.42 * cos(a), 6.42 * sin(a), 223.32),
                0.19,
                GREY,
            )
    group = "Arrays"
    for h, r, rise, n, m in [
        (216.6, 5.32, 2.7, 2, WHITE),
        (237.16, 5.33, 1.68, 1, WHITE),
        (240, 5.25, 5.63, 4, WHITE),
        (247.35, 5.25, 5.28, 4, RED),
    ]:
        for i in range(16):
            a = i * pi / 8
            x, y = cos(a), sin(a)
            for j in range(n):
                z = h + rise * j / n
                box(
                    x * r, y * r, z + rise / (2 * n), 0.83, 1.98, rise / n - 0.135, m, a
                )
                box(
                    x * (r + 0.431),
                    y * (r + 0.431),
                    z + rise / (2 * n),
                    0.066,
                    1.72,
                    rise / n - 0.235,
                    m,
                    a,
                )
                beam(
                    (x * (r - 0.41), y * (r - 0.41), z),
                    (x * (r - 2), y * (r - 2), z),
                    0.11,
                    STEEL,
                )
    for z in [65.85, 97.4, 130.48, 171.2, 190.35, 216, 229.66, 246.2]:
        r = (
            min(BODY + UPPER, key=lambda p: abs(p[0] - z))[1] + 0.96
            if z != 130.48
            else 14.21
        )
        for k in range(4):
            x, y, _ = local(k, r, r, z)
            tube((x, y, z), (x, y, z + 1.17), 0.097, DARK, 8)
            tube((x, y, z + 1.16), (x, y, z + 1.56), 0.18, BEACON, 8)
            if z > 150:
                u, v, _ = local(k, r + 1.18, r + 1.18, z)
                beam((x, y, z), (u, v, z + 1.53), 0.084, paint(z))
                beam((u, v, z + 1.53), (u, v, z + 3.81), 0.072, STEEL)
    for z, r in [(159, 7.3), (171, 6.6), (190.4, 5.8), (216, 4.6)]:
        for k in range(4):
            if (k + int(z)) % 3 == 0:
                continue
            p, q = (
                local(k, r * 0.69, r, z + 0.69),
                local(k, r * 0.69, r + 1.31, z + 0.81),
            )
            tube(p, q, 0.195, STEEL, 10)
            tube(q, local(k, r * 0.69, r + 1.63, z + 0.9), 0.78, WHITE, 20, 0.89)


def antenna():
    global group
    group = "Mast"
    # The full assembly includes 10.65 m hidden within the head of the frame.
    stations = [(242, 1.48), (270, 1.48), (312.6, 0.55)]
    for ix, ((za, ra), (zb, rb)) in enumerate(pairwise(stations)):
        n = [14, 21][ix]
        for j in range(n):
            z = za + (zb - za) * j / n
            zt = za + (zb - za) * (j + 1) / n
            a, b = ra + (rb - ra) * j / n, ra + (rb - ra) * (j + 1) / n
            for k in range(4):
                F = partial(local, k)
                panel_beam(F(a, a, z), F(b, b, zt), 0.155)
                panel_beam(F(-a, a, z), F(b, b, zt), 0.081)
                panel_beam(F(a, a, z), F(-b, b, zt), 0.081)
                panel_beam(F(a, a, z), F(-a, a, z), 0.104)
                if j % 2 == 0 and z > 252:
                    for s in [-1, 1]:
                        panel_beam(
                            F(s * a * 0.85, a + 0.26, z),
                            F(s * b * 0.85, b + 0.26, zt),
                            0.095,
                        )
            if j % 4 == 0:
                drum(z, 0.12, a * 1.57, paint(z), sides=16)
    for z, h, r, mat in [
        (242, 33, 0.68, RED),
        (275, 29, 0.52, WHITE),
        (304, 8.6, 0.39, RED),
        (312.6, 1, 0.79, WHITE),
        (313.6, 11.5, 0.54, RED),
        (325.1, 5.7, 0.27, RED),
        (330.8, 2.2, 0.078, DARK),
    ]:
        drum(z, h, r, mat, sides=12)
    for i in range(8):
        z = 313.69 + i * 1.53
        drum(z, 0.16, 0.63, RED, sides=16)
    for z in [268, 287.81, 305.92, 312.61, 325.2, 330.46]:
        drum(z, 0.24, 0.91 if z < 314 else 0.32, BEACON, sides=12)
    for j in range(4):
        for v in [-1, 1]:
            x, y, z = local(j, v * 0.7, 1.81, 253.4)
            tube((x, y, z), (x, y, z + 16), 0.093, RED, 6)


def assemble():
    for fn in [foundations, arch, truss, shafts, main_deck, top_deck, antenna]:
        fn()
    collections = {}
    for (sub, mat), (verts, faces) in batches.items():
        if sub not in collections:
            coll = bpy.data.collections.new(sub)
            scene.collection.children.link(coll)
            collections[sub] = coll
        name = sub + "__" + mat
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        mesh.materials.append(mats[mat])
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        collections[sub].objects.link(obj)
        obj["assembly"] = sub
        obj["finish"] = mat
    print(
        "Grouped meshes",
        len(batches),
        "faces",
        sum(len(b[1]) for b in batches.values()),
    )


assemble()
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "tower-full.glb"),
    export_format="GLB",
    export_yup=True,
    export_texcoords=False,
    export_normals=True,
    export_extras=True,
    export_lights=False,
    export_cameras=False,
)
# Render materials, studio and cameras are built after exporting the interactive asset.
prepare_studio(scene, mats, ROOT, OUT)

"""
Modellazione 3D precisa dei monumenti di Ferrara con Blender (headless).

Legge data/landmarks.json (footprint e altezze da OpenStreetMap, ODbL) e
costruisce per ogni monumento un modello 3D con Blender 4.2 (bpy):
  - Castello Estense: mura sul footprint reale, cortile, merlature, 4 torri
    angolari (34 m da OSM), fossato con acqua;
  - Cattedrale di San Giorgio: corpo sul footprint reale, tetto a due falde,
    facciata marmorea con portali, rosone e loggia cieca;
  - Palazzo dei Diamanti: corpo, tetto a padiglione, bugne a punta di diamante
    sulle quattro facciate, cantonali, portale;
  - Palazzo della Ragione: porticato a colonne, loggia, tetto, Torre dei Ribelli;
  - Palazzo Municipale: corpo a corte con cortile interno, merlature, torri
    della Vittoria e dell'Orologio.
Esporta un GLB per monumento in public/models/landmarks/ + manifest.json,
e salva i sorgenti .blend in models-src/.

Uso (Blender 4.2 LTS, headless):
  blender --background --python scripts/blender/build_landmarks.py
Con BLENDER_BIN si puo indicare il binario; altrimenti 'blender' nel PATH.
"""
import bpy
import hashlib
import json
import math
import os
import sys
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
DATA = os.path.join(ROOT, "data", "landmarks.json")
OUT_DIR = os.path.join(ROOT, "public", "models", "landmarks")
SRC_DIR = os.path.join(ROOT, "models-src")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(SRC_DIR, exist_ok=True)

# ---------- colori (sRGB -> lineare per Blender) ----------
def srgb(hex_color):
    h = hex_color.lstrip("#")
    vals = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in vals) + (1.0,)

MATERIALS = {
    "brick": ("#b4553c", 0.85, 0.0),
    "brick_light": ("#c47a5a", 0.85, 0.0),
    "brick_dark": ("#8f3f2c", 0.85, 0.0),
    "roof": ("#a84a32", 0.78, 0.0),
    "roof_dark": ("#8a3b28", 0.78, 0.0),
    "stone": ("#efe2cc", 0.68, 0.0),
    "stone_warm": ("#dcc8a8", 0.74, 0.0),
    "stone_dark": ("#c2ab88", 0.74, 0.0),
    "plaster": ("#ead9bb", 0.8, 0.0),
    "dark": ("#2b2520", 0.55, 0.0),
    "water": ("#2f6f86", 0.18, 0.0),
    "gold": ("#c9a45a", 0.35, 0.6),
}

LAT_M = 110540.0
LON_M = 111320.0

def to_local(origin, pt):
    lat0, lon0 = origin
    lat, lon = pt
    x = (lon - lon0) * LON_M * math.cos(math.radians(lat0))
    y = -(lat - lat0) * LAT_M
    return (x, y)

def ring_xy(origin, ring):
    return [to_local(origin, p) for p in ring]

def ring_area(xy):
    s = 0.0
    for i in range(len(xy)):
        x1, y1 = xy[i]; x2, y2 = xy[(i + 1) % len(xy)]
        s += x1 * y2 - x2 * y1
    return abs(s) / 2.0

def obb(points):
    best = None
    n = len(points)
    for i in range(n):
        x1, y1 = points[i]; x2, y2 = points[(i + 1) % n]
        dx, dy = x2 - x1, y2 - y1
        seg = math.hypot(dx, dy)
        if seg < 0.8:
            continue
        ux, uy = dx / seg, dy / seg
        vx, vy = -uy, ux
        us = [p[0] * ux + p[1] * uy for p in points]
        vs = [p[0] * vx + p[1] * vy for p in points]
        minu, maxu = min(us), max(us); minv, maxv = min(vs), max(vs)
        area = (maxu - minu) * (maxv - minv)
        if best is None or area < best[0]:
            cu = (minu + maxu) / 2.0; cv = (minv + maxv) / 2.0
            best = (area, cu * ux + cv * vx, cu * uy + cv * vy, ux, uy, (maxu - minu) / 2.0, (maxv - minv) / 2.0)
    area, cx, cy, ux, uy, L, W = best
    if ux < 0:
        ux, uy = -ux, -uy
    vx, vy = -uy, ux
    return {"center": (cx, cy), "u": (ux, uy), "v": (vx, vy), "L": L, "W": W}

def facade_frame(o, target):
    """Lato dell OBB la cui normale guarda meglio verso target (x est, y sud)."""
    c = o["center"]; u = o["u"]; v = o["v"]; L = o["L"]; W = o["W"]
    cands = [
        (u, (c[0] + u[0] * L, c[1] + u[1] * L), W),
        ((-u[0], -u[1]), (c[0] - u[0] * L, c[1] - u[1] * L), W),
        (v, (c[0] + v[0] * W, c[1] + v[1] * W), L),
        ((-v[0], -v[1]), (c[0] - v[0] * W, c[1] - v[1] * W), L),
    ]
    best = max(cands, key=lambda t: t[0][0] * target[0] + t[0][1] * target[1])
    n, center, half = best
    t = (-n[1], n[0])
    return {"n": n, "t": t, "center": center, "half": half}


def ring_signed_area(xy):
    a = 0.0
    for i in range(len(xy)):
        x1, y1 = xy[i]; x2, y2 = xy[(i + 1) % len(xy)]
        a += x1 * y2 - x2 * y1
    return a / 2.0

def convex_hull(points):
    pts = sorted(set((round(p[0], 3), round(p[1], 3)) for p in points))
    if len(pts) <= 2:
        return pts
    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo = []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    up = []
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0:
            up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]

def point_in_poly(xy, p):
    x, y = p; inside = False; n = len(xy); j = n - 1
    for i in range(n):
        xi, yi = xy[i]; xj, yj = xy[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside

def street_edges(xy):
    """Lati di facciata su strada: la normale uscente porta FUORI dall involucro
    convesso. Esclude le baie interne (es. il lato sul giardino del Diamanti o il
    cortile del Municipale), che cadono dentro l hull."""
    sg = 1.0 if ring_signed_area(xy) > 0 else -1.0
    hull = convex_hull(xy)
    res = []; n = len(xy)
    for i in range(n):
        a = xy[i]; b = xy[(i + 1) % n]
        dx = b[0] - a[0]; dy = b[1] - a[1]; seg = math.hypot(dx, dy)
        if seg < 0.05:
            continue
        nx, ny = sg * dy / seg, -sg * dx / seg
        mid = ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0)
        if not point_in_poly(hull, (mid[0] + nx * 2.5, mid[1] + ny * 2.5)):
            res.append((a, b, seg, (nx, ny)))
    return res

def best_street_edge(xy, target):
    """Lato su strada piu esposto verso target (prodotto normale-target, poi lunghezza)."""
    tl = math.hypot(target[0], target[1]) or 1.0
    t = (target[0] / tl, target[1] / tl)
    best = None
    for a, b, seg, nrm in street_edges(xy):
        score = (nrm[0] * t[0] + nrm[1] * t[1]) * 2.0 + seg / 100.0
        if best is None or score > best[0]:
            best = (score, a, b, seg, nrm)
    _, a, b, seg, nrm = best
    tx, ty = (b[0] - a[0]) / seg, (b[1] - a[1]) / seg
    return {"a": a, "b": b, "center": ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0), "n": nrm, "t": (tx, ty), "half": seg / 2.0, "seg": seg}


def facade_chain(xy, target, cos_min=0.6):
    """Catena di lati su strada consecutivi con normale vicina a target (es. il
    porticato della Ragione): restituisce un frame unico (cordale) appoggiato
    al muro reale, cosi portico/colonne/loggia non sporgono piu dall OBB."""
    tl = math.hypot(target[0], target[1]) or 1.0
    tgt = (target[0] / tl, target[1] / tl)
    sg = 1.0 if ring_signed_area(xy) > 0 else -1.0
    n = len(xy)
    edges = []
    for i in range(n):
        a = xy[i]; b = xy[(i + 1) % n]
        dx = b[0] - a[0]; dy = b[1] - a[1]; seg = math.hypot(dx, dy)
        if seg < 0.05:
            edges.append(None)
            continue
        edges.append((a, b, seg, (sg * dy / seg, -sg * dx / seg)))
    hull = convex_hull(xy)
    ok = []
    for e in edges:
        if e is None:
            ok.append(False)
            continue
        a, b, seg, nrm = e
        mid = ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0)
        if point_in_poly(hull, (mid[0] + nrm[0] * 2.5, mid[1] + nrm[1] * 2.5)):
            ok.append(False)
            continue
        ok.append(nrm[0] * tgt[0] + nrm[1] * tgt[1] > cos_min)
    best = (0, 0, 0)
    for start in range(n):
        if not ok[start] or ok[(start - 1) % n]:
            continue
        l = 0
        while l < n and ok[(start + l) % n]:
            l += 1
        if l > best[0]:
            best = (l, start, (start + l - 1) % n)
    l, start, end = best
    a = edges[start][0]; b = edges[end][1]
    seg = math.hypot(b[0] - a[0], b[1] - a[1])
    nx = 0.0; ny = 0.0
    for k in range(l):
        e = edges[(start + k) % n]
        nx += e[3][0] * e[2]; ny += e[3][1] * e[2]
    nl = math.hypot(nx, ny) or 1.0
    return {"a": a, "b": b, "center": ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0), "n": (nx / nl, ny / nl), "t": ((b[0] - a[0]) / seg, (b[1] - a[1]) / seg), "half": seg / 2.0, "seg": seg}

class MeshBuilder:
    def __init__(self, name, origin):
        self.name = name; self.origin = origin
        self.verts = []; self.faces = []; self.face_mats = []
        self.mat_order = []
    def _mat(self, key):
        if key not in self.mat_order:
            self.mat_order.append(key)
        return self.mat_order.index(key)
    def face(self, pts, mat):
        base = len(self.verts)
        for p in pts:
            self.verts.append((float(p[0]), float(p[1]), float(p[2])))
        self.faces.append(tuple(range(base, base + len(pts))))
        self.face_mats.append(self._mat(mat))
    def tri_count(self):
        return sum(len(f) - 2 for f in self.faces)

    def walls(self, xy, z0, z1, mat, closed=True):
        n = len(xy)
        rng = range(n) if closed else range(n - 1)
        for i in rng:
            x1, y1 = xy[i]; x2, y2 = xy[(i + 1) % n]
            self.face([(x1, y1, z0), (x2, y2, z0), (x2, y2, z1), (x1, y1, z1)], mat)

    def cap(self, outer, holes, z, mat, flip=False):
        loops = [[Vector((x, y, 0.0)) for x, y in outer]]
        for h in holes:
            loops.append([Vector((x, y, 0.0)) for x, y in h])
        flat = [p for loop in loops for p in loop]
        tris = tessellate_polygon(loops)
        for a, b, c in tris:
            pts = [(flat[a].x, flat[a].y, z), (flat[b].x, flat[b].y, z), (flat[c].x, flat[c].y, z)]
            if flip:
                pts = list(reversed(pts))
            self.face(pts, mat)

    def box_ob(self, cx, cy, z0, z1, tx, ty, nx, ny, half_t, half_n, mat):
        corners = []
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            corners.append((cx + tx * half_t * a + nx * half_n * b, cy + ty * half_t * a + ny * half_n * b))
        for (p1, p2) in zip(corners, corners[1:] + corners[:1]):
            self.face([(p1[0], p1[1], z0), (p2[0], p2[1], z0), (p2[0], p2[1], z1), (p1[0], p1[1], z1)], mat)
        self.face([(p[0], p[1], z1) for p in corners], mat)
        self.face([(p[0], p[1], z0) for p in reversed(corners)], mat)

    def cylinder(self, cx, cy, z0, z1, radius, mat, sides=10):
        ring = [(cx + radius * math.cos(2 * math.pi * i / sides), cy + radius * math.sin(2 * math.pi * i / sides)) for i in range(sides)]
        for i in range(sides):
            x1, y1 = ring[i]; x2, y2 = ring[(i + 1) % sides]
            self.face([(x1, y1, z0), (x2, y2, z0), (x2, y2, z1), (x1, y1, z1)], mat)
        self.face([(x, y, z1) for x, y in ring], mat)
        self.face([(x, y, z0) for x, y in reversed(ring)], mat)

    def disc(self, cx, cy, z, nx, ny, radius, thick, mat, sides=18):
        t = (-ny, nx)
        front = []; back = []
        for i in range(sides):
            a = 2 * math.pi * i / sides
            ox = t[0] * math.cos(a) * radius; oy = t[1] * math.cos(a) * radius; oz = math.sin(a) * radius
            front.append((cx + nx * thick / 2 + ox, cy + ny * thick / 2 + oy, z + oz))
            back.append((cx - nx * thick / 2 + ox, cy - ny * thick / 2 + oy, z + oz))
        self.face(front, mat)
        self.face(list(reversed(back)), mat)
        for i in range(sides):
            j = (i + 1) % sides
            self.face([front[i], front[j], back[j], back[i]], mat)

    def merlons(self, xy, z_top, mat, height=1.25, width=1.25, depth=0.55, spacing=2.6):
        n = len(xy)
        for i in range(n):
            x1, y1 = xy[i]; x2, y2 = xy[(i + 1) % n]
            seg = math.hypot(x2 - x1, y2 - y1)
            if seg < 0.8:
                continue
            tx, ty = (x2 - x1) / seg, (y2 - y1) / seg
            nx, ny = -ty, tx
            count = max(1, int(round(seg / spacing)))
            for k in range(count):
                f = (k + 0.5) / count
                cx = x1 + (x2 - x1) * f; cy = y1 + (y2 - y1) * f
                self.box_ob(cx, cy, z_top, z_top + height, tx, ty, nx, ny, width / 2, depth / 2, mat)

    def roof(self, o, z_eaves, z_ridge, style, mat="roof", overhang=0.35):
        c = o["center"]; u = o["u"]; v = o["v"]; L = o["L"] + overhang; W = o["W"] + overhang
        def P(a, b, z):
            return (c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b, z)
        A = P(-L, -W, z_eaves); B = P(L, -W, z_eaves); C = P(L, W, z_eaves); D = P(-L, W, z_eaves)
        if style == "gabled":
            R1 = P(-L, 0, z_ridge); R2 = P(L, 0, z_ridge)
            self.face([A, B, R2, R1], mat); self.face([C, D, R1, R2], mat)
            self.face([A, D, R1], mat); self.face([B, C, R2], mat)
            self.box_ob(c[0], c[1], z_ridge - 0.05, z_ridge + 0.2, u[0], u[1], v[0], v[1], L * 0.99, 0.28, "roof_dark")
        else:
            hip = 0.58
            R1 = P(-L * hip, 0, z_ridge); R2 = P(L * hip, 0, z_ridge)
            self.face([A, B, R2, R1], mat); self.face([C, D, R1, R2], mat)
            self.face([B, C, R2], mat); self.face([D, A, R1], mat)
            self.box_ob(c[0], c[1], z_ridge - 0.05, z_ridge + 0.22, u[0], u[1], v[0], v[1], L * hip * 0.98, 0.3, "roof_dark")


    def roof_poly(self, xy, o, z_eaves, z_ridge, style, mat="roof", overhang=0.4):
        """Tetto che segue il FOOTPRINT (non l OBB): colmo lungo l asse u dell OBB,
        falde dalle grondaie (anello, con sporgenza) al colmo. A due falde: il
        colmo arriva alle testate (frontoni verticali); a padiglione: colmo piu
        corto (0,58 della semi-lunghezza)."""
        c = o["center"]; u = o["u"]; v = o["v"]; L = o["L"]
        tr = L * (0.58 if style == "hipped" else 1.0)
        ring = []
        for p in xy:
            dx = p[0] - c[0]; dy = p[1] - c[1]; d = math.hypot(dx, dy)
            k = (d + overhang) / d if d > 0.01 else 1.0
            ring.append((c[0] + dx * k, c[1] + dy * k))

        def ridge(p):
            t = (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1]
            t = max(-tr, min(tr, t))
            return (c[0] + u[0] * t, c[1] + u[1] * t, z_ridge)

        n = len(ring)
        for i in range(n):
            a = ring[i]; b = ring[(i + 1) % n]
            ra = ridge(a); rb = ridge(b)
            if abs(ra[0] - rb[0]) < 1e-6 and abs(ra[1] - rb[1]) < 1e-6:
                self.face([(a[0], a[1], z_eaves), (b[0], b[1], z_eaves), ra], mat)
            else:
                self.face([(a[0], a[1], z_eaves), (b[0], b[1], z_eaves), rb, ra], mat)
        self.box_ob(c[0], c[1], z_ridge - 0.05, z_ridge + 0.2, u[0], u[1], v[0], v[1], tr * 0.99, 0.28, "roof_dark")


    def roof_follow(self, xy, z_eaves, z_ridge, inset=3.2, mat="roof", overhang=0.35):
        """Tetto ad anello che segue un footprint non convesso (es. l uncino del
        Diamanti attorno al giardino): gronda lungo l anello esterno (con
        sporgenza), colmo su un anello interno spostato verso l interno lungo le
        normali, cap di chiusura in quota. Tutto resta dentro il footprint."""
        sg = 1.0 if ring_signed_area(xy) > 0 else -1.0
        n = len(xy)
        outs = []
        for i in range(n):
            a = xy[i]; b = xy[(i + 1) % n]
            dx = b[0] - a[0]; dy = b[1] - a[1]; seg = math.hypot(dx, dy) or 1.0
            outs.append((sg * dy / seg, -sg * dx / seg))
        outer = []; inner = []
        for i, p in enumerate(xy):
            p1 = outs[(i - 1) % n]; p2 = outs[i]
            ex = p1[0] + p2[0]; ey = p1[1] + p2[1]; el = math.hypot(ex, ey) or 1.0
            ex, ey = ex / el, ey / el
            outer.append((p[0] + ex * overhang, p[1] + ey * overhang))
            inner.append((p[0] - ex * inset, p[1] - ey * inset))
        for i in range(n):
            a = outer[i]; b = outer[(i + 1) % n]
            c = inner[(i + 1) % n]; d = inner[i]
            self.face([(a[0], a[1], z_eaves), (b[0], b[1], z_eaves), (c[0], c[1], z_ridge), (d[0], d[1], z_ridge)], mat)
        self.cap(inner, [], z_ridge, mat)

    def windows(self, frame, offsets, z0, z1, width, mat="dark", front=0.07):
        n = frame["n"]; t = frame["t"]; c = frame["center"]
        for off in offsets:
            cx = c[0] + t[0] * (frame["half"] * off) + n[0] * front
            cy = c[1] + t[1] * (frame["half"] * off) + n[1] * front
            self.box_ob(cx, cy, z0, z1, t[0], t[1], n[0], n[1], width / 2, 0.08, mat)

    def add_tower(self, origin, tower, mat="brick", cap_mat="brick_dark", wall_mat="brick_dark"):
        xy = ring_xy(origin, tower["ring"])
        h = tower["height"]
        self.walls(xy, 0.0, h, mat)
        self.cap(xy, [], h, cap_mat)
        self.merlons(xy, h, wall_mat, height=1.2, width=1.15, depth=0.5, spacing=2.2)
        # feritoie (fessure scure) sui lati esposti a sud/est
        o = obb(xy)
        for target in ((0.3, 1.0), (1.0, 0.2)):
            fr = facade_frame(o, target)
            self.windows(fr, (-0.35, 0.35), h * 0.45, h * 0.62, 0.45)
        return xy

# ---------- costruttori per monumento ----------

def build_castello(lm):
    origin = lm["origin"]
    mb = MeshBuilder("castello", origin)
    outer = ring_xy(origin, lm["outer"][0])
    inner = ring_xy(origin, lm["inner"][0])
    moat = ring_xy(origin, lm["moat"][0])
    H = lm["height"]  # 19
    # fossato: acqua tra il bordo esterno del fossato e le mura
    mb.cap(moat, [outer], 0.12, "water")
    # cortile (Largo Castello) pavimentato
    mb.cap(inner, [], 0.16, "stone_warm")
    # mura esterne e cortile
    mb.walls(outer, 0.0, H, "brick")
    mb.walls(inner, 0.0, H, "brick")
    mb.cap(outer, [inner], H, "brick_dark")
    # cammino di ronda + merlature
    mb.merlons(outer, H, "brick_dark", height=1.35, width=1.3, depth=0.6, spacing=2.6)
    # torri angolari (34 m da OSM)
    for tower in lm["towers"]:
        mb.add_tower(origin, tower)

    # Portale d ingresso e ponte sul fossato, allineati al ponticello OSM sul
    # lato sud-ovest (way 265042968, verso Largo Castello): prima erano su un
    # lato dell OBB e finivano nel fossato, staccati dalle mura.
    # Direzione dal centro verso il ponticello OSM (coordinate locali E, S).
    bx, by = -26.28, 17.32
    blen = math.hypot(bx, by)
    ux, uy = bx / blen, by / blen
    tx, ty = -uy, ux  # tangente lungo il muro

    def ray_hit(ring, dx, dy):
        """Prima intersezione del raggio (0,0)+t*(dx,dy) con l anello; None se manca."""
        best = None
        n = len(ring)
        for i in range(n):
            ax, ay = ring[i]
            bx2, by2 = ring[(i + 1) % n]
            ex, ey = bx2 - ax, by2 - ay
            den = dx * ey - dy * ex
            if abs(den) < 1e-9:
                continue
            # t*(dx,dy) = a + s*e
            t = (ax * ey - ay * ex) / den
            s = (ax * dy - ay * dx) / den
            if t > 0.2 and -1e-6 <= s <= 1 + 1e-6:
                if best is None or t < best:
                    best = t
        return best

    t_wall = ray_hit(outer, ux, uy)
    t_moat = ray_hit(moat, ux, uy)
    if t_wall is None or t_moat is None:
        t_wall, t_moat = 21.2, 38.5
    # Portale in pietra sul muro di cinta (centrato sulla muratura, soglia a 0).
    px, py = ux * t_wall, uy * t_wall
    mb.box_ob(px + ux * 0.25, py + uy * 0.25, 0.0, 7.2, tx, ty, ux, uy, 2.9, 0.55, "stone_warm")
    mb.box_ob(px + ux * 0.80, py + uy * 0.80, 0.0, 5.6, tx, ty, ux, uy, 1.8, 0.24, "dark")
    # Due stipiti in pietra ai lati del portale, leggermente sporgenti.
    for side in (-1.0, 1.0):
        mb.box_ob(px + ux * 0.35 + tx * side * 2.75, py + uy * 0.35 + ty * side * 2.75, 0.0, 7.6, tx, ty, ux, uy, 0.28, 0.62, "stone")
    # Ponte in pietra: dal muro al bordo del fossato (attraversa l acqua a 0,12 m).
    bridge_from = t_wall + 0.6
    bridge_to = t_moat + 0.9
    tc = (bridge_from + bridge_to) / 2.0
    half_len = (bridge_to - bridge_from) / 2.0
    mb.box_ob(ux * tc, uy * tc, 0.14, 0.60, tx, ty, ux, uy, 2.5, half_len, "stone_dark")
    # Parapetti bassi lungo i due lati del ponte.
    for side in (-1.0, 1.0):
        mb.box_ob(ux * tc + tx * side * 2.36, uy * tc + ty * side * 2.36, 0.58, 1.02, tx, ty, ux, uy, 0.14, half_len, "stone_warm")
    return mb

def build_duomo(lm):
    origin = lm["origin"]
    mb = MeshBuilder("duomo", origin)
    outer = ring_xy(origin, lm["outer"][0])
    o = obb(outer)
    H = lm["height"]            # 21
    ridge_h = 3.8
    eaves = H - ridge_h
    # corpo (muratura romanica) e tetto a due falde
    mb.walls(outer, 0.0, eaves, "stone_warm")
    mb.cap(outer, [], eaves, "stone_warm")
    mb.roof_poly(outer, o, eaves, H, "gabled", "roof", overhang=0.45)
    # facciata marmorea (lato ovest, verso la piazza)
    fr = facade_frame(o, (-1.0, 0.12))
    c, n, t, half = fr["center"], fr["n"], fr["t"], fr["half"]
    # lastra facciata
    mb.box_ob(c[0] + n[0] * 0.42, c[1] + n[1] * 0.42, 0.0, eaves + 0.2, t[0], t[1], n[0], n[1], half + 0.25, 0.45, "stone")
    # frontone: triangolo in pietra sopra la gronda
    def F(s, z, out):
        return (c[0] + t[0] * s + n[0] * out, c[1] + t[1] * s + n[1] * out, z)
    mb.face([F(-half - 0.25, eaves + 0.2, 0.95), F(half + 0.25, eaves + 0.2, 0.95), F(0.0, H - 0.15, 0.95)], "stone")
    mb.face([F(half + 0.25, eaves + 0.2, 0.95), F(-half - 0.25, eaves + 0.2, 0.95), F(0.0, H - 0.15, 0.95)], "stone")
    # cornici
    for z in (7.6, 11.6, eaves + 0.05):
        mb.box_ob(c[0] + n[0] * 0.92, c[1] + n[1] * 0.92, z, z + 0.38, t[0], t[1], n[0], n[1], half + 0.35, 0.22, "stone_dark")
    # tre portali (centrale + due laterali)
    mb.box_ob(c[0] + n[0] * 0.95, c[1] + n[1] * 0.95, 0.0, 6.2, t[0], t[1], n[0], n[1], 1.9, 0.12, "dark")
    mb.box_ob(c[0] + n[0] * 0.97, c[1] + n[1] * 0.97, 0.0, 5.6, t[0], t[1], n[0], n[1], 2.5, 0.1, "stone_dark")
    mb.box_ob(c[0] + n[0] * 1.0, c[1] + n[1] * 1.0, 0.0, 5.8, t[0], t[1], n[0], n[1], 1.75, 0.12, "dark")
    for s in (-0.62, 0.62):
        px = c[0] + t[0] * half * s; py = c[1] + t[1] * half * s
        mb.box_ob(px + n[0] * 0.95, py + n[1] * 0.95, 0.0, 4.6, t[0], t[1], n[0], n[1], 1.25, 0.12, "dark")
        mb.box_ob(px + n[0] * 1.0, py + n[1] * 1.0, 0.0, 3.7, t[0], t[1], n[0], n[1], 0.85, 0.13, "stone_dark")
        mb.box_ob(px + n[0] * 1.03, py + n[1] * 1.03, 0.0, 3.5, t[0], t[1], n[0], n[1], 0.75, 0.13, "dark")
    # rosone: disco in pietra + vetro scuro
    rx = c[0] + n[0] * 0.95; ry = c[1] + n[1] * 0.95
    mb.disc(rx, ry, 14.6, n[0], n[1], 2.55, 0.22, "stone_dark", sides=22)
    mb.disc(rx + n[0] * 0.18, ry + n[1] * 0.18, 14.6, n[0], n[1], 1.95, 0.14, "dark", sides=22)
    mb.disc(rx + n[0] * 0.3, ry + n[1] * 0.3, 14.6, n[0], n[1], 0.45, 0.12, "stone", sides=12)
    # loggia cieca: arcatelle scure tra le cornici
    for s in (-0.8, -0.55, -0.3, -0.05, 0.2, 0.45, 0.7):
        px = c[0] + t[0] * half * s; py = c[1] + t[1] * half * s
        mb.box_ob(px + n[0] * 0.94, py + n[1] * 0.94, 8.15, 10.9, t[0], t[1], n[0], n[1], 0.52, 0.08, "dark")
    # finestre alte sui fianchi, sul muro reale (non sull OBB): due file di
    # finestre lungo i lati esposti a sud/sud-est
    for target in ((0.9, 0.6), (-0.2, 1.0)):
        fr2 = best_street_edge(outer, target)
        a = fr2["a"]; b = fr2["b"]; seg = fr2["seg"]; nrm = fr2["n"]; tx, ty = fr2["t"]
        if seg < 5.0:
            continue
        count = max(1, int((seg - 2.4) / 3.4))
        step = (seg - 2.4) / count
        for i in range(count):
            s = -seg / 2.0 + 1.2 + step * (i + 0.5)
            wx = a[0] + tx * (s + seg / 2.0); wy = a[1] + ty * (s + seg / 2.0)
            mb.box_ob(wx + nrm[0] * 0.06, wy + nrm[1] * 0.06, 12.4, 15.2, tx, ty, nrm[0], nrm[1], 0.5, 0.08, "dark")
    return mb

def build_diamanti(lm):
    origin = lm["origin"]
    mb = MeshBuilder("diamanti", origin)
    outer = ring_xy(origin, lm["outer"][0])
    o = obb(outer)
    H = lm["height"]            # 23
    ridge_h = 4.2
    eaves = H - ridge_h
    mb.walls(outer, 0.0, eaves, "stone_warm")
    mb.cap(outer, [], eaves, "stone_warm")
    # Tetto e decorazione sul FOOTPRINT reale (uncino attorno al giardino), non
    # sull OBB 51,6x52: niente bugne/tetto sospesi sul giardino.
    mb.roof_follow(outer, eaves, H, inset=3.2, mat="roof", overhang=0.35)
    streets = [e for e in street_edges(outer) if e[2] >= 3.0]
    def edge_key(e):
        a, b, seg, nrm = e
        return ((round((a[0] + b[0]) / 2.0, 1), round((a[1] + b[1]) / 2.0, 1)), round(seg, 1))
    # Portale sul lato est (Corso Ercole I d Este), appoggiato al muro reale.
    fr = best_street_edge(outer, (1.0, 0.35))
    pc, pn, pt = fr["center"], fr["n"], fr["t"]
    portal_edge = None
    for e in streets:
        a, b, seg, nrm = e
        if abs((a[0] + b[0]) / 2.0 - pc[0]) < 0.2 and abs((a[1] + b[1]) / 2.0 - pc[1]) < 0.2:
            portal_edge = e
            break
    if portal_edge is None:
        portal_edge = (fr["a"], fr["b"], fr["seg"], fr["n"])
    portal_key = edge_key(portal_edge)
    mb.box_ob(pc[0] + pn[0] * 0.10, pc[1] + pn[1] * 0.10, 0.0, 5.4, pt[0], pt[1], pn[0], pn[1], 2.3, 0.25, "stone")
    mb.box_ob(pc[0] + pn[0] * 0.32, pc[1] + pn[1] * 0.32, 0.0, 4.8, pt[0], pt[1], pn[0], pn[1], 1.7, 0.16, "dark")
    # Finestre: due file su tutte le facciate su strada.
    win_pos = {}
    for e in streets:
        a, b, seg, nrm = e
        if seg < 5.0:
            continue
        tx, ty = (b[0] - a[0]) / seg, (b[1] - a[1]) / seg
        mid = ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0)
        count = max(1, int((seg - 2.4) / 2.6))
        step = (seg - 2.4) / count
        k = edge_key(e)
        win_pos[k] = set()
        for i in range(count):
            s = -seg / 2.0 + 1.2 + step * (i + 0.5)
            win_pos[k].add(round(s, 2))
            bx = mid[0] + tx * s; by = mid[1] + ty * s
            for z0 in (8.4, 11.6):
                mb.box_ob(bx + nrm[0] * 0.06, by + nrm[1] * 0.06, z0, z0 + 2.0, tx, ty, nrm[0], nrm[1], 0.45, 0.08, "dark")
    # Bugne a punta di diamante SOLO sulle facciate su strada (non sul giardino),
    # con buchi per portale e finestre.
    for e in streets:
        a, b, seg, nrm = e
        nx, ny = nrm
        tx, ty = (b[0] - a[0]) / seg, (b[1] - a[1]) / seg
        mid = ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0)
        half = seg / 2.0
        k = edge_key(e)
        wins = win_pos.get(k, set())
        s = -half + 0.65
        while s <= half - 0.65:
            z = 1.5
            while z <= 14.3:
                skip = False
                if k == portal_key and abs(s) < 3.1 and z < 6.4:
                    skip = True
                if not skip:
                    for sw in wins:
                        if abs(s - sw) < 0.95 and 8.1 <= z <= 13.9:
                            skip = True
                            break
                if not skip:
                    bx = mid[0] + tx * s; by = mid[1] + ty * s
                    d = 0.44
                    base = [
                        (bx - tx * d - nx * 0.02, by - ty * d - ny * 0.02, z - d),
                        (bx + tx * d - nx * 0.02, by + ty * d - ny * 0.02, z - d),
                        (bx + tx * d + nx * 0.03, by + ty * d + ny * 0.03, z + d),
                        (bx - tx * d + nx * 0.03, by - ty * d + ny * 0.03, z + d),
                    ]
                    apex = (bx + nx * 0.42, by + ny * 0.42, z)
                    mb.face([base[0], base[1], apex], "stone")
                    mb.face([base[1], base[2], apex], "stone")
                    mb.face([base[2], base[3], apex], "stone")
                    mb.face([base[3], base[0], apex], "stone")
                z += 0.98
            s += 0.92
    # Cantonali: lesene d angolo sui vertici del footprint toccati da facciate su strada.
    street_pts = set()
    for e in streets:
        a, b, seg, nrm = e
        street_pts.add((round(a[0], 1), round(a[1], 1)))
        street_pts.add((round(b[0], 1), round(b[1], 1)))
    n = len(outer)
    for i in range(n):
        p = outer[i]; q = outer[(i - 1) % n]; r = outer[(i + 1) % n]
        if (round(p[0], 1), round(p[1], 1)) not in street_pts:
            continue
        d1 = (q[0] - p[0], q[1] - p[1]); l1 = math.hypot(*d1) or 1.0
        d2 = (r[0] - p[0], r[1] - p[1]); l2 = math.hypot(*d2) or 1.0
        bi = (d1[0] / l1 + d2[0] / l2, d1[1] / l1 + d2[1] / l2)
        bl = math.hypot(*bi) or 1.0
        bi = (bi[0] / bl, bi[1] / bl)
        ti = (-bi[1], bi[0])
        mb.box_ob(p[0] + bi[0] * 0.55, p[1] + bi[1] * 0.55, 0.0, eaves, ti[0], ti[1], bi[0], bi[1], 0.85, 0.6, "stone")
    return mb

def build_ragione(lm):
    origin = lm["origin"]
    mb = MeshBuilder("ragione", origin)
    outer = ring_xy(origin, lm["outer"][0])
    o = obb(outer)
    H = lm["height"]            # 16
    ridge_h = 3.2
    eaves = H - ridge_h
    mb.walls(outer, 0.0, eaves, "plaster")
    mb.cap(outer, [], eaves, "stone_warm")
    mb.roof_poly(outer, o, eaves, H, "gabled", "roof", overhang=0.4)
    # facciata principale verso la piazza (nord-est): catena di lati sul muro
    # reale (non il lato OBB, che sporgeva di ~10 m alle estremita)
    fr = facade_chain(outer, (0.25, -1.0))
    c, n, t, half = fr["center"], fr["n"], fr["t"], fr["half"]
    # porticato: colonne in pietra, trave, arcate scure
    bays = max(4, int(round(2 * half / 3.4)))
    step = 2 * half / bays
    for i in range(bays + 1):
        s = -half + i * step
        px = c[0] + t[0] * s + n[0] * 0.62; py = c[1] + t[1] * s + n[1] * 0.62
        mb.cylinder(px, py, 0.0, 5.0, 0.3, "stone")
        mb.box_ob(px, py, 0.0, 0.5, t[0], t[1], n[0], n[1], 0.45, 0.45, "stone_dark")
        mb.box_ob(px, py, 4.6, 5.05, t[0], t[1], n[0], n[1], 0.42, 0.42, "stone")
    for i in range(bays):
        s = -half + (i + 0.5) * step
        px = c[0] + t[0] * s + n[0] * 0.1; py = c[1] + t[1] * s + n[1] * 0.1
        mb.box_ob(px, py, 0.15, 4.6, t[0], t[1], n[0], n[1], step / 2 - 0.38, 0.09, "dark")
    # trave e cornice del porticato
    mb.box_ob(c[0] + n[0] * 0.4, c[1] + n[1] * 0.4, 5.0, 5.75, t[0], t[1], n[0], n[1], half + 0.15, 0.48, "stone_warm")
    mb.box_ob(c[0] + n[0] * 0.32, c[1] + n[1] * 0.32, 11.9, 12.5, t[0], t[1], n[0], n[1], half + 0.15, 0.36, "stone_warm")
    # loggia superiore: colonnine e aperture scure
    for i in range(bays):
        s = -half + (i + 0.5) * step
        px = c[0] + t[0] * s + n[0] * 0.08; py = c[1] + t[1] * s + n[1] * 0.08
        mb.box_ob(px, py, 6.6, 9.3, t[0], t[1], n[0], n[1], step / 2 - 0.5, 0.08, "dark")
    mb.windows(fr, (-0.75, -0.25, 0.25, 0.75), 9.1, 11.4, 0.8)
    # Torre dei Ribelli (26 m) addossata
    for tower in lm.get("towers", []):
        mb.add_tower(origin, tower, mat="brick_light", cap_mat="brick_dark", wall_mat="brick_dark")
    # finestre sui fianchi, sul muro reale
    for target in ((1.0, -0.2), (-1.0, 0.2)):
        fr2 = best_street_edge(outer, target)
        if fr2["a"] is None or fr2["seg"] < 5.0:
            continue
        a = fr2["a"]; b = fr2["b"]; seg = fr2["seg"]; nrm = fr2["n"]; tx, ty = fr2["t"]
        count = max(1, int((seg - 2.0) / 3.0))
        step = (seg - 2.0) / count
        for i in range(count):
            s = -seg / 2.0 + 1.0 + step * (i + 0.5)
            wx = a[0] + tx * (s + seg / 2.0); wy = a[1] + ty * (s + seg / 2.0)
            mb.box_ob(wx + nrm[0] * 0.06, wy + nrm[1] * 0.06, 7.2, 9.4, tx, ty, nrm[0], nrm[1], 0.45, 0.08, "dark")
    return mb

def build_municipale(lm):
    origin = lm["origin"]
    mb = MeshBuilder("municipale", origin)
    outer = ring_xy(origin, lm["outer"][0])
    inner = ring_xy(origin, lm["inner"][0])
    H = lm["height"]            # 18
    walls_top = H - 1.6
    # corpo a corte
    mb.walls(outer, 0.0, walls_top, "brick_light")
    mb.walls(inner, 0.0, walls_top, "brick_light")
    mb.cap(inner, [], 0.16, "stone_warm")
    mb.cap(outer, [inner], walls_top, "brick_dark")
    mb.merlons(outer, walls_top, "brick_dark", height=1.6, width=1.35, depth=0.6, spacing=2.7)
    # torri (Vittoria 30 m, Orologio 29 m)
    for tower in lm.get("towers", []):
        mb.add_tower(origin, tower, mat="brick_light", cap_mat="brick_dark", wall_mat="brick_dark")
    # Portale e finestre sul MURO reale (non sull OBB): lato piu esposto verso la
    # piazza. Il portale resta nella posizione prevista (proiezione del vecchio
    # centro OBB sul lato reale), ma ora e appoggiato alla facciata.
    fr = best_street_edge(outer, (0.55, 0.85))
    a = fr["a"]; b = fr["b"]; seg = fr["seg"]; n = fr["n"]
    tx, ty = fr["t"]
    old = (40.4, 20.5)
    t_old = (old[0] - a[0]) * tx + (old[1] - a[1]) * ty
    t_old = max(4.0, min(seg - 4.0, t_old))
    s_old = t_old - seg / 2.0
    px = a[0] + tx * t_old; py = a[1] + ty * t_old
    mb.box_ob(px + n[0] * 0.12, py + n[1] * 0.12, 0.0, 6.8, tx, ty, n[0], n[1], 2.6, 0.3, "stone")
    mb.box_ob(px + n[0] * 0.36, py + n[1] * 0.36, 0.0, 5.6, tx, ty, n[0], n[1], 1.9, 0.16, "dark")
    for i in (-3, -2, -1, 1, 2, 3):
        s = s_old + i * 4.2
        if abs(s) > seg / 2.0 - 1.4:
            continue
        wx = a[0] + tx * (s + seg / 2.0); wy = a[1] + ty * (s + seg / 2.0)
        for z0 in (7.6, 11.2):
            mb.box_ob(wx + n[0] * 0.07, wy + n[1] * 0.07, z0, z0 + 2.2, tx, ty, n[0], n[1], 0.5, 0.08, "dark")
    return mb

BUILDERS = {
    "castle": build_castello,
    "cathedral": build_duomo,
    "diamond-palace": build_diamanti,
    "loggia-palace": build_ragione,
    "civic-palace": build_municipale,
}

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_materials():
    mats = {}
    for key, (hexc, rough, metal) in MATERIALS.items():
        m = bpy.data.materials.new("fsm_" + key)
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        if bsdf is not None:
            bsdf.inputs["Base Color"].default_value = srgb(hexc)
            bsdf.inputs["Roughness"].default_value = rough
            bsdf.inputs["Metallic"].default_value = metal
        m.diffuse_color = srgb(hexc)
        m.use_backface_culling = False
        mats[key] = m
    return mats

def build_one(lm, mats):
    reset_scene()
    # le materiali vanno ricreate dopo reset
    mats = make_materials()
    builder = BUILDERS[lm["kind"]](lm)
    mesh = bpy.data.meshes.new(lm["id"] + "_mesh")
    mesh.from_pydata(builder.verts, [], builder.faces)
    mesh.validate()
    mesh.update()
    obj = bpy.data.objects.new(lm["id"], mesh)
    bpy.context.collection.objects.link(obj)
    for key in builder.mat_order:
        mesh.materials.append(mats[key])
    for i, poly in enumerate(mesh.polygons):
        if i < len(builder.face_mats):
            poly.material_index = builder.face_mats[i]
    # statistiche
    tris = builder.tri_count()
    xs = [v[0] for v in builder.verts]; ys = [v[1] for v in builder.verts]; zs = [v[2] for v in builder.verts]
    stats = {
        "id": lm["id"], "name": lm["name"], "short": lm["short"],
        "file": "models/landmarks/" + lm["id"] + ".glb",
        "origin": lm["origin"], "height": lm["height"], "kind": lm["kind"],
        "tris": tris, "verts": len(builder.verts), "objects": 1,
        "bounds": {"x": [round(min(xs), 1), round(max(xs), 1)], "y": [round(min(ys), 1), round(max(ys), 1)], "z": [round(min(zs), 1), round(max(zs), 1)]},
        "osm": lm["osm"], "sources": lm["sources"], "note": lm["note"],
    }
    glb = os.path.join(OUT_DIR, lm["id"] + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=glb, export_format="GLB", export_apply=True, export_yup=True,
        export_materials="EXPORT", export_cameras=False, export_lights=False,
        use_selection=False, export_extras=False,
    )
    blend = os.path.join(SRC_DIR, lm["id"] + ".blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    stats["glbBytes"] = os.path.getsize(glb)
    # Hash del contenuto (12 hex): l app lo accoda come ?v= al GLB. Serve da
    # cache-busting: i GLB hanno URL stabili e vengono tenuti in cache a lungo
    # (HTTP 30 giorni + service worker), quindi senza ?v= un modello aggiornato
    # non arriverebbe mai ai client che l hanno gia scaricato.
    with open(glb, "rb") as fh:
        stats["sha1"] = hashlib.sha1(fh.read()).hexdigest()[:12]
    print("BUILT", lm["id"], "tris", tris, "verts", len(builder.verts), "glb", stats["glbBytes"], "sha1", stats["sha1"], "bounds", stats["bounds"])
    return stats

def main():
    data = json.load(open(DATA, encoding="utf-8"))
    reset_scene()
    manifest = {
        "source": "Modelli 3D dei monumenti di Ferrara — generati con Blender 4.2 LTS (headless) da scripts/blender/build_landmarks.py",
        "footprintData": "OpenStreetMap (ODbL) — data/landmarks.json; altezze: tag OSM dove presenti, altrimenti stime dichiarate",
        "license": "ODbL 1.0 per i dati derivati da OpenStreetMap — © OpenStreetMap contributors",
        "generated": "2026-12-19",
        "cacheBust": "sha1 (12 hex) del GLB, accodato come ?v= nell URL di fetch per aggirare le cache lunghe di HTTP e service worker",
        "upAxis": "Y", "units": "metri", "orientation": "X est, Z sud (glTF), origine al centro del footprint",
        "landmarks": [],
    }
    for lm in data["landmarks"]:
        manifest["landmarks"].append(build_one(lm, None))
    manifest["totalTris"] = sum(x["tris"] for x in manifest["landmarks"])
    manifest["totalBytes"] = sum(x["glbBytes"] for x in manifest["landmarks"])
    with open(os.path.join(OUT_DIR, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("MANIFEST", len(manifest["landmarks"]), "landmarks, tris", manifest["totalTris"], "bytes", manifest["totalBytes"])

if __name__ == "__main__":
    main()

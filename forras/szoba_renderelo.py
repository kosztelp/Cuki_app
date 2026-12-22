# A cicagondozó szobáinak 3D-s hátterei (Blender/Cycles).
# Futtatás: pip install bpy pillow  →  python szoba_renderelo.py <kimenet> <szoba> <nappal|ejjel> [minőség 0-1] [fa]
#   szoba: nappali | konyha | furdo | jatszo | halo ; "fa": karácsonyfa a növény helyett
# Mellé ír egy <név>.json-t: a cica ELÉ kerülő rész (kád / takaró) vonala és a képkeret helye 390x600-as koordinátákban.
import bpy, sys, math, random, json, os
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from PIL import Image, ImageDraw, ImageFilter

KI, SZOBA, NSZ = sys.argv[1:4]
MIN = float(sys.argv[4]) if len(sys.argv) > 4 else 1
FA = "fa" in sys.argv[5:]
EJ = NSZ == "ejjel"
random.seed(7); np.random.seed(7)
FAL_Y = 3.0
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
C = S.collection

# ---------- anyagok ----------
def szin(h):
    h = h.lstrip("#"); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4 for c in v) + (1,)

def anyag(nev, alap="#ffffff", erdes=.5, fem=0, **k):
    m = bpy.data.materials.new(nev); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = szin(alap); b.inputs["Roughness"].default_value = erdes; b.inputs["Metallic"].default_value = fem
    if k.get("lakk"): b.inputs["Coat Weight"].default_value = k["lakk"]; b.inputs["Coat Roughness"].default_value = .08
    if k.get("puha"): b.inputs["Sheen Weight"].default_value = k["puha"]
    if k.get("uveg"): b.inputs["Transmission Weight"].default_value = k["uveg"]
    if k.get("feny"): b.inputs["Emission Color"].default_value = szin(alap); b.inputs["Emission Strength"].default_value = k["feny"]
    return m

def csomo(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]

def dudor(m, skala=60, ero=.2, nyujt=(1, 1, 1), reszlet=4):
    n, l, b = csomo(m)
    tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = nyujt
    z = n.new("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = skala; z.inputs["Detail"].default_value = reszlet
    bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = ero; bu.inputs["Distance"].default_value = .01
    l.new(tc.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], z.inputs["Vector"])
    l.new(z.outputs[0], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
    return m

def fa_anyag(nev, vilagos, sotet, erdes=.4, irany=(1, 12, 12), lakk=.2):
    m = anyag(nev, vilagos, erdes, lakk=lakk); n, l, b = csomo(m)
    tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = irany
    z = n.new("ShaderNodeTexNoise"); z.inputs["Scale"].default_value = 2.2; z.inputs["Detail"].default_value = 9; z.inputs["Distortion"].default_value = .6
    r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .68
    r.color_ramp.elements[0].color = szin(sotet); r.color_ramp.elements[1].color = szin(vilagos)
    bu = n.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .12; bu.inputs["Distance"].default_value = .01
    l.new(tc.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], z.inputs["Vector"]); l.new(z.outputs[0], r.inputs[0])
    l.new(r.outputs[0], b.inputs["Base Color"]); l.new(z.outputs[0], bu.inputs["Height"]); l.new(bu.outputs[0], b.inputs["Normal"])
    return m

# ---------- formák ----------
def halo(nev, v, f, m, sima=True):
    me = bpy.data.meshes.new(nev); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.update()
    if sima: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(m); o = bpy.data.objects.new(nev, me); C.objects.link(o); return o

def doboz(kozep, meret, m, kerek=.02, forgat=0):
    x, y, z = [q / 2 for q in meret]
    v = [(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    o = halo("doboz", v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bool(kerek))
    o.location = kozep; o.rotation_euler[2] = forgat
    if kerek:
        b = o.modifiers.new("b", "BEVEL"); b.width = min(kerek, min(meret) * .49); b.segments = 5; b.harden_normals = False
    return o

def forgas(kozep, profil, m, n=48, ex=1, ey=1):
    """Megforgatott profil: [(sugár, z), ...]; ex/ey: ovális nyújtás"""
    v, f = [], []
    for r, z in profil:
        for i in range(n):
            a = 2 * math.pi * i / n; v.append((math.cos(a) * r * ex, math.sin(a) * r * ey, z))
    for j in range(len(profil) - 1):
        for i in range(n):
            f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    o = halo("forgas", v, f, m); o.location = kozep; return o

def parna(kozep, meret, m, e=.55, forgat=(0, 0, 0), e2=.75, zaj=.012):
    """Szuperellipszoid: párna, babzsák, gömb (e=e2=1)"""
    v, f, N, M = [], [], 56, 28
    p = lambda w, k: math.copysign(abs(w) ** k, w)
    for j in range(M + 1):
        t = -math.pi / 2 + math.pi * j / M
        for i in range(N):
            a = 2 * math.pi * i / N
            d = 1 + zaj * math.sin(a * 5 + j * .7) + zaj * math.sin(a * 3 - j)
            v.append((meret[0] / 2 * p(math.cos(t), e2) * p(math.cos(a), e) * d, meret[1] / 2 * p(math.cos(t), e2) * p(math.sin(a), e) * d, meret[2] / 2 * p(math.sin(t), 1)))
    for j in range(M):
        for i in range(N): f.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
    o = halo("parna", v, f, m); o.location = kozep; o.rotation_euler = forgat; return o

def gomb(k, r, m): return parna(k, (2 * r,) * 3, m, 1, e2=1, zaj=0)

def cso(pontok, r, m):
    cu = bpy.data.curves.new("cso", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True
    s = cu.splines.new("BEZIER"); s.bezier_points.add(len(pontok) - 1)
    for b, p in zip(s.bezier_points, pontok): b.co = p; b.handle_left_type = b.handle_right_type = "AUTO"
    cu.materials.append(m); o = bpy.data.objects.new("cso", cu); C.objects.link(o); return o

def szalak(P, N, hossz, vast, m, kosza=.5):
    """Rengeteg vékony szál (szőnyeg bolyhai, fenyőtű)"""
    P, N = np.array(P), np.array(N); k = len(P)
    D = N + np.random.normal(0, kosza, (k, 3)); D /= np.linalg.norm(D, axis=1)[:, None]
    O = np.cross(D, np.random.normal(0, 1, (k, 3))); O /= np.linalg.norm(O, axis=1)[:, None]
    H = hossz * np.random.uniform(.6, 1.1, (k, 1))
    V = np.empty((k * 3, 3)); V[0::3] = P - O * vast; V[1::3] = P + O * vast; V[2::3] = P + D * H
    me = bpy.data.meshes.new("szal"); me.vertices.add(k * 3); me.vertices.foreach_set("co", V.ravel())
    me.loops.add(k * 3); me.loops.foreach_set("vertex_index", np.arange(k * 3)); me.polygons.add(k)
    me.polygons.foreach_set("loop_start", np.arange(k) * 3); me.update(calc_edges=True); me.materials.append(m)
    o = bpy.data.objects.new("szal", me); C.objects.link(o); return o

def lampa(tipus, hely, ero, sz="#ffffff", meret=1, cel=None, meret_y=None):
    d = bpy.data.lights.new("l", tipus); d.energy = ero; d.color = szin(sz)[:3]
    if tipus == "AREA":
        d.size = meret
        if meret_y: d.shape = "RECTANGLE"; d.size_y = meret_y
    elif tipus == "SUN": d.angle = meret
    else: d.shadow_soft_size = meret
    o = bpy.data.objects.new("l", d); C.objects.link(o); o.location = hely
    if cel is not None: o.rotation_euler = (Vector(cel) - Vector(hely)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    return o

# ---------- közös anyagok ----------
FEHER = anyag("festett", "#f7f3ec", .35, lakk=.3)
TOLGY = fa_anyag("tolgy", "#d9ab74", "#b17f4b")
DIO = fa_anyag("dio", "#8b5a3a", "#5d3823")
REZ = anyag("rez", "#d8a960", .22, 1)
KROM = anyag("krom", "#e4e6ea", .12, 1)
FEKETE = anyag("fekete", "#26242b", .4)
KERAMIA = anyag("keramia", "#ffffff", .08, lakk=1)
UVEG = anyag("uveg", "#ffffff", .02, uveg=1)
ZOLD = anyag("level", "#4f8a52", .42, lakk=.25)
def szovet(h, k=140, e=.5): return dudor(anyag("szovet" + h, h, .92, puha=.4), k, e)

# ---------- a szoba héja ----------
def fal_padlo(fal, padlo, y0=-5):
    global FALOBJ
    W, H = 4.4, 5
    # ablaknyílás: a falat négy darabból rakjuk körbe
    fx, fz, fw, fh = ABLAK
    x0, x1, z0, z1 = fx - fw / 2, fx + fw / 2, fz - fh / 2, fz + fh / 2
    FALOBJ = [doboz(((a + b) / 2, FAL_Y + .1, (c + d) / 2), (b - a, .2, d - c), fal, 0)
              for a, b, c, d in ((-W, x0, 0, H), (x1, W, 0, H), (x0, x1, 0, z0), (x0, x1, z1, H))]
    doboz((-W, -1, H / 2), (.2, 8.4, H), fal, 0); doboz((W, -1, H / 2), (.2, 8.4, H), fal, 0)
    doboz((0, -1, H), (2 * W, 8.4, .1), FEHER, 0)
    doboz((0, -1, -.05), (2 * W, 8.6, .1), padlo, 0)

def szegely(): doboz((0, FAL_Y - .02, .07), (8.6, .04, .14), FEHER, .012)

def kilatas():
    """Életlen kültér az ablak mögé"""
    w = 512; im = Image.new("RGB", (w, w)); d = ImageDraw.Draw(im)
    a, b = ((14, 20, 52), (52, 58, 112)) if EJ else ((112, 176, 236), (226, 240, 250))
    for y in range(w):
        t = y / w; d.line([(0, y), (w, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)))
    if not EJ:
        for _ in range(34):
            x, y, r = random.randint(0, w), random.choice([90, 130, 220]) + random.randint(-18, 18), random.randint(18, 44)
            d.ellipse([x - r * 2, y - r * .6, x + r * 2, y + r * .6], fill=(255, 255, 255))
    for i in range(3):
        c = [(30, 38, 78), (24, 32, 62), (18, 26, 48)][i] if EJ else [(150, 190, 180), (120, 170, 130), (92, 148, 100)][i]
        d.polygon([(0, w)] + [(x, 330 + i * 45 + 26 * math.sin(x / (60 - i * 9) + i * 2)) for x in range(0, w + 8, 8)] + [(w, w)], fill=c)
    im = im.filter(ImageFilter.GaussianBlur(7)); d = ImageDraw.Draw(im)
    if EJ:
        for _ in range(60): x, y = random.randint(0, w), random.randint(0, 270); d.ellipse([x, y, x + 2, y + 2], fill=(220, 226, 255))
        d.ellipse([300, 80, 372, 152], fill=(255, 244, 208))
        for _ in range(26): x, y = random.randint(0, w), random.randint(370, 500); d.ellipse([x, y, x + 7, y + 7], fill=random.choice([(255, 206, 120), (255, 170, 90), (255, 236, 190)]))
        im = im.filter(ImageFilter.GaussianBlur(1.6))
    p = f"{KI}_ki.png"; im.save(p)
    m = bpy.data.materials.new("ki"); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links
    n.clear(); o = n.new("ShaderNodeOutputMaterial"); e = n.new("ShaderNodeEmission"); t = n.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.abspath(p)); e.inputs[1].default_value = 1.1 if EJ else 2.6
    l.new(t.outputs[0], e.inputs[0]); l.new(e.outputs[0], o.inputs[0])
    fx, fz, fw, fh = ABLAK; q = max(fw, fh) * .95
    ob = halo("ki", [(fx - q, 4.2, fz - q), (fx + q, 4.2, fz - q), (fx + q, 4.2, fz + q), (fx - q, 4.2, fz + q)], [(0, 1, 2, 3)], m)
    uv = ob.data.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    ob.visible_shadow = False

def ablak(fuggony=None):
    fx, fz, fw, fh = ABLAK; k = .07
    for x in (-fw / 2, 0, fw / 2): doboz((fx + x, FAL_Y + .03, fz), (k if x else .045, .1, fh + k), FEHER, .012)
    for z in (-fh / 2, .12 * fh, fh / 2): doboz((fx, FAL_Y + .03, fz + z), (fw + k + .006, .108, k if abs(z) > .2 * fh else .045), FEHER, .012)
    doboz((fx, FAL_Y - .08, fz - fh / 2 - .05), (fw + .24, .26, .05), FEHER, .015)
    kilatas()
    if fuggony:
        m = dudor(anyag("fuggony", fuggony, .9, puha=.3), 200, .25)
        tp = fz + fh / 2 + .16; al = fz - fh / 2 - .3
        cso([(fx - fw / 2 - .34, FAL_Y - .13, tp), (fx + fw / 2 + .34, FAL_Y - .13, tp)], .016, REZ)
        for s in (-1, 1):
            v, f = [], []; nx, nz = 90, 14
            for j in range(nz + 1):
                t = j / nz
                for i in range(nx + 1):
                    u = i / nx
                    v.append((fx + s * (fw / 2 + .3 - u * (.4 - .05 * math.sin(t * 3))), FAL_Y - .13 + .038 * math.sin(u * 34 + t * .8) * (.6 + .5 * t), tp - .02 - t * (tp - al)))
            for j in range(nz):
                for i in range(nx): a = j * (nx + 1) + i; f.append((a, a + 1, a + nx + 2, a + nx + 1))
            halo("fuggony", v, f, m)

def deszka_padlo(a, b):
    m = fa_anyag("padlo", a, b, .32, (9, .8, 1), .35); n, l, bs = csomo(m)
    regi = bs.inputs["Base Color"].links[0].from_socket
    tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, math.pi / 2)
    br = n.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 1; br.inputs["Brick Width"].default_value = 1.7; br.inputs["Row Height"].default_value = .19
    br.inputs["Mortar Size"].default_value = .004; br.inputs["Color1"].default_value = (1, 1, 1, 1); br.inputs["Color2"].default_value = (.66, .62, .6, 1); br.inputs["Mortar"].default_value = (.16, .12, .1, 1)
    mx = n.new("ShaderNodeMixRGB"); mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
    l.new(tc.outputs["Object"], mp.inputs[0]); l.new(mp.outputs[0], br.inputs["Vector"]); l.new(regi, mx.inputs[1]); l.new(br.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], bs.inputs["Base Color"])
    return m

def csempe(nev, a, b, fuga, w, h, erdes=.1, eltol=.5, sik="xz"):
    m = anyag(nev, a, erdes, lakk=.7); n, l, bs = csomo(m)
    g = n.new("ShaderNodeNewGeometry"); mp = n.new("ShaderNodeMapping")
    if sik == "xz": mp.inputs["Rotation"].default_value = (-math.pi / 2, 0, 0)
    br = n.new("ShaderNodeTexBrick"); br.offset = eltol; br.inputs["Scale"].default_value = 1; br.inputs["Brick Width"].default_value = w; br.inputs["Row Height"].default_value = h
    br.inputs["Mortar Size"].default_value = .006; br.inputs["Mortar Smooth"].default_value = .3
    br.inputs["Color1"].default_value = szin(a); br.inputs["Color2"].default_value = szin(b); br.inputs["Mortar"].default_value = szin(fuga)
    bu = n.new("ShaderNodeBump"); bu.invert = True; bu.inputs["Strength"].default_value = .5; bu.inputs["Distance"].default_value = .008
    l.new(g.outputs["Position"], mp.inputs[0]); l.new(mp.outputs[0], br.inputs["Vector"]); l.new(br.outputs[0], bs.inputs["Base Color"])
    l.new(br.outputs["Fac"], bu.inputs["Height"]); l.new(bu.outputs[0], bs.inputs["Normal"]); return m

def sakk(a, b, meret):
    m = anyag("sakk", a, .16, lakk=.5); n, l, bs = csomo(m)
    g = n.new("ShaderNodeNewGeometry"); c = n.new("ShaderNodeTexChecker"); c.inputs["Scale"].default_value = 1 / meret
    mp = n.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (.13, 0, .31)
    c.inputs["Color1"].default_value = szin(a); c.inputs["Color2"].default_value = szin(b)
    l.new(g.outputs["Position"], mp.inputs[0]); l.new(mp.outputs[0], c.inputs["Vector"]); l.new(c.outputs[0], bs.inputs["Base Color"]); return m

def szonyeg(k, rx, ry, a, b):
    forgas((k[0], k[1], 0), [(0, .03), (.97, .03), (1, .012), (1, 0)], szovet(a), 80, rx, ry)
    for sz, felt in ((a, lambda r: (r < .72) | (r > .84)), (b, lambda r: (r >= .72) & (r <= .84))):
        n = 90000; r = np.sqrt(np.random.uniform(0, 1, n)); t = np.random.uniform(0, 2 * np.pi, n); j = felt(r); r, t = r[j], t[j]
        P = np.stack([k[0] + rx * r * np.cos(t), k[1] + ry * r * np.sin(t), np.full(len(r), .028)], 1)
        szalak(P, np.tile([0, 0, 1.], (len(P), 1)), .05, .0028, anyag("bolyh" + sz, sz, .95, puha=.3), .35)

def noveny(k, m=1.0, cserep="#e08a62", db=15):
    x, y, z = k
    forgas(k, [(0, 0), (.13 * m, 0), (.18 * m, .3 * m), (.195 * m, .3 * m), (.195 * m, .35 * m), (.165 * m, .35 * m), (.16 * m, .3 * m), (0, .3 * m)], dudor(anyag("cserep", cserep, .7), 40, .15))
    for i in range(db):
        a = i * 2.4 + random.uniform(-.3, .3); h = m * (.45 + .75 * (i / db) + random.uniform(-.06, .06)); t = m * random.uniform(.2, .42)
        veg = Vector((x + math.cos(a) * t, y + math.sin(a) * t * .7, z + .3 * m + h))
        cso([(x + math.cos(a) * .04, y + math.sin(a) * .04, z + .3 * m), (x + math.cos(a) * t * .35, y + math.sin(a) * t * .3, z + .3 * m + h * .65), tuple(veg)], .008 * m, ZOLD)
        L, W = .36 * m, .13 * m; v, f = [], []
        for j in range(13):
            u = j / 12; w = W * math.sin(math.pi * min(1, u * .94 + .06)) ** .7
            for q in (-1, -.5, 0, .5, 1):
                r = u * L; v.append((math.cos(a) * r - math.sin(a) * q * w, math.sin(a) * r + math.cos(a) * q * w, .1 * m * math.sin(u * 2.2) - .22 * m * u * u + abs(q) * w * .28))
        for j in range(12):
            for q in range(4): b = j * 5 + q; f.append((b, b + 1, b + 6, b + 5))
        o = halo("level", v, f, ZOLD); o.location = veg

def karacsonyfa(k):
    x, y, _ = k
    forgas((x, y, 0), [(0, 0), (.2, 0), (.24, .26), (.2, .28), (0, .28)], szovet("#c8424f", 80))
    cso([(x, y, .2), (x, y, 1.95)], .03, DIO)
    P, N, diszek = [], [], []
    for sor in range(13):
        z0 = .42 + sor * .125; R = .62 * (1 - sor / 13.6) + .03; ag = max(6, int(22 * R + 5))
        for i in range(ag):
            a = 2 * math.pi * (i + .5 * (sor % 2)) / ag + random.uniform(-.1, .1); r = R * random.uniform(.88, 1.08)
            for t in np.linspace(.12, 1, int(8 + 60 * r)):
                p = np.array([x + math.cos(a) * r * t, y + math.sin(a) * r * t, z0 - .1 * t * t + .05 * t])
                for _ in range(9): P.append(p); N.append([math.cos(a) * .8 + random.gauss(0, .7), math.sin(a) * .8 + random.gauss(0, .7), .25 + random.gauss(0, .6)])
            if random.random() < .5 and math.sin(a) < .3: diszek.append((x + math.cos(a) * r * .97, y + math.sin(a) * r * .97, z0 - .085))
    szalak(P, N, .06, .003, anyag("tu", "#2f6b45", .6), .15)
    gm = [anyag("d" + c, c, .14, .35, lakk=1) for c in ("#d63d4e", "#e9b44c", "#9cc4ee", "#f3a9bd")]
    fm = anyag("izzo", "#ffd58a", feny=24)
    for i, p in enumerate(diszek): gomb(p, .034, random.choice(gm)) if i % 2 else gomb((p[0], p[1] - .02, p[2] + .03), .012, fm)
    c = halo("csillag", [(math.sin(i * math.pi / 5) * (.11 if i % 2 == 0 else .045), 0, math.cos(i * math.pi / 5) * (.11 if i % 2 == 0 else .045)) for i in range(10)], [tuple(range(10))], anyag("cs", "#ffd166", .3, .6, feny=1.5), False)
    c.location = (x, y - .02, 2.03); c.modifiers.new("s", "SOLIDIFY").thickness = .03
    for dx, dy, s, h in ((-.3, -.42, .24, "#8fb7e8"), (.2, -.5, .18, "#f2a3b8")):
        doboz((x + dx, y + dy, s / 2), (s, s, s), anyag("aj" + h, h, .4), .008, .3); doboz((x + dx, y + dy, s / 2), (s * .16, s + .006, s + .006), FEHER, 0, .3)

def alló_lampa(k, h, sz="#ffe2b0"):
    x, y, z = k
    forgas(k, [(0, 0), (.13, 0), (.13, .02), (.012, .035), (.012, h - .1)], REZ)
    b = anyag("ernyo", "#fff0d6", .9, feny=(5 if EJ else .6)); forgas((x, y, z + h - .22), [(.2, 0), (.13, .28)], b).modifiers.new("s", "SOLIDIFY").thickness = .004
    if EJ: lampa("POINT", (x, y, z + h - .1), 26, sz, .08); lampa("POINT", (x, y - .35, z + h - .1), 14, sz, .15)

def fuzer(x0, x1, y, z, db=15, lelog=.16):
    p = [(x0 + (x1 - x0) * i / (db - 1), y, z - lelog * (1 - (2 * ((i / (db - 1) * 2) % 1) - 1) ** 2)) for i in range(db)]
    cso(p, .005, FEKETE); m = anyag("egok", "#ffd9a0", feny=14 if EJ else 5)
    for q in p: gomb((q[0], q[1], q[2] - .035), .026, m)
    if EJ: lampa("AREA", ((x0 + x1) / 2, y - .25, z), 14, "#ffcf90", x1 - x0, ((x0 + x1) / 2, y - .6, 0), .1)

def konyvek(x, y, z, szel):
    p = x
    while p < x + szel:
        w = random.uniform(.025, .055); h = random.uniform(.17, .25)
        doboz((p + w / 2, y, z + h / 2), (w * .94, .15, h), anyag("k", random.choice(["#e8a0a8", "#8fb0d8", "#f0d9a8", "#9cc3a5", "#c3a9d8", "#efe6da"]), .7), .004); p += w

# ---------- szobák ----------
ELOTER = None; KERET = None
FALSZIN = dict(nappali="#fbf0e0", konyha="#f4e6c8", furdo="#cfe7ea", jatszo="#c3b8e8", halo="#a9b9e4")[SZOBA]
FAL = dudor(anyag("fal", FALSZIN, .85), 55, .12)

if SZOBA == "nappali":
    ABLAK = (-.98, 1.95, .95, 1.1)
    fal_padlo(FAL, deszka_padlo("#c99a68", "#a87749")); szegely(); ablak("#f3e3cf")
    kek = szovet("#8fa9cf"); 
    doboz((-.12, 2.35, .28), (2.1, .9, .3), kek, .07); doboz((-.12, 2.72, .62), (2.1, .26, .74), kek, .11)
    for s in (-1, 1): doboz((-.12 + s * 1.08, 2.32, .4), (.24, .94, .56), kek, .1); parna((-.12 + s * .47, 2.2, .5), (.98, .78, .24), kek, .35)
    for s in (-1, 1): cso([(-.12 + s * .95, 1.98, 0), (-.12 + s * .93, 2, .16)], .022, TOLGY)
    parna((-.82, 2.3, .8), (.46, .2, .44), szovet("#f3b7c4"), .55, (-.25, .1, .2)); parna((.56, 2.3, .8), (.46, .2, .44), szovet("#f5dfae"), .55, (-.25, -.1, -.2))
    doboz((.92, FAL_Y - .02, 2.02), (.86, .045, .7), TOLGY, .012); doboz((.92, FAL_Y - .046, 2.02), (.74, .012, .58), anyag("papir", "#fffaf0", .8), .002)
    KERET = [(.92 + a * .37, FAL_Y - .05, 2.02 + b * .29) for a, b in ((-1, 1), (1, -1))]
    szonyeg((0, .7), 1.42, .62, "#f6ecdd", "#eba9b8")
    if FA: karacsonyfa((1.22, 1.75, 0))
    else: noveny((1.32, 2.05, 0), 1.05)
    alló_lampa((-1.5, 2.45, 0), 1.75)

if SZOBA == "konyha":
    ABLAK = (.62, 2.0, 1.0, .95)
    fal_padlo(FAL, sakk("#f2ede2", "#9fc0ba", .42)); ablak()
    doboz((.75, FAL_Y - .01, 1.2), (3.2, .02, .56), csempe("metro", "#fffdf8", "#f6f1e6", "#cfc6b6", .2, .1), 0)
    zsalya = anyag("zsalya", "#8fb09a", .4, lakk=.25)
    doboz((.95, 2.62, .47), (2.6, .66, .8), zsalya, .012); doboz((.95, 2.64, .04), (2.6, .56, .08), FEKETE, 0)
    doboz((.95, 2.58, .91), (2.7, .76, .06), fa_anyag("pult", "#d6a970", "#b98750", .3, (1.5, 14, 14), .4), .012)
    for i in range(4):
        x = -.02 + i * .62; doboz((x, 2.28, .47), (.58, .03, .7), zsalya, .012); doboz((x, 2.262, .47), (.44, .012, .56), zsalya, .01); cso([(x + .2, 2.23, .68), (x + .2, 2.23, .54)], .009, REZ)
    hut = anyag("huto", "#bfdcec", .22, lakk=1)
    doboz((-1.12, 2.55, .98), (.82, .74, 1.86), hut, .09); doboz((-1.12, 2.19, 1.52), (.8, .06, .74), hut, .05); doboz((-1.12, 2.19, .6), (.8, .06, 1.02), hut, .05)
    cso([(-.82, 2.12, 1.28), (-.82, 2.1, 1.4), (-.82, 2.12, 1.52)], .018, KROM); cso([(-.82, 2.12, .72), (-.82, 2.1, .88), (-.82, 2.12, 1.04)], .018, KROM)
    for x, z, h in ((-1.3, 1.66, "#e85d75"), (-1.16, 1.58, "#f4c95d"), (-1.32, 1.5, "#6fae8c")): gomb((x, 2.155, z), .025, anyag("magn", h, .3))
    doboz((-1.18, 2.155, .86), (.2, .004, .26), anyag("rajzlap", "#fff8ea", .9), 0)
    # tűzhely-oldal: fazék, kenyér, gyümölcs
    pir = anyag("zomanc", "#d9574f", .2, lakk=1)
    forgas((1.24, 2.55, .94), [(0, 0), (.15, 0), (.165, .02), (.165, .19), (.172, .195), (.16, .21), (.06, .25), (0, .255)], pir); gomb((1.24, 2.55, 1.215), .025, REZ)
    forgas((.35, 2.45, .94), [(0, 0), (.08, 0), (.17, .09), (.165, .095), (.08, .012), (0, .012)], KERAMIA)
    for i, h in enumerate(("#e8813a", "#d8443c", "#e8b83a", "#9cbf4c")): gomb((.35 + .075 * math.cos(i * 1.6), 2.45 + .06 * math.sin(i * 1.6), 1.05 + .02 * (i % 2)), .052, anyag("gy", h, .35, lakk=.3))
    # polc
    doboz((-.35, 2.86, 2.32), (.98, .24, .035), TOLGY, .006)
    for i, h in enumerate(("#e7cfa2", "#a8683f", "#efe7d6")):
        x = -.68 + i * .19; forgas((x, 2.86, 2.338), [(0, 0), (.066, 0), (.066, .16), (.05, .18), (.05, .19)], UVEG); forgas((x, 2.86, 2.342), [(0, 0), (.058, 0), (.058, .11), (0, .115)], anyag("fu", h, .8)); forgas((x, 2.86, 2.52), [(0, .03), (.055, .03), (.055, 0), (0, 0)], TOLGY)
    noveny((-.02, 2.84, 2.338), .32, "#f3e8d8", 10)
    noveny((.4, 2.9, 1.5), .26, "#e08a62", 9)
    cso([(.1, 1.9, 5), (.1, 1.9, 2.92)], .008, FEKETE); forgas((.1, 1.9, 2.66), [(.27, 0), (.2, .12), (.06, .22), (.03, .27)], anyag("bura", "#e9b44c", .3, lakk=.6)).modifiers.new("s", "SOLIDIFY").thickness = .008
    gomb((.1, 1.9, 2.72), .06, anyag("ego", "#ffe6b8", feny=30 if EJ else 5))
    if EJ: lampa("POINT", (.1, 1.9, 2.6), 60, "#ffd9a0", .08); lampa("AREA", (.9, 2.4, 1.45), 10, "#ffd9a0", 2, (.9, 2.5, .9), .1)

if SZOBA == "furdo":
    ABLAK = (.98, 2.05, .85, .95)
    fal_padlo(csempe("fcs", "#bfe0e3", "#a9d3d8", "#eef6f5", .3, .15), csempe("pcs", "#f2ebe4", "#e8ddd4", "#c9bdb2", .5, .5, .2, 0, "xy"))
    ablak()
    KY = .95; RX, RY = 1.03, .5
    o = forgas((0, KY, 0), [(.0, .07), (.55, .07), (.74, .12), (.86, .3), (.92, .5), (.96, .66), (1.0, .695), (1.03, .72), (1.02, .745), (.97, .75), (.92, .735), (.89, .68), (.85, .5), (.74, .3), (0, .26)], KERAMIA, 96, RX, RY)
    for sx in (-1, 1):
        for sy in (-1, 1): cso([(sx * .52, KY + sy * .2, .13), (sx * .64, KY + sy * .29, .08), (sx * .68, KY + sy * .32, .02)], .035, REZ); gomb((sx * .68, KY + sy * .32, .035), .042, REZ)
    ELOTER = [(1.03 * RX * math.cos(a), KY + 1.03 * RY * math.sin(a), .735) for a in np.linspace(math.pi, 2 * math.pi, 41)]
    forgas((0, KY, 0), [(0, .6), (.88, .6)], anyag("viz", "#bfe6ee", .05, uveg=.4), 64, RX, RY)
    hab = anyag("hab", "#ffffff", .25, lakk=1)
    for _ in range(240):
        a = random.uniform(0, 2 * math.pi); r = math.sqrt(random.random()) * .84; gomb((r * RX * math.cos(a), KY + r * RY * math.sin(a), .6 + random.uniform(0, .1)), random.uniform(.025, .075), hab)
    cso([(-1.2, 2.92, .9), (-1.2, 2.92, 2.5), (-1.2, 2.75, 2.66), (-1.2, 2.45, 2.62)], .02, REZ); forgas((-1.2, 2.4, 2.5), [(0, .09), (.03, .09), (.17, .02), (.17, 0), (0, 0)], REZ)
    # polc törölközővel
    doboz((-.35, 2.86, 1.62), (.95, .26, .04), TOLGY, .008)
    for i, h in enumerate(("#f3b9c6", "#fdf6ec", "#9fc3dd")): parna((-.58, 2.84, 1.69 + i * .1), (.36, .24, .11), szovet(h, 90, .8), .4)
    for x, h, mg in ((-.2, "#e9b44c", .2), (-.08, "#f6efe4", .15), (.03, "#8fb09a", .23)): forgas((x, 2.84, 1.64), [(0, 0), (.042, 0), (.042, mg * .75), (.015, mg * .85), (.015, mg), (0, mg)], anyag("flak", h, .25, lakk=.6))
    noveny((1.38, 2.2, 0), .95, "#f6efe4")
    doboz((-1.32, 2.0, .22), (.42, .42, .44), fa_anyag("szamoly", "#dcb27c", "#bd8d55"), .02)
    for i, h in enumerate(("#fdf6ec", "#f3b9c6")): parna((-1.32, 2.0, .5 + i * .11), (.36, .3, .12), szovet(h, 90, .8), .4)
    if EJ: gomb((.05, 2.8, 2.45), .1, anyag("gg", "#ffe9c8", feny=18)); lampa("POINT", (.05, 2.55, 2.45), 45, "#ffdcae", .12)

if SZOBA == "jatszo":
    ABLAK = (-.3, 2.1, .85, .85)
    fal_padlo(FAL, deszka_padlo("#b9906a", "#93683f")); szegely(); ablak()
    fuzer(-1.75, 1.75, 2.93, 2.78, 21, .2)
    # játékgép
    X, Y = 1.12, 2.4; test = anyag("gep", "#e4557a", .3, lakk=.7); old = anyag("gepold", "#3a3560", .35, lakk=.5)
    doboz((X, Y, .48), (.74, .66, .96), test, .02); doboz((X, Y + .1, 1.42), (.74, .46, .95), test, .02); doboz((X, Y - .03, 2.0), (.8, .62, .24), old, .03)
    for s in (-1, 1): doboz((X + s * .385, Y, 1.05), (.035, .72, 2.1), old, .015)
    kp = doboz((X, Y - .16, 1.45), (.6, .03, .52), FEKETE, .01); kp.rotation_euler[0] = -.18
    k2 = doboz((X, Y - .185, 1.455), (.52, .012, .43), anyag("kepernyo", "#3b6fd8", .1, feny=2.2), .004); k2.rotation_euler[0] = -.18
    for a, b, h in ((-.15, .1, "#ffd166"), (-.02, .02, "#ff7aa2"), (.12, .11, "#7ad7a8"), (.05, -.1, "#ffffff"), (-.12, -.12, "#ff7aa2")): doboz((X + a, Y - .205 + b * .18, 1.455 + b), (.055, .008, .055), anyag("px", h, feny=5), .002)
    doboz((X, Y - .345, 1.99), (.64, .012, .14), anyag("tabla", "#ffd98a", feny=5), .02)
    pu = doboz((X, Y - .36, 1.0), (.74, .34, .07), old, .02); pu.rotation_euler[0] = .16
    cso([(X - .18, Y - .4, 1.02), (X - .18, Y - .42, 1.13)], .012, KROM); gomb((X - .18, Y - .42, 1.15), .036, anyag("kar", "#ffd166", .2, lakk=1))
    for i, h in enumerate(("#7ad7a8", "#ffd166", "#7ec8ff")): forgas((X + .03 + i * .1, Y - .4, 1.035), [(0, .03), (.03, .03), (.034, 0)], anyag("gmb", h, .2, feny=.8))
    lampa("AREA", (X, Y - .45, 1.45), 5 if EJ else 2, "#8fb4ff", .5, (X, 0, .8))
    # kaparófa
    kot = dudor(anyag("kotel", "#d8bb8c", .95), 90, 1, (.2, .2, 3)); plu = szovet("#f0e2cc", 60, .8)
    doboz((-1.2, 2.3, .05), (.86, .7, .1), plu, .03)
    for x, y, h in ((-1.42, 2.45, 1.75), (-.98, 2.2, .95)): forgas((x, y, .1), [(.065, 0), (.065, h)], kot)
    doboz((-1.36, 2.42, 1.88), (.6, .52, .09), plu, .04); doboz((-1.02, 2.2, 1.09), (.52, .5, .08), plu, .035)
    parna((-1.36, 2.42, 1.97), (.56, .5, .14), szovet("#f3b7c4", 60, .8), .8)
    cso([(-1.12, 2.16, 1.83), (-1.12, 2.16, 1.55)], .004, FEKETE); gomb((-1.12, 2.16, 1.5), .055, szovet("#e85d75", 60, .9))
    # polc, labda, babzsák
    parna((.33, 2.5, .3), (.86, .74, .62), szovet("#f2c66d", 70), .9, e2=.8)
    gomb((-.45, 2.1, .13), .13, szovet("#8fa9e0", 40, .9)); gomb((-.2, 2.35, .08), .08, szovet("#f0a3b4", 40, .9))
    szonyeg((0, .72), 1.4, .6, "#8d80c9", "#f4d58c")
    if EJ: lampa("AREA", (0, 1.6, 4), 26, "#c9a6ff", 2.5, (0, 1.4, 0))

if SZOBA == "halo":
    ABLAK = (-.95, 2.15, .95, 1.0)
    fal_padlo(FAL, deszka_padlo("#c7a07a", "#a27a55")); szegely(); ablak("#e9ecfb")
    fuzer(-.2, 1.75, 2.93, 2.55, 13, .16)
    doboz((0, 2.88, .8), (2.16, .1, 1.35), szovet("#e8b4c2"), .05)
    for i in range(5): doboz((-.84 + i * .42, 2.81, .92), (.4, .08, 1.06), szovet("#e8b4c2"), .04)
    doboz((0, 1.6, .2), (2.08, 2.5, .26), TOLGY, .03); parna((0, 1.6, .43), (2.0, 2.44, .36), szovet("#fdfaf5"), .16, e2=.25, zaj=0)
    for s in (-1, 1): parna((s * .49, 2.5, .84), (.9, .34, .56), szovet("#fffdf8", 60, .4), .5, (-.35, 0, s * .06)); 
    parna((0, 2.3, .8), (.5, .22, .4), szovet("#f5dfae"), .55, (-.35, 0, 0))
    # paplan
    v, f, nx, ny = [], [], 120, 80
    def magas(x, y):
        z = .665 + .035 * math.sin(x * 5 + y * 2) * math.cos(y * 4 - x) + .018 * math.sin(x * 13 + y * 7) + .012 * math.sin(y * 21 - x * 6)
        return z + .05 * math.exp(-(x * x) / .25)
    for j in range(ny + 1):
        t = j / ny; Yp = 1.55 - t * 1.62
        for i in range(nx + 1):
            u = -1.36 + 2.72 * i / nx; x = max(-1.07, min(1.07, u)); le = max(0, abs(u) - 1.05)
            y = max(.3, Yp); ley = max(0, .3 - Yp)
            z = magas(x, y) - le * 1.4 - ley * 1.45
            v.append((x + math.copysign(.03 * math.sin(y * 16) * min(1, le * 5) + (.02 if le else 0), u), y - (.03 * math.sin(x * 15) * min(1, ley * 5)) - (.02 if ley else 0), z))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; f.append((a, a + 1, a + nx + 2, a + nx + 1))
    pap = szovet("#7f97d6", 120, .4); o = halo("paplan", v, f, pap); o.modifiers.new("s", "SOLIDIFY").thickness = .05; o.modifiers["s"].offset = -1; o.modifiers.new("ss", "SUBSURF").render_levels = 1
    # visszahajtott rész
    v, f = [], []; n = 18
    felso = []
    for i in range(nx + 1):
        x = -1.1 + 2.2 * i / nx; zz = magas(max(-1.05, min(1.05, x)), 1.5) - max(0, abs(x) - 1.0) * 1.2; r = .062 + .008 * math.sin(x * 17)
        felso.append((x, 1.42, zz + .045 + r))
        for k in range(n): a = 2 * math.pi * k / n; v.append((x, 1.42 + .2 * math.cos(a), zz + .045 + r * math.sin(a)))
    for i in range(nx):
        for k in range(n): f.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    halo("hajtas", v, f, szovet("#fdfaf5", 100, .4)); ELOTER = felso
    cs = anyag("pottyok", "#ffe9b0", .8)
    # éjjeliszekrény lámpával
    doboz((1.42, 2.55, .3), (.5, .5, .56), TOLGY, .02); doboz((1.42, 2.29, .33), (.42, .02, .2), TOLGY, .008); gomb((1.42, 2.27, .33), .018, REZ)
    alló_lampa((1.42, 2.6, .58), .62)
    konyvek(1.23, 2.42, .58, .08)
    szonyeg((0, .15), 1.7, .5, "#f2e9de", "#f0b7c4")

# ---------- fények ----------
w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get("Background") or w.node_tree.nodes.new("ShaderNodeBackground")
bg.inputs[0].default_value = szin("#3a4684" if EJ else "#dfeaff"); bg.inputs[1].default_value = .18 if EJ else .6
fx, fz, fw, fh = ABLAK
if EJ:
    lampa("AREA", (fx, FAL_Y + .5, fz + .2), 22, "#8fa6ff", 1.1, (fx * .4, 0, 0))
    lampa("AREA", (0, -3.4, 3.4), 85, "#ffcf9c", 3.5, (0, 2, .8))
else:
    lampa("SUN", (fx, 6, 5), 5.5, "#ffe9c6", .02, (fx + (.9 if fx < 0 else -.9), 6 - 5.2, 5 - 4.6))
    lampa("AREA", (fx, FAL_Y + .45, fz), 50, "#dcebff", 1.1, (fx * .3, 0, .3))
    lampa("AREA", (-1.2, -3.4, 3.8), 215, "#fff4e4", 3.6, (.2, 2, .8))

# ---------- kamera: 390x600-as kép, vízszintes nézet ----------
cd = bpy.data.cameras.new("k"); cam = bpy.data.objects.new("k", cd); C.objects.link(cam); S.camera = cam
cam.location = (0, -4, 1.5); cam.rotation_euler = (math.pi / 2, 0, 0)
cd.sensor_fit = "VERTICAL"; cd.sensor_height = 24; cd.lens = 24 * 803 / 600
R = S.render; R.engine = "CYCLES"; R.resolution_x, R.resolution_y = 780, 1200; R.resolution_percentage = int(100 * (1 if MIN >= .15 else .5))
S.cycles.samples = int(20 + 120 * MIN); S.cycles.use_denoising = True; S.cycles.max_bounces = 7; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02
S.view_settings.view_transform = "AgX"
try: S.view_settings.look = "AgX - Medium High Contrast"
except Exception: pass
S.view_settings.exposure = .45 if EJ else .6
R.image_settings.file_format = "PNG"
bpy.context.view_layer.update()

def kepre(p):
    c = world_to_camera_view(S, cam, Vector(p)); return [round(c.x * 390, 1), round((1 - c.y) * 600, 1)]
adat = {}
if ELOTER: adat["eloter"] = [kepre(p) for p in ELOTER]
if KERET: adat["keret"] = [kepre(p) for p in KERET]
json.dump(adat, open(KI + ".json", "w"))
if "maszk" in sys.argv[5:]:
    # csak a fal fehér, minden más fekete: ezzel színezhető a tapéta
    feh = anyag("m1", "#ffffff"); fek = anyag("m0", "#000000")
    for m_, e in ((feh, 1), (fek, 0)):
        n = m_.node_tree.nodes; n.clear(); a = n.new("ShaderNodeOutputMaterial"); b = n.new("ShaderNodeEmission"); b.inputs[0].default_value = (e, e, e, 1); m_.node_tree.links.new(b.outputs[0], a.inputs[0])
    for o in S.objects:
        if o.type in ("MESH", "CURVE"):
            o.data.materials.clear(); o.data.materials.append(feh if o in FALOBJ else fek)
    S.cycles.samples = 12; S.cycles.use_denoising = False; S.view_settings.view_transform = "Standard"; S.view_settings.look = "None"; S.view_settings.exposure = 0
R.filepath = os.path.abspath(KI + ".png")
bpy.ops.render.render(write_still=True)
if os.path.exists(KI + "_ki.png"): os.remove(KI + "_ki.png")

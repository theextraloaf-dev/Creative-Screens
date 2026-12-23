"""Hero scenes 4 and 5: an exhibition stand. By day its back wall is the lime sheet; with the lights down the same wall is an
LED screen and the sign above it glows. build() returns the parts that arrive, as (parts, delay 0-1, where from)."""
from studio import *
from mathutils import Matrix
import math
LOGO = H + '../../public/img/logo-wordmark.svg'

def letters(width, x, y, z, depth, face, side):
    """The wordmark as built-up letters, one group of objects per letter, left to right."""
    bpy.ops.preferences.addon_enable(module='io_curve_svg'); old = set(bpy.data.objects); bpy.ops.import_curve.svg(filepath=LOGO); cs = [o for o in bpy.data.objects if o not in old]
    box_ = lambda o: [o.matrix_world @ Vector(c) for c in o.bound_box]; pts = [p for o in cs for p in box_(o)]
    x0, x1, y0 = min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts); k = width / (x1 - x0); made = []
    for o in cs:
        mid = sum(p.x for p in box_(o)) / 8; pair = []
        for d, ex, m in ((0, depth, side), (depth + .004, .004, face)):
            q = o.copy(); q.data = o.data.copy(); bpy.context.collection.objects.link(q); q.data.materials.clear(); q.data.materials.append(m)
            q.data.dimensions = '2D'; q.data.fill_mode = 'BOTH'; q.data.extrude = ex / k; q.data.bevel_depth = .003 / k; q.data.bevel_resolution = 2
            q.matrix_world = Matrix.Translation((x, y - d, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Scale(k, 4) @ Matrix.Translation((-(x0 + x1) / 2, -y0, 0)) @ o.matrix_world; pair.append(q)
        made.append((mid, pair))
    for o in cs: bpy.data.objects.remove(o)
    return [p for _, p in sorted(made, key=lambda a: a[0])]

def truss(a, b, m, s=.11):
    """A square truss from a to b: four tubes and a zigzag."""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); v = d.cross(u); L = (b - a).length; o = []
    def rod(p, q, r):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=(q - p).length, vertices=16, location=(p + q) / 2); c = bpy.context.object; c.rotation_euler = (q - p).to_track_quat('Z', 'Y').to_euler(); o.append(fin(c, m))
    if abs(d.z) > .9: u, v = Vector((1, 0, 0)), Vector((0, 1, 0))
    else: u, v = Vector((0, 1, 0)), Vector((0, 0, 1))
    cs = [(u + v) * s, (u - v) * s, (-u - v) * s, (v - u) * s]
    for c in cs: rod(a + c, b + c, .018)
    n = max(2, round(L / .28))
    for i in range(n):
        for j in range(4):
            c, e = cs[j], cs[(j + 1) % 4]; p, q = (c, e) if i % 2 else (e, c); rod(a + d * L * i / n + p, a + d * L * (i + 1) / n + q, .008)
    return o

def spot(x, y, z, m, lens):
    o = [cyl(x, y, z - .16, .075, .2, m, 'Z', .02), cyl(x, y, z - .262, .062, .012, lens, 'Z', .003), box(x, y, z - .04, .03, .03, .1, m, .008)]
    for q in o[:2]:
        q.location = Matrix.Rotation(.45, 4, 'X') @ (q.location - Vector((x, y, z))) + Vector((x, y, z)); q.rotation_euler.x += .45
    return o

def stool(x, y, seat, m):
    return [cyl(x, y, .885, .17, .055, seat, 'Z', .025), cyl(x, y, .5, .018, .76, m, 'Z', .004), cyl(x, y, .125, .18, .022, m, 'Z', .01), cyl(x, y, .42, .11, .014, m, 'Z', .005)]

def plant(x, y, pot, leaf):
    o = [cyl(x, y, .29, .16, .36, pot, 'Z', .03)]
    for i in range(26):
        a = i * 2.4; n = 10; r = .22 + .30 * ((i * 7) % 10) / 10; h = .55 + .62 * ((i * 3) % 11) / 11; V, F = [], []
        for k in range(n + 1):
            t = k / n; w = .05 * math.sin(math.pi * min(1, t * .92 + .08)) ** .8; c = Vector((x + math.cos(a) * r * t ** 1.4, y + math.sin(a) * r * t ** 1.4, .46 + h * (t - .42 * t ** 3))); s_ = Vector((-math.sin(a), math.cos(a), 0)) * w
            V += [tuple(c - s_), tuple(c + Vector((0, 0, -.012))), tuple(c + s_)]
        for k in range(n):
            q = k * 3; F += [(q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4)]
        e = bpy.data.meshes.new('leaf'); e.from_pydata(V, [], F); l = bpy.data.objects.new('leaf', e); bpy.context.collection.objects.link(l); o.append(fin(l, leaf))
    return o

def led():
    """The screen: 6 x 4 cabinets with lamp dots, at the back wall."""
    from sheet import WALL
    x, y, z, w, h = WALL; em = img('led', H + 'led.png', .35, emit=1.5, coat=.15); nt = em.node_tree; b = nt.nodes['Principled BSDF']; N = nt.nodes.new
    uv = N('ShaderNodeUVMap'); mp = N('ShaderNodeVectorMath'); mp.operation = 'MULTIPLY'; mp.inputs[1].default_value = (240, 144, 0); fr = N('ShaderNodeVectorMath'); fr.operation = 'FRACTION'
    ds = N('ShaderNodeVectorMath'); ds.operation = 'DISTANCE'; ds.inputs[1].default_value = (.5, .5, 0); rm = N('ShaderNodeMapRange')
    for i, v in enumerate((.30, .52, 1, .22)): rm.inputs[i + 1].default_value = v
    pw = N('ShaderNodeMath'); pw.operation = 'MULTIPLY'; pw.inputs[1].default_value = 2.6
    for p, q in ((uv.outputs[0], mp.inputs[0]), (mp.outputs[0], fr.inputs[0]), (fr.outputs[0], ds.inputs[0]), (ds.outputs['Value'], rm.inputs[0]), (rm.outputs[0], pw.inputs[0]), (pw.outputs[0], b.inputs['Emission Strength'])): nt.links.new(p, q)
    D = mat('cab', '#0b0f17', .4); o = []; cw, ch = w / 6, h / 4
    for i in range(6):
        for j in range(4):
            cx, cz = x + cw * (i + .5), z + ch * (j + .5); o.append(box(cx, y + .06, cz, cw - .005, .1, ch - .005, D, .005, 3)); e = bpy.data.meshes.new('f'); a, c = cw / 2 - .003, ch / 2 - .003
            e.from_pydata([(cx - a, y + .009, cz - c), (cx + a, y + .009, cz - c), (cx + a, y + .009, cz + c), (cx - a, y + .009, cz + c)], [], [(0, 1, 2, 3)]); L = e.uv_layers.new()
            for k, (u, v) in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): L.data[k].uv = ((i + u) / 6, (j + v) / 4)
            q = bpy.data.objects.new('f', e); bpy.context.collection.objects.link(q); o.append(fin(q, em))
    return pw.inputs[1]

def build():
    from sheet import WALL
    x, y, z, w, h = WALL
    W = mat('white', '#eef0ee', .35, coat=.3); D = mat('dark', '#12161f', .4, coat=.3); L = mat('lime', '#bbd440', .4, coat=.3); G = mat('grey', '#aab0b6', .28, metal=1); Ink = mat('ink', '#0d121c', .35, coat=.4)
    Leaf = mat('leaf', '#3f7d3a', .45); Pk = mat('pink', '#ff2d62', .4, coat=.3); Oak = mat('oak', '#c39a6b', .5); Face = mat('face', '#ffffff', .3, coat=.4, emit=.001); Lens = mat('lens', '#fff6dc', .2, emit=.001); Glow = mat('glow', '#bbd440', .4, emit=.001)
    # always there: the platform with its lime edge, the wall's frame and the screen in it
    box(0, -.45, .05, 5.3, 2.9, .1, W, .02); box(0, -1.905, .05, 5.26, .012, .035, Glow, .004); box(-2.655, -.45, .05, .012, 2.86, .035, Glow, .004); box(2.655, -.45, .05, .012, 2.86, .035, Glow, .004)
    for sx in (x - .05, x + w + .05): box(sx, y + .07, z + h / 2 - .02, .09, .16, h + .2, Ink, .012)
    box(0, y + .07, z - .16, w + .19, .16, .32, Ink, .012); box(0, y + .07, z + h + .27, w + .19, .16, .54, Ink, .012); lamp = led()
    parts = []; tz = 3.55; tx = 2.42; ty = -.35
    parts.append((truss((-tx, ty, .1), (-tx, ty, tz), G) + [box(-tx, ty, .12, .5, .5, .04, D, .01)], .10, (0, 0, 4.2)))
    parts.append((truss((tx, ty, .1), (tx, ty, tz), G) + [box(tx, ty, .12, .5, .5, .04, D, .01)], .16, (0, 0, 4.2)))
    bar = truss((-tx - .11, ty, tz), (tx + .11, ty, tz), G)
    for i in range(5): bar += spot(-1.7 + .85 * i, ty - .02, tz - .1, D, Lens)
    parts.append((bar, .30, (0, 0, 2.6)))
    sign = letters(3.0, 0, y - .012, z + h + .19, .035, Face, Ink)
    parts += [(p, .42 + .30 * i / len(sign), (0, 0, 1.7)) for i, p in enumerate(sign)]
    # the reception counter, stools, plants, a literature stand
    c = [box(1.55, -1.12, .60, 1.25, .46, 1.0, W, .05, 8), box(1.55, -1.12, 1.125, 1.36, .56, .05, Oak, .02), box(1.55, -1.357, .58, 1.05, .014, .72, Ink, .02), box(1.55, -1.366, .28, 1.05, .01, .05, Glow, .004)]
    mark = letters(.82, 1.55, -1.372, .62, .008, Face, Ink); c += [q for p in mark for q in p]
    parts.append((c, .34, (3.6, 0, 0)))
    parts.append((stool(.62, -1.05, Pk, G), .46, (0, 0, 3.4))); parts.append((stool(.20, -.72, L, G), .52, (0, 0, 3.4)))
    parts.append((plant(-2.12, -1.38, Ink, Leaf), .40, (-3.4, 0, 0)))
    r = [box(2.42, -1.42, .72, .36, .03, 1.2, Ink, .012, rot=(-.16, 0, 0)), box(2.42, -1.34, .115, .42, .36, .03, Ink, .01)]
    for i, m in enumerate((L, W, Pk)): r += [box(2.42, -1.485 + .06 * i, .42 + .36 * i, .24, .012, .3, m, .004, rot=(-.16, 0, 0))]
    parts.append((r, .48, (3.6, 0, 0)))
    glow = {'face': Face, 'lens': Lens, 'glow': Glow}
    return parts, lamp, {k: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'] for k, m in glow.items()}

"""Two parts of the exhibition booth (booth.py) that others use as well: the wordmark as built-up letters, and the LED wall."""
from studio import *
from mathutils import Matrix
import math
LOGO = H + '../../public/img/logo-wordmark.svg'

def letters(width, x, y, z, depth, face, side, edge=.003):
    """The wordmark as built-up letters, one group of objects per letter, left to right; `edge` rounds them, and small ones need less."""
    bpy.ops.preferences.addon_enable(module='io_curve_svg'); old = set(bpy.data.objects); bpy.ops.import_curve.svg(filepath=LOGO); cs = [o for o in bpy.data.objects if o not in old]
    box_ = lambda o: [o.matrix_world @ Vector(c) for c in o.bound_box]; pts = [p for o in cs for p in box_(o)]
    x0, x1, y0 = min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts); k = width / (x1 - x0); made = []
    for o in cs:
        mid = sum(p.x for p in box_(o)) / 8; pair = []
        for d, ex, m in ((0, depth, side), (depth + .004, .004, face)):
            q = o.copy(); q.data = o.data.copy(); bpy.context.collection.objects.link(q); q.data.materials.clear(); q.data.materials.append(m)
            q.data.dimensions = '2D'; q.data.fill_mode = 'BOTH'; q.data.extrude = ex / k; q.data.bevel_depth = edge / k; q.data.bevel_resolution = 2
            q.matrix_world = Matrix.Translation((x, y - d, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Scale(k, 4) @ Matrix.Translation((-(x0 + x1) / 2, -y0, 0)) @ o.matrix_world; pair.append(q)
        made.append((mid, pair))
    for o in cs: bpy.data.objects.remove(o)
    return [p for _, p in sorted(made, key=lambda a: a[0])]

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

"""Hero scene 3: a flagpole on a breezy day, with feather flags round it and mountains behind. The lime sheet is the flag."""
from studio import *
import math, random

def ridge(name, y, x0, x1, h, seed, col, haze, n=260, m=46):
    """A mountain range from eroded noise, lit softly and lost in haze towards its foot."""
    from mathutils import noise
    V, F = [], []
    for j in range(m + 1):
        t = j / m
        for i in range(n + 1):
            u = i / n; x = x0 + (x1 - x0) * u; q = Vector((x * .16 + seed, t * 1.6, seed * .37)); r = noise.ridged_multi_fractal(q, .95, 2.1, 7, .95, 1.9)
            edge = min(1, u * 4, (1 - u) * 4) ** .8; V.append((x, y - 7 * (1 - t), max(0, h * edge * math.sin(min(1, t * 1.15) * math.pi / 2) ** 1.5 * (.28 + .36 * r) - .05)))
    for j in range(m):
        for i in range(n): k = j * (n + 1) + i; F.append((k, k + 1, k + n + 2, k + n + 1))
    e = bpy.data.meshes.new(name); e.from_pydata(V, [], F); o = bpy.data.objects.new(name, e); bpy.context.collection.objects.link(o)
    k = mat(name, col, 1); nt = k.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = haze; b.inputs['Specular IOR Level'].default_value = 0
    g = nt.nodes.new('ShaderNodeNewGeometry'); xyz = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs[1].default_value = .05; mr.inputs[2].default_value = h * .55
    nt.links.new(g.outputs['Position'], xyz.inputs[0]); nt.links.new(xyz.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], b.inputs['Alpha']); return fin(o, k)

def feather(x, y, h, m, pole, base, lean=1):
    """A feather flag: a bent pole with a tall curved sail."""
    def at(t): return (x + lean * (.0 if t < .75 else 1.35 * (t - .75) ** 1.7 * h * .5), h * (t if t < .75 else .75 + (t - .75) * (1 - .55 * (t - .75) / .25)))
    pts = [at(i / 40) for i in range(41)]
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .014; s = c.splines.new('POLY'); s.points.add(40)
    for q, (a, b) in zip(s.points, pts): q.co = (a, y, b, 1)
    o = bpy.data.objects.new('p', c); bpy.context.collection.objects.link(o); c.materials.append(pole)
    V, F, n = [], [], 60
    for i in range(n + 1):
        t = .2 + .8 * i / n; a, b = at(t); w = .56 * h / 3 * min(1, (1.0 - t) * 5 + .02) ** .6 * (1 - .25 * max(0, .3 - t) / .1)
        for j in range(13): u = j / 12; V.append((a + .012 + lean * w * u, y + .09 * u * math.sin(t * 7 + u * 3 + x), b - .05 * u))
    for i in range(n):
        for j in range(12): k = i * 13 + j; F.append((k, k + 1, k + 14, k + 13))
    e = bpy.data.meshes.new('f'); e.from_pydata(V, [], F); o = bpy.data.objects.new('f', e); bpy.context.collection.objects.link(o); fin(o, m)
    d = o.modifiers.new('s', 'SOLIDIFY'); d.thickness = .004
    cyl(x, y, .03, .2, .05, base, 'Z', .012)

def build():
    from sheet import FLAG
    A = mat('alloy', '#d3d7da', .2, metal=1); D = mat('dark', '#12161f', .45, coat=.3); Pk = mat('pink', '#ff2d62', .5); Ink = mat('ink', '#0d121c', .5); W = mat('white', '#f4f5f2', .5)
    G = mat('gold', '#e2b85a', .18, metal=1); Sa = mat('stone', '#c9cfd2', .8)
    x = FLAG[0] - .05; top = FLAG[1] + FLAG[3] + .22
    cyl(x, 0, top / 2, .042, top, A, 'Z', .01); bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, location=(x, 0, top + .06), segments=48, ring_count=24); fin(bpy.context.object, G)
    for z in (FLAG[1] + .08, FLAG[1] + FLAG[3] - .06): cyl(x, 0, z, .058, .05, D, 'Z', .01)
    cyl(x, 0, .05, .34, .10, Sa, 'Z', .02); cyl(x, 0, .13, .16, .08, D, 'Z', .02)
    feather(.05, 1.4, 2.35, Ink, A, D); feather(1.25, 1.0, 2.2, Pk, A, D); feather(-2.35, 1.7, 2.5, W, A, D, -1)
    ridge('far', 30, -30, 34, 6.2, 3.1, '#a9bac5', .45); ridge('near', 20, -22, 26, 3.0, 8.4, '#8fa3b0', .34)

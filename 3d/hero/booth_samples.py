"""The printed pieces on the shelves of the exhibition booth (booth.py): a mug, a notebook, a cap and an award, simple enough
for how small they are there. The gifts of the last scene, seen close up, are in gift_ware.py, gift_desk.py and gift_cloth.py."""
from studio import *
import math

def join(objs, name):
    for o in objs:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = name; o.data.set_sharp_from_angle(angle=.7); return o

def logo(width, m, depth=.004):
    from stand import letters
    return [q for p in letters(width, 0, 0, 0, depth, m, m) for q in p]

def mug():
    W = mat('ceramic', '#f7f7f4', .12, coat=1); L = mat('glaze', '#bbd440', .15, coat=1); Ink = mat('print', '#0d121c', .4); r, h, n = .15, .32, 96
    prof = [(0, 0), (r - .02, 0), (r, .02), (r, h - .006), (r - .006, h), (r - .014, h - .006), (r - .016, .03), (0, .024)]
    V = [(a * math.cos(2 * math.pi * k / n), a * math.sin(2 * math.pi * k / n), b) for a, b in prof for k in range(n)]; F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(prof) - 1) for k in range(n)]
    e = bpy.data.meshes.new('mug'); e.from_pydata(V, [], F); o = bpy.data.objects.new('mug', e); bpy.context.collection.objects.link(o); o.data.materials.append(W); o.data.materials.append(L)
    for i, p in enumerate(o.data.polygons): p.material_index = int(i // n >= 5); p.use_smooth = True
    import bmesh; b = bmesh.new(); b.from_mesh(e); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(e); b.free()
    bpy.ops.mesh.primitive_torus_add(location=(r + .035, 0, h * .52), rotation=(math.pi / 2, 0, 0), major_radius=.085, minor_radius=.018, major_segments=64); g = fin(bpy.context.object, W)
    # the wordmark, bent round the side that faces us
    marks = []
    for q in logo(.27, Ink, .001):
        bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); q = bpy.context.object
        for v in q.data.vertices: a = v.co.x / r - .25; R = r + .0008 - v.co.y * .2; v.co = Vector((R * math.sin(a), -R * math.cos(a), v.co.z + .15))
        marks.append(q)
    return join([o, g] + marks, 'mug')

def award():
    """A clear acrylic award on a dark foot, with the wordmark set in it."""
    C = mat('acrylic', '#eef6f4', .02, trans=1); C.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.38
    Ink = mat('foot', '#0d121c', .2, coat=1); L = mat('fill', '#bbd440', .25, emit=.12); Wt = mat('etch', '#ffffff', .5, emit=.25)
    P = fillet([(-.17, .07), (-.17, .46), (.17, .66), (.17, .07)], [.01, .03, .03, .01], 8); o = [prism('slab', P, -.03, .03, C, .008, 3), box(0, 0, .035, .42, .17, .07, Ink, .012)]
    o.append(prism('flash', [(-.17, .14), (-.17, .17), (.03, .17), (.17, .24), (.17, .21), (.04, .14)], .031, .036, L))
    m = logo(.27, Wt, .001)
    for q in m: q.location.z += .33; q.location.y -= .033
    return join(o + m, 'award')

def cap():
    I_ = mat('cloth', '#141a26', .85); L = mat('cloth2', '#bbd440', .8); n, m = 72, 20; V, F = [], []; r = .2
    for j in range(m + 1):
        a = j / m * math.pi / 2
        for i in range(n): t = 2 * math.pi * i / n; k = 1 - .012 * abs(math.cos(3 * t)) ** 12; V.append((r * math.cos(a) ** .82 * math.cos(t) * k, r * 1.1 * math.cos(a) ** .82 * math.sin(t) * k, .16 * math.sin(a) ** .9 * 1.1))
    for j in range(m):
        for i in range(n): F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    e = bpy.data.meshes.new('cap'); e.from_pydata(V, [], F); o = bpy.data.objects.new('cap', e); bpy.context.collection.objects.link(o); fin(o, I_); V, F = [], []
    for j in range(13):
        for i in range(41): t = math.pi * (1 + .06 + .88 * i / 40); q = j / 12; V.append((r * 1.0 * math.cos(t) * (1 + .02 * q), r * 1.1 * math.sin(t) - .17 * q * math.sin(math.pi * i / 40) ** .7, .006 - .05 * q * (1 - .8 * math.sin(math.pi * i / 40)) + .012 * math.sin(math.pi * q)))
    for j in range(12):
        for i in range(40): k = j * 41 + i; F.append((k, k + 1, k + 42, k + 41))
    e = bpy.data.meshes.new('peak'); e.from_pydata(V, [], F); p = bpy.data.objects.new('peak', e); bpy.context.collection.objects.link(p); fin(p, L); d = p.modifiers.new('s', 'SOLIDIFY'); d.thickness = .01
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.014, location=(0, 0, .178)); b = fin(bpy.context.object, L)
    return join([o, p, b, box(0, -.212, .085, .11, .008, .055, L, .012, rot=(-.32, 0, 0))], 'cap')

def notebook():
    K = mat('cover', '#ff2d62', .5); Pg = mat('pages', '#f4f3ec', .8); B = mat('band', '#0d121c', .5); G = mat('pen', '#c9ced2', .18, metal=1)
    o = [box(0, 0, .2, .29, .036, .4, K, .012), box(.006, 0, .2, .285, .026, .39, Pg, .003), box(.1, -.001, .2, .014, .04, .402, B, .003), cyl(.175, -.012, .2, .012, .3, G, 'Z', .004), cyl(.175, -.012, .37, .0125, .05, B, 'Z', .003)]
    m = logo(.17, mat('foil', '#ffffff', .4), .0006)
    for q in m: q.location += Vector((-.04, -.0195, .27))
    return join(o + m, 'notebook')

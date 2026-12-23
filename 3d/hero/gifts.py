"""Hero scene 6: the gift box and what comes out of it. body() is the open box, lid() its lid, things() the gifts, each a
group with where it ends up; the lime sheet wraps the front and the lid's top."""
from studio import *
from sheet import BOX
from mathutils import Matrix, Euler
import math
LID = .24                             # the lid's height, of BOX[1]

def join(objs, name):
    for o in objs:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH')
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = name; o.data.set_sharp_from_angle(angle=.7); return o

def shell(z0, z1, grow, m, inner, top=False, th=.022):
    """Four walls (and a lid's top, or a box's floor) round the box's footprint."""
    w, _, d = BOX; w += grow; d += grow; h = z1 - z0; zc = (z0 + z1) / 2
    o = [box(0, s * (d - th) / 2, zc, w, th, h, m, .006, 3) for s in (-1, 1)] + [box(s * (w - th) / 2, 0, zc, th, d - .004, h, m, .006, 3) for s in (-1, 1)]
    o.append(box(0, 0, z1 - th / 2 if top else z0 + th / 2, w - .002, d - .002, th, m, .006, 3)); return o

def body():
    W = mat('card', '#f1f2ee', .55); Pk = mat('tissue', '#ff2d62', .8); h = BOX[1] - LID; o = join(shell(.0, h, 0, W, W), 'body')
    # tissue paper, crumpled, near the top of the box
    from mathutils import noise
    n = 110; f = lambda i, j: noise.ridged_multi_fractal(Vector((i / n * 5, j / n * 3, 2)), 1.0, 2.0, 4, 1, 2)
    V = [((i / n - .5) * (BOX[0] - .05), (j / n - .5) * (BOX[2] - .05), h - .20 + .085 * f(i, j)) for j in range(n + 1) for i in range(n + 1)]
    F = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    e = bpy.data.meshes.new('t'); e.from_pydata(V, [], F); t = bpy.data.objects.new('t', e); bpy.context.collection.objects.link(t); return [o, fin(t, Pk, smooth=False)]

def lid():
    W = mat('card2', '#f1f2ee', .55); return join(shell(BOX[1] - LID, BOX[1], .012, W, W, True), 'lid')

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

def badge():
    """A gold badge: a scalloped rim round an enamelled face, with the checks from the artwork in relief."""
    G = mat('gold', '#e6b64c', .16, metal=1); E = mat('enamel', '#0d121c', .12, coat=1); L = mat('enam2', '#bbd440', .12, coat=1); n = 24 * 8
    rim = [(.185 * (1 + .035 * math.cos(24 * 2 * math.pi * i / n)) * math.cos(2 * math.pi * i / n), .185 * (1 + .035 * math.cos(24 * 2 * math.pi * i / n)) * math.sin(2 * math.pi * i / n)) for i in range(n)]
    o = [prism('rim', rim, -.014, .014, G, .005, 3), cyl(0, -.016, 0, .152, .008, E, 'Y', .002), cyl(0, -.017, 0, .152, .004, G, 'Y', .001)]
    for r in (.158, .118):
        bpy.ops.mesh.primitive_torus_add(location=(0, -.02, 0), rotation=(math.pi / 2, 0, 0), major_radius=r, minor_radius=.005, major_segments=128); o.append(fin(bpy.context.object, G))
    o[2].location.y = -.012
    for i, j in ((0, 0), (2, 0), (1, 1), (0, 2), (2, 2)): o.append(box((i - 1) * .046, -.024, (j - 1) * .046, .042, .014, .042, L if (i, j) == (1, 1) else G, .004))
    return join(o, 'badge')

def keyring():
    S_ = mat('steel', '#cfd4d8', .14, metal=1); L = mat('enam3', '#bbd440', .14, coat=1); Pk = mat('enam4', '#ff2d62', .14, coat=1); o = []
    for a, z, r in ((0, .20, .075), (.5, .20, .071)):
        bpy.ops.mesh.primitive_torus_add(location=(0, .004 * a, z), rotation=(math.pi / 2, 0, a * .1), major_radius=r, minor_radius=.006, major_segments=96); o.append(fin(bpy.context.object, S_))
    for i in range(3):
        bpy.ops.mesh.primitive_torus_add(location=(0, 0, .115 - i * .026), rotation=(math.pi / 2 if i % 2 else 0, math.pi / 2 if not i % 2 else 0, 0), major_radius=.017, minor_radius=.0045, major_segments=48); o.append(fin(bpy.context.object, S_))
    # a little van
    P = fillet([(-.15, -.10), (-.15, .02), (.05, .02), (.10, -.03), (.15, -.045), (.15, -.10)], [.01, .02, .03, .02, .02, .01], 6)
    o += [prism('tag', P, -.013, .013, S_, .005, 3), prism('tagf', [(a * .9, -.042 + (b + .042) * .84) for a, b in P], -.0165, -.012, L, .002, 2)]
    for x in (-.085, .085): o += [cyl(x, -.004, -.10, .03, .03, S_, 'Y', .004), cyl(x, -.02, -.10, .015, .004, Pk, 'Y', .001)]
    return join(o, 'keyring')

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

# each gift: maker, where it floats, its turn there (x, y, z), its size, its delay
THINGS = ((notebook, (-.62, .10, 1.10), (.10, -.24, .30), 1.05, .18), (award, (.08, .16, 1.28), (.02, .06, .28), 1.18, .0), (mug, (-.30, -.24, .98), (.16, .26, .0), 1.05, .10),
          (cap, (.68, .02, 1.42), (.30, -.18, .5), 1.1, .22), (badge, (.42, -.36, 1.06), (.05, .12, .35), .98, .14), (keyring, (-.80, -.10, 1.66), (.05, .22, .35), 1.05, .28))
def things(): return [(f(), at, turn, size, wait) for f, at, turn, size, wait in THINGS]

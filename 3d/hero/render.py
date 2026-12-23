"""Renders the home hero's layers as PNGs with clear backgrounds:
    blender -b --python 3d/hero/render.py -- <wide|tall> <out dir> [what] [scale]
Then 3d/hero/pack.py turns them into the web files. `what` picks frames and pictures (e.g. 0,12,40-52,van), for a look or to
share the work between processes; `scale` 1.5 makes the sharp versions of the pictures and of the frames the story rests on.

Pictures, one or two a scene: printer, parked (its carriage at rest), van, flag, hall (the stand's bare platform), stand, shine
(the stand with its lights down and its screen on), box, open. Frames 000...: the sheet and whatever moves with it, in the
order and number of src/data/hero-story.json."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
from mathutils import Matrix, Quaternion, Euler
import numpy as np, sheet as S

args = sys.argv[sys.argv.index('--') + 1:]; kind, out = args[:2]; scale = float(args[3]) if len(args) > 3 else 1
wanted = None
if len(args) > 2 and args[2] != 'all':
    wanted = set()
    for w in args[2].split(','):
        a = w.split('-'); wanted |= {f'{n:03d}' for n in range(int(a[0]), int(a[-1]) + 1)} if a[0].isdigit() else {w}
N = json.load(open(H + '../../src/data/hero-story.json')); FIRST, k_ = {}, 0
for name, n in N.items(): FIRST[name] = k_; k_ += n

WIDE = kind == 'wide'; SIZE = (1920, 1080) if WIDE else (1120, 1820)
# each set: camera at, looking at, (lens, shift x, shift y), lights (place, aimed at, power, size)
SETS = {
    'print': ((-2.7, -6.6, 2.2), (0, -.25, .62), (46, -.135, .035) if WIDE else (53.25, -.0255, .2138),
              [(-3.2, -3.4, 4.2, 0, 0, .8, 150, 2.4), (4, -2.2, 2.6, 0, 0, 1, 60, 1.2, 3), (0, 3, 3.6, 0, 0, 1.2, 90, 4, 1), (0, -5, 1.2, 0, 0, .5, 22, 4, 2)]),
    'wrap': ((4.0, -9.6, 1.7), (.15, -.1, 1.25), (43, -.137, .03) if WIDE else (46.5, -.0068, .2625),
             [(-4, -4.5, 4.6, 0, 0, 1, 120, 3), (4.8, -4, 3, 1.5, 0, 1, 70, 1.4, 3), (0, 3.4, 4.4, 0, 0, 1.6, 170, 6, 1.2), (5, 2, 2.5, 2, 0, 1, 90, 1, 3), (0, -6, .9, 0, 0, .8, 18, 6, 1.4)]),
    'fly': ((-1.6, -10.5, 1.25), (0, 0, 2.15), (41, -.17, .0) if WIDE else (50, .0, .235),
            [(-5, -5, 6.5, 0, 0, 2, 330, 3), (6, -3, 4, 0, 0, 2, 120, 2, 3), (1, 4, 5, 0, 0, 2.4, 220, 5, 2), (0, -7, 1, 0, 0, 1.6, 50, 6, 2)]),
    'stand': ((-3.4, -10.2, 2.15), (0, -.35, 1.72), (40, -.152, .012) if WIDE else (43, .0, .255),
              [(-4, -5.5, 5.4, 0, 0, 1.2, 300, 3), (5, -4, 4, 0, 0, 1, 120, 2, 3), (0, 3.5, 5, 0, 0, 1.5, 170, 6, 1.2), (0, -7, 1.6, 0, 0, 1, 45, 6, 2)]),
    'give': ((2.2, -6.6, 2.75), (.1, 0, .82), (46, -.112, .012) if WIDE else (54, .0, .235),
             [(-3.4, -3.6, 4.6, 0, 0, .8, 170, 2.2), (3.8, -2.6, 3, 0, 0, .8, 70, 1.4, 3), (0, 3, 4, 0, 0, 1, 120, 4, 1), (0, -5, 1.2, 0, 0, .7, 24, 4, 2)]),
}

def want(*names): return wanted is None or bool(wanted & set(names))
def seg(name): return [(n, f'{FIRST[name] + n:03d}') for n in range(N[name]) if want(f'{FIRST[name] + n:03d}')]
def shoot(name):
    if want(name): bpy.context.scene.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
def start(name, lights=True):
    at, to, setting, rig = SETS[name]; reset(int(SIZE[0] * scale), int(SIZE[1] * scale), 96 if scale == 1 else 160)
    cam(at, to, setting[0], setting[1:]); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'
    return [light(*l) for l in rig] if lights else []
def matrix(name): start(name, False); bpy.context.view_layer.update(); return np.array(bpy.context.scene.camera.matrix_world)
def meshes(): return [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
def floor():
    bpy.ops.mesh.primitive_plane_add(size=1); g = bpy.context.object; g.scale = (60, 60, 1); g.is_shadow_catcher = True; return g
ITEM = {'print': 'print', 'wrap': 'van', 'fly': 'flag', 'stand': 'stand', 'give': 'box'}      # whose words the sheet has in each set
def new_sheet(name, v1=S.V1, arch=False, to=None):
    m = S.material(ITEM[name], to and ITEM[to]); radius = S.notch(m) if arch else None; p = S.make('piece', m); S.set_art(p, S.V0, v1); return p, S.glow(m), radius
move = lambda M, p: p @ M[:3, :3].T + M[:3, 3]
def back_out(t): t = min(1, max(0, t)) - 1; return 1 + 2.1 * t ** 3 + 1.1 * t ** 2      # arrives, runs a touch past, sits down
def clip(t): return min(1, max(0, t))

# ---- where the sheet hangs in the air between two scenes
off_van = lambda: S.grid(S.VAN_X0 - .15 + S.A * S.VAN_W, -1.75 - .4 * np.sin(np.pi * S.I) + .12 * np.sin(S.A * 6), 1.15 + S.I * S.VAN_L * .92 + .1 * np.sin(S.A * 5 + 1))
to_pole = lambda: S.grid(S.FLAG[0] - .15 + S.A * S.FLAG[2] * .96, -1.3 + .3 * np.sin(S.A * 7 + S.I), S.FLAG[1] + .75 + S.I * S.FLAG[3] - .2 * S.A)
to_wall = lambda: S.wall(1.6) + np.array([.1, -1.7, .75])
off_wall = lambda: S.grid(S.WALL[0] + .3 + S.A * S.WALL[3], -4.2 - .5 * S.I + .2 * np.sin(S.A * 5 + S.I * 2), (4.5 if WIDE else 8.4) + S.I * S.WALL[4] * .9 + .1 * np.sin(S.A * 6))   # up and out of the picture
on_box = lambda t: S.wrapping(t, S.box_surface(), -S.BOX[0] / 2, S.BOX[0] / 2, S.BOX_K)

def flight(name, a, b, pose_a, pose_b, art=(S.V1, S.V1), arch=False, lit=0, speed=(0, 0), extra=None, **how):
    """From set a's camera to set b's, all in b's camera space. pose_a is a function of the time, for a sheet that is moving."""
    todo = seg(name)
    if not todo: return
    Ma, Mb = matrix(a), matrix(b); rig_b = start(b); rig_a = [light(*l) for l in SETS[a][3]]; bpy.context.view_layer.update()
    across = Matrix((Mb @ np.linalg.inv(Ma)).tolist()); Ia, Ib = np.linalg.inv(Ma), np.linalg.inv(Mb); power = [[(l, l.data.energy) for l in r] for r in (rig_a, rig_b)]
    for l in rig_a: l.matrix_world = across @ l.matrix_world
    c = bpy.context.scene.camera.data; piece, glow, radius = new_sheet(a, arch=arch or (name == 'fall'), to=b); also = extra(Ia) if extra else None
    for n, frame in todo:
        e = (n + 1) / (N[name] + 1); s = float(S.smooth(e)); u, v = SETS[a][2], SETS[b][2]
        c.lens, c.shift_x, c.shift_y = [u[i] + (v[i] - u[i]) * s for i in range(3)]
        for r, k in ((power[0], 1 - s), (power[1], s)):
            for l, w in r: l.data.energy = w * k
        S.set_art(piece, S.V0, art[0] + (art[1] - art[0]) * s); glow.default_value = lit * (1 - s)
        S.turn(piece[0].data.materials[0], clip((e - .15) / .65))
        if arch: radius.default_value = .478 * max(0, 1 - 1.5 * e)
        S.set_pose(piece, move(Mb, S.falling(e, move(Ia, pose_a(e)), move(Ib, pose_b), speed, **how)))
        if also: also(e, Mb)
        shoot(frame)

def scene_print():
    if not want('printer', 'parked') and not seg('feed'): return
    import printer
    start('print'); carriage = printer.build(); body = [o for o in meshes() if o not in carriage]; LONG = 4.2
    def sweep(t):
        for o in carriage: o.location.x = .95 * math.sin(-.377 + t * (.377 + 2.5 * math.pi))
    g = floor()
    for o in carriage: o.hide_render = True
    shoot('printer'); g.hide_render = True
    for o in carriage: o.hide_render = False
    for o in body: o.is_holdout = True
    sweep(1); shoot('parked'); long = S.make('long', S.material('print'))
    for n, frame in seg('feed'):
        t = n / (N['feed'] - 1); top = 1.06 + (S.V1 - 1.06) * t
        S.set_pose(long, S.hanging(0, LONG, t)); S.set_art(long, top - LONG / S.PRINT_W, top); sweep(t); shoot(frame)

def old_print(Ia):
    """The print that hung below the cut drops away first."""
    rest = S.make('rest', S.material('print')); S.set_art(rest, S.V1 - 4.2 / S.PRINT_W, S.V0)
    return lambda e, Mb: S.set_pose(rest, move(Mb, move(Ia, S.hanging(S.PRINT_L, 4.2, 1)) + np.array([0, -14 * e * (e + .12), 0])))

def scene_wrap():
    if not want('van') and not seg('wrap') and not seg('peel'): return
    import van
    start('wrap'); van.build(); body = meshes(); floor(); shoot('van')
    for o in body: o.is_shadow_catcher = True
    piece, _, _ = new_sheet('wrap', arch=True)
    for n, frame in seg('wrap'): S.set_pose(piece, S.wrapping(n / (N['wrap'] - 1))); shoot(frame)
    on, off = S.wrapping(1), off_van()
    for n, frame in seg('peel'):      # a gust takes it by the back edge
        S.set_pose(piece, S.sweep((n + 1) / N['peel'], on, off, .7 * S.A + .3 * (1 - S.I), .5, (0, -.25, .3), 0, 1)); shoot(frame)

def scene_fly():
    if not want('flag') and not seg('catch') and not seg('wave'): return
    import flag
    start('fly'); flag.build(); body = meshes(); floor(); shoot('flag')
    for o in body: o.is_shadow_catcher = True
    piece, _, _ = new_sheet('fly', 1.0); air = to_pole(); T = N['catch']; W = N['wave']
    for n, frame in seg('catch'):     # the pole's edge holds, the rest whips round into the wind
        S.set_pose(piece, S.sweep((n + 1) / T, air, S.flag((n + 1 - T) / W), S.A * np.ones_like(S.I), .55, (0, -.2, 0), 1, 0)); shoot(frame)
    for n, frame in seg('wave'): S.set_pose(piece, S.flag(n / W)); shoot(frame)

def scene_stand():
    if not want('hall', 'stand', 'shine') and not any(map(seg, ('build', 'lights', 'drop'))): return
    import stand
    rig = start('stand'); parts, lamp, glow = stand.build(); lamp.default_value = 0; moving = [o for g, _, _ in parts for o in g]; fixed = [o for o in meshes() if o not in moving]; ground = floor()
    for o in moving: o.hide_render = True
    shoot('hall')
    for o in moving: o.hide_render = False
    shoot('stand'); piece, lit, _ = new_sheet('stand', 1.0); air = to_wall()
    if seg('build'):
        for o in fixed: o.is_shadow_catcher = True
        homes = {o: o.matrix_world.translation.copy() for o in moving}
        for n, frame in seg('build'):
            t = (n + 1) / N['build']; q = clip(t / .5)
            S.set_pose(piece, S.sweep(q, air, S.wall(.9 * (1 - q) ** 2), np.sin(np.pi * S.A) ** 1.5 * np.ones_like(S.I), .45, (0, 0, .1), 1, 0))
            for g, wait, way in parts:
                k = (1 - back_out((t - wait) / (1 - .72))) if t < 1 else 0; h = t <= wait
                for o in g: o.hide_render = h; m = o.matrix_world.copy(); m.translation = homes[o] + Vector(way) * k; o.matrix_world = m
            shoot(frame)
        for o in fixed: o.is_shadow_catcher = False
        for o in moving: o.hide_render = False; m = o.matrix_world.copy(); m.translation = homes[o]; o.matrix_world = m
    # from here only the sheet is drawn over the finished stand; whatever stands in front cuts it out
    props = fixed + moving
    def sheet_only(on):
        ground.hide_render = on; piece[0].hide_render = not on
        for o in props: o.is_holdout = on
    def lights_down():
        for l in rig: l.data.energy *= .05
        for x, y, z, aim, p, size, col in ((-3.4, -3, 3.6, (-1, 0, 1.4), 60, 1, (1, .18, .38)), (3.6, -2.4, 3.4, (1, 0, 1.2), 70, 1, (.73, .83, .25)), (0, 2.6, 4, (0, 0, 2), 60, 3, (.45, .6, 1))): light(x, y, z, *aim, p, size, col=col)
        glow['face'].default_value = 5; glow['lens'].default_value = 9; glow['glow'].default_value = 3.2; lit.default_value = .55
        bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .06
    S.set_pose(piece, S.wall()); a, b = f'{FIRST["lights"]:03d}', f'{FIRST["drop"] - 1:03d}'      # pack.py mixes the frames between these two
    sheet_only(True); shoot(a); lights_down(); shoot(b)
    if want('shine'): sheet_only(False); lamp.default_value = 1.5; piece[0].hide_render = True; shoot('shine'); sheet_only(True)
    on, off = S.wall(), off_wall()
    for n, frame in seg('drop'):      # it lets go from the top and whips up past us, off the lit screen
        S.set_pose(piece, S.sweep((n + 1) / N['drop'], on, off, (1 - S.I) * .8 + .2 * S.A, .5, (0, -1.1, 0), 0, 1)); shoot(frame)

def scene_give():
    if not want('box', 'open') and not any(map(seg, ('box', 'open'))): return
    import gifts
    start('give'); body = gifts.body(); lid = gifts.lid(); g = floor(); shoot('box'); lid.hide_render = True; shoot('open'); lid.hide_render = False
    for o in body + [lid]: o.is_shadow_catcher = True
    piece, _, _ = new_sheet('give')
    for n, frame in seg('box'): S.set_pose(piece, on_box(n / (N['box'] - 1))); shoot(frame)
    if not seg('open'): return
    lid.is_shadow_catcher = False; P = on_box(1); r = int(np.argmax(P[:, 0, 2] > S.BOX[1] - gifts.LID)); rows = np.arange(S.ROWS + 1)
    cut = lambda a, b: np.stack([P[np.clip(np.floor(q).astype(int), 0, S.ROWS)] * (1 - q % 1) + P[np.clip(np.floor(q).astype(int) + 1, 0, S.ROWS)] * (q % 1) for q in np.linspace(a, b, S.ROWS + 1)])
    v = lambda i: S.V0 + (S.V1 - S.V0) * i / S.ROWS; S.set_pose(piece, cut(0, r)); S.set_art(piece, S.V0, v(r)); top = S.make('top', piece[0].data.materials[0]); S.set_pose(top, cut(r, S.ROWS)); S.set_art(top, v(r), S.V1)
    things = gifts.things(); c = Vector((0, 0, S.BOX[1] - gifts.LID / 2)); q0 = Quaternion(); q1 = Euler((math.radians(64), 0, math.radians(26))).to_quaternion(); home = Vector((1.40, -.30, .46))
    for n, frame in seg('open'):
        t = (n + 1) / N['open']; a = float(S.smooth(clip(t / .62))); lift = math.sin(math.pi * clip(t / .62)) ** .8
        m = Matrix.Translation(c.lerp(home, float(S.smooth(clip((t - .10) / .52)))) + Vector((0, 0, .95 * lift))) @ q0.slerp(q1, float(S.smooth(clip((t - .08) / .5)))).to_matrix().to_4x4() @ Matrix.Translation(-c); lid.matrix_world = m; top[0].matrix_world = m
        for o, at, turn, size, wait in things:
            k = clip((t - .16 - wait) / (.84 - .28)); s = back_out(k); z = .2 + (at[2] - .2) * s; w = float(S.smooth(clip(k * 1.6 - .25)))
            o.location = (at[0] * (.35 + .65 * w), at[1] * w, z); o.rotation_euler = [x + (1 - s) * y for x, y in zip(turn, (.9, -.7, 2.2))]; o.scale = [size * (.55 + .45 * min(1, k * 1.5))] * 3; o.hide_render = k == 0
        shoot(frame)

os.makedirs(out, exist_ok=True)
scene_print()
flight('fall', 'print', 'wrap', lambda e: S.hanging(0, S.PRINT_L, 1), S.wrapping(0), extra=old_print)
scene_wrap()
flight('fly', 'wrap', 'fly', lambda e: off_van(), to_pole(), (S.V1, 1.0), arch=True, speed=(1, 1), twist=-.2, dip=-.15)
scene_fly()
flight('go', 'fly', 'stand', lambda e: S.flag((N['wave'] and (e * (N['go'] + 1)) / N['wave'])), to_wall(), (1.0, 1.0), speed=(0, 1), dip=.2)
scene_stand()
flight('down', 'stand', 'give', lambda e: off_wall(), on_box(0), (1.0, S.V1), lit=.55, speed=(1, 0), twist=.25, dip=.1)
scene_give()

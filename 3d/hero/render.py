"""Renders the home hero's layers as PNGs with clear backgrounds:
    blender -b --python 3d/hero/render.py -- <wide|tall> <out dir> [what] [scale]
Then 3d/hero/pack.py turns them into the web files. `what` picks frames and pictures (e.g. 0,12,40-52,van), for a look or to
share the work between processes; `scale` 1.5 makes the sharp versions of the pictures and of the frames the story rests on.

Pictures, one or two a scene: printer, parked (its carriage at rest), van (plain white), hills, flag (the pole
and the prints round it), hall (the stand's bare platform), stand, shine
(the stand with its lights down and its screen on), box, open. Frames 000...: the sheet and whatever moves with it (from
the end of the wrap to the end of the drive that is the whole van, and while the stand is set up the whole stand), in the order and number of src/data/hero-story.json."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
from mathutils import Matrix, Quaternion, Euler
import numpy as np, sheet as S
import booth_shape, display_shape, drop_shape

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
    'wrap': ((4.0, -9.6, 1.55), (.15, -.1, 1.1), (46.5, -.137, .036) if WIDE else (50, -.0068, .2525),
             [(-3.6, -6.4, 5.4, -.4, 0, .9, 285, 6, 1.8), (6.5, -4.5, 2.6, 2, 0, .9, 115, 1.6, 3.4), (0, .2, 5.4, 0, 0, 0, 190, 8, 1.6), (-.5, 4.4, 3.4, 0, 0, 1.5, 200, 7, 1.4), (0, -9.5, .5, 0, 0, .7, 16, 10, .8)]),
    'fly': (*display_shape.CAMERA[kind],
            [(-5, -5, 6.5, 0, 0, 2, 330, 3), (6, -3, 4, 0, 0, 2, 120, 2, 3), (1, 4, 5, 0, 0, 2.4, 220, 5, 2), (0, -7, 1, 0, 0, 1.6, 50, 6, 2)]),
    'stand': (*booth_shape.CAMERA[kind],
              [(-4, -5.5, 5.4, 0, 0, 1.2, 300, 3), (5, -4, 4, 0, 0, 1, 120, 2, 3), (0, 3.5, 5, 0, 0, 1.5, 170, 6, 1.2), (0, -7, 1.6, 0, 0, 1, 45, 6, 2)]),
    'give': ((2.2, -6.6, 2.75), (.1, 0, .82), (46, -.112, .012) if WIDE else (54, .0, .235),
             [(-3.4, -3.6, 4.6, 0, 0, .8, 170, 2.2), (3.8, -2.6, 3, 0, 0, .8, 70, 1.4, 3), (0, 3, 4, 0, 0, 1, 120, 4, 1), (0, -5, 1.2, 0, 0, .7, 24, 4, 2)]),
}

# the van's drive: metres it goes, until it is off the picture; pixels the picture goes on to the right for it (the same
# number as in src/data/hero-frames.ts); frames at the end of the wrap that show the whole van
AWAY, BEYOND, FINISH = 5.9 if WIDE else 6.4, 900, 9
SKY = {'wrap': .085}      # how light it is all round; .35 elsewhere
SOFTBOXES = {'wrap'}     # the van's paint mirrors its lights, so there they fade to their edges

def want(*names): return wanted is None or bool(wanted & set(names))
def seg(name): return [(n, f'{FIRST[name] + n:03d}') for n in range(N[name]) if want(f'{FIRST[name] + n:03d}')]
def shoot(name):
    if want(name): bpy.context.scene.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
def start(name, lights=True):
    at, to, setting, _ = SETS[name]; reset(int(SIZE[0] * scale), int(SIZE[1] * scale), 96 if scale == 1 else 160)
    cam(at, to, setting[0], setting[1:]); bpy.context.scene.camera.data.sensor_fit = 'HORIZONTAL'
    sky(SKY.get(name, .35)); return lamps(name) if lights else []
def lamps(name): return [soften(light(*l)) if name in SOFTBOXES else light(*l) for l in SETS[name][3]]
def sky(k): bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = k
def matrix(name): start(name, False); bpy.context.view_layer.update(); return np.array(bpy.context.scene.camera.matrix_world)
def meshes(): return [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
def floor():
    bpy.ops.mesh.primitive_plane_add(size=1); g = bpy.context.object; g.scale = (60, 60, 1); g.is_shadow_catcher = True; return g
def spare(o, lamp):
    """Keeps one lamp's light, and so the shadows it makes, off one thing."""
    c = bpy.data.collections.new('spared'); c.objects.link(o); lamp.light_linking.receiver_collection = c; c.collection_objects[0].light_linking.link_state = 'EXCLUDE'
ITEM = {'print': 'print', 'wrap': 'van', 'fly': 'flag', 'stand': 'stand', 'give': 'box'}      # whose words the sheet has in each set
def new_sheet(name, v1=S.V1, arch=False, to=None):
    m = S.material(ITEM[name], to and ITEM[to]); radius = S.notch(m) if arch else None; p = S.make('piece', m); S.set_art(p, S.V0, v1); return p, S.glow(m), radius
move = lambda M, p: p @ M[:3, :3].T + M[:3, 3]
def back_out(t): t = min(1, max(0, t)) - 1; return 1 + 2.1 * t ** 3 + 1.1 * t ** 2      # arrives, runs a touch past, sits down
def clip(t): return min(1, max(0, t))

# ---- where the sheet hangs in the air between two scenes
aloft = lambda: S.grid(-2.6 + S.A * S.VAN_W, -2.4 - .5 * S.I + .16 * np.sin(S.A * 6 + S.I * 2), (3.9 if WIDE else 8.2) + S.I * S.FLAG[3] + .1 * np.sin(S.A * 5 + 1))      # over the empty road, up out of the picture
to_pole = lambda: S.grid(S.FLAG[0] - .15 + S.A * S.FLAG[2] * .96, -1.3 + .3 * np.sin(S.A * 7 + S.I), S.FLAG[1] + .75 + S.I * S.FLAG[3] - .2 * S.A)
to_wall = lambda: S.wall(1.6) + np.array([.1, -1.7, .75])
on_box = lambda t: S.wrapping(t, S.box_surface(), -S.BOX[0] / 2, S.BOX[0] / 2, S.BOX_K)

def flight(name, a, b, pose_a, pose_b, art=(S.V1, S.V1), lit=0, speed=(0, 0), extra=None, says=None, **how):
    """From set a's camera to set b's, all in b's camera space. pose_a is a function of the time, for a sheet that is moving.
    Its words turn from a's to b's on the way, or are those of `says` from the start."""
    todo = seg(name)
    if not todo: return
    Ma, Mb = matrix(a), matrix(b); rig_b = start(b); rig_a = lamps(a); bpy.context.view_layer.update()
    across = Matrix((Mb @ np.linalg.inv(Ma)).tolist()); Ia, Ib = np.linalg.inv(Ma), np.linalg.inv(Mb); power = [[(l, l.data.energy) for l in r] for r in (rig_a, rig_b)]
    for l in rig_a: l.matrix_world = across @ l.matrix_world
    c = bpy.context.scene.camera.data; piece, glow, _ = new_sheet(says or a, arch=name == 'fall', to=None if says else b); also = extra(Ia) if extra else None
    for n, frame in todo:
        e = (n + 1) / (N[name] + 1); s = float(S.smooth(e)); u, v = SETS[a][2], SETS[b][2]
        c.lens, c.shift_x, c.shift_y = [u[i] + (v[i] - u[i]) * s for i in range(3)]
        for r, k in ((power[0], 1 - s), (power[1], s)):
            for l, w in r: l.data.energy = w * k
        sky(SKY.get(a, .35) * (1 - s) + SKY.get(b, .35) * s)
        S.set_art(piece, S.V0, art[0] + (art[1] - art[0]) * s); glow.default_value = lit * (1 - s)
        if not says: S.turn(piece[0].data.materials[0], clip((e - .15) / .65))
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
    if not want('van') and not seg('wrap') and not seg('drive'): return
    global van; import van
    start('wrap'); bpy.context.scene.render.use_persistent_data = True      # the van is heavy: loaded once, not for every frame
    it = van.build(H + 'art/van-livery.png'); body = meshes(); floor(); shoot('van')
    down = N['wrap'] - FINISH      # the frames in which the sheet comes down; after them the van is drawn whole
    if any(n < down for n, _ in seg('wrap')):
        for o in body: o.is_shadow_catcher = True
        piece, _, _ = new_sheet('wrap', arch=True)
        for n, frame in seg('wrap'):
            if n < down: S.set_pose(piece, S.wrapping(n / (down - 1), press=van.V.pressed)); shoot(frame)
        for o in body: o.is_shadow_catcher = False
        piece[0].hide_render = True
    for n, frame in seg('wrap'):      # smoothed on, the print runs on over the door
        if n >= down: it.livery.default_value = S.VAN_X1 + (1.55 - S.VAN_X1) * float(S.smooth((n - down) / (FINISH - 1))); shoot(frame)
    it.livery.default_value = 9; roll_out(it)

def rolled(n):
    """How far the van has gone by frame n of its drive, in metres: it pulls away gently and is still gathering speed."""
    t = max(0, n + 1) / N['drive']; return AWAY * t ** 1.3
def roll_out(it):
    """It drives off to the right. The picture is wider here: on some screens the page goes on past its right edge."""
    if not seg('drive'): return
    c = bpy.context.scene; view = c.camera.data; w = SIZE[0] + BEYOND; k = w / SIZE[0]; x = .5 - (.5 - view.shift_x) / k
    c.render.resolution_x = int(w * scale); view.lens /= k; view.shift_x, view.shift_y = x, view.shift_y / k
    c.render.use_motion_blur = True; c.render.motion_blur_shutter = .55
    for n in range(-1, N['drive'] + 1):      # only the wheels blur, so the picture is sharp wherever the scroll stops
        it.drive(rolled(n))
        for wheel in it.wheels: wheel.keyframe_insert('rotation_euler', index=1, frame=n + 10)
    for a in bpy.data.actions:
        for curve in (f for layer in a.layers for s in layer.strips for bag in s.channelbags for f in bag.fcurves):
            for key in curve.keyframe_points: key.interpolation = 'LINEAR'
    for n, frame in seg('drive'):
        t = (n + 1) / N['drive']; c.frame_set(n + 10); it.drive(rolled(n), .42 * math.sin(math.pi * min(1, t * 1.25)) ** 2); shoot(frame)      # its nose lifts a little as it pulls

def scene_fly():
    if not want('hills', 'flag') and not seg('catch') and not seg('wave'): return
    import flag
    if want('hills'): start('fly'); flag.hills(); floor(); shoot('hills')      # apart, because the page fades their ends out
    behind = start('fly')[2]; flag.build(kind); body = meshes(); spare(floor(), behind); shoot('flag')      # that lamp would throw the flag's shadow at our feet
    for o in body: o.is_shadow_catcher = True
    piece, _, _ = new_sheet('fly', 1.0); air = to_pole(); T = N['catch']; W = N['wave']
    for n, frame in seg('catch'):     # the pole's edge holds, the rest whips round into the wind
        S.set_pose(piece, S.sweep((n + 1) / T, air, S.flag((n + 1 - T) / W), S.A * np.ones_like(S.I), .55, (0, -.2, 0), 1, 0)); shoot(frame)
    for n, frame in seg('wave'): S.set_pose(piece, S.flag(n / W)); shoot(frame)

def scene_stand():
    if not want('hall', 'stand', 'shine') and not any(map(seg, ('build', 'lights', 'drop'))): return
    import booth
    rig = start('stand'); bpy.context.scene.render.use_persistent_data = True; parts, lamp, night = booth.build(); rig.append(booth.wall_washer()); lamp.default_value = 0; moving = [o for p in parts for o in p.objects]; fixed = [o for o in meshes() if o not in moving]; ground = floor()
    for o in moving: o.hide_render = True
    shoot('hall')
    for o in moving: o.hide_render = False
    shoot('stand'); piece, lit, _ = new_sheet('stand', 1.0); air = to_wall()
    if seg('build'):      # whole pictures, floor and wall and all, since the canopy's lamps come on over them
        homes = {o: o.matrix_world.copy() for o in moving}
        for n, frame in seg('build'):
            t = (n + 1) / N['build']; q = clip(t / .5)
            S.set_pose(piece, S.sweep(q, air, S.wall(.9 * (1 - q) ** 2), np.sin(np.pi * S.A) ** 1.5 * np.ones_like(S.I), .45, (0, 0, .1), 1, 0))
            for p in parts:
                there = p.moved(back_out((t - p.wait) / booth.TAKES) if t < 1 else 1)
                for o in p.objects: o.hide_render = t <= p.wait; o.matrix_world = there @ homes[o]
            shoot(frame)
        for o in moving: o.hide_render = False; o.matrix_world = homes[o]
    # from here only the sheet is drawn over the finished stand; whatever stands in front cuts it out
    props = fixed + moving
    def sheet_only(on):
        ground.hide_render = on; piece[0].hide_render = not on
        for o in props: o.is_holdout = on
    def lights_down():
        for l in rig: l.data.energy *= .05
        for x, y, z, aim, p, size, col in ((-3.4, -3, 3.6, (-1, 0, 1.4), 60, 1, (1, .18, .38)), (3.6, -2.4, 3.4, (1, 0, 1.2), 70, 1, (.73, .83, .25)), (0, 2.6, 4, (0, 0, 2), 60, 3, (.45, .6, 1))): light(x, y, z, *aim, p, size, col=col)
        for lit_part, strength in night: lit_part.default_value = strength
        lit.default_value = .55
        bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = .06
    S.set_pose(piece, S.wall()); a, b = f'{FIRST["lights"]:03d}', f'{FIRST["drop"] - 1:03d}'      # pack.py mixes the frames between these two
    sheet_only(True); shoot(a); lights_down(); shoot(b)
    if want('shine'): sheet_only(False); lamp.default_value = 1.5; piece[0].hide_render = True; shoot('shine'); sheet_only(True)
    for n, frame in seg('drop'):      # it is pulled off the lit screen by its top edge, out under the canopy and up past us
        S.set_pose(piece, drop_shape.leaving((n + 1) / N['drop'], kind, S.I, S.A)); shoot(frame)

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
flight('fly', 'wrap', 'fly', lambda e: aloft(), to_pole(), (1.0, 1.0), says='fly', speed=(1, 1), twist=-.2, dip=-.15)
scene_fly()
flight('go', 'fly', 'stand', lambda e: S.flag((N['wave'] and (e * (N['go'] + 1)) / N['wave'])), to_wall(), (1.0, 1.0), speed=(0, 1), dip=.2)
scene_stand()
flight('down', 'stand', 'give', lambda e: drop_shape.leaving(1, kind, S.I, S.A), on_box(0), (1.0, S.V1), lit=.55, speed=(1, 0), twist=.25, dip=.1)
scene_give()

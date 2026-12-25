"""Renders the home hero's layers as PNGs with clear backgrounds:
    blender -b --python 3d/hero/render.py -- <wide|tall> <out dir> [what] [scale]
Then 3d/hero/pack.py turns them into the web files. `what` picks frames and pictures (e.g. 0,12,40-52,van), for a look or to
share the work between processes; `scale` 1.5 makes the sharp versions of the pictures and of the frames the story rests on.

Pictures, one or two a scene: printer, parked (its carriage at rest), van (plain white), hills, flag (the pole
and the prints round it), hall (the stand's bare platform), stand, board (the LED board, dark, with the light of the sheet
on its floor), shine (the board lit), box, open. Frames 000...: the sheet and whatever moves with it (from
the end of the wrap to the end of the drive that is the whole van, and while the stand is set up the whole stand), in the order and number of src/data/hero-story.json."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
from mathutils import Matrix
import numpy as np, sheet as S
import board_shape, booth_shape, display_shape, drop_shape, gift_shape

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
    'shine': (*board_shape.CAMERA[kind],
              [(-5.5, -8, 6.5, 0, 0, 2, 260, 4), (6.5, -3.5, 5, 1.5, .5, 2, 130, 1.5, 4), (-5.5, 3.5, 5, -2, 1, 2.5, 150, 1.2, 4), (1, 5, 6.5, 0, 0, 3.5, 160, 6, 1)]),
    'give': (*gift_shape.CAMERA[kind],
             [(-3.3, -3.9, 4.4, .2, 0, .9, 285, 1.7), (4.6, -.4, 2.7, .3, 0, .9, 120, 1.2, 3), (-.4, 3, 4, 0, 0, 1, 105, 4, 1.4), (-1, -6, 1.4, 0, 0, .8, 12, 5, 2)]),
}

# the van's drive: metres it goes, until it is off the picture; pixels the picture goes on to the right for it (the same
# number as in src/data/hero-frames.ts); frames at the end of the wrap that show the whole van
AWAY, BEYOND, FINISH = 5.9 if WIDE else 6.4, 900, 9
SKY = {'wrap': .085, 'shine': .05, 'give': .17}      # how light it is all round; .35 elsewhere
BOARD_FOOT = 1 - board_shape.HEIGHT / board_shape.WIDTH      # the board is wider than the booth's screen, so it takes less of the artwork's height
GLOW, RISE = (.3, .5), .55      # how the sheet on the board glows, dark and lit from behind; how far it rises before it turns to the board
SOFTBOXES = {'wrap', 'shine'}     # the van's paint and the sheet on the dark board mirror their lights, so there they fade to their edges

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
ITEM = {'print': 'print', 'wrap': 'van', 'fly': 'flag', 'stand': 'stand', 'shine': 'board', 'give': 'box'}      # whose words the sheet has in each set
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

def flight(name, a, b, pose_a, pose_b, art=(S.V1, S.V1), foot=(S.V0, S.V0), lit=(0, 0), speed=(0, 0), extra=None, says=None, lands=False, **how):
    """From set a's camera to set b's, all in b's camera space. pose_a is a function of the time, for a sheet that is moving.
    Its words turn from a's to b's on the way, or are those of `says` from the start. `art` and `foot`: where the artwork on
    it ends, above and below; `lit`: how it glows; `lands`: its last frame is the pose it flies to."""
    todo = seg(name)
    if not todo: return
    Ma, Mb = matrix(a), matrix(b); rig_b = start(b); rig_a = lamps(a); bpy.context.view_layer.update()
    across = Matrix((Mb @ np.linalg.inv(Ma)).tolist()); Ia, Ib = np.linalg.inv(Ma), np.linalg.inv(Mb); power = [[(l, l.data.energy) for l in r] for r in (rig_a, rig_b)]
    for l in rig_a: l.matrix_world = across @ l.matrix_world
    c = bpy.context.scene.camera.data; piece, glow, _ = new_sheet(says or a, arch=name == 'fall', to=None if says else b); also = extra(Ia) if extra else None
    for n, frame in todo:
        e = (n + 1) / (N[name] + (not lands)); s = float(S.smooth(e)); between = lambda p: p[0] + (p[1] - p[0]) * s; u, v = SETS[a][2], SETS[b][2]
        c.lens, c.shift_x, c.shift_y = [u[i] + (v[i] - u[i]) * s for i in range(3)]
        for r, k in ((power[0], 1 - s), (power[1], s)):
            for l, w in r: l.data.energy = w * k
        sky(SKY.get(a, .35) * (1 - s) + SKY.get(b, .35) * s)
        S.set_art(piece, between(foot), between(art)); glow.default_value = between(lit)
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
    if not want('hall', 'stand') and not seg('build') and not seg('peel'): return
    import booth
    start('stand'); bpy.context.scene.render.use_persistent_data = True; parts = booth.build(); booth.wall_washer(); moving = [o for p in parts for o in p.objects]; fixed = [o for o in meshes() if o not in moving]; ground = floor()
    for o in moving: o.hide_render = True
    shoot('hall')
    for o in moving: o.hide_render = False
    shoot('stand'); piece, _, _ = new_sheet('stand', 1.0); air = to_wall()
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
    ground.hide_render = True
    for o in fixed + moving: o.is_holdout = True
    for n, frame in seg('peel'):      # at rest, then pulled off by its top edge, out under the canopy
        S.set_pose(piece, drop_shape.leaving(drop_shape.clear(kind) * n / (N['peel'] - 1), kind, S.I, S.A)); shoot(frame)

def on_its_way(e):
    """The sheet that has left the booth flies on, slower and slower: from here the board draws it in."""
    t = drop_shape.clear(kind); return drop_shape.leaving(t + RISE * (1 - t) * (1 - (1 - e) ** 3), kind, S.I, S.A)

def scene_shine():
    if not want('board', 'shine') and not seg('drop'): return
    import board
    rig = start('shine'); screen, halo, ground = board.build(kind); things = meshes()
    for l in rig: spare(ground, l)      # only the screen lights the floor
    piece, glow, _ = new_sheet('shine', 1.0); S.set_art(piece, BOARD_FOOT, 1.0)
    S.set_pose(piece, board_shape.on_board(.02 + .96 * S.I, .02 + .96 * S.A)); glow.default_value = GLOW[0]; piece[0].visible_camera = piece[0].visible_shadow = False; halo.hide_render = True; screen.default_value = 0; shoot('board')
    piece[0].hide_render = True; halo.hide_render = False; screen.default_value = 1; shoot('shine')
    for o in things: o.hide_render = True
    piece[0].hide_render = False; piece[0].visible_camera = piece[0].visible_shadow = True
    for n, frame in seg('drop'):      # pulled off the screen as it comes on, and up past us
        t = (n + 1) / N['drop']; glow.default_value = GLOW[0] + (GLOW[1] - GLOW[0]) * clip(t * 4); S.set_pose(piece, board_shape.leaving(t, kind, S.I, S.A)); shoot(frame)

def scene_give():
    if not want('box', 'open') and not any(map(seg, ('box', 'open'))): return
    import gifts
    start('give'); body = gifts.body(); lid = gifts.lid(); floor(); shoot('box')
    for o in lid: o.hide_render = True
    shoot('open')
    for o in lid: o.hide_render = False
    for o in body + lid: o.is_shadow_catcher = True
    piece, _, _ = new_sheet('give')
    for n, frame in seg('box'): S.set_pose(piece, on_box(n / (N['box'] - 1))); shoot(frame)
    if not seg('open'): return
    for o in lid: o.is_shadow_catcher = False
    bpy.context.scene.render.use_persistent_data = True; top = cut_sheet(piece, gift_shape.OPEN); homes = {o: o.matrix_world.copy() for o in lid}; inside = gifts.Gifts(kind)
    for n, frame in seg('open'):
        t = (n + 1) / N['open']; m = gifts.lid_matrix(t, kind); top[0].matrix_world = m
        for o in lid: o.matrix_world = m @ homes[o]
        inside.at(t); shoot(frame)

def cut_sheet(piece, z):
    """Cuts the sheet that wraps the box where the lid begins, at the height z. Returns the upper part, which goes with the lid."""
    P = on_box(1); r = int(np.argmax(P[:, 0, 2] > z)); at = lambda i: P[np.clip(i, 0, S.ROWS)]; v = lambda i: S.V0 + (S.V1 - S.V0) * i / S.ROWS
    part = lambda a, b: np.stack([at(int(q // 1)) * (1 - q % 1) + at(int(q // 1) + 1) * (q % 1) for q in np.linspace(a, b, S.ROWS + 1)])
    S.set_pose(piece, part(0, r)); S.set_art(piece, S.V0, v(r)); top = S.make('top', piece[0].data.materials[0]); S.set_pose(top, part(r, S.ROWS)); S.set_art(top, v(r), S.V1); return top

os.makedirs(out, exist_ok=True)
scene_print()
flight('fall', 'print', 'wrap', lambda e: S.hanging(0, S.PRINT_L, 1), S.wrapping(0), extra=old_print)
scene_wrap()
flight('fly', 'wrap', 'fly', lambda e: aloft(), to_pole(), (1.0, 1.0), says='fly', speed=(1, 1), twist=-.2, dip=-.15)
scene_fly()
flight('go', 'fly', 'stand', lambda e: S.flag((N['wave'] and (e * (N['go'] + 1)) / N['wave'])), to_wall(), (1.0, 1.0), speed=(0, 1), dip=.2)
scene_stand()
flight('raise', 'stand', 'shine', on_its_way, board_shape.on_board(S.I, S.A), (1.0, 1.0), foot=(S.V0, BOARD_FOOT), lit=(0, GLOW[0]), lands=True, dip=-.1)
scene_shine()
flight('down', 'shine', 'give', lambda e: board_shape.leaving(1, kind, S.I, S.A), on_box(0), (1.0, S.V1), foot=(BOARD_FOOT, S.V0), lit=(GLOW[1], 0), speed=(1, 0), twist=.25, dip=.1)
scene_give()

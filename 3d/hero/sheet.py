"""The lime sheet that links the hero's scenes: one mesh, posed for each frame. Row 0 is its bottom edge.

It hangs from the printer (hanging), settles on the van (wrapping), flies as a flag (flag), pulls tight into the stand's
wall (wall) and wraps the gift box (wrapping again). Between scenes it falls (falling) in camera space, so the cut from one
scene's camera to the next is seamless."""
from studio import *
import numpy as np
import van_shape as V
from sheet_size import FLAG, FLAG_DROOP, V0, V1, VAN_W, VAN_X0, VAN_X1, VAN_Z0, WALL

ROWS, COLS = 360, 180
PRINT_W = 1.95                       # its width on the printer, metres
PRINT_L, VAN_L = (V1 - V0) * PRINT_W, (V1 - V0) * VAN_W
A = np.linspace(0, 1, COLS + 1)
smooth = lambda x: (lambda c: c * c * (3 - 2 * c))(np.clip(x, 0, 1))

def material(item, to=None):
    """The printed sheet, with what it says on one item. With `to` its words can turn into another item's (see turn)."""
    m = img('art', f'{H}art/{item}.png', .42, coat=.12, back='#f2f3ee'); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    if to: _turning(nt, f'{H}art/{to}.png')
    nt.links.new(b.inputs['Base Color'].links[0].from_socket, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0
    return m
CELL = 101.2 / 2200                   # the size of a block in the artwork's corner, of its width
def _turning(nt, path):
    """One artwork gives way to the other block by block, on the grid of the blocks in its corner."""
    N = nt.nodes.new; join = nt.links.new; t = next(n for n in nt.nodes if n.type == 'TEX_IMAGE'); u = N('ShaderNodeTexImage'); u.image = bpy.data.images.load(path)
    after = t.outputs[0].links[0].to_socket; mix = N('ShaderNodeMix'); mix.data_type = 'RGBA'; join(t.outputs[0], mix.inputs[6]); join(u.outputs[0], mix.inputs[7]); join(mix.outputs[2], after)
    uv = N('ShaderNodeUVMap'); at = N('ShaderNodeVectorMath'); at.operation = 'MULTIPLY_ADD'; at.inputs[1].default_value = (1 / CELL, 1 / CELL, 0)
    at.inputs[2].default_value = (-1608 / 101.2, (22.8 - 2200) / 101.2, 0); fl = N('ShaderNodeVectorMath'); fl.operation = 'FLOOR'
    dice = N('ShaderNodeTexWhiteNoise'); dice.noise_dimensions = '2D'; lt = N('ShaderNodeMath'); lt.name = 'turn'; lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = 0
    join(uv.outputs[0], at.inputs[0]); join(at.outputs[0], fl.inputs[0]); join(fl.outputs[0], dice.inputs['Vector']); join(dice.outputs['Value'], lt.inputs[0]); join(lt.outputs[0], mix.inputs[0])
def turn(m, t): m.node_tree.nodes['turn'].inputs[1].default_value = float(t) * 1.01      # 0: the first item's words, 1: the next one's
def glow(m): return m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']     # lit from behind, on the stand

NOTCH = V.ARCH_R + .012
def notch(m):
    """Cuts the wheel arch out of the sheet: clear inside a circle measured on the artwork. Returns the radius' socket: in
    the air on to the flagpole the sheet heals."""
    nt = m.node_tree; N = nt.nodes.new; uv = N('ShaderNodeUVMap'); sc = N('ShaderNodeVectorMath'); sc.operation = 'MULTIPLY_ADD'
    sc.inputs[1].default_value = (VAN_W, VAN_W, 0); sc.inputs[2].default_value = (-(V.WHEELS[0] - VAN_X0), -V0 * VAN_W + VAN_Z0 - V.WHEEL_R, 0)
    ln = N('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; gt = N('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = NOTCH
    nt.links.new(uv.outputs[0], sc.inputs[0]); nt.links.new(sc.outputs[0], ln.inputs[0]); nt.links.new(ln.outputs['Value'], gt.inputs[0])
    nt.links.new(gt.outputs[0], nt.nodes['Principled BSDF'].inputs['Alpha']); return gt.inputs[1]

def make(name, m):
    """A flat grid; set_pose and set_art move it and slide its artwork."""
    o = strip(name, [(0, i) for i in range(ROWS + 1)], 0, 1, m, nx=COLS); o.data.flip_normals()     # built bottom up, so turned to show its printed face
    k = np.empty(len(o.data.loops), int); o.data.loops.foreach_get('vertex_index', k)
    return o, k

def set_pose(sheet, p): sheet[0].data.vertices.foreach_set('co', p.reshape(-1).astype('f')); sheet[0].data.update()
def set_art(sheet, v_bottom, v_top):
    o, k = sheet; i, j = np.divmod(k, COLS + 1)
    o.data.uv_layers[0].data.foreach_set('uv', np.stack([j / COLS, v_bottom + (v_top - v_bottom) * i / ROWS], 1).reshape(-1).astype('f'))

def resample(p, s):
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    return np.stack([np.interp(s, d, p[:, 0]), np.interp(s, d, p[:, 1])], 1)

def spread(yz, x0, x1, dy=0, dz=0):
    """A (y, z) profile pulled across the width, with a ripple on top."""
    n = len(yz); return np.stack([np.broadcast_to(x0 + (x1 - x0) * A, (n, COLS + 1)), yz[:, :1] + dy, yz[:, 1:] + dz], 2)

def _hang():
    c = np.array([(-.12, 1.105), (-.30, 1.10), (-.41, 1.03), (-.46, .88), (-.50, .68), (-.58, .46), (-.74, .24), (-.92, .02), (-1.0, -.22), (-.98, -.5),
                  (-.9, -.8), (-.86, -1.1), (-.9, -1.4), (-.97, -1.7), (-.98, -2.0), (-.94, -2.3), (-.9, -2.6), (-.9, -2.9), (-.92, -3.2)])
    q = np.vstack([2 * c[0] - c[1], c, 2 * c[-1] - c[-2]]); o = []
    for k in range(len(c) - 1):
        a, b, d, e = q[k:k + 4]; t = np.linspace(0, 1, 40, endpoint=False)[:, None]
        o.append(.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t ** 2 + (3 * b - a - 3 * d + e) * t ** 3))
    return np.vstack(o)
HANG = _hang()

def hanging(top, bottom, t=0):
    """The stretch from `top` to `bottom` metres along the path out of the printer, breathing a little with t."""
    s = np.linspace(bottom, top, ROWS + 1); a = np.clip(s / 2.6, 0, 1)[:, None]
    return spread(resample(HANG, s), -PRINT_W / 2, PRINT_W / 2, -.02 * np.sin(A * 7 + a * 3 + t * 5) * a, .012 * np.sin(A * 9 + 1 + t * 4) * np.maximum(0, a - .5))

def _surface():
    line = V.section(-1.1, VAN_Z0, .009, pressings=False); return np.vstack([line, [[1.6, line[-1, 1]]]])
SURF = _surface()

def wrapping(t, surf=SURF, x0=VAN_X0, x1=VAN_X1, k=1, full=1.0, press=None):
    """t 0: hanging in the air above the side; 1: smoothed up the side and over the top. The van's by default; for another
    body give its profile and k, its size against the van's. `full`: how much of the artwork's height is there. `press`
    says how far a place on the side stands proud: where the sheet has been smoothed down it takes that shape too."""
    L = VAN_L * full; u = np.linspace(0, L, ROWS + 1); du = u[1]
    on = resample(surf / k, u); d = np.gradient(on, du, axis=0); ths = np.arctan2(d[:, 0], d[:, 1])   # 0 is up, pi/2 is across the roof
    c = L * float(smooth((t - .16) / .84)); i = min(int(round(c / du)), ROWS); f = np.maximum(0, u - c)
    peel = .95 * min(1, (L - c) / .8); rest = .08 + (ths[i] - .08) * float(smooth((c - 1.4) / 1.4))
    m = smooth((f - .3) / .8); th = (ths[i] - peel * smooth(f / .3)) * (1 - m) + rest * m; th = np.where(u <= c, ths, th)
    y = np.interp(c, u, on[:, 0]); z = np.interp(c, u, on[:, 1]); out = on.copy()
    step = np.cumsum(np.stack([np.sin(th), np.cos(th)], 1)[i:] * du, 0); out[i:] = np.array([y, z]) + step - step[0]
    lift = 1 - float(smooth(t / .24)); g = smooth(f / .9)[:, None]
    out = out + np.array([-.6, 1.0]) * lift
    if press is not None:
        down = smooth((c - u) / .16)[:, None] * (1 - lift); x = x0 + (x1 - x0) * A
        out = np.broadcast_to(out[:, None], (ROWS + 1, COLS + 1, 2)).copy(); out[..., 0] -= down * press(x[None], out[..., 1])
        return np.stack([np.broadcast_to(x, out.shape[:2]), out[..., 0] + g * .08 * np.sin(A * 5 + f[:, None] * 2 + t * 6), out[..., 1] + g * .03 * np.sin(A * 6 + t * 5)], 2)
    return spread(out * k, x0, x1, k * g * .08 * np.sin(A * 5 + f[:, None] * 2 + t * 6), k * g * .03 * np.sin(A * 6 + t * 5))

I = np.linspace(0, 1, ROWS + 1)[:, None]
grid = lambda x, y, z: np.stack(np.broadcast_arrays(x + 0 * I * A, y + 0 * I * A, z + 0 * I * A), 2)

def ease(e, m0, m1):
    """0 to 1 with a given speed at each end, so one flight runs into the next without a stop."""
    return (e ** 3 - 2 * e ** 2 + e) * m0 + (3 * e ** 2 - 2 * e ** 3) + (e ** 3 - e ** 2) * m1

def sweep(t, a, b, delay, spread_=.55, bump=(0, 0, 0), start=0, end=0):
    """From pose a to pose b, not all at once: a point with delay 1 follows the one with delay 0 by `spread_` of the time."""
    q = np.clip((t - delay * spread_) / (1 - spread_), 0, 1); g = ease(q, start, end)[..., None]
    return a + (b - a) * g + np.array(bump) * np.sin(np.pi * q)[..., None]

def flag(phase, wind=1):
    x0, z0, w, h = FLAG; p = 2 * np.pi * phase; q = A ** .85
    y = wind * q * (.20 * np.sin(A * 7.4 - p + I * .9) + .07 * np.sin(A * 14.2 - 2 * p + I * 1.7))
    return grid(x0 + A * w * .95 + .02 * q * np.sin(A * 14.8 - 2 * p), y - .12 * A, z0 + I * h - (FLAG_DROOP - .04) * A ** 1.6 + .035 * q * np.sin(A * 6 - p + 1))

def wall(slack=0):
    x, y, z, w, h = WALL; belly = np.sin(np.pi * A) * np.sin(np.pi * I)
    return grid(x + A * w, y - slack * (.34 * belly + .06 * np.sin(A * 9 + I * 4) * (1 - I)), z + I * h)

BOX = (1.5, .9, .82)                  # the gift box: width, height with its lid, depth
BOX_K = BOX[0] / VAN_W
def box_surface():
    w, h, d = BOX; r = .035; t = np.linspace(0, np.pi / 2, 12)[1:]; y = -d / 2 - .008
    side = np.stack([np.full(40, y), np.linspace(.004, h + .008 - r, 40)], 1)
    return np.vstack([side, np.stack([y + r * (1 - np.cos(t)), h + .008 - r + r * np.sin(t)], 1), [[d / 2 + .6, h + .008]]])

def falling(e, a, b, speed=(0, 0), twist=.22, dip=.35, flap=.22):
    """From pose a to pose b, both in camera space: a swoop with a slow twist and a flutter along the sheet."""
    s = float(ease(e, *speed)); hump = np.sin(np.pi * e); p = a + (b - a) * s
    c = p.mean((0, 1)); r = twist * np.sin(2 * np.pi * e); R = np.array([[np.cos(r), np.sin(r), 0], [-np.sin(r), np.cos(r), 0], [0, 0, 1]])
    i = np.linspace(0, 1, ROWS + 1)[:, None]
    flutter = hump * (flap * np.sin(i * 7 - e * 9 + A * 1.6))
    p = (p - c) @ R + c + np.array([0, -dip * hump, 0]); p[..., 2] += flutter; p[..., 0] += .25 * flutter
    return p

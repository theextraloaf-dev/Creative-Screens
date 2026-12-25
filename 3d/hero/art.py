"""Draws the artwork that goes on the hero's sheet, one per item, the whole van's livery, the prints round the flagpole
(art_display.py), those on the exhibition booth (art_booth.py) and on the gifts (art_gifts.py), the picture on the LED board
(art_board.py) and the one on the booth's own screen and laptop:
    python 3d/hero/art.py <a Chrome or Edge exe> [only this one ...]
Writes 3d/hero/art/<item>.png, van-livery.png, those of art_display.py, art_booth.py, art_board.py and art_gifts.py, and led.png. To change what an item says, change WORDS, run this, then render.py and pack.py."""
import sys, os, subprocess, tempfile, pathlib
import van_shape as V
import art_board, art_booth, art_display, art_gifts
from brand import FONT, HERE as here, LOGO, blocks
from sheet_size import V0, VAN_W, VAN_X0, VAN_Z0

# item: (lines, letter size, top of the first line). The artwork is 2200 square; its blocks end at 327
WORDS = {
    'print': (['FRESH'], 690, 450), 'van': (["LET'S", 'GO'], 530, 250), 'flag': (['HELLO'], 690, 450),
    'stand': (['MEET', 'US'], 530, 290), 'board': (['LOOK', 'UP'], 530, 290), 'box': (['FOR', 'YOU'], 450, 402),
}
CAP, GAP = .70, .13        # the height of a capital, and the space between lines, against the letter size

def words(item: str) -> str:
    lines, size, top = WORDS[item]
    return ''.join(f'<text x="110" y="{top + size * (CAP + i * (CAP + GAP)):.0f}" font-size="{size}" letter-spacing="{-.045 * size:.0f}">{w}</text>' for i, w in enumerate(lines))

def sheet(item):
    return f'''<style>@import url("{FONT}");*{{margin:0}}body{{background:#bbd440}}text{{font-family:'Space Grotesk Variable';font-weight:700;fill:#0b0f17}}</style>
<svg style="display:block" width="2200" height="2200"><path d="M0 1330H1500L2200 980V2200H0Z" fill="#0b0f17"/><path d="M0 1240H1480L2200 880V940L1494 1296H0Z" fill="#fff"/>
{blocks(1608, 22.8, 101.2)}{words(item)}
<image href="{LOGO}" x="130" y="1560" width="1500" style="filter:brightness(0) invert(1)"/></svg>'''

def livery(per_m: int = 1000) -> tuple[str, int, int]:
    """The finished wrap, on the van's side map (van_shape.py): the sheet's artwork where the sheet lies, run on to the back
    corner and forward over the door, where a dark slash ends it. The nose stays in its own paint."""
    x0, y0, w, h = V.SIDE; k = VAN_W / 2200; u = lambda z: float(V.u_of(z)); top = u(VAN_Z0) + (1 - V0) * VAN_W
    px = lambda x, z: f'{(x - VAN_X0) / k:.1f} {(top - u(z)) / k:.1f}'       # a place seen from the side, in the artwork's own units
    shape = lambda *p: 'M' + 'L'.join(px(*q) for q in p) + 'Z'; back, belt = -2.7, 1.2235
    slash = [(.765, .25), (1.350, belt)]; lean = lambda d: [(x + d, z) for x, z in slash]; band = lambda a, b: shape(*lean(a), *reversed(lean(b)))
    return f'''<style>@import url("{FONT}");*{{margin:0}}text{{font-family:'Space Grotesk Variable';font-weight:700;fill:#0b0f17}}</style>
<svg style="display:block" width="{w * per_m:.0f}" height="{h * per_m:.0f}"><g transform="translate({(VAN_X0 - x0) * per_m:.2f} {(y0 + h - top) * per_m:.2f}) scale({k * per_m:.5f})">
<defs><clipPath id="slash"><path d="{shape((back, .2), slash[0], slash[1], (back, belt))}"/></clipPath></defs>
<path fill="#bbd440" d="{shape((back, .2), (.6, .2), (1.1, 1.0), (1.2, belt), (1.305, belt), (1.302, 1.25), (.795, 1.815), (.70, 1.90), (.62, 2.012), (back, 2.012))}"/>
<g clip-path="url(#slash)"><path d="M-900 1330H1500L3600 280V3000H-900Z" fill="#0b0f17"/><path d="M-900 1240H1480L3600 180V240L1494 1296H-900Z" fill="#fff"/></g>
<path fill="#bbd440" d="{band(.030, .075)}"/><path fill="#0b0f17" d="{band(.105, .125)}"/>
{blocks(1608, 22.8, 101.2)}{words('van')}<image href="{LOGO}" x="{(.255 - VAN_X0) / k:.0f}" y="{(top - u(.800)) / k:.0f}" width="{.72 / k:.0f}" style="filter:brightness(0) invert(1)"/></g></svg>''', round(w * per_m), round(h * per_m)

LED = f'''<style>@import url("{FONT}");*{{margin:0}}body{{background:#04060b;overflow:hidden}}canvas{{display:block}}div{{position:absolute;inset:0;font:700 600px/1080px 'Space Grotesk Variable';letter-spacing:-.05em;text-align:center;color:#fff}}</style>
<canvas id=c width=1920 height=1080></canvas><div>WOW</div><script>
const x=c.getContext('2d'),g=x.createLinearGradient(0,0,1920,1080);g.addColorStop(0,'#10245a');g.addColorStop(.5,'#0b3f45');g.addColorStop(1,'#4a0f38');x.fillStyle=g;x.fillRect(0,0,1920,1080);x.globalCompositeOperation='lighter';
['#bbd440','#19c29b','#ff2d62','#2b7bff'].forEach((col,k)=>{{for(let i=0;i<150;i++){{x.beginPath();for(let u=0;u<=1920;u+=12){{const t=u/1920,y=540+(k-1.5)*95+Math.sin(t*5+k*1.4+i*.011)*(210+i*1.1)*Math.sin(t*2.4+k*.6+.4)+(i-75)*1.6*Math.cos(t*3+k);u?x.lineTo(u,y):x.moveTo(u,y)}}x.strokeStyle=col;x.globalAlpha=.10;x.lineWidth=5;x.stroke()}}}})</script>'''

def shoot(html, out, w, h):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        page = pathlib.Path(d) / 'p.html'; page.write_text('<!doctype html><meta charset=utf-8>' + html, encoding='utf-8')
        subprocess.run([sys.argv[1], '--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', f'--user-data-dir={d}/u',
                        f'--window-size={w},{h}', '--default-background-color=00000000', '--virtual-time-budget=4000', f'--screenshot={out}', page.as_uri()], check=True, capture_output=True)

(here / 'art').mkdir(exist_ok=True); only = set(sys.argv[2:])
todo = {item: (sheet(item), 2200, 2200) for item in WORDS} | {'van-livery': livery()} | {name: draw() for name, draw in (art_display.PIECES | art_booth.PIECES | art_board.PIECES | art_gifts.PIECES).items()}
if only - set(todo) - {'led'}: sys.exit(f'nothing is called {sorted(only - set(todo))}; there is {", ".join([*todo, "led"])}')
for name, (html, w, h) in todo.items():
    if not only or name in only: shoot(html, here / 'art' / f'{name}.png', w, h)
if not only or 'led' in only: shoot(LED, here / 'led.png', 1920, 1080)

"""Draws the artwork that goes on the hero's sheet, one per item, and the picture on the LED screen:
    python 3d/hero/art.py <a Chrome or Edge exe>
Writes 3d/hero/art/<item>.png and led.png. To change what an item says, change WORDS, run this, then render.py and pack.py."""
import sys, os, subprocess, tempfile, pathlib
here = pathlib.Path(__file__).resolve().parent; root = here.parent.parent
FONT = (root / 'node_modules/@fontsource-variable/space-grotesk/wght.css').as_uri(); LOGO = (root / 'public/img/logo-wordmark.svg').as_uri()

# item: (lines, letter size, top of the first line). The artwork is 2200 square; its blocks end at 327
WORDS = {
    'print': (['FRESH'], 690, 450), 'van': (["LET'S", 'GO'], 530, 250), 'flag': (['HELLO'], 690, 450),
    'stand': (['MEET', 'US'], 530, 290), 'box': (['FOR', 'YOU'], 450, 402),
}
CAP, GAP = .70, .13        # the height of a capital, and the space between lines, against the letter size
BLOCKS = [(0, 0), (2, 0), (4, 0), (1, 1), (3, 1), (0, 2), (2, 2)]; PINK = [(1, 0), (3, 2)]

def block(cell, col): return f'<rect x="{1608 + 101.2 * cell[0]:.1f}" y="{22.8 + 101.2 * cell[1]:.1f}" width="101.4" height="101.4" fill="{col}"/>'

def sheet(item):
    lines, size, top = WORDS[item]
    text = ''.join(f'<text x="110" y="{top + size * (CAP + i * (CAP + GAP)):.0f}" font-size="{size}" letter-spacing="{-.045 * size:.0f}">{w}</text>' for i, w in enumerate(lines))
    return f'''<style>@import url("{FONT}");*{{margin:0}}body{{background:#bbd440}}text{{font-family:'Space Grotesk Variable';font-weight:700;fill:#0b0f17}}</style>
<svg style="display:block" width="2200" height="2200"><path d="M0 1330H1500L2200 980V2200H0Z" fill="#0b0f17"/><path d="M0 1240H1480L2200 880V940L1494 1296H0Z" fill="#fff"/>
{''.join(block(c, '#0b0f17') for c in BLOCKS)}{''.join(block(c, '#ff2d62') for c in PINK)}{text}
<image href="{LOGO}" x="130" y="1560" width="1500" style="filter:brightness(0) invert(1)"/></svg>'''

LED = f'''<style>@import url("{FONT}");*{{margin:0}}body{{background:#04060b;overflow:hidden}}canvas{{display:block}}div{{position:absolute;inset:0;font:700 600px/1080px 'Space Grotesk Variable';letter-spacing:-.05em;text-align:center;color:#fff}}</style>
<canvas id=c width=1920 height=1080></canvas><div>WOW</div><script>
const x=c.getContext('2d'),g=x.createLinearGradient(0,0,1920,1080);g.addColorStop(0,'#10245a');g.addColorStop(.5,'#0b3f45');g.addColorStop(1,'#4a0f38');x.fillStyle=g;x.fillRect(0,0,1920,1080);x.globalCompositeOperation='lighter';
['#bbd440','#19c29b','#ff2d62','#2b7bff'].forEach((col,k)=>{{for(let i=0;i<150;i++){{x.beginPath();for(let u=0;u<=1920;u+=12){{const t=u/1920,y=540+(k-1.5)*95+Math.sin(t*5+k*1.4+i*.011)*(210+i*1.1)*Math.sin(t*2.4+k*.6+.4)+(i-75)*1.6*Math.cos(t*3+k);u?x.lineTo(u,y):x.moveTo(u,y)}}x.strokeStyle=col;x.globalAlpha=.10;x.lineWidth=5;x.stroke()}}}})</script>'''

def shoot(html, out, w, h):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        page = pathlib.Path(d) / 'p.html'; page.write_text('<!doctype html><meta charset=utf-8>' + html, encoding='utf-8')
        subprocess.run([sys.argv[1], '--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', f'--user-data-dir={d}/u',
                        f'--window-size={w},{h}', '--virtual-time-budget=4000', f'--screenshot={out}', page.as_uri()], check=True, capture_output=True)

(here / 'art').mkdir(exist_ok=True)
for item in WORDS: shoot(sheet(item), here / 'art' / f'{item}.png', 2200, 2200)
shoot(LED, here / 'led.png', 1920, 1080)

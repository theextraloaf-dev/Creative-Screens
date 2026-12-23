"""Packs the PNGs from render.py into the web files:
    python 3d/hero/pack.py <frames and stills dir> <1.5x stills dir> <wide|tall>
Writes public/hero/<kind>/: the sheet's numbered frames, cropped to what is on them (where each belongs goes into
src/data/hero-crops.json); the still pictures in two sizes (name.webp, name-sharp.webp); and rest-NNN, the frames the story
rests on, uncropped and in both sizes. The frames are AVIF, which keeps their soft shadows smooth at a third of the size;
the stills are WebP, which every browser reads. The frames of the lights going down are mixed here
from the first and last of them, so they fade exactly as the page fades the stand behind them."""
import sys, os, json, glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

src, sharp, kind = sys.argv[1:4]; here = os.path.dirname(os.path.abspath(__file__)); data = os.path.join(here, '..', '..', 'src', 'data')
out = os.path.join(here, '..', '..', 'public', 'hero', kind); os.makedirs(out, exist_ok=True)
story = json.load(open(os.path.join(data, 'hero-story.json'))); total = sum(story.values()); first = {}; k = 0
for name, n in story.items(): first[name] = k; k += n
SIZE = (1920, 1080) if kind == 'wide' else (1120, 1820)

def load(n):
    a, b = first['lights'], first['drop'] - 1
    if not a < n < b: return Image.open(f'{src}/{n:03d}.png').convert('RGBA')
    p, q = (Image.open(f'{src}/{i:03d}.png').convert('RGBA').convert('RGBa') for i in (a, b))      # mixed with their alpha worked in
    return Image.blend(p, q, (n - a) / (b - a)).convert('RGBA')

def save(im, name, q): im.save(os.path.join(out, name + '.webp'), quality=q, alpha_quality=100, method=6)

def frame(n):
    im = load(n); box = im.getchannel('A').point(lambda a: 255 * (a > 1)).getbbox() or (0, 0, 2, 2)
    x, y = box[0] // 2 * 2, box[1] // 2 * 2; w, h = min(SIZE[0], box[2] + 1) - x, min(SIZE[1], box[3] + 1) - y
    im.crop((x, y, x + w, y + h)).save(os.path.join(out, f'{n:03d}.avif'), quality=60, speed=3, max_threads=2); return [x, y, w, h]

def still(f):
    name = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); name = f'rest-{name}' if name.isdigit() else name
    save(im, name + '-sharp', 72); save(im.resize(SIZE, Image.LANCZOS), name, 80)

for f in glob.glob(os.path.join(out, '*.*')): os.remove(f)
with ThreadPoolExecutor(12) as ex: crops = list(ex.map(frame, range(total))); list(ex.map(still, glob.glob(f'{sharp}/*.png')))
path = os.path.join(data, 'hero-crops.json'); all_ = json.load(open(path)) if os.path.exists(path) else {}
all_[kind] = crops; open(path, 'w', newline='\n').write('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v, separators=(",", ":"))}' for k, v in sorted(all_.items())) + '\n}\n')
size = lambda fs: round(sum(os.path.getsize(os.path.join(out, f)) for f in fs) / 1e6, 2); names = os.listdir(out)
print(kind, 'frames', size([f for f in names if f[0].isdigit()]), 'MB; stills', size([f for f in names if not f[0].isdigit() and '-sharp' not in f]), 'MB; sharp', size([f for f in names if '-sharp' in f]), 'MB')

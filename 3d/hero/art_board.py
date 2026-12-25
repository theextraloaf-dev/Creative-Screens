"""The picture on the LED board of hero scene 5: bands of the brand's colours flowing across it, drawn point by point.
art.py draws it into 3d/hero/art/. No words: the board shows what a screen looks like, and promises nothing."""

import json

from board_shape import HEIGHT, WIDTH
from brand import LIME

SIZE = (2400, round(2400 * HEIGHT / WIDTH))
# where each colour begins, along the way the bands follow each other, and how soft its edge is
BANDS = (
    (-9.0, "#2a49ff", 0.05), (0.075, "#8a4dff", 0.030), (0.135, "#2453ff", 0.030), (0.200, "#13b7c4", 0.040), (0.285, "#ff2d86", 0.014),
    (0.318, "#0fcf68", 0.020), (0.420, "#8fe04a", 0.045), (0.480, LIME, 0.060), (0.610, "#5fdc55", 0.050), (0.660, "#cfe04a", 0.050),
    (0.760, "#ff74c0", 0.020), (0.800, "#ff1fa0", 0.030), (0.950, "#8a4dff", 0.022), (0.985, "#1f5bff", 0.030), (1.180, "#ff2d86", 0.012),
    (1.235, "#1a4dff", 0.014), (1.330, "#ff1fa0", 0.012), (1.390, "#17b4e0", 0.022), (1.480, "#1f5bff", 0.060),
)

DRAW = """const x=c.getContext('2d'),W=c.width,H=c.height,I=x.createImageData(W,H),P=I.data,R=%s,
soft=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)};let n=0;
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W,v=j/W,
t=1.42*u-.95*v+.33+.105*Math.sin(5.2*v+1.6*u+.4)+.055*Math.sin(9.1*v-4.2*u+1.9)+.030*Math.sin(15*v+6*u)-.10*Math.sin(3.1*u+.5);
let p=R[0][1];for(let k=1;k<R.length;k++){const[a,q,e]=R[k],s=soft(a-e,a+e,t);if(s>0)p=[0,1,2].map(m=>p[m]+(q[m]-p[m])*s)}
const g=1+.10*Math.sin(t*38+2*u);for(let m=0;m<3;m++)P[n++]=Math.min(255,p[m]*g);P[n++]=255}
x.putImageData(I,0,0)"""


def _rgb(colour: str) -> list[int]:
    return [int(colour[i : i + 2], 16) for i in (1, 3, 5)]


def screen() -> tuple[str, int, int]:
    w, h = SIZE
    bands = json.dumps([(at, _rgb(colour), edge) for at, colour, edge in BANDS])
    return f"<style>*{{margin:0}}canvas{{display:block}}</style><canvas id=c width={w} height={h}></canvas><script>{DRAW % bands}</script>", w, h


PIECES = {"led-board": screen}

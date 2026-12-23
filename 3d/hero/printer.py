"""The large-format printer of hero scene 1. build() makes it and returns the carriage parts, which slide along x."""
from studio import *
import math

def build():
    W=mat('white','#eceef0',.38,coat=.25,bump=.03); D=mat('dark','#12161f',.42,coat=.2); G=mat('grey','#8d949c',.32,metal=.9); L=mat('lime','#bbd440',.4,coat=.3); R=mat('rub','#0a0c10',.7)
    Gl=mat('glass','#1a212b',.05,coat=1,alpha=.42)
    # body: a side profile pulled along x
    prof=lambda s:[(y,z) for y,z in s]
    def bodyx(name,p,x0,x1,m,bev):
        o=prism(name,[(a,b) for a,b in p],x0,x1,m,bev); o.rotation_euler=(0,0,math.pi/2); return o  # (x,y)->(-y,x)
    # after the turn: profile x -> world y, extrusion -> world -x
    back=[(-.30,1.02),(-.30,1.30),(-.20,1.44),(.24,1.44),(.36,1.32),(.36,1.02)]
    bodyx('hood',[(-.05,1.30),(-.05,1.455),(.33,1.455),(.42,1.34),(.42,1.02),(-.05,1.02)],-1.22,1.22,W,.03)
    bodyx('base',[(-.34,.90),(-.34,1.06),(.42,1.06),(.42,.82),(-.22,.82)],-1.24,1.24,D,.02)
    bodyx('win',[(-.31,1.09),(-.06,1.435),(-.04,1.435),(-.04,1.09)],-1.2,1.2,Gl,.004)
    bodyx('endL',[(-.36,.80),(-.36,1.08),(-.12,1.475),(.36,1.475),(.46,1.36),(.46,.80)],1.2,1.62,W,.05)
    bodyx('endR',[(-.36,.80),(-.36,1.08),(-.12,1.475),(.36,1.475),(.46,1.36),(.46,.80)],-1.78,-1.2,W,.05)
    box(0,-.2,1.30,2.4,.03,.03,G,.01); box(0,-.13,1.12,2.4,.12,.03,D,.005)
    carriage=[box(0,-.17,1.24,.36,.17,.2,D,.03), box(0,-.262,1.25,.2,.01,.05,L,.004), box(0,-.22,1.13,.3,.1,.02,mat('uv','#d8ff62',.3,emit=6),.004)]
    # control panel, lit
    s=box(1.49,-.285,1.27,.30,.03,.2,D,.015,rot=(-.545,0,0)); s2=box(1.49,-.303,1.272,.26,.012,.155,mat('scr','#bbd440',.2,emit=1.0),.006,rot=(-.545,0,0))
    box(1.49,-.375,.95,.3,.02,.035,L,.008)
    for i in range(4): box(-1.52+i*.085,-.375,.95,.06,.03,.2,mat('ink%d'%i,['#19a7d8','#ff2d62','#f4c81e','#12161f'][i],.35,coat=.4),.008)
    # legs, feet, rolls
    for x in(-1.38,1.38):
        box(x,.05,.45,.12,.2,.74,G,.03); box(x,.02,.09,.13,.95,.08,D,.035)
        for y in(-.38,.42): cyl(x,y,.045,.045,.05,R,'X')
    box(0,.12,.32,2.7,.07,.07,G,.02)
    cyl(0,.36,.66,.17,2.1,W,'X',.008); cyl(0,.36,.66,.05,2.75,G,'X')
    return carriage

"""The plain white van of hero scene 2, our own generic shape. +x is the front, the near side faces -y."""
from studio import *
import math, bmesh

def build():
    W=mat('white','#e9ebec',.28,coat=.8); D=mat('dark','#151a22',.5); Bk=mat('blk','#07090d',.6); Gl=mat('glass','#0b1118',.04,coat=1); A=mat('alloy','#b9bec4',.22,metal=1); T=mat('tyre','#101216',.75); Hd=mat('lamp','#ffffff',.05,coat=1,emit=1.6); Rd=mat('red','#d3142c',.12,coat=1,emit=.4); L=mat('lime','#bbd440',.35,coat=.5)
    Y=.97
    def side(z): return Y*(1-.05*max(0,z-.4))        # half-width at a height: the sides lean in a little
    def lean(o):
        for v in o.data.vertices: v.co.y*=(1-.05*max(0,v.co.z-.4))
        return o
    # +x is the front. Body profile (x,z)
    P=[(-2.62,.40),(-2.68,.70),(-2.66,1.55),(-2.60,2.10),(-2.50,2.21),(.62,2.25),(1.02,2.13),(1.92,1.30),(2.44,1.13),(2.66,.98),(2.74,.72),(2.72,.40)]
    P=fillet(P,[0,.2,.4,.06,.06,.4,.3,.16,.3,.16,.1,0],12)
    body=lean(prism('body',P,-Y,Y,W,.075,8)); body.modifiers['b'].use_clamp_overlap=False
    def cut(x):
        bpy.ops.mesh.primitive_cylinder_add(radius=.43,depth=3,vertices=96,location=(x,0,.37),rotation=(math.pi/2,0,0)); c=bpy.context.object; c.hide_render=True
        m=body.modifiers.new('a','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'; m.solver='EXACT'; body.modifiers.move(len(body.modifiers)-1,0)
    for x in(-1.62,1.68): cut(x)
    box(0,0,.55,4.9,1.7,.5,Bk,.05)
    # near-side panels: a shape a hair outside the lean of the body
    def panel(n,pts,m,out=.006,th=.02,bev=.008):
        o=prism(n,pts,-1,1,m,bev,4)
        for v in o.data.vertices:
            s=side(v.co.z); v.co.y=-(s+out) if v.co.y<0 else -(s-th)
        return o
    panel('win',fillet([(.60,1.34),(.60,1.99),(1.02,1.99),(1.72,1.34)],[.06,.06,.14,.04]),Gl,.008)
    panel('winfr',fillet([(.56,1.29),(.56,2.03),(1.04,2.03),(1.84,1.29)],[.08,.08,.16,.05]),Bk,.004)
    for a,b,c,d in((.50,.515,.46,2.06),(1.80,1.814,.86,1.22)): panel('gap%g'%a,[(a,c),(a,d),(b,d),(b,c)],Bk,.002,bev=0)
    panel('clad',[(-1.13,.40),(-1.13,.56),(1.19,.56),(1.19,.40)],D,.02); panel('clad2',[(-2.66,.40),(-2.68,.56),(-2.11,.56),(-2.11,.40)],D,.02); panel('clad3',[(2.17,.40),(2.17,.56),(2.6,.56),(2.6,.40)],D,.02)
    for x in(.62,): panel('h%g'%x,[(x,1.12),(x,1.165),(x+.2,1.165),(x+.2,1.12)],D,.032,bev=.012)
    for x in(-1.62,1.68):   # arch lips
        pts=[(x+.475*math.cos(t),.37+.475*math.sin(t)) for t in[math.pi*i/40 for i in range(41)]]+[(x+.425*math.cos(t),.37+.425*math.sin(t)) for t in[math.pi*(40-i)/40 for i in range(41)]]
        panel('lip%g'%x,pts,D,.018,bev=.004)
    # windscreen, bonnet line, front
    def front(p0,p1,w0,w1,m,out,name,th=.012):
        import mathutils
        d=Vector((p1[0]-p0[0],0,p1[1]-p0[1])).normalized(); n=Vector((d.z,0,-d.x)); n=n if n.x>0 else -n
        a=Vector((p0[0],0,p0[1]))+n*out; b=Vector((p1[0],0,p1[1]))+n*out
        V=[a+Vector((0,-w0,0)),a+Vector((0,w0,0)),b+Vector((0,w1,0)),b+Vector((0,-w1,0))]; V=[tuple(v) for v in V]+[tuple(v-n*th) for v in V]
        e=bpy.data.meshes.new(name); e.from_pydata(V,[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]); o=bpy.data.objects.new(name,e); bpy.context.collection.objects.link(o)
        b_=bmesh.new(); b_.from_mesh(e); bmesh.ops.recalc_face_normals(b_,faces=b_.faces); b_.to_mesh(e); b_.free(); return fin(o,m,.008,3)
    front((1.885,1.335),(1.10,2.06),.86,.80,Gl,.008,'ws'); front((1.93,1.295),(1.85,1.37),.88,.87,Bk,.012,'cowl')
    front((2.735,.66),(2.70,.90),.40,.44,Bk,.018,'grille')
    for i in range(3): box(2.755-i*.012,0,.70+i*.07,.02,.80,.018,A,.006)
    box(2.70,0,.45,.18,1.86,.24,D,.06,8); box(2.785,0,.42,.03,.9,.09,Bk,.01)
    for sg in(-1,1): box(2.79,sg*.70,.46,.03,.16,.06,Hd,.015,6)
    lamp=fillet([(2.20,1.00),(2.60,.955),(2.72,.86),(2.735,.74),(2.50,.78)],[.03,.05,.04,.03,.05])
    panel('lampb',lamp,Bk,.012,th=.05,bev=.012)
    panel('lamp',[(2.34+(x-2.34)*.86+.03,.875+(z-.875)*.66) for x,z in lamp],Hd,.02,th=.05,bev=.012)
    for sg in(-1,1):
        box(2.705,sg*.70,.85,.07,.42,.17,Bk,.03,8); box(2.735,sg*.70,.855,.05,.34,.085,Hd,.03,8)
        box(1.50,sg*1.09,1.47,.15,.20,.30,D,.06,8); box(1.50,sg*.96,1.38,.07,.16,.06,D,.02)
    panel('shut',[(1.92,1.262),(1.92,1.274),(2.40,1.092),(2.40,1.08)],Bk,.002,bev=0)      # the bonnet's shut line
    panel('fuel',fillet([(-.02,1.02),(-.02,1.2),(.16,1.2),(.16,1.02)],.03),W,.004,bev=.004)
    box(-.95,0,2.236,2.9,1.2,.012,W,.005)
    panel('tail',[(-2.655,1.0),(-2.63,1.5),(-2.57,1.5),(-2.585,1.0)],Rd,.012)
    # wheels
    for x in(-1.62,1.68):
        for s in(-1,1):
            y=s*.84; cyl(x,y,.37,.365,.25,T,'Y',.045); cyl(x,y+s*.118,.37,.245,.03,Bk,'Y',.01); cyl(x,y+s*.13,.37,.06,.05,A,'Y',.015)
            bpy.ops.mesh.primitive_torus_add(location=(x,y+s*.125,.37),rotation=(math.pi/2,0,0),major_radius=.243,minor_radius=.016,major_segments=96); fin(bpy.context.object,A)
            for k in range(5):
                t=k*math.tau/5+.3
                for d in(-.13,.13): box(x+.145*math.cos(t+d),y+s*.128,.37+.145*math.sin(t+d),.21,.03,.042,A,.012,rot=(0,-t-d*.4,0))
    round_nose()

def round_nose():
    """The front narrows and bows in plan, as a real van's does: every part ahead of the doors is cut fine and bent."""
    dg=bpy.context.evaluated_depsgraph_get()
    for o in [o for o in bpy.data.objects if o.type=='MESH' and not o.hide_render]:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); M=o.matrix_world.copy(); xs=[(M@v.co).x for v in me.vertices]
        if max(xs)<.95 or 1.2<sum(xs)/len(xs)<2.1 and max(xs)-min(xs)<.9 and o.data.materials[0].name.split('.')[0] in('tyre','alloy','blk') and max((M@v.co).z for v in me.vertices)<.8: continue      # behind the doors, or a wheel
        b=bmesh.new(); b.from_mesh(me); b.transform(M); o.modifiers.clear(); o.matrix_world.identity()
        def cut(co,no): bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=co,plane_no=no)
        for i in range(20): cut((.95+i*.09,0,0),(1,0,0))
        for i in range(-7,8): cut((0,i*.13,0),(0,1,0))
        for v in b.verts:
            q=max(0,v.co.x-.9)/1.8
            if q: v.co.x-=.26*q**2*(v.co.y/.97)**2; v.co.y*=1-.15*q**2.2
        b.to_mesh(me); b.free(); old=o.data; o.data=me
        me.shade_smooth() if hasattr(me,'shade_smooth') else None
        me.set_sharp_from_angle(angle=.7)

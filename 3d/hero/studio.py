"""Shared pieces for the home hero scenes (printer.py, van.py, render.py): renderer set-up, materials, solids, lights."""
import bpy, math, sys
from mathutils import Vector
import os
H=os.path.dirname(os.path.abspath(__file__)).replace('\\','/')+'/'
def lin(h):
    f=lambda c:(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255) for i in(1,3,5))+(1,)
def reset(w=2560,h=1440,s=160):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
    for d in p.devices: d.use=d.type=='OPTIX'
    c=bpy.context.scene; c.render.engine='CYCLES'; c.cycles.device='GPU'; c.cycles.samples=s; c.cycles.use_denoising=True; c.cycles.denoiser='OPTIX'
    c.render.resolution_x=w; c.render.resolution_y=h; c.render.film_transparent=True; c.cycles.film_transparent_glass=True
    c.render.image_settings.file_format='PNG'; c.render.image_settings.color_mode='RGBA'
    c.view_settings.view_transform='Standard'; c.view_settings.look='None'
    w=bpy.data.worlds.new('w'); c.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(1,1,1,1); b.inputs[1].default_value=.35
def mat(n,col,rough=.4,metal=0,coat=0,emit=0,alpha=1,trans=0,bump=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; c=lin(col)
    b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.05; b.inputs['Transmission Weight'].default_value=trans; b.inputs['Alpha'].default_value=alpha
    if emit: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emit
    if bump:
        nt=m.node_tree; t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=900; u=nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.001
        nt.links.new(t.outputs[0],u.inputs['Height']); nt.links.new(u.outputs[0],b.inputs['Normal'])
    return m
def img(n,path,rough=.3,emit=0,coat=.3,back=None):
    m=mat(n,'#000000' if emit else '#ffffff',rough,coat=coat); nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(path)
    if emit: nt.links.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    elif back:
        g=nt.nodes.new('ShaderNodeNewGeometry'); x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; nt.links.new(g.outputs['Backfacing'],x.inputs[0]); nt.links.new(t.outputs[0],x.inputs[6]); x.inputs[7].default_value=lin(back); nt.links.new(x.outputs[2],b.inputs['Base Color'])
    else: nt.links.new(t.outputs[0],b.inputs['Base Color'])
    return m
def fin(o,m,bev=0,seg=5,smooth=True):
    if m: o.data.materials.append(m)
    if bev:
        d=o.modifiers.new('b','BEVEL'); d.width=bev; d.segments=seg; d.limit_method='ANGLE'; d.angle_limit=.6; d.harden_normals=True
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def box(x,y,z,sx,sy,sz,m,bev=.02,seg=5,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if rot: o.rotation_euler=rot
    return fin(o,m,min(bev,min(sx,sy,sz)*.49),seg)
def cyl(x,y,z,r,l,m,axis='X',bev=.01,v=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=l,vertices=v,location=(x,y,z),rotation={'X':(0,math.pi/2,0),'Y':(math.pi/2,0,0),'Z':(0,0,0)}[axis])
    return fin(bpy.context.object,m,bev)
def prism(name,pts,y0,y1,m,bev=0,seg=5):
    n=len(pts); v=[(a,y0,b) for a,b in pts]+[(a,y1,b) for a,b in pts]
    f=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    e=bpy.data.meshes.new(name); e.from_pydata(v,[],f); e.update(); o=bpy.data.objects.new(name,e); bpy.context.collection.objects.link(o)
    import bmesh; b=bmesh.new(); b.from_mesh(e); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(e); b.free()
    return fin(o,m,bev,seg)
def fillet(p,r,n=9):
    # round each corner of a closed outline; r is one radius or one per corner
    o=[]
    for i,c in enumerate(p):
        a,b,c=Vector(p[i-1]),Vector(p[(i+1)%len(p)]),Vector(c); q=r[i] if isinstance(r,(list,tuple)) else r
        if not q: o.append(tuple(c)); continue
        s=c+(a-c).normalized()*min(q,(a-c).length*.48); e=c+(b-c).normalized()*min(q,(b-c).length*.48)
        o+=[tuple(s*(1-t)**2+c*2*t*(1-t)+e*t*t) for t in[k/(n-1) for k in range(n)]]
    return o
def strip(name,path,x0,x1,m,u=(0,1),v=(1,0),nx=40,wob=None):
    """a sheet: path is a list of (y,z) from top to bottom, evenly spaced; v runs along it"""
    n=len(path); V=[];F=[]
    for i,(y,z) in enumerate(path):
        for j in range(nx+1):
            a=j/nx; dy,dz=wob(i/(n-1),a) if wob else (0,0); V.append((x0+(x1-x0)*a,y+dy,z+dz))
    for i in range(n-1):
        for j in range(nx): k=i*(nx+1)+j; F.append((k,k+nx+1,k+nx+2,k+1))
    e=bpy.data.meshes.new(name); e.from_pydata(V,[],F); uv=e.uv_layers.new()
    for p in e.polygons:
        for li in p.loop_indices:
            k=e.loops[li].vertex_index; i,j=divmod(k,nx+1); uv.data[li].uv=(u[0]+(u[1]-u[0])*j/nx, v[0]+(v[1]-v[0])*i/(n-1))
    o=bpy.data.objects.new(name,e); bpy.context.collection.objects.link(o); return fin(o,m)
def light(x,y,z,tx,ty,tz,p,sx,sy=None,col=(1,1,1)):
    d=bpy.data.lights.new('l','AREA'); d.energy=p; d.shape='RECTANGLE'; d.size=sx; d.size_y=sy or sx; d.color=col; o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(Vector((tx,ty,tz))-o.location).to_track_quat('-Z','Y').to_euler(); return o
def soften(l,edge=.42):
    """A big softbox instead of a bare panel: bright in the middle, fading to its edges, so paint shows no hard-edged glare."""
    l.data.use_nodes=True; nt=l.data.node_tree; N=nt.nodes.new; e=next(n for n in nt.nodes if n.type=='EMISSION'); g=N('ShaderNodeNewGeometry'); s=N('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Parametric'],s.inputs[0]); k=None
    for i in(0,1):
        t=N('ShaderNodeMath'); t.operation='PINGPONG'; t.inputs[1].default_value=.5; nt.links.new(s.outputs[i],t.inputs[0]); r=N('ShaderNodeMapRange'); r.interpolation_type='SMOOTHSTEP'; r.inputs['From Max'].default_value=edge; nt.links.new(t.outputs[0],r.inputs['Value'])
        if k: m=N('ShaderNodeMath'); m.operation='MULTIPLY'; nt.links.new(k,m.inputs[0]); nt.links.new(r.outputs[0],m.inputs[1]); k=m.outputs[0]
        else: k=r.outputs[0]
    m=N('ShaderNodeMath'); m.operation='MULTIPLY'; m.inputs[1].default_value=2.6; nt.links.new(k,m.inputs[0]); nt.links.new(m.outputs[0],e.inputs['Strength']); return l
def cam(loc,to,lens,shift=(0,0)):
    d=bpy.data.cameras.new('c'); d.lens=lens; d.shift_x,d.shift_y=shift; o=bpy.data.objects.new('c',d); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o
def ground(z=0):
    bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,z)); bpy.context.object.is_shadow_catcher=True

# Run ONLY in a new factory-startup Blender session; this script clears the scene.
import bpy, math, json, os, struct, base64
from mathutils import Vector
from math import sin, cos, pi, exp
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
OUT=os.path.dirname(os.path.abspath(__file__))
assets={}
def build(name, rings, segments, shape=None):
    verts=[];faces=[]
    for j,(y,rx,rz,x,z) in enumerate(rings):
        for i in range(segments):
            a=2*pi*i/segments
            X=x+rx*sin(a);Z=z+rz*cos(a);Y=y
            if shape:X,Y,Z=shape(X,Y,Z,a)
            # Blender Z-up to game Y-up
            verts.append((X,-Z,Y))
    for j in range(len(rings)-1):
        for i in range(segments):
            a=j*segments+i;b=j*segments+(i+1)%segments; c=b+segments;d=a+segments
            faces.append((a,b,c,d))
    faces.extend([tuple(reversed(range(segments))),tuple(range((len(rings)-1)*segments,len(rings)*segments))])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.validate();mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob;ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    for p in mesh.polygons:p.use_smooth=True
    mod=ob.modifiers.new('Smooth anatomical contours','SUBSURF');mod.levels=1
    bpy.ops.object.modifier_apply(modifier=mod.name);ob.select_set(False)
    mesh=ob.data;mesh.calc_loop_triangles()
    assets[name]={'p':[round(c,5) for v in mesh.vertices for c in (v.co.x,v.co.z,-v.co.y)],'i':[i for t in mesh.loop_triangles for i in t.vertices]}
    return ob
def face(x,y,z,a):
    front=max(0,-cos(a))**5
    def g(cx,cy,sx,sy):return exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)
    relief=.017*g(0,.098,.019,.05)+.025*g(0,.087,.024,.021)+.008*g(0,.035,.038,.018)
    relief+=.009*(g(.065,.086,.029,.035)+g(-.065,.086,.029,.035))
    relief-=.015*(g(.045,.127,.030,.018)+g(-.045,.127,.030,.018))
    relief+=.009*(g(.044,.15,.035,.013)+g(-.044,.15,.035,.013))
    return x,y,z-front*relief
head=build('head',[(-.015,.034,.058,0,-.021),(.002,.059,.073,0,-.021),(.025,.079,.084,0,-.019),(.048,.088,.087,0,-.013),(.074,.10,.091,0,-.006),(.10,.106,.095,0,0),(.125,.107,.099,0,0),(.15,.108,.103,0,0),(.177,.110,.106,0,.002),(.202,.104,.104,0,.005),(.226,.088,.096,0,.005),(.247,.062,.074,0,.006),(.262,.021,.028,0,.006),(.265,.002,.003,0,.006)],32,face)
boot=build('boot',[(-.068,.060,.124,0,-.051),(-.057,.069,.137,0,-.054),(-.034,.066,.136,0,-.054),(-.008,.061,.118,0,-.048),(.016,.052,.086,0,-.024),(.039,.047,.058,0,.006),(.050,.044,.048,0,.009)],32)
sole=build('sole',[(-.074,.058,.123,0,-.051),(-.067,.070,.139,0,-.053),(-.054,.070,.138,0,-.053),(-.047,.063,.131,0,-.053)],24)
# Save editable Blender source and a compact Three.js module.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'Strafflaggaren-assets.blend'))
with open(os.path.join(OUT,'../blender-assets.mjs'),'w') as f:f.write('// Original Blender 5.2 meshes, metres, Y-up.\nexport const assets='+json.dumps(assets,separators=(',',':'))+';\n')
print({n:(len(a['p'])//3,len(a['i'])//3) for n,a in assets.items()})

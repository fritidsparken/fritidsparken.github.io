"""Non-destructive quad tailoring in Blender. Run with blender --background --python tailor.py."""
import bpy,math,base64,json,struct,os
from math import sin,cos,pi,atan2,exp
out=os.path.dirname(os.path.abspath(__file__))
collection=bpy.data.collections.new('Nord • Match kit')
bpy.context.scene.collection.children.link(collection)
payload={}
def start():
 global verts,faces,weights
 verts=[];faces=[];weights=[]
def point(x,y,z,w=0):
 i=len(verts); verts.append((x,-z,y));weights.append(w);return i
def bridge(a,b):
 assert len(a)==len(b)
 for i in range(len(a)):faces.append((a[i-1],a[i],b[i],b[i-1]))
def finish(name,level):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.validate();mesh.update()
 ob=bpy.data.objects.new(name,mesh);collection.objects.link(ob)
 group=ob.vertex_groups.new(name='limb')
 for i,w in enumerate(weights):group.add([i],w,'REPLACE')
 for p in mesh.polygons:p.use_smooth=True
 mod=ob.modifiers.new('Drape','SUBSURF');mod.levels=level;mod.render_levels=level
 deps=bpy.context.evaluated_depsgraph_get();deps.update()
 ev=ob.evaluated_get(deps);m=ev.to_mesh(preserve_all_data_layers=True,depsgraph=deps)
 import bmesh
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 if bm.calc_volume(signed=True)<0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
 bm.to_mesh(m);bm.free();m.calc_loop_triangles()
 data=[];idx=[]
 for v in m.vertices:
  x,z,y=v.co;z=-z
  w=next((g.weight for g in v.groups if g.group==0),0)
  a=atan2(x,z)
  if name=='shirt':
   hem=exp(-((y-.062)/.089)**2)
   scale=.0028*sin(12*a+9*y)+.0023*sin(7*a-21*y)+hem*(.006*sin(91*y+3*sin(a*3))+.004*cos(6*a-60*y))
   scale*=min(1,max(0,(.425-y)*8))*(1-w)
   x+=sin(a)*scale;z+=cos(a)*scale
   y+=.005*sin(a*4)*hem
  else:
   a=atan2(x-math.copysign(.099,x),z)
   scale=w*(.0038*cos(7*a+11*y)+.0032*sin(12*a-5*y)+.003*cos(4*a-32*y))
   x+=sin(a)*scale;z+=cos(a)*scale
  data.extend([round(f*30000) for f in (x,y,z,w)])
 for t in m.loop_triangles:idx.extend(t.vertices)
 def enc(arr):return base64.b64encode(struct.pack('<'+'h'*len(arr),*arr)).decode()
 payload[name]=[enc(data),enc(idx)]
 print(name,len(data)//4,len(idx)//3)
 ev.to_mesh_clear()
start()
# Open armholes in continuous chest topology.
rows=[]
for j,(y,rx,rz,off) in enumerate([(-.036,.19,.149,.006),(-.028,.195,.152,.006),(-.014,.193,.151,.006),(.016,.192,.15,.007),(.057,.181,.144,.003),(.118,.17,.13,.0),(.185,.174,.126,0),(.255,.193,.136,-.004),(.302,.204,.14,-.005),(.36,.222,.14,-.008),(.412,.222,.125,-.003),(.445,.206,.109,0),(.473,.149,.086,0),(.492,.095,.075,0),(.495,.08,.066,0)]):
 row=[]
 for i in range(32):
  a=i*pi/16
  row.append(point(rx*sin(a),y-.018*abs(sin(a))**4*max(0,(y-.36)/.12)+.026*min(0,cos(a))**4*max(0,(y-.435)/.06),off+rz*cos(a)))
 if j:
  for i in range(32):
   if 8<=j<=11 and (5<=i<11 or 21<=i<27):continue
   n=(i+1)%32;faces.append((rows[-1][i],rows[-1][n],row[n],row[i]))
 rows.append(row)
for s,c in [(1,8),(-1,24)]:
 border=[rows[7][i] for i in range(c-3,c+3)]+[rows[j][c+3] for j in range(7,11)]+[rows[11][i] for i in range(c+3,c-3,-1)]+[rows[j][c-3] for j in range(11,7,-1)]
 for i in border:weights[i]=.18
 for u,r,w in [(.065,.092,.55),(.106,.09,.83),(.159,.081,1),(.191,.078,1),(.195,.08,1),(.20,.079,1),(.201,.072,1)]:
  ring=[]
  for i in range(20):
   a=2*pi*(i-3)/20;v=-r*cos(a)
   ring.append(point(s*(.202+.5*u+.866*v),.399-.866*u+.5*v,-s*sin(a)*r*1.04,w))
  bridge(border,ring);border=ring
finish('shirt',1)
start()
# A continuous saddle bridges two leg openings to the waist.
waist=[]
for y,rx,rz in [(.052,.167,.121),(.044,.17,.126),(.013,.18,.13),(-.055,.199,.139),(-.097,.203,.139)]:
 row=[point(rx*sin(i*pi/16),y,.006+rz*cos(i*pi/16),.20 if y<-.05 else .015) for i in range(32)]
 if waist:bridge(waist,row)
 waist=row
saddle=[point(0,-.138-.01*sin(pi*i/4),.117*cos(pi*i/4),.08) for i in range(1,4)]
for s in [-1,1]:
 border=[waist[(s*i)%32] for i in range(17)]+saddle[::-1]
 for y,r,d,w in [(-.146,.102,.127,.65),(-.188,.105,.124,.95),(-.244,.101,.118,1),(-.254,.102,.118,1),(-.26,.102,.117,1),(-.262,.094,.111,1)]:
  ring=[]
  for i in range(20):
   a=2*pi*(i-3)/20;ring.append(point(s*(.104+r*sin(a)),y+.009*cos(a*3),.006+d*cos(a),w))
  bridge(border,ring);border=ring
finish('shorts',1)
bpy.data.libraries.write(os.path.join(out,'Nord.blend'),{collection},fake_user=True)
with open(os.path.join(out,'../kit.mjs'),'w') as f:
 f.write('export const kitData='+json.dumps(payload,separators=(',',':'))+';\n')
for ob in list(collection.objects):
 mesh=ob.data;bpy.data.objects.remove(ob,do_unlink=True);bpy.data.meshes.remove(mesh)
bpy.data.collections.remove(collection)

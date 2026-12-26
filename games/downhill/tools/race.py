"""Run blender -b --factory-startup -P tools/race.py. Dimensions in metres, Y up, forward -Z."""
import os, bpy
from math import sin,cos,pi
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={}
def mat(name,rgb,rough=.72,metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value=tuple((int(rgb[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    p['Roughness'].default_value=rough
    p['Metallic'].default_value=metal
    mats[name]=m
    return name
black=mat('Carbon','181c23',.39,.33)
rubber=mat('Compound','242327',.92)
rim=mat('Anodized','414851',.26,.8)
silver=mat('Titanium','ccd4d6',.26,.82)
paint=mat('FramePaint','07b4ae',.24,.32)
fork=mat('Kashima','ffaf37',.24,.68)
jersey=mat('Flame','e93513')
shell=mat('Lacquer','fc3609',.22,.19)
lens=mat('Mirror','ffa114',.12,.72)
white=mat('Print','fff4d8')
cloth=mat('Kevlar','27282d',.91)
panel=mat('Padding','36373a',.87)
parts={}
def part(name):
    global verts,faces,slots
    verts,faces,slots=parts[name]=([],[],[])
def stitch(rows,m,smooth=True,wrap=False):
    a=len(verts); n=len(rows[0])
    for row in rows:
        verts.extend((x,-z,y) for x,y,z in row)
    for i in range(len(rows)-1+wrap):
        b=a+i*n; c=a+((i+1)%len(rows))*n
        for j in range(n):
            k=(j+1)%n
            faces.append((b+j,c+j,c+k,b+k))
            slots.append((m if type(m)==str else m(i,j),smooth))
def angles(n):
    return [2*pi*k/n for k in range(n)]
def loft(data,m,n=24,wrinkle=0):
    rows=[]
    for i,(y,z,xr,zr) in enumerate(data):
        row=[]
        for a in angles(n):
            s=1+wrinkle*(sin(7*a+i*.6)+.5*sin(5*a-i))
            fold=wrinkle*(.58*sin(a*3+2*i)+.6*cos(a*5+i))
            row.append((xr*cos(a)*s,y+fold*.46,z+zr*sin(a)*s))
        rows.append(row)
    stitch(rows,m)
def bulb(p,r,m,n=12,h=8):
    x,y,z=p; w,t,d=r
    rows=[]
    for i in range(h+1):
        a=pi*(i/h-.5)
        rows.append([(x+w*cos(a)*cos(b),y+t*sin(a),z+d*cos(a)*sin(b)) for b in angles(n)])
    stitch(rows,m)
def tube(p,q,r,m,n=10,r2=None):
    v=V(q)-V(p)
    u=v.orthogonal().normalized()
    w=u.cross(v).normalized()
    rows=[]
    for ctr,s in [(p,0),(p,r),(q,r if r2 is None else r2),(q,0)]:
        rows.append([V(ctr)+s*(cos(a)*u+sin(a)*w) for a in angles(n)])
    stitch(rows,m)
def path(points,r,m,n=8):
    for p,q in zip(points,points[1:]): tube(p,q,r,m,n)
def hoop(x,R,r,m,n=64,k=8,width=1):
    stitch([[(x+r*cos(a)*width,(R+r*sin(a))*cos(b),(R+r*sin(a))*sin(b)) for a in angles(k)] for b in angles(n)],m,True,True)
def block(p,w,h,d,m,a=0):
    x,y,z=p
    rows=[]
    for v,s in [(-h,0),(-h,1),(h,1),(h,0)]:
        rows.append([(x+u*w*s,y+v*cos(a)-l*d*s*sin(a),z+v*sin(a)+l*d*s*cos(a)) for u,l in [(1,1),(-1,1),(-1,-1),(1,-1)]])
    stitch(rows,m,False)
# DH chassis, rocker and coil shock, dual crown fork and independent wheel hubs.
part('Frame')
bb=(0,.42,0); seat=(0,.94,.18); top=(0,1.08,-.46); head=(0,.905,-.535)
tube(bb,head,.062,paint,16,.049)
tube(head,top,.061,paint,14)
tube((0,.83,.14),top,.039,paint,14,.044)
tube(bb,seat,.037,paint,14,.028)
tube(seat,(0,1.052,.19),.021,rim)
bulb((0,1.057,.195),(.092,.034,.176),black,20)
tube((0,.54,.04),(0,.93,-.33),.03,black)
path([(.047*cos(i*.43),.57+.0023*i+.032*sin(i*.43),.032-.0023*i+.032*sin(i*.43)) for i in range(125)],.009,fork,5)
for k in [-1,1]:
    hub=(k*.085,.425,.65)
    tube(hub,(k*.065,.45,.02),.019,black,10,.033)
    tube(hub,(k*.058,.76,.116),.015,paint,10,.026)
    tube((k*.058,.76,.116),(k*.05,.65,-.04),.028,black)
    tube((k*.046,.76,.116),(k*.081,.76,.116),.016,silver)
    x=k*.082
    tube((x,.425,-.72),(x,.77,-.587),.037,black,14)
    tube((x,.77,-.587),(x,1.107,-.458),.025,fork,14)
    tube((x,.692,-.617),(x,.749,-.596),.038,paint)
    tube((x,.75,-.595),(x,.79,-.579),.038,rim)
for y,z in [(.91,-.532),(1.095,-.463)]: tube((-.11,y,z),(.11,y,z),.031,black)
tube(top,(0,1.18,-.422),.028,black)
tube((0,1.18,-.422),(0,1.20,-.52),.028,black)
path([(.102,.53,0),(.102,.51,.65),(.102,.34,.68),(.102,.27,.54),(.102,.31,0)],.008,rim)
tube((.074,.42,0),(.103,.42,0),.105,rim,28)
tube((-.13,.42,0),(.13,.42,0),.043,black)
for i in [-1,1]:
    tube((.055*i,.82,.133),(.077*i,.82,.133),.016,silver)
    tube((.055*i,.485,.013),(.074*i,.485,.013),.018,silver)
    tube((.084*i,.788,-.577),(.084*i,.804,-.570),.037,black)
    tube((.082*i,.432,-.717),(.082*i,.465,-.704),.039,paint)
    path([(.064*i,.777,.134),(.055*i,.905,-.21),(.039*i,.99,-.46)],.004,rubber)
path([(.103,.425,.65),(.144,.33,.711),(.14,.269,.53)],.013,black)
tube((.099,.28,.54),(.14,.28,.54),.036,rim,14)
part('Handlebar')
for k in [-1,1]:
    path([(0,-.03,0),(.16*k,-.03,0),(.215*k,0,.005),(.43*k,0,0)],.016,black)
    tube((.29*k,0,0),(.42*k,0,0),.022,rubber)
    tube((.265*k,0,0),(.29*k,0,0),.023,fork)
    path([(.26*k,0,0),(.265*k,-.025,-.068),(.362*k,-.04,-.055)],.009,silver)
    path([(.252*k,0,-.02),(.15*k,-.055,-.125),(0,-.155,-.15),(-.082*k,-.22,-.13),(-.074*k,-.26,-.033)],.005,black)
for k,side in [(-1,'L'),(1,'R')]:
    part('Crank'+side)
    tube((k*.127,0,0),(k*.127,.15,0),.021,rim)
    tube((k*.127,.15,0),(k*.24,.15,0),.014,silver)

    part('Pedal'+side)
    block((0,0,0),.059,.014,.061,black)
    for i in [-1,1]: tube((i*.04,.013,-.053),(i*.04,.013,.053),.005,silver,6)
    part('RearWheel' if k<0 else 'FrontWheel')
    hoop(0,.381,.036,rubber,80,12,1.18)
    hoop(0,.344,.019,black,64,8,1.45)
    for i,a in enumerate(angles(58)):
        for t in [-1,1]:
            b=a+t*.017
            block((t*(.014 if i%2 else .025),.416*cos(b),.416*sin(b)),.012,.009,.013,rubber,b)
    for i,a in enumerate(angles(58)):
        for t in [-1,1]:
            block((t*.034,.403*cos(a),.403*sin(a)),.007,.009,.011,rubber,a)
    for i,a in enumerate(angles(28)):
        t=(-1)**i
        tube((t*.052,.035*cos(a+.35),.035*sin(a+.35)),(0,.346*cos(a),.346*sin(a)),.0024,rim,5)
    tube((-.092,0,0),(.092,0,0),.037,black,14)
    hoop(-.062,.108,.012,silver,40,6,.25)
    for a in angles(6): tube((-.062,0,0),(-.062,.106*cos(a),.106*sin(a)),.008,silver,5)
    if k<0:
        tube((.066,0,0),(.109,0,0),.103,rim,24,.048)
        for i in range(6): hoop(.071+i*.006,.096-.008*i,.004,silver,30,4)
    for t in [-1,1]:
        hoop(.034*t,.369,.0017,panel)
        for a in [0,pi]:
            for i in range(7):
                b=a+i*.039
                block((t*.043,.382*cos(b),.382*sin(b)),.001,.009,.005,fork if i<2 else white,b)
# Cut and sewn race kit. The torso is lofted in a crouch with a long rear hem.
part('Body')
bulb((0,1.252,.18),(.197,.137,.169),cloth,24,12)
loft([(1.245,.19,.175,.162),(1.284,.186,.2,.18),(1.303,.18,.196,.185),
 (1.335,.173,.185,.179),(1.354,.163,.194,.187),(1.383,.15,.187,.173),
 (1.392,.139,.191,.184),(1.416,.125,.186,.17),(1.465,.074,.203,.18),
 (1.515,.025,.225,.191),(1.559,-.038,.246,.191),(1.60,-.095,.256,.186),
 (1.645,-.132,.247,.165),(1.692,-.158,.205,.135),(1.727,-.188,.122,.115),
 (1.74,-.20,.072,.076)],lambda i,j:cloth if i<1 or i>=12 or (i<12 and (j<3 or 13<=j<19 or j>28)) else jersey,32,.027)
tube((0,1.65,-.18),(0,1.817,-.26),.108,black,20)
# Jersey graphic follows the cloth surface using the Three.js fabric shader.
# Helmet, goggle strap, chin guard, visor and exhaust vents
part('Helmet')
bulb((0,0,0),(.173,.179,.197),shell,32,20)
loft([(-.128,-.01,.137,.15),(-.097,-.01,.159,.174),(-.074,-.005,.168,.187),
(-.047,0,.174,.198),(-.012,0,.176,.201),(.008,0,.176,.201)],lambda i,j: black if i!=1 else rim,32)
bulb((0,-.045,-.144),(.164,.085,.099),black,24,12)
bulb((0,-.04,-.16),(.155,.068,.095),lens,24,12)
bulb((0,-.136,-.205),(.107,.056,.078),shell,16)
bulb((0,-.133,-.248),(.072,.037,.039),black)
bulb((0,.078,-.149),(.19,.019,.182),black,24)
bulb((0,.089,-.157),(.186,.014,.173),shell,24)
for k in [-1,1]:
    tube((k*.14,-.066,-.002),(k*.065,-.145,-.223),.043,shell)
    tube((k*.154,-.065,-.003),(k*.08,-.14,-.21),.034,black)
    tube((k*.145,.03,-.078),(k*.185,.084,-.175),.021,black)
    for i in [0,1]:
        a=.27+i*.47
        path([(k*sin(a)*.172*cos(t),.178*cos(a)*cos(t),.196*sin(t)) for t in [1.21,.99,.74,.5,.25,.0,-.35]],.018 if i==0 else .012,black)
    for i in range(2):
        a=.81+i*.16
        bulb((k*.174*sin(a),-.023,.199*cos(a)),(.012,.012,.008),white,8,4)
for k,side in [(-1,'L'),(1,'R')]:
    # Limb sections use a unit longitudinal axis, fitted at runtime to joint endpoints.
    for name,radii,colors in [
        ('UpperArm',[.045,.094,.099,.098,.089,.092,.084,.085,.092,.073,.04],[cloth]*4+[jersey,white,cloth,cloth,cloth,cloth]),
        ('Forearm',[.045,.084,.085,.082,.08,.072,.067,.06,.054,.054,.036],[cloth]*4+[jersey]*2+[cloth]*2+[black,black]),
        ('Thigh',[.06,.116,.127,.118,.112,.106,.10,.098,.094,.094,.063],[cloth]*5+[panel,cloth,cloth,cloth,black]),
        ('Shin',[.05,.092,.091,.085,.085,.078,.073,.066,.059,.058,.046],[black]*3+[panel,cloth,cloth,cloth,cloth,black,black])]:
        part(name+side)
        sections=[]
        for i,r in enumerate(radii):
            if i:
                mid=(radii[i-1]+r)*.5*(1.042 if i%2 else .953)
                sections.append(((i-5.5)*.123,0,mid,mid*1.08))
            sections.append(((i-5)*.123,0,r,r*1.08))
        loft(sections,lambda i,j:colors[i//2],20,.051)
    part('Knee'+side)
    bulb((0,0,-.022),(.096,.117,.105),black)
    bulb((0,0,-.072),(.078,.087,.063),panel)
    part('Hand'+side)
    bulb((0,.012,0),(.068,.048,.064),cloth)
    for j in range(4): bulb(((j-1.5)*.026,.007,-.036),(.015,.039,.028),panel,8,5)
    bulb((-.052*k,-.015,.002),(.022,.021,.051),jersey)
    part('Shoe'+side)
    bulb((0,.01,-.026),(.082,.069,.154),panel,16)
    bulb((0,.05,.024),(.077,.078,.094),cloth)
    bulb((0,-.026,-.036),(.085,.028,.16),rubber,16)
    bulb((0,-.014,-.036),(.086,.015,.159),white,16)
    for i in range(4):tube((-.045,.074-i*.004,-.027-i*.02),(.045,.074-i*.004,-.027-i*.02),.007,black)
for name,(verts,faces,slots) in parts.items():
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    ob=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(ob)
    used=list(dict.fromkeys(m for m,s in slots))
    for m in used: me.materials.append(mats[m])
    for f,(m,s) in zip(me.polygons,slots):
        f.material_index=used.index(m)
        f.use_smooth=s
    me.update()
    import bmesh
    bm=bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.00001)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../art/forest.glb'),export_format='GLB',export_animations=False)

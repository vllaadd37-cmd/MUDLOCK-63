"""Generate editable MUDLOCK rescue hardware in Blender, plus offline JS buffers.

Run: blender -b --python tools/build_recovery_assets.py
The project contains separate editable parts and material assignments.
"""
from pathlib import Path
import bpy, json, base64, struct
from math import cos, sin, tau, pi
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name,rgb,metal,rough):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=(*rgb,1)
    node.inputs['Metallic'].default_value=metal
    node.inputs['Roughness'].default_value=rough
    return m

mats={
'tyre':material('Moulded rubber',(.04,.04,.043),.02,.92),
'track':material('Directional tread',(.071,.064,.057),0,.87),
'hub':material('Powder-coated pressed steel',(.14,.155,.16),.54,.56),
'nut':material('Zinc plated hardware',(.54,.56,.52),.68,.46),
'bracket':material('Charcoal armour steel',(.075,.103,.119),.48,.63),
'reflector':material('Amber corner flag',(.88,.37,.056),.21,.46),
'body':material('Rescue enamel',(.81,.344,.076),.31,.53),
}

def collection(name):
    c=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c

WHEEL=collection('01 • 16-ply rescue wheel')
ARMOUR=collection('02 • Receiver skid plate')
LIGHT=collection('03 • Amber roof bar')
CAB=[collection('04 • Forward-control cab — '+n) for n in ('06 Rally rescue','24 Atlas hauler','90 Northern workshop')]

def xyz(t): # Browser +z is rearward; Blender +y is noseward.
    return (t[0],-t[2],t[1])

def finish(o,name,mat,c):
    o.name=name
    o.data.materials.append(mats[mat])
    for old in list(o.users_collection):
        old.objects.unlink(o)
    c.objects.link(o)
    return o

def box(name,location,size,mat,c,angle=0,bevel=.004):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz(location))
    o=bpy.context.object
    o.rotation_euler.x=-angle
    o.scale=(size[0],size[2],size[1])
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new('Stamped edges','BEVEL'); b.width=bevel; b.segments=1
    o.modifiers.new('Face normals','WEIGHTED_NORMAL')
    return finish(o,name,mat,c)

def disk(name,loc,radius,width,mat,c,segments=32,bevel=.003):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segments,radius=radius,depth=width,location=xyz(loc),rotation=(0,pi/2,0))
    o=bpy.context.object
    if bevel:
        b=o.modifiers.new('Machined radius','BEVEL');b.width=bevel;b.segments=1
        o.modifiers.new('Face normals','WEIGHTED_NORMAL')
    return finish(o,name,mat,c)

def tube_wheel():
    profile=[(-.153,.203),(-.152,.307),(-.139,.356),(-.108,.382),(-.077,.392),(.077,.392),(.108,.382),(.139,.356),(.152,.307),(.153,.203)]
    verts=[]; faces=[]; n=36
    for x,r in profile:
        for i in range(n):
            angle=tau*i/n;verts.append(xyz((x,r*cos(angle),r*sin(angle))))
    for j in range(len(profile)):
        t=(j+1)%len(profile)
        for i in range(n):
            k=(i+1)%n;faces.append((j*n+i,j*n+k,t*n+k,t*n+i))
    mesh=bpy.data.meshes.new('Round carcass');mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new('Rounded tyre sidewall',mesh);WHEEL.objects.link(o);o.data.materials.append(mats['tyre'])
    for p in mesh.polygons:p.use_smooth=True

tube_wheel()
for i in range(20):
    a=tau*i/20
    for s in [-1,1]:
        t=a+s*.047; r=.385
        box('Alternating shoulder block',(s*.089,r*cos(t),r*sin(t)),(.122,.031,.083),'track',WHEEL,t,.004)
disk('Wheel barrel',(0,0,0),.227,.25,'hub',WHEEL,32,.006)
for s in [-1,1]:
    disk('Inset steel face',(s*.139,0,0),.183,.032,'hub',WHEEL,28,.005)
    disk('Hub pilot',(s*.161,0,0),.077,.045,'bracket',WHEEL,18,.006)
    disk('Drive flange',(s*.184,0,0),.046,.014,'nut',WHEEL,14,.002)
    for i in range(6):
        a=tau*i/6;r=.101
        disk('Hexagonal lug nut',(s*.159,r*cos(a),r*sin(a)),.021,.028,'nut',WHEEL,6,.001)
    for i in range(8):
        a=tau*i/8;r=.159
        disk('Recessed cooling port',(s*.157,r*cos(a),r*sin(a)),.020,.006,'bracket',WHEEL,10,0)

# Low-poly receiver hardware and molded beacon separate from bodywork.
for s in [-1,1]:
    box('Tapered lower skid',(s*.56,-.11,-2.262),(.52,.104,.34),'bracket',ARMOUR,s*.18,.019)
    box('Corner recovery eye',(s*.58,-.026,-2.435),(.23,.129,.054),'nut',ARMOUR,0,.022)
    box('Eye inset',(s*.58,-.026,-2.467),(.105,.058,.013),'bracket',ARMOUR,0,.014)
    for z in [-2.30,-2.37]:
        box('Retaining screws',(s*.39,-.044,z),(.031,.029,.028),'nut',ARMOUR,0,.005)
box('Roof bar mounting rail',(0,0,0),(1.15,.058,.22),'bracket',LIGHT,0,.012)
for x in [-.47,-.32,-.17,.17,.32,.47]:
    box('Individual amber lens',(x,.062,-.023),(.13,.092,.153),'reflector',LIGHT,0,.019)
    box('Recessed lamp seam',(x,.081,-.099),(.084,.014,.013),'nut',LIGHT,0,.004)

def section_shell(name,sections,mat,c):
    verts=[]
    for z,bottom,top,width,chamfer in sections:
        # Rounded shoulder profile, narrower crown, broad beltline.
        for x,y in [(-width+chamfer,bottom),(width-chamfer,bottom),(width,bottom+chamfer),
            (width,top-chamfer),(width-chamfer,top),(-width+chamfer,top),
            (-width,top-chamfer),(-width,bottom+chamfer)]:
            verts.append(xyz((x,y,z)))
    faces=[tuple(range(7,-1,-1))]
    for j in range(len(sections)-1):
        for i in range(8):
            k=(i+1)%8
            faces.append((j*8+i,j*8+k,(j+1)*8+k,(j+1)*8+i))
    faces.append(tuple((len(sections)-1)*8+i for i in range(8)))
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new(name,me);c.objects.link(o);o.data.materials.append(mats[mat])
    o.modifiers.new('Stamped panel normals','WEIGHTED_NORMAL')

for i,c in enumerate(CAB):
    if i==0:
        section_shell('Low bonnet stamping',[
            (-2.093,.204,.48,.765,.069),(-1.986,.218,.549,.825,.088),
            (-1.679,.245,.585,.851,.075),(-1.442,.25,.58,.833,.082)
        ],'body',c)
        section_shell('Raised bonnet spine',[
            (-2.01,.532,.546,.269,.012),(-1.895,.540,.584,.318,.017),
            (-1.572,.557,.623,.372,.033),(-1.455,.542,.587,.398,.018)
        ],'body',c)
    else:
        z=-1.66 if i==1 else -1.50
        section_shell('Faceted grille surround / bonnet',[
         (z-.105,.15,.596,.765,.070),(z-.012,.096,.650,.867,.057),
         (z+.31,.096,.659,.904 if i==1 else .938,.072),
         (z+.62,.107,.641,.900 if i==1 else .934,.075)
        ],'body',c)
        for side in (-1,1):
            box('Lower intake trim',(side*.652,.199,z-.122),(.259,.079,.057),'bracket',c,0,.014)
            for k in range(3):
                box('Cooling bank louvre',(side*.674,.191+k*.024,z-.155),(.17,.010,.012),'nut',c,0,.002)
    for side in (-1,1):
        box('Nose gusset',(side*.64,.175,-2.083),(.247,.079,.177),'body',c,.24,.013)
        box('Raised fender skirt',(side*.893,.136,-1.34),(.114,.112,.74),'bracket',c,0,.029)
        for z in (-1.52,-1.30,-1.09):
            box('Fender tab',(side*.952,.135,z),(.032,.030,.064),'nut',c,0,.004)

# Build compact JSON arrays, keeping normals and planar UVs suitable for Three.
data={}
deps=bpy.context.evaluated_depsgraph_get()
for name,c in [('wheel',WHEEL),('armour',ARMOUR),('light',LIGHT),*[(f'cab{i}',c) for i,c in enumerate(CAB)]]:
    streams={}
    for o in c.objects:
        obj=o.evaluated_get(deps)
        me=obj.to_mesh();me.calc_loop_triangles()
        nr=obj.matrix_world.to_3x3().inverted_safe().transposed()
        kind=next(k for k,m in mats.items() if m.name==o.data.materials[0].name)
        acc=streams.setdefault(kind,{'s':[],'i':[]})
        vmap={}
        use_smooth=name=='wheel' and o.name=='Rounded tyre sidewall'
        for f in me.loop_triangles:
            face=me.polygons[f.polygon_index]
            for vi,li in zip(f.vertices,f.loops):
                p=obj.matrix_world@me.vertices[vi].co
                n=(nr@(me.vertices[vi].normal if use_smooth else face.normal)).normalized()
                flat=(p.x,p.z,-p.y,n.x,n.z,-n.y)
                key=tuple(round(x,4) for x in flat)
                if key not in vmap:
                    vmap[key]=len(acc['s'])//6
                    acc['s'].extend(key)
                acc['i'].append(vmap[key])
        obj.to_mesh_clear()
    pack=lambda fmt,values:base64.b64encode(struct.pack('<'+fmt*len(values),*values)).decode('ascii')
    data[name]={kind:{'s':pack('h',[round(x*10000) for x in d['s']]),'i':pack('H',d['i'])}
                for kind,d in streams.items()}

# Editable scene: place part collections on a neutral showroom grid after
# export. Their independent browser origins are already baked above.
grid=[(0,-2.16,.52),(3.1,-.38,.8),(6.1,-2.20,.77),
      (0,1.56,0),(3.05,1.56,0),(6.1,1.56,0)]
for c,offset in zip([WHEEL,ARMOUR,LIGHT,*CAB],grid):
    for o in c.objects:
        o.location+=Vector(offset)
    c.color_tag='COLOR_03' if c in CAB else 'COLOR_04'
scene=bpy.context.scene
scene.world.color=(.19,.19,.19)
bpy.ops.object.camera_add(location=(9.0,-11.7,7.3))
cam=bpy.context.object;cam.name='Hardware overview';cam.rotation_euler=(Vector((3.0,.4,.32))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=10.4;scene.camera=cam
for pos,w in [((3.4,-5.5,7.2),1300),((4.8,4.6,6),900)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    lamp=bpy.context.object;lamp.data.energy=w;lamp.data.shape='DISK';lamp.data.size=5
    lamp.rotation_euler=(Vector((3.0,0,.4))-lamp.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x=1480;scene.render.resolution_y=960;scene.render.resolution_percentage=100
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=9.0
            area.spaces.active.region_3d.view_location=(3.0,.0,.35)
            area.spaces.active.overlay.show_extras=False
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'assets/recovery-hardware.blend'))
out=ROOT/'src/recovery-blender.js'
out.write_text('// Generated from assets/recovery-hardware.blend; see tools/build_recovery_assets.py.\nconst recoveryBlender='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf-8')
print('EXPORTED',out)

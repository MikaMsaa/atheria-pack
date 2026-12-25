# planche des voitures du MTS Official Pack (lues en lecture seule dans le jar) ; blender -b --python autos_apercu.py -- <sortie.png>
import bpy,sys,json,zipfile,math
from mathutils import Vector
R=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/'; M=R+'instances/Atheria/minecraft/mods/'
JJ=dict(mtsofficialpack=M+'MTS Official Pack-1.21.1-V29.jar',oamp=M+'OAmP-1.21.1-V3.jar',svmp=R+'outils/ancien-telechargement/mts-essai/SVMP3.7.3-1.16+.jar')
ZZ={k:zipfile.ZipFile(p) for k,p in JJ.items()}
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
import os; TD=os.path.dirname(sys.argv[-1])+'/tex_autos'; os.makedirs(TD,exist_ok=True)
L=json.load(open(sys.argv[-2])); rap=[]
for k,(pk,v,c) in enumerate(L):
    z=ZZ[pk]; ns=next(n.split('/')[1] for n in z.namelist() if n.endswith('/jsondefs/vehicles/'+v+'.json')); NS='assets/'+ns+'/'
    V,T,P,cur=[],[],{},''
    for l in z.read(NS+f'objmodels/vehicles/{v}.obj').decode('utf8','replace').splitlines():
        a=l.split()
        if not a: continue
        if a[0]=='o': cur=a[1]
        elif a[0]=='v': V.append([float(x) for x in a[1:4]])
        elif a[0]=='vt': T.append([float(x) for x in a[1:3]])
        elif a[0]=='f': P.setdefault(cur,[]).append([[int(q) if q else 0 for q in x.split('/')[:2]] for x in a[1:]])
    rap.append((v,len(V),[q for q in P if q[0] in '&#'][:20]))
    p=f'{TD}/{v}{c}.png'; open(p,'wb').write(z.read(NS+f'textures/vehicles/{v}{c}.png')); m=bpy.data.materials.new(v+c); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(p); t.interpolation='Closest'; nt.links.new(t.outputs[0],b.inputs['Base Color']); nt.links.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.4
    for nm,F in P.items():
        if nm.startswith('#'): continue
        me=bpy.data.meshes.new(nm); me.from_pydata([(-x,-zz,y) for x,y,zz in V],[],[[q[0]-1 for q in f] for f in F]); uv=me.uv_layers.new(); n=0
        for po,f in zip(me.polygons,F):
            for li,q in zip(po.loop_indices,f): uv.data[li].uv=T[q[1]-1] if q[1] else (0,0)
        me.materials.append(m); o=bpy.data.objects.new(f'{v}{c}_{nm}',me); bpy.context.scene.collection.objects.link(o); o.location=((k%5-2)*3.6,-7*(k//5),0); o.rotation_euler=(0,0,math.radians(28))
for r in rap: print('AUTO',r,flush=True)
sc=bpy.context.scene; s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3; s.rotation_euler=(.8,.2,-.4); sc.collection.objects.link(s); w=bpy.data.worlds.new('w'); sc.world=w; w.color=(.4,.45,.5)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); c.location=(0,-24,9); c.rotation_euler=(Vector((0,-4,.4))-c.location).to_track_quat('-Z','Y').to_euler(); c.data.lens=42; sc.camera=c
sc.render.resolution_x,sc.render.resolution_y=1600,800; sc.render.filepath=sys.argv[-1]; bpy.ops.render.render(write_still=True)

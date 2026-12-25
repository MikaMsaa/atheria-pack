import bpy
with bpy.data.libraries.load(r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/style/brouillon/cache/C40_fac_paf.blend') as (s,d): d.objects=[n for n in s.objects if 'coupeur0' in n or n.startswith('fusil0')]
sc=bpy.context.scene
for o in d.objects: sc.collection.objects.link(o)
sc.frame_set(20); bpy.context.view_layer.update()
r=next(o for o in d.objects if o.type=='ARMATURE'); print('RIG',r.name,dict((k,str(v)[:40]) for k,v in r.items()),r.scale,r.delta_scale,r.parent)
for b in r.pose.bones:
    q=b.matrix_basis; bouge=(q.to_translation().length>1e-4) or q.to_quaternion().angle>1e-3
    act=[c.type+('' if c.mute or c.influence==0 else '*') for c in b.constraints]
    print('OS',b.name,'<',b.parent.name if b.parent else None,tuple(round(x,2) for x in b.bone.head_local),'BOUGE' if bouge else '',b.rotation_mode,act)
for o in d.objects:
    if o.type!='ARMATURE': print('OBJ',o.name,o.type,'cache' if o.hide_render else 'VIS',o.parent.name if o.parent else None,o.parent_bone,[m.type for m in o.modifiers],tuple(round(x,2) for x in o.dimensions))

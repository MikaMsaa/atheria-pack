# banc d'equipements : chaque joueur avec plusieurs tenues Fracture Point, vue de face 3/4
import bpy,sys,os
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import tlib; from tlib import *
tlib.DON.update(Yad=('pvpa','coupeur0'),Wah=('pvpa','coupeur1'),Kav=('pvpa','coupeur2'))
sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE'; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes[0].inputs[0].default_value=(.6,.65,.75,1); sc.view_settings.view_transform='Standard'
su=bpy.data.lights.new('s','SUN'); su.energy=2.5; so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); so.rotation_euler=(.8,-.2,-.4); sc.eevee.taa_render_samples=8
charger(['Yad','Wah','Kav'])
T=dict(Yad=[(),('gilet:beta7_slate','epaules:beta7_shoulderpads_slate'),('gilet:nato_shturmovik2','casque:nato_shturmovik2','epaules:nato_shturmovik2_shoulderpads'),('gilet:beta7_nvg_slate','casque:beta7_nvg_slate'),('gilet:killa','casque:killa'),('gilet:nato_ukr','casque:nato_ukr'),('casque:balaclava_open_face@balaclavas','gilet:sso_squad_leader')],
 Wah=[(),('gilet:tagilla','casque:tagilla'),('gilet:shturmovikv2','casque:shturmovikv2'),('gilet:sso_machine_gunner','casque:sso_machine_gunner','epaules:sso_shoulderpads'),('gilet:squad_lider_ru','casque:squad_lider_ru'),('gilet:ratnik_variant','casque:ratnik_variant'),('gilet:sso_soldier','casque:sso_soldier','epaules:sso_shoulderpads')],
 Kav=[(),('gilet:fsb_machine_gunner','casque:fsb_machine_gunner'),('gilet:mashinegunner_ru','casque:mashinegunner_ru','epaules:mashinegunner_ru_shoulderpads'),('gilet:nato_mg_woodland','casque:nato_mg_woodland','epaules:nato_mg_shoulderpads'),('gilet:nato_shturmovik_woodland','casque:nato_shturmovik_woodland'),('gilet:insurgency_commander','casque:insurgency_commander','epaules:insurgency_commander_shoulderpads'),('gilet:iz_machine_gunner','casque:fsb_panama')])
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c; sc.render.resolution_x=300; sc.render.resolution_y=340; c.data.lens=70; sc.render.film_transparent=False
for i,(n,L) in enumerate(T.items()):
    r=RIG[n]; ps.poser(r,dict(),(i*5,0,0),-22); base={o:(o.hide_render) for o in ps.objets(r)}
    for j,q in enumerate(L):
        for o in list(ps.objets(r)):
            if o.get('fp'): bpy.data.objects.remove(o)
        for o,h in base.items(): o.hide_render=o.hide_viewport=h
        try: eq(r,q)
        except Exception as x: print('RATE',n,q,x)
        bpy.context.view_layer.update(); c.location=(i*5,-4.6,1.6); c.rotation_euler=(Vector((i*5,0,1.25))-c.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{ICI}/essais/eq_{i}_{j}.png'; bpy.ops.render.render(write_still=True)

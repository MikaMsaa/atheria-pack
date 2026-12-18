import bpy
sc = bpy.context.scene
o = next(o for o in sc.objects if o.name.startswith('mc_r30_cendre') and o.type == 'MESH')
print('INSP3 cons', [(c.type, getattr(c, 'target', None) and c.target.name) for c in o.constraints], 'mods', [m.type for m in o.modifiers], 'anim', o.animation_data and o.animation_data.action and [f.data_path for f in o.animation_data.action.fcurves][:8] if hasattr(o.animation_data.action,'fcurves') else None)
m = o.active_material
for n in m.node_tree.nodes: print('INSP3 node', n.type, n.name, [(i.name, i.is_linked) for i in n.inputs][:4])
print('INSP3 blend', getattr(m, 'surface_render_method', None), getattr(m,'blend_method',None))
ds = o.animation_data and o.animation_data.drivers; print('INSP3 drivers', ds and [d.data_path for d in ds])
md = m.animation_data; print('INSP3 mat anim', md and md.action and md.action.name)
print('INSP3 par', o.parent and o.parent.name, 'hide', o.hide_render, o.visible_camera)

exec(open(r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/img5_avion/v2/img5_pre.py', encoding='utf-8').read())
_prep0 = prepare
def prepare(sc):
    _prep0(sc); sc.frame_set(49); dg = bpy.context.evaluated_depsgraph_get()
    def carte(x0, x1, y0, y1, pas, nom):
        print('CARTE', nom, x0, x1, y0, y1, pas, flush=True)
        y = y1
        while y >= y0:
            row = ''; x = x0
            while x <= x1:
                h = sc.ray_cast(dg, Vector((x, y, 400)), Vector((0, 0, -1)))
                if not h[0]: c = ' '
                elif 'water' in h[4].name: c = '~'
                else:
                    z = h[1].z; c = '.' if z < 18 else ('-' if z < 19.5 else ('=' if z < 25 else ('#' if z < 40 else '@')))
                row += c; x += pas
            print('CARTE|' + row, flush=True); y -= pas
    carte(-100, 60, -90, 70, 4, 'jetee')
    carte(-150, 600, -1100, 100, 20, 'baie')

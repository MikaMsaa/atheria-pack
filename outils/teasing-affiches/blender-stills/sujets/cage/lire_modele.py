# Lit createBodyLayer() dans la sortie javap -c du modele Spore -> JSON (arbre de parties, cubes)
import re, json, sys
src, dst = sys.argv[1], sys.argv[2]
L = open(src, encoding='utf-8', errors='replace').read().splitlines()
i0 = next(i for i, l in enumerate(L) if 'createBodyLayer()' in l)
i1 = next(i for i in range(i0 + 2, len(L)) if re.match(r'^  [a-z].*\(', L[i]))
st, loc = [], {}
parts = {'__root__': {'name': '__root__', 'cubes': [], 'pose': [0]*6, 'kids': []}}
cnt = 0
for l in L[i0:i1]:
    m = re.match(r'^\s+\d+: (\w+)\s*(.*)$', l)
    if not m: continue
    op, rest = m.groups()
    cm = rest.split('//', 1)[1].strip() if '//' in rest else ''
    if op in ('ldc', 'ldc_w'):
        if cm.startswith('float'): st.append(float(cm.split()[1].rstrip('f')))
        elif cm.startswith('String'): st.append(('S', cm.split(None, 1)[1]))
        elif cm.startswith('int'): st.append(int(cm.split()[1]))
        else: raise SystemExit('ldc ? ' + l)
    elif op.startswith('fconst_'): st.append(float(op[-1]))
    elif op.startswith('iconst_'): st.append(int(op[-1]) if op[-1] != '1' or op != 'iconst_m1' else -1)
    elif op in ('bipush', 'sipush'): st.append(int(rest.split()[0]))
    elif op == 'fneg': st.append(-st.pop())
    elif op.startswith('astore'):
        k = op.split('_')[1] if '_' in op else rest.split()[0]; loc[k] = st.pop()
    elif op.startswith('aload'):
        k = op.split('_')[1] if '_' in op else rest.split()[0]; st.append(loc[k])
    elif op == 'new':
        st.append(('NEW', cm))
    elif op == 'dup': st.append(st[-1])
    elif op == 'invokespecial':
        if 'MeshDefinition."<init>"' in cm: st.pop(); st.pop(); st.append('MESH')
        elif 'CubeDeformation."<init>":(F)V' in cm:
            v = st.pop(); st.pop(); st.pop(); st.append(('DEF', v))
        elif 'CubeDeformation."<init>":(FFF)V' in cm:
            c = st.pop(); b = st.pop(); a = st.pop(); st.pop(); st.pop(); st.append(('DEF', a))
        else: raise SystemExit('special ? ' + l)
    elif op in ('invokestatic', 'invokevirtual'):
        if 'MeshDefinition.getRoot' in cm: st.pop(); st.append('__root__')
        elif 'CubeListBuilder.create' in cm: st.append({'cubes': [], 'tex': (0, 0), 'mirror': False})
        elif 'CubeListBuilder.texOffs' in cm:
            v = st.pop(); u = st.pop(); b = st[-1]; b['tex'] = (u, v)
        elif 'CubeListBuilder.mirror:()' in cm: st[-1]['mirror'] = True
        elif 'CubeListBuilder.mirror:(Z)' in cm: f = st.pop(); st[-1]['mirror'] = bool(f)
        elif 'CubeListBuilder.addBox:(FFFFFFLnet/minecraft/client/model/geom/builders/CubeDeformation;)' in cm:
            d = st.pop(); a = [st.pop() for _ in range(6)][::-1]; b = st[-1]
            b['cubes'].append({'o': a[:3], 's': a[3:], 'uv': list(b['tex']), 'inf': d[1], 'mir': b['mirror']})
        elif 'CubeListBuilder.addBox:(FFFFFFLnet/minecraft/client/model/geom/builders/CubeDeformation;Z)' in cm:
            mi = st.pop(); d = st.pop(); a = [st.pop() for _ in range(6)][::-1]; b = st[-1]
            b['cubes'].append({'o': a[:3], 's': a[3:], 'uv': list(b['tex']), 'inf': d[1], 'mir': bool(mi)})
        elif 'CubeListBuilder.addBox:(FFFFFF)' in cm:
            a = [st.pop() for _ in range(6)][::-1]; b = st[-1]
            b['cubes'].append({'o': a[:3], 's': a[3:], 'uv': list(b['tex']), 'inf': 0.0, 'mir': b['mirror']})
        elif 'PartPose.offsetAndRotation' in cm:
            a = [st.pop() for _ in range(6)][::-1]; st.append(('POSE', a))
        elif 'PartPose.offset:' in cm:
            a = [st.pop() for _ in range(3)][::-1]; st.append(('POSE', a + [0, 0, 0]))
        elif 'PartDefinition.addOrReplaceChild' in cm:
            pose = st.pop(); b = st.pop(); name = st.pop(); par = st.pop()
            nm = name[1]
            if nm in parts: nm = nm + '#%d' % cnt
            cnt += 1
            parts[nm] = {'name': name[1], 'cubes': b['cubes'], 'pose': pose[1], 'kids': []}
            parts[par]['kids'].append(nm); st.append(nm)
        elif 'LayerDefinition.create' in cm:
            h = st.pop(); w = st.pop(); st.pop(); tex = (w, h); st.append('LD')
        else: raise SystemExit('invoke ? ' + l)
    elif op == 'getstatic':
        if 'PartPose.ZERO' in cm: st.append(('POSE', [0]*6))
        else: raise SystemExit('getstatic ? ' + l)
    elif op == 'areturn': break
    else: raise SystemExit('op ? ' + l)
json.dump({'tex': tex, 'parts': parts}, open(dst, 'w'), indent=1)
print('parties', len(parts), 'cubes', sum(len(p['cubes']) for p in parts.values()), 'tex', tex)

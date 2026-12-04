# Analyse un enregistrement JFR : qui occupe le fil de rendu et le fil serveur (echantillons d'execution).
# Usage : python -I analyse_jfr.py <fichier.jfr>
import subprocess, sys, re, collections
JFR = r'C:\Program Files\Java\jdk-21\bin\jfr.exe'
txt = subprocess.run([JFR, 'print', '--events', 'jdk.ExecutionSample', '--stack-depth', '40', sys.argv[1]], capture_output=True, text=True, encoding='utf8', errors='ignore').stdout
evs = txt.split('jdk.ExecutionSample {')[1:]
print('echantillons', len(evs))
GROUPES = [('MTS vehicules', r'minecrafttransportsimulator|mcinterface1211'), ('Easy NPC', r'easynpc|easy_npc'), ('Distant Horizons', r'distanthorizons'), ('Iris/Sodium', r'irisshaders|caffeinemc|sodium'),
           ('Essential', r'gg\.essential'), ('Xaero', r'xaero'), ('KubeJS/Rhino', r'latvian|rhino'), ('Create', r'simibubi|create\.'), ('EMF/ETF', r'traben'), ('First person/3D skin', r'tr7zw'),
           ('atheria', r'fr\.atheria'), ('Spore', r'spore'), ('First Aid', r'firstaid'), ('Jade', r'snownee'), ('TACZ', r'tacz'), ('Subtle effects', r'subtle'), ('Entity culling', r'entityculling'), ('ImmediatelyFast', r'immediatelyfast'),
           ('rendu entites vanilla', r'EntityRenderDispatcher|LivingEntityRenderer'), ('blocs-entites client', r'tickBlockEntities|BlockEntityRenderDispatcher'), ('particules', r'ParticleEngine'), ('HUD/GUI', r'Gui\.render|GuiGraphics'), ('chunks/terrain', r'LevelRenderer|SectionRenderDispatcher|chunk')]
par_fil = collections.defaultdict(list)
for e in evs:
    m = re.search(r'sampledThread = "([^"]*)"', e)
    fil = m.group(1) if m else '?'
    frames = [l.strip() for l in e.split('stackTrace = [')[1].split(']')[0].split('\n') if l.strip()] if 'stackTrace = [' in e else []
    par_fil[fil].append(frames)
tot = sum(len(v) for v in par_fil.values())
print('--- fils les plus actifs')
for f, v in sorted(par_fil.items(), key=lambda x: -len(x[1]))[:10]: print(f'{len(v):5d} {100*len(v)/tot:5.1f} %  {f}')
for cible in ('Render thread', 'Server thread'):
    v = par_fil.get(cible, [])
    if not v: continue
    print(f'--- {cible} : {len(v)} echantillons ; part par groupe (un echantillon compte pour chaque groupe present dans sa pile)')
    c = collections.Counter(); premier = collections.Counter(); haut = collections.Counter()
    for fr in v:
        s = '\n'.join(fr)
        for nom, rx in GROUPES:
            if re.search(rx, s): c[nom] += 1
        for l in fr:
            g = next((nom for nom, rx in GROUPES[:18] if re.search(rx, l)), None)
            if g: premier[g] += 1; break
        else: premier['(vanilla / autre)'] += 1
        if fr: haut[re.sub(r'\s+line:.*', '', fr[0])[:110]] += 1
    for k, n in c.most_common(14): print(f'   {100*n/len(v):5.1f} %  {k}')
    print('   -- mod le plus profond dans la pile (celui qui travaille vraiment)')
    for k, n in premier.most_common(10): print(f'   {100*n/len(v):5.1f} %  {k}')
    print('   -- methodes en tete')
    for k, n in haut.most_common(8): print(f'   {100*n/len(v):5.1f} %  {k}')

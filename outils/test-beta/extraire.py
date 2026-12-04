# Extrait du pack (worktree de main) les donnees du test beta : quetes, dialogues, PNJ, commandes, objets.
# Usage : python -I extraire.py <racine_pack> <sortie_js> <sortie_json>
import json, re, sys, glob, os

RAC, SORTIE_JS, SORTIE_JSON = sys.argv[1], sys.argv[2], sys.argv[3]

# --- mini lecteur SNBT (format FTB Quests)
class Lecteur:
    def __init__(s, t): s.t = t; s.i = 0
    def blanc(s):
        while s.i < len(s.t):
            c = s.t[s.i]
            if c in ' \t\r\n,': s.i += 1
            elif c == '#':
                while s.i < len(s.t) and s.t[s.i] != '\n': s.i += 1
            else: break
    def valeur(s):
        s.blanc(); c = s.t[s.i]
        if c == '{': return s.objet()
        if c == '[': return s.liste()
        if c == '"': return s.chaine()
        return s.atome()
    def chaine(s):
        s.i += 1; r = []
        while True:
            c = s.t[s.i]
            if c == '\\': r.append(s.t[s.i + 1]); s.i += 2; continue
            if c == '"': s.i += 1; return ''.join(r)
            r.append(c); s.i += 1
    def atome(s):
        m = re.compile(r'[^\s,\]\}]+').match(s.t, s.i); v = m.group(0); s.i = m.end()
        if v in ('true', 'false'): return v == 'true'
        m2 = re.fullmatch(r'(-?[0-9.]+(?:[eE]-?[0-9]+)?)[dDfFlLbBsS]?', v)
        if m2:
            n = m2.group(1)
            return float(n) if ('.' in n or 'e' in n.lower()) else int(n)
        return v
    def objet(s):
        s.i += 1; o = {}
        while True:
            s.blanc()
            if s.t[s.i] == '}': s.i += 1; return o
            if s.t[s.i] == '"': k = s.chaine()
            else:
                m = re.compile(r'[^\s:]+').match(s.t, s.i); k = m.group(0); s.i = m.end()
            s.blanc(); assert s.t[s.i] == ':', (k, s.t[s.i:s.i + 40]); s.i += 1
            o[k] = s.valeur()
    def liste(s):
        s.i += 1; l = []
        s.blanc()
        if re.match(r'[BIL];', s.t[s.i:s.i + 2]): s.i += 2
        while True:
            s.blanc()
            if s.t[s.i] == ']': s.i += 1; return l
            l.append(s.valeur())

def snbt(f): return Lecteur(open(f, encoding='utf8').read()).valeur()

Q = os.path.join(RAC, 'config', 'ftbquests', 'quests')
lang = open(os.path.join(Q, 'lang', 'fr_fr.snbt'), encoding='utf8').read()
def titre(qid, sorte='quest'):
    m = re.search(sorte + r'\.' + qid + r'\.title: "((?:[^"\\]|\\.)*)"', lang)
    return m.group(1) if m else ''

objets, commandes, quetes = set(), [], []
def objet_de(x):
    if isinstance(x, dict):
        i = x.get('id')
        if isinstance(i, str) and ':' in i: objets.add(i); return i
    return None

for f in sorted(glob.glob(os.path.join(Q, 'chapters', '*.snbt'))):
    ch = snbt(f); nom = os.path.basename(f)[:-5]
    for q in ch.get('quests', []):
        e = {'ch': nom, 'id': q['id'], 'titre': titre(q['id']), 'deps': q.get('dependencies', []), 'taches': [], 'cmds': [], 'objets': [],
             'cache': bool(q.get('hide_until_deps_visible') or q.get('invisible'))}
        for t in q.get('tasks', []):
            d = {'type': t.get('type'), 'id': t.get('id')}
            if t.get('type') == 'item':
                d['item'] = objet_de(t.get('item')) or (t.get('item') if isinstance(t.get('item'), str) else None)
                if isinstance(d['item'], str) and ':' in d['item']: objets.add(d['item'])
                d['count'] = t.get('count', 1); d['consume'] = bool(t.get('consume_items'))
                if isinstance(t.get('item'), dict) and t['item'].get('components'): d['comp'] = True
            for k in ('stage', 'entity', 'stat', 'value', 'structure', 'biome', 'dimension', 'advancement', 'value'):
                if k in t: d[k] = t[k]
            e['taches'].append(d)
        for r in q.get('rewards', []):
            if r.get('type') == 'item':
                i = objet_de(r.get('item'))
                if i: e['objets'].append(i)
            if r.get('type') == 'command':
                e['cmds'].append(r.get('command')); commandes.append({'src': 'quete ' + nom + ' ' + q['id'] + ' ' + e['titre'], 'cmd': r.get('command')})
        quetes.append(e)

# --- dialogues
dialogues = {}
for f in sorted(glob.glob(os.path.join(RAC, 'kubejs', 'data', 'atheria', 'atheria_dialogues', '*.json'))):
    did = os.path.basename(f)[:-5]
    d = json.load(open(f, encoding='utf8'))
    donne = {}
    def actions(lst, ou):
        for a in lst or []:
            c = a.get('commande')
            if c:
                commandes.append({'src': 'dialogue ' + did + ' ' + ou, 'cmd': c})
                m = re.match(r'tag \{joueur\} add (\S+)', c)
                if m: donne.setdefault(m.group(1), ou)
                for m2 in re.finditer(r'\bgive \{joueur\} ([a-z0-9_.-]+:[a-z0-9_./-]+)', c): objets.add(m2.group(1))
            if a.get('tag'): donne.setdefault(a['tag'], ou)
    for n, v in d['noeuds'].items():
        actions(v.get('actions'), n)
        for k, c in enumerate(v.get('choix', [])):
            actions(c.get('actions'), n + '#' + str(k + 1))
    dialogues[did] = {'nom': d['pnj'].get('nom', did), 'donne': donne}

# --- cinematiques
for f in glob.glob(os.path.join(RAC, 'kubejs', 'data', 'atheria', 'atheria_cinematiques', '*.json')):
    d = json.load(open(f, encoding='utf8'))
    for c in d.get('commandes_fin', []) or []:
        commandes.append({'src': 'cinematique ' + os.path.basename(f), 'cmd': c})

# --- PNJ de quete (atheria_pnj_quete.js)
pnj = []
t = open(os.path.join(RAC, 'kubejs', 'server_scripts', 'atheria_pnj_quete.js'), encoding='utf8').read()
for m in re.finditer(r"\['((?:dialogue|enfant)\.[a-z0-9_]+)', (-?[0-9.]+), (-?[0-9.]+), (-?[0-9.]+), (-?[0-9.]+)\],\s*// ([^\n]*)", t):
    pnj.append({'tag': m.group(1), 'x': float(m.group(2)), 'y': float(m.group(3)), 'z': float(m.group(4)), 'regard': float(m.group(5)), 'note': m.group(6).strip()})

# --- etapes de quete obtenues par dialogue
qui_donne = {}
for did, d in dialogues.items():
    for tag, ou in d['donne'].items(): qui_donne.setdefault(tag, []).append([did, ou])

donnees = {'quetes': quetes, 'dialogues': dialogues, 'pnj': pnj, 'commandes': commandes, 'objets': sorted(objets), 'qui_donne': qui_donne}
json.dump(donnees, open(SORTIE_JSON, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
open(SORTIE_JS, 'w', encoding='utf8').write('// genere par outils/test-beta/extraire.py - ne pas modifier\nvar BETA_D = ' + json.dumps(donnees, ensure_ascii=False) + '\n')
etapes = set()
for q in quetes:
    for tch in q['taches']:
        if tch['type'] == 'gamestage': etapes.add(tch['stage'])
sans = sorted(s for s in etapes if s not in qui_donne)
print('quetes', len(quetes), 'dialogues', len(dialogues), 'pnj', len(pnj), 'commandes', len(commandes), 'objets', len(objets))
print('etapes de quete', len(etapes), 'sans dialogue qui les donne', len(sans))
print(' '.join(sans))

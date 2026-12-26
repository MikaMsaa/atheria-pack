# Définitions MTS du scooter, de la moto de route et du vélo, à partir de celles de la moto tout-terrain (moto_json.py).
# Usage : deux_roues_json.py <dossier atheriavh>
import copy, json, os, sys
import moto_json as T, moto_scooter as SC, moto_route as RT, velo as VL
from moto_json import anim, vu, son, tr, lampe, boite
MASC = {'_rouge': 'rouge', '_bleu': 'bleu', '_blanc': 'blanc', '_vert': 'vert', '_noir': 'noir', '_sable': 'sable', '_rouille': 'rouillé', '_brulee': 'brûlé'}
klaxon = lambda n: son(n, [vu('horn')])


def machine(G, nom, noms, desc, sante, prix, mot, roue, moteur, pm, pilote, passager, coll, phare, bequille, lean):
    """G : module du modèle ; pm : position du moteur ; pilote, passager : (z, y) de l'assise."""
    v = copy.deepcopy(T.vehicule)
    v['general'] = {'description': desc, 'health': sante, 'materialLists': [prix]}; v['motorized'].update(mot)
    r = dict(T.roue, minValue=G.R * 2 - 0.05, maxValue=G.R * 2 + 0.05, defaultPart='atheriavh:' + roue, customTypes=[roue])
    v['parts'] = [dict(r, pos=[0.0, G.R, G.ZAV], turnsWithSteer=True, applyAfter='fourche'), dict(r, pos=[0.0, G.R, G.ZAR], applyAfter='cadre' if G is VL else 'bras'),
                  T.place(*pilote, [0.9, 0.0, pilote[0]], isController=True)] + ([T.place(*passager, [-0.9, 0.0, passager[0]])] if passager else []) + [
                  {'pos': pm, 'minValue': 0.05, 'maxValue': 1.0, 'defaultPart': 'atheriavh:' + moteur, 'types': ['engine_car'], 'customTypes': [moteur], 'linkedParts': [1, 2], 'applyAfter': 'cadre' if moteur != 'moteur_scooter' else 'bras'}]
    v['collisionGroups'][0]['collisions'], v['collisionGroups'][1]['collisions'] = coll
    v['definitions'] = [{'subName': s, 'name': f'{nom} {noms[s]}', 'extraMaterialLists': [[]]} for s in G.VARIANTES]
    penche = lambda: anim('p_brake', (0, 0, -lean), duration=10); braque = anim('rudder', [-0.55 * c for c in G.AX.d], G.TETE)
    ressort = [penche(), anim('brake', (1.2, 0, 0), (0, G.R, G.ZAR), duration=4)]; fourche = [penche(), braque]
    p, larg, long = phare
    av = lambda: [{'pos': p, 'axis': [0.0, -0.05, 1.0], 'flareHeight': 0.4, 'flareWidth': 0.4, 'beamDiameter': larg, 'beamLength': long}]
    lum = [lampe('&headlights', 'FFFFFF', 'headlight', av()), lampe('&brakelights', 'FF0000', 'brake')]; obj = [('cadre', ressort), ('&brakelights', ressort), ('bras', [penche()]), ('fourche', fourche), ('&headlights', fourche)]
    if G is not VL: lum.append(lampe('&compteurs', 'FFFFFF', 'headlight')); obj.append(('&compteurs', fourche))
    v['rendering'].update(lightObjects=lum, animatedObjects=[{'objectName': o, 'animations': a} for o, a in obj if o != 'bras' or G is not VL] +
                          [{'objectName': 'bequille', 'animations': [penche(), anim('p_brake', (85, 0, 0), bequille, offset=-85, duration=8)]}],
                          sounds=[klaxon('sonnette_velo' if G is VL else 'klaxon_moto')])
    animes = {o['objectName'] for o in v['rendering']['animatedObjects']}
    assert all(q.get('applyAfter') in animes for q in v['parts']), 'applyAfter sans animation : le serveur plante'
    return v


def bloc(nom, type_, titre, desc, sante, prix, masse, sons, pot=None, **e):
    m = copy.deepcopy(T.moteur); m['generic'].update(customType=nom, mass=masse); m['engine'].update(e, type=type_)
    m['general'] = {'description': desc, 'health': sante, 'materialLists': [prix]}; m['definitions'][0]['name'] = titre; m['rendering']['sounds'] = sons
    if pot: m['rendering']['particles'][0].update(pos=pot, scale=0.10, toScale=0.55)
    else: m['rendering'].pop('particles')
    return m


def pneu(nom, titre, desc, G, larg, prix, sante=40, **g):
    p = copy.deepcopy(T.pneu); p['generic']['customType'] = nom; p['general'] = {'description': desc, 'health': sante, 'materialLists': [prix]}
    p['ground'].update(width=larg, height=round(G.R * 2, 3), flatHeight=round(G.R * 1.6, 3), climbHeight=g.pop('climbHeight', 1.5), **{k: x for k, x in g.items() if k != 'terre'})
    if 'terre' in g: p['ground'].pop('terre', None); p['ground']['frictionModifiers'].update({'sand': -g['terre'], 'grass': -g['terre'] * .8, 'dirt': -g['terre'] * .6, 'gravel': -g['terre'] * .7, 'snow': -g['terre'] * 1.2})
    p['definitions'][0]['name'] = titre; return p


FE, CU = 'tags:ingots/iron:', 'minecraft:leather:'
def tours(ral, ch, a, b, demarre=1.0):       # ralenti et charge se croisent entre a et b tours
    k = 1 / (b - a)
    return [son('moto_demarre', [vu('engine_running')], False), son('moto_arret', [vu('engine_running', 0.0, 0.0)], False),
            son(ral[0], [vu('engine_powered')], volumeAnimations=tr(-k, b * k), pitchAnimations=tr(ral[1], ral[2])), son(ch[0], [vu('engine_powered')], volumeAnimations=tr(k, -a * k), pitchAnimations=tr(ch[1], ch[2]))]


VEHICULES = {
    'moto_scooter': machine(SC, 'Scooter de ville', MASC, "Scooter de ville : il boit très peu, se faufile partout et porte un cageot. Pas fait pour quitter la route.", 60, [FE + '8', CU + '2'],
        {'emptyMass': 95, 'fuelCapacity': 1500, 'axleRatio': 2.5, 'dragCoefficient': 0.45, 'maxTiltAngle': 26.0, 'brakingFactor': 0.20}, 'roue_scooter', 'moteur_scooter', [0.0, 0.28, -0.30],
        (-0.28, 0.70), (-0.64, 0.74), ([boite(0.62, 0.52, 0.45, 0.80), boite(0.52, 0.05, 0.45, 0.60), boite(0.62, -0.55, 0.45, 0.80)], [boite(0.90, 0.50, 0.4, 0.35), boite(0.80, -0.45, 0.4, 0.35)]),
        ([0.0, 0.83, 0.60], 3.2, 7.0), (0.12, 0.25, 0.02), 7),
    'moto_route': machine(RT, 'Moto de route', T.NOMS, "Moto de route à deux cylindres : la plus rapide sur le bitume, mais fragile et capricieuse dans la terre.", 50, [FE + '14', CU + '2'],
        {'emptyMass': 170, 'fuelCapacity': 3500, 'axleRatio': 2.35, 'dragCoefficient': 0.24, 'maxTiltAngle': 38.0, 'brakingFactor': 0.28, 'crashSpeedMin': 12, 'crashSpeedMax': 40, 'crashSpeedDestroyed': 55}, 'roue_route', 'moteur_bicylindre', [0.0, 0.42, 0.07],
        (-0.34, 0.71), (-0.70, 0.83), ([boite(0.66, 0.68, 0.5, 0.80), boite(0.60, 0.10, 0.45, 0.80), boite(0.62, -0.55, 0.45, 0.70)], [boite(0.92, 0.55, 0.4, 0.35), boite(0.85, -0.55, 0.4, 0.35)]),
        ([0.0, 0.80, 0.73], 4.0, 11.0), (0.12, 0.24, -0.10), 9),
    'velo': machine(VL, 'Vélo', MASC, "Vélo de ville : pas d'essence, pas de bruit, les infectés ne l'entendent pas. Il fatigue un peu les jambes.", 30, [FE + '4', CU + '1'],
        {'emptyMass': 18, 'steeringForceIgnoresSpeed': True, 'steeringForceFactor': 0.45, 'fuelCapacity': 0, 'axleRatio': 2.4, 'dragCoefficient': 0.6, 'maxTiltAngle': 24.0, 'brakingFactor': 0.16, 'crashSpeedMin': 12, 'crashSpeedMax': 30, 'crashSpeedDestroyed': 45}, 'roue_velo', 'pedalier', list(map(float, VL.BOITIER)),
        (-0.24, 0.86), None, ([boite(0.70, 0.52, 0.4, 0.75), boite(0.60, 0.05, 0.35, 0.60), boite(0.62, -0.45, 0.4, 0.75)], [boite(0.90, 0.42, 0.35, 0.35), boite(0.85, -0.40, 0.35, 0.35)]),
        ([0.0, 0.785, 0.60], 2.4, 5.0), (0.055, 0.30, -0.30), 8),
}
PIECES = {
    'moteur_scooter': bloc('moteur_scooter', 'normal', 'Moteur de scooter', "Petit moteur couché, très sobre.", 50, ['minecraft:iron_ingot:5', 'mts:mtsofficialpack.sparkplug:1', 'mts:mtsofficialpack.piston:1'], 25,
        tours(('scooter_ralenti', .00045, .28), ('scooter_charge', .00017, .15), 1800, 4200), [-0.125, 0.04, -0.62], maxRPM=8000, maxSafeRPM=7000, revlimitRPM=6900, idleRPM=1500, fuelConsumption=0.16,
        gearRatios=[-9.0, 0.0, 4.6, 3.3, 2.5, 2.0], upShiftRPM=[9000, 9000, 5400, 5600, 5800, 9000], downShiftRPM=[0, 0, 0, 2400, 3000, 3400]),
    'moteur_bicylindre': bloc('moteur_bicylindre', 'normal', 'Moteur bicylindre', "Moteur de route à deux cylindres. Il monte haut dans les tours et boit en conséquence.", 60, ['minecraft:iron_ingot:10', 'mts:mtsofficialpack.sparkplug:2', 'mts:mtsofficialpack.piston:2'], 55,
        tours(('route_ralenti', .00050, .35), ('route_charge', .000135, .20), 1900, 4300), [-0.178, 0.0, -0.93], maxRPM=11000, maxSafeRPM=9600, revlimitRPM=9500, idleRPM=1300, fuelConsumption=0.62,
        gearRatios=[-9.0, 0.0, 4.0, 2.9, 2.2, 1.75, 1.45, 1.2], upShiftRPM=[11000, 11000, 7600, 7700, 7800, 7900, 8000, 11000], downShiftRPM=[0, 0, 0, 3600, 4300, 4700, 5000, 5200]),
    # le pédalier est un moteur sans carburant : ni essence, ni fumée, ni bruit de moteur (voir atheria_deux_roues.js)
    'pedalier': bloc('pedalier', 'magic', 'Pédalier', "Manivelles, plateau et pédales de vélo.", 40, ['minecraft:iron_ingot:3'], 4,
        [son('velo_chaine', [vu('engine_powered')], volumeAnimations=[anim('speed', (0, 0.05, 0), type='translation', clampMax=0.22)], pitchAnimations=[anim('speed', (0, 0.09, 0), type='translation', offset=0.45)])],
        maxRPM=3000, maxSafeRPM=2800, revlimitRPM=-1, idleRPM=200, startRPM=100, stallRPM=0, fuelConsumption=0.10, shiftSpeed=6,
        gearRatios=[-13.0, 0.0, 4.4, 3.0, 2.2], upShiftRPM=[3000, 3000, 2000, 2100, 3000], downShiftRPM=[0, 0, 0, 900, 1100]),
    'roue_scooter': pneu('roue_scooter', 'Roue de scooter', "Petite roue de scooter, gravée pour la ville.", SC, 0.11, ['minecraft:iron_ingot:2', 'minecraft:black_wool:1', 'minecraft:leather:1'], terre=0.16),
    'roue_route': pneu('roue_route', 'Roue de moto de route', "Roue coulée et pneu lisse. Parfaite sur le bitume, pénible dans l'herbe.", RT, 0.15, ['minecraft:iron_ingot:3', 'minecraft:black_wool:2', 'minecraft:leather:1'], motiveFriction=1.5, lateralFriction=2.0, terre=0.26),
    'roue_velo': pneu('roue_velo', 'Roue de vélo', "Roue à rayons, légère, avec son catadioptre.", VL, 0.06, ['minecraft:iron_ingot:1', 'minecraft:string:3', 'minecraft:leather:1'], 25, motiveFriction=1.4, lateralFriction=2.2, terre=0.10),
}
p = PIECES['pedalier']; tourne = lambda: anim('engine_driveshaft_rotation', (0.385, 0, 0))
p['rendering']['animatedObjects'] = [{'objectName': 'pedalier', 'animations': [tourne()]}] + [
    {'objectName': n, 'animations': [tourne(), anim('engine_driveshaft_rotation', (-0.385, 0, 0), (0, 0, z))]} for n, z in (('pedale_g', 0.165), ('pedale_d', -0.165))]
VEHICULES['velo']['parts'][-1]['minValue'] = 0.0
# listes vides : sans elles, Immersive Vehicles ajoute au vélo ses fumées de pneu, ses fuites d'huile et ses crissements de voiture
p['rendering']['particles'] = []; PIECES['roue_velo']['rendering'].update(particles=[], sounds=[])

if __name__ == '__main__':
    out = sys.argv[1]
    for d, l in (('vehicles', VEHICULES), ('parts', PIECES)):
        os.makedirs(f'{out}/jsondefs/{d}', exist_ok=True)
        for n, o in l.items(): json.dump(o, open(f'{out}/jsondefs/{d}/{n}.json', 'w'), indent=1)
    # klaxon pour les véhicules maison qui n'en avaient pas : la touche H ne faisait rien
    for n in ('berline', 'pickup', 'fourgon', 'ambulance', 'camion', 'bus', 'moto_trail'):
        q = f'{out}/jsondefs/vehicles/{n}.json'
        if not os.path.exists(q): continue
        o = json.load(open(q)); s = o['rendering'].setdefault('sounds', [])
        for c in (c for l in o['rendering']['lightObjects'] if n != 'moto_trail' and l['objectName'] == '&headlights' for c in l['blendableComponents']): c.update(beamDiameter=1.1, beamLength=8.0)   # deux faisceaux fins qui ne se croisent plus
        if not any('klaxon' in x['name'] for x in s): s.append(klaxon('klaxon_moto' if n == 'moto_trail' else 'klaxon_voiture'))
        json.dump(o, open(q, 'w'), indent=1)

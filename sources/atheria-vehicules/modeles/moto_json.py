# Définitions MTS de la moto : véhicule, moteur, roue. Usage : moto_json.py <dossier atheriavh>
import json, os, sys
from moto_trail import TETE, AXE, ZAV, ZAR, R, VARIANTES
NOMS = {'_rouge': 'rouge', '_bleu': 'bleue', '_blanc': 'blanche', '_vert': 'verte', '_noir': 'noire', '_sable': 'sable', '_rouille': 'rouillée', '_brulee': 'brûlée'}


def anim(v, axe, centre=(0, 0, 0), type='rotation', **k):
    return dict(animationType=type, variable=v, centerPoint=[round(c, 4) for c in centre], axis=[round(c, 4) for c in axe], **k)
def vu(v, a=1.0, b=1.0): return {'animationType': 'visibility', 'variable': v, 'clampMin': a, 'clampMax': b}


# à l'arrêt, frein de stationnement serré : la machine repose sur sa béquille, penchée de 9 degrés à gauche
penche = lambda: anim('p_brake', (0, 0, -9), duration=10)
plonge = lambda: anim('brake', (1.2, 0, 0), (0, R, ZAR), duration=4)
braque = lambda: anim('rudder', [-0.55 * c for c in AXE], TETE)
ressort = [penche(), plonge()]
fourche = [penche(), braque()]
roue = {'minValue': 0.6, 'maxValue': 0.7, 'defaultPart': 'atheriavh:roue_trail', 'types': ['ground_wheel'], 'customTypes': ['roue_trail']}
place = lambda z, y, dis, **k: dict(pos=[0.0, y, z], defaultPart='mts:invisible_seat', types=['seat'], isPermanent=True, isExterior=True, dismountPos=dis,
                                    applyAfter='cadre', playerScale=[0.9, 0.9, 0.9], **k)
lampe = lambda nom, coul, var, comp=(): {'objectName': nom, 'isElectric': True, 'color': coul, 'brightnessAnimations': [anim(var, (0, 1, 0), type='translation')], 'blendableComponents': list(comp)}
boite = lambda y, z, l, h: {'pos': [0.0, y, z], 'width': l, 'height': h}
vehicule = {
    'general': {'description': "Moto tout-terrain à une cylindre : elle passe partout, se faufile entre les épaves et emmène un passager.", 'health': 70,
                'materialLists': [['tags:ingots/iron:10', 'minecraft:leather:2']]},
    'motorized': {'hasHeadlights': True, 'hasOpenTop': True, 'hasNoRadio': True, 'emptyMass': 140, 'fuelCapacity': 2500, 'axleRatio': 2.8, 'brakingFactor': 0.23,
                  'dragCoefficient': 0.35, 'maxTiltAngle': 32.0, 'gravityFactor': 2.5, 'steeringForceFactor': -0.4, 'isRearWheelDrive': True,
                  'crashSpeedMin': 15, 'crashSpeedMax': 45, 'crashSpeedDestroyed': 60, 'litVariable': 'headlight', 'panel': 'mts:default_car'},
    'parts': [
        dict(roue, pos=[0.0, R, ZAV], turnsWithSteer=True, applyAfter='fourche'),
        dict(roue, pos=[0.0, R, ZAR], applyAfter='bras'),
        place(-0.22, 0.77, [0.9, 0.0, -0.2], isController=True),
        place(-0.62, 0.83, [-0.9, 0.0, -0.6]),
        {'pos': [0.0, 0.42, 0.08], 'minValue': 0.05, 'maxValue': 0.6, 'defaultPart': 'atheriavh:moteur_mono', 'types': ['engine_car'], 'customTypes': ['moteur_mono'],
         'linkedParts': [1, 2], 'applyAfter': 'cadre'},
    ],
    'collisionGroups': [
        {'collisions': [boite(0.72, 0.72, 0.5, 0.75), boite(0.62, 0.10, 0.45, 0.80), boite(0.62, -0.50, 0.45, 0.75)], 'collisionTypes': ['entity', 'vehicle', 'attack', 'bullet', 'click']},
        {'collisions': [boite(0.95, 0.60, 0.4, 0.35), boite(0.85, -0.50, 0.4, 0.35)], 'collisionTypes': ['block']},
    ],
    'definitions': [{'subName': v, 'name': f'Moto tout-terrain {NOMS[v]}', 'extraMaterialLists': [[]]} for v in VARIANTES],
    'rendering': {
        'modelType': 'obj',
        'lightObjects': [
            lampe('&headlights', 'FFFFFF', 'headlight', [{'pos': [0.0, 0.90, 0.69], 'axis': [0.0, -0.05, 1.0], 'flareHeight': 0.45, 'flareWidth': 0.45, 'beamDiameter': 3.5, 'beamLength': 9.0}]),
            lampe('&brakelights', 'FF0000', 'brake'), lampe('&compteurs', 'FFFFFF', 'headlight')],
        'animatedObjects': [
            {'objectName': 'cadre', 'animations': ressort}, {'objectName': '&brakelights', 'animations': ressort},
            {'objectName': 'bras', 'animations': [penche()]}, {'objectName': 'fourche', 'animations': fourche},
            {'objectName': '&headlights', 'animations': fourche}, {'objectName': '&compteurs', 'animations': fourche},
            {'objectName': 'bequille', 'animations': [penche(), anim('p_brake', (85, 0, 0), (0.10, 0.29, -0.10), offset=-85, duration=8)]}],
    },
}
son = lambda nom, act, boucle=True, **k: dict(name='atheriavh:' + nom, activeAnimations=act, looping=boucle, minDistance=0.0, minDistanceVolume=0.9,
                                               middleDistance=20.0, middleDistanceVolume=0.15, maxDistance=56.0, maxDistanceVolume=0.0, **k)
tr = lambda a, o: [anim('engine_rpm', (0, a, 0), type='translation', offset=o)]
moteur = {
    'generic': {'type': 'engine_car', 'customType': 'moteur_mono', 'width': 0.35, 'height': 0.45, 'mass': 35, 'forwardsDamageMultiplier': 1.0},
    'engine': {'type': 'normal', 'isAutomatic': True, 'shiftSpeed': 8, 'starterPower': 160, 'revResistance': 6, 'maxRPM': 9000, 'maxSafeRPM': 7500, 'revlimitRPM': 7400,
               'idleRPM': 1300, 'startRPM': 700, 'stallRPM': 500, 'engineWinddownRate': 40, 'heatingCoefficient': 1.0, 'coolingCoefficient': 1.2, 'engineWearFactor': 1.0,
               'fuelConsumption': 0.30, 'gearRatios': [-9.0, 0.0, 4.2, 3.0, 2.25, 1.75, 1.4],
               'upShiftRPM': [9000, 9000, 6000, 6100, 6200, 6300, 9000], 'downShiftRPM': [0, 0, 0, 2400, 3200, 3600, 3900], 'fuelType': 'gasoline'},
    'general': {'description': 'Petit moteur à un cylindre refroidi par air, pour les motos. Il boit peu et se démonte avec trois clés.', 'health': 60,
                'materialLists': [['minecraft:iron_ingot:6', 'mts:mtsofficialpack.sparkplug:1', 'mts:mtsofficialpack.piston:1']]},
    'definitions': [{'subName': '', 'name': 'Moteur de moto', 'extraMaterialLists': [[]]}],
    'rendering': {'modelType': 'obj', 'sounds': [
        son('moto_demarre', [vu('engine_running')], False), son('moto_arret', [vu('engine_running', 0.0, 0.0)], False),
        son('moto_ralenti', [vu('engine_powered')], volumeAnimations=tr(-0.00036, 1.45), pitchAnimations=tr(0.00055, 0.27)),
        son('moto_charge', [vu('engine_powered')], volumeAnimations=tr(0.00036, -0.45), pitchAnimations=tr(0.000185, 0.20))],
        'particles': [{'type': 'generic', 'spawnEveryTick': True, 'spawningOrientation': 'entity', 'renderingOrientation': 'player', 'quantity': 1, 'duration': 16,
                       'transparency': 0.18, 'toTransparency': 0.000001, 'scale': 0.12, 'toScale': 0.7, 'hitboxSize': 0.1, 'randomTexture': True, 'color': 'b8b8b8',
                       'textureList': [f'mts:textures/particles/big_smoke_{k}.png' for k in range(12)], 'pos': [-0.155, 0.34, -0.98],
                       'initialVelocity': [0.0, 0.2, -0.8], 'movementVelocity': [0.0, 0.004, 0.0], 'activeAnimations': [vu('engine_running')]}]},
}
pneu = {
    'generic': {'type': 'ground_wheel', 'customType': 'roue_trail', 'movementAnimations': [anim('ground_rotation', (1, 0, 0))]},
    'general': {'description': 'Roue à rayons avec un pneu à crampons.', 'health': 40, 'materialLists': [['minecraft:iron_ingot:2', 'minecraft:black_wool:2', 'minecraft:leather:1']]},
    'ground': {'isWheel': True, 'width': 0.12, 'height': 0.66, 'flatHeight': 0.5, 'climbHeight': 1.5, 'motiveFriction': 1.2, 'lateralFriction': 1.7, 'wetFrictionPenalty': -0.05,
               'frictionModifiers': {'ice': -0.35, 'snow': -0.12, 'sand': -0.08, 'gravel': -0.04, 'clay': -0.10, 'grass': -0.06, 'dirt': -0.03, 'metal': 0.05, 'stone': 0.05, 'glass': -0.1, 'wood': -0.02}},
    'definitions': [{'subName': '', 'name': 'Roue de moto tout-terrain', 'extraMaterialLists': [[]]}],
    'rendering': {'modelType': 'obj'},
}
if __name__ == '__main__':
    out = sys.argv[1]
    for d, n, o in (('vehicles', 'moto_trail', vehicule), ('parts', 'moteur_mono', moteur), ('parts', 'roue_trail', pneu)):
        os.makedirs(f'{out}/jsondefs/{d}', exist_ok=True); json.dump(o, open(f'{out}/jsondefs/{d}/{n}.json', 'w'), indent=1)  # ascii échappé, comme les jars précédents

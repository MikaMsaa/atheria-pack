package fr.atheria.vehicules;

import dev.lambdaurora.lambdynlights.api.DynamicLightsContext;
import dev.lambdaurora.lambdynlights.api.DynamicLightsInitializer;
import dev.lambdaurora.lambdynlights.api.behavior.DynamicLightBehavior;
import dev.lambdaurora.lambdynlights.api.behavior.DynamicLightBehaviorManager;
import dev.lambdaurora.lambdynlights.api.item.ItemLightSourceManager;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.IdentityHashMap;
import java.util.Map;
import minecrafttransportsimulator.baseclasses.Point3D;
import minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics;
import minecrafttransportsimulator.jsondefs.JSONCollisionBox;
import minecrafttransportsimulator.jsondefs.JSONCollisionGroup;
import minecrafttransportsimulator.jsondefs.JSONLight;
import minecrafttransportsimulator.mcinterface.InterfaceManager;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.LightLayer;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.CollisionContext;

/** Les phares allumés éclairent vraiment la route : un faisceau par véhicule, donné à LambDynamicLights. Immersive Vehicles ne dessine que l'ampoule. */
public final class Phares implements DynamicLightsInitializer {
    private static final int PORTEE = 26, VEHICULES = 4, VOISINAGE = 64, RAYONS = 11;
    private static final double LUEUR = 2.5;
    private static final double OUVERTURE = 0.62;                                    // tangente du demi-angle
    private static final Map<EntityVehicleF_Physics, Faisceau> FAISCEAUX = new IdentityHashMap<>();
    private static DynamicLightBehaviorManager lumieres;
    private static ClientLevel monde;

    @Override public void onInitializeDynamicLights(DynamicLightsContext c) { lumieres = c.dynamicLightBehaviorManager(); }
    @Override public void onInitializeDynamicLights(ItemLightSourceManager ancien) { }

    /** À chaque tick client. */
    static void suivre() {
        if (lumieres == null) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.level != monde) {
            FAISCEAUX.values().forEach(lumieres::remove);
            FAISCEAUX.clear(); monde = mc.level;
        }
        if (monde == null || mc.player == null || mc.isPaused()) return;
        var ici = mc.player.position();
        var allumes = new ArrayList<EntityVehicleF_Physics>();
        for (var v : InterfaceManager.clientInterface.getClientWorld().getEntitiesOfType(EntityVehicleF_Physics.class))
            if (v.isValid && v.headLightVar.isActive && !v.outOfHealth && loin(v, ici) < VOISINAGE * VOISINAGE && sombre(v)) allumes.add(v);
        if (allumes.size() > VEHICULES) {
            allumes.sort(Comparator.comparingDouble(v -> loin(v, ici)));
            allumes.subList(VEHICULES, allumes.size()).clear();
        }
        FAISCEAUX.entrySet().removeIf(e -> !allumes.contains(e.getKey()) && lumieres.remove(e.getValue()));
        for (var v : allumes) {
            var f = FAISCEAUX.get(v);
            if (f == null) { FAISCEAUX.put(v, f = new Faisceau(v)); f.viser(true); lumieres.add(f); }
            else f.viser(false);
        }
    }

    private static double loin(EntityVehicleF_Physics v, Vec3 p) { return p.distanceToSqr(v.position.x, v.position.y, v.position.z); }

    /** En plein jour dehors, le faisceau ne se voit pas : inutile de recalculer la lumière des blocs. */
    private static boolean sombre(EntityVehicleF_Physics v) {
        return monde.getBrightness(LightLayer.SKY, BlockPos.containing(v.position.x, v.position.y + 1.5, v.position.z)) - monde.getSkyDarken() < 12;
    }

    /** Une photo du faisceau, lue par les fils qui reconstruisent le décor : jamais modifiée après coup. */
    private record Etat(double x, double y, double z, double dx, double dy, double dz, double[] butee, DynamicLightBehavior.BoundingBox boite) { }

    private static final class Faisceau implements DynamicLightBehavior {
        private final EntityVehicleF_Physics v;
        private final Point3D lampe;
        private final double avant;
        private final double demi;                                                   // demi-largeur éclairée au départ du faisceau, rapportée à l'ouverture
        private volatile Etat etat;
        private boolean change;
        private int attente;

        Faisceau(EntityVehicleF_Physics v) {
            this.v = v;
            double avant = 0.7;                                                      // avant du véhicule, d'après ses boîtes de collision
            if (v.definition.collisionGroups != null) for (JSONCollisionGroup g : v.definition.collisionGroups) for (JSONCollisionBox b : g.collisions)
                avant = Math.max(avant, b.pos.z + b.width / 2);
            // hauteur et écartement des vraies ampoules : l'origine d'une voiture est à l'axe des roues, celle d'une moto au sol
            double haut = 0, large = 0; int n = 0;
            if (v.definition.rendering != null && v.definition.rendering.lightObjects != null) for (JSONLight l : v.definition.rendering.lightObjects)
                if (l.objectName != null && l.objectName.toLowerCase().contains("headlight") && l.blendableComponents != null)
                    for (var c : l.blendableComponents) if (c.pos != null && c.pos.z > 0) { haut += c.pos.y; large = Math.max(large, Math.abs(c.pos.x)); n++; }
            lampe = new Point3D(0, n > 0 ? haut / n : 0.9, avant);
            demi = 1.2 + large; this.avant = avant;
        }

        /** Le décor n'est recalculé que si le faisceau a vraiment bougé, et au plus toutes les 3 ticks. */
        void viser(boolean force) {
            if (attente > 0) { attente--; return; }
            var d = new Point3D(0, 0, 1).rotate(v.orientation);
            // en avance de deux ticks : le décor met ce temps à se reconstruire
            var p = lampe.copy().rotate(v.orientation).add(v.position).addScaled(v.position.copy().subtract(v.prevPosition), 2);
            var e = etat;
            if (!force && e != null && sq(p.x - e.x) + sq(p.y - e.y) + sq(p.z - e.z) < 0.5 && d.x * e.dx + d.y * e.dy + d.z * e.dz > 0.996) return;
            double l = Math.max(0.2, Math.hypot(d.x, d.z)), dx = d.x / l, dz = d.z / l, dy = d.y / l;
            var butee = new double[RAYONS];
            // la boîte englobe aussi la lueur autour du véhicule
            double cx = p.x - dx * avant, cz = p.z - dz * avant, h = avant + LUEUR, x0 = cx - h, x1 = cx + h, z0 = cz - h, z1 = cz + h, loin = 0;
            for (int i = 0; i < RAYONS; i++) {
                double t = (2.0 * i / (RAYONS - 1) - 1) * OUVERTURE;                  // de la gauche à la droite du faisceau
                double vx = dx - dz * t, vz = dz + dx * t;
                butee[i] = Math.max(rayon(p, vx, dy, vz), rayon(p, vx, dy + 0.12, vz));
                x0 = Math.min(x0, p.x + vx * butee[i]); x1 = Math.max(x1, p.x + vx * butee[i]);
                z0 = Math.min(z0, p.z + vz * butee[i]); z1 = Math.max(z1, p.z + vz * butee[i]);
                loin = Math.max(loin, butee[i]);
            }
            double y0 = Math.min(p.y, p.y + dy * loin) - 5, y1 = Math.max(p.y, p.y + dy * loin) + 3;
            etat = new Etat(p.x, p.y, p.z, dx, dy, dz, butee, new BoundingBox((int) Math.floor(x0) - 1, (int) Math.floor(y0), (int) Math.floor(z0) - 1,
                    (int) Math.ceil(x1) + 1, (int) Math.ceil(y1), (int) Math.ceil(z1) + 1));
            change = true; attente = 2;
        }

        /** Distance du premier mur, comptée le long de l'axe ; un bloc de plus pour éclairer sa face. */
        private static double rayon(Point3D p, double vx, double vy, double vz) {
            var a = new Vec3(p.x, p.y, p.z);
            var h = monde.clip(new ClipContext(a, a.add(vx * PORTEE, vy * PORTEE, vz * PORTEE), ClipContext.Block.VISUAL, ClipContext.Fluid.NONE, CollisionContext.empty()));
            return h.getType() == HitResult.Type.MISS ? PORTEE : Math.min(PORTEE, Math.sqrt(h.getLocation().distanceToSqr(a) / (vx * vx + vy * vy + vz * vz)) + 1);
        }

        @Override public double lightAtPos(BlockPos b, double perte) {
            var e = etat;
            return Math.max(faisceau(e, b), lueur(e, b));
        }

        /** Reflet des phares et des feux sur le véhicule et juste autour : sans lui, l'habitacle est un trou noir. */
        private double lueur(Etat e, BlockPos b) {
            double x = b.getX() + 0.5 - e.x + e.dx * avant, y = b.getY() + 0.5 - e.y, z = b.getZ() + 0.5 - e.z + e.dz * avant;
            return 7 * (1 - Math.sqrt(x * x + y * y + z * z) / (avant + LUEUR));
        }

        private double faisceau(Etat e, BlockPos b) {
            double rx = b.getX() + 0.5 - e.x, rz = b.getZ() + 0.5 - e.z, av = rx * e.dx + rz * e.dz;
            if (av < -1 || av > PORTEE) return 0;
            double cote = (rz * e.dx - rx * e.dz) / (Math.max(av, 0) + demi * 1.4);
            if (cote <= -OUVERTURE || cote >= OUVERTURE) return 0;
            // la route est jusqu'à 2 blocs sous l'ampoule d'un bus ou d'un 4x4 : il faut l'éclairer autant que celle d'une moto
            double dh = b.getY() + 0.5 - e.y - e.dy * av, haut = Math.abs(dh) / ((dh < 0 ? 3.6 : 1.8) + 0.16 * Math.max(av, 0));
            if (haut >= 1) return 0;
            if (av > e.butee[(int) Math.round((cote / OUVERTURE + 1) * (RAYONS - 1) / 2)]) return 0;
            double bord = 1 - sq(cote / OUVERTURE), fond = Math.min(1, (PORTEE - av) / (PORTEE * 0.45));
            return 15 * Math.min(1, bord * 2.2) * fond * Math.min(1, (1 - haut) * 2) * Math.min(1, av + 1);
        }

        @Override public BoundingBox getBoundingBox() { return etat.boite; }
        @Override public boolean hasChanged() { boolean c = change; change = false; return c; }
    }

    private static double sq(double a) { return a * a; }
}

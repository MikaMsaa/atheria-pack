package fr.atheria.hud;

import java.lang.reflect.Field;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import mcinterface1211.BuilderEntityExisting;
import minecrafttransportsimulator.entities.instances.APart;
import minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics;
import minecrafttransportsimulator.jsondefs.JSONPartDefinition;
import net.minecraft.client.Minecraft;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.Block;
import snownee.jade.api.BlockAccessor;
import snownee.jade.api.EntityAccessor;
import snownee.jade.api.IBlockComponentProvider;
import snownee.jade.api.IEntityComponentProvider;
import snownee.jade.api.ITooltip;
import snownee.jade.api.IWailaClientRegistration;
import snownee.jade.api.IWailaPlugin;
import snownee.jade.api.JadeIds;
import snownee.jade.api.WailaPlugin;
import snownee.jade.api.config.IPluginConfig;

/**
 * Jade : l'état d'un véhicule quand on le vise (Mika 26/11 : « savoir si une voiture est réparable et utilisable,
 * et le siphonnage »). Lu côté client, sur les données que Immersive Vehicles synchronise déjà :
 * brûlée (irréparable), prête à rouler, ou ce qu'il manque (moteur, roues, siège), carrosserie abîmée,
 * et le réservoir en bidons que le kit de siphonnage peut en tirer. Les réservoirs d'épave de décor aussi.
 * Jade ne charge cette classe que s'il est présent.
 */
@WailaPlugin(AtheriaHud.ID)
public final class JadeAtheria implements IWailaPlugin {
    /** Ce qu'il faut dans un réservoir pour remplir un bidon (ROUTE.siphonMb, atheria_contenu_routes.js). */
    static final int SIPHON_MB = 3000;
    static final int VERT = 0x7FD36A, AMBRE = 0xE8B04A, ROUGE = 0xE0584F, GRIS = 0xB8B0A2;

    @Override
    public void registerClient(IWailaClientRegistration reg) {
        reg.registerEntityComponent(Vehicule.INSTANCE, BuilderEntityExisting.class);
        reg.registerBlockComponent(Reservoir.INSTANCE, Block.class);
        // Les véhicules MTS ne sont pas « visables » pour Minecraft (isPickable faux) : on cherche nous-mêmes
        // si le regard croise leurs boîtes de collision avant le bloc visé.
        reg.addRayTraceCallback(5000, (hit, acc, origine) -> {
            // 1.1.6 (audit qualité 4/12) : Shoulder Surfing refait la visée depuis la caméra et recrée la bulle Jade
            // sans regarder config/jade/hide-blocks.json. On repasse la liste ici : les blocs de décor restent muets.
            if (acc instanceof BlockAccessor ba && reg.shouldHide(ba.getBlockState())) return null;
            if (acc instanceof EntityAccessor) return acc;
            try {
                Entity v = vehiculeVise(hit);
                if (v == null) return acc;
                Minecraft mc = Minecraft.getInstance();
                EntityAccessor ea = reg.entityAccessor().level(mc.level).player(mc.player).entity(v)
                        .hit(new EntityHitResult(v, VISE_POINT[0])).serverData(new CompoundTag())
                        .serverConnected(false).showDetails(reg.isShowDetailsPressed()).build();
                return ea;
            } catch (Throwable t) {
                AtheriaHud.LOG.warn("Jade : visée véhicule", t);
                return acc;
            }
        });
    }

    private static final Vec3[] VISE_POINT = new Vec3[1];

    static Entity vehiculeVise(HitResult hit) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.level == null || mc.player.getVehicle() != null) return null;
        Vec3 oeil = mc.player.getEyePosition(1f);
        double portee = 5.0;
        if (hit != null && hit.getType() != HitResult.Type.MISS) portee = Math.min(portee, hit.getLocation().distanceTo(oeil));
        Vec3 fin = oeil.add(mc.player.getViewVector(1f).scale(portee));
        Entity meilleur = null;
        double dMin = Double.MAX_VALUE;
        for (Entity e : mc.level.getEntities((Entity) null, mc.player.getBoundingBox().inflate(12), x -> x instanceof BuilderEntityExisting)) {
            if (!(Vehicule.entiteMts(e) instanceof EntityVehicleF_Physics)) continue;
            // la boîte d'ensemble (les sous-boîtes de collision MTS ne couvrent pas toute la carrosserie)
            AABB b = e.getBoundingBox();
            Optional<Vec3> p = new AABB(b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ).clip(oeil, fin);
            if (p.isEmpty()) continue;
            double d = p.get().distanceToSqr(oeil);
            if (d < dMin) { dMin = d; meilleur = e; VISE_POINT[0] = p.get(); }
        }
        return meilleur;
    }

    static Component ligne(String texte, int couleur) {
        return Component.literal(texte).withColor(couleur);
    }

    static String bidons(double mb) {
        int n = (int) Math.floor(mb / SIPHON_MB);
        if (n <= 0) return "Réservoir vide.";
        return "Réservoir : " + n + (n > 1 ? " bidons" : " bidon") + " à siphonner.";
    }

    enum Vehicule implements IEntityComponentProvider {
        INSTANCE;
        private static Field champ;
        private static boolean champEchec;

        static Object entiteMts(Object constructeur) {
            if (champEchec) return null;
            try {
                if (champ == null) {
                    champ = BuilderEntityExisting.class.getDeclaredField("entity");
                    champ.setAccessible(true);
                }
                return champ.get(constructeur);
            } catch (Throwable t) {
                champEchec = true;
                AtheriaHud.LOG.warn("Jade : entité MTS illisible", t);
                return null;
            }
        }

        private static String genre(String type) {
            if (type == null) return null;
            if (type.startsWith("engine")) return "moteur";
            if (type.equals("ground_wheel")) return "roue";
            if (type.equals("seat")) return "siege";
            return null;
        }

        private static String genreSlot(JSONPartDefinition d) {
            if (d == null || d.types == null) return null;
            for (String t : d.types) {
                String g = genre(t);
                if (g != null) return g;
            }
            return null;
        }

        @Override
        public void appendTooltip(ITooltip tip, EntityAccessor acc, IPluginConfig cfg) {
            Object e = entiteMts(acc.getEntity());
            if (e instanceof APart part) e = part.vehicleOn;
            if (!(e instanceof EntityVehicleF_Physics v)) return;
            try {
                if (v.subDefinition != null && v.subDefinition.name != null && !v.subDefinition.name.isBlank())
                    tip.replace(JadeIds.CORE_OBJECT_NAME, Component.literal(v.subDefinition.name).withColor(0xFFFFFF));
                double carburant = v.fuelTank != null ? v.fuelTank.getFluidLevel() : 0;
                String reservoir = bidons(carburant);
                boolean brulee = v.subDefinition != null && v.subDefinition.subName != null && v.subDefinition.subName.contains("brulee");
                if (brulee) {
                    tip.add(ligne("Carcasse brûlée : irréparable.", ROUGE));
                    tip.add(ligne(reservoir, GRIS));
                    return;
                }
                int[] attendu = new int[3], monte = new int[3];
                if (v.definition.parts != null)
                    for (JSONPartDefinition d : v.definition.parts) compter(attendu, genreSlot(d));
                for (APart p : v.parts) compter(monte, p.placementDefinition == null || p.placementDefinition.types == null
                        || p.placementDefinition.types.isEmpty() ? null : genre(p.placementDefinition.types.get(0)));
                List<String> manque = new ArrayList<>();
                if (attendu[0] > 0 && monte[0] == 0) manque.add("le moteur");
                int roues = attendu[1] - monte[1];
                if (roues > 0) manque.add(roues + (roues > 1 ? " roues" : " roue"));
                if (attendu[2] > 0 && monte[2] == 0) manque.add("un siège");
                if (manque.isEmpty()) {
                    tip.add(ligne(carburant >= 1 ? "Prête à rouler." : "Prête à rouler dès le plein fait.", VERT));
                } else {
                    String liste = manque.size() == 1 ? manque.get(0)
                            : String.join(", ", manque.subList(0, manque.size() - 1)) + " et " + manque.get(manque.size() - 1);
                    tip.add(ligne("Réparable : il manque " + liste + ".", AMBRE));
                }
                int vie = v.definition.general != null ? v.definition.general.health : 0;
                if (vie > 0 && v.damageVar != null && v.damageVar.currentValue >= vie / 4.0)
                    tip.add(ligne("Carrosserie abîmée : pièces détachées.", AMBRE));
                tip.add(ligne(reservoir, GRIS));
            } catch (Throwable t) {
                AtheriaHud.LOG.debug("Jade : état du véhicule illisible", t);
            }
        }

        private static void compter(int[] tab, String g) {
            if (g == null) return;
            tab["moteur".equals(g) ? 0 : "roue".equals(g) ? 1 : 2]++;
        }

        @Override
        public ResourceLocation getUid() {
            return AtheriaHud.rl("etat_vehicule");
        }
    }

    enum Reservoir implements IBlockComponentProvider {
        INSTANCE;
        static final ResourceLocation RESERVOIR = ResourceLocation.fromNamespaceAndPath("atheria", "reservoir_epave");
        static final ResourceLocation CARROSSERIE = ResourceLocation.fromNamespaceAndPath("atheria", "carrosserie");

        @Override
        public void appendTooltip(ITooltip tip, BlockAccessor acc, IPluginConfig cfg) {
            ResourceLocation id = BuiltInRegistries.BLOCK.getKey(acc.getBlock());
            if (RESERVOIR.equals(id)) tip.add(ligne("Peut-être un bidon d'essence : kit de siphonnage.", AMBRE));
            else if (CARROSSERIE.equals(id)) tip.add(ligne("Rien à siphonner ici.", GRIS));
        }

        @Override
        public ResourceLocation getUid() {
            return AtheriaHud.rl("reservoir_epave");
        }
    }
}

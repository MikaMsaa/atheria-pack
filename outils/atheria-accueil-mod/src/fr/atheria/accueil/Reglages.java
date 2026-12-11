package fr.atheria.accueil;

import java.util.List;

import net.minecraft.world.phys.Vec3;
import net.neoforged.neoforge.common.ModConfigSpec;

/** Réglages serveur (serverconfig/atheria_accueil-server.toml). Positions « x y z » sur la carte gelée. */
public final class Reglages {
    public static final ModConfigSpec SPEC;
    public static final ModConfigSpec.ConfigValue<String> PORTE;
    public static final ModConfigSpec.ConfigValue<String> BAKOUTOUBO;
    public static final ModConfigSpec.ConfigValue<String> LONGONI;
    public static final ModConfigSpec.ConfigValue<String> TAG_BAKOUTOUBO;
    public static final ModConfigSpec.ConfigValue<List<? extends String>> ROUTE_LONGONI;
    public static final ModConfigSpec.ConfigValue<List<? extends String>> MENTIONS;
    public static final ModConfigSpec.IntValue DELAI_REVEIL;
    public static final ModConfigSpec.BooleanValue ALERTE_INFECTES;

    static {
        ModConfigSpec.Builder b = new ModConfigSpec.Builder();
        b.comment("Chien du hameau (visible uniquement par le joueur qu'il guide)").push("chien");
        PORTE = b.comment("Où le chien gratte puis apparaît : la porte de la case 0.")
                .define("porte", "2411.5 66 -2759.5");
        BAKOUTOUBO = b.comment("Première étape : à côté de Bakoutoubo.")
                .define("bakoutoubo", "2412.5 67 -2761.5");
        LONGONI = b.comment("Deuxième étape : la porte RN1 de Longoni. Ensuite le chien suit le joueur jusqu'à la fin du prologue.")
                .define("longoni", "2487.5 66 -2938.5");
        ROUTE_LONGONI = b.comment("Points de passage du chien entre Bakoutoubo et Longoni, « x y z », dans l'ordre : il suit la route (RN1) au lieu de couper à travers champs.")
                .defineListAllowEmpty("route_longoni", List.of(
                        "2421.5 67 -2760.5",
                        "2428.5 67 -2763.5",
                        "2433.5 67 -2768.5",
                        "2436.5 68 -2775.5",
                        "2441.5 68 -2780.5",
                        "2445.5 68 -2786.5",
                        "2449.5 68 -2793.5",
                        "2453.5 68 -2799.5",
                        "2458.5 68 -2804.5",
                        "2463.5 68 -2810.5",
                        "2468.5 68 -2816.5",
                        "2473.5 68 -2822.5",
                        "2478.5 68 -2828.5",
                        "2482.5 68 -2834.5",
                        "2483.5 68 -2843.5",
                        "2483.5 68 -2853.5",
                        "2483.5 68 -2863.5",
                        "2483.5 68 -2873.5",
                        "2484.5 67 -2883.5",
                        "2488.5 67 -2890.5",
                        "2488.5 66 -2900.5",
                        "2487.5 67 -2909.5",
                        "2487.5 66 -2919.5",
                        "2487.5 66 -2929.5"),
                        () -> "0 64 0", o -> o instanceof String s && s.trim().split("\\s+").length == 3);
        TAG_BAKOUTOUBO = b.comment("Tag posé par le dialogue de Bakoutoubo quand le joueur lui a parlé.")
                .define("tag_bakoutoubo", "bakoutoubo_rencontre");
        DELAI_REVEIL = b.comment("Délai en ticks entre la commande « reveil » et le début du réveil (fin du zoom d'arrivée).")
                .defineInRange("delai_reveil", 0, 0, 600);
        ALERTE_INFECTES = b.comment("Le chien grogne (pour son joueur seulement) quand un infecté approche.")
                .define("alerte_infectes", true);
        b.pop();
        b.comment("Carte de survivant").push("carte");
        MENTIONS = b.comment("Mentions du verso : « id|libellé|tag ». La mention s'ajoute quand le joueur porte le tag.")
                .defineListAllowEmpty("mentions", List.of(
                        "recense|Recensé · PAF|q_ch1_checkpoint",
                        "caf|Droits CAF|atheria_mention_caf",
                        "coconi|Accueilli à Coconi|q_ch2_zaid",
                        "peage|Péage RN1 réglé|q_ch2_peage"),
                        () -> "id|libellé|tag", o -> o instanceof String s && s.split("\\|").length == 3);
        b.pop();
        SPEC = b.build();
    }

    private Reglages() {}

    public static Vec3 pos(ModConfigSpec.ConfigValue<String> v) { return pos(v.get()); }

    public static List<Vec3> route() {
        return ROUTE_LONGONI.get().stream().map(Reglages::pos).toList();
    }

    static Vec3 pos(String texte) {
        String[] p = texte.trim().split("\\s+");
        try {
            return new Vec3(Double.parseDouble(p[0]), Double.parseDouble(p[1]), Double.parseDouble(p[2]));
        } catch (RuntimeException e) {
            AtheriaAccueil.LOG.warn("[Atheria accueil] position illisible : {}", texte);
            return Vec3.ZERO;
        }
    }
}

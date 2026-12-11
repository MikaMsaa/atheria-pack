package fr.atheria.hud;

import net.minecraft.client.Minecraft;
import net.minecraft.client.Screenshot;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

import java.util.ArrayList;
import java.util.List;

/**
 * Démonstration automatique pour la relecture (désactivée en jeu normal) : avec -Datheria.hud.demo=true, une fois dans
 * le monde, joue chaque affichage et enregistre des captures dans screenshots/, puis ferme le jeu.
 * L'horloge des animations est figée à l'instant voulu de chaque capture : les images sont exactes même à 1 image/s.
 */
final class Demo {
    private Demo() {
    }

    private static final boolean ACTIF = Boolean.getBoolean("atheria.hud.demo");

    private record Capture(long ms, String nom) {
    }

    private record Scene(Runnable debut, List<Capture> captures) {
    }

    private static final List<Scene> SCENES = new ArrayList<>();

    static final String TEXTE_RAYADE = "Si tu trouves ce carnet, prends-le. Si tu trouves aussi son propriétaire, rends-le-lui, sauf s'il est déjà mort. Dans ce cas, évite de faire comme les gens sur Internet : ne demande pas de preuve sous le post d'un disparu.\nIl faut de l'eau bouillie, un toit, une porte solide et une sortie que tu peux retrouver dans le noir.\nLes spores n'ont pas besoin que tu croies en elles. Elles ont seulement besoin que tu respires.\nRègle deux : ne cours jamais la nuit. Règle trois : compte tes balles avant de sortir, pas après. Règle quatre : si quelqu'un tousse dans ton groupe, éloigne-toi d'abord, pleure ensuite.\nJ'ai vu le port de Longoni se vider en une semaine. Les bateaux sont partis pleins et sont revenus vides, ou ne sont pas revenus. Les gens de la PAF disaient que c'était pour notre bien.";
    static final String TEXTE_PAF = "&6Registre PAF - mois 8, copie carbone.&r Les personnes ci-dessous ont été déclarées disparues entre le jour 12 et le jour 40 de la quarantaine.\nAucune recherche n'a été lancée. Plusieurs fiches portent la mention « transféré » sans destination. À l'encre rouge, en bas de page : « Ne pas communiquer aux proches. »\nLe tampon est net. La décision, elle, ne l'est pas.";
    static final String CARNET_JSON = "{\"familles\":[[\"Contaminés\",\"lents mais nombreux : ne te laisse pas encercler.\"],[\"Dakouane\",\"ils vont en groupe : recule dans un couloir.\"],[\"Cendreux\",null],[\"Noyés\",\"ne te bats pas dans l'eau.\"],[\"Rôdeurs\",null],[\"Chimiks\",null]],\"objets\":[[\"Arme à feu\",\"R pour recharger. Chaque tir sans silencieux s'entend de loin.\"],[\"Masque à gaz\",\"Avec un filtre, il protège dans la zone contaminée.\"]],\"totalObjets\":20}";

    static String menu(String genre) {
        return switch (genre) {
            case "boutique" -> "{\"onglet\":\"acheter\",\"solde\":42,\"marche\":false,\"rayons\":[[\"survie\",\"Survie\"],[\"soins\",\"Soins\"],[\"armes\",\"Armes et munitions\"],[\"equipement\",\"Équipement\"],[\"outils\",\"Outils\"]],"
                    + "\"articles\":[[\"ration\",\"Ration de la PAF\",\"atheria:ration\",2,5,false,\"survie\",false],[\"filtre\",\"Filtre à charbon\",\"atheria:filtre\",2,4,false,\"survie\",true],[\"essence\",\"Bidon d'essence\",\"atheria:bidon_essence\",1,9,false,\"survie\",false],[\"fusee\",\"Fusée éclairante\",\"atheria:fusee_eclairante\",2,6,false,\"survie\",false],[\"chocolat\",\"Chocolat de Dubaï « artisanal »\",\"atheria:chocolat_dubai\",1,47,false,\"survie\",false],"
                    + "[\"bandage\",\"Bandages\",\"firstaid:bandage\",3,4,false,\"soins\",false],[\"morphine\",\"Morphine\",\"firstaid:morphine\",1,15,true,\"soins\",false],[\"9mm\",\"Munitions 9 mm (x20)\",\"tacz:ammo[minecraft:custom_data={AmmoId:\\\"tacz:9mm\\\"}]\",20,12,false,\"armes\",false],[\"grenade\",\"Grenade à fragmentation\",\"tacz_tactical_breaching:frag_grenade\",1,30,true,\"armes\",false]],"
                    + "\"rachat\":[[\"atheria:echantillon_spore\",\"échantillons de spores\",3,1,4,false],[\"spore:mutated_heart\",\"cœurs mutés\",12,1,1,true],[\"spore:claw_fragment\",\"fragments de griffe\",1,4,9,false],[\"spore:armor_fragment\",\"fragments de carapace\",1,4,0,false],[\"spore:mutated_fiber\",\"fibres mutées\",1,8,3,false],[\"minecraft:rotten_flesh\",\"chair avariée\",1,32,70,false]],\"message\":\"\",\"ok\":false}";
            case "contrats" -> "{\"liste\":[[\"Éliminer 15 infectés humains\",9,15,\"tuer\",\"minecraft:iron_sword\",null],[\"Atteindre le CHM de Mamoudzou\",0,1,\"lieu\",\"minecraft:compass\",[2887,-1209]],[\"Fabriquer une marmite (Farmer's Delight)\",1,1,\"fabriquer\",\"farmersdelight:cooking_pot\",null]],\"recompense\":8,\"bonus\":10,\"minuit\":18720000,\"x\":2400,\"z\":-2700}";
            case "avantpostes" -> "{\"lieux\":[[\"la station Total de la RN1\",2791,-553,\"toi\",\"Les Rescapés\",61200000,0],[\"Kaweni\",1503,-2369,\"autre\",\"Cellule 7\",30000000,0],[\"Dembeni\",2047,255,\"libre\",\"\",0,45],[\"Chirongui\",799,3775,\"libre\",\"\",0,0],[\"Sada\",-3937,511,\"autre\",\"Cellule 7\",80000000,0]],\"alliance\":\"Les Rescapés\",\"x\":2400,\"z\":-2700,\"gain\":2,\"duree\":180,\"abandon\":24,\"max\":2}";
            case "honneur" -> "{\"moi\": \"Mika\", \"prime\": 15, \"lundi\": 250000000, \"pied\": \"Le podium de chaque classement reçoit des bons CAF et de l'équipement. Chaque premier est mis à prix la semaine suivante.\", \"primes\": \"Têtes mises à prix : eniydeal (40 bons), FlatRedX (30 bons).\", \"categories\": [[\"experience\", \"Survivant de la semaine\", \"points d'expérience\", [[\"eniydeal\", 420], [\"Mika\", 380], [\"FlatRedX\", 120]], 1, 380, 5], [\"infectes\", \"Nettoyeur\", \"infectés abattus\", [[\"FlatRedX\", 212], [\"eniydeal\", 160], [\"Kael\", 98]], 4, 41, 6], [\"coupeurs\", \"Terreur des Coupeurs\", \"Coupeurs abattus\", [[\"Mika\", 7]], 0, 7, 1], [\"contrats\", \"Voix de la radio\", \"contrats remplis\", [], -1, 0, 0], [\"avantpostes\", \"Maître des avant-postes\", \"avant-postes pris\", [[\"eniydeal\", 3], [\"Kael\", 1]], -1, 0, 2], [\"cargaisons\", \"Chasseur de cargaisons\", \"cargaisons trouvées\", [[\"Mika\", 2], [\"FlatRedX\", 1]], 0, 2, 2]]}";
            case "echange" -> "{\"onglet\":\"marche\",\"solde\":64,\"offres\":[[7,\"{id:\\\"minecraft:iron_chestplate\\\",count:1}\",\"Plastron en fer\",1,40,\"eniydeal\",false,160],[6,\"{id:\\\"minecraft:cooked_beef\\\",count:16}\",\"Steak cuit\",16,12,\"FlatRedX\",false,90],[5,\"{id:\\\"minecraft:golden_apple\\\",count:2}\",\"Pomme dorée\",2,75,\"FlatRedX\",false,30],[4,\"{id:\\\"minecraft:arrow\\\",count:32}\",\"Flèche\",32,8,\"Mika\",true,150]],\"miennes\":1,\"max\":6,\"plein\":false,\"main\":[\"{id:\\\"minecraft:diamond\\\",count:3}\",\"Diamant\",3,\"\"],\"caisse\":27,\"retours\":1,\"frais\":10,\"prixMin\":1,\"prixMax\":999,\"message\":\"\",\"ok\":false}";
            case "enchere" -> "{\"lot\":2,\"lots\":5,\"objet\":\"militaristic_armor:night_vision_goggles\",\"nom\":\"Lunettes de vision nocturne\",\"prix\":46,\"chef\":\"eniydeal\",\"moi\":\"Mika\",\"solde\":80,\"fin\":95000,\"duree\":180000}";
            case "absence" -> "{\"duree\":187200000,\"lignes\":[[\"atheria:bon_caf\",\"eniydeal a été premier du tableau d'honneur (Nettoyeur, 212 infectés).\",\"or\"],[\"minecraft:white_banner\",\"Les Rescapés ont pris l'avant-poste de Dembeni.\",\"bleu\"],[\"minecraft:skeleton_skull\",\"FlatRedX est recherché : 30 bons CAF sur sa tête.\",\"rouge\"],[\"minecraft:barrel\",\"Kael a mis la main sur une cargaison des contrebandiers.\",\"ambre\"],[\"minecraft:zombie_head\",\"Les survivants ont abattu 1 284 infectés et 37 Coupeurs.\",\"ambre\"],[\"minecraft:player_head\",\"2 nouveaux survivants sont arrivés sur l'île.\",\"vert\"]]}";
            default -> "{\"prix\":12,\"solde\":42,\"delai\":20,\"pause\":120}";
        };
    }

    private static final String FILTRE = System.getProperty("atheria.hud.demo.filtre", "");
    private static final String TP = System.getProperty("atheria.hud.demo.tp", "").replace(',', ' ').trim();

    private static void scene(Runnable debut, Object... captures) {
        boolean garde = FILTRE.isEmpty();
        for (int i = 1; i < captures.length; i += 2) garde |= java.util.regex.Pattern.compile(FILTRE).matcher((String) captures[i]).find();
        if (!garde) return;
        List<Capture> l = new ArrayList<>();
        for (int i = 0; i < captures.length; i += 2) l.add(new Capture(((Number) captures[i]).longValue(), (String) captures[i + 1]));
        SCENES.add(new Scene(debut, l));
    }

    static {
        scene(() -> dialogue("Eniy", "T'as l'air d'avoir marché longtemps. Ici, personne ne te demande d'où tu viens, juste ce que tu as dans le sac.", false,
                "Montre-moi ce que tu vends", "+J'accepte le contrat", "-Pas aujourd'hui"), 0L, "_dialogue_amorce", 1500L, "hud_90_dialogue_pnj", 4200L, "hud_91_dialogue_choix");
        scene(() -> dialogue("Eniy", "J'ai trois filtres et une boîte de cartouches. Et je cherche la route du Bénara.", true), 0L, "_dialogue_amorce", 1500L, "hud_92_dialogue_joueur");
        scene(() -> dialogue("Brigadier Rayek", "Papiers.", false), 0L, "_dialogue_amorce", 1500L, "hud_93_dialogue_paf");
        scene(() -> dialogue("Bacar B.", "La RN1 appartient à Kavelia. Tu paies, tu passes. Tu passes sans payer, tu paies différemment.", false,
                "+Payer le péage (10 bons)", "-Faire demi-tour"), 0L, "_dialogue_amorce", 4200L, "hud_94_dialogue_coupeurs");
        scene(() -> dialogue("Eniy", "Avant la catastrophe, je faisais du dropshipping. Aujourd'hui je vends de l'information, du carburant, des médicaments et un chocolat tellement cher que même les zombies ne peuvent pas se le payer. Mon business model est devenu résistant au marché.", false,
                "Voir la boutique", "Prendre un colis à livrer à Coconi", "+Donne-moi ton jeton.", "-Je n'achète rien aujourd'hui."), 0L, "_dialogue_amorce", 4200L, "hud_94b_dialogue_long");
        scene(() -> dialogue("Eniy", "Cas limite du contrôle : quatre réponses longues (le maximum, règle de Mika du 2/12) et une réplique longue. Rien ne doit se chevaucher ni sortir de l'écran.", false,
                "Voir la boutique et tout ce qu'elle contient cette semaine", "Prendre un colis à livrer à Coconi avant la nuit", "+Donne-moi ton jeton, je te le rapporte demain.", "-Je n'achète rien aujourd'hui, merci quand même."), 0L, "_dialogue_amorce", 4200L, "hud_94d_dialogue_limite");
        scene(() -> dialogue("Terminal du labo 7", "Accès restreint. Insérez un badge de niveau 3.", false, "Insérer le badge", "-S'éloigner"), 0L, "_dialogue_amorce", 4200L, "hud_94c_dialogue_objet");
        scene(() -> Cycle.montrer(true, 12), 400L, "hud_95_aube_debut", 2600L, "hud_96_aube");
        scene(() -> Cycle.montrer(false, 12), 2600L, "hud_97_crepuscule");
        scene(() -> {
            var m = net.minecraft.network.chat.Component.translatable("chat.puffish_skills.new_point", net.minecraft.network.chat.Component.keybind("key.puffish_skills.open"));
            var ev = new net.neoforged.neoforge.client.event.ClientChatReceivedEvent.System(m, false);
            net.neoforged.neoforge.common.NeoForge.EVENT_BUS.post(ev);
            Bannieres.tick();
        }, 2600L, "hud_99_competence");
        scene(() -> Air.recevoir(0.72f, 1f, true), 1500L, "hud_9a_air_filtre");
        scene(() -> Air.recevoir(-1f, 0.4f, false), 1500L, "hud_9b_air_souffle");
        scene(() -> {
            Air.recevoir(0.18f, 1f, true);
            Conduite.poser("voiture");
            Bannieres.action("atheria:filtre", "Ton filtre est presque saturé.", "ambre", -1f);
        }, 1500L, "hud_9c_air_conduite");
        scene(() -> {
            var p = p();
            // devant à droite (tir), derrière à gauche (explosion), selon le regard fixé de la démonstration
            double yaw = Math.toRadians(p.getYRot());
            double fx = -Math.sin(yaw), fz = Math.cos(yaw);
            Bruit.recevoir(p.getX() + (fx * 30 - fz * 20), p.getZ() + (fz * 30 + fx * 20), "tir", 6);
            Bruit.recevoir(p.getX() - fx * 30 + fz * 25, p.getZ() - fz * 30 - fx * 25, "explosion", 12);
            Bannieres.banniere("danger", "Événement", "Horde en approche", "Les infectés convergent vers le bruit.");
            Bannieres.tick();
        }, 900L, "hud_9d_bruit");
        scene(() -> {
            // les deux lignes envoyées par FTB Teams, telles quelles
            var m1 = net.minecraft.network.chat.Component.translatable("ftbteams.message.invite_sent", net.minecraft.network.chat.Component.literal("eniydeal"));
            var oui = net.minecraft.network.chat.Component.literal("Accept").withStyle(st -> st.withClickEvent(new net.minecraft.network.chat.ClickEvent(net.minecraft.network.chat.ClickEvent.Action.RUN_COMMAND, "/ftbteams party join eniydeal#1")));
            var non = net.minecraft.network.chat.Component.literal("Decline").withStyle(st -> st.withClickEvent(new net.minecraft.network.chat.ClickEvent(net.minecraft.network.chat.ClickEvent.Action.RUN_COMMAND, "/ftbteams party deny_invite eniydeal#1")));
            var m2 = net.minecraft.network.chat.Component.literal("[").append(oui).append("] [").append(non).append("]");
            for (var m : new net.minecraft.network.chat.Component[]{m1, m2}) {
                var ev = new net.neoforged.neoforge.client.event.ClientChatReceivedEvent.System(m, false);
                net.neoforged.neoforge.common.NeoForge.EVENT_BUS.post(ev);
                if (!ev.isCanceled()) Minecraft.getInstance().gui.getChat().addMessage(m);
            }
            Radio.recevoir("contrebandiers", "Largage", "Largage ce soir vers le vieux port de Longoni. Premier arrivé, premier servi.");
        }, 1500L, "hud_9e_alliance");
        scene(() -> {
            Alliance.montrer("eniydeal", "/ftbteams party join eniydeal#1", "/ftbteams party deny_invite eniydeal#1");
            Minecraft.getInstance().setScreen(new net.minecraft.client.gui.screens.ChatScreen(""));
        }, 900L, "hud_9f_alliance_chat");
        scene(Mort::demo, 400L, "hud_93_mort_fondu", 1000L, "hud_93b_mort_photo", 4200L, "hud_94_mort");
        scene(Demo::ensemble, 2500L, "hud_80_ensemble", 6000L, "hud_81_ensemble_titre");
        scene(() -> {
            ensemble();
            Alertes.eboulement();
        }, 1200L, "hud_82_ensemble_alerte");
        for (String[] l : Lieux.TOUS) {
            String n = "lieu_" + Lieux.cle(l[0]).replace(' ', '_');
            scene(() -> Titres.montrer(new Titres.Lieu(l[0], l[1], Integer.parseInt(l[2]), 0, 0, 0, "")), 2600L, n);
        }
        scene(() -> Titres.montrer(new Titres.Lieu("Mamoudzou", "Grande-Terre", 1, 0, 0, 0xE8A317, "")), 300L, "hud_70_titre_pinceau", 900L, "hud_71_titre_arrivee", 2600L, "hud_72_titre_ville");
        scene(() -> Titres.montrer(new Titres.Lieu("Mont Bénara", "Massif du centre", 0, 0, 0, 0x9CC8D8, "")), 2600L, "hud_73_titre_region");
        scene(() -> Titres.montrer(new Titres.Lieu("Station Total de la RN1", "Lieu-dit", 2, 0, 0, 0xE0483A, "")), 2600L, "hud_74_titre_lieu");
        scene(() -> Titres.montrer(new Titres.Lieu("Coconi", "Le Refuge", 1, 1, 0, 0x7CC46A, "")), 2600L, "hud_75_titre_coin");
        scene(() -> Bannieres.banniere("quete", "Quête validée", "Tenir le mur", "Tu as tenu jusqu'au bout. Longoni a encore ses murs."), 250L, "hud_60_banniere_arrivee", 2500L, "hud_61_banniere_quete");
        scene(() -> Bannieres.banniere("evenement", "Événement", "La sirène de Longoni", "Une sirène hurle sur Longoni. Haut-parleur : « Horde au mur est. Tous les citoyens valides au mur. Les non-valides aussi, on manque de monde. »"), 4500L, "hud_62_banniere_evenement");
        scene(() -> Bannieres.banniere("signal", "104.0 MHz", "", "« ...si vous entendez ce message, venez au Bénara. Nous avons un remède. Nous avons de l'eau. Venez au Bénara... »"), 4000L, "hud_63_banniere_signal");
        scene(() -> carte(0), 2600L, "hud_5d_carte");
        scene(() -> carte(0.45), 2600L, "hud_5e_carte_zoom");
        scene(() -> Bannieres.banniere("danger", "Accès fermé", "le bâtiment Somaco", "Le lecteur de badge clignote en rouge. Il faut le badge Somaco, ou un passe-partout d'Eniy."), 2500L, "hud_64_banniere_fermee");
        scene(() -> Bannieres.banniere("evenement", "Convoi de la PAF", "En route", "Destination : le CHM de Mamoudzou, par Majicavo. Ne lâchez pas les caisses."), 300L, "hud_65_banniere_deroule", 2200L, "hud_66_banniere_convoi");
        scene(() -> Bannieres.action("atheria:bidon_essence", "Réservoir : 640 / 1000 mB", "vert", 0.64f), 800L, "hud_64_action_reservoir");
        scene(() -> Bannieres.action("minecraft:iron_sword", "Éliminer 15 infectés humains : 9/15", "", 0.6f), 800L, "hud_65_action_contrat");
        scene(() -> Bannieres.action("tacz_tactical_breaching:gas_mask", "Ton filtre est saturé.", "ambre", -1f), 800L, "hud_66_action_filtre");
        scene(() -> Menus.recevoir("boutique", menu("boutique")), 120L, "hud_50_boutique_ouverture", 1500L, "hud_51_boutique");
        scene(() -> {
            Menus.recevoir("boutique", menu("boutique"));
            if (Minecraft.getInstance().screen instanceof Menus m) m.demo("vendre");
        }, 1500L, "hud_52_boutique_vendre");
        scene(() -> {
            Menus.recevoir("boutique", menu("boutique"));
            Menus.recevoir("boutique", menu("boutique").replace("\"message\":\"\",\"ok\":false", "\"message\":\"Eniy encaisse 4 bons pour : Filtre à charbon. « Satisfait ou satisfait. »\",\"ok\":true"));
            if (Minecraft.getInstance().screen instanceof Menus m) m.demo("armes");
        }, 1500L, "hud_53_boutique_achat");
        scene(() -> Menus.recevoir("contrats", menu("contrats")), 2000L, "hud_54_contrats");
        scene(() -> Menus.recevoir("avantpostes", menu("avantpostes")), 300L, "hud_55_avantpostes_epingles", 2000L, "hud_56_avantpostes");
        scene(() -> Menus.recevoir("honneur", menu("honneur")), 2000L, "hud_57_honneur");
        scene(() -> Menus.recevoir("peage", menu("peage")), 1500L, "hud_58_peage", 15000L, "hud_59_peage_presse");
        scene(() -> Menus.recevoir("echange", menu("echange")), 2000L, "hud_5a_echange");
        scene(() -> Menus.recevoir("enchere", menu("enchere")), 2000L, "hud_5b_enchere");
        scene(() -> Menus.recevoir("absence", menu("absence")), 2000L, "hud_5c_absence");
        scene(() -> Livre.ouvrir("Archive 01 - Carnet de Rayade : les premières règles", TEXTE_RAYADE),
                120L, "hud_30_carnet_ferme", 500L, "hud_31_carnet_ouverture", 1300L, "hud_32_carnet_encre", 3500L, "hud_33_carnet_ouvert");
        scene(() -> {
            Livre.ouvrir("Archive 01 - Carnet de Rayade : les premières règles", TEXTE_RAYADE);
            Demo.tournerApres = 3000L;
        }, 3150L, "hud_34_carnet_tourne", 3260L, "hud_35_carnet_tourne_b", 6000L, "hud_36_carnet_page_suivante");
        scene(() -> Livre.ouvrir("Archive 04 - Registre des disparitions de la PAF", TEXTE_PAF), 200L, "hud_37_document_arrive", 3500L, "hud_38_document");
        scene(() -> Carnet.ouvrir(CARNET_JSON), 3500L, "hud_39_carnet_decouvertes");
        scene(() -> Notes.recevoir("Arme à feu", "", "R pour recharger. Chaque tir sans silencieux s'entend de loin : les infectés viennent au bruit."), 900L, "hud_40_note_ecrit", 4500L, "hud_41_note");
        scene(() -> Notes.recevoir("Contaminés", "3/15", "lents mais nombreux : ne te laisse pas encercler."), 4000L, "hud_42_note_famille");
        scene(() -> Radio.recevoir("contrebandiers", "", "Largage ce soir vers le vieux port de Longoni. Premier arrivé, premier servi. Venez armés."),
                150L, "hud_20_radio_ouverture", 1400L, "hud_21_radio_ecrit", 4500L, "hud_22_radio_contrebandiers");
        scene(() -> Radio.recevoir("primes", "", "« AtheriaCloud a été vu vers X 2400, Z -2700. Prime : 30 bons CAF. »"),
                4500L, "hud_23_radio_primes");
        scene(() -> Radio.recevoir("balise", "", "Une petite ville vers le nord-est, à environ 850 blocs."), 3500L, "hud_24_radio_balise");
        // ligne d'action longue pendant que la radio parle : elle se décale à gauche, sans toucher le poste
        scene(() -> {
            Radio.recevoir("contrebandiers", "", "Tableau de Longoni : une de tes offres est restée 7 jours sans acheteur. L'objet t'attend dans ta caisse.");
            Bannieres.action("minecraft:chest", "Caisse posée près de toi dans 3 s, cherche la fumée.", "ambre", -1f);
        }, 1500L, "hud_24b_radio_action_longue");
        scene(() -> Radio.recevoir("semaine", "Pluie de colis.", "Deux largages de plus cette semaine, et les contrebandiers paient double."),
                5000L, "hud_25_radio_semaine");
        scene(() -> { Conduite.poser("voiture"); Conduite.demo(54, 0.64f); }, 300L, "hud_01_conduite_apparition", 2000L, "hud_02_conduite_voiture");
        scene(() -> Conduite.poser("avion"), 2000L, "hud_03_conduite_avion");
        scene(() -> Conduite.poser("helico"), 2000L, "hud_04_conduite_helico");
        scene(() -> gazDevant(13), 6000L, "hud_05_gaz_au_loin");
        scene(() -> gazDevant(1.5), 1200L, "hud_06_gaz_arrivee", 8000L, "hud_07_gaz_dedans");
        scene(() -> {
            gazDevant(1.5);
            tenir(new ItemStack(Items.TORCH));
        }, 8000L, "hud_08_gaz_flamme", 8250L, "hud_08b_gaz_flamme");
        scene(() -> {
            var p = Minecraft.getInstance().player;
            Alertes.explosion(p.getX(), p.getEyeY(), p.getZ() + 6);
        }, 60L, "hud_09_explosion_eclair", 350L, "hud_10_explosion_souffle", 2500L, "hud_11_explosion_apres");
        scene(Alertes::eboulement, 700L, "hud_12_eboulement", 3500L, "hud_13_eboulement_poussiere");
        scene(() -> Alertes.tempete(true), 4000L, "hud_14_tempete_debut", 15000L, "hud_15_tempete_rappel");
    }

    /** Tout à la fois, avec les éléments du jeu (effets, barre de boss, chat, barre d'action) : rien ne doit se chevaucher. */
    private static void ensemble() {
        var mc = Minecraft.getInstance();
        String n = mc.player.getGameProfile().getName();
        serveur("effect give " + n + " minecraft:speed 120 0 false");
        serveur("effect give " + n + " minecraft:night_vision 120 0 false");
        serveur("effect give " + n + " minecraft:weakness 120 0 false");
        serveur("bossbar remove atheria:demo");
        serveur("bossbar add atheria:demo \"Prise de l'avant-poste : Kaweni\"");
        serveur("bossbar set atheria:demo players " + n);
        serveur("bossbar set atheria:demo value 60");
        for (int i = 1; i <= 4; i++) mc.gui.getChat().addMessage(net.minecraft.network.chat.Component.literal("<Joueur" + i + "> message de chat numéro " + i + " pour vérifier la place"));
        mc.gui.setOverlayMessage(net.minecraft.network.chat.Component.literal("Barre d'action du jeu"), false);
        tenir(new ItemStack(Items.IRON_SWORD));
        p().getInventory().setItem(1, new ItemStack(Items.BREAD, 12));
        p().getInventory().offhand.set(0, new ItemStack(Items.SHIELD));
        Radio.recevoir("contrebandiers", "", "Largage ce soir vers le vieux port de Longoni. Premier arrivé, premier servi. Venez armés.");
        Notes.recevoir("Arme à feu", "", "R pour recharger. Chaque tir sans silencieux s'entend de loin : les infectés viennent au bruit.");
        Bannieres.banniere("quete", "Quête validée", "Tenir le mur", "Tu as tenu jusqu'au bout. Longoni a encore ses murs.");
        Titres.montrer(new Titres.Lieu("Mamoudzou", "Grande-Terre", 1, 0, 0, 0xE8A317, ""));
        Bannieres.action("atheria:bidon_essence", "Réservoir : 640 / 1000 mB", "vert", 0.64f);
        Conduite.poser("avion");
        var pq = Minecraft.getInstance().player;
        Quete.demo("Le checkpoint", "Parler au brigadier Rayek, porte nord", "", (int) pq.getX() + 170, (int) pq.getZ() - 170, "Porte nord");
    }

    /** Carte à brouillard d'essai : des cases vues autour du joueur, trois lieux connus, trois alliés (un hors de la vue). */
    static void carte(double zoom) {
        var p = p();
        int n = 192, cell = 64, x0 = -6144;
        boolean[] v = new boolean[n * n];
        int pi = (int) ((p.getX() - x0) / cell), pj = (int) ((p.getZ() - x0) / cell);
        for (int j = -6; j <= 6; j++) for (int i = -3; i <= 14; i++) if (Math.abs(j) + Math.abs(i - 5) < 11 && pi + i >= 0 && pj + j >= 0 && pi + i < n && pj + j < n) v[(pj + j) * n + pi + i] = true;
        int[][] zones = {{2448, -3088, 2624, -2960}, {2304, -2112, 2594, -1818}};
        for (int[] z : zones) for (int x = z[0]; x <= z[2]; x += cell) for (int zz = z[1]; zz <= z[3]; zz += cell) v[((zz - x0) / cell) * n + (x - x0) / cell] = true;
        StringBuilder hex = new StringBuilder();
        for (int w = 0; w < n * n / 32; w++) {
            long m = 0;
            for (int b = 0; b < 32; b++) if (v[w * 32 + b]) m |= 1L << b;
            hex.append(String.format("%08x", m));
        }
        String px = String.valueOf((int) p.getX()), pz = String.valueOf((int) p.getZ());
        int ax = (int) p.getX(), az = (int) p.getZ();
        String lieux = "[[\"longoni\",\"Longoni\",2448,-3088,2624,-2960,true],[\"majicavo\",\"Majicavo\",2304,-2112,2594,-1818,true],[\"mamoudzou\",\"Mamoudzou\",2864,-1472,3120,-640,false],"
                + "[\"coconi\",\"Coconi\",-1104,-1088,-880,-784,false],[\"vahibe\",\"Vahibé\",-2096,2000,-1968,2128,true],[\"mont_benara\",\"Mont Bénara\",192,1408,256,1472,false],"
                + "[\"zamani\",\"Parc de Zamani\",-1408,4544,-1280,4672,false],[\"dembeni\",\"Dembéni\",1984,192,2112,320,false],[\"sada\",\"Sada\",-4000,448,-3872,576,false],"
                + "[\"marche\",\"Marché gris\"," + (ax + 230) + "," + (az - 150) + "," + (ax + 260) + "," + (az - 120) + ",true]]";
        String allies = "[[\"eniydeal\"," + (ax + 120) + "," + (az + 90) + "],[\"FlatRedX\"," + (ax + 135) + "," + (az + 100) + "],[\"Nadjim\"," + (ax + 2400) + "," + (az + 1400) + "]]";
        Carte.demoZoom(zoom);
        Carte.demo("{\"x0\":-6144,\"z0\":-6144,\"cellule\":64,\"n\":192,\"vus\":\"" + hex + "\",\"lieux\":" + lieux + ",\"allies\":" + allies + "}");
    }

    private static net.minecraft.world.entity.player.Player p() {
        return Minecraft.getInstance().player;
    }

    private static int attente = -1;
    private static int scene = -1, capture;
    private static long base;
    private static boolean demandee;
    private static int pause;

    private static void gazDevant(double d) {
        var p = Minecraft.getInstance().player;
        var v = p.getLookAngle();
        Alertes.gaz(p.getX() + v.x * d, p.getEyeY() - 0.4, p.getZ() + v.z * d, 630);
    }

    private static void tenir(ItemStack it) {
        var p = Minecraft.getInstance().player;
        p.getInventory().setItem(p.getInventory().selected, it);
    }

    /** Commande lancée sur le serveur intégré, comme un opérateur (le monde de test n'a pas les commandes activées). */
    private static void serveur(String c) {
        var s = Minecraft.getInstance().getSingleplayerServer();
        if (s == null) return;
        s.execute(() -> s.getCommands().performPrefixedCommand(s.createCommandSourceStack().withSuppressedOutput(), c));
    }

    private static void regard(net.minecraft.world.entity.player.Player p) {
        p.setYRot(150f);
        p.setXRot(18f);
        p.yRotO = 150f;
        p.xRotO = 18f;
        p.setYHeadRot(150f);
    }

    static long tournerApres = -1;

    /**
     * Boîte de dialogue du mod de récit. Le personnage est le PNJ du monde qui porte ce nom (ou le PNJ le plus proche),
     * à défaut le villageois immobile posé devant le joueur. Réponses : « + » devant pour accepter, « - » pour refuser.
     */
    private static void dialogue(String nom, String texte, boolean joueur, String... reponses) {
        var mc = Minecraft.getInstance();
        int id = -1, proche = -1, villageois = -1;
        double dMin = Double.MAX_VALUE;
        String cherche = nom.toLowerCase(java.util.Locale.ROOT);
        for (var e : mc.level.entitiesForRendering()) {
            if (e instanceof net.minecraft.world.entity.npc.Villager) villageois = e.getId();
            if (!net.minecraft.core.registries.BuiltInRegistries.ENTITY_TYPE.getKey(e.getType()).getNamespace().equals("easy_npc")) continue;
            String n = e.hasCustomName() ? e.getCustomName().getString().toLowerCase(java.util.Locale.ROOT) : "";
            if (id < 0 && !n.isEmpty() && (n.contains(cherche) || cherche.contains(n))) id = e.getId();
            double d = e.distanceToSqr(mc.player);
            if (d < dMin) {
                dMin = d;
                proche = e.getId();
            }
        }
        if (id < 0) id = proche >= 0 ? proche : villageois;
        AtheriaHud.LOG.info("[HUD] démonstration : dialogue {} avec l'entité {}", nom, id);
        var cible = id >= 0 ? mc.level.getEntity(id) : null;
        if (cible != null && mc.player != null) {
            double ang = Math.toRadians(cible.getYRot());
            double px = cible.getX() - Math.sin(ang) * 2.6, pz = cible.getZ() + Math.cos(ang) * 2.6;
            double dx = cible.getX() - px, dz = cible.getZ() - pz, dy = cible.getEyeY() - (cible.getY() + mc.player.getEyeHeight());
            float lacet = (float) Math.toDegrees(Math.atan2(-dx, dz)), tangage = (float) -Math.toDegrees(Math.atan2(dy, Math.hypot(dx, dz)));
            mc.player.moveTo(px, cible.getY(), pz, lacet, tangage);
            mc.player.yRotO = lacet;
            mc.player.xRotO = tangage;
            mc.player.setYHeadRot(lacet);
        }
        var v = new com.google.gson.JsonObject();
        v.addProperty("nom", nom);
        v.addProperty("entite", id);
        v.addProperty("vitesse", 5000); // l'horloge de la démonstration saute : texte entier tout de suite
        var l = new com.google.gson.JsonArray();
        var a = new com.google.gson.JsonObject();
        a.addProperty("texte", texte);
        if (joueur) a.addProperty("joueur", true);
        l.add(a);
        v.add("lignes", l);
        var c = new com.google.gson.JsonArray();
        for (String r : reponses) {
            var o = new com.google.gson.JsonObject();
            if (r.startsWith("+")) o.addProperty("style", "accepter");
            if (r.startsWith("-")) o.addProperty("style", "refuser");
            o.addProperty("texte", r.startsWith("+") || r.startsWith("-") ? r.substring(1) : r);
            c.add(o);
        }
        v.add("choix", c);
        Dialogue.ouvrir(v);
    }

    private static void finScene() {
        tournerApres = -1;
        if (Minecraft.getInstance().screen != null) Minecraft.getInstance().setScreen(null);
        serveur("kill @e[tag=atheria_demo]");
        Notes.tout();
        Alertes.tout();
        Conduite.effacer();
        Radio.tout();
        Bannieres.tout();
        Titres.tout();
        Cycle.tout();
        Air.tout();
        Bruit.tout();
        Alliance.tout();
        Quete.tout();
        tenir(ItemStack.EMPTY);
        p().getInventory().offhand.set(0, ItemStack.EMPTY);
        serveur("bossbar remove atheria:demo");
        serveur("effect clear " + p().getGameProfile().getName());
        Minecraft.getInstance().gui.getChat().clearMessages(false);
    }

    static void tick() {
        if (!ACTIF) return;
        Minecraft mc = Minecraft.getInstance();
        var p = mc.player;
        if (p == null || mc.level == null) return;
        if (attente < 0) {
            attente = 900;
            AtheriaHud.LOG.info("[HUD] démonstration : préparation");
            String n = p.getGameProfile().getName();
            serveur("time set 4500");
            serveur("weather clear");
            serveur("gamerule doDaylightCycle false");
            serveur("gamerule doWeatherCycle false");
            // une démo interrompue a pu laisser le joueur au sol (ou mort) : on le remet en l'air, invulnérable
            // FirstAid peut l'avoir laissé « à terre » : on le tue une fois pour effacer cet état, il réapparaît en créatif
            serveur("gamemode creative " + n);
            serveur("kill " + n);
            serveur("effect give " + n + " minecraft:resistance 3600 255 true");
            return;
        }
        regard(p);
        if (attente > 0) {
            // le monde de test fait apparaître le joueur en l'air : on le fige en vol créatif une fois le terrain chargé
            if (attente == 240) serveur("gamemode creative " + p.getGameProfile().getName());
            if (p.isDeadOrDying()) p.respawn();
            if (attente == 820) serveur("effect give " + p.getGameProfile().getName() + " minecraft:resistance 3600 255 true");
            // un villageois immobile devant le joueur, pour les dialogues
            // -Datheria.hud.demo.tp="x y z" : la démonstration se joue à cet endroit, devant le vrai personnage du lieu
            if (attente == 200 && !TP.isEmpty()) serveur("tp " + p.getGameProfile().getName() + " " + TP);
            if (attente == 150 && TP.isEmpty()) serveur("execute as " + p.getGameProfile().getName() + " at @s rotated 150 0 run summon minecraft:villager ^ ^-1.2 ^2.6 {NoAI:1b,NoGravity:1b,Silent:1b,Invulnerable:1b,Rotation:[-30f,0f]}");
            if (attente <= 200) {
                p.getAbilities().flying = true;
                p.onUpdateAbilities();
                p.setDeltaMovement(0, 0, 0);
            }
            if (--attente == 0) scene = 0;
            return;
        }
        if (demandee || scene < 0) return;
        if (pause > 0) {
            pause--;
            return;
        }
        if (scene >= SCENES.size()) {
            Dessin.figee = -1;
            AtheriaHud.LOG.info("[HUD] démonstration terminée");
            mc.stop();
            scene = -1;
            return;
        }
        Scene s = SCENES.get(scene);
        if (capture == 0 && base == 0) {
            mc.gui.getChat().clearMessages(false);
            base = System.nanoTime() / 1_000_000L;
            Dessin.figee = base;
            s.debut().run();
            Radio.tick();
            Notes.tick();
            Bannieres.tick();
            Cycle.tick();
        }
        if (capture < s.captures().size()) {
            Dessin.figee = base + s.captures().get(capture).ms();
            if (tournerApres >= 0 && Dessin.figee >= base + tournerApres && mc.screen instanceof Livre l) {
                long f = Dessin.figee;
                Dessin.figee = base + tournerApres;
                l.keyPressed(org.lwjgl.glfw.GLFW.GLFW_KEY_RIGHT, 0, 0);
                Dessin.figee = f;
                tournerApres = -1;
            }
            demandee = true;
            return;
        }
        finScene();
        scene++;
        capture = 0;
        base = 0;
        pause = 10;
    }

    static void image() {
        if (!ACTIF || !demandee) return;
        Scene s = SCENES.get(scene);
        String nom = s.captures().get(capture).nom();
        Minecraft mc = Minecraft.getInstance();
        if (!nom.startsWith("_")) Screenshot.grab(mc.gameDirectory, nom + ".png", mc.getMainRenderTarget(), c -> AtheriaHud.LOG.info("[HUD] capture {}", nom));
        demandee = false;
        capture++;
        pause = 4;
    }
}

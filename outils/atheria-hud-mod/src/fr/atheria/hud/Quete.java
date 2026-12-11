package fr.atheria.hud;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.math.Axis;
import dev.ftb.mods.ftbquests.client.ClientQuestFile;
import dev.ftb.mods.ftbquests.client.FTBQuestsClientConfig;
import dev.ftb.mods.ftbquests.client.PinnedQuestsTracker;
import dev.ftb.mods.ftbquests.client.PinnedTrackerVisibility;
import dev.ftb.mods.ftbquests.quest.Chapter;
import dev.ftb.mods.ftbquests.quest.ChapterGroup;
import dev.ftb.mods.ftbquests.quest.DependencyRequirement;
import dev.ftb.mods.ftbquests.quest.Quest;
import dev.ftb.mods.ftbquests.quest.QuestObject;
import dev.ftb.mods.ftbquests.quest.TeamData;
import dev.ftb.mods.ftbquests.quest.task.Task;
import it.unimi.dsi.fastutil.longs.LongSet;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ChatScreen;
import net.minecraft.world.level.Level;

import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Objectif de quête permanent (Mika 27/11) : le joueur voit toujours, en haut de la colonne de droite, l'étape en cours
 * de l'histoire principale (chapitres du groupe « Campagne »), la tâche qui reste à faire et, quand l'étape a un lieu
 * connu, une flèche, la distance et le nom du lieu. Plus besoin d'ouvrir le livre de quêtes pour savoir où aller.
 * Lu côté client sur les données de FTB Quests ; les lieux viennent de assets/atheria_hud/quetes_cibles.json
 * (identifiant de quête → x, z, nom du lieu, puis d'autres lieux possibles : le plus proche est montré).
 * La radio et les cartes d'alliance passent dessous (Disposition.hautDroite).
 * <p>
 * 1.1.1 (Mika 2/12 : « l'affichage dans le HUD cohérent, les quêtes annexes aussi, si on choisit plusieurs quêtes en même
 * temps ») :
 * <ul>
 * <li>« Un choix t'attend » ne s'affiche plus que pour un vrai choix exclusif du livre (quêtes filles d'une quête à
 * « une seule suite possible »), où qu'elles soient placées. Avant, toute colonne de quêtes à faire en parallèle
 * passait pour un choix de camp.</li>
 * <li>Plusieurs étapes ouvertes en même temps : celle que le joueur suit dans le livre passe en premier, sinon la
 * première du livre qui fait avancer l'histoire (elle ouvre une suite) ; le pied du ruban dit combien d'autres sont
 * ouvertes. Les étapes sans suite (à-côtés d'un chapitre) ne passent en tête que quand plus rien d'autre n'avance.</li>
 * <li>Plusieurs voies pour un même but (les trois traversées vers Petite-Terre) : « Plusieurs voies possibles », puis,
 * une fois l'une faite, les autres ne retiennent plus l'objectif. Avant, il restait bloqué dessus jusqu'à la fin.</li>
 * <li>Les quêtes suivies dans le livre (bouton « suivre » de FTB Quests), annexes comprises, tiennent sur un second
 * ruban sous l'objectif : une ligne par quête, avec son avancée. Le panneau d'origine de FTB Quests, qui se posait au
 * même endroit par-dessus l'objectif, est éteint.</li>
 * <li>Le second ruban s'efface tant que la radio parle ou qu'une invitation d'alliance est affichée : elles gardent
 * toute la colonne.</li>
 * </ul>
 * <p>
 * 1.1.5 (Mika 4/12 : « l'objectif de quête est vraiment gênant à la longue, il est constamment sur l'écran et ça casse mon
 * immersion ; soit on l'allège, soit il ne s'affiche que pendant les moments cruciaux ») : l'objectif et les quêtes
 * suivies ne restent plus à l'écran. Ils glissent en place aux moments qui comptent, puis se rangent :
 * <ul>
 * <li>nouvelle étape (12 s), tâche franchie (7 s), compteur qui avance (4 s), quête suivie qui change (7 s) ;</li>
 * <li>en approchant du lieu (moins de 60 m : 8 s) et en y arrivant (« Tu y es », 6 s) ;</li>
 * <li>à la connexion et au retour après une mort (10 s) ;</li>
 * <li>à la demande : maintenir Tab (la liste des joueurs) ou la touche « Revoir l'objectif » (libre par défaut).</li>
 * </ul>
 * Option « Objectif de quête : toujours affiché » dans Options &gt; Réglages auto Atheria pour qui préfère l'avoir en
 * permanence (config/atheria_hud/affichage.txt, objectif=toujours). Quand il est caché, la radio et les cartes
 * d'alliance remontent en tête de colonne.
 */
final class Quete {
    private Quete() {
    }

    /** Groupe de chapitres « Campagne » (prologue, chapitres 1 à 5, final). */
    private static final long GROUPE = 0x655C988475622574L;
    private static final float LARGEUR = 168;
    private static final int BLANC = 0xF4EFE4, VERT = 0x7FD36A;
    /** Lignes du ruban des quêtes suivies : jamais plus, le reste est compté (« + 2 autres »). */
    private static final int SUIVIES_MAX = 4;

    private record Cible(int x, int z, String lieu) {
    }

    /** Une quête suivie : son titre, son avancée (« 3/8 », « 40 % », « ✓ »), finie ou non. */
    private record Suivie(String titre, String etat, boolean finie) {
    }

    private static Map<Long, List<Cible>> cibles;
    private static boolean horsService;

    private static long questId = -1;
    private static String titre, tache, avancement;
    private static List<Cible> lieux = List.of();
    private static Cible cible;
    private static long debut;
    private static List<Suivie> suivies = List.of();
    private static long debutSuivies;

    private static boolean demo;

    // ------------------------------------------------------------------ 1.1.5 : montré aux moments qui comptent
    private static final long NOUVEAU = 12_000, TACHE = 7_000, COMPTE = 4_000, APPROCHE = 8_000, ARRIVEE = 6_000,
            ENTREE = 10_000, DEMANDE = 1_200;
    /** Touche « Revoir l'objectif » : libre par défaut (Tab, la liste des joueurs, fait déjà ce travail). */
    static final net.minecraft.client.KeyMapping REVOIR = new net.minecraft.client.KeyMapping("key.atheria_hud.objectif",
            com.mojang.blaze3d.platform.InputConstants.UNKNOWN.getValue(), "key.categories.atheria_hud");
    private static long jusque;
    private static float presence;
    private static long presenceT;
    private static String tacheAvant = "", compteAvant = "";
    /** 0 loin du lieu, 1 à moins de 60 m, 2 sur place (moins de 16 m) ; on ne repart « loin » qu'au-delà de 90 m. */
    private static int zone;
    private static Object joueurAvant;
    private static boolean permisAvant;
    /** Une nouvelle étape pas encore vue : le trait de surligneur passe quand l'objectif apparaît. */
    private static boolean surligner;
    /** L'objectif s'est rangé tout seul au moins une fois cette partie (l'astuce « Tab » ne vient qu'après). */
    private static boolean range;

    /** Montrer l'objectif au moins ms millisecondes à partir de maintenant. */
    static void montrer(long ms) {
        if (ms > DEMANDE) AtheriaHud.LOG.debug("[HUD] objectif montré {} ms (titre {}, permis {})", ms, titre, Rythme.objectifVisible());
        long t = Dessin.maintenant() + ms;
        if (t > jusque) jusque = t;
    }

    private static boolean voulu() {
        return demo || Rythme.objectifToujours() || Dessin.maintenant() < jusque;
    }

    /**
     * Présence de l'objectif à l'écran, de 0 (rangé) à 1 (en place), qui suit en douceur ce qui est voulu (0,35 s pour
     * glisser). La colonne de droite suit la même valeur : la radio remonte et redescend sans à-coup.
     */
    private static float presence() {
        long t = Dessin.maintenant();
        float dt = presenceT == 0 ? 0 : Math.min(0.25f, (t - presenceT) / 1000f);
        presenceT = t;
        float cible = Rythme.objectifVisible() && voulu() ? 1f : 0f;
        float avant = presence;
        if (cible > presence) presence = Math.min(1f, presence + dt / 0.35f);
        else if (cible < presence) presence = Math.max(0f, presence - dt / 0.5f);
        if (avant == 0f && presence > 0f && surligner) {
            debut = t; // le surligneur passe sous le titre quand le joueur le découvre
            surligner = false;
        }
        if (avant > 0f && presence == 0f && cible == 0f && !range && titre != null) {
            range = true;
            Rythme.astuceObjectif();
        }
        return presence;
    }

    /** Démo des captures : un objectif fixe, sans FTB Quests. */
    static void demo(String t, String ta, String av, int x, int z, String lieu) {
        demo = true;
        titre = t;
        tache = ta;
        avancement = av;
        cible = new Cible(x, z, lieu);
        lieux = List.of(cible);
        debut = Dessin.maintenant();
    }

    /** Démo des captures : les quêtes suivies (titre, avancée, titre, avancée…). */
    static void demoSuivies(String... paires) {
        List<Suivie> l = new ArrayList<>();
        for (int i = 0; i + 1 < paires.length; i += 2) l.add(new Suivie(paires[i], paires[i + 1], paires[i + 1].startsWith("✓")));
        suivies = l;
        debutSuivies = Dessin.maintenant();
    }

    static void tout() {
        demo = false;
        jusque = 0;
        presence = 0;
        zone = 0;
        joueurAvant = null;
        permisAvant = false;
        tacheAvant = compteAvant = "";
        range = false;
        questId = -1;
        titre = null;
        cible = null;
        lieux = List.of();
        suivies = List.of();
    }

    /** Place prise en haut de la colonne de droite (0 si rien n'est affiché). */
    static float hauteur() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.options.hideGui) return 0;
        float k = k(mc.getWindow().getGuiScaledWidth());
        float pr = presence();
        if (pr <= 0f) return 0;
        float h = 0;
        if (titre != null) h += hauteurUnites(cibleVisible(mc)) * k + 8;
        int n = lignesSuivies(mc.getWindow().getGuiScaledHeight(), h);
        if (n > 0) h += hauteurSuivies(n) * k + 6;
        return h * Dessin.lisse(pr);
    }

    // ------------------------------------------------------------------ planche C1 : bout de ruban de masquage, stylo bille
    private static final float W = 270;
    private static final int RUBAN = 0xE9DCB6, ENCRE = 0x1B1B1B, BILLE = 0x22337A, VERT_ENCRE = 0x2E6B34;

    private static float k(int L) {
        return Math.min(1.1f, L / 960f * 0.75f);
    }

    private static float px(float css) {
        return css / 11.5f;
    }

    private static java.util.List<String> lignesTache() {
        if (tache == null || tache.isEmpty()) return java.util.List.of();
        java.util.List<String> l = DA.lignes(DA.STYLO, tache, W - 28, px(22));
        if (l.size() > 2) {
            String deux = l.get(1);
            while (deux.length() > 1 && DA.l(DA.STYLO, deux + "…") * px(22) > W - 28) deux = deux.substring(0, deux.length() - 1);
            l = java.util.List.of(l.get(0), deux.trim() + "…");
        }
        return l;
    }

    private static float hauteurUnites(boolean avecCible) {
        boolean pied = avecCible || !pied().isEmpty();
        return 10 + 27 + lignesTache().size() * 25 + (pied ? 24 : 0) + 12;
    }

    /** Boussole : le lieu de l'étape en cours (x, z), ou rien. */
    static int[] cibleXZ(Minecraft mc) {
        return cibleVisible(mc) ? new int[]{cible.x(), cible.z()} : null;
    }

    private static boolean cibleVisible(Minecraft mc) {
        return cible != null && mc.level != null && mc.level.dimension() == Level.OVERWORLD;
    }

    // ------------------------------------------------------------------ second ruban : les quêtes suivies
    private static final float SUIVIE_LIGNE = 22, SUIVIES_TETE = 21, SUIVIES_MARGE = 9;

    private static float hauteurSuivies(int lignes) {
        return SUIVIES_MARGE + SUIVIES_TETE + lignes * SUIVIE_LIGNE + SUIVIES_MARGE;
    }

    /**
     * Nombre de lignes du ruban des quêtes suivies (0 = pas de ruban). Il s'efface quand la radio parle ou qu'une
     * invitation d'alliance est là (elles gardent toute la colonne), et ne descend jamais sous le bas de l'écran ni sur
     * les touches de conduite.
     */
    private static int lignesSuivies(int H, float dessus) {
        if (suivies.isEmpty()) return 0;
        if (!demo && (Radio.occupee() || Alliance.hauteur() > 0)) return 0;
        Minecraft mc = Minecraft.getInstance();
        float k = k(mc.getWindow().getGuiScaledWidth());
        float haut = Disposition.baseDroite(H) + 6 + dessus;
        float bas = Math.min(H - 6, Conduite.hautDroite - 4);
        int place = (int) Math.floor((bas - haut - (SUIVIES_MARGE * 2 + SUIVIES_TETE) * k) / (SUIVIE_LIGNE * k));
        return Math.max(0, Math.min(Math.min(suivies.size(), SUIVIES_MAX), place));
    }

    private static void chargerCibles() {
        cibles = new HashMap<>();
        try {
            var res = Minecraft.getInstance().getResourceManager().getResource(AtheriaHud.rl("quetes_cibles.json"));
            if (res.isEmpty()) return;
            try (var r = new InputStreamReader(res.get().open(), StandardCharsets.UTF_8)) {
                JsonObject o = JsonParser.parseReader(r).getAsJsonObject();
                for (Map.Entry<String, JsonElement> e : o.entrySet()) {
                    var a = e.getValue().getAsJsonArray();
                    List<Cible> l = new ArrayList<>();
                    l.add(new Cible(a.get(0).getAsInt(), a.get(1).getAsInt(), a.get(2).getAsString()));
                    // à partir du 5e élément : d'autres lieux où la même étape peut se faire, [x, z, nom]
                    for (int i = 4; i < a.size(); i++) {
                        if (!a.get(i).isJsonArray()) continue;
                        var b = a.get(i).getAsJsonArray();
                        l.add(new Cible(b.get(0).getAsInt(), b.get(1).getAsInt(), b.get(2).getAsString()));
                    }
                    cibles.put(Long.parseUnsignedLong(e.getKey(), 16), l);
                }
            }
        } catch (Throwable t) {
            AtheriaHud.LOG.warn("[HUD] quête : lieux illisibles", t);
        }
    }

    static void tick() {
        Minecraft mc = Minecraft.getInstance();
        while (REVOIR.consumeClick()) montrer(DEMANDE);
        if (demo || horsService || mc.player == null) return;
        // connexion, ou retour après une mort (le jeu crée un nouveau joueur) : où en est-on ? À la connexion, l'objectif
        // attend que le serveur dise où en est le joueur (jusqu'à 12 s) : les 10 s partent quand il a le droit d'apparaître
        boolean permis = Rythme.objectifVisible();
        if (mc.player != joueurAvant || (permis && !permisAvant)) {
            joueurAvant = mc.player;
            montrer(ENTREE);
        }
        permisAvant = permis;
        // à la demande : Tab (la liste des joueurs) ou la touche « Revoir l'objectif », tant qu'on la tient
        if (mc.screen == null && (mc.options.keyPlayerList.isDown() || REVOIR.isDown())) montrer(DEMANDE);
        if (mc.player.tickCount % 10 != 0) {
            // entre deux lectures du livre : le lieu le plus proche suit le joueur
            if (mc.player.tickCount % 10 == 5) {
                cible = plusProche(mc);
                approche(mc);
            }
            return;
        }
        try {
            calculer();
            cible = plusProche(mc);
            approche(mc);
        } catch (NoClassDefFoundError e) {
            horsService = true; // FTB Quests absent
            titre = null;
            suivies = List.of();
        } catch (Throwable t) {
            AtheriaHud.LOG.debug("[HUD] quête", t);
        }
    }

    /** En approchant du lieu de l'étape, puis en y arrivant, l'objectif revient (flèche, distance, « Tu y es »). */
    private static void approche(Minecraft mc) {
        if (!cibleVisible(mc) || titre == null) {
            zone = 0;
            return;
        }
        double dx = cible.x() + 0.5 - mc.player.getX(), dz = cible.z() + 0.5 - mc.player.getZ();
        double d = Math.sqrt(dx * dx + dz * dz);
        int z = d < 16 ? 2 : d < 60 ? 1 : d > 90 ? 0 : Math.min(zone, 1);
        if (z > zone) montrer(z == 2 ? ARRIVEE : APPROCHE);
        zone = z;
    }

    private static Cible plusProche(Minecraft mc) {
        if (lieux.isEmpty() || mc.player == null) return null;
        Cible m = null;
        double dm = Double.MAX_VALUE;
        for (Cible c : lieux) {
            double dx = c.x() + 0.5 - mc.player.getX(), dz = c.z() + 0.5 - mc.player.getZ(), d = dx * dx + dz * dz;
            if (d < dm) {
                dm = d;
                m = c;
            }
        }
        return m;
    }

    private static String propre(String s) {
        return s == null ? "" : s.replaceAll("[§&][0-9a-fk-or]", "").trim();
    }

    private static java.lang.reflect.Field champMax;
    private static boolean champMaxCherche;

    /** Nombre de suites qu'on peut finir après cette quête (0 = toutes) : c'est ce qui fait un choix exclusif. */
    private static int suitesPossibles(Quest q) {
        try {
            if (!champMaxCherche) {
                champMaxCherche = true;
                champMax = Quest.class.getDeclaredField("maxCompletableDeps");
                champMax.setAccessible(true);
            }
            return champMax == null ? 0 : champMax.getInt(q);
        } catch (Throwable t) {
            champMax = null;
            return 0;
        }
    }

    /** La quête mère dont cette quête est une des voies exclusives, ou null. */
    private static Quest choixDe(Quest q) {
        if (!q.isExclusiveQuest()) return null;
        for (QuestObject d : q.streamDependencies().toList()) if (d instanceof Quest p && suitesPossibles(p) > 0) return p;
        return null;
    }

    private static boolean ouverte(Quest q, TeamData td) {
        return !td.isCompleted(q) && q.isVisible(td) && td.canStartTasks(q);
    }

    private static java.lang.reflect.Field champExigence;
    private static boolean champExigenceCherche;

    /** Cette quête s'ouvre-t-elle dès qu'une seule de ses quêtes mères est finie ? */
    private static boolean uneSuffit(Quest d) {
        try {
            if (d.getMinRequiredDependencies() > 0) return d.getMinRequiredDependencies() < d.streamDependencies().count();
            if (!champExigenceCherche) {
                champExigenceCherche = true;
                champExigence = Quest.class.getDeclaredField("dependencyRequirement");
                champExigence.setAccessible(true);
            }
            return champExigence != null && ((DependencyRequirement) champExigence.get(d)).needOnlyOne();
        } catch (Throwable t) {
            champExigence = null;
            return false;
        }
    }

    /** Les suites de cette quête qui ne sont pas encore ouvertes : ce qu'elle fait avancer. */
    private static List<Quest> suitesFermees(Quest q, TeamData td) {
        List<Quest> l = new ArrayList<>();
        for (QuestObject o : q.getDependants()) if (o instanceof Quest d && !td.isCompleted(d) && !td.areDependenciesComplete(d)) l.add(d);
        return l;
    }

    /**
     * Deux étapes ouvertes sont deux voies pour le même but quand une suite commune s'ouvre dès que l'une des deux est
     * finie (les trois traversées vers Petite-Terre). Une fois l'une faite, l'autre ne fait plus rien avancer.
     */
    private static boolean memeBut(Quest a, Quest b, TeamData td) {
        for (Quest d : suitesFermees(a, td)) if (uneSuffit(d) && d.hasDependency(b)) return true;
        return false;
    }

    /** L'étape en cours de l'histoire, puis les quêtes suivies dans le livre. */
    private static void calculer() {
        if (!ClientQuestFile.exists()) {
            titre = null;
            suivies = List.of();
            return;
        }
        ClientQuestFile f = ClientQuestFile.INSTANCE;
        TeamData td = f.selfTeamData;
        ChapterGroup g = f.getChapterGroup(GROUPE);
        if (td == null) {
            titre = null;
            suivies = List.of();
            return;
        }
        // le panneau d'origine des quêtes suivies se pose sur l'objectif : il est éteint, le second ruban le remplace
        try {
            if (FTBQuestsClientConfig.PINNED_VISIBILITY.get() != PinnedTrackerVisibility.HIDDEN) {
                FTBQuestsClientConfig.PINNED_VISIBILITY.set(PinnedTrackerVisibility.HIDDEN);
                PinnedQuestsTracker.INSTANCE.refresh();
            }
        } catch (Throwable t) {
            AtheriaHud.LOG.debug("[HUD] quête : panneau d'origine", t);
        }
        if (cibles == null) chargerCibles();
        Minecraft mc = Minecraft.getInstance();
        LongSet epingles = td.getPinnedQuestIds(mc.player);
        Quest montree = null;
        java.util.Set<Long> duChoix = new java.util.HashSet<>();
        boolean trouve = false;
        if (g != null) {
            List<Chapter> chapitres = new ArrayList<>(g.getChapters());
            chapitres.sort(Comparator.comparingInt(Chapter::getIndex));
            // 1er passage : les étapes qui font avancer l'histoire (elles ouvrent une suite), dans l'ordre des chapitres.
            // 2e passage, s'il n'y en a aucune : ce qui reste à finir, en partant du dernier chapitre (la toute dernière
            // quête de l'histoire n'ouvre rien : c'est elle qu'on montre, pas un reste du chapitre 1).
            for (int passe = 0; passe < 2 && !trouve; passe++) {
                for (int ic = 0; ic < chapitres.size() && !trouve; ic++) {
                    Chapter c = chapitres.get(passe == 0 ? ic : chapitres.size() - 1 - ic);
                    List<Quest> ouvertes = new ArrayList<>(), avancent = new ArrayList<>();
                    for (Quest q : c.getQuests()) {
                        if (q.isOptional() || !ouverte(q, td)) continue;
                        ouvertes.add(q);
                        // une voie d'un choix exclusif compte toujours ; une étape sans suite est un but en soi ; une étape dont toutes les suites sont déjà ouvertes
                        // (l'autre voie a été prise) ne sert plus : elle n'est montrée que si le joueur la suit
                        if (passe == 0 ? (choixDe(q) != null || !suitesFermees(q, td).isEmpty()) : q.getDependants().isEmpty()) avancent.add(q);
                    }
                    if (avancent.isEmpty()) continue;
                    Comparator<Quest> ordre = Comparator.comparingDouble(Quest::getX).thenComparingDouble(Quest::getY);
                    avancent.sort(ordre);
                    // l'étape suivie par le joueur dans le livre passe devant
                    Quest q = avancent.get(0);
                    for (Quest o : avancent) {
                        if (epingles.contains(o.id)) {
                            q = o;
                            break;
                        }
                    }
                    // un vrai choix : les autres voies ouvertes de la même quête mère (une seule comptera) ;
                    // ou plusieurs voies pour le même but (une suffit)
                    Quest mere = choixDe(q);
                    List<Quest> voies = new ArrayList<>();
                    if (mere != null) {
                        for (Quest o : ouvertes) if (choixDe(o) == mere) voies.add(o);
                    } else {
                        for (Quest o : avancent) if (o == q || (choixDe(o) == null && memeBut(q, o, td))) voies.add(o);
                    }
                    // les autres étapes ouvertes du chapitre (un choix compte pour une étape, les voies inutiles pour rien)
                    java.util.Set<Object> groupes = new java.util.HashSet<>();
                    for (Quest o : ouvertes) {
                        if (o == q || voies.contains(o)) continue;
                        if (!o.getDependants().isEmpty() && suitesFermees(o, td).isEmpty()) continue;
                        Quest m = choixDe(o);
                        groupes.add(m != null ? m : o);
                    }
                    int enPlus = groupes.size();
                    long id = voies.size() > 1 ? (mere != null ? mere.id : -voies.get(0).id) : q.id;
                    if (id != questId) {
                        // nouvelle étape : elle se montre, le surligneur passe sous son titre
                        questId = id;
                        debut = Dessin.maintenant();
                        surligner = true;
                        zone = 0;
                        montrer(NOUVEAU);
                    }
                    String plus = enPlus == 0 ? "" : enPlus == 1 ? "+ 1 autre étape" : "+ " + enPlus + " autres étapes";
                    if (voies.size() > 1) {
                        titre = mere != null ? "Un choix t'attend" : "Plusieurs voies possibles";
                        tache = "Ouvre le livre de quêtes : " + voies.size() + " voies, " + (mere != null ? "une seule possible." : "une suffit.");
                        avancement = plus;
                        // un lieu seulement si toutes les voies se jouent au même endroit
                        List<Cible> commun = null;
                        for (Quest o : voies) {
                            List<Cible> l = cibles.get(o.id);
                            if (l == null || (commun != null && (commun.get(0).x() != l.get(0).x() || commun.get(0).z() != l.get(0).z()))) {
                                commun = null;
                                break;
                            }
                            commun = l;
                        }
                        lieux = commun == null ? List.of() : List.of(commun.get(0));
                        for (Quest o : voies) duChoix.add(o.id);
                    } else {
                        titre = propre(q.getTitle().getString());
                        tache = "";
                        avancement = "";
                        for (Task t : q.getTasksAsList()) {
                            if (td.isCompleted(t)) continue;
                            tache = propre(t.getTitle().getString());
                            long max = t.getMaxProgress();
                            if (max > 1) avancement = td.getProgress(t) + "/" + max;
                            break;
                        }
                        if (!plus.isEmpty()) avancement = avancement.isEmpty() ? plus : avancement + "  ·  " + plus;
                        List<Cible> l = cibles.get(q.id);
                        lieux = l == null ? List.of() : l;
                        montree = q;
                    }
                    // la même étape avance : une tâche franchie, ou un compteur qui monte
                    String t2 = titre + "|" + tache, c2 = avancement == null ? "" : avancement;
                    if (id == questId && !tacheAvant.isEmpty() && !t2.equals(tacheAvant)) montrer(TACHE);
                    else if (id == questId && !tacheAvant.isEmpty() && !c2.equals(compteAvant)) montrer(COMPTE);
                    tacheAvant = t2;
                    compteAvant = c2;
                    trouve = true;
                }
            }
        }
        if (!trouve) {
            titre = null;
            lieux = List.of();
            questId = -1;
        }
        // les quêtes suivies dans le livre, sauf celle que l'objectif montre déjà
        List<Quest> liste = new ArrayList<>();
        for (long id : epingles) {
            if (id == 1L) continue; // « tout suivre » : trop pour un ruban, l'objectif fait déjà ce travail
            Quest q = f.getQuest(id);
            if (q == null || q == montree || duChoix.contains(id) || !q.isVisible(td)) continue;
            if (td.isCompleted(q) && !td.hasUnclaimedRewards(mc.player.getUUID(), q)) continue;
            liste.add(q);
        }
        liste.sort(Comparator.<Quest>comparingInt(q -> q.getChapter().getGroup().id == GROUPE ? 0 : 1)
                .thenComparingInt(q -> q.getChapter().getIndex()).thenComparingDouble(Quest::getX).thenComparingDouble(Quest::getY));
        List<Suivie> s = new ArrayList<>();
        for (Quest q : liste) {
            boolean finie = td.isCompleted(q);
            // les fiches dont le livre cache le texte tant qu'elles ne sont pas finies restent cachées ici aussi
            boolean cache = !finie && q.getHideTextUntilComplete().get(q.getChapter().isHideTextUntilComplete());
            String t = cache ? propre(q.getChapter().getTitle().getString()) + " : ???" : propre(q.getTitle().getString());
            String etat;
            if (finie) etat = "✓ à réclamer";
            else if (!td.canStartTasks(q)) etat = "fermée";
            else {
                etat = "";
                int restantes = 0;
                Task seule = null;
                for (Task ta : q.getTasksAsList()) {
                    if (td.isCompleted(ta)) continue;
                    restantes++;
                    seule = ta;
                }
                int total = q.getTasksAsList().size();
                if (restantes == 1 && seule.getMaxProgress() > 1) etat = td.getProgress(seule) + "/" + seule.getMaxProgress();
                else if (total > 1) etat = (total - restantes) + "/" + total + " tâches";
                else {
                    int p = td.getRelativeProgress(q);
                    if (p > 0) etat = p + " %";
                }
            }
            s.add(new Suivie(t, etat, finie));
        }
        if (s.isEmpty() != suivies.isEmpty() || s.size() > suivies.size()) debutSuivies = Dessin.maintenant();
        // une quête suivie ajoutée, qui avance ou à réclamer : le ruban revient un moment
        if (!s.isEmpty() && !s.equals(suivies)) montrer(TACHE);
        suivies = s;
    }

    private static String couper(String s, float e, float max) {
        if (Dessin.largeur(Dessin.TEXTE, s) * e <= max) return s;
        while (s.length() > 1 && Dessin.largeur(Dessin.TEXTE, s + "…") * e > max) s = s.substring(0, s.length() - 1);
        return s.trim() + "…";
    }

    private static String couperTitre(String s, float e, float max) {
        if (Dessin.largeur(Dessin.TITRE, s) * e <= max) return s;
        while (s.length() > 1 && Dessin.largeur(Dessin.TITRE, s + "…") * e > max) s = s.substring(0, s.length() - 1);
        return s.trim() + "…";
    }

    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.options.hideGui) return;
        if (mc.screen != null && !(mc.screen instanceof ChatScreen)) return;
        try {
            float pr = presence();
            if (pr <= 0f) return;
            float dessus = 0;
            if (titre != null) {
                dessinerObjectif(g, mc, pr);
                dessus = hauteurUnites(cibleVisible(mc)) * k(g.guiWidth()) + 8;
            }
            int n = lignesSuivies(g.guiHeight(), dessus);
            if (n > 0) dessinerSuivies(g, dessus, n, pr);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] quête : {}", e.toString());
        }
    }

    /** Second ruban, plus étroit et penché dans l'autre sens : une ligne par quête suivie, l'avancée à droite. */
    private static void dessinerSuivies(GuiGraphics g, float dessus, int n, float pr) {
        int L = g.guiWidth(), H = g.guiHeight();
        float k = k(L);
        float y0 = Math.round(Disposition.baseDroite(H) + 6 + dessus);
        float hU = hauteurSuivies(n);
        float xd = L - 8;
        float[] c = Disposition.chat(H);
        if (c[0] > xd - W * k - 20 && c[1] < y0 + hU * k + 4) return;
        float a = Dessin.lisse((Dessin.maintenant() - debutSuivies) / 1000f / 0.4f) * Dessin.lisse(pr);

        g.pose().pushPose();
        g.pose().translate(xd + (1f - Dessin.lisse(pr)) * 14f - W * k, y0, 0);
        g.pose().scale(k, k, 1f);
        DA.pivote(g, W / 2f, hU / 2f, -0.6f);
        float x0 = 22; // un peu plus court que l'objectif : on voit que c'est un autre bout de ruban
        DA.rect(g, x0, 4, W - x0, hU, 0x000000, 0.18f * a);
        DA.rect(g, x0, 0, W - x0, hU, RUBAN, 0.92f * a);
        for (int i = 0; i < hU; i += 6) {
            float d = ((i * 53) % 5) * 0.6f;
            DA.rect(g, x0 - 1.5f + d * 0.3f, i + 2, 1.5f, 3, RUBAN, 0.92f * a);
            DA.rect(g, W - d * 0.3f, i, 1.5f, 3, RUBAN, 0.92f * a);
        }
        float x = x0 + 12, y = SUIVIES_MARGE, droite = W - 14;
        int reste = suivies.size() - n;
        String tete = suivies.size() == 1 ? "QUÊTE SUIVIE" : "QUÊTES SUIVIES";
        DA.t(g, DA.NARROW_GRAS, tete, x, y + 1, ENCRE, 0.7f * a, px(14), 0);
        if (reste > 0) DA.t(g, DA.NARROW_GRAS, "+ " + reste + (reste == 1 ? " autre" : " autres"), droite, y + 1, ENCRE, 0.7f * a, px(14), 1f);
        y += SUIVIES_TETE;
        for (int i = 0; i < n; i++) {
            Suivie s = suivies.get(i);
            float we = s.etat().isEmpty() ? 0 : DA.l(DA.NARROW_GRAS, s.etat()) * px(15) + 10;
            String t = couperDA(DA.STYLO, s.titre(), px(21), droite - x - we);
            DA.t(g, DA.STYLO, t, x, y, s.finie() ? VERT_ENCRE : BILLE, a, px(21), 0);
            if (!s.etat().isEmpty()) DA.t(g, DA.NARROW_GRAS, s.etat(), droite, y + 5, s.finie() ? VERT_ENCRE : ENCRE, a, px(15), 1f);
            y += SUIVIE_LIGNE;
        }
        g.pose().popPose();
    }

    private static void dessinerObjectif(GuiGraphics g, Minecraft mc, float pr) {
        int L = g.guiWidth(), H = g.guiHeight();
        float k = k(L);
        float y0 = Math.round(Disposition.baseDroite(H) + 6);
        boolean avecCible = cibleVisible(mc);
        float hU = hauteurUnites(avecCible);
        float xd = L - 8;
        // jamais sur le chat (écrans étroits) : l'objectif s'efface tant que le chat le couvrirait
        float[] c = Disposition.chat(H);
        if (c[0] > xd - W * k - 20 && c[1] < y0 + hU * k + 4) return;

        float age = (Dessin.maintenant() - debut) / 1000f;
        float apparition = Dessin.lisse(pr);
        float glisse = (1f - apparition) * 14f;
        float a = apparition * Rythme.recul(); // la première heure, il s'efface à moitié derrière une autre information

        g.pose().pushPose();
        g.pose().translate(xd + glisse - W * k, y0, 0);
        g.pose().scale(k, k, 1f);
        DA.pivote(g, W / 2f, hU / 2f, 1f);
        // le ruban : un peu transparent, bords déchirés aux deux bouts
        DA.rect(g, 0, 4, W, hU, 0x000000, 0.2f * a);
        DA.rect(g, 0, 0, W, hU, RUBAN, 0.95f * a);
        for (int i = 0; i < hU; i += 6) {
            float d = ((i * 37) % 5) * 0.6f;
            DA.rect(g, -1.5f + d * 0.3f, i, 1.5f, 3, RUBAN, 0.95f * a);
            DA.rect(g, W - d * 0.3f, i + 3, 1.5f, 3, RUBAN, 0.95f * a);
        }
        // nouvelle étape : un trait de surligneur passe sous le titre pendant deux secondes
        float x = 14, y = 10;
        String t = couperDA(DA.STYLO_GRAS, titre, px(26), W - 28);
        if (age < 2.5f) {
            float s = Dessin.lisse(age / 0.6f) * (1f - Dessin.lisse((age - 1.8f) / 0.7f));
            DA.rect(g, x - 2, y + 9, (DA.l(DA.STYLO_GRAS, t) * px(26) + 4) * s, 14, 0xF4E04D, 0.55f * a);
        }
        DA.t(g, DA.STYLO_GRAS, t, x, y, ENCRE, a, px(26), 0);
        y += 27;
        for (String l : lignesTache()) {
            DA.t(g, DA.STYLO, l, x, y, BILLE, a, px(22), 0);
            y += 25;
        }
        String pied = pied();
        if (!pied.isEmpty())
            DA.t(g, DA.NARROW_GRAS, pied, x, y + 4, BILLE, a, px(16), 0);
        if (avecCible) {
            double dx = cible.x() + 0.5 - mc.player.getX(), dz = cible.z() + 0.5 - mc.player.getZ();
            double dist = Math.sqrt(dx * dx + dz * dz);
            float droite = W - 14;
            if (dist < 16) {
                DA.t(g, DA.NARROW_GRAS, "Tu y es ✓", droite, y + 4, VERT_ENCRE, a, px(16), 1f);
            } else {
                String d = dist >= 1000 ? String.format("%.1f km", dist / 1000).replace('.', ',') : Math.round(dist / 5) * 5 + " m";
                float ws = DA.l(DA.NARROW_GRAS, d) * px(16);
                DA.t(g, DA.NARROW_GRAS, d, droite, y + 4, ENCRE, a, px(16), 1f);
                // flèche à l'encre : vers le haut = droit devant
                float cap = (float) Math.toDegrees(Math.atan2(-dx, dz));
                float rel = cap - mc.player.getYRot();
                rel = ((rel % 360) + 540) % 360 - 180;
                g.pose().pushPose();
                g.pose().translate(droite - ws - 9, y + 4 + 8, 0);
                g.pose().scale(1.6f, 1.6f, 1f);
                fleche(g, 0, 0, rel, Dessin.argb(ENCRE, a));
                g.pose().popPose();
            }
        }
        g.pose().popPose();
    }

    /**
     * Le pied du ruban (avancée de la tâche, « + N autres étapes »). Découverte progressive (Mika 2/12) : la première
     * heure, une seule étape à la fois, le compte des autres n'est pas montré (le livre les garde).
     */
    private static String pied() {
        if (avancement == null) return "";
        if (!Rythme.progressif()) return avancement;
        return avancement.replaceAll("(\\s+·\\s+)?\\+ \\d+ autres? étapes?$", "").trim();
    }

    private static String couperDA(net.minecraft.network.chat.Style st, String s, float e, float max) {
        if (DA.l(st, s) * e <= max) return s;
        while (s.length() > 1 && DA.l(st, s + "…") * e > max) s = s.substring(0, s.length() - 1);
        return s.trim() + "…";
    }

    private static void fleche(GuiGraphics g, float cx, float cy, float degres, int couleur) {
        g.pose().pushPose();
        g.pose().translate(cx, cy, 0);
        g.pose().mulPose(Axis.ZP.rotationDegrees(degres));
        g.pose().scale(0.75f, 0.75f, 1f);
        // pointe
        for (int r = 0; r < 5; r++) g.fill(-r, -5 + r, r + 1, -4 + r, couleur);
        // tige
        g.fill(-1, 0, 2, 5, couleur);
        g.pose().popPose();
    }
}

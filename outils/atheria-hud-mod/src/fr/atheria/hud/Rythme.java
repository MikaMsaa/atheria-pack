package fr.atheria.hud;

import net.minecraft.nbt.CompoundTag;
import net.neoforged.fml.loading.FMLPaths;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Découverte progressive du HUD (Mika 2/12 : « ne pas surcharger le joueur d'informations, qu'il apprenne et s'adapte
 * au serveur progressivement, surtout au début, qu'il ait le temps d'assimiler de manière intuitive »).
 * <p>
 * Le serveur (kubejs/server_scripts/atheria_progressif.js) dit où en est le joueur :
 * <ul>
 * <li>débutant : sa première heure de jeu. Une seule information passagère à la fois (bannière, radio, note du carnet,
 * bandeau du jeu), avec {@value #PAUSE} ms de respiration entre deux ; les annonces de la radio à tout le serveur au
 * plus une toutes les 3 minutes ; pas de bandeau « recette débloquée » ; pas de « + N autres étapes » sous l'objectif.
 * Les alertes de danger, les titres d'entrée des lieux et l'aide de conduite ne sont jamais retenus.</li>
 * <li>radio : la radio de l'île lui parle (Longoni trouvée ou 40 min de jeu). Avant, seuls ses messages personnels
 * importants passent (objet de quête perdu, alliance).</li>
 * </ul>
 * Sans message du serveur (ancien serveur), ou si le joueur a choisi « tout afficher » (Options > Réglages auto Atheria), tout
 * s'affiche comme avant.
 */
final class Rythme {
    private Rythme() {
    }

    private static final long PAUSE = 4000, ECART_ANNONCES = 180_000;
    /**
     * À la connexion, le serveur dit où en est le joueur une à deux secondes après les premiers messages (radio de la
     * semaine, contrats...). Test de Mika le 3/12 : ces premiers messages passaient tous, avant de savoir qu'il était
     * débutant, et s'affichaient en même temps. Désormais rien de passager ne commence et les messages de la radio
     * attendent la réponse du serveur, au plus {@value #ATTENTE_SERVEUR} ms (ancien serveur : tout passe ensuite).
     */
    private static final long ATTENTE_SERVEUR = 12_000;

    private static boolean recu, debutant, radio = true, objectif = true;
    private static Boolean tout;
    private static long libreDepuis, derniereAnnonce, entree;
    private record Attente(String src, String accent, String texte, boolean tous) {
    }
    private static final java.util.ArrayList<Attente> EN_ATTENTE = new java.util.ArrayList<>();

    static void recevoir(CompoundTag d) {
        boolean avant = progressif();
        recu = true;
        debutant = d.getBoolean("debutant");
        radio = d.getBoolean("radio");
        objectif = !d.contains("objectif") || d.getBoolean("objectif");
        if (avant != progressif()) AtheriaHud.LOG.info("[HUD] découverte progressive : {}", progressif() ? "oui" : "non");
        vider();
    }

    static void sortie() {
        recu = false;
        debutant = false;
        radio = true;
        objectif = true;
        derniereAnnonce = 0;
        entree = 0;
        EN_ATTENTE.clear();
    }

    /** Le serveur n'a pas encore dit où en est le joueur, depuis moins de {@value #ATTENTE_SERVEUR} ms. */
    private static boolean attendServeur() {
        return !recu && (entree == 0 || Dessin.maintenant() - entree < ATTENTE_SERVEUR);
    }

    /**
     * L'objectif de quête (à droite) est-il montré ? Mika 3/12 : caché au réveil, il n'apparaît qu'après la première
     * discussion avec Bakoutoubo (le serveur le dit). Caché aussi le temps que le serveur réponde, à la connexion.
     */
    static boolean objectifVisible() {
        if (tout()) return true;
        return recu ? objectif : !attendServeur();
    }

    /** Un message de la radio arrive du serveur (pas demandé par le joueur) : affiché, écarté, ou gardé en attendant le serveur. */
    static void radio(String src, String accent, String texte, boolean tous) {
        if (attendServeur()) {
            if (EN_ATTENTE.size() < 8) EN_ATTENTE.add(new Attente(src, accent, texte, tous));
            return;
        }
        if (radioPasse(src, tous)) Radio.recevoir(src, accent, texte);
    }

    private static void vider() {
        if (EN_ATTENTE.isEmpty()) return;
        var l = new java.util.ArrayList<>(EN_ATTENTE);
        EN_ATTENTE.clear();
        for (Attente m : l) if (radioPasse(m.src(), m.tous())) Radio.recevoir(m.src(), m.accent(), m.texte());
    }

    /** Phase débutant en cours, et le joueur n'a pas demandé à tout voir. */
    static boolean progressif() {
        return recu && debutant && !tout();
    }

    /** Un message radio arrive : passe-t-il ? tous = annonce à tout le serveur. */
    static boolean radioPasse(String src, boolean tous) {
        if (!recu || tout()) return true;
        if (!radio) {
            boolean passe = "radio".equals(src) && !tous;
            if (!passe) AtheriaHud.LOG.info("[HUD] radio pas encore ouverte : message {} gardé hors de l'écran", src);
            return passe;
        }
        if (!debutant || !tous) return true;
        long t = System.currentTimeMillis();
        if (derniereAnnonce > 0 && t - derniereAnnonce < ECART_ANNONCES) {
            AtheriaHud.LOG.info("[HUD] annonce {} écartée (une toutes les 3 min la première heure)", src);
            return false;
        }
        derniereAnnonce = t;
        return true;
    }

    /** Une information passagère est à l'écran. */
    private static boolean occupe() {
        return Bannieres.visible() || Radio.occupeEcran() || Notes.visible() || Titres.actif() || Cycle.actif() || Toasts.visibles();
    }

    /** Appelé en premier à chaque tick du client. */
    static void tick() {
        if (entree == 0 && net.minecraft.client.Minecraft.getInstance().player != null) entree = Dessin.maintenant();
        if (!recu && entree > 0 && !attendServeur() && !EN_ATTENTE.isEmpty()) vider(); // ancien serveur : tout passe
        if (occupe()) libreDepuis = Dessin.maintenant();
    }

    /** Une nouvelle information passagère peut-elle commencer ? Toujours oui hors de la phase débutant. */
    static boolean libre() {
        if (attendServeur() && !tout()) return false;
        if (!progressif()) return true;
        return !occupe() && Dessin.maintenant() - libreDepuis >= PAUSE;
    }

    private static float recul = 1f;
    private static long reculT;

    /**
     * Opacité de l'objectif de quête (à droite) : la première heure, il s'efface à moitié pendant qu'une autre
     * information passagère est à l'écran, pour qu'une seule chose attire l'œil à la fois (Mika 3/12). Appelé une fois
     * par image.
     */
    static float recul() {
        long t = Dessin.maintenant();
        float dt = reculT == 0 ? 0 : Math.min(0.25f, (t - reculT) / 1000f);
        reculT = t;
        float cible = progressif() && (Bannieres.visible() || Radio.occupeEcran() || Notes.visible()) ? 0.3f : 1f;
        recul += (cible - recul) * Math.min(1f, dt * 5f);
        return recul;
    }

    /**
     * Le joueur a demandé une information (bouton de l'inventaire, /titres...) : l'inventaire ouvert la cacherait, il se
     * ferme pour qu'elle se voie tout de suite.
     */
    static void montrerDemande() {
        var mc = net.minecraft.client.Minecraft.getInstance();
        if (mc.screen instanceof net.minecraft.client.gui.screens.inventory.InventoryScreen
                || mc.screen instanceof net.minecraft.client.gui.screens.inventory.CreativeModeInventoryScreen) mc.setScreen(null);
    }

    // ------------------------------------------------------------------ choix du joueur (config/atheria_hud/affichage.txt)
    // tout=oui : tout le HUD dès le début ; objectif=toujours : l'objectif de quête reste à l'écran (Quete 1.1.5) ;
    // astuce_objectif=vue : l'astuce « Tab pour revoir l'objectif » a déjà été montrée.
    private static Path fichier() {
        return FMLPaths.CONFIGDIR.get().resolve("atheria_hud").resolve("affichage.txt");
    }

    private static java.util.Map<String, String> choix;

    private static java.util.Map<String, String> choix() {
        if (choix == null) {
            choix = new java.util.LinkedHashMap<>();
            try {
                Path f = fichier();
                if (Files.exists(f)) {
                    for (String l : Files.readAllLines(f, StandardCharsets.UTF_8)) {
                        l = l.trim();
                        int i = l.indexOf('=');
                        if (l.startsWith("#") || i <= 0) continue;
                        choix.put(l.substring(0, i).trim(), l.substring(i + 1).trim());
                    }
                }
            } catch (Exception e) {
                AtheriaHud.LOG.warn("[HUD] affichage.txt : {}", e.toString());
            }
        }
        return choix;
    }

    private static void ecrire(String cle, String valeur) {
        choix().put(cle, valeur);
        try {
            Path f = fichier();
            Files.createDirectories(f.getParent());
            StringBuilder b = new StringBuilder("# Atheria HUD (Options > Réglages auto Atheria)\n"
                    + "# tout=oui : tout le HUD dès le début (sinon, découverte progressive la première heure)\n"
                    + "# objectif=toujours : l'objectif de quête reste à l'écran (sinon, il se montre aux moments clés et avec Tab)\n");
            for (var e : choix.entrySet()) b.append(e.getKey()).append('=').append(e.getValue()).append('\n');
            Files.writeString(f, b.toString(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            AtheriaHud.LOG.warn("[HUD] affichage.txt : {}", e.toString());
        }
    }

    static boolean tout() {
        if (tout == null) tout = "oui".equals(choix().get("tout"));
        return tout;
    }

    static void tout(boolean v) {
        tout = v;
        ecrire("tout", v ? "oui" : "non");
    }

    static boolean objectifToujours() {
        return "toujours".equals(choix().get("objectif"));
    }

    static void objectifToujours(boolean v) {
        ecrire("objectif", v ? "toujours" : "moments");
        if (!v) Quete.montrer(2_000);
    }

    /** La première fois que l'objectif se range tout seul : une petite astuce dit comment le revoir (une fois par PC). */
    static void astuceObjectif() {
        if ("vue".equals(choix().get("astuce_objectif"))) return;
        ecrire("astuce_objectif", "vue");
        Bannieres.banniere("astuce", "Objectif", "Ton objectif se range tout seul",
                "Il revient quand il y a du nouveau ou que tu approches du lieu. Maintiens Tab pour le revoir quand tu veux.");
    }
}

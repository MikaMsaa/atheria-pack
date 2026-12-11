package fr.atheria.emotes;

import com.mojang.logging.LogUtils;
import dev.kosmx.playerAnim.api.firstPerson.FirstPersonConfiguration;
import dev.kosmx.playerAnim.api.firstPerson.FirstPersonMode;
import dev.kosmx.playerAnim.api.layered.IAnimation;
import dev.kosmx.playerAnim.api.layered.KeyframeAnimationPlayer;
import dev.kosmx.playerAnim.api.layered.ModifierLayer;
import dev.kosmx.playerAnim.api.layered.modifier.AbstractFadeModifier;
import dev.kosmx.playerAnim.core.data.KeyframeAnimation;
import dev.kosmx.playerAnim.core.data.gson.AnimationSerializing;
import dev.kosmx.playerAnim.core.util.Ease;
import dev.kosmx.playerAnim.impl.animation.AnimationApplier;
import dev.kosmx.playerAnim.minecraftApi.PlayerAnimationAccess;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.item.ItemStack;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.packs.resources.Resource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import org.slf4j.Logger;

import java.io.InputStream;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

/**
 * Bibliothèque d'emotes (fichiers Emotecraft .json) et lecture sur n'importe quel personnage humanoïde.
 * Sources, par ordre : dossier emotes/ du jeu (celui de la roue Emotecraft, livré par le pack), puis les emotes
 * d'origine d'Emotecraft (assets emotecraft/emotes). Le nom d'une emote est le nom de son fichier, en minuscules.
 * Joueurs : une couche playerAnimator par joueur (vue par tous les clients qui reçoivent l'ordre).
 * Autres (PNJ Easy NPC) : la même animation, appliquée au modèle humanoïde par LivingEntityRendererMixin.
 * Objets : pendant une emote, les mains montrent l'accessoire de l'emote (bloc « atheria » du fichier :
 * {"main": "atheria:bon_caf", "autre": "..."}) ou rien. Pendant un dialogue Récit, le joueur a les mains vides.
 */
public final class Emotes {
    private Emotes() {
    }

    private static final Logger LOG = LogUtils.getLogger();
    private static final int FONDU = 6; // ticks d'entrée et de sortie
    private static final Map<String, KeyframeAnimation> BIBLIO = new HashMap<>();
    private static final Map<String, String[]> OBJETS = new HashMap<>(); // emote -> {main, autre}
    private static final Map<String, ItemStack> PILES = new HashMap<>();
    private static final String[] GARDER = new String[0]; // l'emote garde ce que le personnage tient (armes)
    private static boolean charge;

    private static final class Etat {
        final ModifierLayer<IAnimation> couche = new ModifierLayer<>();
        final AnimationApplier applique = new AnimationApplier(couche);
        int reste = -1; // ticks avant l'arrêt d'une emote en boucle, -1 = jusqu'à sa fin
        boolean joueur;
        boolean action; // emote d'action du jeu (soin, secours) : garde l'objet tenu
        String nom = "";
        KeyframeAnimation anim;
    }

    private static final Map<Integer, Etat> ETATS = new HashMap<>();
    private static final Map<AbstractClientPlayer, Etat> COUCHES_JOUEURS = new WeakHashMap<>();

    private static void charger() {
        if (charge) return;
        charge = true;
        Path dossier = Minecraft.getInstance().gameDirectory.toPath().resolve("emotes");
        if (Files.isDirectory(dossier)) {
            try (DirectoryStream<Path> ds = Files.newDirectoryStream(dossier, "*.json")) {
                for (Path p : ds) {
                    try (InputStream in = Files.newInputStream(p)) {
                        ajouter(p.getFileName().toString(), in);
                    } catch (Throwable t) {
                        LOG.warn("[Atheria Emotes] {} illisible : {}", p.getFileName(), t.toString());
                    }
                }
            } catch (Throwable t) {
                LOG.warn("[Atheria Emotes] dossier emotes illisible : {}", t.toString());
            }
        }
        try {
            Map<ResourceLocation, Resource> res = Minecraft.getInstance().getResourceManager()
                    .listResources("emotes", rl -> rl.getPath().endsWith(".json"));
            for (Map.Entry<ResourceLocation, Resource> e : res.entrySet()) {
                String chemin = e.getKey().getPath();
                String nom = chemin.substring(chemin.lastIndexOf('/') + 1);
                if (BIBLIO.containsKey(cle(nom))) continue;
                try (InputStream in = e.getValue().open()) {
                    ajouter(nom, in);
                } catch (Throwable t) {
                    LOG.warn("[Atheria Emotes] {} illisible : {}", e.getKey(), t.toString());
                }
            }
        } catch (Throwable t) {
            LOG.warn("[Atheria Emotes] emotes d'origine illisibles : {}", t.toString());
        }
        LOG.info("[Atheria Emotes] {} emotes chargées", BIBLIO.size());
    }

    private static String cle(String fichier) {
        String n = fichier.toLowerCase(Locale.ROOT);
        return n.endsWith(".json") ? n.substring(0, n.length() - 5) : n;
    }

    private static void ajouter(String fichier, InputStream in) throws Exception {
        byte[] octets = in.readAllBytes();
        List<KeyframeAnimation> l = AnimationSerializing.deserializeAnimation(new ByteArrayInputStream(octets));
        if (l.isEmpty() || BIBLIO.containsKey(cle(fichier))) return;
        BIBLIO.put(cle(fichier), l.get(0));
        try {
            JsonObject o = JsonParser.parseString(new String(octets, StandardCharsets.UTF_8)).getAsJsonObject();
            if (o.has("atheria") && o.get("atheria").isJsonObject()) {
                JsonObject a = o.getAsJsonObject("atheria");
                if (a.has("garder") && a.get("garder").getAsBoolean()) OBJETS.put(cle(fichier), GARDER);
                else OBJETS.put(cle(fichier), new String[]{a.has("main") ? a.get("main").getAsString() : "", a.has("autre") ? a.get("autre").getAsString() : ""});
            }
        } catch (Throwable ignore) {
        }
    }

    private static ItemStack pile(String id) {
        if (id == null || id.isEmpty()) return ItemStack.EMPTY;
        return PILES.computeIfAbsent(id, k -> {
            try {
                ResourceLocation rl = ResourceLocation.parse(k);
                return BuiltInRegistries.ITEM.containsKey(rl) ? new ItemStack(BuiltInRegistries.ITEM.get(rl)) : ItemStack.EMPTY;
            } catch (Throwable t) {
                return ItemStack.EMPTY;
            }
        });
    }

    /** Vrai pendant un dialogue ou une cinématique Récit, ou une emote du joueur local : on cache ce qu'il tient. */
    public static boolean mainsVides() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.screen != null) {
            String c = mc.screen.getClass().getName();
            if (c.equals("fr.atheria.recit.client.EcranDialogue") || c.equals("fr.atheria.recit.client.EcranCinematique")) return true;
        }
        if (mc.player == null) return false;
        Etat s = ETATS.get(mc.player.getId());
        return s != null && s.couche.isActive() && !s.action;
    }

    /** Vrai pendant un dialogue ou une cinématique Récit (la main vanilla est cachée ; une emote se voit par playerAnimator). */
    public static boolean ecranRecit() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.screen == null) return false;
        String c = mc.screen.getClass().getName();
        return c.equals("fr.atheria.recit.client.EcranDialogue") || c.equals("fr.atheria.recit.client.EcranCinematique");
    }

    /** Emote d'action : la lance si besoin, sinon la prolonge de quelques ticks. Ne coupe pas une emote du serveur. */
    static void entretenir(int id, String nom) {
        Etat s = ETATS.get(id);
        if (s != null && s.couche.isActive()) {
            if (!s.action) return;
            if (s.nom.equals(nom)) {
                s.reste = 8;
                return;
            }
        }
        actionEnCours = true;
        boolean lance;
        try {
            lance = jouer(id, nom, 8, 0);
        } finally {
            actionEnCours = false;
        }
        if (lance) {
            Etat n = ETATS.get(id);
            if (n != null) n.action = true;
        }
    }

    /** Ce que la main {@code main} (sinon l'autre main) de ce personnage doit montrer à l'écran. */
    public static ItemStack objet(LivingEntity e, boolean main, ItemStack origine) {
        Etat s = ETATS.isEmpty() ? null : ETATS.get(e.getId());
        if (s != null && s.couche.isActive()) {
            String[] o = OBJETS.get(s.nom);
            if (o == GARDER || s.action) return origine; // arme en main : on la garde, même pour le joueur local
            return o == null ? ItemStack.EMPTY : pile(main ? o[0] : o[1]);
        }
        if (origine.isEmpty()) return origine;
        Minecraft mc = Minecraft.getInstance();
        if (e == mc.player && mainsVides()) return ItemStack.EMPTY;
        return origine;
    }

    /** Recharge la bibliothèque (après un ajout dans emotes/). */
    public static int recharger() {
        BIBLIO.clear();
        OBJETS.clear();
        PILES.clear();
        charge = false;
        charger();
        return BIBLIO.size();
    }

    public static boolean existe(String nom) {
        charger();
        return BIBLIO.containsKey(cle(nom));
    }

    public static String[] liste() {
        charger();
        String[] t = BIBLIO.keySet().toArray(new String[0]);
        Arrays.sort(t);
        return t;
    }

    /**
     * Fait jouer une emote au personnage d'identifiant réseau {@code id}.
     * {@code duree} en ticks : coupe une emote en boucle (0 = durée normale, une boucle s'arrête alors à 10 s).
     */
    public static boolean jouer(int id, String nom, int duree) {
        return jouer(id, nom, duree, 0);
    }

    /** Emote en attente d'une réplique. Armée une fois la ligne vue en dessous du seuil : l'ordre peut arriver avant que
     * le dialogue ait chargé le nouveau nœud (l'écran est réutilisé, l'ancien nœud peut encore montrer une ligne haute). */
    private static final class Attente {
        final int id, duree, ligne;
        final String nom;
        final long fin;
        boolean arme;

        Attente(int id, String nom, int duree, int ligne, long fin) {
            this.id = id;
            this.nom = nom;
            this.duree = duree;
            this.ligne = ligne;
            this.fin = fin;
        }
    }

    private static final List<Attente> ATTENTES = new ArrayList<>();
    private static java.lang.reflect.Field champLigne;
    private static boolean champEchec;

    /** Ligne affichée du dialogue Récit ouvert (0 = première), ou -1 s'il n'y en a pas. */
    private static int ligneDialogue() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.screen == null || !mc.screen.getClass().getName().equals("fr.atheria.recit.client.EcranDialogue")) return -1;
        if (champEchec) return -1;
        try {
            if (champLigne == null) {
                champLigne = mc.screen.getClass().getDeclaredField("ligne");
                champLigne.setAccessible(true);
            }
            return champLigne.getInt(mc.screen);
        } catch (Throwable t) {
            champEchec = true;
            LOG.warn("[Atheria Emotes] ligne du dialogue illisible : {}", t.toString());
            return -1;
        }
    }

    /**
     * Comme {@link #jouer(int, String, int)}, mais attend que le dialogue ouvert affiche la ligne {@code ligne}
     * (0 = tout de suite) : l'emote tombe sur la réplique qui la décrit.
     */
    public static boolean jouer(int id, String nom, int duree, int ligne) {
        charger();
        if (ligne > 0) {
            ATTENTES.add(new Attente(id, nom, duree, ligne, System.currentTimeMillis() + 60000));
            return BIBLIO.containsKey(cle(nom));
        }
        Minecraft mc = Minecraft.getInstance();
        if (mc.level == null) return false;
        Entity e = mc.level.getEntity(id);
        if (!(e instanceof LivingEntity)) return false;
        KeyframeAnimation anim = BIBLIO.get(cle(nom));
        if (anim == null) {
            LOG.warn("[Atheria Emotes] emote inconnue : {}", nom);
            return false;
        }
        Etat s;
        if (e instanceof AbstractClientPlayer p) {
            s = COUCHES_JOUEURS.get(p);
            if (s == null) {
                s = new Etat();
                s.joueur = true;
                try {
                    PlayerAnimationAccess.getPlayerAnimLayer(p).addAnimLayer(900, s.couche);
                } catch (Throwable t) {
                    LOG.warn("[Atheria Emotes] couche joueur impossible : {}", t.toString());
                    return false;
                }
                COUCHES_JOUEURS.put(p, s);
            }
        } else {
            s = ETATS.computeIfAbsent(id, k -> new Etat());
        }
        if (s.couche.isActive() && !s.action && s.nom.equals(cle(nom)) && s.reste > 0 && duree > 0) {
            s.reste = Math.max(s.reste, duree); // même emote redemandée (fouille d'un coffre) : on prolonge sans recommencer
            ETATS.put(id, s);
            return true;
        }
        s.couche.replaceAnimationWithFade(AbstractFadeModifier.standardFadeIn(FONDU, Ease.INOUTSINE), lecteur(pourVue(anim, id), cle(nom)));
        s.action = false;
        s.reste = duree > 0 ? duree : (anim.isInfinite ? 200 : -1);
        s.nom = cle(nom);
        s.anim = pourVue(anim, id);
        ETATS.put(id, s);
        return true;
    }

    private static final float REGARD_MAX = 38f; // degrés vers le bas
    private static final int REGARD_FONDU = 8;   // ticks
    private static int regard, regardAvant;

    /** Inclinaison de la caméra (degrés vers le bas) à la première personne, pour voir ce que font les mains. */
    public static float regardBas(float partiel) {
        float t = (regardAvant + (regard - regardAvant) * partiel) / REGARD_FONDU;
        if (t <= 0) return 0;
        t = t * t * (3 - 2 * t);
        Minecraft mc = Minecraft.getInstance();
        float pitch = mc.player == null ? 0 : mc.player.getXRot();
        return Math.max(0, Math.min(REGARD_MAX, 75 - pitch)) * t; // jamais au-delà de 75° vers le bas
    }

    private static void regardTick() {
        Minecraft mc = Minecraft.getInstance();
        regardAvant = regard;
        boolean veut = false;
        if (mc.player != null && mc.options.getCameraType().isFirstPerson() && !ecranRecit()) {
            Etat s = ETATS.get(mc.player.getId());
            veut = s != null && s.couche.isActive() && s.reste != 0;
        }
        regard = Math.max(0, Math.min(REGARD_FONDU, regard + (veut ? 1 : -1)));
    }

    private static boolean actionEnCours;

    /**
     * 1.0.3 : geste d'action (soin) du joueur local en vue à la première personne. Seuls les bras jouent : le buste et la
     * tête ne se penchent plus sous la caméra. Avant, le regard baissé montrait le dessus de sa propre tête et son dos,
     * comme un corps couché par terre (retour de Mika du 4/12 sur la vidéo des soins).
     */
    private static KeyframeAnimation pourVue(KeyframeAnimation anim, int id) {
        Minecraft mc = Minecraft.getInstance();
        if (!actionEnCours || mc.player == null || mc.player.getId() != id || !mc.options.getCameraType().isFirstPerson()) return anim;
        try {
            KeyframeAnimation.AnimationBuilder b = anim.mutableCopy();
            b.head.setEnabled(false);
            b.torso.setEnabled(false);
            b.body.setEnabled(false);
            b.rightLeg.setEnabled(false);
            b.leftLeg.setEnabled(false);
            return b.build();
        } catch (Throwable t) {
            return anim;
        }
    }

    /** Lecteur d'animation : à la première personne, les bras (et ce qu'ils tiennent) suivent l'emote. */
    private static KeyframeAnimationPlayer lecteur(KeyframeAnimation anim, String nom) {
        boolean arme = OBJETS.get(nom) == GARDER; // arme gardée en main : on la voit ; un accessoire (carte, livre, billets) boucherait la vue
        return new KeyframeAnimationPlayer(anim).setFirstPersonMode(FirstPersonMode.THIRD_PERSON_MODEL)
                .setFirstPersonConfiguration(new FirstPersonConfiguration(true, true, arme, arme));
    }

    public static void arreter(int id) {
        Etat s = ETATS.get(id);
        if (s != null) s.couche.replaceAnimationWithFade(AbstractFadeModifier.standardFadeIn(FONDU, Ease.INOUTSINE), null);
    }

    /** L'animation à appliquer à ce personnage (hors joueurs), ou null. */
    public static AnimationApplier pour(Entity e) {
        Etat s = ETATS.get(e.getId());
        return s == null || s.joueur || !s.couche.isActive() ? null : s.applique;
    }

    static void tick() {
        Minecraft mc = Minecraft.getInstance();
        regardTick();
        if (!ATTENTES.isEmpty()) {
            int l = ligneDialogue();
            long t = System.currentTimeMillis();
            List<Attente> pretes = new ArrayList<>();
            ATTENTES.removeIf(a -> {
                if (t > a.fin) return true;
                if (l < 0) return a.arme || t > a.fin - 57000; // dialogue fermé (ou jamais ouvert en 3 s) : l'emote n'a plus de sens
                if (l < a.ligne) a.arme = true;
                else if (a.arme) {
                    pretes.add(a);
                    return true;
                }
                return false;
            });
            for (Attente a : pretes) jouer(a.id, a.nom, a.duree, 0);
        }
        if (ETATS.isEmpty()) return;
        if (mc.level == null || mc.isPaused()) return;
        Iterator<Map.Entry<Integer, Etat>> it = ETATS.entrySet().iterator();
        while (it.hasNext()) {
            Map.Entry<Integer, Etat> en = it.next();
            Etat s = en.getValue();
            Entity e = mc.level.getEntity(en.getKey());
            if (e == null || !e.isAlive()) {
                if (s.joueur) s.couche.setAnimation(null);
                it.remove();
                continue;
            }
            if (!s.joueur) s.couche.tick(); // les couches des joueurs sont avancées par playerAnimator
            if (s.reste > 0 && --s.reste == 0) {
                s.couche.replaceAnimationWithFade(AbstractFadeModifier.standardFadeIn(FONDU, Ease.INOUTSINE), null);
            } else if (s.reste > 0 && s.anim != null && !s.couche.isActive()) {
                s.couche.setAnimation(lecteur(s.anim, s.nom)); // emote courte rejouée jusqu'à la durée demandée
            }
            if (!s.couche.isActive()) it.remove();
        }
    }

    static void vider() {
        ATTENTES.clear();
        ETATS.clear();
        COUCHES_JOUEURS.clear();
    }
}

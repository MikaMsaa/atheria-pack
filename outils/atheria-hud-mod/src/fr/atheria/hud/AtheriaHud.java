package fr.atheria.hud;

import com.mojang.brigadier.arguments.StringArgumentType;
import net.minecraft.client.Minecraft;
import net.minecraft.commands.Commands;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent;
import net.neoforged.neoforge.client.event.ClientTickEvent;
import net.neoforged.neoforge.client.event.RegisterClientCommandsEvent;
import net.neoforged.neoforge.client.event.RegisterGuiLayersEvent;
import net.neoforged.neoforge.client.event.RenderFrameEvent;
import net.neoforged.neoforge.client.event.ViewportEvent;
import net.neoforged.neoforge.client.event.sound.PlaySoundEvent;
import net.neoforged.neoforge.common.NeoForge;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Atheria HUD : les affichages du pack à la place des messages du chat (aide de conduite, alertes de gaz,
 * d'éboulement et de tempête). Mod client uniquement. Les scripts du serveur lui parlent par le canal KubeJS
 * « atheria_hud » (voir kubejs/client_scripts/atheria_hud.js), qui appelle {@link #recevoir(CompoundTag)}.
 */
@Mod(value = AtheriaHud.ID, dist = Dist.CLIENT)
public final class AtheriaHud {
    public static final String ID = "atheria_hud";
    public static final Logger LOG = LoggerFactory.getLogger("Atheria HUD");

    public AtheriaHud(IEventBus bus) {
        bus.addListener(AtheriaHud::couches);
        bus.addListener(Titres::canal);
        bus.addListener(BugCapture::touches);
        bus.addListener((net.neoforged.neoforge.client.event.RegisterKeyMappingsEvent e) -> e.register(Quete.REVOIR));
        NeoForge.EVENT_BUS.addListener(AtheriaHud::tick);
        NeoForge.EVENT_BUS.addListener(Disposition::chatRemonte);
        NeoForge.EVENT_BUS.addListener(Disposition::actionAvant);
        NeoForge.EVENT_BUS.addListener(Disposition::actionApres);
        NeoForge.EVENT_BUS.addListener(Dialogue::rendu);
        NeoForge.EVENT_BUS.addListener(net.neoforged.neoforge.client.event.RenderLivingEvent.Post.class, Parler::rendu);
        NeoForge.EVENT_BUS.addListener(Repere::monde);
        NeoForge.EVENT_BUS.addListener(Dialogue::cacherHud);
        NeoForge.EVENT_BUS.addListener(Toasts::ajout);
        NeoForge.EVENT_BUS.addListener(Mort::ouverture);
        NeoForge.EVENT_BUS.addListener(Carte::ouverture);
        NeoForge.EVENT_BUS.addListener(Mort::cacherHud);
        // Avant tous les autres, et même si un autre mod annule le dessin du HUD (mort sans écran au test du 4/12)
        NeoForge.EVENT_BUS.addListener(net.neoforged.bus.api.EventPriority.HIGHEST, true,
                net.neoforged.neoforge.client.event.RenderGuiEvent.Pre.class, Mort::avantHud);
        NeoForge.EVENT_BUS.addListener((ClientTickEvent.Post e) -> Mort.secours());
        NeoForge.EVENT_BUS.addListener(AtheriaHud::chat);
        NeoForge.EVENT_BUS.addListener(Alliance::clic);
        NeoForge.EVENT_BUS.addListener(AtheriaHud::son);
        NeoForge.EVENT_BUS.addListener(AtheriaHud::camera);
        NeoForge.EVENT_BUS.addListener(AtheriaHud::commandes);
        NeoForge.EVENT_BUS.addListener(AtheriaHud::sortie);
        NeoForge.EVENT_BUS.addListener(AtheriaHud::image);
    }

    static ResourceLocation rl(String chemin) {
        return ResourceLocation.fromNamespaceAndPath(ID, chemin);
    }

    private static void couches(RegisterGuiLayersEvent ev) {
        ev.registerAboveAll(rl("alertes"), Alertes::dessiner);
        ev.registerAboveAll(rl("conduite"), Conduite::dessiner);
        ev.registerAboveAll(rl("radio"), Radio::dessiner);
        ev.registerAboveAll(rl("notes"), Notes::dessiner);
        ev.registerAboveAll(rl("bannieres"), Bannieres::dessiner);
        ev.registerAboveAll(rl("titres"), Titres::dessiner);
        ev.registerAboveAll(rl("cycle"), Cycle::dessiner);
        ev.registerAboveAll(rl("air"), Air::dessiner);
        ev.registerAboveAll(rl("bruit"), Bruit::dessiner);
        ev.registerAboveAll(rl("alliance"), Alliance::dessiner);
        ev.registerAboveAll(rl("quete"), Quete::dessiner);
        ev.registerAboveAll(rl("boussole"), Boussole::dessiner);
        ev.registerAboveAll(rl("repere"), Repere::dessiner);
        ev.registerAboveAll(rl("rec"), BugCapture::voyant);
    }

    // 1.1.12 : les bulles des PNJ dans la minicarte et la grande carte de Xaero, inscrites dès qu'elles sont prêtes
    private static boolean xaeroMinimap, xaeroCarte;
    private static int xaeroEssais;

    private static void xaero() {
        if ((xaeroMinimap && xaeroCarte) || xaeroEssais > 600) return;
        xaeroEssais++;
        var mods = net.neoforged.fml.ModList.get();
        if (!xaeroMinimap) xaeroMinimap = !mods.isLoaded("xaerominimap") || inscrire("fr.atheria.hud.xaero.MinimapPnj");
        if (!xaeroCarte) xaeroCarte = !mods.isLoaded("xaeroworldmap") || inscrire("fr.atheria.hud.xaero.MondePnj");
    }

    /** Par réflexion : sans le mod de Xaero, ses classes ne sont jamais chargées. Une erreur = on n'insiste pas. */
    private static boolean inscrire(String classe) {
        try {
            boolean ok = (Boolean) Class.forName(classe).getMethod("inscrire").invoke(null);
            if (ok) LOG.info("[HUD] PNJ à dialogue sur {}", classe.endsWith("MinimapPnj") ? "la minicarte Xaero" : "la carte Xaero");
            return ok;
        } catch (Throwable e) {
            LOG.warn("[HUD] PNJ sur la carte Xaero impossible ({}) : {}", classe, e.toString());
            return true;
        }
    }

    private static void tick(ClientTickEvent.Post ev) {
        try {
            Rythme.tick();
            Alertes.tick();
            Toasts.tick();
            Disposition.largeurChat();
            Conduite.tick();
            // la bannière (leçon, quête validée) passe avant la radio et le carnet quand tout attend son tour
            Bannieres.tick();
            Radio.tick();
            Notes.tick();
            Titres.tick();
            Cycle.tick();
            Demo.tick();
            Quete.tick();
            BugCapture.tick();
            xaero();
        } catch (Throwable t) {
            LOG.error("[HUD] tick", t);
        }
    }

    private static void son(PlaySoundEvent ev) {
        try {
            if (ev.getSound() != null && "collapsingcaves:cave_rumble".equals(String.valueOf(ev.getSound().getLocation()))) {
                Alertes.eboulement();
            }
        } catch (Throwable t) {
            LOG.warn("[HUD] son : {}", t.toString());
        }
    }

    private static void camera(ViewportEvent.ComputeCameraAngles ev) {
        float[] s = Alertes.secousse((float) ev.getPartialTick());
        if (s == null) return;
        ev.setYaw(ev.getYaw() + s[0]);
        ev.setPitch(ev.getPitch() + s[1]);
        ev.setRoll(ev.getRoll() + s[2]);
    }

    private static void sortie(ClientPlayerNetworkEvent.LoggingOut ev) {
        Carte.tout();
        Alertes.tout();
        Conduite.poser(null);
        Radio.tout();
        Notes.tout();
        Quete.tout();
        Parler.tout();
        PnjCarte.tout();
        BugCapture.tout();
        Rythme.sortie();
    }

    private static void image(RenderFrameEvent.Post ev) {
        Demo.image();
        BugCapture.image();
    }

    /** Appelé par le script client KubeJS à chaque message du serveur sur le canal « atheria_hud ». */
    public static void recevoir(CompoundTag d) {
        Minecraft.getInstance().execute(() -> {
            try {
                String t = d.getString("t");
                switch (t) {
                    case "gaz" -> Alertes.gaz(d.getDouble("x"), d.getDouble("y"), d.getDouble("z"), d.contains("duree") ? d.getInt("duree") : 630);
                    case "gaz_explosion" -> Alertes.explosion(d.getDouble("x"), d.getDouble("y"), d.getDouble("z"));
                    case "tempete" -> Alertes.tempete(d.getBoolean("actif"));
                    case "eboulement" -> Alertes.eboulement();
                    case "radio" -> {
                        // i = demandé par le joueur (/semaine, bouton de l'inventaire) : tout de suite, jamais retenu
                        if (d.getBoolean("i")) Radio.demande(d.getString("src"), d.getString("accent"), d.getString("texte"));
                        else Rythme.radio(d.getString("src"), d.getString("accent"), d.getString("texte"), d.getBoolean("tous"));
                    }
                    case "progres" -> Rythme.recevoir(d);
                    case "parler" -> {
                        String l = d.getString("ids");
                        Parler.recevoir(l.isEmpty() ? new int[0] : java.util.Arrays.stream(l.split(",")).mapToInt(Integer::parseInt).toArray());
                        // 1.1.12 : leurs positions, pour la boussole, la minicarte et la carte (serveurs plus anciens : rien)
                        PnjCarte.recevoir(d.contains("pos") ? d.getString("pos") : "");
                    }
                    case "note" -> {
                        if (d.getBoolean("i")) Notes.demande(d.getString("titre"), d.getString("compte"), d.getString("texte"));
                        else Notes.recevoir(d.getString("titre"), d.getString("compte"), d.getString("texte"));
                    }
                    case "livre" -> Livre.ouvrir(d.getString("titre"), d.getString("texte"));
                    case "carnet" -> Carnet.ouvrir(d.getString("json"));
                    case "ecran" -> Menus.recevoir(d.getString("genre"), d.getString("json"));
                    case "carte" -> Carte.recevoir(d.getString("json"));
                    case "carte_active" -> Carte.active = true;
                    case "carte_allies" -> Carte.recevoirAllies(d.getString("json"));
                    case "mort" -> Mort.recevoir(d.getString("lieu"), d.getString("qui"), d.getBoolean("joueur"), d.getBoolean("famille"), d.getString("cause"));
                    case "touche" -> {
                        // essais automatiques : appuie sur la touche de la grande carte Xaero (seule touche permise)
                        if ("key.xaero_open_map".equals(d.getString("nom")) || "gui.xaero_open_map".equals(d.getString("nom")))
                            for (var k : Minecraft.getInstance().options.keyMappings)
                                if (k.getName().equals("gui.xaero_open_map")) net.minecraft.client.KeyMapping.click(k.getKey());
                    }
                    case "fermer" -> {
                        if (Minecraft.getInstance().screen instanceof Menus) Minecraft.getInstance().setScreen(null);
                    }
                    case "banniere" -> Bannieres.banniere(d.getString("genre"), d.getString("sur"), d.getString("titre"), d.getString("texte"));
                    case "air" -> {
                        if (d.getBoolean("fin")) Air.fin();
                        else Air.recevoir(d.getFloat("f"), d.getFloat("e"), d.getBoolean("m"));
                    }
                    case "filtre" -> Alertes.filtre(d.getBoolean("p"));
                    case "bruit" -> Bruit.recevoir(d.getDouble("x"), d.getDouble("z"), d.getString("g"), d.getInt("n"));
                    case "bug_captures" -> BugCapture.demande(d.getInt("n"));
                    case "action" -> {
                        if (d.getBoolean("i")) Rythme.montrerDemande();
                        Bannieres.action(d.getString("icone"), d.getString("texte"), d.getString("couleur"), d.contains("progres") ? d.getFloat("progres") : -1f);
                    }
                    default -> LOG.warn("[HUD] message inconnu : {}", t);
                }
            } catch (Throwable e) {
                LOG.error("[HUD] message du serveur", e);
            }
        });
    }

    /** Réglages auto (atheria_reglages, Options > Réglages auto Atheria) : « Affichage du HUD : tout de suite » plutôt que la découverte progressive. */
    public static boolean toutAfficher() {
        return Rythme.tout();
    }

    public static void toutAfficher(boolean oui) {
        Rythme.tout(oui);
    }

    /** Essais automatiques : ouvre la carte de démonstration autour du joueur (0 : île entière ; 0.6 : zoom maximal). */
    /** Essais et captures : un objectif fixe (boussole, repère du paysage, bulle ambre), sans FTB Quests. */
    public static void demoObjectif(String titre, String tache, int x, int z, String lieu) {
        Quete.demo(titre, tache, "", x, z, lieu);
    }

    public static void demoCarte(double zoom) {
        Demo.carte(zoom);
    }

    /** Réglages auto : « Objectif de quête : toujours affiché » plutôt qu'aux moments clés (Mika 4/12). */
    public static boolean objectifToujours() {
        return Rythme.objectifToujours();
    }

    public static void objectifToujours(boolean oui) {
        Rythme.objectifToujours(oui);
    }

    /** Appelé par le script client KubeJS quand le joueur monte dans un véhicule (voiture, avion, helico) ou en descend (null). */
    public static void conduite(String genre) {
        Minecraft.getInstance().execute(() -> Conduite.poser(genre));
    }

    private static void commandes(RegisterClientCommandsEvent ev) {
        ev.getDispatcher().register(Commands.literal("atheriahud")
                .then(Commands.argument("effet", StringArgumentType.word()).executes(c -> {
                    String e = StringArgumentType.getString(c, "effet");
                    Minecraft mc = Minecraft.getInstance();
                    var p = mc.player;
                    if (p == null) return 0;
                    var v = p.getLookAngle();
                    switch (e) {
                        case "gaz" -> Alertes.gaz(p.getX() + v.x * 2, p.getEyeY() - 0.5, p.getZ() + v.z * 2, 630);
                        case "explosion" -> Alertes.explosion(p.getX() + v.x * 2, p.getEyeY(), p.getZ() + v.z * 2);
                        case "eboulement" -> Alertes.eboulement();
                        case "tempete" -> Alertes.tempete(!Alertes.tempeteActive());
                        case "voiture", "avion", "helico" -> Conduite.poser(e);
                        case "note" -> Notes.recevoir("Arme à feu", "", "R pour recharger. Chaque tir sans silencieux s'entend de loin : les infectés viennent au bruit.");
                        case "livre" -> Livre.ouvrir("Archive 01 - Carnet de Rayade : les premières règles", Demo.TEXTE_RAYADE);
                        case "document" -> Livre.ouvrir("Archive 04 - Registre des disparitions de la PAF", Demo.TEXTE_PAF);
                        case "carnet" -> Carnet.ouvrir(Demo.CARNET_JSON);
                        case "boutique", "contrats", "avantpostes", "honneur", "peage", "absence", "enchere", "echange" -> Menus.recevoir(e, Demo.menu(e));
                        case "radio" -> Radio.recevoir("contrebandiers", "", "Largage ce soir vers le vieux port de Longoni. Premier arrivé, premier servi. Venez armés.");
                        case "stop" -> {
                            Alertes.tout();
                            Conduite.poser(null);
                        }
                        default -> {
                            p.displayClientMessage(Component.literal("gaz, explosion, eboulement, tempete, voiture, avion, helico, radio, stop"), false);
                            return 0;
                        }
                    }
                    return 1;
                })));
    }

    /** Lignes du chat remplacées par une bannière : nouveau point de compétence (Pufferfish's Skills). */
    private static void chat(net.neoforged.neoforge.client.event.ClientChatReceivedEvent ev) {
        try {
            if (Alliance.chat(ev)) {
                ev.setCanceled(true);
                return;
            }
            if (ev.getMessage().getContents() instanceof net.minecraft.network.chat.contents.TranslatableContents t
                    && t.getKey().equals("chat.puffish_skills.new_point")) {
                Object[] args = t.getArgs();
                String touche = args.length > 0 ? (args[0] instanceof net.minecraft.network.chat.Component c ? c.getString() : String.valueOf(args[0])) : "K";
                Bannieres.banniere("competence", "Compétence", "Nouveau point à dépenser", "Appuie sur " + touche + " pour ouvrir ton arbre de compétences.");
                ev.setCanceled(true);
            }
        } catch (Throwable e) {
            LOG.warn("[HUD] chat : {}", e.toString());
        }
    }
}

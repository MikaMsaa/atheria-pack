package fr.atheria.hud;

import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.BlockParticleOption;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.Vec3;

import java.util.Random;
import java.util.regex.Pattern;

/**
 * Alertes de danger à l'écran : poche de gaz (voile jaune-vert qui gagne les bords à mesure qu'on s'approche du nuage),
 * explosion du gaz (éclair, acouphène, secousse), éboulement (poussière, voile brun, tremblement léger) et tempête de
 * cendres (voile gris, cendres poussées par le vent, pictogramme du masque).
 */
final class Alertes {
    private Alertes() {
    }

    private static final Pattern FLAMME = Pattern.compile("torch|lantern|campfire|flint_and_steel|fire_charge|lava_bucket|blaze");
    private static final Pattern SANS_FLAMME = Pattern.compile("flashlight|redstone");
    private static final Random HASARD = new Random();

    // ------------------------------------------------------------------ état
    private static boolean gazActif;
    private static double gx, gy, gz;
    private static long gazDebut, gazFin;
    private static long explosionDebut = -1;
    private static float explosionForce;
    private static long eboulementDebut = -1;
    private static boolean tempete;
    /** Masque porté avec un filtre actif (serveur, atheria_air.js) : voile de cendres réduit de 60 % (testeurs, 25/11). */
    private static boolean filtre;
    private static long tempeteChange = -1;
    private static float dehors = 1f;

    /** Hauteur du pictogramme d'alerte : sous la silhouette de First Aid et la barre de boss, loin du viseur. */
    private static float HAUT = 72f; // recalculé à chaque image : sous les barres de boss et Jade (Disposition)
    private static long titreVu = -1;

    /** Un titre d'alerte occupe la colonne du centre : bannières et titres d'entrée attendent. */
    static boolean titreVisible() {
        return titreVu > 0 && Dessin.maintenant() - titreVu < 200;
    }

    /** Le petit rappel de tempête occupe le haut de la colonne de droite (la radio descend). */
    static boolean rappelTempete() {
        return tempete && tempeteChange >= 0 && (Dessin.maintenant() - tempeteChange) / 1000f > 7f;
    }

    private static void vu(float a) {
        if (a > 0.03f) titreVu = Dessin.maintenant();
    }

    private static final int NB = 110;
    private static final float[] px = new float[NB], py = new float[NB], pv = new float[NB], pt = new float[NB], pc = new float[NB];

    static {
        for (int i = 0; i < NB; i++) {
            px[i] = HASARD.nextFloat();
            py[i] = HASARD.nextFloat();
            pv[i] = 0.35f + HASARD.nextFloat() * 0.9f;
            pt[i] = HASARD.nextFloat() < 0.25f ? 2f : 1f;
            pc[i] = 0.6f + HASARD.nextFloat() * 0.4f;
        }
    }

    private static long maintenant() {
        return Dessin.maintenant();
    }

    static void gaz(double x, double y, double z, int dureeTicks) {
        gx = x;
        gy = y;
        gz = z;
        gazActif = true;
        gazDebut = maintenant();
        gazFin = gazDebut + dureeTicks * 50L;
    }

    static void explosion(double x, double y, double z) {
        Minecraft mc = Minecraft.getInstance();
        double d = mc.player == null ? 0 : mc.player.position().distanceTo(new Vec3(x, y, z));
        explosionForce = (float) Math.max(0.15, Math.min(1.0, 1.0 - (d - 6.0) / 14.0));
        explosionDebut = maintenant();
        if (gazActif) gazFin = Math.min(gazFin, explosionDebut + 400);
        SoundEvent acouphene = BuiltInRegistries.SOUND_EVENT.get(ResourceLocation.parse("firstaid:debuff.tinnitus"));
        mc.getSoundManager().play(SimpleSoundInstance.forUI(acouphene != null ? acouphene : SoundEvents.GENERIC_EXPLODE.value(), 1f, 0.9f * explosionForce));
    }

    static void eboulement() {
        long t = maintenant();
        if (eboulementDebut > 0 && t - eboulementDebut < 6000) return; // le grondement se répète : une seule alerte
        eboulementDebut = t;
    }

    static void tempete(boolean actif) {
        if (actif == tempete) return;
        tempete = actif;
        tempeteChange = maintenant();
    }

    static void filtre(boolean actif) {
        filtre = actif;
    }

    static boolean filtreActif() {
        return filtre;
    }

    static boolean tempeteActive() {
        return tempete;
    }

    static void tout() {
        gazActif = false;
        explosionDebut = -1;
        eboulementDebut = -1;
        tempete = false;
        tempeteChange = -1;
    }

    // ------------------------------------------------------------------ tick : poussière dans le monde, état dehors
    static void tick() {
        Minecraft mc = Minecraft.getInstance();
        Player p = mc.player;
        if (p == null || mc.level == null) return;
        long t = maintenant();
        if (gazActif && t > gazFin + 2500) gazActif = false;
        boolean ciel = mc.level.canSeeSky(BlockPos.containing(p.getEyePosition()));
        dehors += ((ciel ? 1f : 0.25f) - dehors) * 0.08f;
        if (eboulementDebut > 0 && t - eboulementDebut < 6500 && !mc.isPaused()) {
            var poussiere = new BlockParticleOption(ParticleTypes.FALLING_DUST, Blocks.STONE.defaultBlockState());
            for (int i = 0; i < 8; i++) {
                double x = p.getX() + (HASARD.nextDouble() - 0.5) * 9, z = p.getZ() + (HASARD.nextDouble() - 0.5) * 9;
                double y = p.getY() + 1.8 + HASARD.nextDouble() * 3.5;
                if (!mc.level.getBlockState(BlockPos.containing(x, y, z)).isAir()) continue;
                mc.level.addParticle(poussiere, x, y, z, 0, 0, 0);
            }
        }
    }

    // ------------------------------------------------------------------ secousse de la caméra
    static float[] secousse(float partiel) {
        long t = maintenant();
        float amp = 0f;
        if (explosionDebut > 0) {
            float a = (t - explosionDebut) / 1000f;
            if (a < 2.5f) amp += 5.5f * explosionForce * (float) Math.exp(-a * 2.0);
        }
        if (eboulementDebut > 0) {
            float a = (t - eboulementDebut) / 1000f;
            if (a < 9f) amp += 0.55f * forceEboulement(a);
        }
        if (amp < 0.01f) return null;
        double s = t / 1000.0;
        return new float[]{
                (float) (amp * (Math.sin(s * 29) * 0.6 + Math.sin(s * 53 + 1.3) * 0.4)),
                (float) (amp * (Math.sin(s * 37 + 0.7) * 0.6 + Math.sin(s * 61 + 2.1) * 0.4)),
                (float) (amp * 0.5 * Math.sin(s * 23 + 0.4))};
    }

    private static float forceEboulement(float a) {
        if (a < 0.4f) return a / 0.4f;
        if (a < 6f) return 1f;
        return Math.max(0f, 1f - (a - 6f) / 3f);
    }

    // ------------------------------------------------------------------ dessin
    static void dessiner(GuiGraphics g, DeltaTracker dt) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null) return;
        int L = g.guiWidth(), H = g.guiHeight();
        long t = maintenant();
        HAUT = Disposition.hautCentre() + 20;
        boolean interface_ = !mc.options.hideGui;
        float partiel = dt.getGameTimeDeltaPartialTick(true);
        Vec3 pos = mc.player.getPosition(partiel).add(0, mc.player.getEyeHeight(), 0);
        try {
            dessinerTempete(g, L, H, t, interface_);
            dessinerEboulement(g, L, H, t, interface_);
            dessinerGaz(g, L, H, t, pos, interface_, mc.player);
            dessinerExplosion(g, L, H, t);
        } catch (Throwable e) {
            AtheriaHud.LOG.warn("[HUD] dessin des alertes : {}", e.toString());
            tout();
        }
    }

    private static void dessinerGaz(GuiGraphics g, int L, int H, long t, Vec3 pos, boolean ui, Player p) {
        if (!gazActif) return;
        float age = (t - gazDebut) / 1000f;
        float fondu = Math.min(1f, age / 0.8f) * Math.max(0f, Math.min(1f, (gazFin + 2000 - t) / 2000f));
        if (fondu <= 0f) return;
        // le nuage grandit de 3 à 6 blocs pendant les 6 premières secondes (comme atheria_mines.js)
        float r = Math.min(6f, 3f + (float) Math.floor(Math.max(0f, age - 1.5f) / 2f));
        float d = (float) pos.distanceTo(new Vec3(gx, gy, gz));
        float dedans = Dessin.lisse(1f - (d - r) / 4f) * fondu;
        float proche = Dessin.lisse(1f - (d - r) / 12f) * fondu;
        float pouls = 0.86f + 0.14f * (float) Math.sin(age * Math.PI * 2 / 2.2);
        boolean flamme = tientFlamme(p);
        if (dedans > 0.005f) {
            Dessin.texture(g, Dessin.VIGNETTE, 0, 0, L, H, 0.62f, 0.76f, 0.16f, 0.88f * dedans * pouls);
            Dessin.motif(g, Dessin.BRUME, L, H, 300f, age * 9f, age * 4f, 0.74f, 0.84f, 0.30f, 0.30f * dedans);
            Dessin.motif(g, Dessin.BRUME, L, H, 180f, 40 - age * 6f, age * 7f, 0.80f, 0.86f, 0.36f, 0.20f * dedans);
            if (flamme) {
                float clignote = 0.5f + 0.5f * (float) Math.sin(age * Math.PI * 2 * 2.5);
                Dessin.texture(g, Dessin.VIGNETTE, 0, 0, L, H, 0.95f, 0.30f, 0.10f, 0.45f * dedans * clignote);
            }
        }
        if (!ui || proche < 0.03f) return;
        float taille = 40f * (1f + 0.05f * (float) Math.sin(age * Math.PI * 2 / 1.1));
        float cy = HAUT;
        vu(proche);
        Disposition.debutCentre(g, cy - 22, 70);
        if (flamme) {
            float c = 0.6f + 0.4f * (float) Math.sin(age * Math.PI * 2 * 3);
            Dessin.picto(g, Dessin.PICTO_GAZ, L / 2f, cy, taille * 1.08f, proche, 1f, 0.55f + 0.45f * c, 0.55f + 0.45f * c);
            Dessin.titre(g, "POCHE DE GAZ", L / 2f, cy + 24, Dessin.AMBRE, proche);
            Dessin.sousTitre(g, "Éteins ta flamme, tout de suite", L / 2f, cy + 39, Dessin.ROUGE, proche * c);
        } else {
            Dessin.picto(g, Dessin.PICTO_GAZ, L / 2f, cy, taille, proche, 1f, 1f, 1f);
            Dessin.titre(g, "POCHE DE GAZ", L / 2f, cy + 24, Dessin.AMBRE, proche);
            Dessin.sousTitre(g, "Aucune flamme. Recule ou mets ton masque", L / 2f, cy + 39, Dessin.GRIS_CLAIR, proche * 0.9f);
        }
        Disposition.finCentre(g);
    }

    private static void dessinerExplosion(GuiGraphics g, int L, int H, long t) {
        if (explosionDebut < 0) return;
        float a = (t - explosionDebut) / 1000f;
        if (a > 7f) {
            explosionDebut = -1;
            return;
        }
        float f = explosionForce;
        float eclair = 0.96f * f * (float) Math.exp(-a * 3.0);
        if (eclair > 0.004f) {
            float o = Math.min(1f, a * 1.6f);
            int rgb = ((255) << 16) | ((int) (255 - 120 * o) << 8) | (int) (255 - 200 * o);
            g.fill(0, 0, L, H, Dessin.argb(rgb, eclair));
        }
        float brule = 0.75f * f * (float) Math.exp(-a / 2.2) * Math.min(1f, a * 4f);
        Dessin.texture(g, Dessin.VIGNETTE, 0, 0, L, H, 0.55f, 0.08f, 0.04f, brule);
    }

    private static void dessinerEboulement(GuiGraphics g, int L, int H, long t, boolean ui) {
        if (eboulementDebut < 0) return;
        float a = (t - eboulementDebut) / 1000f;
        if (a > 9.5f) {
            eboulementDebut = -1;
            return;
        }
        float s = forceEboulement(a);
        Dessin.texture(g, Dessin.VIGNETTE, 0, 0, L, H, 0.36f, 0.30f, 0.24f, 0.62f * s);
        Dessin.motif(g, Dessin.BRUME, L, H, 220f, a * 3f, -a * 26f, 0.56f, 0.50f, 0.42f, 0.24f * s);
        for (int i = 0; i < NB; i++) {
            float y = (py[i] + a * pv[i] * 0.45f) % 1.08f - 0.04f;
            float x = px[i] + 0.004f * (float) Math.sin(a * 3 + i);
            int c = (int) (150 * pc[i]);
            g.fill(Math.round(x * L), Math.round(y * H), Math.round(x * L + pt[i]), Math.round(y * H + pt[i] * 1.5f),
                    Dessin.argb((c << 16) | ((int) (c * 0.92f) << 8) | (int) (c * 0.82f), 0.75f * s));
        }
        if (!ui || a > 6.5f) return;
        float ap = Math.min(1f, a / 0.3f) * Math.max(0f, Math.min(1f, (6.5f - a) / 0.8f));
        float jx = (float) Math.sin(t / 37.0) * 1.2f, jy = (float) Math.cos(t / 29.0) * 1.0f;
        float cy = HAUT;
        vu(ap);
        Disposition.debutCentre(g, cy - 22, 70);
        Dessin.picto(g, Dessin.PICTO_EBOULEMENT, L / 2f + jx, cy + jy, 40f, ap, 1f, 1f, 1f);
        Dessin.titre(g, "ÉBOULEMENT", L / 2f, cy + 24, Dessin.AMBRE, ap);
        Dessin.sousTitre(g, "La roche cède. Éloigne-toi du plafond", L / 2f, cy + 39, Dessin.GRIS_CLAIR, ap * 0.9f);
        Disposition.finCentre(g);
    }

    private static void dessinerTempete(GuiGraphics g, int L, int H, long t, boolean ui) {
        if (tempeteChange < 0) return;
        float depuis = (t - tempeteChange) / 1000f;
        float s = tempete ? Dessin.lisse(depuis / 3f) : 1f - Dessin.lisse(depuis / 4f);
        if (!tempete && s <= 0f) {
            tempeteChange = -1;
            return;
        }
        float k = s * dehors * (filtre ? 0.4f : 1f);
        float a = t / 1000f;
        Dessin.texture(g, Dessin.VIGNETTE, 0, 0, L, H, 0.46f, 0.44f, 0.42f, 0.55f * k);
        Dessin.motif(g, Dessin.BRUME, L, H, 260f, a * 38f, a * 10f, 0.64f, 0.62f, 0.59f, 0.20f * k);
        Dessin.motif(g, Dessin.BRUME, L, H, 150f, a * 70f, a * 22f, 0.70f, 0.68f, 0.66f, 0.12f * k);
        for (int i = 0; i < NB; i += 2) {
            float x = (px[i] + a * pv[i] * 0.22f) % 1.05f;
            float y = (py[i] + a * pv[i] * 0.08f) % 1.05f;
            int c = (int) (205 * pc[i]);
            g.fill(Math.round(x * L), Math.round(y * H), Math.round(x * L + pt[i] * 1.5f), Math.round(y * H + pt[i]),
                    Dessin.argb((c << 16) | (c << 8) | c, 0.55f * k));
        }
        if (!ui) return;
        if (tempete && depuis < 8f) {
            float ap = Math.min(1f, depuis / 0.6f) * Math.min(1f, (8f - depuis) / 1f);
            float cy = HAUT;
            vu(ap);
            Disposition.debutCentre(g, cy - 22, 70);
            Dessin.picto(g, Dessin.PICTO_CENDRES, L / 2f, cy, 40f, ap, 1f, 1f, 1f);
            Dessin.titre(g, "TEMPÊTE DE CENDRES", L / 2f, cy + 24, Dessin.AMBRE, ap);
            Dessin.sousTitre(g, "Dehors, l'air empoisonne. Masque ou abri", L / 2f, cy + 39, Dessin.GRIS_CLAIR, ap * 0.9f);
            Disposition.finCentre(g);
        }
        if (tempete) {
            // petit rappel en haut à gauche tant que la tempête dure
            float ap = Dessin.lisse((depuis - 7f) / 1.5f) * (0.75f + 0.25f * (float) Math.sin(a * Math.PI * 2 / 3));
            // en haut de la colonne de droite (la mini-carte occupe le coin en haut à gauche)
            Dessin.picto(g, Dessin.PICTO_CENDRES, L - 16, Disposition.hautDroite(H) + 8, 18f, ap, 1f, 1f, 1f);
        } else if (depuis < 4f) {
            vu(1f - depuis / 4f);
            Dessin.sousTitre(g, "Le vent retombe. Les cendres se posent", L / 2f, HAUT, Dessin.GRIS_CLAIR, (1f - depuis / 4f) * 0.9f);
        }
    }

    private static boolean tientFlamme(Player p) {
        String a = String.valueOf(BuiltInRegistries.ITEM.getKey(p.getMainHandItem().getItem()));
        String b = String.valueOf(BuiltInRegistries.ITEM.getKey(p.getOffhandItem().getItem()));
        return (FLAMME.matcher(a).find() && !SANS_FLAMME.matcher(a).find()) || (FLAMME.matcher(b).find() && !SANS_FLAMME.matcher(b).find());
    }
}

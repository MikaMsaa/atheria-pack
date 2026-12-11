package fr.atheria.hud;

import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.Minecraft;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.LivingEntity;
import net.neoforged.neoforge.client.event.RenderLivingEvent;

import java.util.HashSet;
import java.util.Set;

/**
 * Repère « on peut lui parler » (bêta du 5/12, Mika : « il n'y a aucune indication de avec quel PNJ on peut dialoguer »).
 * Le serveur (kubejs/server_scripts/atheria_pnj_parler.js) envoie toutes les 2 s la liste des PNJ à dialogue proches du
 * joueur (message « parler », numéros d'entité). Une petite bulle « ••• » flotte au-dessus de leur tête, visible de loin,
 * et s'efface de près pendant qu'on leur parle. Rien n'est dessiné sans message du serveur.
 */
final class Parler {
    private Parler() {
    }

    private static Set<Integer> ids = Set.of();
    private static long recu;

    static void recevoir(int[] liste) {
        Set<Integer> s = new HashSet<>();
        for (int i : liste) s.add(i);
        ids = s;
        recu = Dessin.maintenant();
    }

    private static void rect(com.mojang.blaze3d.vertex.VertexConsumer vc, org.joml.Matrix4f m, float x0, float y0, float x1, float y1, float z, int argb) {
        vc.addVertex(m, x0, y0, z).setColor(argb).setLight(0xF000F0);
        vc.addVertex(m, x0, y1, z).setColor(argb).setLight(0xF000F0);
        vc.addVertex(m, x1, y1, z).setColor(argb).setLight(0xF000F0);
        vc.addVertex(m, x1, y0, z).setColor(argb).setLight(0xF000F0);
    }

    static void tout() {
        ids = Set.of();
    }

    @SuppressWarnings("rawtypes")
    static void rendu(RenderLivingEvent.Post ev) {
        if (ids.isEmpty()) return;
        LivingEntity e = ev.getEntity();
        if (!ids.contains(e.getId())) return;
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.options.hideGui) return;
        if (Dessin.maintenant() - recu > 8000) { // le serveur ne dit plus rien : on n'invente pas
            ids = Set.of();
            return;
        }
        if (Dialogue.estDialogue(mc.screen)) return;
        try {
            double d = Math.sqrt(mc.gameRenderer.getMainCamera().getPosition().distanceToSqr(e.position()));
            // 1.1.10 : le PNJ de l'étape de quête en cours porte une bulle ambre, plus grande et vue de plus loin
            int[] c = Quete.cibleXZ(mc);
            boolean etape = c != null && Math.abs(e.getX() - c[0] - 0.5) < 5 && Math.abs(e.getZ() - c[1] - 0.5) < 5;
            double loin = etape ? 64 : 40;
            if (d > loin) return;
            float a = Mth.clamp((float) (loin - d) / 6f, 0f, 1f);
            if (a < 0.05f) return;
            float bob = Mth.sin((Dessin.maintenant() % 100000L) / 1000f * 2.4f + e.getId()) * 0.04f;
            // de loin la bulle grossit pour rester lisible
            float k = (etape ? 0.044f : 0.034f) * (float) Mth.clamp(d / 7.0, 1.0, 3.2);
            PoseStack ps = ev.getPoseStack();
            ps.pushPose();
            // 1.1.9 (essai du 5/12 au soir) : l'ancienne bulle etait un petit rectangle pale pose SUR le nom du PNJ.
            // Elle part maintenant du dessus du nom (pointe en bas) et grandit vers le haut : une vraie bulle de BD,
            // contour sombre, fond papier, trois points, pleine lumiere pour se voir la nuit.
            ps.translate(0f, e.getBbHeight() + 0.98f + bob, 0f);
            ps.mulPose(mc.getEntityRenderDispatcher().cameraOrientation());
            ps.scale(k, -k, k);
            org.joml.Matrix4f m = ps.last().pose();
            com.mojang.blaze3d.vertex.VertexConsumer vc = ev.getMultiBufferSource().getBuffer(net.minecraft.client.renderer.RenderType.textBackground());
            int bord = Dessin.argb(DA.NOIR, a), fond = Dessin.argb(etape ? Dessin.AMBRE : DA.PAPIER, a), point = Dessin.argb(DA.NOIR, a);
            // bulle de 22 x 13, pointe de 4 ; y negatif = vers le haut
            rect(vc, m, -11, -17, 11, -4, 0f, bord);
            rect(vc, m, -10, -18, 10, -3, 0f, bord);
            rect(vc, m, -3, -4, 3, -2, 0f, bord);
            rect(vc, m, -2, -2, 2, -1, 0f, bord);
            rect(vc, m, -1, -1, 1, 0, 0f, bord);
            rect(vc, m, -10, -17, 10, -4, 0.02f, fond);
            rect(vc, m, -2, -4, 2, -2, 0.02f, fond);
            rect(vc, m, -1, -2, 1, -1, 0.02f, fond);
            for (int n = -1; n <= 1; n++) rect(vc, m, n * 6 - 1.5f, -12, n * 6 + 1.5f, -9, 0.04f, point);
            ps.popPose();
        } catch (Throwable t) {
            AtheriaHud.LOG.warn("[HUD] repère de dialogue : {}", t.toString());
            ids = Set.of();
        }
    }
}

package fr.atheria.ile.client;

import fr.atheria.ile.ReseauIle;
import java.util.Locale;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.resources.ResourceLocation;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.config.ModConfig.Type;
import net.neoforged.neoforge.client.event.RegisterGuiLayersEvent;
import net.neoforged.neoforge.client.event.ClientPlayerNetworkEvent.LoggingOut;
import net.neoforged.neoforge.client.event.ClientTickEvent.Post;
import net.neoforged.neoforge.client.gui.VanillaGuiLayers;
import net.neoforged.neoforge.common.ModConfigSpec;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.common.ModConfigSpec.BooleanValue;
import net.neoforged.neoforge.common.ModConfigSpec.Builder;
import net.neoforged.neoforge.common.ModConfigSpec.DoubleValue;
import net.neoforged.neoforge.common.ModConfigSpec.IntValue;
import org.joml.Matrix4f;

public final class TitresClient implements ReseauIle.Client {
   private static final ModConfigSpec SPEC;
   private static final BooleanValue ACTIF;
   private static final DoubleValue ECHELLE;
   private static final DoubleValue HAUTEUR;
   private static final DoubleValue DUREE;
   private static final IntValue STYLE;
   private static final int MAX = 48;
   private static final long ENTREE = 800L;
   private static final long SORTIE = 1200L;
   private static final long TRAITS = 1000L;
   private static final String[] G = new String[48];
   private static final float[] T = new float[48];
   private static final float[] L = new float[48];
   private static final String[] GS = new String[48];
   private static final float[] LS = new float[48];
   private static int n;
   private static int ns;
   private static float largeur;
   private static float largeurSous;
   private static long debut;
   private static boolean affiche;
   private static String courant = "";
   private static volatile ReseauIle.TitreLieu enAttente;
   private static float echelle = 1.0F;
   private static float hauteur = 0.24F;
   private static long tenue = 3000L;
   private static int style = 1;
   private static int coulTitre = 15920870;
   private static int coulTraits = 16777215;
   private static String ornement = "";
   private static float largeurOrn;
   private static final Matrix4f SAUVE = new Matrix4f();

   private TitresClient() {
   }

   public static void init(IEventBus var0, ModContainer var1) {
      var1.registerConfig(Type.CLIENT, SPEC, "atheria_ile-client.toml");
      ReseauIle.CLIENT = new TitresClient();
      var0.addListener(
         RegisterGuiLayersEvent.class,
         var0x -> var0x.registerAbove(VanillaGuiLayers.TITLE, ResourceLocation.fromNamespaceAndPath("atheria_ile", "titre_lieu"), TitresClient::rendre)
      );
      NeoForge.EVENT_BUS.addListener(Post.class, var0x -> tick());
      NeoForge.EVENT_BUS.addListener(LoggingOut.class, var0x -> {
         enAttente = null;
         affiche = false;
         courant = "";
      });
   }

   @Override
   public void titre(ReseauIle.TitreLieu var1) {
      if (!affiche || !courant.equals(var1.titre())) {
         enAttente = var1;
      }
   }

   private static void tick() {
      ReseauIle.TitreLieu var0 = enAttente;
      if (var0 != null && !affiche) {
         Minecraft var1 = Minecraft.getInstance();
         if (var1.player != null && var1.screen == null && !var1.options.hideGui) {
            enAttente = null;
            if ((Boolean)ACTIF.get()) {
               demarrer(var1.font, var0);
            }
         }
      }
   }

   private static void demarrer(Font var0, ReseauIle.TitreLieu var1) {
      echelle = ((Double)ECHELLE.get()).floatValue();
      hauteur = ((Double)HAUTEUR.get()).floatValue();
      tenue = Math.round((Double)DUREE.get() * 1000.0);
      style = var1.style() > 0 ? var1.style() : (Integer)STYLE.get();
      coulTitre = var1.couleurTitre() >= 0 ? var1.couleurTitre() & 16777215 : 15920870;
      coulTraits = var1.couleurTraits() >= 0 ? var1.couleurTraits() & 16777215 : 16777215;
      ornement = var1.ornement() == null ? "" : var1.ornement();
      largeurOrn = ornement.isEmpty() ? 0.0F : (float)var0.width(ornement);
      String var2 = var1.titre();
      n = 0;
      largeur = 0.0F;
      float var3 = 2.2F;

      for (int var4 = 0; var4 < var2.length() && n < 48; var4++) {
         char var5 = var2.charAt(var4);
         boolean var6 = Character.isLowerCase(var5);
         G[n] = String.valueOf(Character.toUpperCase(var5)).toUpperCase(Locale.ROOT);
         T[n] = var6 ? 0.78F : 1.0F;
         L[n] = (float)var0.width(G[n]) * T[n] + (var5 == ' ' ? var3 * 1.5F : var3);
         largeur = largeur + L[n];
         n++;
      }

      if (n > 0) {
         largeur -= var3;
      }

      String var7 = var1.sousTitre();
      ns = 0;
      largeurSous = 0.0F;

      for (int var8 = 0; var8 < var7.length() && ns < 48; var8++) {
         GS[ns] = String.valueOf(var7.charAt(var8));
         LS[ns] = (float)var0.width(GS[ns]) + 0.8F;
         largeurSous = largeurSous + LS[ns];
         ns++;
      }

      courant = var2;
      debut = System.nanoTime();
      affiche = true;
   }

   private static float doux(float var0) {
      var0 = Math.max(0.0F, Math.min(1.0F, var0));
      return var0 * var0 * (3.0F - 2.0F * var0);
   }

   private static int argb(float var0, int var1) {
      return (int)(var0 * 255.0F) << 24 | var1;
   }

   private static void rendre(GuiGraphics var0, DeltaTracker var1) {
      if (affiche) {
         long var2 = (System.nanoTime() - debut) / 1000000L;
         if (var2 >= 800L + tenue + 1200L) {
            affiche = false;
            courant = "";
         } else {
            Minecraft var4 = Minecraft.getInstance();
            if (!var4.options.hideGui) {
               float var5 = var2 < 800L ? doux((float)var2 / 800.0F) : (var2 < 800L + tenue ? 1.0F : 1.0F - doux((float)(var2 - 800L - tenue) / 1200.0F));
               if (!(var5 * 255.0F < 8.0F)) {
                  float var6 = doux((float)var2 / 1000.0F);
                  float var7 = (1.0F - doux(Math.min(1.0F, (float)var2 / 800.0F))) * 5.0F;
                  Font var8 = var4.font;
                  int var9 = var0.guiWidth();
                  int var10 = var0.guiHeight();
                  Matrix4f var11 = var0.pose().last().pose();
                  if (style == 2) {
                     float var22 = 1.15F * echelle;
                     float var23 = 0.75F * echelle;
                     float var24 = 22.0F + (1.0F - var6) * -8.0F;
                     float var25 = (float)var10 * 0.7F;
                     trait(var0, var11, var24 - 7.0F, var25 - 1.0F, 0.5F, 9.0F * var22 + 4.0F + 9.0F * var23, argb(var5 * 0.8F, coulTraits));
                     if (!ornement.isEmpty()) {
                        orn(var0, var11, var8, var24, var25 + 1.0F, var22 * 0.8F, argb(var5 * 0.9F, coulTraits));
                        var24 += (largeurOrn + 4.0F) * var22 * 0.8F;
                     }

                     glyphes(var0, var11, var8, var24, var25, var22, argb(var5, coulTitre), 0);
                     sous(var0, var11, var8, var24, var25 + 9.0F * var22 + 3.0F, var23, argb(var5 * 0.85F, 12105912));
                  } else {
                     float var12 = (style == 3 ? 1.55F : 1.35F) * echelle;
                     float var13 = 0.8F * echelle;
                     float var14 = largeur * var12;
                     float var15 = ((float)var9 - var14) / 2.0F;
                     float var16 = (float)var10 * hauteur + var7;
                     glyphes(var0, var11, var8, var15, var16, var12, argb(var5, coulTitre), 0);
                     int var17 = argb(var5 * 0.7F, coulTraits);
                     if (!ornement.isEmpty()) {
                        float var18 = 0.9F * echelle;
                        orn(var0, var11, var8, ((float)var9 - largeurOrn * var18) / 2.0F, var16 - 10.0F * var18 - 2.0F, var18, argb(var5 * 0.85F, coulTraits));
                     }

                     float var26;
                     if (style == 3) {
                        float var19 = var14 * var6;
                        float var20 = var16 + 8.0F * var12 + 3.0F;
                        trait(var0, var11, (float)var9 / 2.0F - var19 / 2.0F, var20, var19, 0.5F, var17);
                        var26 = var20 + 4.0F;
                     } else {
                        float var27 = 34.0F * echelle * var6;
                        float var28 = 9.0F * echelle;
                        float var21 = var16 + 3.5F * var12;
                        trait(var0, var11, var15 - var28 - var27, var21, var27, 0.5F, var17);
                        trait(var0, var11, var15 + var14 + var28, var21, var27, 0.5F, var17);
                        var26 = var16 + 9.0F * var12 + 4.0F;
                     }

                     sous(var0, var11, var8, ((float)var9 - largeurSous * var13) / 2.0F, var26, var13, argb(var5 * 0.85F, 12105912));
                  }
               }
            }
         }
      }
   }

   private static void glyphes(GuiGraphics var0, Matrix4f var1, Font var2, float var3, float var4, float var5, int var6, int var7) {
      for (int var8 = 0; var8 < n; var8++) {
         float var9 = var5 * T[var8];
         SAUVE.set(var1);
         var1.translate(var3, var4 + (1.0F - T[var8]) * 7.0F * var5, 0.0F).scale(var9, var9, 1.0F);
         var0.drawString(var2, G[var8], 0, 0, var6, true);
         var1.set(SAUVE);
         var3 += L[var8] * var5;
      }
   }

   private static void orn(GuiGraphics var0, Matrix4f var1, Font var2, float var3, float var4, float var5, int var6) {
      SAUVE.set(var1);
      var1.translate(var3, var4, 0.0F).scale(var5, var5, 1.0F);
      var0.drawString(var2, ornement, 0, 0, var6, true);
      var1.set(SAUVE);
   }

   private static void sous(GuiGraphics var0, Matrix4f var1, Font var2, float var3, float var4, float var5, int var6) {
      for (int var7 = 0; var7 < ns; var7++) {
         SAUVE.set(var1);
         var1.translate(var3, var4, 0.0F).scale(var5, var5, 1.0F);
         var0.drawString(var2, GS[var7], 0, 0, var6, true);
         var1.set(SAUVE);
         var3 += LS[var7] * var5;
      }
   }

   private static void trait(GuiGraphics var0, Matrix4f var1, float var2, float var3, float var4, float var5, int var6) {
      if (!(var4 <= 0.05F) && !(var5 <= 0.05F)) {
         SAUVE.set(var1);
         var1.translate(var2, var3, 0.0F).scale(0.25F, 0.25F, 1.0F);
         var0.fill(0, 0, Math.max(1, Math.round(var4 * 4.0F)), Math.max(1, Math.round(var5 * 4.0F)), var6);
         var1.set(SAUVE);
      }
   }

   static {
      Builder var0 = new Builder();
      var0.comment("Titres d'entree de l'ile (lieu nomme, ville, region)").push("titres");
      ACTIF = var0.comment("Afficher les titres d'entree").define("actif", true);
      ECHELLE = var0.comment("Taille du texte (1 = normal)").defineInRange("echelle", 1.0, 0.5, 2.0);
      HAUTEUR = var0.comment("Position verticale du titre (0 = haut de l'ecran, 1 = bas)").defineInRange("position_verticale", 0.24, 0.05, 0.9);
      DUREE = var0.comment("Duree d'affichage plein, en secondes (hors fondus)").defineInRange("duree_secondes", 3.0, 1.0, 10.0);
      STYLE = var0.comment("1 = centre avec deux traits, 2 = en bas a gauche, 3 = centre souligne").defineInRange("style", 1, 1, 3);
      var0.pop();
      SPEC = var0.build();
   }
}

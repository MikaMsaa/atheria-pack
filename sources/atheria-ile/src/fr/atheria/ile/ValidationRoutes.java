package fr.atheria.ile;

import com.google.gson.JsonArray;
import java.awt.image.BufferedImage;
import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Map.Entry;
import javax.imageio.ImageIO;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.material.MapColor;

final class ValidationRoutes {
   private static final int RAYON = 21;
   private static final List<ValidationRoutes.Etat> ETATS = new ArrayList<>();
   private static final Map<Long, int[]> BESOIN = new HashMap<>();
   private static final Map<Long, int[]> COULEURS = new HashMap<>();
   private static int troncon;
   private static int troncons;
   private static int releveDebut;
   private static int releveFin;

   private ValidationRoutes() {
   }

   static int troncon() {
      return troncon;
   }

   static int troncons() {
      return troncons;
   }

   static void init(CarteIle var0) {
      ETATS.clear();
      BESOIN.clear();
      COULEURS.clear();
      troncon = var0.config.has("valider_routes_troncon") ? var0.config.get("valider_routes_troncon").getAsInt() : 0;
      troncons = var0.config.has("valider_routes_troncons") ? var0.config.get("valider_routes_troncons").getAsInt() : 0;
      releveDebut = 0;
      releveFin = Integer.MAX_VALUE;
      if (var0.config.has("valider_routes_releves")) {
         JsonArray var1 = var0.config.getAsJsonArray("valider_routes_releves");
         releveDebut = var1.get(0).getAsInt();
         releveFin = var1.get(1).getAsInt();
      }

      if (troncon > 0) {
         CarteIle.LOG.info("[atheria_ile] validation des routes : troncon {} / {}, releves {} a {}", new Object[]{troncon, troncons, releveDebut, releveFin});
      }

      for (Route var2 : var0.routes) {
         ValidationRoutes.Etat var3 = new ValidationRoutes.Etat(var2);

         for (int var4 = 0; var4 < var3.m; var4++) {
            if (var4 >= releveDebut && var4 < releveFin) {
               int var5 = (int)Math.floor((double)var2.ax[var4]);
               int var6 = (int)Math.floor((double)var2.az[var4]);
               int var7 = var5 - 21 >> 4;
               int var8 = var5 + 21 >> 4;
               int var9 = var6 - 21 >> 4;
               int var10 = var6 + 21 >> 4;
               long[] var11 = new long[(var8 - var7 + 1) * (var10 - var9 + 1)];
               int var12 = 0;

               for (int var13 = var9; var13 <= var10; var13++) {
                  for (int var14 = var7; var14 <= var8; var14++) {
                     long var15 = ChunkPos.asLong(var14, var13);
                     var11[var12++] = var15;
                     BESOIN.computeIfAbsent(var15, var0x -> new int[1])[0]++;
                  }
               }

               var3.chunks[var4] = var11;
            } else {
               var3.fait[var4] = true;
            }
         }

         ETATS.add(var3);
      }
   }

   static List<Long> ordre() {
      LinkedHashSet var0 = new LinkedHashSet();

      for (ValidationRoutes.Etat var2 : ETATS) {
         for (long[] var6 : var2.chunks) {
            if (var6 != null) {
               for (long var10 : var6) {
                  var0.add(Long.valueOf(var10));
               }
            }
         }
      }

      return new ArrayList<>(var0);
   }

   static boolean utile(long var0) {
      int[] var2 = BESOIN.get(var0);
      return var2 != null && var2[0] > 0;
   }

   static void noterChunk(ServerLevel var0, LevelChunk var1) {
      int[] var2 = new int[256];
      MutableBlockPos var3 = new MutableBlockPos();
      int var4 = var1.getPos().getMinBlockX();
      int var5 = var1.getPos().getMinBlockZ();

      for (int var6 = 0; var6 < 16; var6++) {
         for (int var7 = 0; var7 < 16; var7++) {
            int var8 = var1.getHeight(Types.WORLD_SURFACE, var7, var6);
            BlockState var9 = var1.getBlockState(var3.set(var4 + var7, var8, var5 + var6));
            MapColor var10 = var9.getMapColor(var0, var3);
            int var11 = var10 == MapColor.NONE ? 0 : var10.col;
            double var12 = 0.7 + 0.3 * Math.max(0.0, Math.min(1.0, (double)(var8 - 60) / 80.0));
            var2[var6 * 16 + var7] = (int)((double)(var11 >> 16 & 0xFF) * var12) << 16
               | (int)((double)(var11 >> 8 & 0xFF) * var12) << 8
               | (int)((double)(var11 & 0xFF) * var12);
         }
      }

      COULEURS.put(var1.getPos().toLong(), var2);
   }

   static List<Long> releverPrets(ServerLevel var0) {
      Finition.traiter(var0, 0L);
      ArrayList var1 = new ArrayList();
      MutableBlockPos var2 = new MutableBlockPos();

      for (ValidationRoutes.Etat var4 : ETATS) {
         if (var4.r.profilPret()) {
            for (int var5 = 0; var5 < var4.m; var5++) {
               if (!var4.fait[var5]) {
                  boolean var6 = true;

                  for (long var10 : var4.chunks[var5]) {
                     if (var0.getChunkSource().getChunkNow(ChunkPos.getX(var10), ChunkPos.getZ(var10)) == null) {
                        var6 = false;
                        break;
                     }
                  }

                  if (var6) {
                     mesurer(var0, var2, var4, var5);
                     var4.fait[var5] = true;

                     for (long var16 : var4.chunks[var5]) {
                        int[] var12 = BESOIN.get(var16);
                        if (--var12[0] == 0) {
                           var1.add(var16);
                        }
                     }
                  }
               }
            }
         }
      }

      return var1;
   }

   private static boolean chaussee(BlockState var0) {
      return var0.is(Blocks.BLACK_CONCRETE_POWDER)
         || var0.is(Blocks.TUFF)
         || var0.is(Blocks.GRAVEL)
         || var0.is(Blocks.COARSE_DIRT)
         || var0.is(Blocks.LIGHT_GRAY_CONCRETE_POWDER);
   }

   private static LevelChunk chunk(ServerLevel var0, int var1, int var2) {
      return var0.getChunkSource().getChunkNow(var1 >> 4, var2 >> 4);
   }

   private static int dessus(ServerLevel var0, MutableBlockPos var1, int var2, int var3) {
      LevelChunk var4 = chunk(var0, var2, var3);
      if (var4 == null) {
         return Integer.MIN_VALUE;
      } else {
         int var5 = var4.getHeight(Types.WORLD_SURFACE, var2 & 15, var3 & 15);
         BlockState var6 = var4.getBlockState(var1.set(var2, var5, var3));

         while (var5 > var0.getMinBuildHeight() && (var6.isAir() || var6.is(Blocks.SHORT_GRASS) || var6.is(Blocks.TALL_GRASS) || var6.canBeReplaced())) {
            var6 = var4.getBlockState(var1.set(var2, --var5, var3));
         }

         return var5;
      }
   }

   private static BlockState etat(ServerLevel var0, MutableBlockPos var1, int var2, int var3, int var4) {
      LevelChunk var5 = chunk(var0, var2, var4);
      return var5 == null ? null : var5.getBlockState(var1.set(var2, var3, var4));
   }

   private static void mesurer(ServerLevel var0, MutableBlockPos var1, ValidationRoutes.Etat var2, int var3) {
      Route var4 = var2.r;
      int var5 = var2.m;
      int var6 = (int)Math.floor((double)var4.ax[var3]);
      int var7 = (int)Math.floor((double)var4.az[var3]);
      int var8 = dessus(var0, var1, var6, var7);
      if (var8 != Integer.MIN_VALUE) {
         var2.ym[var3] = var8;
         BlockState var9 = etat(var0, var1, var6, var8, var7);
         if (var4.tablier[var3]) {
            int var10 = 0;
            int var11 = var8 - 2;

            BlockState var12;
            for (var12 = etat(var0, var1, var6, var11, var7);
               var12 != null && var12.isAir() && var11 > var0.getMinBuildHeight();
               var12 = etat(var0, var1, var6, --var11, var7)
            ) {
               var10++;
            }

            var2.air[var3] = var10;
            var2.dessous[var3] = var12 == null
               ? "?"
               : (var12.getFluidState().isEmpty() ? "" : "eau:") + var12.getBlock().getDescriptionId().replace("block.minecraft.", "") + "@Y" + var11;
         }

         if (!chaussee(var9)) {
            var2.trou[var3] = true;
            var2.trouTexte[var3] = String.format(" %d,%d,Y%d=%s", var6, var7, var8, var9.getBlock().getDescriptionId().replace("block.minecraft.", ""));
         }

         if (var3 % 5 == 0 && var3 > 0 && var3 < var5 - 1) {
            double var26 = (double)(var4.ax[var3 + 1] - var4.ax[var3 - 1]);
            double var28 = (double)(var4.az[var3 + 1] - var4.az[var3 - 1]);
            double var14 = Math.hypot(var26, var28);
            double var16 = -var28 / var14;
            double var18 = var26 / var14;
            int var20 = 1;

            for (byte var21 = -1; var21 <= 1; var21 += 2) {
               for (int var22 = 1; var22 <= 20; var22++) {
                  int var23 = (int)Math.floor((double)var4.ax[var3] + (double)var21 * var16 * (double)var22);
                  int var24 = (int)Math.floor((double)var4.az[var3] + (double)var21 * var18 * (double)var22);
                  int var25 = dessus(var0, var1, var23, var24);
                  if (var25 == Integer.MIN_VALUE || Math.abs(var25 - var8) > 1 || !chaussee(etat(var0, var1, var23, var25, var24))) {
                     break;
                  }

                  var20++;
               }
            }

            var2.larg[var3] = var20;
         }

         if (var4.droit[var3] && var3 % 5 == 0 && var3 > 0 && var3 < var5 - 1) {
            double var27 = (double)(var4.ax[var3 + 1] - var4.ax[var3 - 1]);
            double var29 = (double)(var4.az[var3 + 1] - var4.az[var3 - 1]);
            double var30 = Math.hypot(var27, var29);
            double var31 = -var29 / var30;
            double var32 = var27 / var30;

            for (byte var33 = -1; var33 <= 1; var33 += 2) {
               for (int var34 = var4.demiLargeur + 1; var34 <= var4.demiLargeur + var4.basCotes; var34++) {
                  int var35 = (int)Math.floor((double)var4.ax[var3] + (double)var33 * var31 * (double)var34);
                  int var36 = (int)Math.floor((double)var4.az[var3] + (double)var33 * var32 * (double)var34);
                  var2.mes[var3]++;

                  for (int var37 = var8 + 1; var37 <= var8 + 6; var37++) {
                     BlockState var38 = etat(var0, var1, var35, var37, var36);
                     if (var38 != null && !var38.isAir() && !var38.is(Blocks.SHORT_GRASS) && !var38.is(Blocks.TALL_GRASS)) {
                        var2.enc[var3]++;
                        break;
                     }
                  }
               }
            }
         }
      }
   }

   static void ecrire(ServerLevel var0, CarteIle var1) throws Exception {
      releverPrets(var0);
      Path var2 = var1.dossier.resolve("rendus");
      Files.createDirectories(var2);
      if (troncon > 0) {
         sauver(var2, troncon);
         if (troncon < troncons) {
            int var46 = 0;
            int var47 = 0;

            for (ValidationRoutes.Etat var49 : ETATS) {
               for (int var50 = Math.max(0, releveDebut); var50 < Math.min(var49.m, releveFin); var50++) {
                  var47++;
                  if (var49.ym[var50] != Integer.MIN_VALUE) {
                     var46++;
                  }
               }
            }

            Tests.ecrireRapport(
               var1,
               "rapport-routes-t" + troncon + ".txt",
               String.format(
                  "TRONCON %d / %d : releves %d a %d, %d mesures sur %d ; mesures sauvees, rapport complet au dernier troncon%n",
                  troncon,
                  troncons,
                  releveDebut,
                  releveFin,
                  var46,
                  var47
               )
            );
            CarteIle.LOG.info("[atheria_ile] troncon {} / {} sauve ({} releves mesures sur {})", new Object[]{troncon, troncons, var46, var47});
            BESOIN.clear();
            COULEURS.clear();
            return;
         }

         for (int var3 = 1; var3 < troncons; var3++) {
            charger(var2, var3);
         }
      }

      StringBuilder var45 = new StringBuilder("VALIDATION DES ROUTES (blocs reels, un releve tous les 2 blocs d'axe, mesure au fil de la generation)\n");
      Path var4 = var1.dossier.resolve("rendus");
      Files.createDirectories(var4);

      for (ValidationRoutes.Etat var6 : ETATS) {
         Route var7 = var6.r;
         int var8 = var6.m;
         if (!var7.profilPret()) {
            var45.append(var7.nom).append(" : ECHEC, la feature n'a jamais tourne (datapack sans biome_modifier ?)\n");
         } else {
            int[] var9 = var6.ym;
            int var10 = 0;
            int var11 = 0;
            int var12 = 0;
            int var13 = 0;
            int var14 = 999;
            int var15 = 0;
            int var16 = 0;
            int var17 = 0;
            long var18 = 0L;
            int var20 = 0;
            double var21 = 0.0;
            double var23 = 0.0;
            int var25 = 0;
            StringBuilder var26 = new StringBuilder();

            for (int var27 = 0; var27 < var8; var27++) {
               if (var9[var27] == Integer.MIN_VALUE) {
                  var10++;
               } else {
                  int var28 = var9[var27];
                  if (var6.trou[var27]) {
                     if (++var11 <= 15) {
                        var26.append(var6.trouTexte[var27]);
                     }
                  }

                  if (Math.abs(var28 - var7.y(var27)) > 1) {
                     var12++;
                  }

                  if (var27 > 0 && var9[var27 - 1] != Integer.MIN_VALUE && Math.abs(var28 - var9[var27 - 1]) > 1) {
                     var13++;
                  }

                  for (double var32 : new double[]{8.0, 16.0, 32.0}) {
                     int var34 = var27;

                     while (var34 > 0 && (double)(var7.abs[var27] - var7.abs[var34]) < var32) {
                        var34--;
                     }

                     double var35 = (double)(var7.abs[var27] - var7.abs[var34]);
                     if (var35 >= var32 && var9[var34] != Integer.MIN_VALUE) {
                        int var37 = Math.abs(var28 - var9[var34]);
                        double var38 = (double)Math.max(0, var37 - 1) / var35;
                        if (var38 > var21) {
                           var21 = var38;
                           var25 = var27;
                        }

                        double var40 = (double)var37 / var35;
                        if (var32 == 8.0 && var40 > var23) {
                           var23 = var40;
                        }
                     }
                  }

                  if (var6.larg[var27] >= 0) {
                     var14 = Math.min(var14, var6.larg[var27]);
                     var15 = Math.max(var15, var6.larg[var27]);
                     var18 += (long)var6.larg[var27];
                     var20++;
                  }

                  var16 += var6.enc[var27];
                  var17 += var6.mes[var27];
               }
            }

            var45.append(String.format("%s : %d releves sur %.0f blocs d'axe%n", var7.nom, var8, var7.abs[var8 - 1]));
            var45.append(String.format("   releves non mesures (chunks jamais charges) : %d%n", var10));
            var45.append(
               String.format(
                  "   trous (surface qui n'est pas de la chaussee sur l'axe) : %d (%.2f %%)%s%n",
                  var11,
                  100.0 * (double)var11 / (double)Math.max(1, var8 - var10),
                  var26
               )
            );
            var45.append(String.format("   marches de plus d'un bloc entre deux releves voisins (2 blocs) : %d%n", var13));
            var45.append(
               String.format(
                  "   pente max (abscisse reelle, fenetres 8/16/32 blocs, escalier des Y entiers deduit) : %.3f (1 pour %.1f) vers %d, %d ; profil vise %.3f ; lecture brute sur 8 blocs %.3f%n",
                  var21,
                  var21 > 0.0 ? 1.0 / var21 : 0.0,
                  (int)var7.ax[var25],
                  (int)var7.az[var25],
                  var7.penteMax,
                  var23
               )
            );
            var45.append(String.format("   ecart de plus d'un bloc avec le profil calcule : %d releves%n", var12));
            var45.append(
               String.format(
                  "   largeur reelle de chaussee : min %d, moyenne %.1f, max %d (visee %d)%n",
                  var14,
                  (double)var18 / (double)Math.max(1, var20),
                  var15,
                  2 * var7.demiLargeur + 1
               )
            );
            int var51 = -1;

            for (int var52 = 0; var52 <= var8; var52++) {
               boolean var55 = var52 < var8 && var7.droit[var52];
               if (var55 && var51 < 0) {
                  var51 = var52;
               }

               if (!var55 && var51 >= 0) {
                  int var59 = Integer.MAX_VALUE;
                  int var63 = Integer.MIN_VALUE;
                  double var66 = 0.0;
                  double var70 = (double)var7.ax[var51];
                  double var36 = (double)var7.az[var51];
                  double var78 = (double)var7.ax[var52 - 1];
                  double var82 = (double)var7.az[var52 - 1];
                  double var42 = Math.hypot(var78 - var70, var82 - var36);

                  for (int var44 = var51; var44 < var52; var44++) {
                     if (var9[var44] != Integer.MIN_VALUE) {
                        var59 = Math.min(var59, var9[var44]);
                        var63 = Math.max(var63, var9[var44]);
                     }

                     var66 = Math.max(
                        var66, Math.abs(((double)var7.ax[var44] - var70) * (var82 - var36) - ((double)var7.az[var44] - var36) * (var78 - var70)) / var42
                     );
                  }

                  var45.append(
                     String.format(
                        "   TRONCON DROIT %d,%d -> %d,%d : %.0f blocs, Y %d..%d (denivele %d), ecart a la droite %.2f bloc%n",
                        (int)var70,
                        (int)var36,
                        (int)var78,
                        (int)var82,
                        var42,
                        var59,
                        var63,
                        var63 - var59,
                        var66
                     )
                  );
                  var51 = -1;
               }
            }

            for (Object[] var56 : var7.ponts) {
               int var60 = (Integer)var56[4];
               int var64 = (Integer)var56[5];
               int var67 = Integer.MAX_VALUE;
               int var33 = -1;
               int var71 = 0;
               int var73 = 0;
               long var75 = 0L;
               StringBuilder var79 = new StringBuilder();

               for (int var39 = var60; var39 <= var64; var39++) {
                  if (var6.air[var39] >= 0) {
                     var71++;
                     var67 = Math.min(var67, var6.air[var39]);
                     var33 = Math.max(var33, var6.air[var39]);
                     var75 += (long)var6.air[var39];
                     if (var6.dessous[var39] != null && var6.dessous[var39].startsWith("eau:")) {
                        var73++;
                     }

                     if ((var39 - var60) % 5 == 0) {
                        var79.append(
                           String.format(" %d,%d:Y%d/air%d/%s", (int)var7.ax[var39], (int)var7.az[var39], var9[var39], var6.air[var39], var6.dessous[var39])
                        );
                     }
                  }
               }

               var45.append(
                  String.format(
                     "   PONT %s (tablier vise Y %s, %d releves) : %d mesures, air sous la dalle a l'axe min %s / moy %.1f / max %d, %d au-dessus de l'eau%n     detail (1 sur 5) :%s%n",
                     var56[0],
                     var56[3],
                     var64 - var60 + 1,
                     var71,
                     var71 > 0 ? String.valueOf(var67) : "-",
                     var71 > 0 ? (double)var75 / (double)var71 : 0.0,
                     var33,
                     var73,
                     var79
                  )
               );
            }

            var45.append(String.format("   bas-cotes des troncons droits encombres (de 1 a 6 blocs au-dessus) : %d / %d colonnes%n", var16, var17));
            int var54 = -1;

            for (int var57 = 0; var57 < var8; var57++) {
               if (var7.droit[var57]) {
                  var54 = var57;
               }
            }

            int var58 = -1;

            for (int var61 = 0; var61 < var8; var61++) {
               if (var7.droit[var61]) {
                  var58 = var61;
                  break;
               }
            }

            int[] var62 = new int[]{0, var58 >= 0 ? (var58 + var54) / 2 : var8 / 4, var25, var8 / 2, var8 - 1};
            String[] var65 = new String[]{"debut", "troncon-droit", "pente-max", "milieu", "fin"};

            for (int var68 = 0; var68 < var62.length; var68++) {
               int var69 = (int)var7.ax[var62[var68]];
               int var72 = (int)var7.az[var62[var68]];
               BufferedImage var74 = new BufferedImage(160, 160, 1);

               for (int var76 = 0; var76 < 160; var76++) {
                  for (int var77 = 0; var77 < 160; var77++) {
                     int var80 = var69 - 80 + var77;
                     int var81 = var72 - 80 + var76;
                     int[] var83 = COULEURS.get(ChunkPos.asLong(var80 >> 4, var81 >> 4));
                     var74.setRGB(var77, var76, var83 == null ? 1052688 : var83[(var81 & 15) * 16 + (var80 & 15)]);
                  }
               }

               ImageIO.write(var74, "png", var4.resolve("route-" + var7.nom + "-" + var65[var68] + ".png").toFile());
               var45.append(String.format("   zoom %s : 160 x 160 blocs autour de %d, %d%n", var65[var68], var69, var72));
            }
         }
      }

      var45.append("   ").append(Finition.bilan()).append(" (ce lancement)%n".formatted());
      if (troncon > 0) {
         var45.append(String.format("(assemble a partir de %d troncons, un lancement de serveur chacun)%n", troncons));
      }

      Tests.ecrireRapport(var1, "rapport-routes.txt", var45.toString());
      CarteIle.LOG.info("[atheria_ile] validation des routes ecrite : rapport-routes.txt");
      BESOIN.clear();
      COULEURS.clear();
   }

   private static void sauver(Path var0, int var1) throws Exception {
      StringBuilder var2 = new StringBuilder();

      for (ValidationRoutes.Etat var4 : ETATS) {
         for (int var5 = 0; var5 < var4.m; var5++) {
            if (var4.ym[var5] != Integer.MIN_VALUE) {
               var2.append(var4.r.nom)
                  .append('\t')
                  .append(var5)
                  .append('\t')
                  .append(var4.ym[var5])
                  .append('\t')
                  .append(var4.larg[var5])
                  .append('\t')
                  .append(var4.enc[var5])
                  .append('\t')
                  .append(var4.mes[var5])
                  .append('\t')
                  .append(var4.trou[var5] ? 1 : 0)
                  .append('\t')
                  .append(var4.trouTexte[var5] == null ? "" : var4.trouTexte[var5].trim())
                  .append('\t')
                  .append(var4.air[var5])
                  .append('\t')
                  .append(var4.dessous[var5] == null ? "" : var4.dessous[var5])
                  .append('\n');
            }
         }
      }

      Files.writeString(var0.resolve("releves-t" + var1 + ".tsv"), var2.toString());

      try (DataOutputStream var12 = new DataOutputStream(new BufferedOutputStream(Files.newOutputStream(var0.resolve("couleurs-t" + var1 + ".bin"))))) {
         var12.writeInt(COULEURS.size());

         for (Entry var14 : COULEURS.entrySet()) {
            var12.writeLong((Long)var14.getKey());

            for (int var9 : (int[])var14.getValue()) {
               var12.writeInt(var9);
            }
         }
      }
   }

   private static void charger(Path var0, int var1) throws Exception {
      Path var2 = var0.resolve("releves-t" + var1 + ".tsv");
      if (!Files.exists(var2)) {
         CarteIle.LOG.warn("[atheria_ile] troncon {} absent : {}", var1, var2);
      } else {
         for (String var4 : Files.readAllLines(var2)) {
            if (!var4.isBlank()) {
               String[] var5 = var4.split("\t", -1);

               for (ValidationRoutes.Etat var7 : ETATS) {
                  if (var7.r.nom.equals(var5[0])) {
                     int var8 = Integer.parseInt(var5[1]);
                     if (var8 >= 0 && var8 < var7.m && var7.ym[var8] == Integer.MIN_VALUE) {
                        var7.ym[var8] = Integer.parseInt(var5[2]);
                        var7.larg[var8] = Integer.parseInt(var5[3]);
                        var7.enc[var8] = Integer.parseInt(var5[4]);
                        var7.mes[var8] = Integer.parseInt(var5[5]);
                        var7.trou[var8] = "1".equals(var5[6]);
                        var7.trouTexte[var8] = var5[7].isEmpty() ? null : " " + var5[7];
                        if (var5.length > 9) {
                           var7.air[var8] = Integer.parseInt(var5[8]);
                           var7.dessous[var8] = var5[9].isEmpty() ? null : var5[9];
                        }
                     }
                  }
               }
            }
         }

         Path var13 = var0.resolve("couleurs-t" + var1 + ".bin");
         if (Files.exists(var13)) {
            try (DataInputStream var14 = new DataInputStream(new BufferedInputStream(Files.newInputStream(var13)))) {
               int var15 = var14.readInt();

               for (int var16 = 0; var16 < var15; var16++) {
                  long var17 = var14.readLong();
                  int[] var9 = new int[256];

                  for (int var10 = 0; var10 < 256; var10++) {
                     var9[var10] = var14.readInt();
                  }

                  COULEURS.putIfAbsent(var17, var9);
               }
            }
         }

         CarteIle.LOG.info("[atheria_ile] troncon {} recharge pour l'assemblage", var1);
      }
   }

   private static final class Etat {
      final Route r;
      final int m;
      final int[] ym;
      final int[] larg;
      final boolean[] fait;
      final boolean[] trou;
      final String[] trouTexte;
      final int[] enc;
      final int[] mes;
      final int[] air;
      final String[] dessous;
      final long[][] chunks;

      Etat(Route var1) {
         this.r = var1;
         this.m = var1.ax.length;
         this.ym = new int[this.m];
         this.larg = new int[this.m];
         this.fait = new boolean[this.m];
         this.trou = new boolean[this.m];
         this.trouTexte = new String[this.m];
         this.enc = new int[this.m];
         this.mes = new int[this.m];
         this.chunks = new long[this.m][];
         this.air = new int[this.m];
         this.dessous = new String[this.m];
         Arrays.fill(this.air, -1);
         Arrays.fill(this.ym, Integer.MIN_VALUE);
         Arrays.fill(this.larg, -1);
      }
   }
}

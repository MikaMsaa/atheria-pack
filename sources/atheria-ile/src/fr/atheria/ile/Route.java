package fr.atheria.ile;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.LevelHeightAccessor;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.Heightmap.Types;

public final class Route {
   public static final double PAS = 2.0;
   static final int ECART_RUE_MAX = 6;
   private static final int CELLULE = 32;
   public final String nom;
   public final int demiLargeur;
   public final int basCotes;
   public final int talus;
   public final int margeStructures;
   public final double penteMax;
   public final float[] ax;
   public final float[] az;
   public final float[] abs;
   public final boolean[] droit;
   public final boolean[] tablier;
   private final int[] yTablier;
   final List<Object[]> ponts = new ArrayList<>();
   private final List<Integer> pontsAutoIdx = new ArrayList<>();
   static final double PONT_RIVIERE_D = 10.0;
   static final double PONT_MARGE = 8.0;
   String bilanPontsAuto = "";
   private volatile int[] profil;
   private final int gx0;
   private final int gz0;
   private final int gn;
   private final int gm;
   private final int[][] grille;
   private final boolean[] proche;
   public final int portee;
   private int[][] grilleTmp;

   private Route(String var1, List<double[]> var2, boolean[] var3, int var4, int var5, int var6, int var7, double var8, int var10) {
      this.nom = var1;
      this.demiLargeur = var4;
      this.basCotes = var5;
      this.talus = var6;
      this.penteMax = var8;
      this.margeStructures = var10;
      ArrayList var11 = new ArrayList();
      ArrayList var12 = new ArrayList();
      int var13 = var2.size();
      double[] var14 = new double[var13];
      double[] var15 = new double[var13];

      for (int var16 = 1; var16 < var13 - 1; var16++) {
         double var17 = dist((double[])var2.get(var16 - 1), (double[])var2.get(var16));
         double var19 = dist((double[])var2.get(var16), (double[])var2.get(var16 + 1));
         double var21 = Math.min((double)var7, Math.min(var17, var19) / 2.5);
         var14[var16] = var21;
         var15[var16] = var21;
      }

      for (int var48 = 0; var48 < var13 - 1; var48++) {
         double[] var50 = (double[])var2.get(var48);
         double[] var18 = (double[])var2.get(var48 + 1);
         double var53 = dist(var50, var18);
         double var55 = (var18[0] - var50[0]) / var53;
         double var23 = (var18[1] - var50[1]) / var53;
         double var25 = var15[var48];
         double var27 = var53 - var14[var48 + 1];

         for (double var29 = var25; var29 < var27; var29 += 2.0) {
            var11.add(new double[]{var50[0] + var55 * var29, var50[1] + var23 * var29});
            var12.add(var3[var48]);
         }

         if (var48 + 1 < var13 - 1) {
            double[] var62 = (double[])var2.get(var48 + 2);
            double var30 = dist(var18, var62);
            double var32 = (var62[0] - var18[0]) / var30;
            double var34 = (var62[1] - var18[1]) / var30;
            double[] var36 = new double[]{var18[0] - var55 * var14[var48 + 1], var18[1] - var23 * var14[var48 + 1]};
            double[] var37 = new double[]{var18[0] + var32 * var15[var48 + 1], var18[1] + var34 * var15[var48 + 1]};
            double var38 = var14[var48 + 1] + var15[var48 + 1];
            int var40 = Math.max(1, (int)Math.ceil(var38 / 2.0));

            for (int var41 = 0; var41 < var40; var41++) {
               double var42 = (double)var41 / (double)var40;
               double var44 = (1.0 - var42) * (1.0 - var42) * var36[0] + 2.0 * (1.0 - var42) * var42 * var18[0] + var42 * var42 * var37[0];
               double var46 = (1.0 - var42) * (1.0 - var42) * var36[1] + 2.0 * (1.0 - var42) * var42 * var18[1] + var42 * var42 * var37[1];
               var11.add(new double[]{var44, var46});
               var12.add(false);
            }
         }
      }

      double[] var49 = (double[])var2.get(var13 - 1);
      var11.add(new double[]{var49[0], var49[1]});
      var12.add(var3[var13 - 2]);
      int var51 = var11.size();
      this.ax = new float[var51];
      this.az = new float[var51];
      this.abs = new float[var51];
      this.droit = new boolean[var51];
      double var52 = 0.0;

      for (int var20 = 0; var20 < var51; var20++) {
         if (var20 > 0) {
            var52 += dist((double[])var11.get(var20 - 1), (double[])var11.get(var20));
         }

         this.ax[var20] = (float)((double[])var11.get(var20))[0];
         this.az[var20] = (float)((double[])var11.get(var20))[1];
         this.abs[var20] = (float)var52;
         this.droit[var20] = (Boolean)var12.get(var20);
      }

      this.tablier = new boolean[var51];
      this.yTablier = new int[var51];
      Arrays.fill(this.yTablier, Integer.MIN_VALUE);
      this.portee = var4 + var5 + var6 + 2;
      float var54 = Float.MAX_VALUE;
      float var56 = Float.MAX_VALUE;
      float var22 = -Float.MAX_VALUE;
      float var57 = -Float.MAX_VALUE;

      for (int var24 = 0; var24 < var51; var24++) {
         var54 = Math.min(var54, this.ax[var24]);
         var22 = Math.max(var22, this.ax[var24]);
         var56 = Math.min(var56, this.az[var24]);
         var57 = Math.max(var57, this.az[var24]);
      }

      int var58 = Math.max(this.portee, var10) + 32;
      this.gx0 = (int)Math.floor((double)((var54 - (float)var58) / 32.0F));
      this.gz0 = (int)Math.floor((double)((var56 - (float)var58) / 32.0F));
      this.gn = (int)Math.floor((double)((var22 + (float)var58) / 32.0F)) - this.gx0 + 1;
      this.gm = (int)Math.floor((double)((var57 + (float)var58) / 32.0F)) - this.gz0 + 1;
      int[] var59 = new int[this.gn * this.gm];
      this.proche = new boolean[this.gn * this.gm];

      for (int var26 = 0; var26 < 2; var26++) {
         int[][] var60 = var26 == 1 ? new int[this.gn * this.gm][] : null;
         if (var60 != null) {
            for (int var28 = 0; var28 < var60.length; var28++) {
               if (var59[var28] > 0) {
                  var60[var28] = new int[var59[var28]];
               }
            }
         }

         int[] var61 = new int[this.gn * this.gm];

         for (int var63 = 0; var63 < var51; var63++) {
            int var64 = (int)Math.floor((double)((this.ax[var63] - (float)this.portee) / 32.0F)) - this.gx0;
            int var31 = (int)Math.floor((double)((this.ax[var63] + (float)this.portee) / 32.0F)) - this.gx0;
            int var65 = (int)Math.floor((double)((this.az[var63] - (float)this.portee) / 32.0F)) - this.gz0;
            int var33 = (int)Math.floor((double)((this.az[var63] + (float)this.portee) / 32.0F)) - this.gz0;

            for (int var66 = var65; var66 <= var33; var66++) {
               for (int var35 = var64; var35 <= var31; var35++) {
                  int var69 = var66 * this.gn + var35;
                  if (var60 == null) {
                     var59[var69]++;
                  } else {
                     var60[var69][var61[var69]++] = var63;
                  }
               }
            }

            if (var26 == 0) {
               int var67 = var10 + var4;
               int var68 = (int)Math.floor((double)((this.ax[var63] - (float)var67) / 32.0F)) - this.gx0;
               int var70 = (int)Math.floor((double)((this.ax[var63] + (float)var67) / 32.0F)) - this.gx0;
               int var71 = (int)Math.floor((double)((this.az[var63] - (float)var67) / 32.0F)) - this.gz0;
               int var72 = (int)Math.floor((double)((this.az[var63] + (float)var67) / 32.0F)) - this.gz0;

               for (int var39 = var71; var39 <= var72; var39++) {
                  for (int var73 = var68; var73 <= var70; var73++) {
                     this.proche[var39 * this.gn + var73] = true;
                  }
               }
            }
         }

         if (var60 != null) {
            this.grilleTmp = var60;
         }
      }

      this.grille = this.grilleTmp;
      this.grilleTmp = null;
   }

   private static double dist(double[] var0, double[] var1) {
      return Math.hypot(var1[0] - var0[0], var1[1] - var0[1]);
   }

   static List<Route> lire(JsonObject var0) {
      ArrayList var1 = new ArrayList();
      if (var0.has("routes") && var0.get("routes").isJsonArray()) {
         for (JsonElement var3 : var0.getAsJsonArray("routes")) {
            JsonObject var4 = var3.getAsJsonObject();
            ArrayList var5 = new ArrayList();

            for (JsonElement var7 : var4.getAsJsonArray("points")) {
               JsonArray var8 = var7.getAsJsonArray();
               var5.add(new double[]{var8.get(0).getAsDouble(), var8.get(1).getAsDouble()});
            }

            if (var5.size() >= 2) {
               boolean[] var26 = new boolean[var5.size() - 1];
               if (var4.has("troncons_droits")) {
                  for (JsonElement var29 : var4.getAsJsonArray("troncons_droits")) {
                     JsonArray var9 = var29.getAsJsonArray();

                     for (int var10 = var9.get(0).getAsInt(); var10 < var9.get(1).getAsInt() && var10 < var26.length; var10++) {
                        var26[var10] = true;
                     }
                  }
               }

               int var28 = var4.has("largeur_blocs") ? var4.get("largeur_blocs").getAsInt() : 14;
               Route var30 = new Route(
                  var4.has("nom") ? var4.get("nom").getAsString() : "route",
                  var5,
                  var26,
                  Math.max(2, var28 / 2),
                  var4.has("bas_cotes_blocs") ? var4.get("bas_cotes_blocs").getAsInt() : 10,
                  var4.has("talus_blocs") ? var4.get("talus_blocs").getAsInt() : 20,
                  var4.has("rayon_virage_blocs") ? var4.get("rayon_virage_blocs").getAsInt() : 48,
                  var4.has("pente_max") ? var4.get("pente_max").getAsDouble() : 0.125,
                  var4.has("marge_structures_blocs") ? var4.get("marge_structures_blocs").getAsInt() : 64
               );
               CarteIle.LOG
                  .info(
                     "[atheria_ile] route '{}' : {} points, {} blocs d'axe, chaussee {} blocs, bas-cotes {}, talus {}",
                     new Object[]{var30.nom, var5.size(), (int)var30.abs[var30.abs.length - 1], 2 * var30.demiLargeur, var30.basCotes, var30.talus}
                  );
               if (var4.has("ponts")) {
                  for (JsonElement var32 : var4.getAsJsonArray("ponts")) {
                     JsonObject var11 = var32.getAsJsonObject();
                     double var12 = var11.get("x").getAsDouble();
                     double var14 = var11.get("z").getAsDouble();
                     int var16 = 0;
                     double var17 = Double.MAX_VALUE;

                     for (int var19 = 0; var19 < var30.ax.length; var19++) {
                        double var20 = Math.hypot((double)var30.ax[var19] - var12, (double)var30.az[var19] - var14);
                        if (var20 < var17) {
                           var17 = var20;
                           var16 = var19;
                        }
                     }

                     double var33 = var11.has("demi_longueur_blocs") ? var11.get("demi_longueur_blocs").getAsDouble() : 32.0;
                     int var21 = var11.get("y").getAsInt();
                     String var22 = var11.has("nom") ? var11.get("nom").getAsString() : "pont " + (var30.ponts.size() + 1);
                     int var23 = Integer.MAX_VALUE;
                     int var24 = -1;

                     for (int var25 = 0; var25 < var30.ax.length; var25++) {
                        if ((double)Math.abs(var30.abs[var25] - var30.abs[var16]) <= var33) {
                           var30.tablier[var25] = true;
                           var30.yTablier[var25] = var21;
                           var23 = Math.min(var23, var25);
                           var24 = Math.max(var24, var25);
                        }
                     }

                     var30.ponts.add(new Object[]{var22, var16, var33, var21, var23, var24});
                     CarteIle.LOG
                        .info(
                           "[atheria_ile] route '{}' : pont sureleve '{}' a {} blocs de {},{} (axe {},{}), abscisse {}..{}, tablier Y {}",
                           new Object[]{
                              var30.nom,
                              var22,
                              String.format("%.1f", var17),
                              (int)var12,
                              (int)var14,
                              (int)var30.ax[var16],
                              (int)var30.az[var16],
                              (int)var30.abs[var23],
                              (int)var30.abs[var24],
                              var21
                           }
                        );
                  }
               }

               var1.add(var30);
            }
         }

         return var1;
      } else {
         return var1;
      }
   }

   public int proche(int var1, int var2, double[] var3) {
      int var4 = Math.floorDiv(var1, 32) - this.gx0;
      int var5 = Math.floorDiv(var2, 32) - this.gz0;
      if (var4 >= 0 && var5 >= 0 && var4 < this.gn && var5 < this.gm) {
         int[] var6 = this.grille[var5 * this.gn + var4];
         if (var6 == null) {
            return -1;
         } else {
            int var7 = -1;
            double var8 = (double)this.portee * (double)this.portee;

            for (int var13 : var6) {
               double var14 = (double)var1 + 0.5 - (double)this.ax[var13];
               double var16 = (double)var2 + 0.5 - (double)this.az[var13];
               double var18 = var14 * var14 + var16 * var16;
               if (var18 < var8) {
                  var8 = var18;
                  var7 = var13;
               }
            }

            var3[0] = var8;
            return var7;
         }
      } else {
         return -1;
      }
   }

   public double distance(int var1, int var2) {
      double var3 = (double)var1 + 0.5;
      double var5 = (double)var2 + 0.5;
      double var7 = Double.MAX_VALUE;
      int var9 = Math.floorDiv(var1, 32) - this.gx0;
      int var10 = Math.floorDiv(var2, 32) - this.gz0;
      if (var9 >= 0 && var10 >= 0 && var9 < this.gn && var10 < this.gm && this.grille[var10 * this.gn + var9] != null) {
         for (int var14 : this.grille[var10 * this.gn + var9]) {
            double var15 = var3 - (double)this.ax[var14];
            double var17 = var5 - (double)this.az[var14];
            var7 = Math.min(var7, var15 * var15 + var17 * var17);
         }

         if (var7 <= (double)this.portee * (double)this.portee) {
            return Math.sqrt(var7);
         }
      }

      for (int var19 = 0; var19 < this.ax.length; var19++) {
         double var20 = var3 - (double)this.ax[var19];
         double var21 = var5 - (double)this.az[var19];
         var7 = Math.min(var7, var20 * var20 + var21 * var21);
      }

      return Math.sqrt(var7);
   }

   public boolean pres(int var1, int var2) {
      int var3 = Math.floorDiv(var1, 32) - this.gx0;
      int var4 = Math.floorDiv(var2, 32) - this.gz0;
      return var3 >= 0 && var4 >= 0 && var3 < this.gn && var4 < this.gm && this.proche[var4 * this.gn + var3];
   }

   public boolean profilPret() {
      return this.profil != null;
   }

   public int y(int var1, ChunkGenerator var2, LevelHeightAccessor var3, RandomState var4, int var5, Level var6) {
      int[] var7 = this.profil;
      if (var7 == null) {
         var7 = this.calculerProfil(var2, var3, var4, var5, var6);
      }

      return var7[var1];
   }

   public int y(int var1) {
      return this.profil[var1];
   }

   void pontsAuto(CarteIle var1) {
      if (var1.pixelsRiviere != 0) {
         int var2 = this.ax.length;
         ArrayList<double[]> var3 = new ArrayList<>();
         int var4 = 0;

         while (var4 < var2) {
            if (var1.distanceRiviere((int)Math.floor((double)this.ax[var4]), (int)Math.floor((double)this.az[var4])) > 10.0 + (double)this.demiLargeur + 0.5) {
               var4++;
            } else {
               int var5 = var4;

               while (
                  var4 < var2
                     && var1.distanceRiviere((int)Math.floor((double)this.ax[var4]), (int)Math.floor((double)this.az[var4]))
                        <= 10.0 + (double)this.demiLargeur + 0.5
               ) {
                  var4++;
               }

               double var6 = (double)this.abs[var5] - 8.0;
               double var8 = (double)this.abs[var4 - 1] + 8.0;
               if (!var3.isEmpty() && var6 <= ((double[])var3.get(var3.size() - 1))[1]) {
                  ((double[])var3.get(var3.size() - 1))[1] = var8;
               } else {
                  var3.add(new double[]{var6, var8});
               }
            }
         }

         int var17 = 0;
         int var18 = 0;
         StringBuilder var7 = new StringBuilder();

         for (double[] var9 : var3) {
            int var10 = Integer.MAX_VALUE;
            int var11 = -1;

            for (int var12 = 0; var12 < var2; var12++) {
               if ((double)this.abs[var12] >= var9[0] && (double)this.abs[var12] <= var9[1]) {
                  var10 = Math.min(var10, var12);
                  var11 = Math.max(var11, var12);
               }
            }

            if (var11 >= 0) {
               Object[] var20 = null;

               for (Object[] var14 : this.ponts) {
                  if ((Integer)var14[4] <= var11 + 1 && (Integer)var14[5] >= var10 - 1) {
                     var20 = var14;
                     break;
                  }
               }

               if (var20 != null) {
                  int var22 = (Integer)var20[3];
                  int var24 = (Integer)var20[4];
                  int var25 = (Integer)var20[5];

                  for (int var16 = var10; var16 <= var11; var16++) {
                     this.tablier[var16] = true;
                     this.yTablier[var16] = var22;
                  }

                  var20[4] = Math.min(var24, var10);
                  var20[5] = Math.max(var25, var11);
                  var17++;
                  var7.append(
                     String.format(
                        " [%s etendu : %d..%d -> %d..%d]",
                        var20[0],
                        (int)this.abs[var24],
                        (int)this.abs[var25],
                        (int)this.abs[(Integer)var20[4]],
                        (int)this.abs[(Integer)var20[5]]
                     )
                  );
               } else {
                  int var21 = (var10 + var11) / 2;
                  String var23 = String.format("riviere %d,%d", (int)this.ax[var21], (int)this.az[var21]);

                  for (int var15 = var10; var15 <= var11; var15++) {
                     this.tablier[var15] = true;
                     this.yTablier[var15] = Integer.MIN_VALUE;
                  }

                  this.pontsAutoIdx.add(this.ponts.size());
                  this.ponts.add(new Object[]{var23, var21, (this.abs[var11] - this.abs[var10]) / 2.0F, Integer.MIN_VALUE, var10, var11});
                  var18++;
                  var7.append(
                     String.format(
                        " [%s : abscisse %d..%d, %d blocs]", var23, (int)this.abs[var10], (int)this.abs[var11], (int)(this.abs[var11] - this.abs[var10])
                     )
                  );
               }
            }
         }

         this.bilanPontsAuto = String.format(
            "%d traversees de rivieres dessinees : %d ponts configures etendus, %d ponts automatiques%s", var3.size(), var17, var18, var7
         );
         CarteIle.LOG.info("[atheria_ile] route '{}' : {}", this.nom, this.bilanPontsAuto);
      }
   }

   private synchronized int[] calculerProfil(ChunkGenerator var1, LevelHeightAccessor var2, RandomState var3, int var4, Level var5) {
      if (this.profil != null) {
         return this.profil;
      } else {
         long var6 = System.currentTimeMillis();
         int var8 = this.ax.length;
         byte var9 = 8;
         int var10 = (var8 - 1) / var9 + 1;
         double[] var11 = new double[var10];

         for (int var12 = 0; var12 < var10; var12++) {
            int var13 = Math.min(var8 - 1, var12 * var9);
            int var14 = var1.getBaseHeight((int)this.ax[var13], (int)this.az[var13], Types.OCEAN_FLOOR_WG, var2, var3);
            var11[var12] = (double)Math.max(var4 + 2, var14);
         }

         for (int var45 : this.pontsAutoIdx) {
            Object[] var48 = this.ponts.get(var45);
            int var15 = (Integer)var48[4];
            int var16 = (Integer)var48[5];
            int var17 = var4 + 6;

            for (int var18 = Math.max(0, var15 / var9 - 1); var18 <= Math.min(var10 - 1, var16 / var9 + 1); var18++) {
               var17 = Math.max(var17, (int)Math.round(var11[var18]) + 2);
            }

            var48[3] = var17;

            for (int var59 = var15; var59 <= var16; var59++) {
               this.yTablier[var59] = var17;
            }
         }

         double[] var44 = new double[var10];

         for (int var46 = 0; var46 < var10; var46++) {
            double var49 = 0.0;
            int var54 = 0;

            for (int var57 = Math.max(0, var46 - 4); var57 <= Math.min(var10 - 1, var46 + 4); var57++) {
               var49 += var11[var57];
               var54++;
            }

            var44[var46] = var49 / (double)var54;
         }

         int var47 = -1;

         for (int var50 = 0; var50 <= var10; var50++) {
            boolean var52 = var50 < var10 && this.droit[Math.min(var8 - 1, var50 * var9)];
            if (var52 && var47 < 0) {
               var47 = var50;
            }

            if (!var52 && var47 >= 0) {
               double var55 = 0.0;

               for (int var60 = var47; var60 < var50; var60++) {
                  var55 += var44[var60];
               }

               double var61 = (double)Math.round(var55 / (double)(var50 - var47));

               for (int var20 = var47; var20 < var50; var20++) {
                  var44[var20] = var61;
               }

               var47 = -1;
            }
         }

         boolean[] var51 = new boolean[var10];
         double[] var53 = new double[var10];
         int var56 = 0;
         int var58 = 0;
         int var62 = Integer.MAX_VALUE;
         int var19 = Integer.MIN_VALUE;
         int var63 = 0;
         StringBuilder var21 = new StringBuilder();
         LienLostCities var22 = LienLostCities.pour(var5);
         if (var22 != null) {
            int[] var23 = new int[var10];

            for (int var24 = 0; var24 < var10; var24++) {
               int var25 = Math.min(var8 - 1, var24 * var9);
               int var26 = Math.max(0, var25 - 1);
               int var27 = Math.min(var8 - 1, var25 + 1);
               double var28 = (double)(this.ax[var27] - this.ax[var26]);
               double var30 = (double)(this.az[var27] - this.az[var26]);
               double var32 = Math.max(1.0E-6, Math.hypot(var28, var30));
               double var34 = -var30 / var32;
               double var36 = var28 / var32;
               var23[var24] = Integer.MIN_VALUE;

               for (int var41 : new int[]{0, 16, -16, 32, -32, 48, -48}) {
                  int var42 = var22.rue(
                     Math.floorDiv((int)Math.floor((double)this.ax[var25] + var34 * (double)var41), 16),
                     Math.floorDiv((int)Math.floor((double)this.az[var25] + var36 * (double)var41), 16)
                  );
                  if (var42 != Integer.MIN_VALUE) {
                     var23[var24] = var42;
                     break;
                  }
               }
            }

            StringBuilder var67 = new StringBuilder();
            int var69 = 0;

            for (int var72 = 0; var72 < var10; var72++) {
               if (var23[var72] != Integer.MIN_VALUE) {
                  int var77 = var72;
                  int var82 = var23[var72];

                  int var29;
                  for (var29 = var23[var72]; var72 + 1 < var10 && var23[var72 + 1] != Integer.MIN_VALUE; var29 = Math.max(var29, var23[var72])) {
                     var82 = Math.min(var82, var23[++var72]);
                  }

                  int var92 = Math.min(var8 - 1, var77 * var9);
                  int var31 = Math.min(var8 - 1, var72 * var9);
                  var69++;
                  var67.append(
                     String.format(
                        " [%d,%d -> %d,%d : %d releves, rue Y %d..%d]",
                        (int)this.ax[var92],
                        (int)this.az[var92],
                        (int)this.ax[var31],
                        (int)this.az[var31],
                        var72 - var77 + 1,
                        var82,
                        var29
                     )
                  );
               }
            }

            CarteIle.LOG.info("[atheria_ile] route '{}' : {} troncons longent une ville Lost Cities :{}", new Object[]{this.nom, var69, var67});

            for (int var73 = 0; var73 < var10; var73++) {
               int var78 = var23[var73];
               if (var78 == Integer.MIN_VALUE && var73 > 0) {
                  var78 = var23[var73 - 1];
               }

               if (var78 == Integer.MIN_VALUE && var73 + 1 < var10) {
                  var78 = var23[var73 + 1];
               }

               if (var78 != Integer.MIN_VALUE) {
                  if (Math.abs((double)var78 - var44[var73]) > 6.0) {
                     var63++;
                     int var83 = Math.min(var8 - 1, var73 * var9);
                     if (var63 <= 40) {
                        var21.append(String.format(" %d,%d:rue%d/route%d", (int)this.ax[var83], (int)this.az[var83], var78, Math.round(var44[var73])));
                     }
                  } else {
                     var51[var73] = true;
                     var53[var73] = (double)var78;
                     var56++;
                     var62 = Math.min(var62, var78);
                     var19 = Math.max(var19, var78);
                  }
               }
            }
         }

         for (int var64 = 0; var64 < var10; var64++) {
            int var68 = Integer.MIN_VALUE;

            for (int var70 = Math.max(0, (var64 - 1) * var9); var70 <= Math.min(var8 - 1, (var64 + 1) * var9); var70++) {
               if (this.tablier[var70]) {
                  var68 = this.yTablier[var70];
                  break;
               }
            }

            if (var68 != Integer.MIN_VALUE) {
               if (var51[var64] && var53[var64] != (double)var68) {
                  var58++;
               }

               var51[var64] = true;
               var53[var64] = (double)var68;
            }
         }

         for (int var65 = 0; var65 < var10; var65++) {
            if (var51[var65]) {
               var44[var65] = var53[var65];
            }
         }

         double var66 = this.penteMax * (double)var9 * 2.0;
         double[] var71 = new double[var10];

         for (int var74 = 1; var74 < var10; var74++) {
            var71[var74] = this.penteMax
               * Math.max(0.5, (double)(this.abs[Math.min(var8 - 1, var74 * var9)] - this.abs[Math.min(var8 - 1, (var74 - 1) * var9)]));
         }

         for (int var75 = 0; var75 < 200; var75++) {
            boolean var79 = false;

            for (int var84 = 1; var84 < var10; var84++) {
               if (!var51[var84]) {
                  double var88 = Math.max(var44[var84 - 1] - var71[var84], Math.min(var44[var84 - 1] + var71[var84], var44[var84]));
                  if (var88 != var44[var84]) {
                     var44[var84] = var88;
                     var79 = true;
                  }
               }
            }

            for (int var85 = var10 - 2; var85 >= 0; var85--) {
               if (!var51[var85]) {
                  double var89 = Math.max(var44[var85 + 1] - var71[var85 + 1], Math.min(var44[var85 + 1] + var71[var85 + 1], var44[var85]));
                  if (var89 != var44[var85]) {
                     var44[var85] = var89;
                     var79 = true;
                  }
               }
            }

            if (!var79) {
               break;
            }
         }

         int var76 = 0;

         for (int var80 = 1; var80 < var10; var80++) {
            if (Math.abs(var44[var80] - var44[var80 - 1]) > var71[var80] + 1.0E-6) {
               var76++;
            }
         }

         int[] var81 = new int[var8];

         for (int var86 = 0; var86 < var8; var86++) {
            int var90 = Math.min(var10 - 1, var86 / var9);
            int var93 = Math.min(var8 - 1, var90 * var9);
            int var96 = Math.min(var8 - 1, (var90 + 1) * var9);
            double var99 = var96 > var93 ? (double)(this.abs[var86] - this.abs[var93]) / Math.max(1.0E-6, (double)(this.abs[var96] - this.abs[var93])) : 0.0;
            double var103 = var90 + 1 < var10 ? var44[var90] * (1.0 - var99) + var44[var90 + 1] * var99 : var44[var90];
            var81[var86] = this.tablier[var86] ? this.yTablier[var86] : (int)Math.round(var103);
         }

         this.profil = var81;
         int var87 = Integer.MAX_VALUE;
         int var91 = Integer.MIN_VALUE;

         for (int var33 : var81) {
            var87 = Math.min(var87, var33);
            var91 = Math.max(var91, var33);
         }

         CarteIle.LOG
            .info(
               "[atheria_ile] route '{}' : profil en long calcule ({} releves, Y {}..{}, {} ms)",
               new Object[]{this.nom, var10, var87, var91, System.currentTimeMillis() - var6}
            );
         if (var22 == null) {
            CarteIle.LOG.info("[atheria_ile] route '{}' : pas de Lost Cities sur ce monde, aucun releve cale sur des rues", this.nom);
         } else {
            CarteIle.LOG
               .info(
                  "[atheria_ile] route '{}' : {} releves (16 blocs) cales sur des rues Lost Cities{}, {} en conflit avec un pont (pont garde) ; lien {} , {} erreurs",
                  new Object[]{this.nom, var56, var56 > 0 ? " (Y " + var62 + ".." + var19 + ")" : "", var58, var22.quoi(), var22.erreurs}
               );
         }

         if (var63 > 0) {
            CarteIle.LOG
               .info(
                  "[atheria_ile] route '{}' : {} releves pres d'une ville NON cales (rue a plus de {} blocs du profil naturel) :{}",
                  new Object[]{this.nom, var63, 6, var21}
               );
         }

         if (var76 > 0) {
            CarteIle.LOG
               .warn(
                  "[atheria_ile] route '{}' : {} ruptures de pente entre releves imposes incompatibles (plus de {} blocs sur 16)",
                  new Object[]{this.nom, var76, String.format("%.1f", var66)}
               );
         }

         for (Object[] var98 : this.ponts) {
            int var101 = (Integer)var98[4];
            int var102 = (Integer)var98[5];
            CarteIle.LOG
               .info(
                  "[atheria_ile] route '{}' : pont '{}' tablier Y {} de {},{} a {},{} ({} blocs)",
                  new Object[]{
                     this.nom,
                     var98[0],
                     var98[3],
                     (int)this.ax[var101],
                     (int)this.az[var101],
                     (int)this.ax[var102],
                     (int)this.az[var102],
                     (int)(this.abs[var102] - this.abs[var101])
                  }
               );
         }

         return var81;
      }
   }
}

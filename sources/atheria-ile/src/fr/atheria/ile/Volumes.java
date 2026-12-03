package fr.atheria.ile;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.List;

public final class Volumes {
   public final int marge;
   public final int margeDensiteH;
   public final int margeDensiteV;
   static final int MARGE_BAS_EN_PLUS = 4;
   public final String[] noms;
   private final byte[] forme;
   private final double[] ax;
   private final double[] az;
   private final double[] bx;
   private final double[] bz;
   private final double[] demi;
   private final int[] ymin;
   private final int[] ymax;
   private final int[] nom;
   private final int gx0;
   private final int gz0;
   private final int gn;
   private final int gm;
   private final int[][] grille;
   final List<JsonObject> sources = new ArrayList<>();
   public static final String[] POSE_AUTORISEE_DEFAUT = new String[]{"atheria_monde:*", "atheria:*"};
   String[] poseAutorisee = POSE_AUTORISEE_DEFAUT;
   public static final String[] REFUS_PAR_CHUNK_DEFAUT = new String[]{"subsurface:*"};
   String[] refusParChunk = REFUS_PAR_CHUNK_DEFAUT;

   public String[] poseAutorisee() {
      return (String[])this.poseAutorisee.clone();
   }

   boolean autoriseNamespace(String var1) {
      for (String var5 : this.poseAutorisee) {
         if (var5.endsWith(":*") && var5.regionMatches(0, var1, 0, var1.length()) && var5.length() == var1.length() + 2) {
            return true;
         }
      }

      return false;
   }

   boolean autorise(String var1, String var2) {
      for (String var6 : this.poseAutorisee) {
         int var7 = var6.indexOf(58);
         if (var7 == var1.length() && var6.startsWith(var1)) {
            if (var6.endsWith(":*") && var6.length() == var1.length() + 2) {
               return true;
            }

            if (var6.length() == var1.length() + 1 + var2.length() && var6.endsWith(var2)) {
               return true;
            }
         }
      }

      return false;
   }

   private Volumes(int var1, List<String> var2, List<double[]> var3, List<int[]> var4, List<Byte> var5) {
      this.marge = var1;
      this.margeDensiteH = var1 + 4;
      this.margeDensiteV = var1 + 8;
      this.noms = var2.toArray(new String[0]);
      int var6 = var3.size();
      this.forme = new byte[var6];
      this.ax = new double[var6];
      this.az = new double[var6];
      this.bx = new double[var6];
      this.bz = new double[var6];
      this.demi = new double[var6];
      this.ymin = new int[var6];
      this.ymax = new int[var6];
      this.nom = new int[var6];
      double var7 = Double.MAX_VALUE;
      double var9 = Double.MAX_VALUE;
      double var11 = -Double.MAX_VALUE;
      double var13 = -Double.MAX_VALUE;

      for (int var15 = 0; var15 < var6; var15++) {
         double[] var16 = (double[])var3.get(var15);
         this.forme[var15] = (Byte)var5.get(var15);
         this.ax[var15] = var16[0];
         this.az[var15] = var16[1];
         this.bx[var15] = var16[2];
         this.bz[var15] = var16[3];
         this.demi[var15] = var16[4];
         this.ymin[var15] = ((int[])var4.get(var15))[0];
         this.ymax[var15] = ((int[])var4.get(var15))[1];
         this.nom[var15] = ((int[])var4.get(var15))[2];
         double var17 = this.demi[var15] + (double)this.margeDensiteH + 1.0;
         var7 = Math.min(var7, Math.min(this.ax[var15], this.bx[var15]) - var17);
         var11 = Math.max(var11, Math.max(this.ax[var15], this.bx[var15]) + var17);
         var9 = Math.min(var9, Math.min(this.az[var15], this.bz[var15]) - var17);
         var13 = Math.max(var13, Math.max(this.az[var15], this.bz[var15]) + var17);
      }

      if (var6 == 0) {
         this.gx0 = this.gz0 = 0;
         this.gn = this.gm = 0;
         this.grille = new int[0][];
      } else {
         this.gx0 = (int)Math.floor(var7 / 16.0);
         this.gz0 = (int)Math.floor(var9 / 16.0);
         this.gn = (int)Math.floor(var11 / 16.0) - this.gx0 + 1;
         this.gm = (int)Math.floor(var13 / 16.0) - this.gz0 + 1;
         ArrayList var26 = new ArrayList(this.gn * this.gm);

         for (int var27 = 0; var27 < this.gn * this.gm; var27++) {
            var26.add(null);
         }

         for (int var28 = 0; var28 < var6; var28++) {
            double var30 = this.demi[var28] + (double)this.margeDensiteH + 1.0;
            int var19 = (int)Math.floor((Math.min(this.ax[var28], this.bx[var28]) - var30) / 16.0) - this.gx0;
            int var20 = (int)Math.floor((Math.max(this.ax[var28], this.bx[var28]) + var30) / 16.0) - this.gx0;
            int var21 = (int)Math.floor((Math.min(this.az[var28], this.bz[var28]) - var30) / 16.0) - this.gz0;
            int var22 = (int)Math.floor((Math.max(this.az[var28], this.bz[var28]) + var30) / 16.0) - this.gz0;

            for (int var23 = var21; var23 <= var22; var23++) {
               for (int var24 = var19; var24 <= var20; var24++) {
                  if (!(this.distanceChunk(var28, var24 + this.gx0, var23 + this.gz0) > (double)this.margeDensiteH)) {
                     int var25 = var23 * this.gn + var24;
                     if (var26.get(var25) == null) {
                        var26.set(var25, new ArrayList());
                     }

                     ((List)var26.get(var25)).add(var28);
                  }
               }
            }
         }

         this.grille = new int[this.gn * this.gm][];

         for (int var29 = 0; var29 < this.gn * this.gm; var29++) {
            if (var26.get(var29) != null) {
               this.grille[var29] = ((List<Integer>)var26.get(var29)).stream().mapToInt(Integer::intValue).toArray();
            }
         }
      }
   }

   public boolean vide() {
      return this.grille.length == 0;
   }

   private double distance(int var1, double var2, double var4) {
      if (this.forme[var1] == 0) {
         double var18 = Math.max(Math.max(this.ax[var1] - var2, 0.0), var2 - this.bx[var1]);
         double var19 = Math.max(Math.max(this.az[var1] - var4, 0.0), var4 - this.bz[var1]);
         return Math.sqrt(var18 * var18 + var19 * var19);
      } else {
         double var6 = this.bx[var1] - this.ax[var1];
         double var8 = this.bz[var1] - this.az[var1];
         double var10 = var6 * var6 + var8 * var8;
         double var12 = var10 == 0.0 ? 0.0 : Math.max(0.0, Math.min(1.0, ((var2 - this.ax[var1]) * var6 + (var4 - this.az[var1]) * var8) / var10));
         double var14 = this.ax[var1] + var12 * var6 - var2;
         double var16 = this.az[var1] + var12 * var8 - var4;
         return Math.max(0.0, Math.sqrt(var14 * var14 + var16 * var16) - this.demi[var1]);
      }
   }

   private double distanceChunk(int var1, int var2, int var3) {
      double var4 = Double.MAX_VALUE;

      for (byte var6 = 0; var6 <= 15; var6 += 15) {
         for (int var7 = 0; var7 <= 15; var7++) {
            var4 = Math.min(var4, this.distance(var1, (double)(var2 * 16 + var7) + 0.5, (double)(var3 * 16 + var6) + 0.5));
            var4 = Math.min(var4, this.distance(var1, (double)(var2 * 16 + var6) + 0.5, (double)(var3 * 16 + var7) + 0.5));
         }
      }

      double var11 = this.forme[var1] == 0 ? (this.ax[var1] + this.bx[var1]) / 2.0 : this.ax[var1];
      double var8 = this.forme[var1] == 0 ? (this.az[var1] + this.bz[var1]) / 2.0 : this.az[var1];
      if (var11 >= (double)(var2 * 16) && var11 < (double)(var2 * 16 + 16) && var8 >= (double)(var3 * 16) && var8 < (double)(var3 * 16 + 16)) {
         var4 = 0.0;
      }

      return var4;
   }

   private int trouver(int var1, int var2, int var3, int var4, int var5) {
      int var6 = (var1 >> 4) - this.gx0;
      int var7 = (var3 >> 4) - this.gz0;
      if (var6 >= 0 && var7 >= 0 && var6 < this.gn && var7 < this.gm) {
         int[] var8 = this.grille[var7 * this.gn + var6];
         if (var8 == null) {
            return -1;
         } else {
            double var9 = (double)var1 + 0.5;
            double var11 = (double)var3 + 0.5;

            for (int var16 : var8) {
               if (var2 >= this.ymin[var16] - var5 - (var5 > 0 ? 4 : 0) && var2 <= this.ymax[var16] + var5 && this.distance(var16, var9, var11) <= (double)var4
                  )
                {
                  return var16;
               }
            }

            return -1;
         }
      } else {
         return -1;
      }
   }

   public boolean reserve(int var1, int var2, int var3) {
      return this.trouver(var1, var2, var3, this.marge, this.marge) >= 0;
   }

   public boolean densite(int var1, int var2, int var3) {
      return this.trouver(var1, var2, var3, this.margeDensiteH, this.margeDensiteV) >= 0;
   }

   public String nomA(int var1, int var2, int var3) {
      int var4 = this.trouver(var1, var2, var3, 0, 0);
      return var4 < 0 ? null : this.noms[this.nom[var4]];
   }

   public boolean chunkTouche(int var1, int var2) {
      int var3 = var1 - this.gx0;
      int var4 = var2 - this.gz0;
      if (var3 >= 0 && var4 >= 0 && var3 < this.gn && var4 < this.gm) {
         int[] var5 = this.grille[var4 * this.gn + var3];
         if (var5 == null) {
            return false;
         } else {
            for (int var9 : var5) {
               if (this.distanceChunk(var9, var1, var2) <= (double)this.marge) {
                  return true;
               }
            }

            return false;
         }
      } else {
         return false;
      }
   }

   public String boiteTouche(int var1, int var2, int var3, int var4, int var5, int var6) {
      for (int var7 = 0; var7 < this.forme.length; var7++) {
         if (var5 >= this.ymin[var7] - this.marge - 4
            && var2 <= this.ymax[var7] + this.marge
            && !(this.distanceRect(var7, (double)var1, (double)var3, (double)(var4 + 1), (double)(var6 + 1)) > (double)this.marge)) {
            return this.noms[this.nom[var7]];
         }
      }

      return null;
   }

   private double distanceRect(int var1, double var2, double var4, double var6, double var8) {
      if (this.forme[var1] == 0) {
         double var10 = Math.max(0.0, Math.max(this.ax[var1] - var6, var2 - this.bx[var1]));
         double var12 = Math.max(0.0, Math.max(this.az[var1] - var8, var4 - this.bz[var1]));
         return Math.hypot(var10, var12);
      } else {
         return Math.max(
            0.0, StructuresRoute.segmentRectangle(this.ax[var1], this.az[var1], this.bx[var1], this.bz[var1], var2, var4, var6, var8) - this.demi[var1]
         );
      }
   }

   public boolean refuseParChunk(String var1, String var2) {
      for (String var6 : this.refusParChunk) {
         int var7 = var6.indexOf(58);
         if (var7 == var1.length() && var6.startsWith(var1)) {
            if (var6.endsWith(":*") && var6.length() == var1.length() + 2) {
               return true;
            }

            if (var6.length() == var1.length() + 1 + var2.length() && var6.endsWith(var2)) {
               return true;
            }
         }
      }

      return false;
   }

   int elements() {
      return this.forme.length;
   }

   int yMin(int var1) {
      return this.ymin[var1];
   }

   int yMax(int var1) {
      return this.ymax[var1];
   }

   int nomElement(int var1) {
      return this.nom[var1];
   }

   boolean dansEmprise(int var1, int var2, int var3) {
      return this.distance(var1, (double)var2 + 0.5, (double)var3 + 0.5) <= 0.0;
   }

   double[] boite(int var1) {
      double var2 = this.demi[var1];
      return new double[]{
         Math.min(this.ax[var1], this.bx[var1]) - var2,
         Math.min(this.az[var1], this.bz[var1]) - var2,
         Math.max(this.ax[var1], this.bx[var1]) + var2,
         Math.max(this.az[var1], this.bz[var1]) + var2
      };
   }

   static Volumes lire(JsonObject var0) {
      ArrayList var1 = new ArrayList();
      ArrayList var2 = new ArrayList();
      ArrayList var3 = new ArrayList();
      ArrayList var4 = new ArrayList();
      int var5 = 8;
      ArrayList var6 = new ArrayList();
      String[] var7 = POSE_AUTORISEE_DEFAUT;
      String[] var8 = REFUS_PAR_CHUNK_DEFAUT;
      if (var0.has("volumes_souterrains") && var0.get("volumes_souterrains").isJsonObject()) {
         JsonObject var9 = var0.getAsJsonObject("volumes_souterrains");
         if (var9.has("marge_blocs")) {
            var5 = Math.max(0, var9.get("marge_blocs").getAsInt());
         }

         if (var9.has("refus_par_chunk") && var9.get("refus_par_chunk").isJsonArray()) {
            ArrayList<String> var10 = new ArrayList<>();

            for (JsonElement var12 : var9.getAsJsonArray("refus_par_chunk")) {
               String var13 = var12.getAsString().trim();
               if (var13.indexOf(58) > 0) {
                  var10.add(var13);
               }
            }

            var8 = var10.toArray(new String[0]);
         }

         if (var9.has("pose_autorisee") && var9.get("pose_autorisee").isJsonArray()) {
            ArrayList<String> var27 = new ArrayList<>();

            for (JsonElement var31 : var9.getAsJsonArray("pose_autorisee")) {
               String var33 = var31.getAsString().trim();
               if (var33.indexOf(58) > 0) {
                  var27.add(var33);
               }
            }

            var7 = var27.toArray(new String[0]);
         }

         if (var9.has("elements")) {
            for (JsonElement var30 : var9.getAsJsonArray("elements")) {
               JsonObject var32 = var30.getAsJsonObject();
               var6.add(var32);
               String var34 = var32.has("nom") ? var32.get("nom").getAsString() : "volume " + (var1.size() + 1);
               int var14 = var1.size();
               var1.add(var34);
               int var15 = var32.get("y_min").getAsInt();
               int var16 = var32.get("y_max").isJsonPrimitive() && var32.get("y_max").getAsJsonPrimitive().isString() ? 512 : var32.get("y_max").getAsInt();
               String var17 = var32.has("forme") ? var32.get("forme").getAsString() : "boite";
               if (var17.equals("couloir")) {
                  JsonArray var35 = var32.getAsJsonArray("points");
                  double var19 = (var32.has("largeur_blocs") ? var32.get("largeur_blocs").getAsDouble() : 9.0) / 2.0;

                  for (int var21 = 0; var21 + 1 < var35.size(); var21++) {
                     JsonArray var36 = var35.get(var21).getAsJsonArray();
                     JsonArray var23 = var35.get(var21 + 1).getAsJsonArray();
                     var2.add(
                        new double[]{var36.get(0).getAsDouble(), var36.get(1).getAsDouble(), var23.get(0).getAsDouble(), var23.get(1).getAsDouble(), var19}
                     );
                     var3.add(new int[]{var15, var16, var14});
                     var4.add((byte)1);
                  }
               } else {
                  double var18 = var32.get("x1").getAsDouble();
                  double var20 = var32.get("z1").getAsDouble();
                  double var22 = var32.get("x2").getAsDouble();
                  double var24 = var32.get("z2").getAsDouble();
                  var2.add(new double[]{Math.min(var18, var22), Math.min(var20, var24), Math.max(var18, var22), Math.max(var20, var24), 0.0});
                  var3.add(new int[]{var15, var16, var14});
                  var4.add((byte)0);
               }

               CarteIle.LOG.info("[atheria_ile] volume souterrain '{}' : {} , Y {} a {}", new Object[]{var34, var17, var15, var16 >= 512 ? "surface" : var16});
            }
         }
      }

      Volumes var26 = new Volumes(var5, var1, var2, var3, var4);
      var26.sources.addAll(var6);
      var26.poseAutorisee = var7;
      var26.refusParChunk = var8;
      if (!var2.isEmpty()) {
         CarteIle.LOG.info("[atheria_ile] pose autorisee dans les volumes pendant la generation : {}", String.join(", ", var7));
      }

      return var26;
   }
}

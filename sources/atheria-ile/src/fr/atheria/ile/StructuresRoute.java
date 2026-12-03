package fr.atheria.ile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Map;
import java.util.Map.Entry;
import java.util.concurrent.ConcurrentHashMap;

public final class StructuresRoute {
   private static final Map<String, String> NOTES = new ConcurrentHashMap<>();
   private static final Map<String, String> GARDEES = new ConcurrentHashMap<>();
   public static final int PROFONDEUR_MIN = 12;

   private StructuresRoute() {
   }

   public static int[] axeProche(CarteIle var0, int var1, int var2, int var3, int var4) {
      double var5 = Double.MAX_VALUE;
      int var7 = var1;
      int var8 = var2;

      for (Route var10 : var0.routes) {
         for (int var11 = 0; var11 < var10.ax.length; var11++) {
            double var12 = pointRectStatic(
               (double)var10.ax[var11], (double)var10.az[var11], (double)var1 + 0.5, (double)var2 + 0.5, (double)var3 + 0.5, (double)var4 + 0.5
            );
            if (var12 < var5) {
               var5 = var12;
               var7 = (int)Math.floor((double)var10.ax[var11]);
               var8 = (int)Math.floor((double)var10.az[var11]);
            }
         }
      }

      return new int[]{var7, var8};
   }

   private static double pointRectStatic(double var0, double var2, double var4, double var6, double var8, double var10) {
      double var12 = Math.max(Math.max(var4 - var0, 0.0), var0 - var8);
      double var14 = Math.max(Math.max(var6 - var2, 0.0), var2 - var10);
      return Math.hypot(var12, var14);
   }

   public static void noterGardee(String var0, int var1, int var2, int var3, int var4, int var5, int var6, int var7, int var8, String var9, int var10) {
      GARDEES.putIfAbsent(
         var0 + " @" + var1 + "," + var2,
         String.format(
            Locale.ROOT,
            "%s : depart chunk %d,%d, boite %d,%d,%d -> %d,%d,%d : gardee, souterraine (%s, haut Y %d, sol Y %d)",
            var0,
            var1,
            var2,
            var3,
            var4,
            var5,
            var6,
            var7,
            var8,
            var9,
            var7,
            var10
         )
      );
   }

   public static String conflit(CarteIle var0, int var1, int var2, int var3, int var4) {
      boolean var5 = false;

      for (int var6 = Math.floorDiv(var2, 16); var6 <= Math.floorDiv(var4, 16) && !var5; var6++) {
         for (int var7 = Math.floorDiv(var1, 16); var7 <= Math.floorDiv(var3, 16); var7++) {
            if (var0.chunkExclu(var7, var6)) {
               var5 = true;
               break;
            }
         }
      }

      if (!var5) {
         return null;
      } else {
         for (Lot var12 : var0.lots) {
            if (var1 < var12.x2 + var12.marge && var3 >= var12.x1 - var12.marge && var2 < var12.z2 + var12.marge && var4 >= var12.z1 - var12.marge) {
               return "lot '" + var12.nom + "'";
            }
         }

         for (Route var13 : var0.routes) {
            double var8 = distanceRoute(var13, (double)var1 + 0.5, (double)var2 + 0.5, (double)var3 + 0.5, (double)var4 + 0.5);
            if (var8 < (double)var0.margeRoute) {
               return String.format(Locale.ROOT, "route %s a %.1f blocs de l'axe", var13.nom, var8);
            }
         }

         return null;
      }
   }

   static double distanceRoute(Route var0, double var1, double var3, double var5, double var7) {
      double var9 = Double.MAX_VALUE;

      for (int var11 = 0; var11 + 1 < var0.ax.length; var11++) {
         double var12 = (double)var0.ax[var11];
         double var14 = (double)var0.az[var11];
         double var16 = (double)var0.ax[var11 + 1];
         double var18 = (double)var0.az[var11 + 1];
         if (!(Math.min(var12, var16) > var5 + var9)
            && !(Math.max(var12, var16) < var1 - var9)
            && !(Math.min(var14, var18) > var7 + var9)
            && !(Math.max(var14, var18) < var3 - var9)) {
            var9 = Math.min(var9, segmentRectangle(var12, var14, var16, var18, var1, var3, var5, var7));
            if (var9 == 0.0) {
               return 0.0;
            }
         }
      }

      return var9;
   }

   static double segmentRectangle(double var0, double var2, double var4, double var6, double var8, double var10, double var12, double var14) {
      if (dedans(var0, var2, var8, var10, var12, var14) || dedans(var4, var6, var8, var10, var12, var14)) {
         return 0.0;
      } else if (!coupe(var0, var2, var4, var6, var8, var10, var12, var10)
         && !coupe(var0, var2, var4, var6, var12, var10, var12, var14)
         && !coupe(var0, var2, var4, var6, var12, var14, var8, var14)
         && !coupe(var0, var2, var4, var6, var8, var14, var8, var10)) {
         double var16 = Math.min(pointRect(var0, var2, var8, var10, var12, var14), pointRect(var4, var6, var8, var10, var12, var14));
         var16 = Math.min(var16, pointSegment(var8, var10, var0, var2, var4, var6));
         var16 = Math.min(var16, pointSegment(var12, var10, var0, var2, var4, var6));
         var16 = Math.min(var16, pointSegment(var8, var14, var0, var2, var4, var6));
         return Math.min(var16, pointSegment(var12, var14, var0, var2, var4, var6));
      } else {
         return 0.0;
      }
   }

   private static boolean dedans(double var0, double var2, double var4, double var6, double var8, double var10) {
      return var0 >= var4 && var0 <= var8 && var2 >= var6 && var2 <= var10;
   }

   private static double pointRect(double var0, double var2, double var4, double var6, double var8, double var10) {
      double var12 = Math.max(Math.max(var4 - var0, 0.0), var0 - var8);
      double var14 = Math.max(Math.max(var6 - var2, 0.0), var2 - var10);
      return Math.hypot(var12, var14);
   }

   private static double pointSegment(double var0, double var2, double var4, double var6, double var8, double var10) {
      double var12 = var8 - var4;
      double var14 = var10 - var6;
      double var16 = var12 * var12 + var14 * var14;
      double var18 = var16 == 0.0 ? 0.0 : Math.max(0.0, Math.min(1.0, ((var0 - var4) * var12 + (var2 - var6) * var14) / var16));
      return Math.hypot(var4 + var18 * var12 - var0, var6 + var18 * var14 - var2);
   }

   private static double vect(double var0, double var2, double var4, double var6, double var8, double var10) {
      return (var4 - var0) * (var10 - var2) - (var6 - var2) * (var8 - var0);
   }

   private static boolean coupe(double var0, double var2, double var4, double var6, double var8, double var10, double var12, double var14) {
      double var16 = vect(var8, var10, var12, var14, var0, var2);
      double var18 = vect(var8, var10, var12, var14, var4, var6);
      double var20 = vect(var0, var2, var4, var6, var8, var10);
      double var22 = vect(var0, var2, var4, var6, var12, var14);
      return var16 > 0.0 != var18 > 0.0 && var20 > 0.0 != var22 > 0.0;
   }

   public static void noter(String var0, int var1, int var2, int var3, int var4, int var5, int var6, int var7, int var8, String var9) {
      NOTES.putIfAbsent(
         var0 + " @" + var1 + "," + var2,
         String.format(
            Locale.ROOT, "%s : depart chunk %d,%d, boite %d,%d,%d -> %d,%d,%d : REFUSEE (%s)", var0, var1, var2, var3, var4, var5, var6, var7, var8, var9
         )
      );
      CarteIle.LOG.info("[atheria_ile] structure refusee {} chunk {},{} : {}", new Object[]{var0, var1, var2, var9});
   }

   static void ecrire(CarteIle var0) {
      int var1 = ValidationRoutes.troncon();
      int var2 = ValidationRoutes.troncons();
      if (var1 > 0) {
         try {
            Path var3 = var0.dossier.resolve("rendus");
            Files.createDirectories(var3);
            StringBuilder var4 = new StringBuilder();

            for (Entry var6 : NOTES.entrySet()) {
               var4.append("R\t").append((String)var6.getKey()).append('\t').append((String)var6.getValue()).append('\n');
            }

            for (Entry var17 : GARDEES.entrySet()) {
               var4.append("G\t").append((String)var17.getKey()).append('\t').append((String)var17.getValue()).append('\n');
            }

            Files.writeString(var3.resolve("structures-t" + var1 + ".tsv"), var4.toString());
            if (var1 < var2) {
               CarteIle.LOG.info("[atheria_ile] structures du troncon {} sauvees : {} refusee(s)", var1, NOTES.size());
               return;
            }

            for (int var14 = 1; var14 < var2; var14++) {
               Path var18 = var3.resolve("structures-t" + var14 + ".tsv");
               if (Files.exists(var18)) {
                  for (String var8 : Files.readAllLines(var18)) {
                     String[] var9 = var8.split("\t", 3);
                     if (var9.length >= 3) {
                        (var9[0].equals("R") ? NOTES : GARDEES).putIfAbsent(var9[1], var9[2]);
                     }
                  }
               }
            }
         } catch (Exception var10) {
            CarteIle.LOG.warn("[atheria_ile] structures par troncon : {}", var10.toString());
         }
      }

      ArrayList<String> var11 = new ArrayList<>(NOTES.values());
      var11.sort(null);
      StringBuilder var12 = new StringBuilder("STRUCTURES REFUSEES PRES DES ROUTES ET DANS LES LOTS (chunks generes pendant cette session)\n");
      var12.append("regle : boite de la structure a moins de ")
         .append(var0.margeRoute)
         .append(" blocs de l'axe d'une route (chaussee + bas-cotes), ou dans un lot et sa marge -> refusee\n");
      var12.append(var11.size()).append(" structure(s) refusee(s)\n");

      for (String var19 : var11) {
         var12.append("   ").append(var19).append('\n');
      }

      ArrayList<String> var16 = new ArrayList<>(GARDEES.values());
      var16.sort(null);
      var12.append('\n')
         .append(var16.size())
         .append(" structure(s) souterraine(s) gardee(s) sous le couloir (haut de la boite a ")
         .append(12)
         .append(" blocs ou plus sous le sol)\n");

      for (String var21 : var16) {
         var12.append("   ").append(var21).append('\n');
      }

      Tests.ecrireRapport(var0, "rapport-structures-route.txt", var12.toString());
      CarteIle.LOG.info("[atheria_ile] rapport-structures-route.txt ecrit : {} structure(s) refusee(s)", var11.size());
   }
}

package fr.atheria.ile.api;

import fr.atheria.ile.CarteIle;
import fr.atheria.ile.Lot;
import fr.atheria.ile.PoseVolumes;

public final class IleApi {
   private IleApi() {
   }

   public static boolean carteChargee() {
      return CarteIle.active() != null;
   }

   public static boolean estChunkExclu(int var0, int var1) {
      CarteIle var2 = CarteIle.active();
      return var2 != null && var2.chunkExclu(var0, var1);
   }

   public static double distanceRoute(int var0, int var1) {
      CarteIle var2 = CarteIle.active();
      if (var2 == null) {
         return Double.POSITIVE_INFINITY;
      } else {
         double var3 = Double.POSITIVE_INFINITY;
         int var5 = 0;

         for (int var6 = var2.routes.size(); var5 < var6; var5++) {
            var3 = Math.min(var3, var2.routes.get(var5).distance(var0, var1));
         }

         return var3;
      }
   }

   public static String volumeA(int var0, int var1, int var2) {
      CarteIle var3 = CarteIle.active();
      return var3 == null ? null : var3.volumes.nomA(var0, var1, var2);
   }

   public static boolean dansReserveSouterraine(int var0, int var1, int var2) {
      CarteIle var3 = CarteIle.active();
      return var3 != null && var3.volumes.reserve(var0, var1, var2);
   }

   public static void poserDansVolume(Runnable var0) {
      PoseVolumes.entrer();

      try {
         var0.run();
      } finally {
         PoseVolumes.sortir();
      }
   }

   public static String lotA(int var0, int var1) {
      CarteIle var2 = CarteIle.active();
      if (var2 == null) {
         return null;
      } else {
         int var3 = 0;

         for (int var4 = var2.lots.size(); var3 < var4; var3++) {
            Lot var5 = var2.lots.get(var3);
            if (var5.contient(var0, var1)) {
               return var5.nom;
            }
         }

         return null;
      }
   }
}

package fr.atheria.ile;

import net.minecraft.resources.ResourceLocation;

public final class PoseVolumes {
   private static final ThreadLocal<int[]> PROFONDEUR = ThreadLocal.withInitial(() -> new int[1]);

   private PoseVolumes() {
   }

   public static boolean levee() {
      return PROFONDEUR.get()[0] > 0;
   }

   public static void entrer() {
      PROFONDEUR.get()[0]++;
   }

   public static void sortir() {
      int[] var0 = PROFONDEUR.get();
      if (var0[0] > 0) {
         var0[0]--;
      }
   }

   public static boolean autorise(ResourceLocation var0) {
      CarteIle var1 = CarteIle.active();
      return var0 != null && var1 != null && var1.volumes.autorise(var0.getNamespace(), var0.getPath());
   }

   public static boolean autoriseNamespace(String var0) {
      CarteIle var1 = CarteIle.active();
      return var1 != null && var1.volumes.autoriseNamespace(var0);
   }
}

package fr.atheria.ile.mixin;

import fr.atheria.ile.CarteIle;
import fr.atheria.ile.Lot;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.concurrent.atomic.AtomicInteger;
import mcjty.lostcities.worldgen.LostCityTerrainFeature;
import mcjty.lostcities.worldgen.lost.regassets.data.ScatteredSettings;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(
   targets = {"mcjty.lostcities.worldgen.gen.Scattered"},
   remap = false
)
public abstract class LotsScatteredMixin {
   private static final AtomicInteger atheria$refus = new AtomicInteger();
   private static volatile Method[] atheria$m;
   private static volatile Object atheria$invalide;

   @Inject(
      method = {"calculatePlan"},
      at = {@At("RETURN")},
      cancellable = true,
      remap = false
   )
   private static void atheria$sansLot(LostCityTerrainFeature var0, ScatteredSettings var1, int var2, int var3, CallbackInfoReturnable<Object> var4) {
      Object var5 = var4.getReturnValue();
      CarteIle var6 = CarteIle.active();
      if (var5 != null && var6 != null && !var6.lots.isEmpty()) {
         try {
            Method[] var7 = atheria$m;
            if (var7 == null) {
               Class var8 = var5.getClass();
               var7 = new Method[]{
                  var8.getDeclaredMethod("valid"),
                  var8.getDeclaredMethod("tlChunkX"),
                  var8.getDeclaredMethod("tlChunkZ"),
                  var8.getDeclaredMethod("width"),
                  var8.getDeclaredMethod("depth")
               };

               for (Method var12 : var7) {
                  var12.setAccessible(true);
               }

               Field var17 = var8.getDeclaredField("INVALID");
               var17.setAccessible(true);
               atheria$invalide = var17.get(null);
               atheria$m = var7;
            }

            if (!(Boolean)var7[0].invoke(var5)) {
               return;
            }

            int var16 = (Integer)var7[1].invoke(var5);
            int var18 = (Integer)var7[2].invoke(var5);
            int var19 = var16 + Math.max(1, (Integer)var7[3].invoke(var5)) - 1;
            int var20 = var18 + Math.max(1, (Integer)var7[4].invoke(var5)) - 1;

            for (Lot var13 : var6.lots) {
               if (var19 >= var13.cx0() && var16 <= var13.cx1() && var20 >= var13.cz0() && var18 <= var13.cz1()) {
                  var4.setReturnValue(atheria$invalide);
                  int var14 = atheria$refus.incrementAndGet();
                  if (var14 <= 20 || var14 % 100 == 0) {
                     CarteIle.LOG
                        .info(
                           "[atheria_ile] batiment isole Lost Cities refuse (lot '{}', chunks {},{}..{},{}) : {} refus",
                           new Object[]{var13.nom, var16, var18, var19, var20, var14}
                        );
                  }

                  return;
               }
            }
         } catch (Exception var15) {
            CarteIle.LOG.error("[atheria_ile] LotsScatteredMixin : {}", var15.toString());
         }
      }
   }
}

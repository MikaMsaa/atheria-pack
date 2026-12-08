package fr.atheria.ile;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import net.minecraft.world.level.Level;

final class LienLostCities {
   private final Object info;
   private final Method chunkInfo;
   private final Method estVille;
   private final Method niveauVille;
   private final Method hauteurReelle;
   int erreurs;

   private LienLostCities(Object var1, Method var2, Method var3, Method var4, Method var5) {
      this.info = var1;
      this.chunkInfo = var2;
      this.estVille = var3;
      this.niveauVille = var4;
      this.hauteurReelle = var5;
   }

   static LienLostCities pour(Level var0) {
      if (var0 == null) {
         return null;
      } else {
         try {
            ClassLoader var1 = LienLostCities.class.getClassLoader();
            Class var2 = Class.forName("mcjty.lostcities.LostCities", true, var1);
            Object var3 = var2.getField("lostCitiesImp").get(null);
            Class var4 = Class.forName("mcjty.lostcities.api.ILostCities", false, var1);
            Object var5 = var4.getMethod("getLostInfo", Level.class).invoke(var3, var0);
            if (var5 == null) {
               CarteIle.LOG.info("[atheria_ile] Lost Cities present mais ne gere pas ce monde : profil de route sans rues");
               return null;
            } else {
               Class var6 = Class.forName("mcjty.lostcities.api.ILostCityInformation", false, var1);
               Class var7 = Class.forName("mcjty.lostcities.api.ILostChunkInfo", false, var1);
               return new LienLostCities(
                  var5,
                  var6.getMethod("getChunkInfo", int.class, int.class),
                  var7.getMethod("isCity"),
                  var7.getMethod("getCityLevel"),
                  var6.getMethod("getRealHeight", int.class)
               );
            }
         } catch (ClassNotFoundException var8) {
            return null;
         } catch (Throwable var9) {
            CarteIle.LOG.warn("[atheria_ile] lien Lost Cities impossible ({}) : profil de route sans rues", var9.toString());
            return null;
         }
      }
   }

   int rue(int var1, int var2) {
      try {
         Object var3 = this.chunkInfo.invoke(this.info, var1, var2);
         return var3 != null && (Boolean)this.estVille.invoke(var3)
            ? (Integer)this.hauteurReelle.invoke(this.info, (Integer)this.niveauVille.invoke(var3))
            : Integer.MIN_VALUE;
      } catch (Throwable var6) {
         this.erreurs++;
         if (this.erreurs <= 3) {
            Throwable var10000;
            label26: {
               if (var6 instanceof InvocationTargetException var5 && var5.getCause() != null) {
                  var10000 = var5.getCause();
                  break label26;
               }

               var10000 = var6;
            }

            Throwable var4 = var10000;
            CarteIle.LOG.warn("[atheria_ile] Lost Cities getChunkInfo({}, {}) a echoue : {}", new Object[]{var1, var2, var4.toString()});
         }

         return Integer.MIN_VALUE;
      }
   }

   String quoi() {
      return this.info.getClass().getName();
   }
}

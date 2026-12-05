package fr.atheria.ile;

import java.util.Set;
import net.minecraft.core.Holder;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.MultiNoiseBiomeSource;
import net.minecraft.world.level.biome.Climate.ParameterList;

public final class IleSources {
   public static final Object AUCUNE = new Object();
   public static volatile TableBiomes derniere;

   private IleSources() {
   }

   public static Object construire(MultiNoiseBiomeSource var0, CarteIle var1, ParameterList<Holder<Biome>> var2) {
      Set<Holder<Biome>> var3 = var0.possibleBiomes();
      boolean var4 = false;
      boolean var5 = false;

      for (Holder<Biome> var7 : var3) {
         ResourceLocation var8 = var7.unwrapKey().<ResourceLocation>map(ResourceKey::location).orElse(null);
         if (var8 != null) {
            if (var8.toString().equals("minecraft:plains")) {
               var4 = true;
            }

            if (var8.toString().equals("minecraft:nether_wastes")) {
               var5 = true;
            }
         }
      }

      if (var4 && !var5) {
         TableBiomes var9 = new TableBiomes(var1, var3, var2);
         derniere = var9;
         CarteIle.LOG.info("[atheria_ile] biomes de l'ile actifs sur une source de {} biomes ({} avertissements)", var3.size(), var9.avertissements.size());
         return var9;
      } else {
         return AUCUNE;
      }
   }
}

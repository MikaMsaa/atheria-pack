package fr.atheria.ile.mixin;

import com.llamalad7.mixinextras.injector.wrapmethod.WrapMethod;
import com.llamalad7.mixinextras.injector.wrapoperation.Operation;
import fr.atheria.ile.CarteIle;
import fr.atheria.ile.IleSources;
import fr.atheria.ile.TableBiomes;
import net.minecraft.core.Holder;
import net.minecraft.core.QuartPos;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.biome.MultiNoiseBiomeSource;
import net.minecraft.world.level.biome.Climate.ParameterList;
import net.minecraft.world.level.biome.Climate.Sampler;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;

@Mixin({MultiNoiseBiomeSource.class})
public abstract class MultiNoiseBiomeSourceMixin {
   @Unique
   private volatile Object atheria_ile$table;
   @Unique
   private volatile CarteIle atheria_ile$carte;

   @Shadow
   private ParameterList<Holder<Biome>> parameters() {
      throw new AssertionError();
   }

   @WrapMethod(
      method = {"getNoiseBiome(IIILnet/minecraft/world/level/biome/Climate$Sampler;)Lnet/minecraft/core/Holder;"}
   )
   private Holder<Biome> atheria_ile$biomeDeLIle(int var1, int var2, int var3, Sampler var4, Operation<Holder<Biome>> var5) {
      Holder var6 = (Holder)var5.call(new Object[]{var1, var2, var3, var4});
      CarteIle var7 = CarteIle.active();
      if (var7 == null) {
         return var6;
      } else {
         Object var8 = this.atheria_ile$table;
         if (var8 == null || this.atheria_ile$carte != var7) {
            synchronized (this) {
               if (this.atheria_ile$table == null || this.atheria_ile$carte != var7) {
                  ParameterList var10;
                  try {
                     var10 = this.parameters();
                  } catch (RuntimeException var13) {
                     var10 = null;
                  }

                  this.atheria_ile$table = IleSources.construire((MultiNoiseBiomeSource)(Object)this, var7, var10);
                  this.atheria_ile$carte = var7;
               }

               var8 = this.atheria_ile$table;
            }
         }

         return var8 instanceof TableBiomes var9 ? var9.choisir(var6, QuartPos.toBlock(var1), QuartPos.toBlock(var2), QuartPos.toBlock(var3)) : var6;
      }
   }
}

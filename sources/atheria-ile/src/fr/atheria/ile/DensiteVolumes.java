package fr.atheria.ile;

import com.mojang.serialization.Codec;
import com.mojang.serialization.MapCodec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import net.minecraft.util.KeyDispatchDataCodec;
import net.minecraft.world.level.levelgen.DensityFunction;
import net.minecraft.world.level.levelgen.DensityFunction.ContextProvider;
import net.minecraft.world.level.levelgen.DensityFunction.FunctionContext;
import net.minecraft.world.level.levelgen.DensityFunction.Visitor;

public final class DensiteVolumes implements DensityFunction {
   public static final MapCodec<DensiteVolumes> MAP_CODEC = RecordCodecBuilder.mapCodec(
      var0 -> var0.group(
               DensityFunction.HOLDER_HELPER_CODEC.fieldOf("argument").forGetter(DensiteVolumes::argument),
               Codec.DOUBLE.fieldOf("valeur").forGetter(DensiteVolumes::valeur)
            )
            .apply(var0, DensiteVolumes::new)
   );
   public static final KeyDispatchDataCodec<DensiteVolumes> CODEC = KeyDispatchDataCodec.of(MAP_CODEC);
   private final DensityFunction argument;
   private final double valeur;

   private DensiteVolumes(DensityFunction var1, double var2) {
      this.argument = var1;
      this.valeur = var2;
   }

   public DensityFunction argument() {
      return this.argument;
   }

   public double valeur() {
      return this.valeur;
   }

   public double compute(FunctionContext var1) {
      CarteIle var2 = CarteIle.active();
      return var2 != null && var2.volumes.densite(var1.blockX(), var1.blockY(), var1.blockZ()) ? this.valeur : this.argument.compute(var1);
   }

   public void fillArray(double[] var1, ContextProvider var2) {
      var2.fillAllDirectly(var1, this);
   }

   public DensityFunction mapAll(Visitor var1) {
      return var1.apply(new DensiteVolumes(this.argument.mapAll(var1), this.valeur));
   }

   public double minValue() {
      return Math.min(this.valeur, this.argument.minValue());
   }

   public double maxValue() {
      return Math.max(this.valeur, this.argument.maxValue());
   }

   public KeyDispatchDataCodec<? extends DensityFunction> codec() {
      return CODEC;
   }
}

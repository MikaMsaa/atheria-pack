package fr.atheria.ile;

import com.mojang.serialization.MapCodec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import net.minecraft.util.KeyDispatchDataCodec;
import net.minecraft.world.level.levelgen.DensityFunction;
import net.minecraft.world.level.levelgen.DensityFunction.ContextProvider;
import net.minecraft.world.level.levelgen.DensityFunction.FunctionContext;
import net.minecraft.world.level.levelgen.DensityFunction.Visitor;

public final class IleContinents implements DensityFunction {
   public static final MapCodec<IleContinents> MAP_CODEC = RecordCodecBuilder.mapCodec(
      var0 -> var0.group(DensityFunction.HOLDER_HELPER_CODEC.fieldOf("argument").forGetter(IleContinents::argument)).apply(var0, IleContinents::depuisDatapack)
   );
   public static final KeyDispatchDataCodec<IleContinents> CODEC = KeyDispatchDataCodec.of(MAP_CODEC);
   private final DensityFunction argument;

   private IleContinents(DensityFunction var1) {
      this.argument = var1;
   }

   private static IleContinents depuisDatapack(DensityFunction var0) {
      CarteIle.activer();
      return new IleContinents(var0);
   }

   public DensityFunction argument() {
      return this.argument;
   }

   public double compute(FunctionContext var1) {
      double var2 = this.argument.compute(var1);
      CarteIle var4 = CarteIle.active();
      return var4 == null ? var2 : var4.continents(var1.blockX(), var1.blockZ(), var2);
   }

   public void fillArray(double[] var1, ContextProvider var2) {
      var2.fillAllDirectly(var1, this);
   }

   public DensityFunction mapAll(Visitor var1) {
      return var1.apply(new IleContinents(this.argument.mapAll(var1)));
   }

   public double minValue() {
      return Math.min(-1.2, this.argument.minValue());
   }

   public double maxValue() {
      return Math.max(2.0, this.argument.maxValue());
   }

   public KeyDispatchDataCodec<? extends DensityFunction> codec() {
      return CODEC;
   }
}

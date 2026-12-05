package fr.atheria.ile.mixin;

import fr.atheria.ile.CarteIle;
import fr.atheria.ile.PoseVolumes;
import net.minecraft.core.registries.Registries;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.StructureManager;
import net.minecraft.world.level.WorldGenLevel;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.structure.BoundingBox;
import net.minecraft.world.level.levelgen.structure.StructureStart;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin({StructureStart.class})
public abstract class StructuresVolumesMixin {
   private static boolean atheriaIle$autorisee(StructureStart var0, WorldGenLevel var1, ChunkPos var2) {
      CarteIle var3 = CarteIle.active();
      return var3 != null && !var3.volumes.vide() && var3.volumes.chunkTouche(var2.x, var2.z)
         ? PoseVolumes.autorise(var1.registryAccess().registryOrThrow(Registries.STRUCTURE).getKey(var0.getStructure()))
         : false;
   }

   @Inject(
      method = {"placeInChunk"},
      at = {@At("HEAD")}
   )
   private void atheriaIle$leverReserve(
      WorldGenLevel var1, StructureManager var2, ChunkGenerator var3, RandomSource var4, BoundingBox var5, ChunkPos var6, CallbackInfo var7
   ) {
      if (atheriaIle$autorisee((StructureStart)(Object)this, var1, var6)) {
         PoseVolumes.entrer();
      }
   }

   @Inject(
      method = {"placeInChunk"},
      at = {@At("RETURN")}
   )
   private void atheriaIle$retablirReserve(
      WorldGenLevel var1, StructureManager var2, ChunkGenerator var3, RandomSource var4, BoundingBox var5, ChunkPos var6, CallbackInfo var7
   ) {
      if (atheriaIle$autorisee((StructureStart)(Object)this, var1, var6)) {
         PoseVolumes.sortir();
      }
   }
}

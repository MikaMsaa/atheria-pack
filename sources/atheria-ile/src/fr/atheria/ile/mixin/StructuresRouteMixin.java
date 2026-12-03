package fr.atheria.ile.mixin;

import fr.atheria.ile.CarteIle;
import fr.atheria.ile.PoseVolumes;
import fr.atheria.ile.StructuresRoute;
import net.minecraft.core.RegistryAccess;
import net.minecraft.core.SectionPos;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.StructureManager;
import net.minecraft.world.level.chunk.ChunkAccess;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.RandomState;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.levelgen.structure.BoundingBox;
import net.minecraft.world.level.levelgen.structure.Structure;
import net.minecraft.world.level.levelgen.structure.StructureStart;
import net.minecraft.world.level.levelgen.structure.StructureSet.StructureSelectionEntry;
import net.minecraft.world.level.levelgen.structure.templatesystem.StructureTemplateManager;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin({ChunkGenerator.class})
public abstract class StructuresRouteMixin {
   @Inject(
      method = {"tryGenerateStructure"},
      at = {@At("RETURN")},
      cancellable = true
   )
   private void atheriaIle$pasSurLaRoute(
      StructureSelectionEntry var1,
      StructureManager var2,
      RegistryAccess var3,
      RandomState var4,
      StructureTemplateManager var5,
      long var6,
      ChunkAccess var8,
      ChunkPos var9,
      SectionPos var10,
      CallbackInfoReturnable<Boolean> var11
   ) {
      if ((Boolean)var11.getReturnValue()) {
         CarteIle var12 = CarteIle.active();
         if (var12 != null) {
            Structure var13 = (Structure)var1.structure().value();
            StructureStart var14 = var8.getStartForStructure(var13);
            if (var14 != null && var14.isValid()) {
               BoundingBox var15 = var14.getBoundingBox();
               String var16 = var1.structure().unwrapKey().map(var0 -> var0.location().toString()).orElse("?");
               if (!var12.volumes.vide()) {
                  String var17 = var12.volumes.boiteTouche(var15.minX(), var15.minY(), var15.minZ(), var15.maxX(), var15.maxY(), var15.maxZ());
                  ResourceLocation var18 = var1.structure().unwrapKey().map(var0 -> var0.location()).orElse(null);
                  if (var17 == null
                     && var18 != null
                     && var12.volumes.refuseParChunk(var18.getNamespace(), var18.getPath())
                     && (var12.volumes.chunkTouche(var9.x, var9.z) || var12.volumes.chunkTouche(var15.minX() >> 4, var15.minZ() >> 4))) {
                     var17 = "(chunk de volume, refus_par_chunk)";
                  }

                  if (var17 != null && !PoseVolumes.autorise(var1.structure().unwrapKey().map(var0 -> var0.location()).orElse(null))) {
                     StructuresRoute.noter(
                        var16, var9.x, var9.z, var15.minX(), var15.minY(), var15.minZ(), var15.maxX(), var15.maxY(), var15.maxZ(), "volume souterrain " + var17
                     );
                     var8.setStartForStructure(var13, StructureStart.INVALID_START);
                     var11.setReturnValue(false);
                     return;
                  }
               }

               String var20 = StructuresRoute.conflit(var12, var15.minX(), var15.minZ(), var15.maxX(), var15.maxZ());
               if (var20 != null) {
                  if (var20.startsWith("route")) {
                     int[] var21 = StructuresRoute.axeProche(var12, var15.minX(), var15.minZ(), var15.maxX(), var15.maxZ());
                     int var19 = ((ChunkGenerator)(Object)this).getBaseHeight(var21[0], var21[1], Types.WORLD_SURFACE_WG, var8, var4);
                     if (var15.maxY() < var19 - 12) {
                        StructuresRoute.noterGardee(
                           var16, var9.x, var9.z, var15.minX(), var15.minY(), var15.minZ(), var15.maxX(), var15.maxY(), var15.maxZ(), var20, var19
                        );
                        return;
                     }
                  }

                  StructuresRoute.noter(var16, var9.x, var9.z, var15.minX(), var15.minY(), var15.minZ(), var15.maxX(), var15.maxY(), var15.maxZ(), var20);
                  var8.setStartForStructure(var13, StructureStart.INVALID_START);
                  var11.setReturnValue(false);
               }
            }
         }
      }
   }
}

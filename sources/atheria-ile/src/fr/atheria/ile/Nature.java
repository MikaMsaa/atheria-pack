package fr.atheria.ile;

import java.util.ArrayList;
import java.util.Optional;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.Holder;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.core.Registry;
import net.minecraft.core.BlockPos.MutableBlockPos;
import net.minecraft.core.Direction.Plane;
import net.minecraft.core.Holder.Reference;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.BlockTags;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.SpawnGroupData;
import net.minecraft.world.level.WorldGenLevel;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.DoublePlantBlock;
import net.minecraft.world.level.block.FenceBlock;
import net.minecraft.world.level.block.RotatedPillarBlock;
import net.minecraft.world.level.block.SeaPickleBlock;
import net.minecraft.world.level.block.SlabBlock;
import net.minecraft.world.level.block.StairBlock;
import net.minecraft.world.level.block.TallSeagrassBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraft.world.level.block.state.properties.SlabType;
import net.minecraft.world.level.chunk.ChunkGenerator;
import net.minecraft.world.level.levelgen.Heightmap.Types;
import net.minecraft.world.level.levelgen.feature.ConfiguredFeature;

final class Nature {
   private static final Block[] CORAIL_BLOC = new Block[]{
      Blocks.TUBE_CORAL_BLOCK, Blocks.BRAIN_CORAL_BLOCK, Blocks.BUBBLE_CORAL_BLOCK, Blocks.FIRE_CORAL_BLOCK, Blocks.HORN_CORAL_BLOCK
   };
   private static final Block[] CORAIL = new Block[]{Blocks.TUBE_CORAL, Blocks.BRAIN_CORAL, Blocks.BUBBLE_CORAL, Blocks.FIRE_CORAL, Blocks.HORN_CORAL};
   private static final Block[] EVENTAIL = new Block[]{
      Blocks.TUBE_CORAL_FAN, Blocks.BRAIN_CORAL_FAN, Blocks.BUBBLE_CORAL_FAN, Blocks.FIRE_CORAL_FAN, Blocks.HORN_CORAL_FAN
   };

   private Nature() {
   }

   private static String biome(WorldGenLevel var0, BlockPos var1) {
      Holder<Biome> var2 = var0.getBiome(var1);
      return var2.unwrapKey().map(var0x -> var0x.location().getPath()).orElse("");
   }

   private static int typeRegion(String var0) {
      if (var0.contains("savanna")
         || var0.contains("shrub")
         || var0.contains("desert")
         || var0.contains("dry")
         || var0.contains("badlands")
         || var0.contains("arid")
         || var0.contains("steppe")
         || var0.contains("ash")) {
         return 0;
      } else if (var0.contains("jungle")
         || var0.contains("swamp")
         || var0.contains("marsh")
         || var0.contains("mangrove")
         || var0.contains("bayou")
         || var0.contains("rainforest")
         || var0.contains("forest")
         || var0.contains("moss")) {
         return 1;
      } else {
         return !var0.contains("pine")
               && !var0.contains("taiga")
               && !var0.contains("highland")
               && !var0.contains("plateau")
               && !var0.contains("peak")
               && !var0.contains("mountain")
               && !var0.contains("alpine")
               && !var0.contains("slope")
            ? 3
            : 2;
      }
   }

   private static boolean solMeuble(BlockState var0) {
      return var0.is(Blocks.GRASS_BLOCK) || var0.is(Blocks.DIRT) || var0.is(Blocks.COARSE_DIRT) || var0.is(Blocks.PODZOL) || var0.is(Blocks.ROOTED_DIRT);
   }

   static boolean sols(CarteIle var0, WorldGenLevel var1, int var2, int var3, int var4) {
      MutableBlockPos var5 = new MutableBlockPos();
      int var6 = typeRegion(biome(var1, var5.set(var2 + 8, var4 + 4, var3 + 8)));
      double var7 = 1.05 - 0.55 * var0.rnSols;
      boolean var9 = false;
      RandomSource var10 = RandomSource.create(var0.graineNature(var2 >> 4, var3 >> 4, 11L));

      for (int var11 = var3; var11 < var3 + 16; var11++) {
         for (int var12 = var2; var12 < var2 + 16; var12++) {
            double var13 = var0.bruit((double)var12 / 19.0, (double)var11 / 19.0, 461L)
               + 0.45 * var0.bruit((double)var12 / 7.0, (double)var11 / 7.0, 462L)
               + 0.12 * var0.bruit((double)var12 / 2.5, (double)var11 / 2.5, 463L);
            if (!(var13 < var7)) {
               int var15 = var1.getHeight(Types.OCEAN_FLOOR_WG, var12, var11) - 1;
               if (var15 > var4) {
                  var5.set(var12, var15, var11);
                  BlockState var16 = var1.getBlockState(var5);
                  if (solMeuble(var16) && var1.getFluidState(var5.above()).isEmpty()) {
                     double var17 = var0.bruit((double)var12 / 13.0, (double)var11 / 13.0, 464L);

                     BlockState var19 = switch (var6) {
                        case 0 -> var17 < -0.2
                        ? Blocks.COARSE_DIRT.defaultBlockState()
                        : (var17 < 0.35 ? Blocks.ROOTED_DIRT.defaultBlockState() : Blocks.GRAVEL.defaultBlockState());
                        case 1 -> var17 < -0.15
                        ? Blocks.MOSS_BLOCK.defaultBlockState()
                        : (var17 < 0.4 ? Blocks.PODZOL.defaultBlockState() : Blocks.COARSE_DIRT.defaultBlockState());
                        case 2 -> var17 < -0.1
                        ? Blocks.GRAVEL.defaultBlockState()
                        : (var17 < 0.45 ? Blocks.PODZOL.defaultBlockState() : Blocks.COARSE_DIRT.defaultBlockState());
                        default -> var17 < -0.25
                        ? Blocks.COARSE_DIRT.defaultBlockState()
                        : (var17 < 0.3 ? Blocks.PODZOL.defaultBlockState() : Blocks.MOSS_BLOCK.defaultBlockState());
                     };
                     var1.setBlock(var5, var19, 2);
                     var9 = true;
                     BlockPos var20 = var5.above();
                     BlockState var21 = var1.getBlockState(var20);
                     if (var19.is(Blocks.GRAVEL)) {
                        if (!var21.isAir() && var21.canBeReplaced() && var1.getFluidState(var20).isEmpty()) {
                           var1.setBlock(var20, Blocks.AIR.defaultBlockState(), 2);
                        }
                     } else if (var6 == 0 && var21.isAir() && var10.nextInt(9) == 0) {
                        var1.setBlock(var20, Blocks.DEAD_BUSH.defaultBlockState(), 2);
                     }
                  }
               }
            }
         }
      }

      return var9;
   }

   private static boolean fondMeuble(BlockState var0) {
      return var0.is(BlockTags.SAND)
         || var0.is(Blocks.GRAVEL)
         || var0.is(Blocks.DIRT)
         || var0.is(Blocks.CLAY)
         || var0.is(Blocks.MUD)
         || var0.is(Blocks.COARSE_DIRT);
   }

   static boolean bancs(CarteIle var0, WorldGenLevel var1, int var2, int var3, int var4) {
      if (var0.distanceRiviere(var2 + 8, var3 + 8) > 170.0 && var0.distanceLac(var2 + 8, var3 + 8) > 50.0) {
         return false;
      } else {
         double var5 = 0.9 - 0.6 * var0.rnBancs;
         MutableBlockPos var7 = new MutableBlockPos();
         boolean var8 = false;

         for (int var9 = var3; var9 < var3 + 16; var9++) {
            for (int var10 = var2; var10 < var2 + 16; var10++) {
               double var11 = var0.distanceRiviere(var10, var9);
               double var13 = var0.distanceLac(var10, var9);
               if (!(var11 <= 10.0) && (!(var11 > 150.0) || !(var13 > 30.0)) && (!(var11 > 14.0) || !(var11 <= 25.0))) {
                  double var15 = var0.bruit((double)var10 / 17.0, (double)var9 / 17.0, 471L) + 0.4 * var0.bruit((double)var10 / 6.0, (double)var9 / 6.0, 472L);
                  if (!(var15 < var5)) {
                     int var17 = var1.getHeight(Types.OCEAN_FLOOR_WG, var10, var9);
                     int var18 = var1.getHeight(Types.WORLD_SURFACE_WG, var10, var9);
                     int var19 = var18 - var17;
                     if (var19 >= 1
                        && var19 <= 6
                        && var1.getFluidState(var7.set(var10, var18 - 1, var9)).isSource()
                        && var1.getBlockState(var7).is(Blocks.WATER)
                        && fondMeuble(var1.getBlockState(var7.set(var10, var17 - 1, var9)))) {
                        int var20 = var15 > var5 + 0.2 && var19 <= 2 && var0.distanceBlocs((double)var10, (double)var9) > 0.0 ? var18 - 1 : var18 - 2;

                        for (int var21 = var17; var21 <= var20; var21++) {
                           var1.setBlock(var7.set(var10, var21, var9), Blocks.SAND.defaultBlockState(), 2);
                           var8 = true;
                        }
                     }
                  }
               }
            }
         }

         return var8;
      }
   }

   private static boolean libre(WorldGenLevel var0, BlockPos var1) {
      BlockState var2 = var0.getBlockState(var1);
      return (var2.isAir() || var2.canBeReplaced()) && var0.getFluidState(var1).isEmpty();
   }

   private static int plat(WorldGenLevel var0, int var1, int var2, int[][] var3, int var4) {
      int var5 = Integer.MIN_VALUE;

      for (int[] var9 : var3) {
         int var10 = var1 + var9[0];
         int var11 = var2 + var9[1];
         if (var10 >> 4 != var1 >> 4 || var11 >> 4 != var2 >> 4) {
            return Integer.MIN_VALUE;
         }

         int var12 = var0.getHeight(Types.OCEAN_FLOOR_WG, var10, var11);
         if (var12 <= var4 + 1) {
            return Integer.MIN_VALUE;
         }

         if (!var0.getFluidState(new BlockPos(var10, var12, var11)).isEmpty()) {
            return Integer.MIN_VALUE;
         }

         if (var5 == Integer.MIN_VALUE) {
            var5 = var12;
         } else if (Math.abs(var12 - var5) > 1) {
            return Integer.MIN_VALUE;
         }
      }

      return var5;
   }

   static boolean lagon(CarteIle var0, WorldGenLevel var1, int var2, int var3, int var4) {
      RandomSource var5 = RandomSource.create(var0.graineNature(var2 >> 4, var3 >> 4, 31L));
      MutableBlockPos var6 = new MutableBlockPos();
      boolean var7 = false;
      double var8 = var0.rnLagonVie;

      for (int var10 = var3; var10 < var3 + 16; var10++) {
         for (int var11 = var2; var11 < var2 + 16; var11++) {
            int var12 = var0.classeA((double)var11, (double)var10);
            CarteIle.Sculpture var13 = var0.sculptures.isEmpty() ? null : var0.sculptureA(var11, var10);
            boolean var14 = var13 != null && var13.ilot;
            if ((var14 || var12 == 1 || var12 == 2)
               && (!(var0.distanceCarteBrute(var11, var10) > -12.0) || var14)
               && !var0.bordBassin(var11, var10, 16)
               && var0.bassinA(var11, var10) == null) {
               int var15 = var1.getHeight(Types.OCEAN_FLOOR_WG, var11, var10);
               if (var15 < var4) {
                  for (int var16 = var15; var16 < var4; var16++) {
                     var6.set(var11, var16, var10);
                     if (var1.getBlockState(var6).isAir()) {
                        var1.setBlock(var6, Blocks.WATER.defaultBlockState(), 2);
                        var7 = true;
                     }
                  }

                  int var25 = var4 - var15;
                  if (var25 >= 1) {
                     var6.set(var11, var15 - 1, var10);
                     BlockState var17 = var1.getBlockState(var6);
                     if (var17.is(BlockTags.SAND)
                        || var17.is(Blocks.GRAVEL)
                        || var17.is(Blocks.DIRT)
                        || var17.is(Blocks.CLAY)
                        || var17.is(Blocks.STONE)
                        || var17.is(Blocks.SANDSTONE)
                        || var17.is(Blocks.MUD)) {
                        BlockState var18 = var1.getBlockState(var6.set(var11, var15, var10));
                        if (var18.is(Blocks.WATER)
                           || var18.is(Blocks.SEAGRASS)
                           || var18.is(Blocks.TALL_SEAGRASS)
                           || var18.is(Blocks.KELP)
                           || var18.is(Blocks.KELP_PLANT)) {
                           double var19 = var12 == 1
                              ? IleChamp.patate(var0, var11, var10)
                              : var0.bruit((double)var11 / 9.0, (double)var10 / 9.0, 5107L) - (0.9 - 0.5 * var8);
                           if (var19 > 0.0) {
                              int var27 = (int)Math.floor((var0.bruit((double)var11 / 7.0, (double)var10 / 7.0, 5105L) + 1.0) * 2.5);
                              var27 = Math.max(0, Math.min(4, var27));
                              BlockState var29 = CORAIL_BLOC[var27].defaultBlockState();

                              for (int var30 = var15 - 1; var30 >= var15 - 2; var30--) {
                                 var1.setBlock(var6.set(var11, var30, var10), var29, 2);
                              }

                              if (var25 >= 2 && var5.nextDouble() < 0.35 + 0.25 * Math.min(1.0, var19 * 3.0)) {
                                 int var31 = var5.nextInt(5) == 0 ? var5.nextInt(5) : var27;
                                 var1.setBlock(var6.set(var11, var15, var10), (var5.nextInt(3) == 0 ? EVENTAIL[var31] : CORAIL[var31]).defaultBlockState(), 2);
                              } else if (var18.is(Blocks.KELP) || var18.is(Blocks.KELP_PLANT)) {
                                 var1.setBlock(var6.set(var11, var15, var10), Blocks.WATER.defaultBlockState(), 2);
                              }

                              var7 = true;
                           } else {
                              if (!var17.is(Blocks.SAND)) {
                                 var1.setBlock(var6.set(var11, var15 - 1, var10), Blocks.SAND.defaultBlockState(), 2);
                              }

                              for (int var21 = var15; var21 < var4; var21++) {
                                 var6.set(var11, var21, var10);
                                 BlockState var22 = var1.getBlockState(var6);
                                 if (var22.is(Blocks.KELP) || var22.is(Blocks.KELP_PLANT)) {
                                    var1.setBlock(var6, Blocks.WATER.defaultBlockState(), 2);
                                 }
                              }

                              double var26 = var0.bruit((double)var11 / 13.0, (double)var10 / 13.0, 5106L)
                                 + 0.3 * var0.bruit((double)var11 / 5.0, (double)var10 / 5.0, 5108L);
                              double var23 = var5.nextDouble();
                              if (var26 > 0.15 - 0.2 * var8 && var23 < 0.75) {
                                 if (var25 >= 3 && var23 < 0.2) {
                                    var1.setBlock(
                                       var6.set(var11, var15, var10),
                                       (BlockState)Blocks.TALL_SEAGRASS.defaultBlockState().setValue(TallSeagrassBlock.HALF, DoubleBlockHalf.LOWER),
                                       2
                                    );
                                    var1.setBlock(
                                       var6.set(var11, var15 + 1, var10),
                                       (BlockState)Blocks.TALL_SEAGRASS.defaultBlockState().setValue(TallSeagrassBlock.HALF, DoubleBlockHalf.UPPER),
                                       2
                                    );
                                 } else {
                                    var1.setBlock(var6.set(var11, var15, var10), Blocks.SEAGRASS.defaultBlockState(), 2);
                                 }

                                 var7 = true;
                              } else if (var23 < 0.02 * var8) {
                                 var1.setBlock(
                                    var6.set(var11, var15, var10),
                                    (BlockState)Blocks.SEA_PICKLE.defaultBlockState().setValue(SeaPickleBlock.PICKLES, 1 + var5.nextInt(4)),
                                    2
                                 );
                                 var7 = true;
                              }
                           }
                        }
                     }
                  }
               }
            }
         }
      }

      return var7;
   }

   static boolean poissons(CarteIle var0, WorldGenLevel var1, int var2, int var3, int var4) {
      RandomSource var5 = RandomSource.create(var0.graineNature(var2 >> 4, var3 >> 4, 37L));
      double var6 = var0.rnLagonPoissons;
      int var8 = (int)Math.floor(var6) + (var5.nextDouble() < var6 - Math.floor(var6) ? 1 : 0);
      if (var8 <= 0) {
         return false;
      } else {
         ServerLevel var9 = var1.getLevel();
         MutableBlockPos var10 = new MutableBlockPos();
         boolean var11 = false;

         for (int var12 = 0; var12 < var8; var12++) {
            int var13 = var2 + 2 + var5.nextInt(12);
            int var14 = var3 + 2 + var5.nextInt(12);
            int var15 = var0.classeA((double)var13, (double)var14);
            if ((var15 == 1 || var15 == 2) && var0.bassinA(var13, var14) == null) {
               int var16 = var1.getHeight(Types.OCEAN_FLOOR_WG, var13, var14);
               if (var4 - var16 >= 3) {
                  boolean var17 = var5.nextInt(10) == 0;
                  EntityType var18 = var17 ? EntityType.PUFFERFISH : EntityType.TROPICAL_FISH;
                  int var19 = var17 ? 1 : 3 + var5.nextInt(4);
                  SpawnGroupData var20 = null;

                  for (int var21 = 0; var21 < var19; var21++) {
                     int var22 = Math.max(var2, Math.min(var2 + 15, var13 + var5.nextInt(3) - 1));
                     int var23 = Math.max(var3, Math.min(var3 + 15, var14 + var5.nextInt(3) - 1));
                     int var24 = var1.getHeight(Types.OCEAN_FLOOR_WG, var22, var23);
                     int var25 = var4 - var24;
                     if (var25 >= 2) {
                        var10.set(var22, var24 + 1 + var5.nextInt(Math.max(1, var25 - 2)), var23);
                        if (!var1.getBlockState(var10).is(Blocks.WATER)) {
                           var10.set(var22, var4 - 1, var23);
                           if (!var1.getBlockState(var10).is(Blocks.WATER)) {
                              continue;
                           }
                        }

                        Mob var26 = (Mob)var18.create(var9);
                        if (var26 != null) {
                           var26.moveTo((double)var22 + 0.5, (double)var10.getY() + 0.2, (double)var23 + 0.5, var5.nextFloat() * 360.0F, 0.0F);
                           var20 = var26.finalizeSpawn(var1, var1.getCurrentDifficultyAt(var10), MobSpawnType.CHUNK_GENERATION, var20);
                           var26.setPersistenceRequired();
                           var1.addFreshEntityWithPassengers(var26);
                           var11 = true;
                        }
                     }
                  }
               }
            }
         }

         return var11;
      }
   }

   static boolean palmiers(CarteIle var0, WorldGenLevel var1, ChunkGenerator var2, int var3, int var4) {
      boolean var5 = false;

      for (CarteIle.Sculpture var7 : var0.sculptures) {
         if (var7.palmiers > 0 && var7.x0 <= var3 + 15 && var7.z0 <= var4 + 15 && var7.x0 + var7.w > var3 && var7.z0 + var7.h > var4) {
            Registry var8 = var1.registryAccess().registryOrThrow(Registries.CONFIGURED_FEATURE);
            Optional var9 = var8.getHolder(ResourceKey.create(Registries.CONFIGURED_FEATURE, ResourceLocation.parse(var7.arbre)));
            if (!var9.isEmpty()) {
               RandomSource var10 = RandomSource.create((long)var7.nom.hashCode() * 31L + 7L);
               ArrayList<int[]> var11 = new ArrayList<>();

               for (int var12 = 0; var12 < 400 && var11.size() < var7.palmiers; var12++) {
                  int var13 = var10.nextInt(var7.w);
                  int var14 = var10.nextInt(var7.h);
                  if (!(var7.haut[var14 * var7.w + var13] < 63.3F) && !(var7.masque[var14 * var7.w + var13] < 0.99F)) {
                     boolean var15 = true;

                     for (int[] var17 : var11) {
                        if ((var17[0] - var13) * (var17[0] - var13) + (var17[1] - var14) * (var17[1] - var14) < 25) {
                           var15 = false;
                           break;
                        }
                     }

                     if (var15) {
                        var11.add(new int[]{var13, var14});
                     }
                  }
               }

               for (int[] var19 : var11) {
                  int var20 = var7.x0 + var19[0];
                  int var21 = var7.z0 + var19[1];
                  if (var20 >= var3 && var20 <= var3 + 15 && var21 >= var4 && var21 <= var4 + 15) {
                     int var22 = var1.getHeight(Types.OCEAN_FLOOR_WG, var20, var21);
                     BlockPos var23 = new BlockPos(var20, var22, var21);
                     if (var1.getFluidState(var23).isEmpty() && var1.getFluidState(var23.below()).isEmpty()) {
                        var5 |= ((ConfiguredFeature)((Reference)var9.get()).value())
                           .place(var1, var2, RandomSource.create((long)var20 * 341873128712L + (long)var21 * 132897987541L), var23);
                     }
                  }
               }
            }
         }
      }

      return var5;
   }

   static boolean vegetationMarges(CarteIle var0, WorldGenLevel var1, ChunkGenerator var2, int var3, int var4) {
      boolean var5 = false;

      for (byte var6 = 0; var6 < 16 && !var5; var6 += 5) {
         for (byte var7 = 0; var7 < 16 && !var5; var7 += 5) {
            var5 = var0.dansMargeOuFondu(var3 + var7, var4 + var6);
         }
      }

      if (!var5) {
         return false;
      } else {
         int var23 = var2.getSeaLevel();
         MutableBlockPos var24 = new MutableBlockPos();
         int var8 = typeRegion(biome(var1, var24.set(var3 + 8, var23 + 4, var4 + 8)));
         RandomSource var9 = RandomSource.create(var0.graineNature(var3 >> 4, var4 >> 4, 31L));
         double var10 = var0.rnVegMarges;
         boolean var12 = false;
         ArrayList var13 = new ArrayList();

         for (int var14 = var4; var14 < var4 + 16; var14++) {
            for (int var15 = var3; var15 < var3 + 16; var15++) {
               if (var0.dansMargeOuFondu(var15, var14)) {
                  int var16 = var1.getHeight(Types.OCEAN_FLOOR_WG, var15, var14) - 1;
                  if (var16 > var23) {
                     var24.set(var15, var16, var14);
                     BlockState var17 = var1.getBlockState(var24);
                     if (var17.is(Blocks.GRASS_BLOCK)
                        || var17.is(Blocks.DIRT)
                        || var17.is(Blocks.COARSE_DIRT)
                        || var17.is(Blocks.PODZOL)
                        || var17.is(Blocks.ROOTED_DIRT)) {
                        BlockPos var18 = var24.above();
                        if (var1.isEmptyBlock(var18) && var1.getFluidState(var18).isEmpty()) {
                           if (!var0.dansLot(var15 - 4, var14)
                              && !var0.dansLot(var15 + 4, var14)
                              && !var0.dansLot(var15, var14 - 4)
                              && !var0.dansLot(var15, var14 + 4)) {
                              var13.add(new int[]{var15, var16 + 1, var14});
                           }

                           double var19 = 0.5 + 0.5 * var0.bruit((double)var15 / 9.0, (double)var14 / 9.0, 4251L);
                           if (!(var9.nextDouble() > 0.42 * var10 * var19)) {
                              int var21 = var9.nextInt(100);
                              BlockState var22;
                              if (var8 == 0) {
                                 var22 = var21 < 62
                                    ? Blocks.SHORT_GRASS.defaultBlockState()
                                    : (
                                       var21 < 80
                                          ? Blocks.TALL_GRASS.defaultBlockState()
                                          : (var21 < 94 ? Blocks.DEAD_BUSH.defaultBlockState() : Blocks.DANDELION.defaultBlockState())
                                    );
                              } else if (var8 == 1) {
                                 var22 = var21 < 45
                                    ? Blocks.SHORT_GRASS.defaultBlockState()
                                    : (
                                       var21 < 70
                                          ? Blocks.FERN.defaultBlockState()
                                          : (var21 < 88 ? Blocks.TALL_GRASS.defaultBlockState() : Blocks.LARGE_FERN.defaultBlockState())
                                    );
                              } else if (var8 == 2) {
                                 var22 = var21 < 60
                                    ? Blocks.SHORT_GRASS.defaultBlockState()
                                    : (var21 < 92 ? Blocks.FERN.defaultBlockState() : Blocks.LARGE_FERN.defaultBlockState());
                              } else {
                                 var22 = var21 < 70
                                    ? Blocks.SHORT_GRASS.defaultBlockState()
                                    : (
                                       var21 < 88
                                          ? Blocks.TALL_GRASS.defaultBlockState()
                                          : (var21 < 95 ? Blocks.POPPY.defaultBlockState() : Blocks.DANDELION.defaultBlockState())
                                    );
                              }

                              if (var17.is(Blocks.COARSE_DIRT) && var22.is(Blocks.SHORT_GRASS)) {
                                 var22 = Blocks.DEAD_BUSH.defaultBlockState();
                              }

                              if (var22.canSurvive(var1, var18)) {
                                 if (var22.getBlock() instanceof DoublePlantBlock) {
                                    if (!var1.isEmptyBlock(var18.above())) {
                                       continue;
                                    }

                                    DoublePlantBlock.placeAt(var1, var22, var18, 2);
                                 } else {
                                    var1.setBlock(var18, var22, 2);
                                 }

                                 var12 = true;
                              }
                           }
                        }
                     }
                  }
               }
            }
         }

         if (!var13.isEmpty() && var9.nextDouble() < 0.4 * var10) {
            String var25 = var8 == 0 ? "minecraft:acacia" : (var8 == 1 ? "minecraft:jungle_bush" : (var8 == 2 ? "minecraft:spruce" : "minecraft:oak"));
            Registry var26 = var1.registryAccess().registryOrThrow(Registries.CONFIGURED_FEATURE);
            Optional var27 = var26.getHolder(ResourceKey.create(Registries.CONFIGURED_FEATURE, ResourceLocation.parse(var25)));
            int[] var28 = (int[])var13.get(var9.nextInt(var13.size()));
            if (var27.isPresent()) {
               var12 |= ((ConfiguredFeature)((Reference)var27.get()).value())
                  .place(
                     var1,
                     var2,
                     RandomSource.create((long)var28[0] * 341873128712L + (long)var28[2] * 132897987541L),
                     new BlockPos(var28[0], var28[1], var28[2])
                  );
            }
         }

         return var12;
      }
   }

   static boolean debris(CarteIle var0, WorldGenLevel var1, int var2, int var3, int var4) {
      RandomSource var5 = RandomSource.create(var0.graineNature(var2 >> 4, var3 >> 4, 23L));
      if (var5.nextDouble() >= var0.rnDebris) {
         return false;
      } else if (!(var0.distanceRiviere(var2 + 8, var3 + 8) < 40.0)
         && !(var0.distanceLac(var2 + 8, var3 + 8) < 30.0)
         && !(var0.distanceBlocs((double)(var2 + 8), (double)(var3 + 8)) < 24.0)) {
         int var6 = var5.nextInt(100);
         int var7 = var2 + 4 + var5.nextInt(8);
         int var8 = var3 + 4 + var5.nextInt(8);
         boolean var9 = var0.rnDebrisTaille > 0.0;
         if (var6 < 40) {
            return cloture(var1, var5, var7, var8, var4, var9);
         } else {
            return var6 < 72 ? poteau(var1, var5, var7, var8, var4, var9) : epave(var1, var5, var7, var8, var4, var9);
         }
      } else {
         return false;
      }
   }

   private static boolean cloture(WorldGenLevel var0, RandomSource var1, int var2, int var3, int var4, boolean var5) {
      boolean var6 = var1.nextBoolean();
      int var7 = var5 ? 6 + var1.nextInt(7) : 4 + var1.nextInt(5);
      BlockState var8 = (var1.nextBoolean() ? Blocks.SPRUCE_FENCE : Blocks.DARK_OAK_FENCE).defaultBlockState();
      MutableBlockPos var9 = new MutableBlockPos();
      boolean var10 = false;
      int var11 = var2 - (var6 ? var7 / 2 : 0);
      int var12 = var3 - (var6 ? 0 : var7 / 2);
      if (var5) {
         if (var6) {
            var11 = Math.max(var2 & -16, Math.min(var11, (var2 & -16) + 16 - var7));
         } else {
            var12 = Math.max(var3 & -16, Math.min(var12, (var3 & -16) + 16 - var7));
         }
      }

      BlockState var13 = null;

      for (int var14 = 0; var14 < var7; var14++) {
         int var15 = var11 + (var6 ? var14 : 0);
         int var16 = var12 + (var6 ? 0 : var14);
         if (var15 >> 4 != var2 >> 4 || var16 >> 4 != var3 >> 4) {
            break;
         }

         if (var1.nextInt(4) == 0) {
            var13 = null;
         } else {
            int var17 = var0.getHeight(Types.OCEAN_FLOOR_WG, var15, var16);
            if (var17 <= var4 + 1) {
               var13 = null;
            } else {
               var9.set(var15, var17, var16);
               if (!libre(var0, var9)) {
                  var13 = null;
               } else {
                  BlockState var18 = var8;
                  if (var13 != null) {
                     var18 = (BlockState)var8.setValue(var6 ? FenceBlock.WEST : FenceBlock.NORTH, true);
                  }

                  if (var14 + 1 < var7) {
                     var18 = (BlockState)var18.setValue(var6 ? FenceBlock.EAST : FenceBlock.SOUTH, true);
                  }

                  var0.setBlock(var9, var18, 2);
                  var10 = true;
                  if (var1.nextInt(3) == 0) {
                     var9.move(0, 1, 0);
                     if (libre(var0, var9)) {
                        var0.setBlock(var9, var8, 2);
                     }
                  }

                  var13 = var18;
               }
            }
         }
      }

      if (var10 && var1.nextBoolean()) {
         int var19 = var2 + (var6 ? 0 : 1);
         int var20 = var3 + (var6 ? 1 : 0);
         if (var19 >> 4 == var2 >> 4 && var20 >> 4 == var3 >> 4) {
            int var21 = var0.getHeight(Types.OCEAN_FLOOR_WG, var19, var20);
            var9.set(var19, var21, var20);
            if (var21 > var4 + 1 && libre(var0, var9)) {
               var0.setBlock(var9, (BlockState)Blocks.SPRUCE_SLAB.defaultBlockState().setValue(SlabBlock.TYPE, SlabType.BOTTOM), 2);
            }
         }
      }

      return var10;
   }

   private static boolean poteau(WorldGenLevel var0, RandomSource var1, int var2, int var3, int var4, boolean var5) {
      int var6 = plat(var0, var2, var3, new int[][]{{0, 0}}, var4);
      if (var6 == Integer.MIN_VALUE) {
         return false;
      } else {
         MutableBlockPos var7 = new MutableBlockPos();
         boolean var8 = var1.nextInt(3) == 0;
         int var9 = var5 ? (var8 ? 4 + var1.nextInt(2) : 6 + var1.nextInt(4)) : (var8 ? 3 + var1.nextInt(2) : 5 + var1.nextInt(3));
         BlockState var10 = Blocks.STRIPPED_SPRUCE_LOG.defaultBlockState();

         for (int var11 = 0; var11 < var9; var11++) {
            var7.set(var2, var6 + var11, var3);
            if (!libre(var0, var7)) {
               return var11 > 0;
            }

            var0.setBlock(var7, var10, 2);
         }

         Direction var13 = Plane.HORIZONTAL.getRandomDirection(var1);
         var7.set(var2 + var13.getStepX(), var6 + var9 - 1, var3 + var13.getStepZ());
         if (!var8 && var7.getX() >> 4 == var2 >> 4 && var7.getZ() >> 4 == var3 >> 4 && libre(var0, var7)) {
            var0.setBlock(var7, (BlockState)Blocks.STRIPPED_SPRUCE_LOG.defaultBlockState().setValue(RotatedPillarBlock.AXIS, var13.getAxis()), 2);
            var7.move(0, -1, 0);
            if (libre(var0, var7)) {
               var0.setBlock(var7, Blocks.CHAIN.defaultBlockState(), 2);
            }
         }

         if (var8) {
            var7.set(var2 + var13.getStepX(), var0.getHeight(Types.OCEAN_FLOOR_WG, var2 + var13.getStepX(), var3 + var13.getStepZ()), var3 + var13.getStepZ());

            for (int var12 = 0; var12 < 3 && var7.getX() >> 4 == var2 >> 4 && var7.getZ() >> 4 == var3 >> 4 && libre(var0, var7); var12++) {
               var0.setBlock(var7, (BlockState)var10.setValue(RotatedPillarBlock.AXIS, var13.getAxis()), 2);
               var7.move(var13);
               var7.setY(var0.getHeight(Types.OCEAN_FLOOR_WG, var7.getX(), var7.getZ()));
            }
         }

         return true;
      }
   }

   private static boolean epave(WorldGenLevel var0, RandomSource var1, int var2, int var3, int var4, boolean var5) {
      boolean var6 = var1.nextBoolean();
      int var7 = var5 ? 5 + var1.nextInt(2) : 4;
      if (var5) {
         if (var6) {
            var2 = Math.min(var2, (var2 & -16) + 16 - var7);
         } else {
            var3 = Math.min(var3, (var3 & -16) + 16 - var7);
         }
      }

      int[][] var8 = new int[2 * var7][];
      int var9 = 0;

      for (int var10 = 0; var10 < var7; var10++) {
         for (int var11 = 0; var11 < 2; var11++) {
            var8[var9++] = var6 ? new int[]{var10, var11} : new int[]{var11, var10};
         }
      }

      int var22 = plat(var0, var2, var3, var8, var4);
      if (var22 == Integer.MIN_VALUE) {
         return false;
      } else {
         MutableBlockPos var23 = new MutableBlockPos();

         for (int[] var15 : var8) {
            var23.set(var2 + var15[0], var22, var3 + var15[1]);
            if (!libre(var0, var23)) {
               return false;
            }
         }

         for (int[] var30 : var8) {
            int var16 = var0.getHeight(Types.OCEAN_FLOOR_WG, var2 + var30[0], var3 + var30[1]);

            for (int var17 = var16; var17 < var22; var17++) {
               var23.set(var2 + var30[0], var17, var3 + var30[1]);
               if (libre(var0, var23)) {
                  var0.setBlock(var23, Blocks.COARSE_DIRT.defaultBlockState(), 2);
               }
            }
         }

         BlockState var25 = (var1.nextBoolean() ? Blocks.WEATHERED_CUT_COPPER : Blocks.OXIDIZED_CUT_COPPER).defaultBlockState();
         BlockState var27 = (var1.nextBoolean() ? Blocks.WEATHERED_CUT_COPPER_SLAB : Blocks.EXPOSED_CUT_COPPER_SLAB).defaultBlockState();
         Direction var29 = var6 ? Direction.EAST : Direction.SOUTH;

         for (int[] var18 : var8) {
            int var19 = var6 ? var18[0] : var18[1];
            var23.set(var2 + var18[0], var22, var3 + var18[1]);
            boolean var20 = var19 == 0 || var19 == var7 - 1;
            var0.setBlock(var23, var20 && var1.nextInt(4) != 0 ? Blocks.COAL_BLOCK.defaultBlockState() : var25, 2);
            var23.move(0, 1, 0);
            boolean var21 = true;
            if (var19 == var7 - 1) {
               var0.setBlock(var23, (BlockState)Blocks.WEATHERED_CUT_COPPER_STAIRS.defaultBlockState().setValue(StairBlock.FACING, var29.getOpposite()), 2);
               var21 = false;
            } else if (var19 == 0) {
               var0.setBlock(var23, var25, 2);
            } else if (var1.nextInt(3) != 0) {
               var0.setBlock(var23, var27, 2);
               var21 = false;
            } else {
               var23.move(0, -1, 0);
            }

            if (var21 && var1.nextInt(4) == 0) {
               var23.move(0, 1, 0);
               if (libre(var0, var23)) {
                  var0.setBlock(var23, Blocks.MOSS_CARPET.defaultBlockState(), 2);
               }
            }
         }

         for (int var32 = 0; var32 < 4; var32++) {
            int var34 = var2 - 1 + var1.nextInt(var6 ? var7 + 2 : 4);
            int var36 = var3 - 1 + var1.nextInt(var6 ? 4 : var7 + 2);
            if (var34 >> 4 == var2 >> 4 && var36 >> 4 == var3 >> 4) {
               int var37 = var0.getHeight(Types.OCEAN_FLOOR_WG, var34, var36);
               var23.set(var34, var37 - 1, var36);
               if (var0.getBlockState(var23).is(Blocks.GRASS_BLOCK)) {
                  var23.move(0, 1, 0);
                  if (libre(var0, var23)) {
                     var0.setBlock(var23, Blocks.SHORT_GRASS.defaultBlockState(), 2);
                  }
               }
            }
         }

         return true;
      }
   }
}

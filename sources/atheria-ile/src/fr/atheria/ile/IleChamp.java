package fr.atheria.ile;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.serialization.Codec;
import com.mojang.serialization.MapCodec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import java.io.BufferedInputStream;
import java.io.DataInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import net.minecraft.util.KeyDispatchDataCodec;
import net.minecraft.world.level.levelgen.DensityFunction;
import net.minecraft.world.level.levelgen.DensityFunction.ContextProvider;
import net.minecraft.world.level.levelgen.DensityFunction.FunctionContext;
import net.minecraft.world.level.levelgen.DensityFunction.SinglePointContext;
import net.minecraft.world.level.levelgen.DensityFunction.Visitor;

public final class IleChamp implements DensityFunction {
   public static final MapCodec<IleChamp> MAP_CODEC = RecordCodecBuilder.mapCodec(
      var0 -> var0.group(
               DensityFunction.HOLDER_HELPER_CODEC.fieldOf("argument").forGetter(IleChamp::argument), Codec.STRING.fieldOf("champ").forGetter(IleChamp::champ)
            )
            .apply(var0, IleChamp::depuisDatapack)
   );
   public static final KeyDispatchDataCodec<IleChamp> CODEC = KeyDispatchDataCodec.of(MAP_CODEC);
   private static final int EROSION = 0;
   private static final int CRETES = 1;
   private static final int PLATEAU = 2;
   private static final int RELIEF = 3;
   private static final int SCULPTURE_FINALE = 4;
   private final DensityFunction argument;
   private final String champ;
   private final int code;
   private static final ThreadLocal<double[]> MEMO = ThreadLocal.withInitial(() -> new double[]{Double.NaN, Double.NaN, 0.0, 0.0});
   private static final ThreadLocal<int[]> MEMO_D = ThreadLocal.withInitial(() -> new int[]{Integer.MIN_VALUE, Integer.MIN_VALUE, 0});
   private static final ThreadLocal<double[]> MEMO_F = ThreadLocal.withInitial(() -> new double[]{Double.NaN, Double.NaN, 0.0, 0.0, 0.0});
   private static final ThreadLocal<double[]> MEMO_L = ThreadLocal.withInitial(() -> new double[]{Double.NaN, Double.NaN, 0.0, 0.0});
   private static final ThreadLocal<double[]> MEMO_S = ThreadLocal.withInitial(() -> new double[]{Double.NaN, Double.NaN, 0.0, 0.0});
   private static final ThreadLocal<double[]> MEMO_R = ThreadLocal.withInitial(() -> new double[]{Double.NaN, Double.NaN, 0.0});
   private static final ThreadLocal<double[]> MEMO_C = ThreadLocal.withInitial(() -> new double[]{Double.NaN, Double.NaN, 0.0, 0.0, 0.0, 0.0});
   private static volatile double[][] PLATEAUX;
   private static double BX1 = 1.0;
   private static double BX2 = -1.0;
   private static double BZ1 = 1.0;
   private static double BZ2 = -1.0;
   private static final double PENTE = 0.03125;
   private static volatile short[] BAKE;
   private static int bkX0;
   private static int bkZ0;
   private static int bkP;
   private static int bkW;
   private static int bkH;
   private static boolean bakeLu;
   private static final ThreadLocal<int[]> MEMO_P = ThreadLocal.withInitial(() -> new int[]{Integer.MIN_VALUE, Integer.MIN_VALUE, 0});

   private IleChamp(DensityFunction var1, String var2) {
      this.argument = var1;
      this.champ = var2;
      this.code = "cretes".equals(var2)
         ? 1
         : ("erosion".equals(var2) ? 0 : ("plateau".equals(var2) ? 2 : ("relief".equals(var2) ? 3 : ("sculpture_finale".equals(var2) ? 4 : -1))));
      if (this.code < 0) {
         CarteIle.LOG.error("[atheria_ile] champ inconnu '{}' (erosion, cretes, plateau, relief ou sculpture_finale) : bruit d'origine garde", var2);
      }
   }

   private static IleChamp depuisDatapack(DensityFunction var0, String var1) {
      CarteIle.activer();
      return new IleChamp(var0, var1);
   }

   public DensityFunction argument() {
      return this.argument;
   }

   public String champ() {
      return this.champ;
   }

   public double compute(FunctionContext var1) {
      if (this.code == 3) {
         return this.relief3d(CarteIle.active(), var1.blockX(), var1.blockY(), var1.blockZ(), Double.NaN);
      } else if (this.code == 4) {
         return sculptureFinale(CarteIle.active(), var1.blockX(), var1.blockY(), var1.blockZ(), this.argument.compute(var1));
      } else if (this.code == 2) {
         int var5 = decalagePlateau(var1.blockX(), var1.blockZ());
         double var3 = this.argument.compute((FunctionContext)(var5 == 0 ? var1 : new SinglePointContext(var1.blockX(), var1.blockY() - var5, var1.blockZ())));
         return plateau3d(var1.blockX(), var1.blockY(), var1.blockZ(), var3);
      } else {
         double var2 = this.argument.compute(var1);
         CarteIle var4 = CarteIle.active();
         if (var4 != null && this.code >= 0) {
            return this.code == 0 ? var4.erosion(var1.blockX(), var1.blockZ(), var2) : var4.cretes(var1.blockX(), var1.blockZ(), var2);
         } else {
            return var2;
         }
      }
   }

   public void fillArray(double[] var1, ContextProvider var2) {
      if (this.code != 4) {
         if (this.code != 2 && this.code != 3) {
            var2.fillAllDirectly(var1, this);
         } else {
            this.argument.fillArray(var1, var2);
            if (this.code != 2 || plateaux().length != 0) {
               CarteIle var7 = CarteIle.active();

               for (int var8 = 0; var8 < var1.length; var8++) {
                  FunctionContext var9 = var2.forIndex(var8);
                  if (this.code == 2) {
                     int var6 = decalagePlateau(var9.blockX(), var9.blockZ());
                     if (var6 != 0) {
                        var1[var8] = this.argument.compute(new SinglePointContext(var9.blockX(), var9.blockY() - var6, var9.blockZ()));
                     }

                     var1[var8] = plateau3d(var9.blockX(), var9.blockY(), var9.blockZ(), var1[var8]);
                  } else {
                     var1[var8] = this.relief3d(var7, var9.blockX(), var9.blockY(), var9.blockZ(), var1[var8]);
                  }
               }
            }
         }
      } else {
         this.argument.fillArray(var1, var2);
         CarteIle var3 = CarteIle.active();
         if (var3 != null && !(var3.rnSculpturesExactes <= 0.0) && !var3.sculptures.isEmpty()) {
            for (int var4 = 0; var4 < var1.length; var4++) {
               FunctionContext var5 = var2.forIndex(var4);
               var1[var4] = sculptureFinale(var3, var5.blockX(), var5.blockY(), var5.blockZ(), var1[var4]);
            }
         }
      }
   }

   public DensityFunction mapAll(Visitor var1) {
      return var1.apply(new IleChamp(this.argument.mapAll(var1), this.champ));
   }

   private double relief3d(CarteIle var1, int var2, int var3, int var4, double var5) {
      double var7 = this.relief3dBase(var1, var2, var3, var4, var5);
      if (var1 == null) {
         return var7;
      } else {
         if (var1.rnFalaise3d > 0.0) {
            var7 = cote3d(var1, var2, var3, var4, var7);
         }

         if (var1.rnRecifPlafond > 0.0) {
            var7 = plafondMer(var1, var2, var3, var4, var7);
         }

         if (var1.rnLagonVie > 0.0) {
            var7 = lagonFond(var1, var2, var3, var4, var7);
         }

         if (!var1.sculptures.isEmpty()) {
            var7 = sculpture(var1, var2, var3, var4, var7);
         }

         if (!var1.bassins.isEmpty()) {
            var7 = bassin(var1, var2, var3, var4, var7);
         }

         return var7;
      }
   }

   static double fondLagon(CarteIle var0, int var1, int var2) {
      if (var0.classeA((double)var1, (double)var2) != 1) {
         return Double.NaN;
      } else if (!var0.dansPasse(var1, var2) && !var0.dansIlotSable(var1, var2) && !var0.bordBassin(var1, var2, 16) && var0.bassinA(var1, var2) == null) {
         double var3 = 57.0
            + 2.2 * var0.bruit((double)var1 / 53.0, (double)var2 / 53.0, 5101L)
            + 1.2 * var0.bruit((double)var1 / 17.0, (double)var2 / 17.0, 5102L);
         double var5 = (double)Math.max(54L, Math.min(60L, Math.round(var3)));
         double var7 = patate(var0, var1, var2);
         if (var7 > 0.0) {
            var5 = Math.max(var5, Math.min(60.0, var5 + 2.0 + (double)Math.round(var7 * 10.0)));
         }

         return var5;
      } else {
         return Double.NaN;
      }
   }

   static double patate(CarteIle var0, int var1, int var2) {
      double var3 = 0.75 - 0.4 * var0.rnLagonVie;
      return var0.bruit((double)var1 / 11.0, (double)var2 / 11.0, 5103L) + 0.45 * var0.bruit((double)var1 / 4.5, (double)var2 / 4.5, 5104L) - var3;
   }

   static double lagonFond(CarteIle var0, int var1, int var2, int var3, double var4) {
      if (var2 <= 62 && var2 >= 46) {
         double[] var6 = MEMO_L.get();
         if (var6[0] != (double)var1 || var6[1] != (double)var3) {
            var6[0] = (double)var1;
            var6[1] = (double)var3;
            var6[2] = 0.0;
            double var7 = fondLagon(var0, var1, var3);
            if (!Double.isNaN(var7)) {
               var6[2] = lisseC(-20.0, -60.0, var0.distanceCarteBrute(var1, var3));
               var6[3] = var7;
            }
         }

         double var11 = var6[2];
         if (!(var11 <= 0.0) && !((double)var2 < var6[3] - 6.0)) {
            double var9 = (var6[3] + 0.5 - (double)var2) * 0.5;
            return var4 + (var9 - var4) * var11;
         } else {
            return var4;
         }
      } else {
         return var4;
      }
   }

   static double sculpture(CarteIle var0, int var1, int var2, int var3, double var4) {
      CarteIle.Sculpture var6 = var0.sculptureA(var1, var3);
      if (var6 == null) {
         return var4;
      } else {
         int var7 = (var3 - var6.z0) * var6.w + (var1 - var6.x0);
         double var8 = (double)Math.round(var6.haut[var7]);
         double var10 = (double)var6.masque[var7];
         if (!((double)var2 > var8 + 12.0) && !((double)var2 < var8 - 12.0)) {
            double var12 = (var8 + 0.5 - (double)var2) * 0.5;
            return var4 + (var12 - var4) * var10;
         } else {
            return var4;
         }
      }
   }

   static double sculptureFinale(CarteIle var0, int var1, int var2, int var3, double var4) {
      if (var0 != null && !(var0.rnSculpturesExactes <= 0.0) && !var0.sculptures.isEmpty()) {
         double[] var6 = MEMO_S.get();
         if (var6[0] != (double)var1 || var6[1] != (double)var3) {
            var6[0] = (double)var1;
            var6[1] = (double)var3;
            var6[2] = 0.0;
            CarteIle.Sculpture var7 = var0.sculptureA(var1, var3);
            if (var7 != null) {
               int var8 = (var3 - var7.z0) * var7.w + (var1 - var7.x0);
               var6[2] = (double)var7.masque[var8];
               var6[3] = (double)Math.round(var7.haut[var8]);
            }
         }

         double var11 = var6[2];
         if (!(var11 <= 0.0) && !((double)var2 > var6[3] + 12.0) && !((double)var2 < var6[3] - 12.0)) {
            double var9 = (double)var2 <= var6[3] ? 0.5 : -0.5;
            return var11 >= 0.999 ? var9 : var4 + (var9 - var4) * var11;
         } else {
            return var4;
         }
      } else {
         return var4;
      }
   }

   static double bassin(CarteIle var0, int var1, int var2, int var3, double var4) {
      if (var2 >= 40 && var2 <= 90) {
         double[] var6 = var0.bassinA(var1, var3);
         if (var6 != null) {
            int var7 = CarteIle.fondBassin(var6, var1, var3);
            double var8 = ((double)var7 + 0.5 - (double)var2) * 0.5;
            if (var2 > var7) {
               return Math.min(var4, var8);
            } else {
               return var2 >= var7 - 3 ? Math.max(var4, var8) : var4;
            }
         } else {
            return var4;
         }
      } else {
         return var4;
      }
   }

   static double plafondMer(CarteIle var0, int var1, int var2, int var3, double var4) {
      double var6 = var0.rnRecifPlafond;
      if ((double)var2 < var6 - 6.0) {
         return var4;
      } else {
         double[] var8 = MEMO_R.get();
         if (var8[0] != (double)var1 || var8[1] != (double)var3) {
            var8[0] = (double)var1;
            var8[1] = (double)var3;
            var8[2] = 0.0;
            int var9 = var0.classeA((double)var1, (double)var3);
            if (var9 == 2 || var9 == 1) {
               var8[2] = lisseC(-2.0, -10.0, var0.distanceBlocs((double)var1, (double)var3));
               if (var0.rnLagonStrict > 0.0 && var0.distanceCarteBrute(var1, var3) < -48.0 && !var0.dansIlotSable(var1, var3)) {
                  var8[2] = 1.0;
               }
            }
         }

         double var13 = var8[2];
         if (var13 <= 0.0) {
            return var4;
         } else {
            double var11 = (var6 + 0.5 - (double)var2) * 0.5;
            return var11 >= var4 ? var4 : var4 + (var11 - var4) * var13;
         }
      }
   }

   private static double lisseC(double var0, double var2, double var4) {
      double var6 = Math.max(0.0, Math.min(1.0, (var4 - var0) / (var2 - var0)));
      return var6 * var6 * (3.0 - 2.0 * var6);
   }

   static double cote3d(CarteIle var0, int var1, int var2, int var3, double var4) {
      double[] var6 = MEMO_C.get();
      if (var6[0] != (double)var1 || var6[1] != (double)var3) {
         var6[0] = (double)var1;
         var6[1] = (double)var3;
         var6[2] = 0.0;
         double var7 = var0.distanceBlocs((double)var1, (double)var3);
         if (var7 > -45.0 && var7 < 95.0) {
            double var9 = var0.forceNaturel((double)var1, (double)var3);
            if (var9 > 0.0 && var0.estCalcaire(var1, var3)) {
               double var11 = var0.rnFalHMin + (var0.rnFalHMax - var0.rnFalHMin) * (0.5 + 0.5 * var0.bruit((double)var1 / 170.0, (double)var3 / 170.0, 431L));
               if (var7 >= -8.0) {
                  var6[2] = 1.0;
                  var6[3] = 63.0 + var9 * var0.rnFalaise3d * var11 * (1.0 - lisseC(35.0, 95.0, var7));
                  var6[4] = var7;
               } else {
                  double var13 = var0.bruit((double)var1 / 9.0, (double)var3 / 9.0, 432L) + 0.3 * var0.bruit((double)var1 / 3.5, (double)var3 / 3.5, 433L);
                  double var15 = Math.max(0.0, (var13 - 0.8) / 0.2) * lisseC(-45.0, -14.0, var7) * (1.0 - lisseC(-14.0, -10.0, var7));
                  if (var15 > 0.0) {
                     var6[2] = 2.0;
                     var6[3] = 63.0 + var9 * var0.rnFalaise3d * var11 * (0.55 + 0.45 * Math.sqrt(var15));
                     var6[5] = var15;
                  }
               }
            }
         }
      }

      if (var6[2] == 0.0) {
         return var4;
      } else {
         double var17 = var6[3];
         if ((double)var2 > var17 + 1.0) {
            return var4;
         } else {
            double var18 = (var17 - 0.5 - (double)var2) * 0.25;
            double var19;
            if (var6[2] == 1.0) {
               double var20 = 2.5
                  - 6.0 * (1.0 - lisseC(63.0 - 4.0, 63.0 + 6.0, (double)var2))
                  - 1.2 * lisseC(var17 - 7.0, var17 - 1.0, (double)var2)
                  + 1.4 * var0.bruit((double)var1 / 6.0 + (double)var2 / 9.0, (double)var3 / 6.0 - (double)var2 / 13.0, 434L);
               var19 = Math.min((var6[4] - var20) * 0.5, var18);
            } else {
               var19 = Math.min((var6[5] - 0.12) * 3.0, var18);
            }

            if (var19 > 1.5) {
               var19 = 1.5;
            }

            return var19 > var4 ? var19 : var4;
         }
      }
   }

   private double relief3dBase(CarteIle var1, int var2, int var3, int var4, double var5) {
      if (var1 != null && var1.aDelta()) {
         double[] var7 = MEMO_F.get();
         if (var7[0] != (double)var2 || var7[1] != (double)var4) {
            var7[0] = (double)var2;
            var7[1] = (double)var4;
            var7[2] = (double)decalage(var1, var2, var4);
            double var8 = var1.poidsForme(var2, var4);
            double var10 = Double.NaN;
            if (var8 > 0.0) {
               var10 = var1.hauteurCible(var2, var4);
               if (Double.isNaN(var10)) {
                  var8 = 0.0;
               }
            }

            var7[3] = var8;
            var7[4] = var10;
         }

         int var15 = (int)var7[2];
         double var9 = var7[3];
         double var11 = var9 >= 1.0
            ? 0.0
            : (var15 == 0 && !Double.isNaN(var5) ? var5 : this.argument.compute(new SinglePointContext(var2, var3 - var15, var4)));
         if (var9 <= 0.0) {
            return var11;
         } else {
            double var13 = Math.max(-1.5, Math.min(1.5, (var7[4] - 0.5 - (double)var3) * 0.03125));
            return var11 * (1.0 - var9) + var13 * var9;
         }
      } else {
         return Double.isNaN(var5) ? this.argument.compute(new SinglePointContext(var2, var3, var4)) : var5;
      }
   }

   static int decalage(CarteIle var0, int var1, int var2) {
      if (var0 != null && var0.aDelta()) {
         int[] var3 = MEMO_D.get();
         if (var3[0] == var1 && var3[1] == var2) {
            return var3[2];
         } else {
            int var4 = (int)Math.round(var0.deltaRelief(var1, var2));
            var3[0] = var1;
            var3[1] = var2;
            var3[2] = var4;
            return var4;
         }
      } else {
         return 0;
      }
   }

   private static double relief(CarteIle var0, int var1, int var2, double var3) {
      if (var0 == null) {
         return var3;
      } else {
         double[] var5 = MEMO.get();
         double var12;
         if (var5[0] == (double)var1 && var5[1] == (double)var2 && var5[3] == var3) {
            var12 = var5[2];
         } else {
            double var6 = var0.deltaRelief(var1, var2);
            double var8 = var3 + var6 / 128.0;
            double var10 = fonduAdaptatif(var0, var1, var2, var8);
            var12 = (var10 - var3) * 128.0;
            var5[0] = (double)var1;
            var5[1] = (double)var2;
            var5[2] = var12;
            var5[3] = var3;
         }

         return var3 + var12 / 128.0;
      }
   }

   public static boolean dansPlateauFondu(int var0, int var1, int var2) {
      for (double[] var6 : plateaux()) {
         double var7 = (var6[6] > 0.0 ? var6[9] : var6[5]) + (double)var2;
         if ((double)var0 >= var6[0] - var7 && (double)var0 < var6[2] + var7 && (double)var1 >= var6[1] - var7 && (double)var1 < var6[3] + var7) {
            return true;
         }
      }

      return false;
   }

   private static double[][] plateaux() {
      double[][] var0 = PLATEAUX;
      if (var0 != null) {
         return var0;
      } else {
         synchronized (IleChamp.class) {
            if (PLATEAUX != null) {
               return PLATEAUX;
            } else {
               ArrayList<double[]> var2 = new ArrayList<>();
               Path var3 = Path.of("config", "atheria_ile", "plateaux.json");

               try {
                  if (Files.exists(var3)) {
                     JsonObject var4 = JsonParser.parseString(Files.readString(var3)).getAsJsonObject();

                     for (JsonElement var6 : var4.getAsJsonArray("plateaux")) {
                        JsonObject var7 = var6.getAsJsonObject();
                        boolean var8 = var7.has("fondu_adaptatif") && var7.get("fondu_adaptatif").getAsBoolean();
                        double var9 = var8
                           ? (var7.has("fondu_3d") ? var7.get("fondu_3d").getAsDouble() : 8.0)
                           : (var7.has("fondu") ? var7.get("fondu").getAsDouble() : 32.0);
                        var2.add(
                           new double[]{
                              var7.get("x1").getAsDouble(),
                              var7.get("z1").getAsDouble(),
                              var7.get("x2").getAsDouble(),
                              var7.get("z2").getAsDouble(),
                              var7.get("y").getAsDouble(),
                              var9,
                              var8 ? 1.0 : 0.0,
                              var7.has("pente_blocs") ? var7.get("pente_blocs").getAsDouble() : 4.0,
                              var7.has("fondu_min") ? var7.get("fondu_min").getAsDouble() : 32.0,
                              var7.has("fondu_max") ? var7.get("fondu_max").getAsDouble() : 96.0,
                              var7.has("bruit") ? var7.get("bruit").getAsDouble() : 0.12
                           }
                        );
                        CarteIle.LOG
                           .info(
                              "[atheria_ile] plateau de raccord '{}' (fondu {}) : {}",
                              new Object[]{var7.has("nom") ? var7.get("nom").getAsString() : "?", var8 ? "adaptatif" : "fixe", var7}
                           );
                     }
                  }
               } catch (Exception var12) {
                  CarteIle.LOG.error("[atheria_ile] plateaux.json illisible : {}", var12.toString());
               }

               if (!var2.isEmpty()) {
                  BX1 = Double.MAX_VALUE;
                  BZ1 = Double.MAX_VALUE;
                  BX2 = -Double.MAX_VALUE;
                  BZ2 = -Double.MAX_VALUE;

                  for (double[] var15 : var2) {
                     double var16 = Math.max(var15[5], var15[6] > 0.0 ? var15[9] * (1.0 + var15[10]) + 2.0 : 0.0);
                     BX1 = Math.min(BX1, var15[0] - var16);
                     BZ1 = Math.min(BZ1, var15[1] - var16);
                     BX2 = Math.max(BX2, var15[2] + var16);
                     BZ2 = Math.max(BZ2, var15[3] + var16);
                  }
               }

               PLATEAUX = var2.toArray(new double[0][]);
               return PLATEAUX;
            }
         }
      }
   }

   private static int plusProche(double[][] var0, int var1, int var2) {
      int var3 = 0;
      double var4 = Double.MAX_VALUE;

      for (int var6 = 0; var6 < var0.length; var6++) {
         double var7 = distRect(var0[var6], var1, var2);
         if (var7 < var4) {
            var4 = var7;
            var3 = var6;
         }
      }

      return var3;
   }

   private static double distRect(double[] var0, int var1, int var2) {
      double var3 = Math.max(Math.max(var0[0] - ((double)var1 + 0.5), (double)var1 + 0.5 - var0[2]), 0.0);
      double var5 = Math.max(Math.max(var0[1] - ((double)var2 + 0.5), (double)var2 + 0.5 - var0[3]), 0.0);
      return Math.sqrt(var3 * var3 + var5 * var5);
   }

   private static double dDoux(double var0, int var2, int var3) {
      CarteIle var4 = CarteIle.active();
      if (var4 != null && !(var4.rnFonduDoux <= 0.0) && !(var0 <= 0.0)) {
         double var5 = var4.rnFonduDoux;
         double var7 = 6.0 * var5;
         if (var4.rnFonduBordBruite > 0.0) {
            var7 = Math.max(
               2.0,
               var7
                  * (
                     1.0
                        + 0.65
                           * var4.rnFonduBordBruite
                           * (
                              0.7 * var4.bruit((double)var2 / 11.0, (double)var3 / 11.0, 4244L)
                                 + 0.3 * var4.bruit((double)var2 / 4.0, (double)var3 / 4.0, 4245L)
                           )
                  )
            );
         }

         return Math.max(0.0, var0 - var7) * Math.max(0.3, 1.0 + 0.45 * var5 * var4.bruit((double)var2 / 23.0, (double)var3 / 23.0, 4243L));
      } else {
         return var0;
      }
   }

   private static double poids(double var0) {
      CarteIle var2 = CarteIle.active();
      return var2 != null && var2.rnFonduDoux > 0.0 ? var0 * var0 * var0 * (var0 * (6.0 * var0 - 15.0) + 10.0) : var0 * var0 * (3.0 - 2.0 * var0);
   }

   private static double plateau3d(int var0, int var1, int var2, double var3) {
      double[][] var5 = plateaux();
      if (var5.length != 0 && !((double)var0 < BX1) && !((double)var0 > BX2) && !((double)var2 < BZ1) && !((double)var2 > BZ2)) {
         int var6 = plusProche(var5, var0, var2);

         for (int var7 = -1; var7 < var5.length; var7++) {
            if (var7 != var6) {
               double[] var8 = var5[var7 < 0 ? var6 : var7];
               double var9 = dDoux(distRect(var8, var0, var2), var0, var2);
               if (!(var9 >= var8[5])) {
                  double var11 = 1.0 - var9 / var8[5];
                  double var13 = poids(var11);
                  double var15 = Math.max(-1.5, Math.min(1.5, (var8[4] + 0.5 - (double)var1) * 0.03125));
                  return var3 * (1.0 - var13) + var15 * var13;
               }
            }
         }

         return var3;
      } else {
         return var3;
      }
   }

   /** Prépare au démarrage du serveur ce qui était calculé au premier joueur (plateaux de raccord, relief 3001x3001). */
   static void prechauffer() {
      plateaux();
      if (!bakeLu) {
         lireBake();
      }
   }

   private static synchronized void lireBake() {
      if (!bakeLu) {
         bakeLu = true;
         Path var0 = Path.of("config", "atheria_ile", "relief_base.bin");
         if (!Files.isRegularFile(var0)) {
            CarteIle.LOG.warn("[atheria_ile] fondu adaptatif : relief_base.bin absent, fondu 3D seul");
         } else {
            try (DataInputStream var1 = new DataInputStream(new BufferedInputStream(Files.newInputStream(var0), 65536))) {
               if (var1.readInt() != 1096045122) {
                  throw new IllegalStateException("entete");
               }

               int var2 = var1.readInt();
               int var3 = var1.readInt();
               int var4 = var1.readInt();
               int var5 = var1.readInt();
               int var6 = var1.readInt();
               short[] var7 = new short[var5 * var6];
               // Lecture en bloc (big-endian comme DataInputStream) : 18 Mo en une fois au lieu de 9 millions de readShort.
               byte[] var8 = new byte[var7.length * 2];
               var1.readFully(var8);
               java.nio.ByteBuffer.wrap(var8).asShortBuffer().get(var7);

               bkX0 = var2;
               bkZ0 = var3;
               bkP = var4;
               bkW = var5;
               bkH = var6;
               BAKE = var7;
               CarteIle.LOG.info("[atheria_ile] fondu adaptatif : hauteur naturelle {}x{} pas {}", new Object[]{var5, var6, var4});
            } catch (Exception var11) {
               CarteIle.LOG.error("[atheria_ile] relief_base.bin illisible : {}", var11.toString());
            }
         }
      }
   }

   private static double crb(double var0, double var2, double var4, double var6, double var8) {
      return var2 + 0.5 * var8 * (var4 - var0 + var8 * (2.0 * var0 - 5.0 * var2 + 4.0 * var4 - var6 + var8 * (3.0 * (var2 - var4) + var6 - var0)));
   }

   static double hauteurNaturelleBicubique(int var0, int var1) {
      if (!bakeLu) {
         lireBake();
      }

      short[] var2 = BAKE;
      if (var2 == null) {
         return Double.NaN;
      } else {
         double var3 = ((double)var0 + 0.5 - (double)bkX0) / (double)bkP;
         double var5 = ((double)var1 + 0.5 - (double)bkZ0) / (double)bkP;
         int var7 = (int)Math.floor(var3);
         int var8 = (int)Math.floor(var5);
         if (var7 >= 1 && var8 >= 1 && var7 < bkW - 2 && var8 < bkH - 2) {
            double var9 = var3 - (double)var7;
            double var11 = var5 - (double)var8;
            double[] var13 = new double[4];

            for (int var14 = 0; var14 < 4; var14++) {
               double[] var15 = new double[4];

               for (int var16 = 0; var16 < 4; var16++) {
                  short var17 = var2[(var8 - 1 + var14) * bkW + var7 - 1 + var16];
                  if (var17 <= -32767) {
                     return Double.NaN;
                  }

                  var15[var16] = (double)var17;
               }

               var13[var14] = crb(var15[0], var15[1], var15[2], var15[3], var9);
            }

            return crb(var13[0], var13[1], var13[2], var13[3], var11);
         } else {
            return Double.NaN;
         }
      }
   }

   static double hauteurNaturelle(int var0, int var1) {
      if (!bakeLu) {
         lireBake();
      }

      short[] var2 = BAKE;
      if (var2 == null) {
         return Double.NaN;
      } else {
         double var3 = ((double)var0 + 0.5 - (double)bkX0) / (double)bkP;
         double var5 = ((double)var1 + 0.5 - (double)bkZ0) / (double)bkP;
         int var7 = (int)Math.floor(var3);
         int var8 = (int)Math.floor(var5);
         if (var7 >= 0 && var8 >= 0 && var7 < bkW - 1 && var8 < bkH - 1) {
            double var9 = var3 - (double)var7;
            double var11 = var5 - (double)var8;
            double var13 = 0.0;
            int[][] var15 = new int[][]{{var7, var8}, {var7 + 1, var8}, {var7, var8 + 1}, {var7 + 1, var8 + 1}};
            double[] var16 = new double[]{(1.0 - var9) * (1.0 - var11), var9 * (1.0 - var11), (1.0 - var9) * var11, var9 * var11};

            for (int var17 = 0; var17 < 4; var17++) {
               short var18 = var2[var15[var17][1] * bkW + var15[var17][0]];
               if (var18 <= -32767) {
                  return Double.NaN;
               }

               var13 += (double)var18 * var16[var17];
            }

            return var13;
         } else {
            return Double.NaN;
         }
      }
   }

   static int decalagePlateau(int var0, int var1) {
      double[][] var2 = plateaux();
      if (var2.length != 0 && !((double)var0 < BX1) && !((double)var0 > BX2) && !((double)var1 < BZ1) && !((double)var1 > BZ2)) {
         int[] var3 = MEMO_P.get();
         if (var3[0] == var0 && var3[1] == var1) {
            return var3[2];
         } else {
            int var4 = 0;
            int var5 = plusProche(var2, var0, var1);

            for (int var6 = -1; var6 < var2.length; var6++) {
               if (var6 != var5) {
                  double[] var7 = var2[var6 < 0 ? var5 : var6];
                  if (var7[6] != 0.0) {
                     double var8 = distRect(var7, var0, var1);
                     if (var8 <= 0.0) {
                        break;
                     }

                     double var10 = hauteurNaturelle(var0, var1);
                     if (Double.isNaN(var10)) {
                        break;
                     }

                     double var12 = var7[4] + 1.0 - var10;
                     double var14 = Math.max(var7[8], Math.min(var7[9], var7[7] * Math.abs(var12)));
                     CarteIle var16 = CarteIle.active();
                     if (var16 != null) {
                        var14 *= 1.0 + var7[10] * var16.bruit((double)var0 / 41.0, (double)var1 / 41.0, 977L);
                     }

                     var8 = dDoux(var8, var0, var1);
                     if (!(var8 >= var14)) {
                        double var17 = 1.0 - var8 / var14;
                        var4 = (int)Math.round(var12 * poids(var17));
                        break;
                     }
                  }
               }
            }

            var3[0] = var0;
            var3[1] = var1;
            var3[2] = var4;
            return var4;
         }
      } else {
         return 0;
      }
   }

   private static double fonduAdaptatif(CarteIle var0, int var1, int var2, double var3) {
      double[][] var5 = plateaux();
      if (var5.length != 0 && !((double)var1 < BX1) && !((double)var1 > BX2) && !((double)var2 < BZ1) && !((double)var2 > BZ2)) {
         int var6 = plusProche(var5, var1, var2);

         for (int var7 = -1; var7 < var5.length; var7++) {
            if (var7 != var6) {
               double[] var8 = var5[var7 < 0 ? var6 : var7];
               if (var8[6] != 0.0) {
                  double var9 = distRect(var8, var1, var2);
                  double var11 = (var8[4] + 0.5) / 128.0 - 1.0;
                  double var13 = Math.abs((var3 - var11) * 128.0);
                  double var15 = Math.max(var8[8], Math.min(var8[9], var8[7] * var13));
                  var15 *= 1.0 + var8[10] * var0.bruit((double)var1 / 41.0, (double)var2 / 41.0, 977L);
                  var9 = dDoux(var9, var1, var2);
                  if (!(var9 >= var15)) {
                     double var17 = 1.0 - var9 / var15;
                     double var19 = poids(var17);
                     return var3 * (1.0 - var19) + var11 * var19;
                  }
               }
            }
         }

         return var3;
      } else {
         return var3;
      }
   }

   public double minValue() {
      return Math.min(-1.5, this.argument.minValue()) - (double)(this.code == 3 ? 2 : 0);
   }

   public double maxValue() {
      return Math.max(1.5, this.argument.maxValue()) + (double)(this.code == 3 ? 2 : 0);
   }

   public KeyDispatchDataCodec<? extends DensityFunction> codec() {
      return CODEC;
   }
}

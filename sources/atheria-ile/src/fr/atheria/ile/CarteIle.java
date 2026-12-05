package fr.atheria.ile;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonParser;
import java.awt.image.BufferedImage;
import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.DataInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Map.Entry;
import java.util.stream.Stream;
import javax.imageio.ImageIO;
import net.neoforged.fml.loading.FMLPaths;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class CarteIle {
   public static final Logger LOG = LoggerFactory.getLogger("atheria_ile");
   private static volatile CarteIle active;
   private static volatile boolean tentee;
   public static final int OCEAN = 0;
   public static final int LAGON = 1;
   public static final int RECIF = 2;
   private static final int CL_RIVIERE = 126;
   private static final int CL_LAC = 127;
   private static final String[] COTES = new String[]{"plage", "falaise", "vase", "roche"};
   private static final float[][] PROFILS = new float[][]{{-0.148F, -0.04F, 9.0F}, {-0.03F, 0.03F, 9.0F}, {-0.152F, -0.125F, -0.112F}, {-0.1F, -0.02F, 9.0F}};
   public final Path dossier;
   public final JsonObject config;
   public final int w;
   public final int h;
   public final int bpp;
   public final double origineX;
   public final double origineZ;
   public final long graine;
   public final double deformation;
   public final double fondu;
   public final double tailleFondu;
   public final List<CarteIle.Region> regions = new ArrayList<>();
   final byte[] classe;
   final float[] distance;
   final byte[] regionProche;
   final int[] ileProche;
   final float[] relief;
   final float[] hauteur;
   final float[] dRiviere;
   final float[] dLac;
   final float[] coteBas;
   final float[] coteHaut;
   final float[] cotePlafond;
   final float[] chenauxPx;
   public final double chenauxLargeur;
   public final double chenauxFond;
   final byte[] passageRegle;
   final float[] passageDist;
   public final List<String> passageBiome = new ArrayList<>();
   final List<int[]> passagePaire = new ArrayList<>();
   final List<Double> passageLargeur = new ArrayList<>();
   public final String lagonBiome;
   public final String recifBiome;
   public final String passesBiome;
   public final double[] zoneX;
   public final double[] zoneZ;
   public final double[] zoneRayon;
   public final double[] zoneBord;
   public final boolean[] zoneRect;
   public final double[] zoneX1;
   public final double[] zoneZ1;
   public final double[] zoneX2;
   public final double[] zoneZ2;
   public final String[] zoneBiome;
   public final String[] zoneNom;
   public final boolean[] zonePlage;
   public final boolean[] zoneLacs;
   public final boolean[] zoneVille;
   public final List<Route> routes;
   public final List<Lot> lots;
   public final Volumes volumes;
   public final int margeRoute;
   final long[] chunksExclus;
   public final double passesLargeur;
   public final double passesFond;
   public final boolean rivieresAleatoires;
   public final double erosionForce;
   public final double erosionPlat;
   public final double valleeRiviere;
   public final double rayonRiviere;
   public final double rnWarp;
   public final double rnCote;
   public final double rnMicro;
   public final double rnMeandre;
   public final double rnLargeurVar;
   public final double rnTransition;
   public final double rnWarpLarge;
   public final double rnCoteFine;
   public final double rnCriques;
   public final double rnFalaise;
   public final double rnAiguilles;
   public final double rnLagonPente;
   public final double rnPassesMeandre;
   private int regionCalcaire = -2;
   public final double rnFalaise3d;
   public final double rnFalHMin;
   public final double rnFalHMax;
   public final double rnRecif;
   public final double rnRecifPlafond;
   public final double rnBancs;
   public final double rnDelta;
   public final double rnSols;
   public final double rnDebris;
   public final double rnLagonBiome;
   public final double rnLagonStrict;
   public final double rnLagonVie;
   public final double rnDebrisTaille;
   public final List<double[]> ilotsSable = new ArrayList<>();
   public double rnLacsHorsLots;
   public double rnLaveHorsVolcan;
   public double rnFonduDoux;
   public double rnVegMarges;
   public double rnSculpturesExactes;
   public double rnFonduBordBruite;
   public double rnOceanChaud;
   public double rnIlotsChauds;
   public double rnLagonPoissons;
   public boolean rnSculpturesChaudes;
   public static final int COULEUR_VOLCAN = 4601908;
   public final List<CarteIle.Sculpture> sculptures = new ArrayList<>();
   public final double rnBerges;
   public final double niveauMer = 63.0;
   public final double detailsDensite;
   float[] protegeDist;
   int pgX0;
   int pgZ0;
   int pgW;
   int pgH;
   public final int pixelsRiviere;
   public final int pixelsLac;
   private short[] delta;
   private int dX0;
   private int dZ0;
   private int dPas;
   private int dW;
   private int dH;
   private List<double[]> zonesForme = new ArrayList<>();
   private String villesLcDossier = null;
   private double villesLcMarge = 32.0;
   private List<int[]> zonesLibres = new ArrayList<>();
   public List<double[]> bassins = new ArrayList<>();
   float[] protegeDeltaDist;
   private volatile int[][] centres;
   private static final double[] D_PTS = new double[]{-1200.0, -500.0, -150.0, -30.0, 0.0, 40.0, 150.0, 500.0, 1200.0, 2500.0};
   private static final double[] V_PTS = new double[]{-0.45, -0.38, -0.25, -0.19, -0.16, -0.12, -0.05, 0.05, 0.2, 0.4};

   public static CarteIle active() {
      return active;
   }

   public static synchronized CarteIle activer() {
      if (active != null) {
         return active;
      } else if (tentee) {
         return null;
      } else {
         tentee = true;
         Path var0 = FMLPaths.CONFIGDIR.get().resolve("atheria_ile");
         String var1 = !Files.isDirectory(var0)
            ? "le dossier " + var0 + " n'existe pas"
            : (
               !Files.isRegularFile(var0.resolve("regions.json"))
                  ? "regions.json manque dans " + var0
                  : (!Files.isRegularFile(var0.resolve("carte.png")) ? "carte.png manque dans " + var0 : null)
            );
         if (var1 != null) {
            LOG.error(
               "[atheria_ile] carte de l'ile introuvable : {}. Le monde sera genere SANS l'ile (terrain normal). Remettez carte.png, regions.json (et relief.png) dans config/atheria_ile puis redemarrez AVANT d'explorer.",
               var1
            );
            return null;
         } else {
            try {
               active = new CarteIle(var0);
               LOG.info("[atheria_ile] carte chargee : {}x{} px, {} blocs/px, {} regions", new Object[]{active.w, active.h, active.bpp, active.regions.size()});
               Exclusions.ecrire(active);
            } catch (JsonParseException var3) {
               LOG.error("[atheria_ile] regions.json mal forme ({}) : le monde sera genere SANS l'ile. Corrigez le fichier puis redemarrez.", var3.getMessage());
            } catch (Exception var4) {
               LOG.error("[atheria_ile] carte illisible dans {} ({}) : le monde sera genere SANS l'ile", new Object[]{var0, var4.toString(), var4});
            }

            return active;
         }
      }
   }

   public static boolean tentee() {
      return tentee;
   }

   public static synchronized void desactiver() {
      active = null;
      tentee = false;
   }

   static int indexCote(String var0) {
      for (int var1 = 0; var1 < COTES.length; var1++) {
         if (COTES[var1].equals(var0)) {
            return var1;
         }
      }

      return -1;
   }

   public boolean chunkExclu(int var1, int var2) {
      return Arrays.binarySearch(this.chunksExclus, Exclusions.cle(var1, var2)) >= 0;
   }

   public boolean dansLot(int var1, int var2) {
      int var3 = 0;

      for (int var4 = this.lots.size(); var3 < var4; var3++) {
         if (this.lots.get(var3).contient(var1, var2)) {
            return true;
         }
      }

      return false;
   }

   public double distanceRiviere(int var1, int var2) {
      if (this.pixelsRiviere == 0) {
         return 1.0E9;
      } else {
         double var3 = this.rnMeandre > 0.0 ? this.forceNaturel((double)var1, (double)var2) : 0.0;
         return this.riviereBlocs(
            (double)var1, (double)var2, var3, ((double)var1 + 0.5 - this.origineX) / (double)this.bpp, ((double)var2 + 0.5 - this.origineZ) / (double)this.bpp
         );
      }
   }

   double riviereBlocs(double var1, double var3, double var5, double var7, double var9) {
      if (var5 > 0.0 && this.rnMeandre > 0.0) {
         double var11 = var5 * this.rnMeandre / (double)this.bpp;
         var7 += var11 * (0.7 * this.bruit(var1 / 190.0, var3 / 190.0, 361L) + 0.3 * this.bruit(var1 / 64.0, var3 / 64.0, 362L));
         var9 += var11 * (0.7 * this.bruit(var1 / 190.0, var3 / 190.0, 371L) + 0.3 * this.bruit(var1 / 64.0, var3 / 64.0, 372L));
      }

      return this.bilineaire(this.dRiviere, var7, var9) * (double)this.bpp;
   }

   double rayonRiviereA(double var1, double var3, double var5) {
      return !(var5 <= 0.0) && !(this.rnLargeurVar <= 0.0)
         ? this.rayonRiviere * (1.0 + var5 * this.rnLargeurVar * this.bruit(var1 / 170.0, var3 / 170.0, 381L))
         : this.rayonRiviere;
   }

   public double distanceLac(int var1, int var2) {
      return this.pixelsLac == 0
         ? 1.0E9
         : this.bilineaire(this.dLac, ((double)var1 + 0.5 - this.origineX) / (double)this.bpp, ((double)var2 + 0.5 - this.origineZ) / (double)this.bpp)
            * (double)this.bpp;
   }

   public boolean zoneSansLac(int var1, int var2) {
      int var3 = 0;

      for (int var4 = this.lots.size(); var3 < var4; var3++) {
         Lot var5 = this.lots.get(var3);
         int var6 = var5.marge + 16;
         if (var1 >= var5.x1 - var6 && var1 < var5.x2 + var6 && var2 >= var5.z1 - var6 && var2 < var5.z2 + var6) {
            return true;
         }
      }

      return IleChamp.dansPlateauFondu(var1, var2, 16);
   }

   public boolean dansMargeOuFondu(int var1, int var2) {
      if (this.dansLot(var1, var2)) {
         return false;
      } else {
         int var3 = 0;

         for (int var4 = this.lots.size(); var3 < var4; var3++) {
            Lot var5 = this.lots.get(var3);
            int var6 = var5.marge;
            if (var1 >= var5.x1 - var6 && var1 < var5.x2 + var6 && var2 >= var5.z1 - var6 && var2 < var5.z2 + var6) {
               return true;
            }
         }

         return IleChamp.dansPlateauFondu(var1, var2, 0);
      }
   }

   public boolean dansVolcan(int var1, int var2) {
      int var3 = this.region(var1, var2);
      return var3 >= 0 && var3 < this.regions.size() && (this.regions.get(var3).couleur & 16777215) == 4601908;
   }

   public CarteIle.Sculpture sculptureA(int var1, int var2) {
      for (CarteIle.Sculpture var4 : this.sculptures) {
         int var5 = var1 - var4.x0;
         int var6 = var2 - var4.z0;
         if (var5 >= 0 && var6 >= 0 && var5 < var4.w && var6 < var4.h && var4.masque[var6 * var4.w + var5] > 0.0F) {
            return this.dansLot(var1, var2) ? null : var4;
         }
      }

      return null;
   }

   long graineNature(int var1, int var2, long var3) {
      return melange(this.graineDetails(var1, var2) ^ var3 * -3335678366873096957L);
   }

   long graineDetails(int var1, int var2) {
      return melange(this.graine * 2685821657736338717L + (long)var1 * -7046029254386353131L + (long)var2 * -4417276706812531889L + 77L);
   }

   private CarteIle(Path var1) throws Exception {
      this.dossier = var1;

      try (BufferedReader var2 = Files.newBufferedReader(var1.resolve("regions.json"), StandardCharsets.UTF_8)) {
         this.config = JsonParser.parseReader(var2).getAsJsonObject();
      }

      BufferedImage var49 = ImageIO.read(var1.resolve("carte.png").toFile());
      if (var49 == null) {
         throw new IllegalStateException("carte.png n'est pas une image");
      } else {
         this.w = var49.getWidth();
         this.h = var49.getHeight();
         this.bpp = this.config.get("blocs_par_pixel").getAsInt();
         if (this.bpp < 1) {
            throw new IllegalStateException("blocs_par_pixel doit etre >= 1");
         } else {
            this.origineX = (double)(-this.w * this.bpp) / 2.0;
            this.origineZ = (double)(-this.h * this.bpp) / 2.0;
            this.graine = this.config.has("graine") ? this.config.get("graine").getAsLong() : 1L;
            this.deformation = this.config.has("deformation_bords_blocs") ? this.config.get("deformation_bords_blocs").getAsDouble() : 24.0;
            this.fondu = this.config.has("fondu_bords_blocs") && !this.config.get("fondu_bords_blocs").isJsonNull()
               ? Math.max(0.0, this.config.get("fondu_bords_blocs").getAsDouble())
               : 0.0;
            this.tailleFondu = Math.max(24.0, this.fondu * 0.4);
            HashMap var3 = new HashMap();
            ArrayList<int[]> var4 = new ArrayList<>();
            JsonObject var5 = this.config.getAsJsonObject("classes");

            for (Entry var7 : var5.entrySet()) {
               int var8 = Integer.parseInt(((String)var7.getKey()).substring(1), 16) & 16777215;
               JsonObject var9 = ((JsonElement)var7.getValue()).getAsJsonObject();
               String var10 = var9.get("type").getAsString();

               int var11 = switch (var10) {
                  case "ocean" -> 0;
                  case "lagon" -> 1;
                  case "recif" -> 2;
                  case "riviere" -> 126;
                  case "lac" -> 127;
                  case "region" -> {
                     String var14 = var9.has("montagne") && !var9.get("montagne").isJsonNull() ? var9.get("montagne").getAsString() : null;
                     CarteIle.Region var15 = new CarteIle.Region(
                        var9.get("nom").getAsString(),
                        var14,
                        var9.has("relief") ? var9.get("relief").getAsDouble() : 0.0,
                        var9.has("cellule") ? var9.get("cellule").getAsInt() : 224,
                        var8
                     );
                     if (var9.has("cote") && !var9.get("cote").isJsonNull()) {
                        String var16 = var9.get("cote").getAsString();
                        if (indexCote(var16) < 0) {
                           LOG.warn("[atheria_ile] region '{}' : cote '{}' inconnue (plage, falaise, vase, roche), plage utilisee", var15.nom, var16);
                        } else {
                           var15.cote = var16;
                        }
                     }

                     if (var9.has("plage")) {
                        var15.plageDefinie = true;
                        var15.plage = var9.get("plage").isJsonNull() ? null : var9.get("plage").getAsString();
                     }

                     for (JsonElement var18 : var9.getAsJsonArray("biomes")) {
                        JsonObject var19 = var18.getAsJsonObject();
                        int var20 = var19.has("poids") ? var19.get("poids").getAsInt() : 1;
                        if (var20 > 0) {
                           var15.biomes.add(var19.get("biome").getAsString());
                           var15.poids.add(var20);
                        }
                     }

                     if (var15.biomes.isEmpty()) {
                        throw new IllegalStateException("region sans biome : " + var15.nom);
                     }

                     var15.titre = var9.has("titre") && !var9.get("titre").isJsonNull()
                        ? var9.get("titre").getAsString()
                        : var15.nom.replaceAll("\\s*\\(.*\\)\\s*$", "");
                     var15.sousTitre = var9.has("sous_titre") && !var9.get("sous_titre").isJsonNull() ? var9.get("sous_titre").getAsString() : null;
                     if (var9.has("repere") && var9.get("repere").isJsonObject()) {
                        JsonObject var82 = var9.getAsJsonObject("repere");
                        if (var82.has("x") && var82.has("z")) {
                           var15.repere = new int[]{var82.get("x").getAsInt(), var82.get("z").getAsInt()};
                        }
                     }

                     var15.chenaux = var9.has("chenaux") && !var9.get("chenaux").isJsonNull()
                        ? Math.max(0.0, Math.min(2.0, var9.get("chenaux").getAsDouble()))
                        : 0.0;
                     if (var9.has("taches") && var9.get("taches").isJsonArray()) {
                        for (JsonElement var91 : var9.getAsJsonArray("taches")) {
                           JsonObject var98 = var91.getAsJsonObject();
                           if (var98.has("biome") && !var98.get("biome").isJsonNull()) {
                              if (var15.taches.size() >= 4) {
                                 LOG.warn("[atheria_ile] region '{}' : plus de 4 taches, les suivantes sont ignorees", var15.nom);
                                 break;
                              }

                              double var106 = var98.has("part") ? var98.get("part").getAsDouble() : 0.08;
                              if (!(var106 <= 0.0)) {
                                 var15.taches.add(var98.get("biome").getAsString());
                                 var15.tachesPart.add(Math.min(0.5, var106));
                                 var15.tachesTaille.add(var98.has("taille_blocs") ? Math.max(16, var98.get("taille_blocs").getAsInt()) : 64);
                              }
                           }
                        }
                     }

                     if (var9.has("grottes") && var9.get("grottes").isJsonArray()) {
                        for (JsonElement var92 : var9.getAsJsonArray("grottes")) {
                           JsonObject var99 = var92.getAsJsonObject();
                           int var107 = var99.has("poids") ? var99.get("poids").getAsInt() : 1;
                           if (var107 > 0 && var99.has("biome")) {
                              var15.grottes.add(var99.get("biome").getAsString());
                              var15.grottesPoids.add(var107);
                           }
                        }
                     }

                     if (this.regions.size() >= 120) {
                        throw new IllegalStateException("trop de regions (max 120)");
                     }

                     this.regions.add(var15);
                     yield 2 + this.regions.size();
                  }
                  default -> throw new IllegalStateException("type de classe inconnu : " + var10);
               };
               var3.put(var8, var11);
               var4.add(new int[]{var8, var11});
            }

            if (this.regions.isEmpty()) {
               throw new IllegalStateException("aucune region declaree");
            } else {
               int var50 = this.w * this.h;
               this.classe = new byte[var50];
               int var51 = 0;

               for (int var52 = 0; var52 < this.h; var52++) {
                  for (int var54 = 0; var54 < this.w; var54++) {
                     int var56 = var49.getRGB(var54, var52) & 16777215;
                     Integer var58 = (Integer)var3.get(var56);
                     if (var58 == null) {
                        var51++;
                        int var12 = 0;
                        int var62 = Integer.MAX_VALUE;

                        for (int[] var73 : var4) {
                           int var78 = (var56 >> 16 & 0xFF) - (var73[0] >> 16 & 0xFF);
                           int var85 = (var56 >> 8 & 0xFF) - (var73[0] >> 8 & 0xFF);
                           int var93 = (var56 & 0xFF) - (var73[0] & 0xFF);
                           int var100 = var78 * var78 + var85 * var85 + var93 * var93;
                           if (var100 < var62) {
                              var62 = var100;
                              var12 = var73[1];
                           }
                        }

                        var58 = var12;
                        var3.put(var56, var58);
                     }

                     this.classe[var52 * this.w + var54] = (byte)var58.intValue();
                  }
               }

               if (var51 > 0) {
                  LOG.warn("[atheria_ile] {} pixels avec une couleur non declaree, rattaches a la classe la plus proche", var51);
               }

               boolean[] var53 = new boolean[var50];
               boolean[] var55 = new boolean[var50];
               int var57 = 0;
               int var59 = 0;
               ArrayDeque var60 = new ArrayDeque();

               for (int var63 = 0; var63 < var50; var63++) {
                  byte var68 = this.classe[var63];
                  if (var68 == 126) {
                     var53[var63] = true;
                     var57++;
                  } else if (var68 == 127) {
                     var55[var63] = true;
                     var59++;
                  } else if (var68 >= 3) {
                     var60.add(var63);
                  }
               }

               while (!var60.isEmpty()) {
                  int var64 = (Integer)var60.poll();
                  int var69 = var64 % this.w;
                  int var74 = var64 / this.w;
                  int[] var79 = new int[]{
                     var69 > 0 ? var64 - 1 : -1, var69 < this.w - 1 ? var64 + 1 : -1, var74 > 0 ? var64 - this.w : -1, var74 < this.h - 1 ? var64 + this.w : -1
                  };

                  for (int var108 : var79) {
                     if (var108 >= 0 && (this.classe[var108] == 126 || this.classe[var108] == 127)) {
                        this.classe[var108] = this.classe[var64];
                        var60.add(var108);
                     }
                  }
               }

               int var65 = 0;

               for (int var70 = 0; var70 < var50; var70++) {
                  if (this.classe[var70] == 126 || this.classe[var70] == 127) {
                     this.classe[var70] = 1;
                     var65++;
                  }
               }

               if (var65 > 0) {
                  LOG.warn("[atheria_ile] {} pixels de riviere/lac sans terre voisine, traites comme lagon", var65);
               }

               this.pixelsRiviere = var57;
               this.pixelsLac = var59;
               this.dRiviere = this.chanfreinMasque(var53);
               this.dLac = this.chanfreinMasque(var55);
               this.erosionForce = this.config.has("erosion_force") ? Math.max(0.0, Math.min(1.0, this.config.get("erosion_force").getAsDouble())) : 0.5;
               this.erosionPlat = this.config.has("erosion_plat") ? Math.max(0.0, Math.min(0.9, this.config.get("erosion_plat").getAsDouble())) : 0.4;
               this.rivieresAleatoires = this.config.has("rivieres_aleatoires") && this.config.get("rivieres_aleatoires").getAsBoolean();
               this.valleeRiviere = this.config.has("riviere_vallee_blocs") ? Math.max(16.0, this.config.get("riviere_vallee_blocs").getAsDouble()) : 150.0;
               this.rayonRiviere = this.config.has("riviere_lit_blocs") ? Math.max(4.0, this.config.get("riviere_lit_blocs").getAsDouble()) : 16.0;
               float[] var61 = this.chanfrein(true);
               float[] var66 = this.chanfrein(false);
               this.distance = new float[var50];

               for (int var71 = 0; var71 < var50; var71++) {
                  this.distance[var71] = this.terre(var71) ? var66[var71] - 0.5F : -(var61[var71] - 0.5F);
               }

               this.regionProche = new byte[var50];
               this.ileProche = new int[var50];
               Arrays.fill(this.ileProche, -1);
               int var72 = 0;

               for (int var75 = 0; var75 < var50; var75++) {
                  if (this.terre(var75) && this.ileProche[var75] < 0) {
                     ArrayDeque var80 = new ArrayDeque();
                     var80.add(var75);
                     this.ileProche[var75] = var72;

                     while (!var80.isEmpty()) {
                        int var87 = (Integer)var80.poll();
                        int var95 = var87 % this.w;
                        int var102 = var87 / this.w;
                        int[] var109 = new int[]{
                           var95 > 0 ? var87 - 1 : -1,
                           var95 < this.w - 1 ? var87 + 1 : -1,
                           var102 > 0 ? var87 - this.w : -1,
                           var102 < this.h - 1 ? var87 + this.w : -1
                        };

                        for (int var24 : var109) {
                           if (var24 >= 0 && this.terre(var24) && this.ileProche[var24] < 0) {
                              this.ileProche[var24] = var72;
                              var80.add(var24);
                           }
                        }
                     }

                     var72++;
                  }
               }

               boolean[] var76 = new boolean[var50];
               ArrayDeque var81 = new ArrayDeque();

               for (int var88 = 0; var88 < var50; var88++) {
                  if (this.terre(var88)) {
                     this.regionProche[var88] = (byte)(this.classe[var88] - 3);
                     var76[var88] = true;
                     var81.add(var88);
                  }
               }

               while (!var81.isEmpty()) {
                  int var89 = (Integer)var81.poll();
                  int var96 = var89 % this.w;
                  int var103 = var89 / this.w;
                  int[] var110 = new int[]{
                     var96 > 0 ? var89 - 1 : -1,
                     var96 < this.w - 1 ? var89 + 1 : -1,
                     var103 > 0 ? var89 - this.w : -1,
                     var103 < this.h - 1 ? var89 + this.w : -1
                  };

                  for (int var129 : var110) {
                     if (var129 >= 0 && !var76[var129]) {
                        var76[var129] = true;
                        this.regionProche[var129] = this.regionProche[var89];
                        this.ileProche[var129] = this.ileProche[var89];
                        var81.add(var129);
                     }
                  }
               }

               LOG.info("[atheria_ile] {} terres separees par la mer ; fondu des frontieres {} blocs", var72, this.fondu);
               byte[] var90 = null;
               float[] var97 = null;
               if (this.config.has("passages") && this.config.get("passages").isJsonArray()) {
                  for (JsonElement var111 : this.config.getAsJsonArray("passages")) {
                     JsonObject var115 = var111.getAsJsonObject();
                     if (var115.has("regions") && var115.has("biome") && !var115.get("biome").isJsonNull()) {
                        JsonArray var120 = var115.getAsJsonArray("regions");
                        int var125 = var120.size() == 2 ? this.regionNommee(var120.get(0).getAsString()) : -1;
                        int var130 = var120.size() == 2 ? this.regionNommee(var120.get(1).getAsString()) : -1;
                        if (var125 >= 0 && var130 >= 0 && var125 != var130) {
                           if (this.passageBiome.size() >= 120) {
                              LOG.warn("[atheria_ile] plus de 120 passages, les suivants sont ignores");
                              break;
                           }

                           double var25 = var115.has("largeur_blocs") ? Math.max(16.0, var115.get("largeur_blocs").getAsDouble()) : 96.0;
                           if (var90 == null) {
                              var90 = new byte[var50];
                              var97 = new float[var50];
                              Arrays.fill(var90, (byte)-1);
                              Arrays.fill(var97, Float.MAX_VALUE);
                           }

                           boolean[] var27 = new boolean[var50];
                           boolean[] var28 = new boolean[var50];

                           for (int var29 = 0; var29 < var50; var29++) {
                              if (this.terre(var29)) {
                                 int var30 = this.classe[var29] - 3;
                                 if (var30 == var125) {
                                    var27[var29] = true;
                                 } else if (var30 == var130) {
                                    var28[var29] = true;
                                 }
                              }
                           }

                           float[] var140 = this.chanfreinTerre(var27);
                           float[] var144 = this.chanfreinTerre(var28);
                           int var31 = this.passageBiome.size();

                           for (int var32 = 0; var32 < var50; var32++) {
                              float var33 = var27[var32] ? var144[var32] - 0.5F : (var28[var32] ? var140[var32] - 0.5F : Float.MAX_VALUE);
                              if ((double)(var33 * (float)this.bpp) < var25 * 1.2 && var33 < var97[var32]) {
                                 var97[var32] = var33;
                                 var90[var32] = (byte)var31;
                              }
                           }

                           this.passageBiome.add(var115.get("biome").getAsString());
                           this.passagePaire.add(new int[]{var125, var130});
                           this.passageLargeur.add(var25);
                        } else {
                           LOG.warn("[atheria_ile] passage {} : regions introuvables ou identiques, ignore", var120);
                        }
                     } else {
                        LOG.warn("[atheria_ile] passage incomplet ignore : {}", var115);
                     }
                  }
               }

               this.passageRegle = var90;
               this.passageDist = var97;
               JsonObject var105 = this.config.has("lagon") && this.config.get("lagon").isJsonObject() ? this.config.getAsJsonObject("lagon") : null;
               this.lagonBiome = texte(var105, "biome");
               this.recifBiome = texte(var105, "recif");
               this.passesBiome = texte(var105, "passes");
               this.passesLargeur = var105 != null && var105.has("passes_largeur_blocs")
                  ? Math.max(0.0, var105.get("passes_largeur_blocs").getAsDouble())
                  : 0.0;
               this.passesFond = var105 != null && var105.has("passes_continents")
                  ? Math.max(-0.45, Math.min(-0.2, var105.get("passes_continents").getAsDouble()))
                  : -0.3;
               LOG.info(
                  "[atheria_ile] {} biomes de passage, lagon {}, passes {} blocs", new Object[]{this.passageBiome.size(), this.lagonBiome, this.passesLargeur}
               );
               this.routes = Route.lire(this.config);

               for (Route var116 : this.routes) {
                  var116.pontsAuto(this);
               }

               this.lots = Lot.lire(this.config);
               this.volumes = Volumes.lire(this.config);
               int var113 = 64;

               for (Route var121 : this.routes) {
                  var113 = var121.margeStructures;
               }

               this.margeRoute = var113;
               this.chunksExclus = Exclusions.calculer(this.routes, this.lots, this.margeRoute);
               LOG.info(
                  "[atheria_ile] {} chunks exclus (routes a moins de {} blocs de l'axe, {} lots avec marge)",
                  new Object[]{this.chunksExclus.length, this.margeRoute, this.lots.size()}
               );
               ArrayList var118 = new ArrayList();
               if (this.config.has("zones_biome") && this.config.get("zones_biome").isJsonArray()) {
                  for (JsonElement var126 : this.config.getAsJsonArray("zones_biome")) {
                     if (var126.isJsonObject() && var126.getAsJsonObject().has("biome")) {
                        var118.add(var126.getAsJsonObject());
                     }
                  }
               }

               int var123 = var118.size();
               this.zoneX = new double[var123];
               this.zoneZ = new double[var123];
               this.zoneRayon = new double[var123];
               this.zoneBord = new double[var123];
               this.zoneRect = new boolean[var123];
               this.zoneX1 = new double[var123];
               this.zoneZ1 = new double[var123];
               this.zoneX2 = new double[var123];
               this.zoneZ2 = new double[var123];
               this.zoneBiome = new String[var123];
               this.zoneNom = new String[var123];
               this.zonePlage = new boolean[var123];
               this.zoneLacs = new boolean[var123];
               this.zoneVille = new boolean[var123];

               for (int var127 = 0; var127 < var123; var127++) {
                  JsonObject var131 = (JsonObject)var118.get(var127);
                  this.zoneX[var127] = var131.has("x") ? var131.get("x").getAsDouble() : 0.0;
                  this.zoneZ[var127] = var131.has("z") ? var131.get("z").getAsDouble() : 0.0;
                  this.zoneRayon[var127] = var131.has("rayon_blocs") ? Math.max(0.0, var131.get("rayon_blocs").getAsDouble()) : 0.0;
                  this.zoneRect[var127] = var131.has("forme") && "rectangle".equals(var131.get("forme").getAsString());
                  if (this.zoneRect[var127]) {
                     double var133 = var131.get("x1").getAsDouble();
                     double var136 = var131.get("z1").getAsDouble();
                     double var141 = var131.get("x2").getAsDouble();
                     double var148 = var131.get("z2").getAsDouble();
                     this.zoneX1[var127] = Math.min(var133, var141);
                     this.zoneX2[var127] = Math.max(var133, var141);
                     this.zoneZ1[var127] = Math.min(var136, var148);
                     this.zoneZ2[var127] = Math.max(var136, var148);
                     this.zoneX[var127] = (this.zoneX1[var127] + this.zoneX2[var127]) / 2.0;
                     this.zoneZ[var127] = (this.zoneZ1[var127] + this.zoneZ2[var127]) / 2.0;
                     this.zoneBord[var127] = var131.has("bord_blocs") ? Math.max(0.0, var131.get("bord_blocs").getAsDouble()) : 0.0;
                  } else {
                     this.zoneBord[var127] = var131.has("bord_blocs")
                        ? Math.max(0.0, Math.min(this.zoneRayon[var127], var131.get("bord_blocs").getAsDouble()))
                        : 0.0;
                  }

                  this.zoneBiome[var127] = var131.get("biome").getAsString();
                  this.zoneNom[var127] = var131.has("nom") ? var131.get("nom").getAsString() : "zone " + (var127 + 1);
                  this.zonePlage[var127] = !var131.has("plage") || var131.get("plage").isJsonNull() || var131.get("plage").getAsBoolean();
                  this.zoneLacs[var127] = var131.has("lacs") && !var131.get("lacs").isJsonNull() && var131.get("lacs").getAsBoolean();
                  this.zoneVille[var127] = var131.has("zone_ville") && !var131.get("zone_ville").isJsonNull() && var131.get("zone_ville").getAsBoolean();
                  if (this.zoneRect[var127]) {
                     LOG.info(
                        "[atheria_ile] zone de biome '{}' : {} sur le rectangle {},{} -> {},{} (bord {} vers l'exterieur, plage gardee {}, lacs {})",
                        new Object[]{
                           this.zoneNom[var127],
                           this.zoneBiome[var127],
                           (long)this.zoneX1[var127],
                           (long)this.zoneZ1[var127],
                           (long)this.zoneX2[var127],
                           (long)this.zoneZ2[var127],
                           (long)this.zoneBord[var127],
                           this.zonePlage[var127],
                           this.zoneLacs[var127]
                        }
                     );
                  } else {
                     LOG.info(
                        "[atheria_ile] zone de biome '{}' : {} sur {} blocs autour de {}, {} (bord {}, plage gardee {}, lacs {})",
                        new Object[]{
                           this.zoneNom[var127],
                           this.zoneBiome[var127],
                           (long)this.zoneRayon[var127],
                           (long)this.zoneX[var127],
                           (long)this.zoneZ[var127],
                           (long)this.zoneBord[var127],
                           this.zonePlage[var127],
                           this.zoneLacs[var127]
                        }
                     );
                  }
               }

               int var128 = this.config.has("lissage_relief_pixels") ? Math.max(0, this.config.get("lissage_relief_pixels").getAsInt()) : 8;
               float[] var132 = new float[var50];

               for (int var134 = 0; var134 < var50; var134++) {
                  var132[var134] = (float)this.regions.get(this.regionProche[var134] & 255).relief;
               }

               this.relief = this.flou(this.flou(var132, var128), var128);
               float[] var135 = new float[var50];
               float[] var26 = new float[var50];
               float[] var137 = new float[var50];

               for (int var138 = 0; var138 < var50; var138++) {
                  float[] var142 = PROFILS[indexCote(this.regions.get(this.regionProche[var138] & 255).cote)];
                  var135[var138] = var142[0];
                  var26[var138] = var142[1];
                  var137[var138] = var142[2];
               }

               int var139 = this.config.has("lissage_cotes_pixels") ? Math.max(0, this.config.get("lissage_cotes_pixels").getAsInt()) : 6;
               this.coteBas = this.flou(this.flou(var135, var139), var139);
               this.coteHaut = this.flou(this.flou(var26, var139), var139);
               this.cotePlafond = this.flou(this.flou(var137, var139), var139);
               float[] var143 = null;

               for (CarteIle.Region var149 : this.regions) {
                  if (var149.chenaux > 0.0) {
                     var143 = new float[var50];
                     break;
                  }
               }

               if (var143 != null) {
                  for (int var146 = 0; var146 < var50; var146++) {
                     var143[var146] = (float)this.regions.get(this.regionProche[var146] & 255).chenaux;
                  }

                  var143 = this.flou(this.flou(var143, var139), var139);
               }

               this.chenauxPx = var143;
               this.chenauxLargeur = this.config.has("chenaux_largeur") ? Math.max(0.005, this.config.get("chenaux_largeur").getAsDouble()) : 0.05;
               this.chenauxFond = this.config.has("chenaux_continents")
                  ? Math.max(-0.3, Math.min(-0.16, this.config.get("chenaux_continents").getAsDouble()))
                  : -0.18;
               String var147 = this.config.has("relief_image") && !this.config.get("relief_image").isJsonNull()
                  ? this.config.get("relief_image").getAsString()
                  : "relief.png";
               float[] var150 = null;
               Path var151 = var1.resolve(var147);
               if (Files.isRegularFile(var151)) {
                  BufferedImage var152 = ImageIO.read(var151.toFile());
                  if (var152 == null) {
                     LOG.warn("[atheria_ile] {} n'est pas une image : relief de Tectonic garde", var147);
                  } else if (var152.getWidth() == this.w && var152.getHeight() == this.h) {
                     var150 = new float[var50];

                     for (int var34 = 0; var34 < this.h; var34++) {
                        for (int var35 = 0; var35 < this.w; var35++) {
                           int var36 = var152.getRGB(var35, var34);
                           var150[var34 * this.w + var35] = (float)((var36 >> 16 & 0xFF) + (var36 >> 8 & 0xFF) + (var36 & 0xFF)) / 765.0F;
                        }
                     }
                  } else {
                     LOG.warn(
                        "[atheria_ile] {} fait {}x{} au lieu de {}x{} : relief de Tectonic garde",
                        new Object[]{var147, var152.getWidth(), var152.getHeight(), this.w, this.h}
                     );
                  }
               } else {
                  LOG.info("[atheria_ile] pas de {} : relief de Tectonic garde (seulement le relief par region)", var147);
               }

               this.hauteur = var150;
               LOG.info(
                  "[atheria_ile] rivieres dessinees {} px, lacs {} px, relief dessine {}, rivieres aleatoires {}",
                  new Object[]{var57, var59, var150 != null, this.rivieresAleatoires}
               );
               JsonObject var153 = this.config.has("relief_naturel") && this.config.get("relief_naturel").isJsonObject()
                  ? this.config.getAsJsonObject("relief_naturel")
                  : null;
               boolean var154 = var153 != null && (!var153.has("actif") || var153.get("actif").getAsBoolean());
               this.rnWarp = var154 ? nombre(var153, "deformation_cote_blocs", 0.0) : 0.0;
               this.rnCote = var154 ? nombre(var153, "cote_fractale_blocs", 0.0) : 0.0;
               this.rnMicro = var154 ? nombre(var153, "micro_relief", 0.0) : 0.0;
               this.rnMeandre = var154 ? nombre(var153, "meandres_blocs", 0.0) : 0.0;
               this.rnLargeurVar = var154 ? Math.max(0.0, Math.min(0.8, nombre(var153, "largeur_riviere_variation", 0.0))) : 0.0;
               this.rnTransition = var154 ? nombre(var153, "transition_regions_blocs", 0.0) : 0.0;
               this.rnWarpLarge = var154 ? nombre(var153, "deformation_cote_large_blocs", 0.0) : 0.0;
               this.rnCoteFine = var154 ? nombre(var153, "cote_fractale_fine_blocs", 0.0) : 0.0;
               this.rnCriques = var154 ? nombre(var153, "criques_blocs", 0.0) : 0.0;
               this.rnFalaise = var154 ? nombre(var153, "falaises_calcaire", 0.0) : 0.0;
               this.rnAiguilles = var154 ? nombre(var153, "aiguilles_calcaire", 0.0) : 0.0;
               this.rnLagonPente = var154 ? nombre(var153, "lagon_pente", 0.0) : 0.0;
               this.rnPassesMeandre = var154 ? nombre(var153, "passes_meandres_blocs", 0.0) : 0.0;
               this.rnFalaise3d = var154 ? nombre(var153, "falaises_3d", 0.0) : 0.0;
               this.rnRecif = var154 ? nombre(var153, "recif_remontee", 0.0) : 0.0;
               this.rnRecifPlafond = var154 ? nombre(var153, "recif_plafond_y", 0.0) : 0.0;
               this.rnBancs = var154 ? Math.max(0.0, Math.min(1.0, nombre(var153, "riviere_bancs", 0.0))) : 0.0;
               this.rnDelta = var154 ? Math.max(0.0, nombre(var153, "riviere_delta_blocs", 0.0)) : 0.0;
               this.rnSols = var154 ? Math.max(0.0, Math.min(1.0, nombre(var153, "sols_taches", 0.0))) : 0.0;
               this.rnDebris = var154 ? Math.max(0.0, Math.min(0.2, nombre(var153, "debris_par_chunk", 0.0))) : 0.0;
               double var155 = var154 ? nombre(var153, "berges_douces_blocs", 0.0) : 0.0;
               this.rnBerges = var155 > 0.0 ? Math.max(3.0, Math.min(8.0, var155)) : 0.0;
               this.rnLagonBiome = var154 ? (double)(nombre(var153, "lagon_biome_force", 0.0) > 0.0 ? 1 : 0) : 0.0;
               this.rnLagonStrict = var154 ? (double)(nombre(var153, "lagon_plafond_strict", 0.0) > 0.0 ? 1 : 0) : 0.0;
               this.rnLagonVie = var154 ? Math.max(0.0, Math.min(1.0, nombre(var153, "lagon_vie", 0.0))) : 0.0;
               this.rnLacsHorsLots = var154 ? nombre(var153, "lacs_hors_lots", 0.0) : 0.0;
               this.rnLaveHorsVolcan = var154 ? nombre(var153, "lave_hors_volcan", 0.0) : 0.0;
               this.rnFonduDoux = var154 ? Math.max(0.0, Math.min(1.0, nombre(var153, "fondu_doux", 0.0))) : 0.0;
               this.rnVegMarges = var154 ? Math.max(0.0, Math.min(1.0, nombre(var153, "vegetation_marges", 0.0))) : 0.0;
               this.rnSculpturesExactes = var154 ? (double)(nombre(var153, "sculptures_exactes", 0.0) > 0.0 ? 1 : 0) : 0.0;
               this.rnFonduBordBruite = var154 ? Math.max(0.0, Math.min(1.0, nombre(var153, "fondu_bord_bruite", 0.0))) : 0.0;
               this.rnOceanChaud = var154 ? (double)(nombre(var153, "ocean_chaud", 0.0) > 0.0 ? 1 : 0) : 0.0;
               if (this.rnOceanChaud > 0.0) {
                  LOG.info("[atheria_ile] 0.9.6h : oceans froids et geles remplaces par l'ocean tiede");
               }

               if (this.rnSculpturesExactes > 0.0 || this.rnFonduBordBruite > 0.0) {
                  LOG.info("[atheria_ile] 0.9.6h : lieux sculptes au bloc pres {}, bord bruite des fondus {}", this.rnSculpturesExactes, this.rnFonduBordBruite);
               }

               this.rnIlotsChauds = var154 ? Math.max(0.0, Math.min(64.0, nombre(var153, "ilots_chauds", 0.0))) : 0.0;
               if (this.rnIlotsChauds > 0.0) {
                  LOG.info("[atheria_ile] 0.9.6d : ilots de sable chauds, anneau {} blocs", this.rnIlotsChauds);
               }

               this.rnSculpturesChaudes = var154 && nombre(var153, "sculptures_chaudes", 0.0) > 0.0;
               this.rnLagonPoissons = var154 ? Math.max(0.0, Math.min(3.0, nombre(var153, "lagon_poissons", 0.0))) : 0.0;
               if (this.rnLagonPoissons > 0.0) {
                  LOG.info("[atheria_ile] 0.9.6f : bancs de poissons du lagon, {} par chunk", this.rnLagonPoissons);
               }

               if (this.rnSculpturesChaudes) {
                  LOG.info("[atheria_ile] 0.9.6e : lieux sculptes sans biome froid");
               }

               if (this.rnFonduDoux > 0.0 || this.rnVegMarges > 0.0) {
                  LOG.info("[atheria_ile] 0.9.6c : fondu doux {}, vegetation dans les marges et fondus {}", this.rnFonduDoux, this.rnVegMarges);
               }

               if (this.rnLacsHorsLots > 0.0 || this.rnLaveHorsVolcan > 0.0) {
                  LOG.info("[atheria_ile] 0.9.6 : lacs hors lots {}, lave de surface hors Ile du volcan {}", this.rnLacsHorsLots, this.rnLaveHorsVolcan);
               }

               this.rnDebrisTaille = var154 ? (double)(nombre(var153, "debris_grands", 0.0) > 0.0 ? 1 : 0) : 0.0;
               if (var154 && var153.has("sculptures")) {
                  for (JsonElement var162 : var153.getAsJsonArray("sculptures")) {
                     JsonObject var37 = var162.getAsJsonObject();

                     try {
                        BufferedImage var38 = ImageIO.read(var1.resolve(var37.get("hauteur").getAsString()).toFile());
                        BufferedImage var39 = ImageIO.read(var1.resolve(var37.get("masque").getAsString()).toFile());
                        int var40 = var38.getWidth();
                        int var41 = var38.getHeight();
                        float[] var42 = new float[var40 * var41];
                        float[] var43 = new float[var40 * var41];

                        for (int var44 = 0; var44 < var41; var44++) {
                           for (int var45 = 0; var45 < var40; var45++) {
                              var42[var44 * var40 + var45] = (float)var38.getRaster().getSample(var45, var44, 0) / 256.0F;
                              var43[var44 * var40 + var45] = (float)var39.getRaster().getSample(var45, var44, 0) / 255.0F;
                           }
                        }

                        this.sculptures
                           .add(
                              new CarteIle.Sculpture(
                                 var37.has("nom") ? var37.get("nom").getAsString() : "?",
                                 var37.get("x0").getAsInt(),
                                 var37.get("z0").getAsInt(),
                                 var40,
                                 var41,
                                 var42,
                                 var43,
                                 var37.has("palmiers") ? var37.get("palmiers").getAsInt() : 0,
                                 var37.has("arbre") ? var37.get("arbre").getAsString() : "ecologics:coconut_tree"
                              )
                           );
                        this.sculptures.get(this.sculptures.size() - 1).ilot = !var37.has("ilot") || var37.get("ilot").getAsBoolean();
                        if (var37.has("biome_terre")) {
                           this.sculptures.get(this.sculptures.size() - 1).biomeTerre = var37.get("biome_terre").getAsString();
                        }

                        if (var37.has("biomes_remplaces")) {
                           for (Entry var173 : var37.getAsJsonObject("biomes_remplaces").entrySet()) {
                              this.sculptures.get(this.sculptures.size() - 1)
                                 .biomesRemplaces
                                 .put((String)var173.getKey(), ((JsonElement)var173.getValue()).getAsString());
                           }
                        }

                        LOG.info(
                           "[atheria_ile] 0.9.5d : sculpture '{}' {}x{} en {},{}",
                           new Object[]{
                              var37.has("nom") ? var37.get("nom").getAsString() : "?", var40, var41, var37.get("x0").getAsInt(), var37.get("z0").getAsInt()
                           }
                        );
                     } catch (Exception var48) {
                        LOG.error("[atheria_ile] sculpture illisible : {}", var48.toString());
                     }
                  }
               }

               if (var154 && var153.has("ilots_sable")) {
                  for (JsonElement var163 : var153.getAsJsonArray("ilots_sable")) {
                     JsonArray var167 = var163.getAsJsonArray();
                     this.ilotsSable.add(new double[]{var167.get(0).getAsDouble(), var167.get(1).getAsDouble(), var167.get(2).getAsDouble()});
                  }
               }

               this.rnFalHMin = var153 != null ? nombre(var153, "falaises_hauteur_min_blocs", 8.0) : 8.0;
               this.rnFalHMax = var153 != null ? nombre(var153, "falaises_hauteur_max_blocs", 25.0) : 25.0;
               this.detailsDensite = var154 ? Math.max(0.0, nombre(var153, "details_par_chunk", 0.0)) : 0.0;
               this.villesLcDossier = var153 != null && var153.has("villes_lc_dossier")
                  ? var153.get("villes_lc_dossier").getAsString()
                  : "kubejs/data/lostcities/lostcities/predefinedcities";
               this.villesLcMarge = var153 != null ? nombre(var153, "villes_lc_marge_blocs", 32.0) : 32.0;
               this.zonesLibres = new ArrayList<>();
               this.bassins = new ArrayList<>();
               if (var153 != null && var153.has("bassins_mer")) {
                  for (JsonElement var164 : var153.getAsJsonArray("bassins_mer")) {
                     JsonObject var168 = var164.getAsJsonObject();
                     String var171 = var168.has("axe") ? var168.get("axe").getAsString() : "x";
                     this.bassins
                        .add(
                           new double[]{
                              (double)var168.get("x1").getAsInt(),
                              (double)var168.get("z1").getAsInt(),
                              (double)var168.get("x2").getAsInt(),
                              (double)var168.get("z2").getAsInt(),
                              var168.get("fond_debut").getAsDouble(),
                              var168.get("fond_fin").getAsDouble(),
                              "z".equals(var171) ? 1.0 : 0.0,
                              var168.has("eau_y") ? (double)var168.get("eau_y").getAsInt() : 62.0
                           }
                        );
                  }
               }

               this.zonesForme = new ArrayList<>();
               if (var153 != null && var153.has("zones_forme")) {
                  for (JsonElement var165 : var153.getAsJsonArray("zones_forme")) {
                     JsonArray var169 = var165.getAsJsonArray();
                     this.zonesForme
                        .add(new double[]{var169.get(0).getAsDouble(), var169.get(1).getAsDouble(), var169.get(2).getAsDouble(), var169.get(3).getAsDouble()});
                  }
               }

               if (var153 != null && var153.has("zones_relief_libres")) {
                  for (JsonElement var166 : var153.getAsJsonArray("zones_relief_libres")) {
                     JsonArray var170 = var166.getAsJsonArray();
                     this.zonesLibres.add(new int[]{var170.get(0).getAsInt(), var170.get(1).getAsInt(), var170.get(2).getAsInt(), var170.get(3).getAsInt()});
                  }
               }

               if (var154) {
                  this.construireProtection();
               }

               String var161 = var154 ? texte(var153, "erosion_delta") : null;
               if (var161 != null && this.config.has("relief_bake")) {
                  LOG.warn("[atheria_ile] relief_bake actif : erosion_delta ignore (le bake mesure le relief de base)");
                  var161 = null;
               }

               if (var161 != null) {
                  this.chargerDelta(var1.resolve(var161));
               }

               LOG.info(
                  "[atheria_ile] relief naturel {} : deformation {} blocs, cote fractale {} blocs, micro-relief {}, meandres {} blocs, largeur rivieres +-{}, transitions {} blocs",
                  new Object[]{var154 ? "ACTIF" : "inactif", this.rnWarp, this.rnCote, this.rnMicro, this.rnMeandre, this.rnLargeurVar, this.rnTransition}
               );
               LOG.info(
                  "[atheria_ile] cotes v3 : warp large {} blocs, cote fine {} blocs, criques {} blocs, falaises {}, aiguilles {}, pente du lagon {}, meandres des passes {} blocs",
                  new Object[]{this.rnWarpLarge, this.rnCoteFine, this.rnCriques, this.rnFalaise, this.rnAiguilles, this.rnLagonPente, this.rnPassesMeandre}
               );
               LOG.info(
                  "[atheria_ile] falaises 3D de la Cote calcaire : {} (hauteur {} a {} blocs), remontee du recif {}, plafond du recif et du lagon Y {}",
                  new Object[]{this.rnFalaise3d, this.rnFalHMin, this.rnFalHMax, this.rnRecif, this.rnRecifPlafond}
               );
               LOG.info(
                  "[atheria_ile] nature 0.9.4 : bancs de sable {}, delta {} blocs, sols en taches {}, debris {} par chunk",
                  new Object[]{this.rnBancs, this.rnDelta, this.rnSols, this.rnDebris}
               );
               LOG.info("[atheria_ile] nature 0.9.4f : berges douces {} blocs (0 = inactif)", this.rnBerges);
               if (!this.bassins.isEmpty()) {
                  LOG.info("[atheria_ile] 0.9.4h : {} bassin(s) de mer (port)", this.bassins.size());
               }

               LOG.info(
                  "[atheria_ile] 0.9.5 : biome du lagon force {}, plafond strict {}, ilots de sable {}, lagon vivant {}, debris grands {}",
                  new Object[]{this.rnLagonBiome, this.rnLagonStrict, this.ilotsSable.size(), this.rnLagonVie, this.rnDebrisTaille}
               );
            }
         }
      }
   }

   private void chargerDelta(Path var1) {
      if (!Files.isRegularFile(var1)) {
         LOG.warn("[atheria_ile] delta d'erosion absent ({}) : relief v2", var1.getFileName());
      } else {
         try (DataInputStream var2 = new DataInputStream(new BufferedInputStream(Files.newInputStream(var1), 65536))) {
            if (var2.readInt() != 1096045124) {
               throw new IllegalStateException("entete");
            }

            int var3 = var2.readInt();
            int var4 = var2.readInt();
            int var5 = var2.readInt();
            int var6 = var2.readInt();
            int var7 = var2.readInt();
            short[] var8 = new short[var6 * var7];

            for (int var9 = 0; var9 < var8.length; var9++) {
               var8[var9] = var2.readShort();
            }

            this.dX0 = var3;
            this.dZ0 = var4;
            this.dPas = var5;
            this.dW = var6;
            this.dH = var7;
            this.delta = var8;
            LOG.info("[atheria_ile] delta d'erosion {} : {}x{} pas {} blocs depuis {},{}", new Object[]{var1.getFileName(), var6, var7, var5, var3, var4});
         } catch (Exception var12) {
            LOG.error("[atheria_ile] delta d'erosion illisible {} : {} (relief v2 garde)", var1.getFileName(), var12.toString());
            this.delta = null;
         }
      }
   }

   private double dv(int var1, int var2) {
      var1 = Math.max(0, Math.min(this.dW - 1, var1));
      var2 = Math.max(0, Math.min(this.dH - 1, var2));
      return (double)this.delta[var2 * this.dW + var1];
   }

   private static double cr(double var0, double var2, double var4, double var6, double var8) {
      return var2 + 0.5 * var8 * (var4 - var0 + var8 * (2.0 * var0 - 5.0 * var2 + 4.0 * var4 - var6 + var8 * (3.0 * (var2 - var4) + var6 - var0)));
   }

   public double deltaRelief(int var1, int var2) {
      if (this.delta == null) {
         return 0.0;
      } else {
         double var3 = ((double)var1 + 0.5 - (double)this.dX0) / (double)this.dPas;
         double var5 = ((double)var2 + 0.5 - (double)this.dZ0) / (double)this.dPas;
         if (!(var3 < -1.0) && !(var5 < -1.0) && !(var3 > (double)this.dW) && !(var5 > (double)this.dH)) {
            double var7 = this.forceDelta((double)var1, (double)var2);
            if (var7 <= 0.0) {
               return 0.0;
            } else {
               int var9 = (int)Math.floor(var3);
               int var10 = (int)Math.floor(var5);
               double var11 = var3 - (double)var9;
               double var13 = var5 - (double)var10;
               double[] var15 = new double[4];

               for (int var16 = 0; var16 < 4; var16++) {
                  var15[var16] = cr(
                     this.dv(var9 - 1, var10 - 1 + var16),
                     this.dv(var9, var10 - 1 + var16),
                     this.dv(var9 + 1, var10 - 1 + var16),
                     this.dv(var9 + 2, var10 - 1 + var16),
                     var11
                  );
               }

               return var7 * cr(var15[0], var15[1], var15[2], var15[3], var13) / 32.0;
            }
         } else {
            return 0.0;
         }
      }
   }

   public boolean aDelta() {
      return this.delta != null;
   }

   public double poidsForme(int var1, int var2) {
      double var3 = 0.0;

      for (double[] var6 : this.zonesForme) {
         double var7 = Math.hypot((double)var1 + 0.5 - var6[0], (double)var2 + 0.5 - var6[1]);
         if (!(var7 >= var6[3])) {
            double var9 = var7 <= var6[2] ? 1.0 : 1.0 - (var7 - var6[2]) / (var6[3] - var6[2]);
            var3 = Math.max(var3, var9 * var9 * (3.0 - 2.0 * var9));
         }
      }

      return var3;
   }

   public double hauteurCible(int var1, int var2) {
      double var3 = IleChamp.hauteurNaturelleBicubique(var1, var2);
      return Double.isNaN(var3) ? var3 : var3 + this.deltaRelief(var1, var2);
   }

   private static double nombre(JsonObject var0, String var1, double var2) {
      return var0.has(var1) && !var0.get(var1).isJsonNull() ? var0.get(var1).getAsDouble() : var2;
   }

   private List<double[]> villesLc() {
      ArrayList var1 = new ArrayList();
      if (this.villesLcDossier == null) {
         return var1;
      } else {
         Path var2 = FMLPaths.GAMEDIR.get().resolve(this.villesLcDossier);
         if (!Files.isDirectory(var2)) {
            LOG.warn("[atheria_ile] relief naturel : dossier des villes Lost Cities absent ({})", var2);
            return var1;
         } else {
            try (Stream<Path> var3 = Files.list(var2)) {
               for (Path var5 : (Iterable<Path>)var3::iterator) {
                  if (var5.toString().endsWith(".json")) {
                     try (BufferedReader var6 = Files.newBufferedReader(var5, StandardCharsets.UTF_8)) {
                        JsonObject var7 = JsonParser.parseReader(var6).getAsJsonObject();
                        if (!var7.has("dimension") || "minecraft:overworld".equals(var7.get("dimension").getAsString())) {
                           var1.add(
                              new double[]{
                                 (double)(var7.get("chunkx").getAsInt() * 16 + 8),
                                 (double)(var7.get("chunkz").getAsInt() * 16 + 8),
                                 var7.has("radius") ? var7.get("radius").getAsDouble() : 448.0
                              }
                           );
                        }
                     } catch (Exception var12) {
                        LOG.warn("[atheria_ile] ville Lost Cities illisible {} : {}", var5.getFileName(), var12.toString());
                     }
                  }
               }
            } catch (Exception var14) {
               LOG.warn("[atheria_ile] dossier des villes Lost Cities illisible : {}", var14.toString());
            }

            return var1;
         }
      }
   }

   private void construireProtection() {
      this.pgX0 = (int)Math.floor(this.origineX / 16.0) - 2;
      this.pgZ0 = (int)Math.floor(this.origineZ / 16.0) - 2;
      this.pgW = (int)Math.ceil((double)(this.w * this.bpp) / 16.0) + 5;
      this.pgH = (int)Math.ceil((double)(this.h * this.bpp) / 16.0) + 5;
      float var1 = 1.0E9F;
      float[] var2 = new float[this.pgW * this.pgH];
      Arrays.fill(var2, var1);
      List var3 = Exclusions.zonesVilles(this, new ArrayList<>());
      int var4 = var3.size();
      float[] var5 = this.zonesLibres.isEmpty() ? null : new float[this.pgW * this.pgH];
      if (var5 != null) {
         Arrays.fill(var5, var1);
      }

      int var6 = 0;

      for (int var7 = 0; var7 < this.zoneRect.length; var7++) {
         if (this.zoneRect[var7]) {
            var3.add(
               new int[]{
                  (int)Math.floor(this.zoneX1[var7]), (int)Math.floor(this.zoneZ1[var7]), (int)Math.ceil(this.zoneX2[var7]), (int)Math.ceil(this.zoneZ2[var7])
               }
            );
         }
      }

      List var22 = this.villesLc();
      int var8 = 0;

      for (int var9 = 0; var9 < this.pgH; var9++) {
         for (int var10 = 0; var10 < this.pgW; var10++) {
            int var11 = this.pgX0 + var10;
            int var12 = this.pgZ0 + var9;
            boolean var13 = this.chunkExclu(var11, var12) || this.volumes != null && this.volumes.chunkTouche(var11, var12);

            for (int var14 = 0; !var13 && var14 < var22.size(); var14++) {
               double[] var15 = (double[])var22.get(var14);
               double var16 = (double)(var11 * 16 + 8) - var15[0];
               double var18 = (double)(var12 * 16 + 8) - var15[1];
               double var20 = var15[2] + this.villesLcMarge + 12.0;
               var13 = var16 * var16 + var18 * var18 <= var20 * var20;
            }

            boolean var24 = false;
            boolean var25 = false;

            for (int var26 = 0; !var13 && var26 < var3.size(); var26++) {
               int[] var17 = (int[])var3.get(var26);
               boolean var29 = var11 * 16 + 15 >= var17[0] && var11 * 16 < var17[2] && var12 * 16 + 15 >= var17[1] && var12 * 16 < var17[3];
               if (var29 && var26 < var4) {
                  var24 = true;
               } else if (var29) {
                  var13 = true;
               }
            }

            if (var5 != null && var24 && !var13) {
               for (int[] var28 : this.zonesLibres) {
                  if (var11 * 16 + 8 >= var28[0] && var11 * 16 + 8 < var28[2] && var12 * 16 + 8 >= var28[1] && var12 * 16 + 8 < var28[3]) {
                     var25 = true;
                     break;
                  }
               }
            }

            if (var5 != null && (var13 || var24 && !var25)) {
               var5[var9 * this.pgW + var10] = 0.0F;
               var6++;
            }

            var13 = var13 || var24;
            if (var13) {
               var2[var9 * this.pgW + var10] = 0.0F;
               var8++;
            }
         }
      }

      this.chanfrein(var2);
      if (var5 != null) {
         this.chanfrein(var5);
         this.protegeDeltaDist = var5;
         LOG.info(
            "[atheria_ile] relief : {} zones de relief libre (Friches levees pour le delta seul), {} chunks proteges pour le delta",
            this.zonesLibres.size(),
            var6
         );
      }

      this.protegeDist = var2;
      LOG.info(
         "[atheria_ile] relief naturel : {} chunks proteges (routes, lots, villes, zones, volumes, {} villes Lost Cities rayon + {} blocs), {} boites de villes/zones",
         new Object[]{var8, var22.size(), this.villesLcMarge, var3.size()}
      );
   }

   private void chanfrein(float[] var1) {
      float var2 = 16.0F;
      float var3 = 22.627F;

      for (int var4 = 0; var4 < this.pgH; var4++) {
         for (int var5 = 0; var5 < this.pgW; var5++) {
            int var6 = var4 * this.pgW + var5;
            float var7 = var1[var6];
            if (var5 > 0) {
               var7 = Math.min(var7, var1[var6 - 1] + var2);
            }

            if (var4 > 0) {
               var7 = Math.min(var7, var1[var6 - this.pgW] + var2);
               if (var5 > 0) {
                  var7 = Math.min(var7, var1[var6 - this.pgW - 1] + var3);
               }

               if (var5 < this.pgW - 1) {
                  var7 = Math.min(var7, var1[var6 - this.pgW + 1] + var3);
               }
            }

            var1[var6] = var7;
         }
      }

      for (int var8 = this.pgH - 1; var8 >= 0; var8--) {
         for (int var9 = this.pgW - 1; var9 >= 0; var9--) {
            int var10 = var8 * this.pgW + var9;
            float var11 = var1[var10];
            if (var9 < this.pgW - 1) {
               var11 = Math.min(var11, var1[var10 + 1] + var2);
            }

            if (var8 < this.pgH - 1) {
               var11 = Math.min(var11, var1[var10 + this.pgW] + var2);
               if (var9 < this.pgW - 1) {
                  var11 = Math.min(var11, var1[var10 + this.pgW + 1] + var3);
               }

               if (var9 > 0) {
                  var11 = Math.min(var11, var1[var10 + this.pgW - 1] + var3);
               }
            }

            var1[var10] = var11;
         }
      }
   }

   public static int fondBassin(double[] var0, int var1, int var2) {
      double var3 = var0[6] == 1.0
         ? ((double)var2 - var0[1]) / Math.max(1.0, var0[3] - 1.0 - var0[1])
         : ((double)var1 - var0[0]) / Math.max(1.0, var0[2] - 1.0 - var0[0]);
      return (int)Math.round(var0[4] + (var0[5] - var0[4]) * Math.max(0.0, Math.min(1.0, var3)));
   }

   public double distanceCarteBrute(int var1, int var2) {
      return this.distanceBlocsBrute((double)var1, (double)var2);
   }

   public boolean dansIlotSable(int var1, int var2) {
      for (double[] var4 : this.ilotsSable) {
         double var5 = (double)var1 - var4[0];
         double var7 = (double)var2 - var4[1];
         if (var5 * var5 + var7 * var7 <= var4[2] * var4[2]) {
            return true;
         }
      }

      return false;
   }

   public boolean dansIlotSable(int var1, int var2, double var3) {
      for (double[] var6 : this.ilotsSable) {
         double var7 = (double)var1 - var6[0];
         double var9 = (double)var2 - var6[1];
         double var11 = var6[2] + var3;
         if (var7 * var7 + var9 * var9 <= var11 * var11) {
            return true;
         }
      }

      return false;
   }

   public double[] bassinA(int var1, int var2) {
      for (double[] var4 : this.bassins) {
         if ((double)var1 >= var4[0] && (double)var1 < var4[2] && (double)var2 >= var4[1] && (double)var2 < var4[3]) {
            return var4;
         }
      }

      return null;
   }

   public boolean bordBassin(int var1, int var2, int var3) {
      if (this.bassinA(var1, var2) != null) {
         return false;
      } else {
         for (double[] var5 : this.bassins) {
            if ((double)var1 >= var5[0] - (double)var3
               && (double)var1 < var5[2] + (double)var3
               && (double)var2 >= var5[1] - (double)var3
               && (double)var2 < var5[3] + (double)var3) {
               return true;
            }
         }

         return false;
      }
   }

   List<int[]> zonesLibres() {
      return this.zonesLibres;
   }

   double forceNaturel(double var1, double var3) {
      return this.force(this.protegeDist, var1, var3);
   }

   double forceDelta(double var1, double var3) {
      return this.force(this.protegeDeltaDist != null ? this.protegeDeltaDist : this.protegeDist, var1, var3);
   }

   private double force(float[] var1, double var2, double var4) {
      if (var1 == null) {
         return 0.0;
      } else {
         double var6 = var2 / 16.0 - (double)this.pgX0 - 0.5;
         double var8 = var4 / 16.0 - (double)this.pgZ0 - 0.5;
         int var10 = (int)Math.floor(var6);
         int var11 = (int)Math.floor(var8);
         if (var10 >= 0 && var11 >= 0 && var10 < this.pgW - 1 && var11 < this.pgH - 1) {
            double var12 = var6 - (double)var10;
            double var14 = var8 - (double)var11;
            int var16 = var11 * this.pgW + var10;
            double var17 = ((double)var1[var16] * (1.0 - var12) + (double)var1[var16 + 1] * var12) * (1.0 - var14)
               + ((double)var1[var16 + this.pgW] * (1.0 - var12) + (double)var1[var16 + this.pgW + 1] * var12) * var14;
            return lisse(16.0, 96.0, var17);
         } else {
            return 1.0;
         }
      }
   }

   private double deformationDomaine(double var1, double var3, int var5) {
      long var6 = 300L + 10L * (long)var5;
      double var8 = (
            0.55 * this.bruit(var1 / 230.0, var3 / 230.0, var6)
               + 0.3 * this.bruit(var1 / 88.0, var3 / 88.0, var6 + 1L)
               + 0.15 * this.bruit(var1 / 31.0, var3 / 31.0, var6 + 2L)
         )
         * this.rnWarp;
      if (this.rnWarpLarge > 0.0) {
         var8 += (0.65 * this.bruit(var1 / 700.0, var3 / 700.0, var6 + 3L) + 0.35 * this.bruit(var1 / 1600.0, var3 / 1600.0, var6 + 4L)) * this.rnWarpLarge;
      }

      return var8;
   }

   private static String texte(JsonObject var0, String var1) {
      return var0 != null && var0.has(var1) && !var0.get(var1).isJsonNull() ? var0.get(var1).getAsString() : null;
   }

   int regionNommee(String var1) {
      for (int var2 = 0; var2 < this.regions.size(); var2++) {
         if (this.regions.get(var2).nom.equals(var1)) {
            return var2;
         }
      }

      for (int var3 = 0; var3 < this.regions.size(); var3++) {
         if (this.regions.get(var3).nom.startsWith(var1)) {
            return var3;
         }
      }

      return -1;
   }

   public int[][] centresRegions() {
      int[][] var1 = this.centres;
      if (var1 != null) {
         return var1;
      } else {
         synchronized (this) {
            if (this.centres != null) {
               return this.centres;
            } else {
               int var3 = this.w * this.h;
               var1 = new int[this.regions.size()][];

               for (int var4 = 0; var4 < var1.length; var4++) {
                  CarteIle.Region var5 = this.regions.get(var4);
                  if (var5.repere != null) {
                     var1[var4] = (int[])var5.repere.clone();
                  } else {
                     boolean[] var6 = new boolean[var3];

                     for (int var7 = 0; var7 < var3; var7++) {
                        var6[var7] = !this.terre(var7) || this.classe[var7] - 3 != var4;
                     }

                     float[] var14 = this.chanfreinMasque(var6);
                     int var8 = -1;
                     float var9 = 0.0F;

                     for (int var10 = 0; var10 < var3; var10++) {
                        if (!var6[var10] && var14[var10] > var9) {
                           var9 = var14[var10];
                           var8 = var10;
                        }
                     }

                     if (var8 >= 0) {
                        var1[var4] = new int[]{
                           (int)Math.round(this.origineX + ((double)(var8 % this.w) + 0.5) * (double)this.bpp),
                           (int)Math.round(this.origineZ + ((double)(var8 / this.w) + 0.5) * (double)this.bpp)
                        };
                     }
                  }
               }

               this.centres = var1;
               return var1;
            }
         }
      }
   }

   private float[] chanfreinTerre(boolean[] var1) {
      int var2 = this.w * this.h;
      float var3 = 1.0E9F;
      float[] var4 = new float[var2];

      for (int var5 = 0; var5 < var2; var5++) {
         var4[var5] = var1[var5] ? 0.0F : var3;
      }

      for (int var9 = 0; var9 < this.h; var9++) {
         for (int var6 = 0; var6 < this.w; var6++) {
            int var7 = var9 * this.w + var6;
            if (!this.terre(var7)) {
               var4[var7] = var3;
            } else {
               float var8 = var4[var7];
               if (var6 > 0) {
                  var8 = Math.min(var8, var4[var7 - 1] + 1.0F);
               }

               if (var9 > 0) {
                  var8 = Math.min(var8, var4[var7 - this.w] + 1.0F);
                  if (var6 > 0) {
                     var8 = Math.min(var8, var4[var7 - this.w - 1] + 1.4142F);
                  }

                  if (var6 < this.w - 1) {
                     var8 = Math.min(var8, var4[var7 - this.w + 1] + 1.4142F);
                  }
               }

               var4[var7] = var8;
            }
         }
      }

      for (int var10 = this.h - 1; var10 >= 0; var10--) {
         for (int var11 = this.w - 1; var11 >= 0; var11--) {
            int var12 = var10 * this.w + var11;
            if (this.terre(var12)) {
               float var13 = var4[var12];
               if (var11 < this.w - 1) {
                  var13 = Math.min(var13, var4[var12 + 1] + 1.0F);
               }

               if (var10 < this.h - 1) {
                  var13 = Math.min(var13, var4[var12 + this.w] + 1.0F);
                  if (var11 < this.w - 1) {
                     var13 = Math.min(var13, var4[var12 + this.w + 1] + 1.4142F);
                  }

                  if (var11 > 0) {
                     var13 = Math.min(var13, var4[var12 + this.w - 1] + 1.4142F);
                  }
               }

               var4[var12] = var13;
            }
         }
      }

      return var4;
   }

   private float[] chanfreinMasque(boolean[] var1) {
      int var2 = this.w * this.h;
      float var3 = 1.0E9F;
      float[] var4 = new float[var2];

      for (int var5 = 0; var5 < var2; var5++) {
         var4[var5] = var1[var5] ? 0.0F : var3;
      }

      for (int var9 = 0; var9 < this.h; var9++) {
         for (int var6 = 0; var6 < this.w; var6++) {
            int var7 = var9 * this.w + var6;
            float var8 = var4[var7];
            if (var6 > 0) {
               var8 = Math.min(var8, var4[var7 - 1] + 1.0F);
            }

            if (var9 > 0) {
               var8 = Math.min(var8, var4[var7 - this.w] + 1.0F);
               if (var6 > 0) {
                  var8 = Math.min(var8, var4[var7 - this.w - 1] + 1.4142F);
               }

               if (var6 < this.w - 1) {
                  var8 = Math.min(var8, var4[var7 - this.w + 1] + 1.4142F);
               }
            }

            var4[var7] = var8;
         }
      }

      for (int var10 = this.h - 1; var10 >= 0; var10--) {
         for (int var12 = this.w - 1; var12 >= 0; var12--) {
            int var13 = var10 * this.w + var12;
            float var14 = var4[var13];
            if (var12 < this.w - 1) {
               var14 = Math.min(var14, var4[var13 + 1] + 1.0F);
            }

            if (var10 < this.h - 1) {
               var14 = Math.min(var14, var4[var13 + this.w] + 1.0F);
               if (var12 < this.w - 1) {
                  var14 = Math.min(var14, var4[var13 + this.w + 1] + 1.4142F);
               }

               if (var12 > 0) {
                  var14 = Math.min(var14, var4[var13 + this.w - 1] + 1.4142F);
               }
            }

            var4[var13] = var14;
         }
      }

      for (int var11 = 0; var11 < var2; var11++) {
         if (var4[var11] >= var3) {
            var4[var11] = (float)(this.w + this.h);
         }
      }

      return var4;
   }

   private boolean terre(int var1) {
      return this.classe[var1] >= 3;
   }

   private float[] chanfrein(boolean var1) {
      int var2 = this.w * this.h;
      float var3 = 1.0E9F;
      float[] var4 = new float[var2];

      for (int var5 = 0; var5 < var2; var5++) {
         var4[var5] = this.terre(var5) == var1 ? 0.0F : var3;
      }

      for (int var9 = 0; var9 < this.h; var9++) {
         for (int var6 = 0; var6 < this.w; var6++) {
            int var7 = var9 * this.w + var6;
            float var8 = var4[var7];
            if (var6 > 0) {
               var8 = Math.min(var8, var4[var7 - 1] + 1.0F);
            }

            if (var9 > 0) {
               var8 = Math.min(var8, var4[var7 - this.w] + 1.0F);
               if (var6 > 0) {
                  var8 = Math.min(var8, var4[var7 - this.w - 1] + 1.4142F);
               }

               if (var6 < this.w - 1) {
                  var8 = Math.min(var8, var4[var7 - this.w + 1] + 1.4142F);
               }
            }

            var4[var7] = var8;
         }
      }

      for (int var10 = this.h - 1; var10 >= 0; var10--) {
         for (int var12 = this.w - 1; var12 >= 0; var12--) {
            int var13 = var10 * this.w + var12;
            float var14 = var4[var13];
            if (var12 < this.w - 1) {
               var14 = Math.min(var14, var4[var13 + 1] + 1.0F);
            }

            if (var10 < this.h - 1) {
               var14 = Math.min(var14, var4[var13 + this.w] + 1.0F);
               if (var12 < this.w - 1) {
                  var14 = Math.min(var14, var4[var13 + this.w + 1] + 1.4142F);
               }

               if (var12 > 0) {
                  var14 = Math.min(var14, var4[var13 + this.w - 1] + 1.4142F);
               }
            }

            var4[var13] = var14;
         }
      }

      for (int var11 = 0; var11 < var2; var11++) {
         if (var4[var11] >= var3) {
            var4[var11] = (float)(this.w + this.h);
         }
      }

      return var4;
   }

   private float[] flou(float[] var1, int var2) {
      if (var2 <= 0) {
         return var1;
      } else {
         float[] var3 = new float[var1.length];
         float[] var4 = new float[var1.length];

         for (int var5 = 0; var5 < this.h; var5++) {
            for (int var6 = 0; var6 < this.w; var6++) {
               float var7 = 0.0F;
               int var8 = 0;

               for (int var9 = -var2; var9 <= var2; var9++) {
                  int var10 = var6 + var9;
                  if (var10 >= 0 && var10 < this.w) {
                     var7 += var1[var5 * this.w + var10];
                     var8++;
                  }
               }

               var3[var5 * this.w + var6] = var7 / (float)var8;
            }
         }

         for (int var11 = 0; var11 < this.h; var11++) {
            for (int var12 = 0; var12 < this.w; var12++) {
               float var13 = 0.0F;
               int var14 = 0;

               for (int var15 = -var2; var15 <= var2; var15++) {
                  int var16 = var11 + var15;
                  if (var16 >= 0 && var16 < this.h) {
                     var13 += var3[var16 * this.w + var12];
                     var14++;
                  }
               }

               var4[var11 * this.w + var12] = var13 / (float)var14;
            }
         }

         return var4;
      }
   }

   private double bilineaire(float[] var1, double var2, double var4) {
      double var6 = var2 - 0.5;
      double var8 = var4 - 0.5;
      int var10 = (int)Math.floor(var6);
      int var11 = (int)Math.floor(var8);
      double var12 = var6 - (double)var10;
      double var14 = var8 - (double)var11;
      double var16 = this.val(var1, var10, var11);
      double var18 = this.val(var1, var10 + 1, var11);
      double var20 = this.val(var1, var10, var11 + 1);
      double var22 = this.val(var1, var10 + 1, var11 + 1);
      return (var16 * (1.0 - var12) + var18 * var12) * (1.0 - var14) + (var20 * (1.0 - var12) + var22 * var12) * var14;
   }

   private double val(float[] var1, int var2, int var3) {
      var2 = Math.max(0, Math.min(this.w - 1, var2));
      var3 = Math.max(0, Math.min(this.h - 1, var3));
      return (double)var1[var3 * this.w + var2];
   }

   public double distanceBlocs(double var1, double var3) {
      double var5 = !(this.rnWarp > 0.0) && !(this.rnCote > 0.0) ? 0.0 : this.forceNaturel(var1, var3);
      if (!(var5 > 0.0)) {
         return this.distanceBlocsBrute(var1, var3);
      } else {
         double var21 = var1 + var5 * this.deformationDomaine(var1, var3, 0);
         var3 += var5 * this.deformationDomaine(var1, var3, 1);
         double var11 = this.distanceBlocsBrute(var21, var3);
         if ((!(this.rnCote <= 0.0) || !(this.rnCriques <= 0.0)) && !(Math.abs(var11) > Math.max(this.rnCote * 6.0, this.rnCriques * 4.0))) {
            double var13 = 0.5 * this.bruit(var1 / 61.0, var3 / 61.0, 321L)
               + 0.3 * this.bruit(var1 / 23.0, var3 / 23.0, 322L)
               + 0.2 * this.bruit(var1 / 8.7, var3 / 8.7, 323L);
            double var15 = var11;
            if (this.rnCote > 0.0 && Math.abs(var11) <= this.rnCote * 6.0) {
               if (this.rnCoteFine > 0.0) {
                  var13 += this.rnCoteFine / this.rnCote * this.bruit(var1 / 3.3, var3 / 3.3, 324L);
               }

               var15 = var11 + var5 * this.rnCote * var13 * (1.0 - lisse(this.rnCote * 3.0, this.rnCote * 6.0, Math.abs(var11)));
            }

            if (this.rnCriques > 0.0) {
               double var17 = this.bruit(var1 / 47.0, var3 / 47.0, 325L) + 0.35 * this.bruit(var1 / 17.0, var3 / 17.0, 326L);
               double var19 = Math.max(0.0, (var17 - 0.42) / 0.58);
               var15 -= var5 * this.rnCriques * var19 * var19 * (1.0 - lisse(this.rnCriques * 2.0, this.rnCriques * 4.0, Math.abs(var11)));
            }

            return var15;
         } else {
            return var11;
         }
      }
   }

   private double distanceBlocsBrute(double var1, double var3) {
      double var5 = (var1 - this.origineX) / (double)this.bpp;
      double var7 = (var3 - this.origineZ) / (double)this.bpp;
      double var9 = this.bilineaire(this.distance, var5, var7) * (double)this.bpp;
      double var11 = Math.max(0.0, Math.max(-var5, var5 - (double)this.w));
      double var13 = Math.max(0.0, Math.max(-var7, var7 - (double)this.h));
      double var15 = Math.hypot(var11, var13) * (double)this.bpp;
      return var15 > 0.0 ? Math.min(var9, 0.0) - var15 : var9;
   }

   public int classeA(double var1, double var3) {
      if (this.rnWarp > 0.0) {
         double var5 = this.forceNaturel(var1, var3);
         if (var5 > 0.0) {
            double var7 = var1;
            var1 += var5 * this.deformationDomaine(var1, var3, 0);
            var3 += var5 * this.deformationDomaine(var7, var3, 1);
         }
      }

      int var11 = (int)Math.floor((var1 - this.origineX) / (double)this.bpp);
      int var6 = (int)Math.floor((var3 - this.origineZ) / (double)this.bpp);
      return var11 >= 0 && var6 >= 0 && var11 < this.w && var6 < this.h ? this.classe[var6 * this.w + var11] : 0;
   }

   private static double courbe(double var0) {
      if (var0 <= D_PTS[0]) {
         return V_PTS[0];
      } else {
         for (int var2 = 1; var2 < D_PTS.length; var2++) {
            if (var0 <= D_PTS[var2]) {
               double var3 = (var0 - D_PTS[var2 - 1]) / (D_PTS[var2] - D_PTS[var2 - 1]);
               return V_PTS[var2 - 1] + var3 * (V_PTS[var2] - V_PTS[var2 - 1]);
            }
         }

         return V_PTS[V_PTS.length - 1];
      }
   }

   static double lisse(double var0, double var2, double var4) {
      double var6 = Math.max(0.0, Math.min(1.0, (var4 - var0) / (var2 - var0)));
      return var6 * var6 * (3.0 - 2.0 * var6);
   }

   public double continents(int var1, int var2, double var3) {
      double var5 = this.distanceBlocs((double)var1, (double)var2);
      double var7 = courbe(var5);
      int var9 = this.classeA((double)var1, (double)var2);
      if (var9 == 1) {
         var7 = Math.max(var7, -0.22);
      } else if (var9 == 2) {
         var7 = Math.max(var7, -0.185);
      }

      double var10 = !(this.rnWarp > 0.0) && !(this.rnMicro > 0.0) && !(this.rnMeandre > 0.0) ? 0.0 : this.forceNaturel((double)var1, (double)var2);
      double var12 = (double)var1;
      double var14 = (double)var2;
      if (var10 > 0.0 && this.rnWarp > 0.0) {
         var12 = (double)var1 + var10 * this.deformationDomaine((double)var1, (double)var2, 0);
         var14 = (double)var2 + var10 * this.deformationDomaine((double)var1, (double)var2, 1);
      }

      double var16 = (var12 - this.origineX) / (double)this.bpp;
      double var18 = (var14 - this.origineZ) / (double)this.bpp;
      double var20 = lisse(-40.0, 250.0, var5);
      var7 += this.bilineaire(this.relief, var16, var18) * var20;
      if (this.hauteur != null) {
         var7 += 0.32 * this.bilineaire(this.hauteur, var16, var18) * var20;
      }

      var7 += (var5 > 0.0 ? 0.06 : 0.02) * Math.max(-1.0, Math.min(1.0, var3));
      if (var9 == 1 || var9 == 2) {
         var7 = Math.min(var7, var9 == 1 ? -0.19 : -0.17);
         if (var9 == 1 && var10 > 0.0 && this.rnLagonPente > 0.0) {
            var7 = Math.min(
               var7, -0.19 - var10 * this.rnLagonPente * lisse(-6.0, -280.0, var5) * (0.85 + 0.15 * this.bruit((double)var1 / 90.0, (double)var2 / 90.0, 411L))
            );
         }

         if (var9 == 2 && var10 > 0.0 && this.rnRecif > 0.0) {
            var7 = Math.max(var7, Math.min(-0.158, -0.17 + var10 * this.rnRecif * (0.6 + 0.4 * this.bruit((double)var1 / 23.0, (double)var2 / 23.0, 412L))));
         }

         double var49 = this.passe(var1, var2, var5);
         if (var49 > 0.0) {
            var7 = Math.min(var7, var7 + (this.passesFond - var7) * var49);
         }
      } else if (var5 > 0.0) {
         double var22 = this.bilineaire(this.coteBas, var16, var18);
         double var24 = this.bilineaire(this.coteHaut, var16, var18);
         double var26 = this.bilineaire(this.cotePlafond, var16, var18);
         double var28 = var22 + (var24 - var22) * lisse(0.0, 500.0, var5);
         double var30 = var26 + 0.12 * lisse(400.0, 1400.0, var5);
         double var32 = 0.0;
         if (var10 > 0.0 && this.rnMicro > 0.0) {
            var32 = 0.45 * this.bruit((double)var1 / 70.0, (double)var2 / 70.0, 341L)
               + 0.3 * this.bruit((double)var1 / 29.0, (double)var2 / 29.0, 342L)
               + 0.15 * this.bruit((double)var1 / 13.0, (double)var2 / 13.0, 343L)
               + 0.1 * Math.abs(this.bruit((double)var1 / 150.0, (double)var2 / 150.0, 344L));
            double var34 = var10 * this.rnMicro * var32 * lisse(4.0, 70.0, var5);
            var7 += var34;
            var28 += var34;
            var30 += var34;
         }

         if (var10 > 0.0 && this.rnMicro > 0.0) {
            double var52 = var10 * this.rnMicro * 0.6;
            var7 = 0.5 * (var7 + var28 + Math.sqrt((var7 - var28) * (var7 - var28) + var52 * var52));
            if (var26 < 1.0) {
               var7 = 0.5 * (var7 + var30 - Math.sqrt((var7 - var30) * (var7 - var30) + var52 * var52));
            }
         } else {
            var7 = Math.max(var7, var28);
            if (var26 < 1.0) {
               var7 = Math.min(var7, var30);
            }
         }

         if (var10 > 0.0 && this.rnFalaise > 0.0 && var5 < 90.0 && this.estCalcaire(var1, var2)) {
            var7 += var10
               * this.rnFalaise
               * lisse(0.0, 10.0, var5)
               * (1.0 - lisse(55.0, 90.0, var5))
               * (0.7 + 0.3 * this.bruit((double)var1 / 60.0, (double)var2 / 60.0, 401L));
         }

         if (this.chenauxPx != null) {
            double var53 = this.bilineaire(this.chenauxPx, var16, var18);
            if (var53 > 0.01) {
               double var36 = this.chenauxLargeur * var53 * (1.0 - 0.6 * lisse(0.0, 1500.0, var5));
               double var38 = Math.abs(
                  this.bruit((double)var1 / 260.0, (double)var2 / 260.0, 81L) + 0.45 * this.bruit((double)var1 / 80.0, (double)var2 / 80.0, 82L)
               );
               double var40 = var38 < var36 ? 1.0 - lisse(0.0, var36, var38) : 0.0;
               double var42 = this.bruit((double)var1 / 110.0, (double)var2 / 110.0, 83L);
               double var44 = 0.62 - 0.15 * var53 * (1.0 - lisse(0.0, 1500.0, var5));
               if (var42 > var44) {
                  var40 = Math.max(var40, Math.min(1.0, (var42 - var44) * 8.0));
               }

               if (var40 > 0.0) {
                  var7 = Math.min(var7, var7 + (this.chenauxFond - var7) * var40 * Math.min(1.0, var53));
               }
            }
         }

         double var54 = this.riviereBlocs((double)var1, (double)var2, var10, var16, var18);
         double var55 = this.rayonRiviereA((double)var1, (double)var2, var10);
         if (var54 < this.valleeRiviere) {
            var7 = Math.min(var7, -0.125 + (var7 + 0.125) * lisse(var55, this.valleeRiviere, var54));
         }

         double var56 = this.bilineaire(this.dLac, var16, var18) * (double)this.bpp;
         if (var56 < 90.0) {
            var7 = Math.min(var7, -0.2 + (var7 + 0.2) * lisse(0.0, 90.0, var56));
         }
      } else if (var10 > 0.0 && this.rnAiguilles > 0.0 && var5 > -50.0 && var5 < -5.0 && this.estCalcaire(var1, var2)) {
         double var48 = this.bruit((double)var1 / 11.0, (double)var2 / 11.0, 402L) + 0.25 * this.bruit((double)var1 / 4.0, (double)var2 / 4.0, 403L);
         double var50 = Math.max(0.0, (var48 - 0.78) / 0.22) * lisse(-50.0, -15.0, var5);
         if (var50 > 0.0) {
            var7 = Math.max(var7, var7 + (-0.1 - var7) * Math.min(1.0, var10 * this.rnAiguilles * var50));
         }
      }

      return var7;
   }

   boolean estCalcaire(int var1, int var2) {
      if (this.regionCalcaire == -2) {
         this.regionCalcaire = this.regionNommee("Côte calcaire");
      }

      return this.regionCalcaire >= 0 && (this.regionPassage(var1, var2) & 0xFF) == this.regionCalcaire;
   }

   double passe(int var1, int var2, double var3) {
      if (!(this.passesLargeur <= 0.0) && !(var3 > -60.0)) {
         double var5 = (double)var1;
         double var7 = (double)var2;
         double var9 = 1.0;
         if (this.rnPassesMeandre > 0.0) {
            double var11 = this.forceNaturel((double)var1, (double)var2);
            if (var11 > 0.0) {
               var5 += var11
                  * this.rnPassesMeandre
                  * (0.7 * this.bruit((double)var1 / 260.0, (double)var2 / 260.0, 421L) + 0.3 * this.bruit((double)var1 / 90.0, (double)var2 / 90.0, 422L));
               var7 += var11
                  * this.rnPassesMeandre
                  * (0.7 * this.bruit((double)var1 / 260.0, (double)var2 / 260.0, 423L) + 0.3 * this.bruit((double)var1 / 90.0, (double)var2 / 90.0, 424L));
               var9 = 1.0 + 0.4 * var11 * this.bruit((double)var1 / 200.0, (double)var2 / 200.0, 425L);
            }
         }

         double var15 = Math.abs(this.bruit(var5 / 1400.0, var7 / 1400.0, 71L) + 0.3 * this.bruit(var5 / 380.0, var7 / 380.0, 72L));
         double var13 = this.passesLargeur * var9 / 1400.0;
         return var15 >= var13 ? 0.0 : (1.0 - lisse(0.0, var13, var15)) * lisse(-60.0, -180.0, var3);
      } else {
         return 0.0;
      }
   }

   public boolean dansPasse(int var1, int var2) {
      int var3 = this.classeA((double)var1, (double)var2);
      return var3 != 1 && var3 != 2 ? false : this.passe(var1, var2, this.distanceBlocs((double)var1, (double)var2)) > 0.5;
   }

   public double erosion(int var1, int var2, double var3) {
      if (this.hauteur == null) {
         return var3;
      } else {
         double var5 = ((double)var1 - this.origineX) / (double)this.bpp;
         double var7 = ((double)var2 - this.origineZ) / (double)this.bpp;
         double var9 = this.distanceBlocs((double)var1, (double)var2);
         if (var9 < -200.0) {
            return var3;
         } else {
            double var11 = this.bilineaire(this.hauteur, var5, var7);
            double var13 = 0.05 + this.erosionPlat * (1.0 - var11);
            double var15 = Math.abs(var3);
            double var17 = var3 < 0.0 ? -1.0 : 1.0;
            double var19 = this.erosionForce * lisse(-200.0, 0.0, var9);
            return var17 * (var15 + (var13 - var15) * var19);
         }
      }
   }

   public double cretes(int var1, int var2, double var3) {
      double var5 = ((double)var1 - this.origineX) / (double)this.bpp;
      double var7 = ((double)var2 - this.origineZ) / (double)this.bpp;
      double var9 = Math.abs(var3);
      double var11 = var3 < 0.0 ? -1.0 : 1.0;
      double var13 = this.rivieresAleatoires ? var3 : var11 * (0.15 + 0.85 * var9);
      if (this.pixelsRiviere == 0) {
         return var13;
      } else {
         double var15 = !(this.rnMeandre > 0.0) && !(this.rnLargeurVar > 0.0) ? 0.0 : this.forceNaturel((double)var1, (double)var2);
         double var17 = this.riviereBlocs((double)var1, (double)var2, var15, var5, var7);
         double var19 = this.rayonRiviereA((double)var1, (double)var2, var15);
         if (var17 < var19 * 4.0) {
            var13 *= lisse(var19 * 0.5, var19 * 4.0, var17);
         }

         return var13;
      }
   }

   private static long melange(long var0) {
      var0 = (var0 ^ var0 >>> 33) * -49064778989728563L;
      var0 = (var0 ^ var0 >>> 33) * -4265267296055464877L;
      return var0 ^ var0 >>> 33;
   }

   private double hash01(long var1, long var3, long var5) {
      long var7 = melange(this.graine * -7046029254386353131L + var1 * 7146057691288625177L + var3 * 2232777461L + var5);
      return (double)(var7 >>> 11) * 1.110223E-16F;
   }

   double bruit(double var1, double var3, long var5) {
      int var7 = (int)Math.floor(var1);
      int var8 = (int)Math.floor(var3);
      double var9 = var1 - (double)var7;
      double var11 = var3 - (double)var8;
      var9 = var9 * var9 * (3.0 - 2.0 * var9);
      var11 = var11 * var11 * (3.0 - 2.0 * var11);
      double var13 = this.hash01((long)var7, (long)var8, var5);
      double var15 = this.hash01((long)(var7 + 1), (long)var8, var5);
      double var17 = this.hash01((long)var7, (long)(var8 + 1), var5);
      double var19 = this.hash01((long)(var7 + 1), (long)(var8 + 1), var5);
      return ((var13 * (1.0 - var9) + var15 * var9) * (1.0 - var11) + (var17 * (1.0 - var9) + var19 * var9) * var11) * 2.0 - 1.0;
   }

   public int zoneBiome(int var1, int var2) {
      for (int var3 = 0; var3 < this.zoneX.length; var3++) {
         if (this.zoneRect[var3]) {
            double var4 = Math.max(Math.max(this.zoneX1[var3] - (double)var1, 0.0), (double)(var1 + 1) - this.zoneX2[var3]);
            double var6 = Math.max(Math.max(this.zoneZ1[var3] - (double)var2, 0.0), (double)(var2 + 1) - this.zoneZ2[var3]);
            if (var4 == 0.0 && var6 == 0.0) {
               return var3;
            }

            if (!(var4 >= this.zoneBord[var3]) && !(var6 >= this.zoneBord[var3])) {
               double var8 = Math.sqrt(var4 * var4 + var6 * var6);
               double var10 = this.zoneBord[var3]
                  * (
                     0.5
                        + 0.5
                           * (
                              0.65 * this.bruit((double)var1 / 90.0, (double)var2 / 90.0, 900L + 2L * (long)var3)
                                 + 0.35 * this.bruit((double)var1 / 33.0, (double)var2 / 33.0, 901L + 2L * (long)var3)
                           )
                  );
               if (var8 < var10) {
                  return var3;
               }
            }
         } else {
            double var14 = (double)var1 - this.zoneX[var3];
            double var15 = (double)var2 - this.zoneZ[var3];
            double var16 = this.zoneRayon[var3] + this.zoneBord[var3];
            double var17 = var14 * var14 + var15 * var15;
            if (!(var17 > var16 * var16)) {
               double var12 = this.zoneRayon[var3]
                  + this.zoneBord[var3]
                     * (
                        0.65 * this.bruit((double)var1 / 90.0, (double)var2 / 90.0, 900L + 2L * (long)var3)
                           + 0.35 * this.bruit((double)var1 / 33.0, (double)var2 / 33.0, 901L + 2L * (long)var3)
                     );
               if (var17 < var12 * var12) {
                  return var3;
               }
            }
         }
      }

      return -1;
   }

   public int region(int var1, int var2) {
      return this.regionPassage(var1, var2) & 0xFF;
   }

   public int regionPassage(int var1, int var2) {
      double var3 = (double)var1
         + (this.bruit((double)var1 / 96.0, (double)var2 / 96.0, 11L) + 0.5 * this.bruit((double)var1 / 37.0, (double)var2 / 37.0, 12L)) * this.deformation;
      double var5 = (double)var2
         + (this.bruit((double)var1 / 96.0, (double)var2 / 96.0, 21L) + 0.5 * this.bruit((double)var1 / 37.0, (double)var2 / 37.0, 22L)) * this.deformation;
      if (this.rnTransition > 0.0) {
         double var7 = this.forceNaturel((double)var1, (double)var2);
         if (var7 > 0.0) {
            var3 += var7
               * this.rnTransition
               * (0.7 * this.bruit((double)var1 / 330.0, (double)var2 / 330.0, 391L) + 0.3 * this.bruit((double)var1 / 140.0, (double)var2 / 140.0, 392L));
            var5 += var7
               * this.rnTransition
               * (0.7 * this.bruit((double)var1 / 330.0, (double)var2 / 330.0, 393L) + 0.3 * this.bruit((double)var1 / 140.0, (double)var2 / 140.0, 394L));
         }
      }

      int var13 = this.indexPixel(var3, var5);
      int var8 = this.regionMelangee(var1, var2, var3, var5, var13);
      if (this.passageRegle == null) {
         return var8;
      } else {
         byte var9 = this.passageRegle[var13];
         if (var9 < 0) {
            return var8;
         } else {
            int[] var10 = this.passagePaire.get(var9);
            if (var8 != var10[0] && var8 != var10[1]) {
               return var8;
            } else {
               double var11 = this.passageLargeur.get(var9) * (0.95 + 0.25 * this.bruit((double)var1 / 90.0, (double)var2 / 90.0, 61L));
               return (double)(this.passageDist[var13] * (float)this.bpp) < var11 ? var8 | var9 + 1 << 8 : var8;
            }
         }
      }
   }

   private int regionMelangee(int var1, int var2, double var3, double var5, int var7) {
      int var8 = this.regionProche[var7] & 255;
      if (this.fondu <= 0.0) {
         return var8;
      } else {
         double var9 = var3 + this.bruit((double)var1 / 48.0, (double)var2 / 48.0, 51L) * this.tailleFondu * 0.6;
         double var11 = var5 + this.bruit((double)var1 / 48.0, (double)var2 / 48.0, 52L) * this.tailleFondu * 0.6;
         long var13 = (long)Math.floor(var9 / this.tailleFondu);
         long var15 = (long)Math.floor(var11 / this.tailleFondu);
         double var17 = (this.hash01(var13, var15, 53L) * 2.0 - 1.0) * this.fondu;
         double var19 = (this.hash01(var13, var15, 54L) * 2.0 - 1.0) * this.fondu;
         int var21 = this.indexPixel(var3 + var17, var5 + var19);
         return this.ileProche[var21] != this.ileProche[var7] ? var8 : this.regionProche[var21] & 0xFF;
      }
   }

   private int indexPixel(double var1, double var3) {
      int var5 = (int)Math.floor((var1 - this.origineX) / (double)this.bpp);
      int var6 = (int)Math.floor((var3 - this.origineZ) / (double)this.bpp);
      var5 = Math.max(0, Math.min(this.w - 1, var5));
      var6 = Math.max(0, Math.min(this.h - 1, var6));
      return var6 * this.w + var5;
   }

   public double tirageCellule(int var1, int var2, int var3, int var4) {
      double var5 = (double)var1 + this.bruit((double)var1 / 64.0, (double)var2 / 64.0, 31L) * (double)var3 * 0.25;
      double var7 = (double)var2 + this.bruit((double)var1 / 64.0, (double)var2 / 64.0, 32L) * (double)var3 * 0.25;
      int var9 = (int)Math.floor(var5 / (double)var3);
      int var10 = (int)Math.floor(var7 / (double)var3);
      double var11 = Double.MAX_VALUE;
      long var13 = 0L;
      long var15 = 0L;

      for (int var17 = -1; var17 <= 1; var17++) {
         for (int var18 = -1; var18 <= 1; var18++) {
            long var19 = (long)(var9 + var17);
            long var21 = (long)(var10 + var18);
            double var23 = ((double)var19 + this.hash01(var19, var21, 41L)) * (double)var3;
            double var25 = ((double)var21 + this.hash01(var19, var21, 42L)) * (double)var3;
            double var27 = (var23 - var5) * (var23 - var5) + (var25 - var7) * (var25 - var7);
            if (var27 < var11) {
               var11 = var27;
               var13 = var19;
               var15 = var21;
            }
         }
      }

      return this.hash01(var13, var15, (long)(50 + var4));
   }

   public static final class Region {
      public final String nom;
      public final List<String> biomes = new ArrayList<>();
      public final List<Integer> poids = new ArrayList<>();
      public final String montagne;
      public final double relief;
      public final int cellule;
      public final int couleur;
      public String plage;
      public boolean plageDefinie;
      public String cote = "plage";
      public double chenaux;
      public final List<String> taches = new ArrayList<>();
      public final List<Double> tachesPart = new ArrayList<>();
      public final List<Integer> tachesTaille = new ArrayList<>();
      public String titre;
      public String sousTitre;
      public int[] repere;
      public final List<String> grottes = new ArrayList<>();
      public final List<Integer> grottesPoids = new ArrayList<>();

      Region(String var1, String var2, double var3, int var5, int var6) {
         this.nom = var1;
         this.montagne = var2;
         this.relief = var3;
         this.cellule = Math.max(32, var5);
         this.couleur = var6;
      }
   }

   public static final class Sculpture {
      public final String nom;
      public final int x0;
      public final int z0;
      public final int w;
      public final int h;
      public final int palmiers;
      public final float[] haut;
      public final float[] masque;
      public final String arbre;
      public boolean ilot = true;
      public String biomeTerre;
      public final Map<String, String> biomesRemplaces = new LinkedHashMap<>();

      Sculpture(String var1, int var2, int var3, int var4, int var5, float[] var6, float[] var7, int var8, String var9) {
         this.nom = var1;
         this.x0 = var2;
         this.z0 = var3;
         this.w = var4;
         this.h = var5;
         this.haut = var6;
         this.masque = var7;
         this.palmiers = var8;
         this.arbre = var9;
      }
   }
}

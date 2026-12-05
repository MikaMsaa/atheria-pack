package fr.atheria.ile;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.List;

public final class Lot {
   public final String nom;
   public final int x1;
   public final int z1;
   public final int x2;
   public final int z2;
   public final int marge;

   Lot(String var1, int var2, int var3, int var4, int var5, int var6) {
      this.nom = var1;
      this.x1 = Math.min(var2, var4);
      this.x2 = Math.max(var2, var4);
      this.z1 = Math.min(var3, var5);
      this.z2 = Math.max(var3, var5);
      this.marge = var6;
   }

   public boolean contient(int var1, int var2) {
      return var1 >= this.x1 && var1 < this.x2 && var2 >= this.z1 && var2 < this.z2;
   }

   public int cx0() {
      return Math.floorDiv(this.x1 - this.marge, 16);
   }

   public int cx1() {
      return Math.floorDiv(this.x2 + this.marge - 1, 16);
   }

   public int cz0() {
      return Math.floorDiv(this.z1 - this.marge, 16);
   }

   public int cz1() {
      return Math.floorDiv(this.z2 + this.marge - 1, 16);
   }

   static List<Lot> lire(JsonObject var0) {
      ArrayList var1 = new ArrayList();
      if (var0.has("lots") && var0.get("lots").isJsonArray()) {
         for (JsonElement var3 : var0.getAsJsonArray("lots")) {
            if (var3.isJsonObject()) {
               JsonObject var4 = var3.getAsJsonObject();
               Lot var5 = new Lot(
                  var4.has("nom") ? var4.get("nom").getAsString() : "lot " + (var1.size() + 1),
                  var4.get("x1").getAsInt(),
                  var4.get("z1").getAsInt(),
                  var4.get("x2").getAsInt(),
                  var4.get("z2").getAsInt(),
                  var4.has("marge_blocs") ? Math.max(0, var4.get("marge_blocs").getAsInt()) : 16
               );
               CarteIle.LOG
                  .info(
                     "[atheria_ile] lot '{}' : {},{} -> {},{} (x2,z2 exclus), marge {}", new Object[]{var5.nom, var5.x1, var5.z1, var5.x2, var5.z2, var5.marge}
                  );
               var1.add(var5);
            }
         }

         return var1;
      } else {
         return var1;
      }
   }
}

package fr.atheria.ile;

import io.netty.buffer.ByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload.Type;
import net.minecraft.resources.ResourceLocation;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;
import net.neoforged.neoforge.network.registration.PayloadRegistrar;

public final class ReseauIle {
   public static final int REGION = 0;
   public static final int VILLE = 1;
   public static final int LIEU = 2;
   public static final int STYLE_DEFAUT = 0;
   public static final int STYLE_CENTRE_TRAITS = 1;
   public static final int STYLE_BAS_GAUCHE = 2;
   public static final int STYLE_CENTRE_SOULIGNE = 3;
   public static final int COULEUR_DEFAUT = -1;
   public static volatile ReseauIle.Client CLIENT;

   private ReseauIle() {
   }

   static void enregistrer(RegisterPayloadHandlersEvent var0) {
      PayloadRegistrar var1 = var0.registrar("2").optional();
      var1.playToClient(ReseauIle.TitreLieu.TYPE, ReseauIle.TitreLieu.CODEC, (var0x, var1x) -> {
         ReseauIle.Client var2 = CLIENT;
         if (var2 != null) {
            var2.titre(var0x);
         }
      });
   }

   public interface Client {
      void titre(ReseauIle.TitreLieu var1);
   }

   public static record TitreLieu(String titre, String sousTitre, int genre, int style, int couleurTitre, int couleurTraits, String ornement)
      implements CustomPacketPayload {
      public static final Type<ReseauIle.TitreLieu> TYPE = new Type(ResourceLocation.fromNamespaceAndPath("atheria_ile", "titre_lieu"));
      public static final StreamCodec<ByteBuf, ReseauIle.TitreLieu> CODEC = StreamCodec.of(
         (var0, var1) -> {
            ByteBufCodecs.STRING_UTF8.encode(var0, var1.titre());
            ByteBufCodecs.STRING_UTF8.encode(var0, var1.sousTitre());
            ByteBufCodecs.VAR_INT.encode(var0, var1.genre());
            ByteBufCodecs.VAR_INT.encode(var0, var1.style());
            ByteBufCodecs.INT.encode(var0, var1.couleurTitre());
            ByteBufCodecs.INT.encode(var0, var1.couleurTraits());
            ByteBufCodecs.STRING_UTF8.encode(var0, var1.ornement());
         },
         var0 -> new ReseauIle.TitreLieu(
               (String)ByteBufCodecs.STRING_UTF8.decode(var0),
               (String)ByteBufCodecs.STRING_UTF8.decode(var0),
               (Integer)ByteBufCodecs.VAR_INT.decode(var0),
               (Integer)ByteBufCodecs.VAR_INT.decode(var0),
               (Integer)ByteBufCodecs.INT.decode(var0),
               (Integer)ByteBufCodecs.INT.decode(var0),
               (String)ByteBufCodecs.STRING_UTF8.decode(var0)
            )
      );

      public Type<? extends CustomPacketPayload> type() {
         return TYPE;
      }
   }
}

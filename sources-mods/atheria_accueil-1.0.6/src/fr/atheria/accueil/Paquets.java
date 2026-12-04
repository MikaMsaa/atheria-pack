package fr.atheria.accueil;

import io.netty.buffer.ByteBuf;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.ResourceLocation;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;
import net.neoforged.neoforge.network.registration.PayloadRegistrar;

/** Messages serveur vers client. Les gestionnaires appellent fr.atheria.accueil.client.ClientAccueil, jamais chargé sur le serveur. */
public final class Paquets {
    private Paquets() {}

    /** Réveil : écran noir puis paupières qui s'ouvrent, pendant {@code ticks}. */
    public record Reveil(int ticks) implements CustomPacketPayload {
        public static final Type<Reveil> TYPE = new Type<>(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "reveil"));
        public static final StreamCodec<ByteBuf, Reveil> CODEC = ByteBufCodecs.VAR_INT.map(Reveil::new, Reveil::ticks);
        @Override public Type<Reveil> type() { return TYPE; }
    }

    /** Photo d'identité au checkpoint, puis remise de la carte. */
    public record Photo(CarteData carte) implements CustomPacketPayload {
        public static final Type<Photo> TYPE = new Type<>(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "photo"));
        public static final StreamCodec<ByteBuf, Photo> CODEC = CarteData.STREAM_CODEC.map(Photo::new, Photo::carte);
        @Override public Type<Photo> type() { return TYPE; }
    }

    /** Tag posé quand le client signale que le monde est chargé et calme (lu par atheria_intro_video.js). */
    public static final String TAG_MONDE_PRET = "atheria_monde_pret";

    /** À la connexion : une vidéo d'intro va-t-elle suivre ? (le client garde alors l'écran de chargement jusqu'à elle) */
    public record Arrivee(boolean video) implements CustomPacketPayload {
        public static final Type<Arrivee> TYPE = new Type<>(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "arrivee"));
        public static final StreamCodec<ByteBuf, Arrivee> CODEC = ByteBufCodecs.BOOL.map(Arrivee::new, Arrivee::video);
        @Override public Type<Arrivee> type() { return TYPE; }
    }

    /** Client vers serveur : le monde est chargé et le jeu tourne de nouveau sans à-coups. */
    public record MondePret() implements CustomPacketPayload {
        public static final MondePret INSTANCE = new MondePret();
        public static final Type<MondePret> TYPE = new Type<>(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "monde_pret"));
        public static final StreamCodec<ByteBuf, MondePret> CODEC = StreamCodec.unit(INSTANCE);
        @Override public Type<MondePret> type() { return TYPE; }
    }

    /** Court plan POV : le regard se tourne vers ce point (le chien) avec un zoom doux. */
    public record Regard(double x, double y, double z) implements CustomPacketPayload {
        public static final Type<Regard> TYPE = new Type<>(ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "regard"));
        public static final StreamCodec<ByteBuf, Regard> CODEC = StreamCodec.composite(
                ByteBufCodecs.DOUBLE, Regard::x, ByteBufCodecs.DOUBLE, Regard::y, ByteBufCodecs.DOUBLE, Regard::z, Regard::new);
        @Override public Type<Regard> type() { return TYPE; }
    }

    static void enregistrer(RegisterPayloadHandlersEvent e) {
        PayloadRegistrar r = e.registrar("1").optional();
        r.playToClient(Reveil.TYPE, Reveil.CODEC, (p, ctx) -> ctx.enqueueWork(() -> fr.atheria.accueil.client.ClientAccueil.reveil(p.ticks())));
        r.playToClient(Arrivee.TYPE, Arrivee.CODEC, (p, ctx) -> ctx.enqueueWork(() -> fr.atheria.accueil.client.Chargement.arrivee(p.video())));
        r.playToServer(MondePret.TYPE, MondePret.CODEC, (p, ctx) -> ctx.enqueueWork(() -> ctx.player().addTag(TAG_MONDE_PRET)));
        r.playToClient(Regard.TYPE, Regard.CODEC, (p, ctx) -> ctx.enqueueWork(() -> fr.atheria.accueil.client.Pov.lancer(p.x(), p.y(), p.z())));
        r.playToClient(Photo.TYPE, Photo.CODEC, (p, ctx) -> ctx.enqueueWork(() -> fr.atheria.accueil.client.ClientAccueil.photo(p.carte())));
    }
}

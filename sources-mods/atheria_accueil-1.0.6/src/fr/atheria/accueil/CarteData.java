package fr.atheria.accueil;

import java.util.List;
import java.util.UUID;

import com.mojang.serialization.Codec;
import com.mojang.serialization.codecs.RecordCodecBuilder;

import io.netty.buffer.ByteBuf;
import net.minecraft.core.UUIDUtil;
import net.minecraft.network.codec.ByteBufCodecs;
import net.minecraft.network.codec.StreamCodec;

/** Ce qui est imprimé sur la carte de survivant. mentions = ids obtenus (voir Reglages.MENTIONS). */
public record CarteData(UUID titulaire, String nom, int dossier, int jour, List<String> mentions) {
    public static final Codec<CarteData> CODEC = RecordCodecBuilder.create(i -> i.group(
            UUIDUtil.CODEC.fieldOf("titulaire").forGetter(CarteData::titulaire),
            Codec.STRING.fieldOf("nom").forGetter(CarteData::nom),
            Codec.INT.fieldOf("dossier").forGetter(CarteData::dossier),
            Codec.INT.fieldOf("jour").forGetter(CarteData::jour),
            Codec.STRING.listOf().fieldOf("mentions").forGetter(CarteData::mentions)
    ).apply(i, CarteData::new));

    public static final StreamCodec<ByteBuf, CarteData> STREAM_CODEC = StreamCodec.composite(
            UUIDUtil.STREAM_CODEC, CarteData::titulaire,
            ByteBufCodecs.STRING_UTF8, CarteData::nom,
            ByteBufCodecs.VAR_INT, CarteData::dossier,
            ByteBufCodecs.VAR_INT, CarteData::jour,
            ByteBufCodecs.STRING_UTF8.apply(ByteBufCodecs.list(8)), CarteData::mentions,
            CarteData::new);

    public CarteData {
        mentions = List.copyOf(mentions);
    }

    /** « ATH0041 » */
    public String numero() {
        return String.format("ATH%04d", dossier);
    }
}

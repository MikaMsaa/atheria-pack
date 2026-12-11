package fr.atheria.accueil.client;

import fr.atheria.accueil.AtheriaAccueil;
import net.minecraft.client.Minecraft;
import net.minecraft.client.resources.sounds.AbstractTickableSoundInstance;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundSource;

/** Vent du menu (pas de musique) : boucle douce, fondu à l'entrée, s'arrête dès qu'un monde charge. */
final class SonMenu extends AbstractTickableSoundInstance {
    private static final SoundEvent VENT = SoundEvent.createVariableRangeEvent(
            ResourceLocation.fromNamespaceAndPath(AtheriaAccueil.MODID, "menu_vent"));
    private int age;

    SonMenu() {
        super(VENT, SoundSource.AMBIENT, SoundInstance.createUnseededRandom());
        looping = true;
        delay = 0;
        relative = true;
        attenuation = Attenuation.NONE;
        volume = 0.01f;
    }

    @Override
    public void tick() {
        if (Minecraft.getInstance().level != null || SonChargement.ecranChargement(Minecraft.getInstance().screen)) {
            volume -= 0.05f;
            if (volume <= 0) stop();
            return;
        }
        age++;
        volume = Math.min(1f, age / 60f); // 3 s de fondu
    }

    @Override
    public boolean canStartSilent() { return true; }
}

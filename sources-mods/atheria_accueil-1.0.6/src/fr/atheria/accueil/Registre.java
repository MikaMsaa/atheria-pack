package fr.atheria.accueil;

import net.minecraft.core.HolderLookup;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.level.saveddata.SavedData;

/** Compteur des arrivées sur le serveur (numéro de dossier de la carte de survivant). */
public class Registre extends SavedData {
    private int dernier;

    static Registre get(MinecraftServer s) {
        return s.overworld().getDataStorage().computeIfAbsent(
                new SavedData.Factory<>(Registre::new, Registre::lire, null), "atheria_accueil");
    }

    private static Registre lire(CompoundTag t, HolderLookup.Provider r) {
        Registre x = new Registre();
        x.dernier = t.getInt("dernier");
        return x;
    }

    int suivant() {
        dernier++;
        setDirty();
        return dernier;
    }

    @Override
    public CompoundTag save(CompoundTag t, HolderLookup.Provider r) {
        t.putInt("dernier", dernier);
        return t;
    }
}

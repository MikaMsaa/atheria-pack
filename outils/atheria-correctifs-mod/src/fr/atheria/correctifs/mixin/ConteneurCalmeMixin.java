package fr.atheria.correctifs.mixin;

import com.github.talrey.createdeco.blocks.ShippingContainerBlock;
import com.simibubi.create.content.logistics.vault.ItemVaultBlockEntity;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.chunk.LevelChunk;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// Conteneurs maritimes de Create Deco : chaque bloc est un coffre Create inscrit parmi les blocs qui « tiquent », cote jeu et cote serveur.
// Le port de Longoni en compte 31 000 : parcourir cette liste 20 fois par seconde (plus Data Anchor qui relit chaque bloc-entite
// a chaque tick) prenait un tiers du temps de l'affichage et du serveur (test beta du 4/12 : 24 a 31 i/s a Longoni, 53 a 74 au hameau).
// Ici : un conteneur pose et relie (2 s sans reconstruction du coffre multibloc a faire) est retire de la liste. Il y revient tout seul
// des qu'un voisin est pose ou casse (removeController) ou que le serveur renvoie un etat a reconstruire (read), et au rechargement
// du troncon. L'inventaire, les entonnoirs et les colis ne passent pas par ce tick.
@Mixin(value = ItemVaultBlockEntity.class, remap = false)
public abstract class ConteneurCalmeMixin {
    @Shadow protected boolean updateConnectivity;
    @Unique private int atheria$calme;

    @Inject(method = "tick", at = @At("TAIL"))
    private void atheria$endormir(CallbackInfo ci) {
        if (!((Object) this instanceof ShippingContainerBlock.Entity)) return;
        if (updateConnectivity) { atheria$calme = 0; return; }
        if (++atheria$calme < 40) return;
        BlockEntity be = (BlockEntity) (Object) this;
        Level niveau = be.getLevel();
        if (niveau == null || be.isRemoved()) return;
        LevelChunk troncon = niveau.getChunkAt(be.getBlockPos());
        ((TronconTiqueursAcces) troncon).atheria$retirerTiqueur(be.getBlockPos());
    }

    @Inject(method = "removeController", at = @At("TAIL"))
    private void atheria$reveilVoisin(boolean garder, CallbackInfo ci) {
        atheria$reveiller();
    }

    @Inject(method = "read", at = @At("TAIL"))
    private void atheria$reveilLecture(CallbackInfo ci) {
        if (updateConnectivity) atheria$reveiller();
    }

    @Unique
    private void atheria$reveiller() {
        if (!((Object) this instanceof ShippingContainerBlock.Entity)) return;
        atheria$calme = 0;
        BlockEntity be = (BlockEntity) (Object) this;
        Level niveau = be.getLevel();
        if (niveau == null || be.isRemoved() || !niveau.isLoaded(be.getBlockPos())) return;
        ((TronconTiqueursAcces) niveau.getChunkAt(be.getBlockPos())).atheria$remettreTiqueur(be);
    }
}

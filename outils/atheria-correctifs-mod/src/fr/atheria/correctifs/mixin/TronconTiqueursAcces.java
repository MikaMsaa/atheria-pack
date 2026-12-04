package fr.atheria.correctifs.mixin;

import net.minecraft.core.BlockPos;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.chunk.LevelChunk;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Invoker;

// Acces aux deux methodes privees du troncon qui retirent et remettent le « tiqueur » d'un bloc-entite.
@Mixin(LevelChunk.class)
public interface TronconTiqueursAcces {
    @Invoker("removeBlockEntityTicker")
    void atheria$retirerTiqueur(BlockPos pos);

    @Invoker("updateBlockEntityTicker")
    void atheria$remettreTiqueur(BlockEntity be);
}

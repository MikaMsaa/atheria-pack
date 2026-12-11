package fr.atheria.accueil;

import java.util.List;

import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

/** Carte de survivant : clic droit pour la regarder (recto, verso). */
public class CarteItem extends Item {
    public CarteItem(Properties p) {
        super(p);
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player joueur, InteractionHand main) {
        ItemStack s = joueur.getItemInHand(main);
        CarteData d = s.get(AtheriaAccueil.CARTE.get());
        if (level.isClientSide && d != null) fr.atheria.accueil.client.ClientAccueil.ouvrirCarte(d, false);
        return InteractionResultHolder.sidedSuccess(s, level.isClientSide);
    }

    @Override
    public void appendHoverText(ItemStack s, TooltipContext ctx, List<Component> lignes, TooltipFlag f) {
        CarteData d = s.get(AtheriaAccueil.CARTE.get());
        if (d == null) return;
        lignes.add(Component.translatable("atheria_accueil.carte.titulaire", d.nom()).withStyle(ChatFormatting.GRAY));
        lignes.add(Component.literal(d.numero()).withStyle(ChatFormatting.DARK_GRAY));
    }
}

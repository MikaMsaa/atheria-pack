package fr.atheria.accueil;

import java.util.Collection;

import org.slf4j.Logger;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.logging.LogUtils;

import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.commands.arguments.EntityArgument;
import net.minecraft.core.component.DataComponentType;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Rarity;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.config.ModConfig;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.RegisterCommandsEvent;
import net.neoforged.neoforge.event.entity.EntityAttributeCreationEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent;
import net.neoforged.neoforge.event.server.ServerStoppingEvent;
import net.neoforged.neoforge.event.tick.PlayerTickEvent;
import net.neoforged.neoforge.event.tick.ServerTickEvent;
import net.neoforged.neoforge.registries.DeferredHolder;
import net.neoforged.neoforge.registries.DeferredItem;
import net.neoforged.neoforge.registries.DeferredRegister;

@Mod(AtheriaAccueil.MODID)
public class AtheriaAccueil {
    public static final String MODID = "atheria_accueil";
    public static final Logger LOG = LogUtils.getLogger();

    private static final DeferredRegister<EntityType<?>> ENTITES = DeferredRegister.create(Registries.ENTITY_TYPE, MODID);
    private static final DeferredRegister.Items OBJETS = DeferredRegister.createItems(MODID);
    private static final DeferredRegister.DataComponents COMPOSANTS = DeferredRegister.createDataComponents(Registries.DATA_COMPONENT_TYPE, MODID);

    public static final DeferredHolder<EntityType<?>, EntityType<ChienGuide>> CHIEN = ENTITES.register("chien_guide",
            () -> EntityType.Builder.<ChienGuide>of(ChienGuide::new, MobCategory.CREATURE)
                    .sized(0.6f, 0.85f).eyeHeight(0.68f).clientTrackingRange(10).noSave().noSummon().build("chien_guide"));

    public static final DeferredHolder<DataComponentType<?>, DataComponentType<CarteData>> CARTE = COMPOSANTS.registerComponentType(
            "carte", b -> b.persistent(CarteData.CODEC).networkSynchronized(CarteData.STREAM_CODEC));

    public static final DeferredItem<CarteItem> CARTE_ITEM = OBJETS.register("carte_survivant",
            () -> new CarteItem(new Item.Properties().stacksTo(1).rarity(Rarity.UNCOMMON)));

    public AtheriaAccueil(IEventBus bus, ModContainer mod) {
        ENTITES.register(bus);
        OBJETS.register(bus);
        COMPOSANTS.register(bus);
        bus.addListener(Paquets::enregistrer);
        bus.addListener((EntityAttributeCreationEvent e) -> e.put(CHIEN.get(), ChienGuide.attributs().build()));
        mod.registerConfig(ModConfig.Type.SERVER, Reglages.SPEC);

        NeoForge.EVENT_BUS.addListener(this::commandes);
        NeoForge.EVENT_BUS.addListener((ServerTickEvent.Post e) -> Accueil.tick(e.getServer()));
        NeoForge.EVENT_BUS.addListener((PlayerTickEvent.Post e) -> {
            if (!(e.getEntity() instanceof ServerPlayer p) || (p.tickCount + p.getId()) % 20 != 0) return;
            Accueil.seconde(p);
            if (p.tickCount % 100 < 20) Accueil.majCartes(p);
        });
        // vidéo d'intro : le client garde l'écran de chargement jusqu'à ce que le monde soit calme, puis le signale
        NeoForge.EVENT_BUS.addListener((PlayerEvent.PlayerLoggedInEvent e) -> {
            if (e.getEntity() instanceof net.minecraft.server.level.ServerPlayer p) {
                p.removeTag(Paquets.TAG_MONDE_PRET);
                // 2 ticks plus tard : atheria_intro_video.js (connexion) a posé le tag « atheria_intro_vue » s'il le fallait
                Accueil.plusTard(p, 2, j -> net.neoforged.neoforge.network.PacketDistributor.sendToPlayer(j,
                        new Paquets.Arrivee((j.server.isDedicatedServer() || Boolean.getBoolean("atheria.intro.solo")) && !j.getTags().contains("atheria_intro_vue"))));
            }
        });
        NeoForge.EVENT_BUS.addListener((PlayerEvent.PlayerLoggedOutEvent e) -> {
            if (e.getEntity() instanceof ServerPlayer p) Accueil.deconnexion(p);
        });
        NeoForge.EVENT_BUS.addListener((ServerStoppingEvent e) -> Accueil.arret());
    }

    private void commandes(RegisterCommandsEvent e) {
        CommandDispatcher<CommandSourceStack> d = e.getDispatcher();
        d.register(Commands.literal("atheria_accueil").requires(s -> s.hasPermission(2))
                .then(Commands.literal("reveil").then(Commands.argument("joueurs", EntityArgument.players())
                        .executes(c -> pour(c.getSource(), EntityArgument.getPlayers(c, "joueurs"), "reveil",
                                p -> Accueil.reveil(p, false)))
                        .then(Commands.literal("forcer").executes(c -> pour(c.getSource(),
                                EntityArgument.getPlayers(c, "joueurs"), "reveil", p -> Accueil.reveil(p, true))))
                        // ouverture du jour 1 : le chien gratte à la porte de la cabane de ce joueur
                        .then(Commands.literal("porte").then(Commands.argument("position",
                                net.minecraft.commands.arguments.coordinates.Vec3Argument.vec3(false))
                                .executes(c -> pour(c.getSource(), EntityArgument.getPlayers(c, "joueurs"), "reveil",
                                        p -> Accueil.reveil(p, true,
                                                net.minecraft.commands.arguments.coordinates.Vec3Argument.getVec3(c, "position"))))))))
                .then(Commands.literal("photo").then(Commands.argument("joueurs", EntityArgument.players())
                        .executes(c -> pour(c.getSource(), EntityArgument.getPlayers(c, "joueurs"), "photo",
                                p -> { Accueil.photo(p); return true; }))))
                .then(Commands.literal("carte").then(Commands.argument("joueurs", EntityArgument.players())
                        .executes(c -> pour(c.getSource(), EntityArgument.getPlayers(c, "joueurs"), "carte",
                                p -> Accueil.donnerCarte(p, true)))))
                .then(Commands.literal("chien")
                        .then(Commands.literal("fin").then(Commands.argument("joueurs", EntityArgument.players())
                                .executes(c -> pour(c.getSource(), EntityArgument.getPlayers(c, "joueurs"), "chien fin", Accueil::fin))))
                        .then(Commands.literal("etat").then(Commands.argument("joueurs", EntityArgument.players())
                                .executes(c -> {
                                    for (ServerPlayer p : EntityArgument.getPlayers(c, "joueurs"))
                                        c.getSource().sendSuccess(() -> Component.literal(p.getScoreboardName() + " : état "
                                                + Accueil.etat(p)), false);
                                    return 1;
                                })))));
    }

    private static int pour(CommandSourceStack src, Collection<ServerPlayer> joueurs, String quoi,
                            java.util.function.Predicate<ServerPlayer> action) {
        int n = 0;
        for (ServerPlayer p : joueurs) if (action.test(p)) n++;
        final int fait = n;
        src.sendSuccess(() -> Component.literal("[Atheria accueil] " + quoi + " : " + fait + "/" + joueurs.size()), false);
        return fait;
    }
}

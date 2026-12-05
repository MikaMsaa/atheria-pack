package fr.atheria.ile;

import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.builder.LiteralArgumentBuilder;
import com.mojang.serialization.MapCodec;
import fr.atheria.ile.client.TitresClient;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.levelgen.DensityFunction;
import net.minecraft.world.level.levelgen.feature.Feature;
import net.minecraft.world.level.levelgen.feature.configurations.NoneFeatureConfiguration;
import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.RegisterCommandsEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent.PlayerLoggedInEvent;
import net.neoforged.neoforge.event.entity.player.PlayerEvent.PlayerLoggedOutEvent;
import net.neoforged.neoforge.event.level.ChunkEvent.Load;
import net.neoforged.neoforge.event.server.ServerStartedEvent;
import net.neoforged.neoforge.event.server.ServerStoppedEvent;
import net.neoforged.neoforge.event.server.ServerStoppingEvent;
import net.neoforged.neoforge.event.tick.PlayerTickEvent.Post;
import net.neoforged.neoforge.event.tick.ServerTickEvent.Pre;
import net.neoforged.neoforge.registries.DeferredRegister;

@Mod("atheria_ile")
public final class AtheriaIle {
   public static final String ID = "atheria_ile";
   private static final DeferredRegister<MapCodec<? extends DensityFunction>> FONCTIONS = DeferredRegister.create(
      Registries.DENSITY_FUNCTION_TYPE, "atheria_ile"
   );
   private static final DeferredRegister<Feature<?>> FEATURES = DeferredRegister.create(Registries.FEATURE, "atheria_ile");

   public AtheriaIle(IEventBus var1, ModContainer var2, Dist var3) {
      FONCTIONS.register(var1);
      var1.addListener(ReseauIle::enregistrer);
      if (var3.isClient()) {
         TitresClient.init(var1, var2);
      }

      FEATURES.register(var1);
      NeoForge.EVENT_BUS.addListener(ServerStartedEvent.class, var0 -> {
         Jeu.avertirSiCarteManquante(var0.getServer());
         Jeu.bordure(var0.getServer());
         Tests.demarrage(var0.getServer());
         Prechauffe.lancer(var0.getServer());
      });
      NeoForge.EVENT_BUS.addListener(Post.class, var0 -> {
         if (var0.getEntity() instanceof ServerPlayer var1x) {
            Titres.tick(var1x);
         }
      });
      NeoForge.EVENT_BUS.addListener(PlayerLoggedInEvent.class, var0 -> {
         if (var0.getEntity() instanceof ServerPlayer var1x) {
            Jeu.avertirOperateur(var1x);
         }
      });
      NeoForge.EVENT_BUS.addListener(PlayerLoggedOutEvent.class, var0 -> Titres.quitter(var0.getEntity().getUUID()));
      NeoForge.EVENT_BUS.addListener(net.neoforged.neoforge.event.tick.ServerTickEvent.Post.class, var0 -> Tests.tick(var0.getServer()));
      NeoForge.EVENT_BUS.addListener(Load.class, var0 -> {
         if (var0.isNewChunk() && var0.getLevel() instanceof Level var1x) {
            Finition.nouveau(var1x, var0.getChunk().getPos());
         }
      });
      NeoForge.EVENT_BUS.addListener(Pre.class, var0 -> Finition.traiter(var0.getServer().overworld(), 3000000L));
      NeoForge.EVENT_BUS.addListener(ServerStoppingEvent.class, var0 -> Tests.arreter());
      NeoForge.EVENT_BUS.addListener(ServerStoppedEvent.class, var0 -> {
         Tests.arreter();
         Titres.vider();
         CarteIle.desactiver();
      });
      NeoForge.EVENT_BUS
         .addListener(
            RegisterCommandsEvent.class,
            var0 -> var0.getDispatcher()
                  .register(
                     (LiteralArgumentBuilder)((LiteralArgumentBuilder)((LiteralArgumentBuilder)((LiteralArgumentBuilder)Commands.literal("ile")
                                 .then(
                                    Commands.literal("titre").executes(var0x -> Titres.montrer(((CommandSourceStack)var0x.getSource()).getPlayerOrException()))
                                 ))
                              .then(Commands.literal("reperes").executes(var0x -> Jeu.reperes(((CommandSourceStack)var0x.getSource()).getPlayerOrException()))))
                           .then(
                              ((LiteralArgumentBuilder)Commands.literal("sonde_relief").requires(var0x -> var0x.hasPermission(2)))
                                 .then(
                                    Commands.argument("x", IntegerArgumentType.integer())
                                       .then(
                                          Commands.argument("z", IntegerArgumentType.integer())
                                             .executes(
                                                var0x -> {
                                                   String var1x = ReliefBake.sonde(
                                                      ((CommandSourceStack)var0x.getSource()).getServer(),
                                                      IntegerArgumentType.getInteger(var0x, "x"),
                                                      IntegerArgumentType.getInteger(var0x, "z")
                                                   );
                                                   ((CommandSourceStack)var0x.getSource()).sendSuccess(() -> Component.literal(var1x), false);
                                                   return 1;
                                                }
                                             )
                                       )
                                 )
                           ))
                        .then(
                           ((LiteralArgumentBuilder)Commands.literal("rendu").requires(var0x -> var0x.hasPermission(2)))
                              .executes(
                                 var0x -> {
                                    boolean var1x = Tests.lancerRendu(((CommandSourceStack)var0x.getSource()).getServer(), false);
                                    ((CommandSourceStack)var0x.getSource())
                                       .sendSuccess(
                                          () -> Component.literal(
                                                var1x ? "Rendu de l'ile lance : config/atheria_ile/rendus/" : "Pas d'ile dans ce monde, ou rendu deja en cours"
                                             ),
                                          false
                                       );
                                    return var1x ? 1 : 0;
                                 }
                              )
                        )
                  )
         );
   }

   static {
      FEATURES.register("route", () -> new RouteFeature(NoneFeatureConfiguration.CODEC));
      FEATURES.register("details", () -> new DetailsFeature(NoneFeatureConfiguration.CODEC));
      FONCTIONS.register("ile_continents", () -> IleContinents.MAP_CODEC);
      FONCTIONS.register("ile_champ", () -> IleChamp.MAP_CODEC);
      FONCTIONS.register("volumes", () -> DensiteVolumes.MAP_CODEC);
   }
}

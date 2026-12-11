package fr.atheria.correctifs.mixin;

import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

// The Hordes : a la connexion d'un joueur dont la horde est en cours, le mod relit les objectifs de chaque zombie de la horde.
// Si la liste d'un zombie contient une case vide, il plante (NullPointerException dans HordeEvent.fixGoals) et le serveur
// refuse le joueur : « Invalid player data », connexion perdue (vu sur le serveur le 05/12 a 02 h 13, test beta).
// Ici les cases vides sont ecartees avant la lecture.
@Pseudo
@Mixin(targets = "net.smileycorp.hordes.hordeevent.capability.HordeEvent", remap = false)
public abstract class HordeConnexionMixin {
    @Redirect(method = "fixGoals", at = @At(value = "INVOKE", target = "Ljava/util/Set;stream()Ljava/util/stream/Stream;"), remap = false, require = 0)
    private Stream<?> atheria$sansCasesVides(Set<?> objectifs) {
        return objectifs.stream().filter(Objects::nonNull);
    }
}

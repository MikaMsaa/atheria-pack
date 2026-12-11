package fr.atheria.accueil;

import java.util.UUID;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Holder;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.protocol.game.ClientboundSoundPacket;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.FloatGoal;
import net.minecraft.world.entity.animal.Wolf;
import net.minecraft.world.entity.animal.WolfVariants;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

/**
 * Le chien du hameau. Un chien par joueur, que lui seul voit et entend :
 * le serveur ne l'envoie qu'à son joueur (broadcastToPlayer), il est muet pour les autres,
 * invulnérable, ignoré des infectés et jamais sauvegardé (Accueil le recrée au besoin).
 * Les décisions de trajet sont prises par Accueil ; ici, seulement l'exécution.
 */
public class ChienGuide extends Wolf {
    private UUID guide;
    private Vec3 cible;            // point à atteindre (null = suivre le joueur)
    private java.util.List<Vec3> etapes = java.util.List.of(); // points de passage vers la cible (la route)
    private int etape;
    private int avanceMax = 9;     // ne pas distancer le joueur de plus de N blocs
    private int prochainAboi;
    private int prochainGrogne;
    private Vec3 dernierePos = Vec3.ZERO;
    private int immobile;
    private int recalcul;
    private boolean attendJoueur;  // au réveil : reste devant la porte jusqu'à ce que son joueur sorte
    // 1.0.7 (test bêta 04/12) : quand il attend, il regarde son joueur à chaque tick. Avant, le regard n'était
    // rafraîchi que toutes les 10 ticks : la tête revenait dans l'axe entre deux, d'où une tête qui secoue en boucle.
    private boolean regarde;
    // 1.0.7 : devant un obstacle que le calcul de chemin ne connaît pas (véhicule garé), il contourne par le côté
    // au lieu d'attendre 8 s puis de réapparaître derrière.
    private int contourne;         // décisions restantes (0,5 s chacune) pendant lesquelles il suit son détour
    private int cote = 1;          // côté du prochain détour (alterné)

    public ChienGuide(EntityType<? extends Wolf> type, Level level) {
        super(type, level);
    }

    public static AttributeSupplier.Builder attributs() {
        return Wolf.createAttributes().add(Attributes.MOVEMENT_SPEED, 0.32).add(Attributes.FOLLOW_RANGE, 48.0);
    }

    void preparer(ServerPlayer joueur) {
        guide = joueur.getUUID();
        setInvulnerable(true);
        setSilent(true); // aucun son public ; les sons passent par entendre()
        setPersistenceRequired();
        setTame(true, false);
        setOwnerUUID(guide);
        ServerLevel sl = (ServerLevel) level();
        sl.registryAccess().registry(Registries.WOLF_VARIANT)
                .flatMap(r -> r.getHolder(WolfVariants.RUSTY)).ifPresent(this::setVariant);
    }

    public UUID guide() { return guide; }
    void viser(Vec3 v) { cible = v; etapes = java.util.List.of(); }

    void attendreDevantPorte() { attendJoueur = true; }

    /** Vise la cible en passant par les points donnés, à partir du plus proche du chien. */
    void viser(Vec3 v, java.util.List<Vec3> route) {
        cible = v;
        java.util.List<Vec3> l = new java.util.ArrayList<>(route);
        l.add(v);
        etapes = l;
        recaler();
    }

    /** Reprend la route au point le plus proche (après un saut ou une réapparition), sans jamais revenir en arrière inutilement. */
    private void recaler() {
        if (etapes.isEmpty()) return;
        Vec3 ici = position();
        int best = 0;
        for (int i = 1; i < etapes.size(); i++)
            if (etapes.get(i).distanceToSqr(ici) < etapes.get(best).distanceToSqr(ici)) best = i;
        // si le point suivant est plus près de la cible que nous, on le vise directement
        if (best + 1 < etapes.size() && ici.distanceTo(etapes.get(best)) < 6) best++;
        etape = best;
    }

    private Vec3 pointCourant() {
        if (etapes.isEmpty()) return cible;
        Vec3 p = etapes.get(Math.min(etape, etapes.size() - 1));
        while (etape < etapes.size() - 1 && position().distanceTo(p) < 3) {
            etape++;
            p = etapes.get(etape);
        }
        return p;
    }
    Vec3 cible() { return cible; }

    @Override
    protected void registerGoals() {
        goalSelector.addGoal(1, new FloatGoal(this)); // le reste est piloté dans aiStep
    }

    // --- invisible et inaudible pour les autres joueurs ---
    @Override
    public boolean broadcastToPlayer(ServerPlayer p) {
        return guide != null && guide.equals(p.getUUID());
    }

    @Override public boolean shouldBeSaved() { return false; }
    @Override public boolean canBeSeenAsEnemy() { return false; }
    @Override public boolean canBeSeenByAnyone() { return false; }
    @Override public boolean isPushable() { return false; }
    @Override public boolean canBeHitByProjectile() { return false; }
    @Override public boolean canBeLeashed() { return false; }
    @Override public boolean removeWhenFarAway(double d) { return false; }
    @Override public void checkDespawn() {}
    @Override protected void pushEntities() {}

    @Override
    public InteractionResult mobInteract(Player p, InteractionHand main) {
        if (!level().isClientSide && p.getUUID().equals(guide)) {
            // clic droit : « reste ici » / « viens », comme un chien de compagnie (seulement en mode compagnon)
            if (cible == null) {
                setOrderedToSit(!isOrderedToSit());
                getNavigation().stop();
            }
            entendre(isOrderedToSit() ? SoundEvents.WOLF_WHINE : SoundEvents.WOLF_AMBIENT, 1.0f);
        }
        return InteractionResult.sidedSuccess(level().isClientSide);
    }

    /** Joue un son à la position du chien, pour son joueur uniquement. */
    void entendre(SoundEvent son, float volume) {
        ServerPlayer p = joueur();
        if (p == null) return;
        float hauteur = 0.9f + random.nextFloat() * 0.2f;
        p.connection.send(new ClientboundSoundPacket(Holder.direct(son), SoundSource.NEUTRAL, getX(), getY(), getZ(),
                volume, hauteur, random.nextLong()));
    }

    void aboyer() {
        entendre(SoundEvents.WOLF_AMBIENT, 1.0f);
        prochainAboi = tickCount + 80;
    }

    ServerPlayer joueur() {
        return guide == null || !(level() instanceof ServerLevel sl) ? null
                : sl.getServer().getPlayerList().getPlayer(guide);
    }

    @Override
    public void aiStep() {
        super.aiStep();
        if (level().isClientSide) return;
        ServerPlayer p = joueur();
        if (p == null || p.level() != level()) { discard(); return; }
        if (regarde) getLookControl().setLookAt(p, 30f, 30f);
        if (tickCount % 10 != 0) return;
        regarde = false;
        double dJoueur = distanceTo(p);

        if (cible == null) {
            suivre(p, dJoueur);
        } else {
            guider(p, dJoueur);
        }
        if (Reglages.ALERTE_INFECTES.get() && tickCount >= prochainGrogne && tickCount % 20 == 0) {
            AABB zone = getBoundingBox().inflate(12, 5, 12);
            if (!level().getEntitiesOfClass(net.minecraft.world.entity.Mob.class, zone, m -> m instanceof Enemy && m.isAlive()).isEmpty()) {
                entendre(SoundEvents.WOLF_GROWL, 1.0f);
                prochainGrogne = tickCount + 200;
            }
        }
    }

    /** Mode compagnon : comme un chien apprivoisé, sans jamais se battre. */
    private void suivre(ServerPlayer p, double d) {
        if (isOrderedToSit()) {
            if (d > 96) { setOrderedToSit(false); rejoindre(p); }
            else if (d < 12) regarde = true;
            return;
        }
        if (d > 24 || p.isPassenger() && d > 12) { rejoindre(p); return; }
        if (d > 6) {
            getNavigation().moveTo(p, d > 12 ? 1.35 : 1.0);
        } else {
            getNavigation().stop();
            regarde = true;
        }
    }

    /** Mode guide : avance vers la cible sans trop distancer le joueur, revient le chercher s'il s'éloigne. */
    private void guider(ServerPlayer p, double dJoueur) {
        if (attendJoueur) {
            // devant la porte de la cabane : il attend son joueur, le regarde et l'appelle de temps en temps
            getNavigation().stop();
            regarde = true;
            if (tickCount >= prochainAboi) aboyer();
            if (dJoueur < 3.5 || dJoueur > 40) attendJoueur = false;
            return;
        }
        Vec3 ici = position();
        double dCible = ici.distanceTo(cible);
        double dJoueurCible = p.position().distanceTo(cible);
        if (dCible < 2.5) {
            getNavigation().stop();
            regarde = true;
            if (tickCount >= prochainAboi && dJoueur > 4) aboyer();
            immobile = 0;
            return;
        }
        if (dJoueur > 40) { rejoindre(p); return; }
        boolean enAvance = dJoueur > avanceMax && dCible < dJoueurCible;
        if (enAvance) {
            // attendre en regardant le joueur, et l'appeler de temps en temps
            getNavigation().stop();
            regarde = true;
            if (tickCount >= prochainAboi) aboyer();
            immobile = 0;
            return;
        }
        Vec3 point = pointCourant();
        if (contourne > 0) contourne--;
        else if (getNavigation().isDone() || --recalcul <= 0) {
            double dPoint = ici.distanceTo(point);
            Vec3 but = dPoint > 32 ? etape(ici, point, 24) : point;
            getNavigation().moveTo(but.x, but.y, but.z, dJoueur > 14 ? 1.3 : 1.05);
            recalcul = 4; // toutes les 2 s
        }
        // coincé (eau, clôture, falaise) : il réapparaît un peu plus loin, hors de la vue la plupart du temps
        if (ici.distanceToSqr(dernierePos) < 0.25) {
            immobile++;
            if (immobile == 3 || immobile == 7) {
                // 1,5 s sans avancer : détour de 3 blocs sur le côté et 3 vers l'avant, puis l'autre côté si ça ne passe pas
                Vec3 dir = point.subtract(ici);
                double n = Math.sqrt(dir.x * dir.x + dir.z * dir.z);
                if (n > 1e-3) {
                    double ux = dir.x / n, uz = dir.z / n;
                    Vec3 but = new Vec3(ici.x + ux * 3 - uz * 3 * cote, ici.y, ici.z + uz * 3 + ux * 3 * cote);
                    getNavigation().moveTo(but.x, but.y, but.z, 1.2);
                    contourne = 3;
                    cote = -cote;
                }
            } else if (immobile >= 12) { sauter(etape(ici, point, 6)); immobile = 0; contourne = 0; recaler(); }
        } else {
            immobile = 0;
        }
        dernierePos = ici;
    }

    /** Point au sol à {@code pas} blocs de {@code de} vers {@code vers}. */
    private Vec3 etape(Vec3 de, Vec3 vers, double pas) {
        Vec3 dir = vers.subtract(de);
        double n = Math.sqrt(dir.x * dir.x + dir.z * dir.z);
        if (n < 1e-3) return vers;
        double x = de.x + dir.x / n * pas, z = de.z + dir.z / n * pas;
        int y = level().getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, Mth.floor(x), Mth.floor(z));
        // sous un toit (case, tunnel) la hauteur du sol est celle du toit : garder alors celle de la cible
        if (Math.abs(y - de.y) > 6) y = (int) Math.round(Math.max(de.y, vers.y));
        return new Vec3(x, y, z);
    }

    void rejoindre(ServerPlayer p) {
        Vec3 regard = p.getLookAngle();
        Vec3 derriere = p.position().subtract(regard.x * 2.5, 0, regard.z * 2.5);
        sauter(derriere);
        recaler();
    }

    private void sauter(Vec3 v) {
        BlockPos b = BlockPos.containing(v);
        int y = level().getHeight(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, b.getX(), b.getZ());
        double yy = Math.abs(y - v.y) > 4 ? v.y : y;
        getNavigation().stop();
        teleportTo(v.x, yy, v.z);
    }
}

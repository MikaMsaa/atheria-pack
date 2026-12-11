package fr.atheria.correctifs.mixin;

import minecrafttransportsimulator.baseclasses.Point3D;
import minecrafttransportsimulator.entities.components.AEntityC_Renderable;
import net.minecraft.client.Camera;
import net.minecraft.client.Minecraft;
import net.minecraft.world.phys.Vec3;
import org.joml.Vector3f;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

// Immersive Vehicles dessine a chaque image TOUS les vehicules et pieces charges, meme derriere le joueur ou hors de vue
// (son rendu d'entite renvoie toujours « a dessiner » et ne trie rien). Profil du 04/12 a l'entree de Longoni :
// 40 % du fil de rendu y passait. Ici : on saute ce qui est derriere la camera ou trop loin.
@Mixin(targets = "mcinterface1211.InterfaceRender", remap = false)
public abstract class RenduVehiculesMixin {
    private static final double ATHERIA_MAX = Double.parseDouble(System.getProperty("atheria.vehicules.distance", "88"));
    private static final boolean ATHERIA_TRACE = Boolean.getBoolean("atheria.vehicules.trace");
    private static final boolean ATHERIA_SANS = Boolean.getBoolean("atheria.vehicules.sanstri");
    private static long atheria$vus, atheria$sautes, atheria$prochain;

    @Redirect(method = "doRenderCall", at = @At(value = "INVOKE", target = "Lminecrafttransportsimulator/entities/components/AEntityC_Renderable;render(ZF)V"), remap = false, require = 0)
    private static void atheria$trier(AEntityC_Renderable objet, boolean passe, float partiel) {
        if (!ATHERIA_SANS) {
            Camera cam = Minecraft.getInstance().gameRenderer.getMainCamera();
            Point3D p = objet.position;
            if (cam != null && cam.isInitialized() && p != null) {
                Vec3 c = cam.getPosition();
                double dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z;
                double d2 = dx * dx + dy * dy + dz * dz;
                if (d2 > 144.0) {
                    boolean saute = d2 > ATHERIA_MAX * ATHERIA_MAX;
                    if (!saute) {
                        Vector3f r = cam.getLookVector();
                        double devant = dx * r.x() + dy * r.y() + dz * r.z();
                        saute = devant < 0.2 * Math.sqrt(d2) - 12.0;
                    }
                    if (saute) { atheria$sautes++; atheria$trace(); return; }
                }
            }
        }
        atheria$vus++; atheria$trace();
        objet.render(passe, partiel);
    }

    private static void atheria$trace() {
        if (!ATHERIA_TRACE) return;
        long t = System.currentTimeMillis();
        if (t < atheria$prochain) return;
        if (atheria$prochain != 0) System.out.println("[Atheria correctifs] vehicules et pieces en 10 s : dessines " + atheria$vus + ", sautes " + atheria$sautes);
        atheria$vus = 0; atheria$sautes = 0; atheria$prochain = t + 10000;
    }
}

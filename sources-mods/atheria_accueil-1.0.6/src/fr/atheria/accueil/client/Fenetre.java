package fr.atheria.accueil.client;

import fr.atheria.accueil.AtheriaAccueil;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.IntBuffer;
import net.minecraft.client.Minecraft;
import org.lwjgl.BufferUtils;
import org.lwjgl.glfw.GLFW;
import org.lwjgl.glfw.GLFWImage;
import org.lwjgl.stb.STBImage;
import org.lwjgl.system.MemoryStack;

/**
 * Titre et icône de la fenêtre du jeu (repris de FancyMenu, retiré du pack en 1.1.31).
 * Le titre remplace celui de Minecraft (voir mixin.TitreFenetre) ; l'icône remplace la sienne
 * (mixin.IconeFenetre). Rien sur macOS, où GLFW ne gère pas les icônes de fenêtre : le jeu y
 * garde son icône. Si l'icône ne peut pas être posée, celle de Minecraft reste.
 */
public final class Fenetre {
    public static final String TITRE = "Atheria Zombie Edition";
    private static final String[] ICONES = {"icone_16.png", "icone_32.png"};

    private Fenetre() {}

    /** @return vrai si l'icône Atheria est posée. */
    public static boolean poserIcone(long fenetre) {
        if (Minecraft.ON_OSX || fenetre == 0L) return false;
        ByteBuffer[] pixels = new ByteBuffer[ICONES.length];
        try (MemoryStack pile = MemoryStack.stackPush()) {
            GLFWImage.Buffer images = GLFWImage.malloc(ICONES.length, pile);
            for (int i = 0; i < ICONES.length; i++) {
                ByteBuffer fichier = lire("/assets/atheria_accueil/icone/" + ICONES[i]);
                IntBuffer l = pile.mallocInt(1), h = pile.mallocInt(1), c = pile.mallocInt(1);
                pixels[i] = STBImage.stbi_load_from_memory(fichier, l, h, c, 4);
                if (pixels[i] == null) throw new IllegalStateException(STBImage.stbi_failure_reason());
                images.position(i).width(l.get(0)).height(h.get(0)).pixels(pixels[i]);
            }
            images.position(0);
            GLFW.glfwSetWindowIcon(fenetre, images);
            return true;
        } catch (Exception | LinkageError e) {
            AtheriaAccueil.LOG.warn("[Atheria accueil] icône de fenêtre non posée : {}", e.toString());
            return false;
        } finally {
            for (ByteBuffer p : pixels) if (p != null) STBImage.stbi_image_free(p);
        }
    }

    private static ByteBuffer lire(String chemin) throws java.io.IOException {
        try (InputStream in = Fenetre.class.getResourceAsStream(chemin)) {
            if (in == null) throw new java.io.FileNotFoundException(chemin);
            byte[] octets = in.readAllBytes();
            ByteBuffer b = BufferUtils.createByteBuffer(octets.length);
            b.put(octets).flip();
            return b;
        }
    }
}

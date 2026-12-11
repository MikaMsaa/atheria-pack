package fr.atheria.emotes.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import dev.kosmx.playerAnim.api.TransformType;
import dev.kosmx.playerAnim.core.util.Vec3f;
import dev.kosmx.playerAnim.impl.animation.AnimationApplier;
import fr.atheria.emotes.Emotes;
import net.minecraft.client.model.EntityModel;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.PlayerModel;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.LivingEntityRenderer;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Applique l'emote en cours aux PNJ humanoïdes : corps entier (comme playerAnimator le fait pour les joueurs), puis membres. */
@Mixin(LivingEntityRenderer.class)
public abstract class LivingEntityRendererMixin<T extends LivingEntity, M extends EntityModel<T>> {
    @Shadow
    protected M model;

    @Inject(method = "setupRotations", at = @At("RETURN"))
    private void atheriaEmotes$corps(T e, PoseStack ps, float bob, float yRot, float pt, float scale, CallbackInfo ci) {
        if (e instanceof Player) return;
        AnimationApplier a = Emotes.pour(e);
        if (a == null) return;
        a.setTickDelta(pt);
        if (!a.isActive()) return;
        Vec3f s = a.get3DTransform("body", TransformType.SCALE, new Vec3f(1f, 1f, 1f));
        ps.scale(s.getX(), s.getY(), s.getZ());
        Vec3f p = a.get3DTransform("body", TransformType.POSITION, Vec3f.ZERO);
        ps.translate(p.getX(), p.getY() + 0.7, p.getZ());
        Vec3f r = a.get3DTransform("body", TransformType.ROTATION, Vec3f.ZERO);
        ps.mulPose(Axis.ZP.rotation(r.getZ()));
        ps.mulPose(Axis.YP.rotation(r.getY()));
        ps.mulPose(Axis.XP.rotation(r.getX()));
        ps.translate(0, -0.7, 0);
    }

    @Inject(method = "render(Lnet/minecraft/world/entity/LivingEntity;FFLcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/MultiBufferSource;I)V",
            at = @At(value = "INVOKE", target = "Lnet/minecraft/client/model/EntityModel;setupAnim(Lnet/minecraft/world/entity/Entity;FFFFF)V", shift = At.Shift.AFTER))
    private void atheriaEmotes$membres(T e, float yaw, float pt, PoseStack ps, MultiBufferSource b, int light, CallbackInfo ci) {
        if (e instanceof Player) return;
        if (!(model instanceof HumanoidModel<?> h)) return;
        AnimationApplier a = Emotes.pour(e);
        if (a == null) return;
        a.setTickDelta(pt);
        if (!a.isActive()) return;
        a.updatePart("head", h.head);
        a.updatePart("torso", h.body);
        a.updatePart("rightArm", h.rightArm);
        a.updatePart("leftArm", h.leftArm);
        a.updatePart("rightLeg", h.rightLeg);
        a.updatePart("leftLeg", h.leftLeg);
        // Les PNJ n'ont pas de coude ni de genou : on reporte une partie du pli sur le membre entier.
        atheriaEmotes$pli(a, "rightArm", h.rightArm, 0.6f);
        atheriaEmotes$pli(a, "leftArm", h.leftArm, 0.6f);
        atheriaEmotes$pli(a, "rightLeg", h.rightLeg, 0.4f);
        atheriaEmotes$pli(a, "leftLeg", h.leftLeg, 0.4f);
        h.hat.copyFrom(h.head);
        if (model instanceof PlayerModel<?> pm) {
            pm.jacket.copyFrom(h.body);
            pm.rightSleeve.copyFrom(h.rightArm);
            pm.leftSleeve.copyFrom(h.leftArm);
            pm.rightPants.copyFrom(h.rightLeg);
            pm.leftPants.copyFrom(h.leftLeg);
        }
    }

    private static void atheriaEmotes$pli(AnimationApplier a, String nom, net.minecraft.client.model.geom.ModelPart m, float part) {
        Vec3f b = a.get3DTransform(nom, TransformType.BEND, Vec3f.ZERO);
        float pli = b.getY() * part;
        if (pli == 0f) return;
        m.xRot += pli * (float) Math.cos(b.getX());
        m.zRot += pli * (float) Math.sin(b.getX());
    }
}

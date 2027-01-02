import {
    ComponentCommand,
    type ComponentContext,
    MessageFlags
} from "seyfert";
import { supportRoleIds } from "../../support/config";
import {
    supportIntakeEmbed,
    supportMessageEmbed
} from "../../support/messages";
import {
    addStaffMessageId,
    clearStaffMessageIds,
    findOpenVentByCode,
    findOpenVentsByStaff,
    saveVent
} from "../../support/state";

// support claim component

const claimingVents = new Set<string>();
const claimingStaff = new Set<string>();

export default class ClaimVent extends ComponentCommand {
    componentType = "Button" as const;
    customId = /^modmail:claim:[A-F0-9]{8}$/;

    async run(ctx: ComponentContext<"Button">) {
        if (!ctx.inGuild()) {
            await ctx.write({
                content: "Support conversations can only be claimed from the support server.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const ventCode = ctx.customId.split(":")[2];
        const vent = findOpenVentByCode(ventCode);
        if (!vent || vent.queueChannelId !== ctx.channelId || vent.queueMessageId !== ctx.message.id) {
            await ctx.write({
                content: "This support conversation is no longer available.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const allowedRoleIds = supportRoleIds();
        if (!allowedRoleIds.some(roleId => ctx.member.roles.keys.includes(roleId))) {
            await ctx.write({
                content: "Only support staff can claim support conversations.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        if (vent.status !== "waiting" || claimingVents.has(vent.id)) {
            await ctx.write({
                content: "This support conversation has already been claimed.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        if (
            claimingStaff.has(ctx.author.id) ||
            findOpenVentsByStaff(ctx.author.id).length > 0
        ) {
            await ctx.write({
                content: "You already have an active support conversation. Close it with `/options` before claiming another.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        claimingVents.add(vent.id);
        claimingStaff.add(ctx.author.id);
        try {
            await ctx.deferUpdate();
            const staff = await ctx.client.users.fetch(ctx.author.id);
            const initialMessage = await staff.write({
                embeds: [
                    supportMessageEmbed(
                        "Support conversation claimed",
                        "Send a message in this DM to respond to the member. Use `/options` here to manage this chat. Do not share personal identifiers."
                    )
                ]
            });
            vent.staffId = ctx.author.id;
            vent.staffDmChannelId = initialMessage.channelId;
            addStaffMessageId(vent, initialMessage.id);
            vent.status = "claimed";
            saveVent(vent);

            const intakeMessage = await staff.write({
                embeds: [supportIntakeEmbed(vent)]
            });
            addStaffMessageId(vent, intakeMessage.id);

            for (const message of vent.messages) {
                const forwarded = await staff.write({
                    embeds: [
                        supportMessageEmbed(
                            "Member message",
                            message.content,
                            message.attachments
                        )
                    ]
                });
                addStaffMessageId(vent, forwarded.id);
            }

            await ctx.message.edit({
                content: "A support conversation has been claimed by staff.",
                components: []
            });
            try {
                const owner = await ctx.client.users.fetch(vent.ownerId);
                await owner.write({
                    embeds: [
                        supportMessageEmbed(
                            "Support staff joined",
                            "A support staff member has joined your anonymous support conversation. You can continue messaging here."
                        )
                    ]
                });
            } catch (error) {
                ctx.client.logger.error(`[MODMAIL] Failed to notify the member that vent ${vent.code} was claimed.`, error);
            }
            ctx.client.logger.info(
                `[MODMAIL] Claimed support conversation ${vent.code}: member user ID ${vent.ownerId}, staff user ID ${ctx.author.id}.`
            );
        } catch (error) {
            vent.status = "waiting";
            vent.staffId = undefined;
            vent.staffDmChannelId = undefined;
            saveVent(vent);
            clearStaffMessageIds(vent);
            ctx.client.logger.error(
                `[MODMAIL] Failed to claim support conversation ${vent.code} for member user ID ${vent.ownerId} by staff user ID ${ctx.author.id}.`,
                error
            );
            await ctx.followup({
                content: "The support conversation could not be claimed. Please check that your DMs are open and try again.",
                flags: MessageFlags.Ephemeral
            });
        } finally {
            claimingVents.delete(vent.id);
            claimingStaff.delete(ctx.author.id);
        }
    }
}

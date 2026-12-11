import {
    ChannelType,
    MessageFlags,
    ModalCommand,
    type ModalContext
} from "seyfert";
import { missingModmailConfiguration } from "../../support/config";
import {
    postQueueNotice,
    supportMessageEmbed
} from "../../support/messages";
import {
    createVent,
    findOpenVentByOwner,
    removeVent,
    saveTickets,
    type SupportIntake
} from "../../support/state";

// support intake modal

export default class VentIntake extends ModalCommand {
    customId = "support:vent:intake";

    async run(ctx: ModalContext) {
        const intake: SupportIntake = {
            reason: readInput(ctx, "support:vent:reason"),
            help: readInput(ctx, "support:vent:help"),
            additionalDetails: readInput(ctx, "support:vent:details")
        };
        if (!intake.reason || !intake.help) {
            await ctx.write({
                content: "Please provide both your reason for contacting us and how we can help.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        await ctx.deferReply(true);

        const missing = missingModmailConfiguration();
        if (missing.length) {
            await ctx.editOrReply({
                content: `Modmail is not configured. Ask an administrator to set: ${missing.join(", ")}.`
            });
            return;
        }

        if (findOpenVentByOwner(ctx.author.id)) {
            await ctx.editOrReply({
                content: "You already have an open support conversation. Continue in your DMs with the bot."
            });
            return;
        }

        let queueChannel;
        try {
            queueChannel = await ctx.client.channels.fetch(
                process.env.SUPPORT_QUEUE_CHANNEL_ID!
            );
        } catch (error) {
            ctx.client.logger.error("[MODMAIL] Failed to fetch the configured queue channel.", error);
            await ctx.editOrReply({
                content: "The support queue is unavailable. Please contact a server administrator."
            });
            return;
        }

        if (
            queueChannel.type !== ChannelType.GuildText ||
            !("guildId" in queueChannel) ||
            (ctx.inGuild() && queueChannel.guildId !== ctx.guildId)
        ) {
            await ctx.editOrReply({
                content: "SUPPORT_QUEUE_CHANNEL_ID must point to a text channel in the support server."
            });
            return;
        }

        let vent: ReturnType<typeof createVent> | undefined;
        let memberNotified = false;
        try {
            vent = createVent(
                ctx.author.id,
                queueChannel.guildId,
                queueChannel.id,
                intake
            );
            const member = await ctx.client.users.fetch(ctx.author.id);
            await member.write({
                embeds: [
                    supportMessageEmbed(
                        "Your support conversation",
                        "Your request has been received. Send messages in this DM to continue; the support team will reply here."
                    )
                ]
            });
            memberNotified = true;

            const queueMessage = await postQueueNotice(ctx.client, vent);
            vent.queueMessageId = queueMessage.id;
            saveTickets();
        } catch (error) {
            if (vent) {
                removeVent(vent.id);
            }
            ctx.client.logger.error(
                `[MODMAIL] Failed to open a support conversation for ${ctx.author.id}.`,
                error
            );
            if (memberNotified) {
                try {
                    const member = await ctx.client.users.fetch(ctx.author.id);
                    await member.write({
                        embeds: [
                            supportMessageEmbed(
                                "Support request not connected",
                                "Your request could not be connected to the support team. Please try `/vent` again later."
                            )
                        ]
                    });
                } catch (notificationError) {
                    ctx.client.logger.error(
                        "[MODMAIL] Failed to notify the member that their support conversation could not be opened.",
                        notificationError
                    );
                }
            }
            await ctx.editOrReply({
                content: "Your support request could not be opened. Check that your DMs are available and try again later."
            });
            return;
        }

        await ctx.editOrReply({
            content: "Your support request is open. Check your DMs with the bot to continue."
        });
        ctx.client.logger.info(
            `[MODMAIL] Opened support conversation ${vent.code} for member user ID ${vent.ownerId}.`
        );
    }
}

function readInput(ctx: ModalContext, customId: string) {
    const value = ctx.getInputValue(customId);
    return typeof value === "string" ? value.trim() : "";
}

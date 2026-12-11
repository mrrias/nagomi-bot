"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const config_1 = require("../../support/config");
const messages_1 = require("../../support/messages");
const state_1 = require("../../support/state");
// support intake modal
class VentIntake extends seyfert_1.ModalCommand {
    customId = "support:vent:intake";
    async run(ctx) {
        const intake = {
            reason: readInput(ctx, "support:vent:reason"),
            help: readInput(ctx, "support:vent:help"),
            additionalDetails: readInput(ctx, "support:vent:details")
        };
        if (!intake.reason || !intake.help) {
            await ctx.write({
                content: "Please provide both your reason for contacting us and how we can help.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        await ctx.deferReply(true);
        const missing = (0, config_1.missingModmailConfiguration)();
        if (missing.length) {
            await ctx.editOrReply({
                content: `Modmail is not configured. Ask an administrator to set: ${missing.join(", ")}.`
            });
            return;
        }
        if ((0, state_1.findOpenVentByOwner)(ctx.author.id)) {
            await ctx.editOrReply({
                content: "You already have an open support conversation. Continue in your DMs with the bot."
            });
            return;
        }
        let queueChannel;
        try {
            queueChannel = await ctx.client.channels.fetch(process.env.SUPPORT_QUEUE_CHANNEL_ID);
        }
        catch (error) {
            ctx.client.logger.error("[MODMAIL] Failed to fetch the configured queue channel.", error);
            await ctx.editOrReply({
                content: "The support queue is unavailable. Please contact a server administrator."
            });
            return;
        }
        if (queueChannel.type !== seyfert_1.ChannelType.GuildText ||
            !("guildId" in queueChannel) ||
            (ctx.inGuild() && queueChannel.guildId !== ctx.guildId)) {
            await ctx.editOrReply({
                content: "SUPPORT_QUEUE_CHANNEL_ID must point to a text channel in the support server."
            });
            return;
        }
        let vent;
        let memberNotified = false;
        try {
            vent = (0, state_1.createVent)(ctx.author.id, queueChannel.guildId, queueChannel.id, intake);
            const member = await ctx.client.users.fetch(ctx.author.id);
            await member.write({
                embeds: [
                    (0, messages_1.supportMessageEmbed)("Your support conversation", "Your request has been received. Send messages in this DM to continue; the support team will reply here.")
                ]
            });
            memberNotified = true;
            const queueMessage = await (0, messages_1.postQueueNotice)(ctx.client, vent);
            vent.queueMessageId = queueMessage.id;
            (0, state_1.saveTickets)();
        }
        catch (error) {
            if (vent) {
                (0, state_1.removeVent)(vent.id);
            }
            ctx.client.logger.error(`[MODMAIL] Failed to open a support conversation for ${ctx.author.id}.`, error);
            if (memberNotified) {
                try {
                    const member = await ctx.client.users.fetch(ctx.author.id);
                    await member.write({
                        embeds: [
                            (0, messages_1.supportMessageEmbed)("Support request not connected", "Your request could not be connected to the support team. Please try `/vent` again later.")
                        ]
                    });
                }
                catch (notificationError) {
                    ctx.client.logger.error("[MODMAIL] Failed to notify the member that their support conversation could not be opened.", notificationError);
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
        ctx.client.logger.info(`[MODMAIL] Opened support conversation ${vent.code} for member user ID ${vent.ownerId}.`);
    }
}
exports.default = VentIntake;
function readInput(ctx, customId) {
    const value = ctx.getInputValue(customId);
    return typeof value === "string" ? value.trim() : "";
}

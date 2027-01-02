"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const config_1 = require("../../support/config");
const messages_1 = require("../../support/messages");
const state_1 = require("../../support/state");
// support claim component
const claimingVents = new Set();
const claimingStaff = new Set();
class ClaimVent extends seyfert_1.ComponentCommand {
    componentType = "Button";
    customId = /^modmail:claim:[A-F0-9]{8}$/;
    async run(ctx) {
        if (!ctx.inGuild()) {
            await ctx.write({
                content: "Support conversations can only be claimed from the support server.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const ventCode = ctx.customId.split(":")[2];
        const vent = (0, state_1.findOpenVentByCode)(ventCode);
        if (!vent || vent.queueChannelId !== ctx.channelId || vent.queueMessageId !== ctx.message.id) {
            await ctx.write({
                content: "This support conversation is no longer available.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const allowedRoleIds = (0, config_1.supportRoleIds)();
        if (!allowedRoleIds.some(roleId => ctx.member.roles.keys.includes(roleId))) {
            await ctx.write({
                content: "Only support staff can claim support conversations.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        if (vent.status !== "waiting" || claimingVents.has(vent.id)) {
            await ctx.write({
                content: "This support conversation has already been claimed.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        if (claimingStaff.has(ctx.author.id) ||
            (0, state_1.findOpenVentsByStaff)(ctx.author.id).length > 0) {
            await ctx.write({
                content: "You already have an active support conversation. Close it with `/options` before claiming another.",
                flags: seyfert_1.MessageFlags.Ephemeral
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
                    (0, messages_1.supportMessageEmbed)("Support conversation claimed", "Send a message in this DM to respond to the member. Use `/options` here to manage this chat. Do not share personal identifiers.")
                ]
            });
            vent.staffId = ctx.author.id;
            vent.staffDmChannelId = initialMessage.channelId;
            (0, state_1.addStaffMessageId)(vent, initialMessage.id);
            vent.status = "claimed";
            (0, state_1.saveVent)(vent);
            const intakeMessage = await staff.write({
                embeds: [(0, messages_1.supportIntakeEmbed)(vent)]
            });
            (0, state_1.addStaffMessageId)(vent, intakeMessage.id);
            for (const message of vent.messages) {
                const forwarded = await staff.write({
                    embeds: [
                        (0, messages_1.supportMessageEmbed)("Member message", message.content, message.attachments)
                    ]
                });
                (0, state_1.addStaffMessageId)(vent, forwarded.id);
            }
            await ctx.message.edit({
                content: "A support conversation has been claimed by staff.",
                components: []
            });
            try {
                const owner = await ctx.client.users.fetch(vent.ownerId);
                await owner.write({
                    embeds: [
                        (0, messages_1.supportMessageEmbed)("Support staff joined", "A support staff member has joined your anonymous support conversation. You can continue messaging here.")
                    ]
                });
            }
            catch (error) {
                ctx.client.logger.error(`[MODMAIL] Failed to notify the member that vent ${vent.code} was claimed.`, error);
            }
            ctx.client.logger.info(`[MODMAIL] Claimed support conversation ${vent.code}: member user ID ${vent.ownerId}, staff user ID ${ctx.author.id}.`);
        }
        catch (error) {
            vent.status = "waiting";
            vent.staffId = undefined;
            vent.staffDmChannelId = undefined;
            (0, state_1.saveVent)(vent);
            (0, state_1.clearStaffMessageIds)(vent);
            ctx.client.logger.error(`[MODMAIL] Failed to claim support conversation ${vent.code} for member user ID ${vent.ownerId} by staff user ID ${ctx.author.id}.`, error);
            await ctx.followup({
                content: "The support conversation could not be claimed. Please check that your DMs are open and try again.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
        }
        finally {
            claimingVents.delete(vent.id);
            claimingStaff.delete(ctx.author.id);
        }
    }
}
exports.default = ClaimVent;

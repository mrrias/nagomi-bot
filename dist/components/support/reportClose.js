"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const config_1 = require("../../support/config");
const closing_1 = require("../../support/closing");
const state_1 = require("../../support/state");
// close chat from support report
class CloseReportedVent extends seyfert_1.ComponentCommand {
    componentType = "Button";
    customId = /^support:report-close:[A-F0-9]{8}$/;
    async run(ctx) {
        if (!ctx.inGuild() ||
            ctx.channelId !== process.env.SUPPORT_REPORT_CHANNEL_ID) {
            await ctx.write({
                content: "This close button can only be used in the configured support report channel.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const allowedRoleIds = (0, config_1.supportRoleIds)();
        if (!ctx.member.roles.keys.some(roleId => allowedRoleIds.includes(roleId))) {
            await ctx.write({
                content: "Only support staff can close support conversations.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const code = ctx.customId.split(":")[2];
        const vent = (0, state_1.findOpenVentByCode)(code);
        if (!vent) {
            await ctx.write({
                content: "This support conversation is already closed or unavailable.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        await ctx.deferUpdate();
        let ownerNotified;
        try {
            ownerNotified = await (0, closing_1.closeSupportVent)(ctx.client, vent, ctx.author.id);
        }
        catch (error) {
            ctx.client.logger.error(`[MODMAIL] Failed to close support conversation ${vent.code} from its report button.`, error);
            await ctx.followup({
                content: "The conversation could not be closed. The transcript could not be delivered.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        try {
            await ctx.message.edit({
                content: `${ctx.message.content}\n\n` +
                    (vent.reportUsed
                        ? "This support conversation was closed following a report."
                        : "This support conversation was closed following the member's request."),
                components: []
            });
        }
        catch (error) {
            ctx.client.logger.error(`[MODMAIL] Closed support conversation ${vent.code}, but failed to update its report message.`, error);
            await ctx.followup({
                content: "The conversation was closed, but the report button could not be updated.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        await ctx.followup({
            content: ownerNotified
                ? "The support conversation was closed and the member was notified."
                : "The support conversation was closed, but the member could not be notified by DM.",
            flags: seyfert_1.MessageFlags.Ephemeral
        });
    }
}
exports.default = CloseReportedVent;

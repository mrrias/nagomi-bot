"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const messages_1 = require("../../support/messages");
const state_1 = require("../../support/state");
// member report modal
class MemberSupportReport extends seyfert_1.ModalCommand {
    customId = "support:report";
    async run(ctx) {
        const reason = ctx.getInputValue("support:report:reason");
        if (typeof reason !== "string" || !reason.trim()) {
            await ctx.write({
                content: "Please include a reason for your report.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        await ctx.deferReply(true);
        const staffVents = (0, state_1.findOpenVentsByStaff)(ctx.author.id, ctx.channelId);
        if (staffVents.length > 1) {
            await ctx.editOrReply({
                content: "More than one support conversation is assigned to you. Contact an administrator before reporting."
            });
            return;
        }
        const vent = staffVents[0] ?? (0, state_1.findOpenVentByOwner)(ctx.author.id);
        if (!vent) {
            await ctx.editOrReply({
                content: "Your support conversation is no longer active, so it could not be reported."
            });
            return;
        }
        try {
            await (0, messages_1.reportVent)(ctx.client, vent, reason.trim());
            ctx.client.logger.info(`[MODMAIL] Report submitted for support conversation ${vent.code} by user ID ${ctx.author.id}.`);
            await ctx.editOrReply({
                content: "Your report and reason were sent to Senior Support. Your conversation remains open."
            });
        }
        catch (error) {
            ctx.client.logger.error(`[MODMAIL] Failed to submit a report for support conversation ${vent.code} by user ID ${ctx.author.id}.`, error);
            await ctx.editOrReply({
                content: "Your report could not be sent. Please try again or contact a server administrator."
            });
        }
    }
}
exports.default = MemberSupportReport;

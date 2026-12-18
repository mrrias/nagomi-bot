"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const bug_1 = require("../../commands/utility/bug");
// bug report modal
class BugReportModal extends seyfert_1.ModalCommand {
    customId = "bug-report";
    async run(ctx) {
        const reason = ctx.getInputValue("bug-report:reason");
        if (typeof reason !== "string" || !reason.trim()) {
            await ctx.write({
                content: "Please describe the bug before submitting.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const screenshot = ctx.getFiles("bug-report:screenshot");
        await (0, bug_1.sendBugReport)(ctx, reason.trim(), screenshot?.[0]?.url);
    }
}
exports.default = BugReportModal;

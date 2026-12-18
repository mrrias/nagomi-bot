import {
    MessageFlags,
    ModalCommand,
    type ModalContext
} from "seyfert";
import { sendBugReport } from "../../commands/utility/bug";

// bug report modal

export default class BugReportModal extends ModalCommand {
    customId = "bug-report";

    async run(ctx: ModalContext) {
        const reason = ctx.getInputValue("bug-report:reason");
        if (typeof reason !== "string" || !reason.trim()) {
            await ctx.write({
                content: "Please describe the bug before submitting.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const screenshot = ctx.getFiles("bug-report:screenshot");
        await sendBugReport(ctx, reason.trim(), screenshot?.[0]?.url);
    }
}

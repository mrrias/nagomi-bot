import {
    Command,
    Declare,
    MessageFlags,
    type CommandContext
} from "seyfert";
import { supportReportModal } from "../../support/reportModal";
import { findOpenVentByOwner } from "../../support/state";

// member report command

@Declare({
    name: "report",
    description: "Report your active support conversation to staff",
    integrationTypes: ["GuildInstall"],
    contexts: ["Guild", "BotDM"]
})
export default class SupportReportCommand extends Command {
    async run(ctx: CommandContext) {
        if (!findOpenVentByOwner(ctx.author.id)) {
            await ctx.write({
                content: "You do not have an active support conversation to report.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        await ctx.modal(supportReportModal());
    }
}

import {
    Command,
    Declare,
    Label,
    MessageFlags,
    Modal,
    TextInput,
    TextInputStyle,
    type CommandContext
} from "seyfert";
import { missingModmailConfiguration } from "../../support/config";
import { findOpenVentByOwner } from "../../support/state";

// vent command

@Declare({
    name: "vent",
    description: "Open an anonymous support conversation with staff",
    integrationTypes: ["GuildInstall"],
    contexts: ["Guild", "BotDM"]
})
export default class VentCommand extends Command {
    async run(ctx: CommandContext) {
        const missing = missingModmailConfiguration();
        if (missing.length) {
            await ctx.write({
                content: `Modmail is not configured. Ask an administrator to set: ${missing.join(", ")}.`,
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const existing = findOpenVentByOwner(ctx.author.id);
        if (existing) {
            await ctx.write({
                content: "You already have an open support conversation. Continue in your DMs with the bot.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const modal = new Modal()
            .setCustomId("support:vent:intake")
            .setTitle("Anonymous support request")
            .setComponents([
                new Label()
                    .setLabel("Reason for contacting us today")
                    .setComponent(
                        new TextInput()
                            .setCustomId("support:vent:reason")
                            .setStyle(TextInputStyle.Paragraph)
                            .setPlaceholder("What is your reason for coming to us today?")
                            .setLength({ min: 1, max: 1000 })
                            .setRequired(true)
                    ),
                new Label()
                    .setLabel("How can we help?")
                    .setComponent(
                        new TextInput()
                            .setCustomId("support:vent:help")
                            .setStyle(TextInputStyle.Paragraph)
                            .setPlaceholder("Tell us what support you need.")
                            .setLength({ min: 1, max: 1000 })
                            .setRequired(true)
                    ),
                new Label()
                    .setLabel("Anything else we should know?")
                    .setComponent(
                        new TextInput()
                            .setCustomId("support:vent:details")
                            .setStyle(TextInputStyle.Paragraph)
                            .setPlaceholder("Add any details that may help us support you.")
                            .setLength({ max: 1000 })
                            .setRequired(false)
                    )
            ]);

        await ctx.modal(modal);
    }
}

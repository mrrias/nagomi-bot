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
    description: "Open an anonymous support conversation.",
    integrationTypes: ["GuildInstall", "UserInstall"],
    contexts: ["Guild", "BotDM", "PrivateChannel"]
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
                content: "You already have an open support conversation. Please continue in your DMs with the bot.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const modal = new Modal()
            .setCustomId("support:vent:intake")
            .setTitle("Anonymous support request")
            .setComponents([
                new Label()
                    .setLabel("Tell us a little about what's going on <3")
                    .setComponent(
                        new TextInput()
                            .setCustomId("support:vent:reason")
                            .setStyle(TextInputStyle.Paragraph)
                            .setPlaceholder("I am struggling with...")
                            .setLength({ min: 1, max: 1000 })
                            .setRequired(true)
                    ),
                new Label()
                    .setLabel("What emotions are you feeling?")
                    .setComponent(
                        new TextInput()
                            .setCustomId("support:vent:help")
                            .setStyle(TextInputStyle.Paragraph)
                            .setPlaceholder("I am feeling high/low/anxious/depressed...")
                            .setLength({ min: 1, max: 1000 })
                            .setRequired(true)
                    ),
                new Label()
                    .setLabel("Anything else you would like to add :3")
                    .setComponent(
                        new TextInput()
                            .setCustomId("support:vent:details")
                            .setStyle(TextInputStyle.Paragraph)
                            .setPlaceholder("Anything else you would like support staff to know...")
                            .setLength({ max: 1000 })
                            .setRequired(false)
                    )
            ]);

        await ctx.modal(modal);
    }
}

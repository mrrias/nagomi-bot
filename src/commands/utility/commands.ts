import {
    Declare,
    Command,
    Container,
    TextDisplay,
    Separator,
    MessageFlags,
    type CommandContext
} from "seyfert";
import { embedColor } from "../../components/variables/varMain";
import { slashCommands } from "../../components/variables/varCmds";

// slash commands command

@Declare({
    name: "commands",
    description: "View a list of every slash command."
})
export default class SlashCommandsCommand extends Command {
    async run(ctx: CommandContext) {
        const categories = ["Utility", "Tickets", "Modmail", "Admin"] as const;
        const container = new Container()
            .setColor(embedColor);

        container.addComponents(
            new TextDisplay().setContent(
                "# Nagomi Slash Commands\n\n" +
                "Use `/vent` in the support server and `/options` in DMs with the bot."
            ),
            new Separator().setDivider(true)
        );

        for (const category of categories) {
            const commands = slashCommands.filter(
                command => command.category === category
            );
            const commandList = commands.map(command => {
                const permission = command.permissions
                    ? ` - *${command.permissions}*`
                    : "";

                return `\`${command.usage}\` — ${command.description}${permission}`;
            }).join("\n");

            container.addComponents(
                new TextDisplay().setContent(`### ${category}\n${commandList}`)
            );
        }

        await ctx.write({
            components: [container],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
        });
    }
}

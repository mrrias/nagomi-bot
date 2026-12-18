import {
    Declare,
    Command,
    type CommandContext,
    ActionRow,
    Button,
    ButtonStyle,
    MessageFlags,
    Embed,
    FileUpload,
    Label,
    Modal,
    TextInput,
    TextInputStyle,
    type ModalContext
} from "seyfert";

// bug report command

@Declare({
    name: "bug",
    description: "Report a bug to our developer team."
})
export default class BugReportCommand extends Command {
    async run(ctx: CommandContext) {
        const modal = new Modal()
            .setCustomId("bug-report")
            .setTitle("Report a bug")
            .setComponents([
                new Label()
                    .setLabel("Describe the bug")
                    .setComponent(
                        new TextInput()
                            .setCustomId("bug-report:reason")
                            .setStyle(TextInputStyle.Paragraph)
                            .setPlaceholder("Describe what happened and how to reproduce it.")
                            .setLength({ min: 1, max: 1500 })
                            .setRequired(true)
                    ),
                new Label()
                    .setLabel("Screenshot")
                    .setComponent(
                        new FileUpload()
                            .setCustomId("bug-report:screenshot")
                            .setFileTypes("image")
                            .setMinValues(0)
                            .setMaxValues(1)
                            .setRequired(false)
                    )
            ]);

        await ctx.modal(modal);
    }
}

export async function sendBugReport(
    ctx: CommandContext | ModalContext,
    reason: string,
    screenshot?: string
) {
    const targetChannelId = "1581831051758538812";
    const reportRecipientId = "1323481572032249933";

    try {
        const embed = new Embed()
            .setColor(0xff99e9)
            .setTitle("Bug Report")
            .setDescription(reason)
            .setFields([{
                name: "Reported by",
                value: `<@${ctx.author.id}> (${ctx.author.username})`
            }])
            .setTimestamp();

        if (screenshot) {
            embed.setImage(screenshot);
        }

        await ctx.client.messages.write(targetChannelId, {
            content: `<@${reportRecipientId}>`,
            allowed_mentions: {
                parse: [],
                users: [reportRecipientId]
            },
            embeds: [embed],
            components: bugReportComponents()
        });

        await ctx.write({
            content: "Your bug report has been successfully sent!",
            flags: MessageFlags.Ephemeral
        });
    } catch (error) {
        ctx.client.logger.error("[BUG-REPORT] Failed to send a bug report.", error);
        await ctx.write({
            content: "Failed to send the bug report. Please try again later.",
            flags: MessageFlags.Ephemeral
        });
    }
}

function bugReportComponents() {
    const doneButton = new Button()
        .setCustomId("bug-report:done")
        .setLabel("Done")
        .setStyle(ButtonStyle.Success);
    const dismissButton = new Button()
        .setCustomId("bug-report:dismiss")
        .setLabel("Dismiss")
        .setStyle(ButtonStyle.Danger);

    return [
        new ActionRow<Button>().setComponents([doneButton, dismissButton])
    ];
}
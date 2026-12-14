import {
    Declare,
    Command,
    type CommandContext,
    Options,
    createStringOption,
    MessageFlags,
    Embed
} from "seyfert";

// bug report options

const options = {
    bug: createStringOption({
        description: "Describe the bug you found.",
        required: true
    })
};



// bug report command

@Declare({
    name: "bug-report",
    description: "Report a bug to head developer."
})
@Options(options)
export default class BugReportCommand extends Command {
    async run(ctx: CommandContext<typeof options>) {
        const { bug } = ctx.options;
        const targetChannelId = "1581831051758538812";
        const reportRecipientId = "1323481572032249933";

        try {
            await ctx.client.messages.write(targetChannelId, {
                content: `<@${reportRecipientId}>`,
                allowed_mentions: {
                    parse: [],
                    users: [reportRecipientId]
                },
                embeds: [
                    new Embed()
                        .setColor(0xff99e9)
                        .setTitle("Bug Report")
                        .setDescription(bug)
                        .setFields([{
                            name: "Reported by",
                            value: `<@${ctx.author.id}> (${ctx.author.username})`
                        }])
                        .setTimestamp()
                ]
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
}
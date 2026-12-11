import {
    Declare,
    Command,
    type CommandContext,
    Options,
    createStringOption,
    MessageFlags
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
        const targetUserId = "1323481572032249933";

        try {
            const user = await ctx.client.users.fetch(targetUserId);
            await user.write({
                content: `## New Bug Report \n**From:** <@${ctx.author.id}> (${ctx.author.username})\n**Report:**\n> ${bug}`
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
import {
    Declare,
    Command,
    MessageFlags,
    type CommandContext,
    Container,
    TextDisplay,
    ActionRow,
    StringSelectMenu,
    PermissionFlagsBits
} from "seyfert";
import { ticketTypeLabels } from "../../tickets/types";
import { embedColor } from "../../components/variables/varMain";

// ticket panel content

const container = new Container()
    .setColor(embedColor)
    .addComponents(
        new TextDisplay().setContent(
            "# Nagomi Ticket \n" +
            "-# Select from the below options when opening a ticket. Only one ticket can be open at a time. If you have multiple concerns please open a help ticket. \n" +
            "### Apply \n" +
            "```Apply for staff positions.``` \n" +
            "### Report \n" +
            "```Report another member to staff for breaking server rules.``` \n" +
            "### Partner \n" +
            "```Discuss partnership with our server here.``` \n" +
            "### Help \n" +
            "```General inquiries or any matters that do not fit any of the above.``` \n"
        )
    );



// ticket type selection

const selectMenu = new StringSelectMenu()
    .setCustomId("ticket:category")
    .setPlaceholder("Choose a ticket type")
    .setValuesLength({ min: 1, max: 1 })
    .setOptions(
        Object.entries(ticketTypeLabels).map(([value, label]) => {
            const descriptions: Record<string, string> = {
                apply: "Apply for staff positions.",
                report: "Report another member to staff for breaking server rules.",
                partner: "Discuss partnership with our server.",
                help: "General inquiries or matters that do not fit another category.",
            };

            return {
                label,
                value,
                description: descriptions[value] ?? `${label}`
            };
        })
    );

const row = new ActionRow<StringSelectMenu>()
    .setComponents([selectMenu]);



// ticket panel command

@Declare({
    name: "panel",
    description: "[ ADMIN ] Create ticket panel.",
    defaultMemberPermissions: ["Administrator"]
})
export default class TicketPanel extends Command {
    async onPermissionsFail(ctx: CommandContext) {
        await ctx.write({
            content: "Only server administrators can create the ticket panel.",
            flags: MessageFlags.Ephemeral
        });
    }

    async run(ctx: CommandContext) {
        if (!ctx.inGuild()) {
            await ctx.write({
                content: "The ticket panel can only be created in a server.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        if (!ctx.member.permissions.has(PermissionFlagsBits.Administrator)) {
            await ctx.write({
                content: "Only server administrators can create the ticket panel.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        await ctx.deferReply(true);

        try {
            await ctx.client.messages.write(ctx.channelId, {
                components: [container, row],
                flags: MessageFlags.IsComponentsV2
            });

            ctx.client.logger.info(
                `[TICKETS] Panel posted in channel ${ctx.channelId} by user ${ctx.author.id} in guild ${ctx.guildId}`
            );

            await ctx.deleteResponse();
        } catch (error) {
            console.error("[TICKETS] Failed to post ticket panel:", error);
            await ctx.editOrReply({
                content: "The ticket panel could not be posted. Please try again or contact a server administrator."
            });
        }
    }
}
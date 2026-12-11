import {
    Command,
    createStringOption,
    Declare,
    MessageFlags,
    Options,
    type CommandContext
} from "seyfert";
import { supportRoleIds } from "../../support/config";
import { closeSupportVent } from "../../support/closing";
import {
    postCloseRequest,
    reportVent
} from "../../support/messages";
import { supportReportModal } from "../../support/reportModal";
import {
    findOpenVentByOwner,
    findOpenVentsByStaff
} from "../../support/state";

// command options

const options = {
    action: createStringOption({
        description: "Choose an action for your current support conversation",
        required: true,
        choices: [
            { name: "Close conversation (assigned staff)", value: "close" },
            { name: "Request conversation close", value: "request_close" },
            { name: "Report support conversation", value: "report" },
        ]
    })
};



// options command

@Declare({
    name: "options",
    description: "Manage, report, or request closure of your current support conversation",
    integrationTypes: ["GuildInstall"],
    contexts: ["BotDM"]
})
@Options(options)
export default class ModmailOptionsCommand extends Command {
    async run(ctx: CommandContext<typeof options>) {
        if (ctx.inGuild()) {
            await ctx.write({
                content: "Use `/options` in the direct message conversation with the bot.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const { action } = ctx.options;
        if (action === "request_close") {
            const vent = findOpenVentByOwner(ctx.author.id);
            if (!vent) {
                await ctx.write({
                    content: "You do not have an active support conversation to request closing.",
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

            try {
                await postCloseRequest(ctx.client, vent);
                await ctx.write({
                    content: "Your close request was sent to the support team. The conversation remains open until staff closes it.",
                    flags: MessageFlags.Ephemeral
                });
            } catch (error) {
                ctx.client.logger.error(
                    `[MODMAIL] Failed to post a close request for support conversation ${vent.code}.`,
                    error
                );
                await ctx.write({
                    content: "Your close request could not be sent. Please try again or contact a server administrator.",
                    flags: MessageFlags.Ephemeral
                });
            }
            return;
        }

        const activeVents = findOpenVentsByStaff(ctx.author.id, ctx.channelId);
        if (action === "report" && activeVents.length === 0) {
            if (findOpenVentByOwner(ctx.author.id)) {
                await ctx.modal(supportReportModal());
                return;
            }
            await ctx.write({
                content: "You do not have an active support conversation to report.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        if (activeVents.length !== 1) {
            await ctx.write({
                content: activeVents.length === 0
                    ? "You do not have an active support conversation assigned to you in this DM."
                    : "More than one active support conversation is assigned to you. Contact an administrator to resolve the duplicate assignments.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }
        const vent = activeVents[0];

        try {
            const guild = await ctx.client.guilds.fetch(vent.guildId);
            const member = await guild.members.fetch(ctx.author.id);
            const memberRoleIds = member.roles.keys;
            const isSupportStaff = supportRoleIds().some(roleId =>
                memberRoleIds.includes(roleId)
            );
            if (!isSupportStaff) {
                await ctx.write({
                    content: "Only support staff can use `/options`.",
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

            if (action === "report") {
                if (vent.staffId !== ctx.author.id) {
                    await ctx.write({
                        content: "Only the assigned support staff member can report this conversation.",
                        flags: MessageFlags.Ephemeral
                    });
                    return;
                }

                await ctx.modal(supportReportModal());
                return;
            }

            const isAssignedStaff =
                vent.status === "claimed" && vent.staffId === ctx.author.id;
            if (!isAssignedStaff) {
                await ctx.write({
                    content: "Only the assigned support staff member can close this conversation.",
                    flags: MessageFlags.Ephemeral
                });
                return;
            }

            const ownerNotified = await closeSupportVent(
                ctx.client,
                vent,
                ctx.author.id
            );
            await ctx.write({
                content:
                    "Your support conversation is closed. Its transcript was sent to the transcript log channel." +
                    (ownerNotified ? "" : " The member could not be notified by DM."),
                flags: MessageFlags.Ephemeral
            });
        } catch (error) {
            ctx.client.logger.error(
                `[MODMAIL] Failed to run ${action} for support conversation ${vent.code}: member user ID ${vent.ownerId}, assigned staff user ID ${vent.staffId ?? "Unassigned"}, acting staff user ID ${ctx.author.id}.`,
                error
            );
            await ctx.write({
                content: `The support conversation could not be ${action === "report" ? "reported" : "closed"}. Please contact an administrator.`,
                flags: MessageFlags.Ephemeral
            });
        }
    }
}

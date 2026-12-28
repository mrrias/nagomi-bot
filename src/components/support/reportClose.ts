import {
    ComponentCommand,
    type ComponentContext,
    MessageFlags
} from "seyfert";
import { supportRoleIds } from "../../support/config";
import { closeSupportVent } from "../../support/closing";
import { findOpenVentByCode } from "../../support/state";

// close chat from support report

export default class CloseReportedVent extends ComponentCommand {
    componentType = "Button" as const;
    customId = /^support:report-close:[A-F0-9]{8}$/;

    async run(ctx: ComponentContext<"Button">) {
        if (
            !ctx.inGuild() ||
            ctx.channelId !== process.env.SUPPORT_REPORT_CHANNEL_ID
        ) {
            await ctx.write({
                content: "This close button can only be used in the configured support report channel.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const allowedRoleIds = supportRoleIds();
        if (!ctx.member.roles.keys.some(roleId => allowedRoleIds.includes(roleId))) {
            await ctx.write({
                content: "Only support staff can close support conversations.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        const code = ctx.customId.split(":")[2];
        const vent = findOpenVentByCode(code);
        if (!vent) {
            await ctx.write({
                content: "This support conversation is already closed or unavailable.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        await ctx.deferUpdate();
        let ownerNotified: boolean;
        try {
            ownerNotified = await closeSupportVent(
                ctx.client,
                vent,
                ctx.author.id
            );
        } catch (error) {
            ctx.client.logger.error(
                `[MODMAIL] Failed to close support conversation ${vent.code} from its report button.`,
                error
            );
            await ctx.followup({
                content: "The conversation could not be closed. The transcript could not be delivered.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        try {
            await ctx.message.edit({
                content:
                    `${ctx.message.content}\n\n` +
                    (vent.reportUsed
                        ? "This support conversation was closed following a report."
                        : "This support conversation was closed following the member's request."),
                components: []
            });
        } catch (error) {
            ctx.client.logger.error(
                `[MODMAIL] Closed support conversation ${vent.code}, but failed to update its report message.`,
                error
            );
            await ctx.followup({
                content: "The conversation was closed, but the report button could not be updated.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        await ctx.followup({
            content: ownerNotified
                ? "The support conversation was closed and the member was notified."
                : "The support conversation was closed, but the member could not be notified by DM.",
            flags: MessageFlags.Ephemeral
        });
    }
}

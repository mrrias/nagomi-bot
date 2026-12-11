import {
    Declare,
    Command,
    MessageFlags,
    type CommandContext,
    PermissionFlagsBits
} from "seyfert";
import { createChannelGuide } from "../../components/channelGuide";

// server guide command

@Declare({
    name: "guide",
    description: "[ ADMIN ] Post the server channel guide.",
    defaultMemberPermissions: ["Administrator"]
})
export default class ServerGuideCommand extends Command {
    async onPermissionsFail(ctx: CommandContext) {
        await ctx.write({
            content: "Only server administrators can post the channel guide.",
            flags: MessageFlags.Ephemeral
        });
    }

    async run(ctx: CommandContext) {
        if (!ctx.inGuild()) {
            await ctx.write({
                content: "The channel guide can only be posted in a server.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        if (!ctx.member.permissions.has(PermissionFlagsBits.Administrator)) {
            await ctx.write({
                content: "Only server administrators can post the channel guide.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        await ctx.deferReply(true);

        try {
            await ctx.client.messages.write(ctx.channelId, {
                components: [createChannelGuide()],
                flags: MessageFlags.IsComponentsV2
            });
            await ctx.deleteResponse();
        } catch (error) {
            console.error("[GUIDE] Failed to post the channel guide:", error);
            await ctx.editOrReply({
                content: "The channel guide could not be posted. Please try again or contact a server administrator."
            });
        }
    }
}

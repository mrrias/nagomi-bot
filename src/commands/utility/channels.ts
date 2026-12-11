import {
    Declare,
    Command,
    MessageFlags,
    type CommandContext
} from "seyfert";
import { createChannelGuide } from "../../components/channelGuide";

// channels command

@Declare({
    name: "channels",
    description: "View the server channel guide. (member guide command)"
})
export default class ChannelsCommand extends Command {
    async run(ctx: CommandContext) {
        if (!ctx.inGuild()) {
            await ctx.write({
                content: "The channel guide can only be viewed in a server.",
                flags: MessageFlags.Ephemeral
            });
            return;
        }

        await ctx.write({
            components: [createChannelGuide()],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
        });
    }
}

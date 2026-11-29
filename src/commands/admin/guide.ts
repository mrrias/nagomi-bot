import {
    Declare,
    Command,
    MessageFlags,
    type CommandContext,
    Container,
    TextDisplay,
    Separator,
    PermissionFlagsBits,
} from "seyfert";
import {
    embedColor,
    info,
    desk,
    posting,
    main,
    mental,
    voice
} from "../../components/variables/varMain";

type ChannelGroup = Record<string, { description: string; channelId: string }>;

const channelGroups: [string, ChannelGroup][] = [
    ["Information", info],
    ["Desk", desk],
    ["Posting", posting],
    ["Main", main],
    ["Mental", mental],
    ["Voice", voice]
];

const channelGuide = new Container()
    .setColor(embedColor)
    .addComponents(
        new TextDisplay().setContent("# Nagomi Channel Guide\n\nBelow is a list of channels and a short description of the use."),
        new Separator().setDivider(true),
        ...channelGroups.flatMap(([groupName, channels], index) => {
            const entries = Object.entries(channels)
                .filter(([, channel]) => channel.channelId)
                .map(([name, channel]) => {
                    const displayName = name.replace(/([a-z])([A-Z])/g, "$1 $2");
                    return `- **${displayName}** <#${channel.channelId}> **~** ${channel.description}`;
                });

            if (entries.length === 0) {
                return [];
            }

            const components: (TextDisplay | Separator)[] = [
                new TextDisplay().setContent(`### ${groupName}\n${entries.join("\n")}`)
            ];
            if (index < channelGroups.length - 1) {
                components.push(new Separator().setDivider(true));
            }
            return components;
        })
    );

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
                components: [channelGuide],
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

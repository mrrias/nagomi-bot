import { Container, Separator, TextDisplay } from "seyfert";
import {
    embedColor,
    info,
    desk,
    posting,
    main,
    mental,
    voice
} from "./variables/varMain";

// channel group definitions

type ChannelGroup = Record<string, { description: string; channelId: string }>;

const channelGroups: [string, ChannelGroup][] = [
    ["Information", info],
    ["Desk", desk],
    ["Posting", posting],
    ["Main", main],
    ["Mental", mental],
    ["Voice", voice]
];



// channel guide creation

export function createChannelGuide() {
    return new Container()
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
}

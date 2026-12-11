"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createChannelGuide = createChannelGuide;
const seyfert_1 = require("seyfert");
const varMain_1 = require("./variables/varMain");
const channelGroups = [
    ["Information", varMain_1.info],
    ["Desk", varMain_1.desk],
    ["Posting", varMain_1.posting],
    ["Main", varMain_1.main],
    ["Mental", varMain_1.mental],
    ["Voice", varMain_1.voice]
];
// channel guide creation
function createChannelGuide() {
    return new seyfert_1.Container()
        .setColor(varMain_1.embedColor)
        .addComponents(new seyfert_1.TextDisplay().setContent("# Nagomi Channel Guide\n\nBelow is a list of channels and a short description of the use."), new seyfert_1.Separator().setDivider(true), ...channelGroups.flatMap(([groupName, channels], index) => {
        const entries = Object.entries(channels)
            .filter(([, channel]) => channel.channelId)
            .map(([name, channel]) => {
            const displayName = name.replace(/([a-z])([A-Z])/g, "$1 $2");
            return `- **${displayName}** <#${channel.channelId}> **~** ${channel.description}`;
        });
        if (entries.length === 0) {
            return [];
        }
        const components = [
            new seyfert_1.TextDisplay().setContent(`### ${groupName}\n${entries.join("\n")}`)
        ];
        if (index < channelGroups.length - 1) {
            components.push(new seyfert_1.Separator().setDivider(true));
        }
        return components;
    }));
}

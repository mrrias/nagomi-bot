"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const varMain_1 = require("../../components/variables/varMain");
const channelGroups = [
    ["Information", varMain_1.info],
    ["Desk", varMain_1.desk],
    ["Posting", varMain_1.posting],
    ["Main", varMain_1.main],
    ["Mental", varMain_1.mental],
    ["Voice", varMain_1.voice]
];
const channelGuide = new seyfert_1.Container()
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
let ServerGuideCommand = class ServerGuideCommand extends seyfert_1.Command {
    async onPermissionsFail(ctx) {
        await ctx.write({
            content: "Only server administrators can post the channel guide.",
            flags: seyfert_1.MessageFlags.Ephemeral
        });
    }
    async run(ctx) {
        if (!ctx.inGuild()) {
            await ctx.write({
                content: "The channel guide can only be posted in a server.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        if (!ctx.member.permissions.has(seyfert_1.PermissionFlagsBits.Administrator)) {
            await ctx.write({
                content: "Only server administrators can post the channel guide.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        await ctx.deferReply(true);
        try {
            await ctx.client.messages.write(ctx.channelId, {
                components: [channelGuide],
                flags: seyfert_1.MessageFlags.IsComponentsV2
            });
            await ctx.deleteResponse();
        }
        catch (error) {
            console.error("[GUIDE] Failed to post the channel guide:", error);
            await ctx.editOrReply({
                content: "The channel guide could not be posted. Please try again or contact a server administrator."
            });
        }
    }
};
ServerGuideCommand = __decorate([
    (0, seyfert_1.Declare)({
        name: "guide",
        description: "[ ADMIN ] Post the server channel guide.",
        defaultMemberPermissions: ["Administrator"]
    })
], ServerGuideCommand);
exports.default = ServerGuideCommand;

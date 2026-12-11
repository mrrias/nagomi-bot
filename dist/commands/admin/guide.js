"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const channelGuide_1 = require("../../components/channelGuide");
// server guide command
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
                components: [(0, channelGuide_1.createChannelGuide)()],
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

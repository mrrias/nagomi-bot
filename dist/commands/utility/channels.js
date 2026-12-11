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
// channels command
let ChannelsCommand = class ChannelsCommand extends seyfert_1.Command {
    async run(ctx) {
        if (!ctx.inGuild()) {
            await ctx.write({
                content: "The channel guide can only be viewed in a server.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        await ctx.write({
            components: [(0, channelGuide_1.createChannelGuide)()],
            flags: seyfert_1.MessageFlags.IsComponentsV2 | seyfert_1.MessageFlags.Ephemeral
        });
    }
};
ChannelsCommand = __decorate([
    (0, seyfert_1.Declare)({
        name: "channels",
        description: "View the server channel guide. (member guide command)"
    })
], ChannelsCommand);
exports.default = ChannelsCommand;

"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const config_1 = require("../../support/config");
const applicationEmbed = new seyfert_1.Embed()
    .setColor(0xff99e9)
    .setTitle("Apply to the Nagomi team")
    .setDescription("Interested in joining the team? Submit your staff application using the button below. Staff must be members of our server, so please join to connect with the team and receive updates.");
const applicationButtons = [
    new seyfert_1.ActionRow().setComponents([
        new seyfert_1.Button()
            .setLabel("Apply")
            .setStyle(seyfert_1.ButtonStyle.Link)
            .setURL(config_1.staffApplicationUrl),
        new seyfert_1.Button()
            .setLabel("Join")
            .setStyle(seyfert_1.ButtonStyle.Link)
            .setURL(config_1.supportServerInvite)
    ])
];
let ApplyCommand = class ApplyCommand extends seyfert_1.Command {
    async run(ctx) {
        await ctx.write({
            embeds: [applicationEmbed],
            components: applicationButtons,
            flags: seyfert_1.MessageFlags.Ephemeral
        });
    }
};
ApplyCommand = __decorate([
    (0, seyfert_1.Declare)({
        name: "apply",
        description: "Apply to join the Nagomi team",
        integrationTypes: ["GuildInstall", "UserInstall"],
        contexts: ["Guild", "BotDM", "PrivateChannel"]
    })
], ApplyCommand);
exports.default = ApplyCommand;

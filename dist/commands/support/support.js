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
const state_1 = require("../../support/state");
// vent command
let VentCommand = class VentCommand extends seyfert_1.Command {
    async run(ctx) {
        const missing = (0, config_1.missingModmailConfiguration)();
        if (missing.length) {
            await ctx.write({
                content: `Modmail is not configured. Ask an administrator to set: ${missing.join(", ")}.`,
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const existing = (0, state_1.findOpenVentByOwner)(ctx.author.id);
        if (existing) {
            await ctx.write({
                content: "You already have an open support conversation. Please continue in your DMs with the bot.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const modal = new seyfert_1.Modal()
            .setCustomId("support:vent:intake")
            .setTitle("Anonymous support request")
            .setComponents([
            new seyfert_1.Label()
                .setLabel("Tell us a little about what's going on <3")
                .setComponent(new seyfert_1.TextInput()
                .setCustomId("support:vent:reason")
                .setStyle(seyfert_1.TextInputStyle.Paragraph)
                .setPlaceholder("I am struggling with...")
                .setLength({ min: 1, max: 1000 })
                .setRequired(true)),
            new seyfert_1.Label()
                .setLabel("What emotions are you feeling?")
                .setComponent(new seyfert_1.TextInput()
                .setCustomId("support:vent:help")
                .setStyle(seyfert_1.TextInputStyle.Paragraph)
                .setPlaceholder("I am feeling high/low/anxious/depressed...")
                .setLength({ min: 1, max: 1000 })
                .setRequired(true)),
            new seyfert_1.Label()
                .setLabel("Anything else you would like to add :3")
                .setComponent(new seyfert_1.TextInput()
                .setCustomId("support:vent:details")
                .setStyle(seyfert_1.TextInputStyle.Paragraph)
                .setPlaceholder("Anything else you would like support staff to know...")
                .setLength({ max: 1000 })
                .setRequired(false))
        ]);
        await ctx.modal(modal);
    }
};
VentCommand = __decorate([
    (0, seyfert_1.Declare)({
        name: "vent",
        description: "Open an anonymous support conversation.",
        integrationTypes: ["GuildInstall", "UserInstall"],
        contexts: ["Guild", "BotDM", "PrivateChannel"]
    })
], VentCommand);
exports.default = VentCommand;

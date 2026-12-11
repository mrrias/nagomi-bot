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
const closing_1 = require("../../support/closing");
const messages_1 = require("../../support/messages");
const reportModal_1 = require("../../support/reportModal");
const state_1 = require("../../support/state");
// command options
const options = {
    action: (0, seyfert_1.createStringOption)({
        description: "Choose an action for your current support conversation",
        required: true,
        choices: [
            { name: "Close conversation (assigned staff)", value: "close" },
            { name: "Request conversation close", value: "request_close" },
            { name: "Report support conversation", value: "report" },
        ]
    })
};
// options command
let ModmailOptionsCommand = class ModmailOptionsCommand extends seyfert_1.Command {
    async run(ctx) {
        if (ctx.inGuild()) {
            await ctx.write({
                content: "Use `/options` in the direct message conversation with the bot.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const { action } = ctx.options;
        if (action === "request_close") {
            const vent = (0, state_1.findOpenVentByOwner)(ctx.author.id);
            if (!vent) {
                await ctx.write({
                    content: "You do not have an active support conversation to request closing.",
                    flags: seyfert_1.MessageFlags.Ephemeral
                });
                return;
            }
            try {
                await (0, messages_1.postCloseRequest)(ctx.client, vent);
                await ctx.write({
                    content: "Your close request was sent to the support team. The conversation remains open until staff closes it.",
                    flags: seyfert_1.MessageFlags.Ephemeral
                });
            }
            catch (error) {
                ctx.client.logger.error(`[MODMAIL] Failed to post a close request for support conversation ${vent.code}.`, error);
                await ctx.write({
                    content: "Your close request could not be sent. Please try again or contact a server administrator.",
                    flags: seyfert_1.MessageFlags.Ephemeral
                });
            }
            return;
        }
        const activeVents = (0, state_1.findOpenVentsByStaff)(ctx.author.id, ctx.channelId);
        if (action === "report" && activeVents.length === 0) {
            if ((0, state_1.findOpenVentByOwner)(ctx.author.id)) {
                await ctx.modal((0, reportModal_1.supportReportModal)());
                return;
            }
            await ctx.write({
                content: "You do not have an active support conversation to report.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        if (activeVents.length !== 1) {
            await ctx.write({
                content: activeVents.length === 0
                    ? "You do not have an active support conversation assigned to you in this DM."
                    : "More than one active support conversation is assigned to you. Contact an administrator to resolve the duplicate assignments.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        const vent = activeVents[0];
        try {
            const guild = await ctx.client.guilds.fetch(vent.guildId);
            const member = await guild.members.fetch(ctx.author.id);
            const memberRoleIds = member.roles.keys;
            const isSupportStaff = (0, config_1.supportRoleIds)().some(roleId => memberRoleIds.includes(roleId));
            if (!isSupportStaff) {
                await ctx.write({
                    content: "Only support staff can use `/options`.",
                    flags: seyfert_1.MessageFlags.Ephemeral
                });
                return;
            }
            if (action === "report") {
                if (vent.staffId !== ctx.author.id) {
                    await ctx.write({
                        content: "Only the assigned support staff member can report this conversation.",
                        flags: seyfert_1.MessageFlags.Ephemeral
                    });
                    return;
                }
                await ctx.modal((0, reportModal_1.supportReportModal)());
                return;
            }
            const isAssignedStaff = vent.status === "claimed" && vent.staffId === ctx.author.id;
            if (!isAssignedStaff) {
                await ctx.write({
                    content: "Only the assigned support staff member can close this conversation.",
                    flags: seyfert_1.MessageFlags.Ephemeral
                });
                return;
            }
            const ownerNotified = await (0, closing_1.closeSupportVent)(ctx.client, vent, ctx.author.id);
            await ctx.write({
                content: "Your support conversation is closed. Its transcript was sent to the transcript log channel." +
                    (ownerNotified ? "" : " The member could not be notified by DM."),
                flags: seyfert_1.MessageFlags.Ephemeral
            });
        }
        catch (error) {
            ctx.client.logger.error(`[MODMAIL] Failed to run ${action} for support conversation ${vent.code}: member user ID ${vent.ownerId}, assigned staff user ID ${vent.staffId ?? "Unassigned"}, acting staff user ID ${ctx.author.id}.`, error);
            await ctx.write({
                content: `The support conversation could not be ${action === "report" ? "reported" : "closed"}. Please contact an administrator.`,
                flags: seyfert_1.MessageFlags.Ephemeral
            });
        }
    }
};
ModmailOptionsCommand = __decorate([
    (0, seyfert_1.Declare)({
        name: "options",
        description: "Manage, report, or request closure of your current support conversation",
        integrationTypes: ["GuildInstall"],
        contexts: ["BotDM"]
    }),
    (0, seyfert_1.Options)(options)
], ModmailOptionsCommand);
exports.default = ModmailOptionsCommand;

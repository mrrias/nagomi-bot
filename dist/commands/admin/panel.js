"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const types_1 = require("../../tickets/types");
const varMain_1 = require("../../components/variables/varMain");
// ticket panel content
const container = new seyfert_1.Container()
    .setColor(varMain_1.embedColor)
    .addComponents(new seyfert_1.TextDisplay().setContent("# Nagomi Ticket \n" +
    "-# Select from the below options when opening a ticket. Only one ticket can be open at a time. If you have multiple concerns please open a help ticket. \n" +
    "### Apply \n" +
    "```Apply for staff positions.``` \n" +
    "### Report \n" +
    "```Report another member to staff for breaking server rules.``` \n" +
    "### Partner \n" +
    "```Discuss partnership with our server here.``` \n" +
    "### Help \n" +
    "```General inquiries or any matters that do not fit any of the above.``` \n"));
// ticket type selection
const selectMenu = new seyfert_1.StringSelectMenu()
    .setCustomId("ticket:category")
    .setPlaceholder("Choose a ticket type")
    .setValuesLength({ min: 1, max: 1 })
    .setOptions(Object.entries(types_1.ticketTypeLabels).map(([value, label]) => {
    const descriptions = {
        apply: "Apply for staff positions.",
        report: "Report another member to staff for breaking server rules.",
        partner: "Discuss partnership with our server.",
        help: "General inquiries or matters that do not fit another category.",
    };
    return {
        label,
        value,
        description: descriptions[value] ?? `${label}`
    };
}));
const row = new seyfert_1.ActionRow()
    .setComponents([selectMenu]);
// ticket panel command
let TicketPanel = class TicketPanel extends seyfert_1.Command {
    async onPermissionsFail(ctx) {
        await ctx.write({
            content: "Only server administrators can create the ticket panel.",
            flags: seyfert_1.MessageFlags.Ephemeral
        });
    }
    async run(ctx) {
        if (!ctx.inGuild()) {
            await ctx.write({
                content: "The ticket panel can only be created in a server.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        if (!ctx.member.permissions.has(seyfert_1.PermissionFlagsBits.Administrator)) {
            await ctx.write({
                content: "Only server administrators can create the ticket panel.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        await ctx.deferReply(true);
        try {
            await ctx.client.messages.write(ctx.channelId, {
                components: [container, row],
                flags: seyfert_1.MessageFlags.IsComponentsV2
            });
            ctx.client.logger.info(`[TICKETS] Panel posted in channel ${ctx.channelId} by user ${ctx.author.id} in guild ${ctx.guildId}`);
            await ctx.deleteResponse();
        }
        catch (error) {
            console.error("[TICKETS] Failed to post ticket panel:", error);
            await ctx.editOrReply({
                content: "The ticket panel could not be posted. Please try again or contact a server administrator."
            });
        }
    }
};
TicketPanel = __decorate([
    (0, seyfert_1.Declare)({
        name: "panel",
        description: "[ ADMIN ] Create ticket panel.",
        defaultMemberPermissions: ["Administrator"]
    })
], TicketPanel);
exports.default = TicketPanel;

"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendBugReport = sendBugReport;
const seyfert_1 = require("seyfert");
// bug report command
let BugReportCommand = class BugReportCommand extends seyfert_1.Command {
    async run(ctx) {
        const modal = new seyfert_1.Modal()
            .setCustomId("bug-report")
            .setTitle("Report a bug")
            .setComponents([
            new seyfert_1.Label()
                .setLabel("Describe the bug")
                .setComponent(new seyfert_1.TextInput()
                .setCustomId("bug-report:reason")
                .setStyle(seyfert_1.TextInputStyle.Paragraph)
                .setPlaceholder("Describe what happened and how to reproduce it.")
                .setLength({ min: 1, max: 1500 })
                .setRequired(true)),
            new seyfert_1.Label()
                .setLabel("Screenshot")
                .setComponent(new seyfert_1.FileUpload()
                .setCustomId("bug-report:screenshot")
                .setFileTypes("image")
                .setMinValues(0)
                .setMaxValues(1)
                .setRequired(false))
        ]);
        await ctx.modal(modal);
    }
};
BugReportCommand = __decorate([
    (0, seyfert_1.Declare)({
        name: "bug",
        description: "Report a bug to our developer team."
    })
], BugReportCommand);
exports.default = BugReportCommand;
async function sendBugReport(ctx, reason, screenshot) {
    const targetChannelId = "1581831051758538812";
    const reportRecipientId = "1323481572032249933";
    try {
        const embed = new seyfert_1.Embed()
            .setColor(0xff99e9)
            .setTitle("Bug Report")
            .setDescription(reason)
            .setFields([{
                name: "Reported by",
                value: `<@${ctx.author.id}> (${ctx.author.username})`
            }])
            .setTimestamp();
        if (screenshot) {
            embed.setImage(screenshot);
        }
        await ctx.client.messages.write(targetChannelId, {
            content: `<@${reportRecipientId}>`,
            allowed_mentions: {
                parse: [],
                users: [reportRecipientId]
            },
            embeds: [embed],
            components: bugReportComponents()
        });
        await ctx.write({
            content: "Your bug report has been successfully sent!",
            flags: seyfert_1.MessageFlags.Ephemeral
        });
    }
    catch (error) {
        ctx.client.logger.error("[BUG-REPORT] Failed to send a bug report.", error);
        await ctx.write({
            content: "Failed to send the bug report. Please try again later.",
            flags: seyfert_1.MessageFlags.Ephemeral
        });
    }
}
function bugReportComponents() {
    const doneButton = new seyfert_1.Button()
        .setCustomId("bug-report:done")
        .setLabel("Done")
        .setStyle(seyfert_1.ButtonStyle.Success);
    const dismissButton = new seyfert_1.Button()
        .setCustomId("bug-report:dismiss")
        .setLabel("Dismiss")
        .setStyle(seyfert_1.ButtonStyle.Danger);
    return [
        new seyfert_1.ActionRow().setComponents([doneButton, dismissButton])
    ];
}

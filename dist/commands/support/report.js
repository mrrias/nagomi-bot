"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const reportModal_1 = require("../../support/reportModal");
const state_1 = require("../../support/state");
// member report command
let SupportReportCommand = class SupportReportCommand extends seyfert_1.Command {
    async run(ctx) {
        if (!(0, state_1.findOpenVentByOwner)(ctx.author.id)) {
            await ctx.write({
                content: "You do not have an active support conversation to report.",
                flags: seyfert_1.MessageFlags.Ephemeral
            });
            return;
        }
        await ctx.modal((0, reportModal_1.supportReportModal)());
    }
};
SupportReportCommand = __decorate([
    (0, seyfert_1.Declare)({
        name: "report",
        description: "Report your active support conversation to staff",
        integrationTypes: ["GuildInstall"],
        contexts: ["Guild", "BotDM"]
    })
], SupportReportCommand);
exports.default = SupportReportCommand;

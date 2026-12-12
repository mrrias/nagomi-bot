"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.supportReportModal = supportReportModal;
const seyfert_1 = require("seyfert");
// support report form
function supportReportModal() {
    return new seyfert_1.Modal()
        .setCustomId("support:report")
        .setTitle("Report support conversation")
        .setComponents([
        new seyfert_1.Label()
            .setLabel("Report reason")
            .setComponent(new seyfert_1.TextInput()
            .setCustomId("support:report:reason")
            .setStyle(seyfert_1.TextInputStyle.Paragraph)
            .setPlaceholder("I am reporting this chat because...")
            .setLength({ min: 1, max: 1000 })
            .setRequired(true))
    ]);
}

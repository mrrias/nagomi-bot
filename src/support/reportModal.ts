import {
    Label,
    Modal,
    TextInput,
    TextInputStyle
} from "seyfert";

// support report form

export function supportReportModal() {
    return new Modal()
        .setCustomId("support:report")
        .setTitle("Report support conversation")
        .setComponents([
            new Label()
                .setLabel("Report reason")
                .setComponent(
                    new TextInput()
                        .setCustomId("support:report:reason")
                        .setStyle(TextInputStyle.Paragraph)
                        .setPlaceholder("I am reporting this chat because...")
                        .setLength({ min: 1, max: 1000 })
                        .setRequired(true)
                )
        ]);
}

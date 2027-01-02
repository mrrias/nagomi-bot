import {
    ActionRow,
    Button,
    ButtonStyle,
    Command,
    Declare,
    Embed,
    MessageFlags,
    type CommandContext
} from "seyfert";
import {
    staffApplicationUrl,
    supportServerInvite
} from "../../support/config";

const applicationEmbed = new Embed()
    .setColor(0xff99e9)
    .setTitle("Apply to the Nagomi team")
    .setDescription(
        "Interested in joining the team? Submit your staff application using the button below. Staff must be members of our server, so please join to connect with the team and receive updates."
    );

const applicationButtons = [
    new ActionRow<Button>().setComponents([
        new Button()
            .setLabel("Apply")
            .setStyle(ButtonStyle.Link)
            .setURL(staffApplicationUrl),
        new Button()
            .setLabel("Join")
            .setStyle(ButtonStyle.Link)
            .setURL(supportServerInvite)
    ])
];

@Declare({
    name: "apply",
    description: "Apply to join the Nagomi team",
    integrationTypes: ["GuildInstall", "UserInstall"],
    contexts: ["Guild", "BotDM", "PrivateChannel"]
})
export default class ApplyCommand extends Command {
    async run(ctx: CommandContext) {
        await ctx.write({
            embeds: [applicationEmbed],
            components: applicationButtons,
            flags: MessageFlags.Ephemeral
        });
    }
}

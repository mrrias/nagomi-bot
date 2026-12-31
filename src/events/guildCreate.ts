import { ChannelType, createEvent } from "seyfert";
import { shouldWelcomeGuild } from "./guildTracking";
import { supportServerInvite } from "../support/config";

const welcomeMessage = [
    "Hi! I'm Nagomi, an anonymous support bot. Use `/vent` to start a private support conversation with our team.",
    `Join our support server: ${supportServerInvite}`,
    "[Terms](https://mrrias.github.io/nagomi-tos-privacy/terms.html) | [Privacy](https://mrrias.github.io/nagomi-tos-privacy/privacy.html)"
].join("\n");

export default createEvent({
    data: {
        name: "guildCreate"
    },
    async run(guild, client) {
        if (!shouldWelcomeGuild(guild.id)) {
            return;
        }

        try {
            const channels = await guild.channels.list();
            const textChannels = channels.filter(
                channel => channel.type === ChannelType.GuildText
            );
            const channel =
                textChannels.find(candidate => candidate.id === guild.systemChannelId) ??
                textChannels[0];

            if (!channel) {
                client.logger.warn(
                    `[NAGOMI] Could not find a text channel for the welcome message in guild ${guild.id}.`
                );
                return;
            }

            await client.messages.write(channel.id, { content: welcomeMessage });
        } catch (error) {
            client.logger.error(
                `[NAGOMI] Failed to send the welcome message in guild ${guild.id}.`,
                error
            );
        }
    }
});

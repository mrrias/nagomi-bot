"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const guildTracking_1 = require("./guildTracking");
const config_1 = require("../support/config");
const welcomeMessage = [
    "Hi! I'm Nagomi, an anonymous support bot. Use `/vent` to start a private support conversation with our team.",
    `Join our support server: ${config_1.supportServerInvite}`,
    "[Terms](https://mrrias.github.io/nagomi-tos-privacy/terms.html) | [Privacy](https://mrrias.github.io/nagomi-tos-privacy/privacy.html)"
].join("\n");
exports.default = (0, seyfert_1.createEvent)({
    data: {
        name: "guildCreate"
    },
    async run(guild, client) {
        if (!(0, guildTracking_1.shouldWelcomeGuild)(guild.id)) {
            return;
        }
        try {
            const channels = await guild.channels.list();
            const textChannels = channels.filter(channel => channel.type === seyfert_1.ChannelType.GuildText);
            const channel = textChannels.find(candidate => candidate.id === guild.systemChannelId) ??
                textChannels[0];
            if (!channel) {
                client.logger.warn(`[NAGOMI] Could not find a text channel for the welcome message in guild ${guild.id}.`);
                return;
            }
            await client.messages.write(channel.id, { content: welcomeMessage });
        }
        catch (error) {
            client.logger.error(`[NAGOMI] Failed to send the welcome message in guild ${guild.id}.`, error);
        }
    }
});

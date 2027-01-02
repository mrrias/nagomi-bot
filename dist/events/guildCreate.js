"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const guildTracking_1 = require("./guildTracking");
const config_1 = require("../support/config");
const welcomeEmbed = new seyfert_1.Embed()
    .setColor(0xff99e9)
    .setTitle("Welcome to Nagomi!")
    .setDescription("I'm an anonymous support bot. Use `/vent` to start a private support conversation with our team.\n\nInterested in joining the team? Apply using the button below. Staff must be members of this server.");
const welcomeComponents = [
    new seyfert_1.ActionRow().setComponents([
        new seyfert_1.Button()
            .setLabel("Join")
            .setStyle(seyfert_1.ButtonStyle.Link)
            .setURL(config_1.supportServerInvite),
        new seyfert_1.Button()
            .setLabel("Apply")
            .setStyle(seyfert_1.ButtonStyle.Link)
            .setURL(config_1.staffApplicationUrl),
        new seyfert_1.Button()
            .setLabel("Terms")
            .setStyle(seyfert_1.ButtonStyle.Link)
            .setURL(config_1.termsOfServiceUrl),
        new seyfert_1.Button()
            .setLabel("Privacy")
            .setStyle(seyfert_1.ButtonStyle.Link)
            .setURL(config_1.privacyPolicyUrl)
    ])
];
function messageTimestamp(messageId) {
    if (!messageId) {
        return 0;
    }
    return Number((BigInt(messageId) >> 22n) + 1420070400000n);
}
exports.default = (0, seyfert_1.createEvent)({
    data: {
        name: "guildCreate"
    },
    async run(guild, client) {
        if (!(0, guildTracking_1.shouldWelcomeGuild)(guild.id)) {
            return;
        }
        let channels;
        try {
            channels = await guild.channels.list();
        }
        catch (error) {
            client.logger.error(`[NAGOMI] Failed to fetch text channels for the welcome message in guild ${guild.id}.`, error);
            return;
        }
        const textChannels = channels.filter(channel => channel.isTextGuild());
        if (textChannels.length === 0) {
            client.logger.warn(`[NAGOMI] Could not find a text channel for the welcome message in guild ${guild.id}.`);
            return;
        }
        const preferredChannels = textChannels.filter(channel => channel.name.split(/[-_ ]+/).some(name => name === "general" || name === "chat"));
        const channelsToScore = preferredChannels.length > 0
            ? preferredChannels
            : textChannels;
        const activityScores = [];
        for (const channel of channelsToScore) {
            try {
                const messages = await channel.messages.list({ limit: 100 });
                const humanMessages = messages.filter(message => !message.author.bot);
                activityScores.push({
                    channel,
                    humanMessageCount: humanMessages.length,
                    latestHumanMessage: humanMessages.reduce((latest, message) => Math.max(latest, messageTimestamp(message.id)), 0)
                });
            }
            catch (error) {
                if (seyfert_1.SeyfertError.is(error, "API_Forbidden_50013")) {
                    client.logger.warn(`[NAGOMI] Missing Read Message History permission to check activity in channel ${channel.id}.`, error);
                }
                else {
                    client.logger.error(`[NAGOMI] Failed to check activity in channel ${channel.id}.`, error);
                }
                activityScores.push({
                    channel,
                    humanMessageCount: -1,
                    latestHumanMessage: 0
                });
            }
        }
        activityScores.sort((left, right) => right.humanMessageCount - left.humanMessageCount ||
            right.latestHumanMessage - left.latestHumanMessage);
        const orderedChannels = [
            ...activityScores.map(score => score.channel),
            ...textChannels.filter(channel => !channelsToScore.some(candidate => candidate.id === channel.id))
        ];
        let lastPermissionError;
        for (const channel of orderedChannels) {
            try {
                await client.messages.write(channel.id, {
                    embeds: [welcomeEmbed],
                    components: welcomeComponents
                });
                return;
            }
            catch (error) {
                if (!seyfert_1.SeyfertError.is(error, "API_Forbidden_50013")) {
                    client.logger.error(`[NAGOMI] Failed to send the welcome message in channel ${channel.id} of guild ${guild.id}.`, error);
                    return;
                }
                lastPermissionError = error;
                client.logger.warn(`[NAGOMI] Missing permission to send the welcome message in channel ${channel.id}; trying another text channel.`, error);
            }
        }
        client.logger.error(`[NAGOMI] Could not send the welcome message in any text channel in guild ${guild.id}.`, lastPermissionError);
    }
});

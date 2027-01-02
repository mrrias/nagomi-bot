"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.supportIntakeEmbed = supportIntakeEmbed;
exports.supportMessageEmbed = supportMessageEmbed;
exports.ventClaimComponents = ventClaimComponents;
exports.reportCloseComponents = reportCloseComponents;
exports.postQueueNotice = postQueueNotice;
exports.sendTranscript = sendTranscript;
exports.reportVent = reportVent;
exports.postCloseRequest = postCloseRequest;
exports.notifySupportStaffReportClosed = notifySupportStaffReportClosed;
exports.messageText = messageText;
const seyfert_1 = require("seyfert");
const state_1 = require("./state");
const config_1 = require("./config");
// queue messages
function supportIntakeEmbed(vent) {
    const intake = vent.intake;
    const embed = new seyfert_1.Embed()
        .setColor(0xFF99BD)
        .setTitle("Anonymous support request")
        .setFields([
        {
            name: "Origin guild ID",
            value: vent.sourceGuildId ?? "Bot DM"
        },
        {
            name: "What is your reason for coming to us today?",
            value: intake?.reason || "Not provided"
        },
        {
            name: "How can we help?",
            value: intake?.help || "Not provided"
        },
        ...(intake?.additionalDetails
            ? [{
                    name: "Anything else we should know?",
                    value: intake.additionalDetails
                }]
            : [])
    ])
        .setTimestamp(new Date(vent.openedAt));
    return embed;
}
function supportMessageEmbed(title, content, attachmentUrls = []) {
    return new seyfert_1.Embed()
        .setColor(0xFF99BD)
        .setTitle(title)
        .setDescription(messageText(content, attachmentUrls))
        .setTimestamp();
}
function ventClaimComponents(ventId) {
    const claimButton = new seyfert_1.Button()
        .setCustomId(`modmail:claim:${ventId}`)
        .setLabel("Claim")
        .setStyle(seyfert_1.ButtonStyle.Primary);
    return [new seyfert_1.ActionRow().setComponents([claimButton])];
}
function reportCloseComponents(ventId) {
    const closeButton = new seyfert_1.Button()
        .setCustomId(`support:report-close:${ventId}`)
        .setLabel("Close")
        .setStyle(seyfert_1.ButtonStyle.Danger);
    return [new seyfert_1.ActionRow().setComponents([closeButton])];
}
async function postQueueNotice(client, vent) {
    const supportRoles = (0, config_1.supportRoleIds)();
    return client.messages.write(vent.queueChannelId, {
        content: supportRoles.map(roleId => `<@&${roleId}>`).join(" "),
        embeds: [supportIntakeEmbed(vent)],
        components: ventClaimComponents(vent.id),
        allowed_mentions: {
            parse: [],
            roles: supportRoles
        }
    });
}
// transcript and report delivery
async function sendTranscript(client, vent, closedBy) {
    const channelId = await getLogChannel(client, vent, process.env.SUPPORT_TRANSCRIPT_CHANNEL_ID, "SUPPORT_TRANSCRIPT_CHANNEL_ID");
    await client.messages.write(channelId, {
        embeds: [closedTranscriptEmbed(vent, closedBy)],
        files: [transcriptAttachment(vent)]
    });
}
async function reportVent(client, vent, reason) {
    const channelId = await getLogChannel(client, vent, process.env.SUPPORT_REPORT_CHANNEL_ID, "SUPPORT_REPORT_CHANNEL_ID");
    const seniorRoles = (0, config_1.headStaffRoleIds)();
    if (seniorRoles.length === 0) {
        throw new Error("SENIOR_SUPPORT_SUPPORT_ROLE_IDS is not configured.");
    }
    const previouslyReported = vent.reportUsed;
    vent.reportUsed = true;
    (0, state_1.saveVent)(vent);
    try {
        await client.messages.write(channelId, {
            content: `${seniorRoles.map(roleId => `<@&${roleId}>`).join(" ")}\n` +
                "## Support report\n" +
                `Report reason: ${reason}`,
            files: [transcriptAttachment(vent, false)],
            components: reportCloseComponents(vent.id),
            allowed_mentions: {
                parse: [],
                roles: seniorRoles
            }
        });
    }
    catch (error) {
        vent.reportUsed = previouslyReported;
        (0, state_1.saveVent)(vent);
        throw error;
    }
}
async function postCloseRequest(client, vent) {
    const channelId = await getLogChannel(client, vent, process.env.SUPPORT_REPORT_CHANNEL_ID, "SUPPORT_REPORT_CHANNEL_ID");
    await client.messages.write(channelId, {
        content: "## Support conversation close request\n" +
            "The member requested to close this conversation.",
        files: [transcriptAttachment(vent, false)],
        components: reportCloseComponents(vent.id),
        allowed_mentions: { parse: [] }
    });
}
async function notifySupportStaffReportClosed(client, vent) {
    const supportRoles = (0, config_1.supportRoleIds)();
    await client.messages.write(vent.queueChannelId, {
        content: `${supportRoles.map(roleId => `<@&${roleId}>`).join(" ")} ` +
            "A support conversation was closed following a report.",
        allowed_mentions: {
            parse: [],
            roles: supportRoles
        }
    });
}
// support log channel lookup
async function getLogChannel(client, vent, channelId, settingName) {
    if (!channelId) {
        throw new Error(`${settingName} is not configured.`);
    }
    const channel = await client.channels.fetch(channelId);
    if (channel.type !== seyfert_1.ChannelType.GuildText ||
        !("guildId" in channel) ||
        channel.guildId !== vent.guildId) {
        throw new Error(`${settingName} must be a text channel in the support server.`);
    }
    return channelId;
}
function transcriptAttachment(vent, includeUserIds = true) {
    return new seyfert_1.AttachmentBuilder()
        .setName(`support-transcript-${vent.code}.txt`)
        .setFile("buffer", Buffer.from((0, state_1.transcriptFor)(vent, includeUserIds), "utf8"));
}
function closedTranscriptEmbed(vent, closedBy) {
    return new seyfert_1.Embed()
        .setColor(0xFF99BD)
        .setTitle(`Support conversation closed - ${vent.code}`)
        .setDescription("The complete conversation transcript is attached.")
        .setFields([
        {
            name: "Member ID",
            value: `\`${vent.ownerId}\``,
            inline: true
        },
        {
            name: "Assigned staff ID",
            value: vent.staffId ? `\`${vent.staffId}\`` : "Unassigned",
            inline: true
        },
        {
            name: "Closed by",
            value: `\`${closedBy}\``,
            inline: true
        },
        {
            name: "Origin",
            value: vent.sourceGuildId ? `\`${vent.sourceGuildId}\`` : "Bot DM",
            inline: true
        },
        {
            name: "Opened",
            value: vent.openedAt,
            inline: true
        },
        {
            name: "Messages",
            value: String(vent.messages.length),
            inline: true
        },
        {
            name: "Reported",
            value: vent.reportUsed ? "Yes" : "No",
            inline: true
        }
    ])
        .setTimestamp();
}
// message formatting
function messageText(content, attachmentUrls) {
    const body = content.trim() || "[Attachment]";
    const attachments = attachmentUrls.map(url => `[Attachment] ${url}`).join("\n");
    const combined = attachments ? `${body}\n${attachments}` : body;
    return combined.length > 1800
        ? `${combined.slice(0, 1790)}\n[Message truncated]`
        : combined;
}

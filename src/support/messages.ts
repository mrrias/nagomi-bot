import {
    ActionRow,
    AttachmentBuilder,
    Button,
    ButtonStyle,
    ChannelType,
    Embed,
    type UsingClient
} from "seyfert";
import type { Vent } from "./state";
import { saveVent, transcriptFor } from "./state";
import { headStaffRoleIds, supportRoleIds } from "./config";

// queue messages

export function supportIntakeEmbed(vent: Vent) {
    const intake = vent.intake;
    const embed = new Embed()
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

export function supportMessageEmbed(
    title: string,
    content: string,
    attachmentUrls: string[] = []
) {
    return new Embed()
        .setColor(0xFF99BD)
        .setTitle(title)
        .setDescription(messageText(content, attachmentUrls))
        .setTimestamp();
}

export function ventClaimComponents(ventId: string) {
    const claimButton = new Button()
        .setCustomId(`modmail:claim:${ventId}`)
        .setLabel("Claim")
        .setStyle(ButtonStyle.Primary);
    return [new ActionRow<Button>().setComponents([claimButton])];
}

export function reportCloseComponents(ventId: string) {
    const closeButton = new Button()
        .setCustomId(`support:report-close:${ventId}`)
        .setLabel("Close")
        .setStyle(ButtonStyle.Danger);
    return [new ActionRow<Button>().setComponents([closeButton])];
}

export async function postQueueNotice(
    client: UsingClient,
    vent: Vent
) {
    const supportRoles = supportRoleIds();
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

export async function sendTranscript(
    client: UsingClient,
    vent: Vent,
    closedBy: string
) {
    const channelId = await getLogChannel(
        client,
        vent,
        process.env.SUPPORT_TRANSCRIPT_CHANNEL_ID,
        "SUPPORT_TRANSCRIPT_CHANNEL_ID"
    );
    await client.messages.write(channelId, {
        embeds: [closedTranscriptEmbed(vent, closedBy)],
        files: [transcriptAttachment(vent)]
    });
}

export async function reportVent(
    client: UsingClient,
    vent: Vent,
    reason: string
) {
    const channelId = await getLogChannel(
        client,
        vent,
        process.env.SUPPORT_REPORT_CHANNEL_ID,
        "SUPPORT_REPORT_CHANNEL_ID"
    );
    const seniorRoles = headStaffRoleIds();
    if (seniorRoles.length === 0) {
        throw new Error("SENIOR_SUPPORT_SUPPORT_ROLE_IDS is not configured.");
    }

    const previouslyReported = vent.reportUsed;
    vent.reportUsed = true;
    saveVent(vent);
    try {
        await client.messages.write(channelId, {
            content:
                `${seniorRoles.map(roleId => `<@&${roleId}>`).join(" ")}\n` +
                "## Support report\n" +
                `Report reason: ${reason}`,
            files: [transcriptAttachment(vent, false)],
            components: reportCloseComponents(vent.id),
            allowed_mentions: {
                parse: [],
                roles: seniorRoles
            }
        });
    } catch (error) {
        vent.reportUsed = previouslyReported;
        saveVent(vent);
        throw error;
    }
}

export async function postCloseRequest(
    client: UsingClient,
    vent: Vent
) {
    const channelId = await getLogChannel(
        client,
        vent,
        process.env.SUPPORT_REPORT_CHANNEL_ID,
        "SUPPORT_REPORT_CHANNEL_ID"
    );
    await client.messages.write(channelId, {
        content:
            "## Support conversation close request\n" +
            "The member requested to close this conversation.",
        files: [transcriptAttachment(vent, false)],
        components: reportCloseComponents(vent.id),
        allowed_mentions: { parse: [] }
    });
}

export async function notifySupportStaffReportClosed(
    client: UsingClient,
    vent: Vent
) {
    const supportRoles = supportRoleIds();
    await client.messages.write(vent.queueChannelId, {
        content:
            `${supportRoles.map(roleId => `<@&${roleId}>`).join(" ")} ` +
            "A support conversation was closed following a report.",
        allowed_mentions: {
            parse: [],
            roles: supportRoles
        }
    });
}



// support log channel lookup

async function getLogChannel(
    client: UsingClient,
    vent: Vent,
    channelId: string | undefined,
    settingName: string
) {
    if (!channelId) {
        throw new Error(`${settingName} is not configured.`);
    }

    const channel = await client.channels.fetch(channelId);
    if (
        channel.type !== ChannelType.GuildText ||
        !("guildId" in channel) ||
        channel.guildId !== vent.guildId
    ) {
        throw new Error(`${settingName} must be a text channel in the support server.`);
    }

    return channelId;
}

function transcriptAttachment(vent: Vent, includeUserIds = true) {
    return new AttachmentBuilder()
        .setName(`support-transcript-${vent.code}.txt`)
        .setFile(
            "buffer",
            Buffer.from(transcriptFor(vent, includeUserIds), "utf8")
        );
}

function closedTranscriptEmbed(vent: Vent, closedBy: string) {
    return new Embed()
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

export function messageText(content: string, attachmentUrls: string[]) {
    const body = content.trim() || "[Attachment]";
    const attachments = attachmentUrls.map(url => `[Attachment] ${url}`).join("\n");
    const combined = attachments ? `${body}\n${attachments}` : body;
    return combined.length > 1800
        ? `${combined.slice(0, 1790)}\n[Message truncated]`
        : combined;
}

import { randomBytes } from "node:crypto";
import {
    existsSync,
    mkdirSync,
    readFileSync,
    renameSync,
    writeFileSync
} from "node:fs";
import { join } from "node:path";

// support data types

export type VentMessage = {
    sender: "member" | "staff";
    content: string;
    attachments: string[];
    createdAt: string;
};

export type SupportIntake = {
    reason: string;
    help: string;
    additionalDetails: string;
};

export type Vent = {
    id: string;
    code: string;
    ownerId: string;
    guildId: string;
    sourceGuildId?: string;
    queueChannelId: string;
    queueMessageId?: string;
    status: "waiting" | "claimed" | "closed";
    staffId?: string;
    staffDmChannelId?: string;
    staffMessageIds: string[];
    messages: VentMessage[];
    intake?: SupportIntake;
    reportUsed?: boolean;
    openedAt: string;
    closedAt?: string;
};



// support state storage

const statePath = join(process.cwd(), "data", "vent-data.json");
let tickets: Vent[] | undefined;

function getTickets() {
    if (tickets) {
        return tickets;
    }

    if (!existsSync(statePath)) {
        tickets = [];
        return tickets;
    }

    const parsed: unknown = JSON.parse(readFileSync(statePath, "utf8"));
    if (
        typeof parsed !== "object" ||
        parsed === null ||
        !("tickets" in parsed) ||
        !Array.isArray(parsed.tickets)
    ) {
        throw new Error("The modmail state file has an invalid format.");
    }

    tickets = parsed.tickets as Vent[];
    return tickets;
}

export function saveTickets() {
    const directory = join(process.cwd(), "data");
    mkdirSync(directory, { recursive: true });
    const temporaryPath = `${statePath}.${process.pid}.tmp`;
    writeFileSync(temporaryPath, JSON.stringify({ tickets: getTickets() }, null, 2), "utf8");
    renameSync(temporaryPath, statePath);
}



// support conversation management

export function createVent(
    ownerId: string,
    guildId: string,
    queueChannelId: string,
    intake: SupportIntake,
    sourceGuildId?: string
) {
    const code = randomBytes(4).toString("hex").toUpperCase();
    const vent: Vent = {
        id: code,
        code,
        ownerId,
        guildId,
        sourceGuildId,
        queueChannelId,
        status: "waiting",
        staffMessageIds: [],
        messages: [],
        intake,
        reportUsed: false,
        openedAt: new Date().toISOString()
    };

    getTickets().push(vent);
    saveTickets();
    return vent;
}

export function findOpenVentByOwner(ownerId: string) {
    return getTickets().find(
        ticket => ticket.ownerId === ownerId && ticket.status !== "closed"
    );
}

export function findOpenVentByCode(code: string) {
    return getTickets().find(
        ticket => ticket.code === code.toUpperCase() && ticket.status !== "closed"
    );
}

export function findOpenVentsByStaff(staffId: string, dmChannelId?: string) {
    return getTickets().filter(
        ticket =>
            ticket.status === "claimed" &&
            ticket.staffId === staffId &&
            (!dmChannelId || ticket.staffDmChannelId === dmChannelId)
    );
}

export function removeVent(ventId: string) {
    const index = getTickets().findIndex(ticket => ticket.id === ventId);
    if (index !== -1) {
        getTickets().splice(index, 1);
        saveTickets();
    }
}



// support transcripts

export function transcriptFor(vent: Vent, includeUserIds = true) {
    const header = [
        "Support conversation transcript",
        `Report used: ${vent.reportUsed ? "Yes" : "No"}`,
        `Origin guild ID: ${vent.sourceGuildId ?? "Bot DM"}`,
        ...(includeUserIds
            ? [
                `Member user ID: ${vent.ownerId}`,
                `Assigned staff user ID: ${vent.staffId ?? "Unclaimed"}`
            ]
            : []),
        `Opened: ${formatTranscriptTimestamp(vent.openedAt)}`
    ].join("\n");
    const intake = vent.intake
        ? [
            "Intake:",
            `Reason: ${vent.intake.reason}`,
            `How we can help: ${vent.intake.help}`,
            ...(vent.intake.additionalDetails
                ? [`Additional details: ${vent.intake.additionalDetails}`]
                : [])
        ].join("\n")
        : undefined;
    const messages = vent.messages.length
        ? vent.messages.flatMap(message => {
            const label = message.sender === "member" ? "Member" : "Staff";
            const attachments = message.attachments.map(url => `  Attachment: ${url}`);
            return [
                `[${formatTranscriptTimestamp(message.createdAt)}] ${label}: ${message.content || "[no text content]"}`,
                ...attachments
            ];
        })
        : ["No messages recorded."];

    return [
        header,
        intake,
        ["Messages:", ...messages].join("\n")
    ].filter(Boolean).join("\n\n");
}

function formatTranscriptTimestamp(timestamp: string) {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid support timestamp: ${timestamp}`);
    }

    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    const hour = String(date.getUTCHours()).padStart(2, "0");
    const minute = String(date.getUTCMinutes()).padStart(2, "0");
    const second = String(date.getUTCSeconds()).padStart(2, "0");
    return `${year}-${month}-${day} ${hour}:${minute}:${second} UTC`;
}

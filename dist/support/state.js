"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveTickets = saveTickets;
exports.createVent = createVent;
exports.findOpenVentByOwner = findOpenVentByOwner;
exports.findOpenVentByCode = findOpenVentByCode;
exports.findOpenVentsByStaff = findOpenVentsByStaff;
exports.removeVent = removeVent;
exports.transcriptFor = transcriptFor;
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
// support state storage
const statePath = (0, node_path_1.join)(process.cwd(), "data", "vent-data.json");
let tickets;
function getTickets() {
    if (tickets) {
        return tickets;
    }
    if (!(0, node_fs_1.existsSync)(statePath)) {
        tickets = [];
        return tickets;
    }
    const parsed = JSON.parse((0, node_fs_1.readFileSync)(statePath, "utf8"));
    if (typeof parsed !== "object" ||
        parsed === null ||
        !("tickets" in parsed) ||
        !Array.isArray(parsed.tickets)) {
        throw new Error("The modmail state file has an invalid format.");
    }
    tickets = parsed.tickets;
    return tickets;
}
function saveTickets() {
    const directory = (0, node_path_1.join)(process.cwd(), "data");
    (0, node_fs_1.mkdirSync)(directory, { recursive: true });
    const temporaryPath = `${statePath}.${process.pid}.tmp`;
    (0, node_fs_1.writeFileSync)(temporaryPath, JSON.stringify({ tickets: getTickets() }, null, 2), "utf8");
    (0, node_fs_1.renameSync)(temporaryPath, statePath);
}
// support conversation management
function createVent(ownerId, guildId, queueChannelId, intake, sourceGuildId) {
    const code = (0, node_crypto_1.randomBytes)(4).toString("hex").toUpperCase();
    const vent = {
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
function findOpenVentByOwner(ownerId) {
    return getTickets().find(ticket => ticket.ownerId === ownerId && ticket.status !== "closed");
}
function findOpenVentByCode(code) {
    return getTickets().find(ticket => ticket.code === code.toUpperCase() && ticket.status !== "closed");
}
function findOpenVentsByStaff(staffId, dmChannelId) {
    return getTickets().filter(ticket => ticket.status === "claimed" &&
        ticket.staffId === staffId &&
        (!dmChannelId || ticket.staffDmChannelId === dmChannelId));
}
function removeVent(ventId) {
    const index = getTickets().findIndex(ticket => ticket.id === ventId);
    if (index !== -1) {
        getTickets().splice(index, 1);
        saveTickets();
    }
}
// support transcripts
function transcriptFor(vent, includeUserIds = true) {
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
function formatTranscriptTimestamp(timestamp) {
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

"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveVent = saveVent;
exports.addVentMessage = addVentMessage;
exports.addStaffMessageId = addStaffMessageId;
exports.clearStaffMessageIds = clearStaffMessageIds;
exports.createVent = createVent;
exports.findOpenVentByOwner = findOpenVentByOwner;
exports.findOpenVentByCode = findOpenVentByCode;
exports.findOpenVentsByStaff = findOpenVentsByStaff;
exports.removeVent = removeVent;
exports.transcriptFor = transcriptFor;
const node_crypto_1 = require("node:crypto");
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
// support state storage
const dataDirectory = (0, node_path_1.join)(process.cwd(), "data");
const databasePath = (0, node_path_1.join)(dataDirectory, "nagomi.sqlite");
(0, node_fs_1.mkdirSync)(dataDirectory, { recursive: true, mode: 0o700 });
(0, node_fs_1.chmodSync)(dataDirectory, 0o700);
const database = new better_sqlite3_1.default(databasePath);
(0, node_fs_1.chmodSync)(databasePath, 0o600);
database.pragma("journal_mode = WAL");
database.pragma("synchronous = FULL");
database.pragma("foreign_keys = ON");
database.pragma("busy_timeout = 5000");
const schemaVersion = database.pragma("user_version", { simple: true });
if (schemaVersion > 1) {
    throw new Error(`The support database schema version ${schemaVersion} is newer than this bot supports.`);
}
database.exec(`
    CREATE TABLE IF NOT EXISTS vents (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        owner_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        source_guild_id TEXT,
        queue_channel_id TEXT NOT NULL,
        queue_message_id TEXT,
        status TEXT NOT NULL CHECK (status IN ('waiting', 'claimed', 'closed')),
        staff_id TEXT,
        staff_dm_channel_id TEXT,
        intake_reason TEXT,
        intake_help TEXT,
        intake_additional_details TEXT,
        report_used INTEGER NOT NULL DEFAULT 0 CHECK (report_used IN (0, 1)),
        opened_at TEXT NOT NULL,
        closed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS vents_owner_status
        ON vents(owner_id, status);
    CREATE INDEX IF NOT EXISTS vents_staff_status
        ON vents(staff_id, status, staff_dm_channel_id);

    CREATE TABLE IF NOT EXISTS vent_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vent_id TEXT NOT NULL REFERENCES vents(id) ON DELETE CASCADE,
        sender TEXT NOT NULL CHECK (sender IN ('member', 'staff')),
        content TEXT NOT NULL,
        attachments TEXT NOT NULL,
        created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS vent_messages_order
        ON vent_messages(vent_id, id);

    CREATE TABLE IF NOT EXISTS staff_message_ids (
        vent_id TEXT NOT NULL REFERENCES vents(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        message_id TEXT NOT NULL,
        PRIMARY KEY (vent_id, position),
        UNIQUE (vent_id, message_id)
    );
`);
database.pragma("user_version = 1");
const selectVent = database.prepare("SELECT * FROM vents WHERE id = ?");
const selectMessages = database.prepare(`
    SELECT sender, content, attachments, created_at
    FROM vent_messages
    WHERE vent_id = ?
    ORDER BY id
`);
const selectStaffMessageIds = database.prepare(`
    SELECT message_id
    FROM staff_message_ids
    WHERE vent_id = ?
    ORDER BY position
`);
function getVent(id) {
    const row = selectVent.get(id);
    if (!row) {
        return undefined;
    }
    const intake = row.intake_reason === null
        ? undefined
        : {
            reason: row.intake_reason,
            help: row.intake_help ?? "",
            additionalDetails: row.intake_additional_details ?? ""
        };
    return {
        id: row.id,
        code: row.code,
        ownerId: row.owner_id,
        guildId: row.guild_id,
        sourceGuildId: row.source_guild_id ?? undefined,
        queueChannelId: row.queue_channel_id,
        queueMessageId: row.queue_message_id ?? undefined,
        status: row.status,
        staffId: row.staff_id ?? undefined,
        staffDmChannelId: row.staff_dm_channel_id ?? undefined,
        staffMessageIds: selectStaffMessageIds.all(id).map(result => result.message_id),
        messages: selectMessages.all(id).map(result => {
            const message = result;
            const attachments = JSON.parse(message.attachments);
            if (!Array.isArray(attachments) || !attachments.every(item => typeof item === "string")) {
                throw new Error(`Support conversation ${row.code} has invalid stored attachments.`);
            }
            return {
                sender: message.sender,
                content: message.content,
                attachments,
                createdAt: message.created_at
            };
        }),
        intake,
        reportUsed: row.report_used === 1,
        openedAt: row.opened_at,
        closedAt: row.closed_at ?? undefined
    };
}
const insertVentStatement = database.prepare(`
    INSERT INTO vents (
        id, code, owner_id, guild_id, source_guild_id, queue_channel_id,
        queue_message_id, status, staff_id, staff_dm_channel_id,
        intake_reason, intake_help, intake_additional_details, report_used,
        opened_at, closed_at
    ) VALUES (
        @id, @code, @ownerId, @guildId, @sourceGuildId, @queueChannelId,
        @queueMessageId, @status, @staffId, @staffDmChannelId,
        @intakeReason, @intakeHelp, @intakeAdditionalDetails, @reportUsed,
        @openedAt, @closedAt
    )
`);
const insertMessage = database.prepare(`
    INSERT INTO vent_messages (vent_id, sender, content, attachments, created_at)
    VALUES (?, ?, ?, ?, ?)
`);
const insertStaffMessageId = database.prepare(`
    INSERT INTO staff_message_ids (vent_id, position, message_id)
    VALUES (?, ?, ?)
`);
function insertVent(vent) {
    insertVentStatement.run({
        ...vent,
        sourceGuildId: vent.sourceGuildId ?? null,
        queueMessageId: vent.queueMessageId ?? null,
        staffId: vent.staffId ?? null,
        staffDmChannelId: vent.staffDmChannelId ?? null,
        intakeReason: vent.intake?.reason ?? null,
        intakeHelp: vent.intake?.help ?? null,
        intakeAdditionalDetails: vent.intake?.additionalDetails ?? null,
        reportUsed: vent.reportUsed ? 1 : 0,
        closedAt: vent.closedAt ?? null
    });
    vent.messages.forEach(message => insertMessage.run(vent.id, message.sender, message.content, JSON.stringify(message.attachments), message.createdAt));
    vent.staffMessageIds.forEach((messageId, position) => insertStaffMessageId.run(vent.id, position, messageId));
}
const updateVent = database.prepare(`
    UPDATE vents
    SET queue_message_id = @queueMessageId,
        status = @status,
        staff_id = @staffId,
        staff_dm_channel_id = @staffDmChannelId,
        report_used = @reportUsed,
        closed_at = @closedAt
    WHERE id = @id
`);
function saveVent(vent) {
    const result = updateVent.run({
        id: vent.id,
        queueMessageId: vent.queueMessageId ?? null,
        status: vent.status,
        staffId: vent.staffId ?? null,
        staffDmChannelId: vent.staffDmChannelId ?? null,
        reportUsed: vent.reportUsed ? 1 : 0,
        closedAt: vent.closedAt ?? null
    });
    if (result.changes !== 1) {
        throw new Error(`Cannot save missing support conversation ${vent.id}.`);
    }
}
function addVentMessage(vent, message) {
    insertMessage.run(vent.id, message.sender, message.content, JSON.stringify(message.attachments), message.createdAt);
    vent.messages.push(message);
}
function addStaffMessageId(vent, messageId) {
    const position = database.prepare("SELECT COALESCE(MAX(position), -1) + 1 AS next_position FROM staff_message_ids WHERE vent_id = ?").get(vent.id).next_position;
    insertStaffMessageId.run(vent.id, position, messageId);
    vent.staffMessageIds.push(messageId);
}
function clearStaffMessageIds(vent) {
    database.prepare("DELETE FROM staff_message_ids WHERE vent_id = ?").run(vent.id);
    vent.staffMessageIds = [];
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
    database.transaction(() => insertVent(vent))();
    return vent;
}
function findOpenVentByOwner(ownerId) {
    const row = database.prepare(`
        SELECT id FROM vents
        WHERE owner_id = ? AND status <> 'closed'
        ORDER BY rowid
        LIMIT 1
    `).get(ownerId);
    return row ? getVent(row.id) : undefined;
}
function findOpenVentByCode(code) {
    const row = database.prepare(`
        SELECT id FROM vents
        WHERE code = ? AND status <> 'closed'
        LIMIT 1
    `).get(code.toUpperCase());
    return row ? getVent(row.id) : undefined;
}
function findOpenVentsByStaff(staffId, dmChannelId) {
    const rows = dmChannelId
        ? database.prepare(`
            SELECT id FROM vents
            WHERE status = 'claimed' AND staff_id = ? AND staff_dm_channel_id = ?
            ORDER BY rowid
        `).all(staffId, dmChannelId)
        : database.prepare(`
            SELECT id FROM vents
            WHERE status = 'claimed' AND staff_id = ?
            ORDER BY rowid
        `).all(staffId);
    return rows.map(row => getVent(row.id));
}
function removeVent(ventId) {
    database.prepare("DELETE FROM vents WHERE id = ?").run(ventId);
}
// support transcripts
function transcriptFor(vent, includeUserIds = true) {
    const header = [
        `# Support conversation ${vent.code}`,
        "## Details",
        `- **Report used:** ${vent.reportUsed ? "Yes" : "No"}`,
        `- **Origin guild ID:** ${vent.sourceGuildId ?? "Bot DM"}`,
        ...(includeUserIds
            ? [
                `- **Member user ID:** ${vent.ownerId}`,
                `- **Assigned staff user ID:** ${vent.staffId ?? "Unclaimed"}`
            ]
            : []),
        `- **Opened:** ${formatTranscriptTimestamp(vent.openedAt)}`
    ].join("\n");
    const intake = vent.intake
        ? [
            "## Intake",
            `**Reason:** ${vent.intake.reason}`,
            `**How we can help:** ${vent.intake.help}`,
            ...(vent.intake.additionalDetails
                ? [`**Additional details:** ${vent.intake.additionalDetails}`]
                : [])
        ].join("\n")
        : undefined;
    const messages = vent.messages.length
        ? vent.messages.map(message => {
            const label = message.sender === "member" ? "Member" : "Staff";
            return [
                `### ${label} - ${formatTranscriptTimestamp(message.createdAt)}`,
                message.content || "[No text content]",
                ...message.attachments.map(url => `- Attachment: ${url}`)
            ].join("\n");
        }).join("\n\n---\n\n")
        : "No messages recorded.";
    return [
        header,
        intake,
        `## Messages\n\n${messages}`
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

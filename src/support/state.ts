import { randomBytes } from "node:crypto";
import Database from "better-sqlite3";
import {
    chmodSync,
    mkdirSync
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

const dataDirectory = join(process.cwd(), "data");
const databasePath = join(dataDirectory, "nagomi.sqlite");
mkdirSync(dataDirectory, { recursive: true, mode: 0o700 });
chmodSync(dataDirectory, 0o700);

const database = new Database(databasePath);
chmodSync(databasePath, 0o600);
database.pragma("journal_mode = WAL");
database.pragma("synchronous = FULL");
database.pragma("foreign_keys = ON");
database.pragma("busy_timeout = 5000");

const schemaVersion = database.pragma("user_version", { simple: true }) as number;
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

type VentRow = {
    id: string;
    code: string;
    owner_id: string;
    guild_id: string;
    source_guild_id: string | null;
    queue_channel_id: string;
    queue_message_id: string | null;
    status: Vent["status"];
    staff_id: string | null;
    staff_dm_channel_id: string | null;
    intake_reason: string | null;
    intake_help: string | null;
    intake_additional_details: string | null;
    report_used: number;
    opened_at: string;
    closed_at: string | null;
};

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

function getVent(id: string) {
    const row = selectVent.get(id) as VentRow | undefined;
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
        staffMessageIds: selectStaffMessageIds.all(id).map(
            result => (result as { message_id: string }).message_id
        ),
        messages: selectMessages.all(id).map(result => {
            const message = result as {
                sender: VentMessage["sender"];
                content: string;
                attachments: string;
                created_at: string;
            };
            const attachments: unknown = JSON.parse(message.attachments);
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
    } satisfies Vent;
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

function insertVent(vent: Vent) {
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
    vent.messages.forEach(message =>
        insertMessage.run(
            vent.id,
            message.sender,
            message.content,
            JSON.stringify(message.attachments),
            message.createdAt
        )
    );
    vent.staffMessageIds.forEach((messageId, position) =>
        insertStaffMessageId.run(vent.id, position, messageId)
    );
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

export function saveVent(vent: Vent) {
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

export function addVentMessage(vent: Vent, message: VentMessage) {
    insertMessage.run(
        vent.id,
        message.sender,
        message.content,
        JSON.stringify(message.attachments),
        message.createdAt
    );
    vent.messages.push(message);
}

export function addStaffMessageId(vent: Vent, messageId: string) {
    const position = (database.prepare(
        "SELECT COALESCE(MAX(position), -1) + 1 AS next_position FROM staff_message_ids WHERE vent_id = ?"
    ).get(vent.id) as { next_position: number }).next_position;
    insertStaffMessageId.run(vent.id, position, messageId);
    vent.staffMessageIds.push(messageId);
}

export function clearStaffMessageIds(vent: Vent) {
    database.prepare("DELETE FROM staff_message_ids WHERE vent_id = ?").run(vent.id);
    vent.staffMessageIds = [];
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

    database.transaction(() => insertVent(vent))();
    return vent;
}

export function findOpenVentByOwner(ownerId: string) {
    const row = database.prepare(`
        SELECT id FROM vents
        WHERE owner_id = ? AND status <> 'closed'
        ORDER BY rowid
        LIMIT 1
    `).get(ownerId) as { id: string } | undefined;
    return row ? getVent(row.id) : undefined;
}

export function findOpenVentByCode(code: string) {
    const row = database.prepare(`
        SELECT id FROM vents
        WHERE code = ? AND status <> 'closed'
        LIMIT 1
    `).get(code.toUpperCase()) as { id: string } | undefined;
    return row ? getVent(row.id) : undefined;
}

export function findOpenVentsByStaff(staffId: string, dmChannelId?: string) {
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
    return rows.map(row => getVent((row as { id: string }).id)!);
}

export function removeVent(ventId: string) {
    database.prepare("DELETE FROM vents WHERE id = ?").run(ventId);
}



// support transcripts

export function transcriptFor(vent: Vent, includeUserIds = true) {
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

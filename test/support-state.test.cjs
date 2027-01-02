const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { existsSync, mkdtempSync, rmSync } = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const stateModule = path.resolve(__dirname, "../dist/support/state.js");

test("creates and persists SQLite support state across restarts", () => {
    const directory = mkdtempSync(path.join(os.tmpdir(), "nagomi-storage-"));
    const databasePath = path.join(directory, "data", "nagomi.sqlite");

    function run(script) {
        const result = spawnSync(process.execPath, ["-e", script], {
            cwd: directory,
            encoding: "utf8"
        });
        assert.equal(result.status, 0, result.stderr || result.stdout);
    }

    try {
        run(`
            const assert = require("node:assert/strict");
            const state = require(${JSON.stringify(stateModule)});
            assert.equal(state.findOpenVentByOwner("member-1"), undefined);
            const vent = state.createVent(
                "member-1",
                "guild-1",
                "queue-1",
                { reason: "I need help", help: "Please contact me", additionalDetails: "" }
            );
            vent.queueMessageId = "queue-message-1";
            vent.status = "claimed";
            vent.staffId = "staff-1";
            vent.staffDmChannelId = "dm-1";
            state.saveVent(vent);
            state.addStaffMessageId(vent, "staff-message-1");
            state.addVentMessage(vent, {
                sender: "member",
                content: "Please help",
                attachments: ["https://example.test/attachment"],
                createdAt: "2026-01-01T00:00:00.000Z"
            });
            vent.reportUsed = true;
            state.saveVent(vent);
            assert.ok(vent.code);
        `);
        assert.equal(existsSync(databasePath), true);

        run(`
            const assert = require("node:assert/strict");
            const state = require(${JSON.stringify(stateModule)});
            const vent = state.findOpenVentByOwner("member-1");
            assert.equal(vent.status, "claimed");
            assert.equal(vent.queueMessageId, "queue-message-1");
            assert.equal(vent.reportUsed, true);
            assert.equal(vent.messages.length, 1);
            assert.deepEqual(vent.staffMessageIds, ["staff-message-1"]);
            assert.equal(state.findOpenVentByCode(vent.code).id, vent.id);
            assert.equal(state.findOpenVentsByStaff("staff-1", "dm-1").length, 1);
            const transcript = state.transcriptFor(vent);
            assert.match(transcript, /^# Support conversation/m);
            assert.match(transcript, /^## Intake/m);
            assert.match(transcript, /^## Messages/m);
            assert.match(transcript, /Please help/);
            assert.match(transcript, /https:\\/\\/example\\.test\\/attachment/);
            state.removeVent(vent.id);
            assert.equal(state.findOpenVentByOwner("member-1"), undefined);
        `);
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
});

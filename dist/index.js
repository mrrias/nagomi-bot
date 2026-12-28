"use strict";
// 4.1
Object.defineProperty(exports, "__esModule", { value: true });
exports.client = void 0;
//  notes  //
// AI ASSISTANCE USED
// Nagomi bot has been dedicated to its support function. All other commands have been moved to a new server specific bot.
// AI was used in the testing for these changes as well as testing of global functionality.
// Further testing and development is planned to further improve this bot.
//  requirements  //
require("dotenv/config");
const seyfert_1 = require("seyfert");
// bot client
const client = new seyfert_1.Client({
    presence: shardId => ({
        status: seyfert_1.PresenceUpdateStatus.Online,
        activities: [{
                name: "Use /vent for support",
                type: seyfert_1.ActivityType.Streaming
            }],
        since: Date.now(),
        afk: false
    })
});
exports.client = client;
// process error handlers
process.on("unhandledRejection", reason => {
    console.error("[NAGOMI] Unhandled promise rejection:", reason);
});
process.on("uncaughtException", error => {
    console.error("[NAGOMI] Uncaught exception:", error);
    process.exit(1);
});
// bot startup
async function startBot() {
    try {
        await client.start();
        console.log("[NAGOMI] Bot started successfully!");
        await client.uploadCommands();
        console.log("[NAGOMI] Application commands uploaded successfully!");
    }
    catch (error) {
        console.error("[NAGOMI] Failed to start:", error);
        process.exitCode = 1;
    }
}
void startBot();

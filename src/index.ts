
// 3.4



//  notes  //

// changed prism -> nagomi
// moved ticket close button out of embed
// changes untested, but should work fine



//  requirements  //

import "dotenv/config";

import {
    Client,
    ActivityType,
    PresenceUpdateStatus
} from "seyfert";

// bot client

const client = new Client({
    presence: shardId => ({
        status: PresenceUpdateStatus.Online,
        activities: [{
            name: "Use /help to get started!",
            type: ActivityType.Streaming
        }],
        since: Date.now(),
        afk: false
    })
});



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
    } catch (error) {
        console.error("[NAGOMI] Failed to start:", error);
        process.exitCode = 1;
    }
}

void startBot();

export { client };

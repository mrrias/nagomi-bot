
// NEW VERSION
// 3.0



//  notes  //

// MAJOR UPDATES
/*
Venting system added
Vent related commands and logs all complete
This is version one of vent system so may be bugs

----------------------------------------------------------------------------------

Data folder and vent data file have been pushed for this update 
as they have been emptied, however, these will not be pushed again
in future updates to the bot.

----------------------------------------------------------------------------------

Currently only one vent can be openned by a 
user at a time and staff are only able to take one vent on at a time
We will aim to upgrade the amount of chats staff can reply to at once 
but currently I am unsure as to how to make that work.
*/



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

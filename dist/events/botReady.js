"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const guildTracking_1 = require("./guildTracking");
// bot ready event
exports.default = (0, seyfert_1.createEvent)({
    data: {
        name: "botReady",
        once: true
    },
    run(user, client) {
        (0, guildTracking_1.markBotReady)();
        client.logger.info(`Ready! Logged in as ${user.username}`);
    }
});

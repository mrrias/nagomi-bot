
import { createEvent } from "seyfert";
import { markBotReady } from "./guildTracking";

// bot ready event

export default createEvent({
    data: {
        name: "botReady",
        once: true
    },
    run(user, client) {
        markBotReady();
        client.logger.info(`Ready! Logged in as ${user.username}`);
    }
});


import { createEvent } from "seyfert";

// bot ready event

export default createEvent({
    data: {
        name: "botReady",
        once: true
    },
    run(user, client) {
        client.logger.info(`Ready! Logged in as ${user.username}`);
    }
});

import type { UsingClient } from "seyfert";
import {
    notifySupportStaffReportClosed,
    sendTranscript,
    supportMessageEmbed
} from "./messages";
import { removeVent, type Vent } from "./state";

// support conversation closing

export async function closeSupportVent(
    client: UsingClient,
    vent: Vent,
    closedBy: string
) {
    await sendTranscript(client, vent, closedBy);
    removeVent(vent.id);

    const wasReported = vent.reportUsed === true;
    if (wasReported) {
        try {
            await notifySupportStaffReportClosed(client, vent);
        } catch (error) {
            client.logger.error(
                `[MODMAIL] Support conversation ${vent.code} was closed following a report, but support staff could not be notified.`,
                error
            );
        }
    }

    let ownerNotified = true;
    try {
        const owner = await client.users.fetch(vent.ownerId);
        await owner.write({
            embeds: [
                supportMessageEmbed(
                    wasReported
                        ? "Support conversation closed following report"
                        : "Support conversation closed",
                    wasReported
                        ? "Your support conversation was closed following a report."
                        : "Your anonymous support conversation has been closed."
                )
            ]
        });
    } catch (error) {
        ownerNotified = false;
        client.logger.error(
            `[MODMAIL] Failed to notify the member that support conversation ${vent.code} was closed.`,
            error
        );
    }

    client.logger.info(
        `[MODMAIL] Closed support conversation ${vent.code}: member user ID ${vent.ownerId}, assigned staff user ID ${vent.staffId ?? "Unassigned"}, closed by user ID ${closedBy}.`
    );
    return ownerNotified;
}

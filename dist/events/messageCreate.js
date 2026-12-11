"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const seyfert_1 = require("seyfert");
const state_1 = require("../support/state");
const messages_1 = require("../support/messages");
// direct message relay
exports.default = (0, seyfert_1.createEvent)({
    data: {
        name: "messageCreate"
    },
    async run(message, client) {
        if (message.author.bot || message.guildId) {
            return;
        }
        const text = message.content ?? "";
        const attachments = message.attachments.map(attachment => attachment.url);
        if (!text.trim() && attachments.length === 0) {
            return;
        }
        const ownedVent = (0, state_1.findOpenVentByOwner)(message.author.id);
        const staffVents = (0, state_1.findOpenVentsByStaff)(message.author.id, message.channelId);
        const referenceId = message.messageReference?.messageId;
        const staffVent = referenceId
            ? staffVents.find(ticket => ticket.staffMessageIds.includes(referenceId))
            : staffVents.length === 1
                ? staffVents[0]
                : undefined;
        if (staffVent) {
            const vent = staffVent;
            try {
                const owner = await client.users.fetch(vent.ownerId);
                await owner.write({
                    embeds: [
                        (0, messages_1.supportMessageEmbed)("Support team", text, attachments)
                    ]
                });
                vent.messages.push({
                    sender: "staff",
                    content: text,
                    attachments,
                    createdAt: new Date().toISOString()
                });
                (0, state_1.saveTickets)();
            }
            catch (error) {
                client.logger.error(`[MODMAIL] Failed to relay a staff reply for support conversation ${vent.code}.`, error);
                await client.messages.write(message.channelId, {
                    embeds: [
                        (0, messages_1.supportMessageEmbed)("Delivery failed", "Your reply could not be delivered. Please try again.")
                    ]
                });
            }
            return;
        }
        if (staffVents.length > 1) {
            await client.messages.write(message.channelId, {
                embeds: [
                    (0, messages_1.supportMessageEmbed)("Support reply not sent", "More than one support conversation is assigned to you. Reply to a forwarded support message or contact an administrator.")
                ]
            });
            return;
        }
        if (!ownedVent && staffVents.length > 0) {
            await client.messages.write(message.channelId, {
                embeds: [
                    (0, messages_1.supportMessageEmbed)("Support reply not sent", "Your support message could not be matched to an active conversation.")
                ]
            });
            return;
        }
        const vent = ownedVent;
        if (!vent) {
            return;
        }
        if (vent.status === "claimed" && vent.staffId && vent.staffDmChannelId) {
            try {
                const staff = await client.users.fetch(vent.staffId);
                const forwarded = await staff.write({
                    embeds: [
                        (0, messages_1.supportMessageEmbed)("Member message", text, attachments)
                    ]
                });
                vent.staffMessageIds.push(forwarded.id);
            }
            catch (error) {
                client.logger.error(`[MODMAIL] Failed to relay a member message for support conversation ${vent.code}.`, error);
                await client.messages.write(message.channelId, {
                    embeds: [
                        (0, messages_1.supportMessageEmbed)("Support message not delivered", "Your message could not be delivered to staff. Please try again.")
                    ]
                });
                return;
            }
        }
        vent.messages.push({
            sender: "member",
            content: text,
            attachments,
            createdAt: new Date().toISOString()
        });
        (0, state_1.saveTickets)();
    }
});

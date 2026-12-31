"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shouldWelcomeGuild = shouldWelcomeGuild;
exports.markBotReady = markBotReady;
let ready = false;
const observedGuildIds = new Set();
function shouldWelcomeGuild(guildId) {
    const isNewGuild = !observedGuildIds.has(guildId);
    observedGuildIds.add(guildId);
    return ready && isNewGuild;
}
function markBotReady() {
    ready = true;
}

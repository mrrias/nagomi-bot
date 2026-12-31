let ready = false;
const observedGuildIds = new Set<string>();

export function shouldWelcomeGuild(guildId: string) {
    const isNewGuild = !observedGuildIds.has(guildId);
    observedGuildIds.add(guildId);
    return ready && isNewGuild;
}

export function markBotReady() {
    ready = true;
}

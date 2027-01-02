// modmail configuration

export const staffApplicationUrl = "https://support-application-jet.vercel.app/";
export const supportServerInvite = "https://discord.gg/6JnmHpChCn";
export const termsOfServiceUrl = "https://mrrias.github.io/nagomi-tos-privacy/terms.html";
export const privacyPolicyUrl = "https://mrrias.github.io/nagomi-tos-privacy/privacy.html";

export function configuredIds(name: string) {
    return (process.env[name] ?? "")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean);
}

export function supportRoleIds() {
    return [
        ...configuredIds("SENIOR_SUPPORT_SUPPORT_ROLE_IDS"),
        ...configuredIds("STAFF_SUPPORT_SUPPORT_ROLE_IDS"),
        ...configuredIds("TRIAL_SUPPORT_SUPPORT_ROLE_IDS")
    ];
}

export function headStaffRoleIds() {
    return configuredIds("SENIOR_SUPPORT_SUPPORT_ROLE_IDS");
}

export function missingModmailConfiguration() {
    const required = [
        "SUPPORT_QUEUE_CHANNEL_ID",
        "SENIOR_SUPPORT_SUPPORT_ROLE_IDS",
        "STAFF_SUPPORT_SUPPORT_ROLE_IDS",
        "TRIAL_SUPPORT_SUPPORT_ROLE_IDS",
        "SUPPORT_REPORT_CHANNEL_ID",
        "SUPPORT_TRANSCRIPT_CHANNEL_ID"
    ];
    return required.filter(name => configuredIds(name).length === 0);
}

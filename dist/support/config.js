"use strict";
// modmail configuration
Object.defineProperty(exports, "__esModule", { value: true });
exports.privacyPolicyUrl = exports.termsOfServiceUrl = exports.supportServerInvite = exports.staffApplicationUrl = void 0;
exports.configuredIds = configuredIds;
exports.supportRoleIds = supportRoleIds;
exports.headStaffRoleIds = headStaffRoleIds;
exports.missingModmailConfiguration = missingModmailConfiguration;
exports.staffApplicationUrl = "https://support-application-jet.vercel.app/";
exports.supportServerInvite = "https://discord.gg/6JnmHpChCn";
exports.termsOfServiceUrl = "https://mrrias.github.io/nagomi-tos-privacy/terms.html";
exports.privacyPolicyUrl = "https://mrrias.github.io/nagomi-tos-privacy/privacy.html";
function configuredIds(name) {
    return (process.env[name] ?? "")
        .split(",")
        .map(value => value.trim())
        .filter(Boolean);
}
function supportRoleIds() {
    return [
        ...configuredIds("SENIOR_SUPPORT_SUPPORT_ROLE_IDS"),
        ...configuredIds("STAFF_SUPPORT_SUPPORT_ROLE_IDS"),
        ...configuredIds("TRIAL_SUPPORT_SUPPORT_ROLE_IDS")
    ];
}
function headStaffRoleIds() {
    return configuredIds("SENIOR_SUPPORT_SUPPORT_ROLE_IDS");
}
function missingModmailConfiguration() {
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

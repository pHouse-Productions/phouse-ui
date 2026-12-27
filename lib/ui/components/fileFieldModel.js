"use client";
export const isInFlight = ({ status, }) => status === "uploading" || status === "reading";
/**
 * Checks a file against an `accept` list, such as ".pdf,image/*". A file with
 * neither a type nor an ending passes, because a phone may not know either.
 */
export const isAccepted = ({ name, mimeType }, accept) => {
    const rules = (accept ?? "")
        .split(",")
        .map((rule) => rule.trim().toLowerCase())
        .filter(Boolean);
    const type = mimeType?.toLowerCase() ?? "";
    const file = name.toLowerCase();
    if (rules.length === 0 || (type === "" && !file.includes(".")))
        return true;
    return rules.some((rule) => {
        if (rule === "*/*")
            return true;
        if (rule.startsWith("."))
            return file.endsWith(rule);
        return rule.endsWith("/*")
            ? type.startsWith(rule.slice(0, -1))
            : type === rule;
    });
};
export const isImage = ({ mimeType = "" }) => mimeType.startsWith("image/");
export const formatFileSize = (bytes) => {
    if (bytes < 1000)
        return `${bytes} B`;
    const units = ["KB", "MB", "GB"];
    const step = Math.min(units.length, Math.floor(Math.log10(Math.max(bytes, 1)) / 3));
    const amount = bytes / 1000 ** step;
    return `${amount < 10 ? Math.round(amount * 10) / 10 : Math.round(amount)} ${units[step - 1]}`;
};
let count = 0;
export const createFileId = () => {
    count += 1;
    return `file-${Date.now().toString(36)}-${count}`;
};
const countFiles = (count) => count === 1 ? "1 file" : `${count} files`;
/** Why some of the picked files were left out, or null when all fit. */
export const describeLeftOut = (wrongType, tooMany, maxFiles) => {
    const reasons = [
        wrongType > 0 &&
            `${countFiles(wrongType)} left out, because the type is not accepted.`,
        tooMany > 0 &&
            `${countFiles(tooMany)} left out. You can add up to ${maxFiles}.`,
    ].filter(Boolean);
    return reasons.length > 0 ? reasons.join(" ") : null;
};

"use client";
/** "1250.5", "$1,250.50" or "-3". Commas only count as thousands separators. */
const moneyText = /^(-?)(\d+|\d{1,3}(?:,\d{3})+)?(?:\.(\d{0,2}))?$/;
/**
 * Reads typed money as whole cents, without rounding. Returns undefined when blank,
 * and NaN for anything unclear, such as "12,5" or a third decimal.
 */
export const parseCents = (text) => {
    const cleaned = text.replaceAll(/[\s$€£¥]/g, "");
    if (cleaned === "")
        return undefined;
    const match = moneyText.exec(cleaned);
    if (!match)
        return NaN;
    const [, sign, whole = "", decimals = ""] = match;
    if (whole === "" && decimals === "")
        return NaN;
    const cents = Number(whole.replaceAll(",", "") + decimals.padEnd(2, "0"));
    if (!Number.isSafeInteger(cents))
        return NaN;
    return sign && cents !== 0 ? -cents : cents;
};
/** Writes whole cents as "1250.50", or as "1,250.50" with `grouped`. */
export const formatCents = (cents, { grouped = false } = {}) => {
    const rounded = Math.round(cents);
    if (!Number.isSafeInteger(rounded))
        return "";
    const digits = String(Math.abs(rounded)).padStart(3, "0");
    const whole = digits.slice(0, -2);
    const shown = grouped ? whole.replaceAll(/\B(?=(\d{3})+$)/g, ",") : whole;
    return `${rounded < 0 ? "-" : ""}${shown}.${digits.slice(-2)}`;
};

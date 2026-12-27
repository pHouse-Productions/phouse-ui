"use client";
import { formatDateOnly, formatTimeOnly, isDateOnly, isTimeOnly, } from "../utils/dateOnly.js";
import { areValuesEqual, } from "./recordFormModel.js";
/** True when a value counts as blank for follow-up fill rules. */
export const isBlankValue = (value) => value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "") ||
    (Array.isArray(value) && value.length === 0);
/** A suggestion as the control holds it, or undefined when it cannot fit. */
const toDraftValue = (field, value) => {
    if (value === undefined)
        return undefined;
    if (field.kind === "custom")
        return value;
    if (field.type === "switch")
        return typeof value === "boolean" ? value : undefined;
    if (value !== null &&
        typeof value !== "string" &&
        typeof value !== "number" &&
        typeof value !== "boolean")
        return undefined;
    const text = value === null ? "" : String(value);
    if (field.type === "select") {
        const option = field.options.find((item) => item.value === text);
        return option && !option.disabled ? text : undefined;
    }
    if (field.type === "date" && text !== "")
        return isDateOnly(text) ? text : undefined;
    if (field.type === "time" && text !== "")
        return isTimeOnly(text) ? text : undefined;
    if (field.type === "number" && text !== "")
        return Number.isFinite(Number(text.replaceAll(",", ""))) ? text : undefined;
    return text;
};
/**
 * Suggestions worth showing. Unknown, disabled and skipped fields, values that
 * do not fit and values already there are dropped.
 */
export const getProposals = (fields, draft, result, options) => {
    const proposals = {};
    for (const field of fields) {
        if (options?.skipKeys?.has(field.name))
            continue;
        const suggestion = result.fields[field.name];
        if (!suggestion || field.disabled)
            continue;
        const value = toDraftValue(field, suggestion.value);
        const fallback = field.kind === "custom"
            ? field.defaultValue
            : field.type === "switch"
                ? false
                : "";
        const previousValue = draft[field.name] !== undefined ? draft[field.name] : fallback;
        if (value === undefined || areValuesEqual(value, previousValue))
            continue;
        const { confidence, reason } = suggestion;
        proposals[field.name] = { value, previousValue, confidence, reason };
    }
    return proposals;
};
/** A draft value in the words the control uses. */
export const describeDraftValue = (field, value) => {
    if (field.kind === "custom") {
        if (field.formatValue)
            return field.formatValue(value);
        if (value === null || value === undefined)
            return "";
        if (Array.isArray(value))
            return value.map(String).join(", ");
        if (typeof value === "boolean")
            return value ? "On" : "Off";
        if (typeof value === "object")
            return JSON.stringify(value);
        return String(value);
    }
    if (typeof value === "boolean")
        return value ? "On" : "Off";
    const text = value === null || value === undefined ? "" : String(value);
    if (field.type === "select")
        return field.options.find((item) => item.value === text)?.label ?? text;
    if (field.type === "date")
        return formatDateOnly(text);
    if (field.type === "time")
        return formatTimeOnly(text);
    return field.type === "number" && field.prefix && text !== ""
        ? `${field.prefix}${text}`
        : text;
};

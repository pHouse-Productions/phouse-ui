"use client";
import { formatDateOnly, formatTimeOnly, isDateOnly, isTimeOnly, } from "../utils/dateOnly.js";
import { orderFieldsByDependency } from "./fieldOrder.js";
import { areValuesEqual } from "./recordFormModel.js";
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
 * Suggestions worth showing. Unknown, disabled and skipped fields, and values that
 * do not fit or that `mapValue` rejects, are dropped. Accepted values that are
 * already there end up in `unchanged`.
 */
export const getProposals = (fields, draft, result, { skipKeys, mapValue, } = {}) => {
    const proposals = {};
    const unchanged = new Set();
    const values = { ...draft };
    for (const field of orderFieldsByDependency(fields)) {
        const { name } = field;
        if (skipKeys?.has(name))
            continue;
        const suggestion = result.fields[name];
        if (!suggestion || field.disabled || suggestion.value === undefined)
            continue;
        const accepted = mapValue
            ? mapValue({ name, value: suggestion.value, values: { ...values } })
            : suggestion;
        if (!accepted)
            continue;
        const value = toDraftValue(field, accepted.value);
        if (value === undefined)
            continue;
        const fallback = field.kind === "custom"
            ? field.defaultValue
            : field.type === "switch"
                ? false
                : "";
        const previousValue = draft[name] !== undefined ? draft[name] : fallback;
        values[name] = value;
        if (areValuesEqual(value, previousValue)) {
            unchanged.add(name);
            continue;
        }
        const { confidence, reason } = suggestion;
        proposals[name] = { value, previousValue, confidence, reason };
    }
    return { proposals, unchanged };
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

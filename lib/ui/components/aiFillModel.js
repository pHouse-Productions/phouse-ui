"use client";
import { formatDateOnly, formatTimeOnly, isDateOnly, isTimeOnly, } from "../utils/dateOnly.js";
import { orderFieldsByDependency } from "./fieldOrder.js";
import { formatCents, parseCents } from "./money.js";
import { areValuesEqual, createDraft, createRow, getRows, isFieldVisible, } from "./recordFormModel.js";
/** True when a value counts as blank for follow-up fill rules. */
export const isBlankValue = (value) => value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "") ||
    (Array.isArray(value) && value.length === 0);
/**
 * Suggested rows as the form holds them. Locked fields keep what the form has. A
 * suggested row belongs to the row with the same locked values, or else to the row
 * in the same place. Any other row is new.
 */
const toDraftRows = (field, value, held) => {
    const rows = getRows(value).map((row) => ({
        ...row,
        ...createDraft(field.fields),
        ...Object.fromEntries(field.fields.flatMap((inner) => {
            const fitting = toDraftValue(inner, row[inner.name]);
            return fitting === undefined ? [] : [[inner.name, fitting]];
        })),
    }));
    const locked = field.fields.filter((inner) => inner.disabled);
    if (locked.length === 0)
        return rows;
    const heldRows = getRows(held);
    const used = new Set();
    const matches = rows.map((row, at) => {
        const isSame = (index) => heldRows[index] !== undefined &&
            !used.has(index) &&
            locked.every(({ name }) => areValuesEqual(row[name], heldRows[index]?.[name]));
        const match = isSame(at)
            ? at
            : heldRows.findIndex((_row, index) => isSame(index));
        if (match >= 0)
            used.add(match);
        return match;
    });
    return rows.map((row, at) => {
        const match = matches[at] ?? -1;
        const source = heldRows[match >= 0 ? match : used.has(at) ? -1 : at] ??
            createRow(field, field.newRow);
        return {
            ...row,
            ...Object.fromEntries(locked.map(({ name }) => [name, source[name]])),
        };
    });
};
/** A suggestion as the control holds it, or undefined when it cannot fit. */
const toDraftValue = (field, value, 
/** What the form has now, for the locked fields in rows. */
held) => {
    if (value === undefined)
        return undefined;
    if (field.kind === "custom")
        return value;
    if (field.kind === "rows")
        return Array.isArray(value) ? toDraftRows(field, value, held) : undefined;
    if (field.type === "switch")
        return typeof value === "boolean" ? value : undefined;
    if (value !== null &&
        typeof value !== "string" &&
        typeof value !== "number" &&
        typeof value !== "boolean")
        return undefined;
    const text = value === null ? "" : String(value);
    if (field.kind === "money") {
        // A number is cents, as in the schema. Text is read as someone would type it.
        const cents = typeof value === "number" ? value : parseCents(text);
        if (cents === undefined)
            return "";
        return Number.isSafeInteger(cents) ? formatCents(cents) : undefined;
    }
    if (field.type === "combobox")
        // Only a list that is complete can say that a value does not exist.
        return text === "" ||
            field.searchFn ||
            field.loading ||
            field.options?.some((item) => item.value === text && !item.disabled)
            ? text
            : undefined;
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
    const queue = orderFieldsByDependency(fields);
    const waiting = new Set();
    // Hidden fields join the end once, for an answer further on that shows them.
    for (const field of queue) {
        const { name } = field;
        if (skipKeys?.has(name))
            continue;
        const suggestion = result.fields[name];
        // A suggestion nobody can see could never be checked.
        if (!isFieldVisible(field, values)) {
            if (!waiting.has(name))
                queue.push(field);
            waiting.add(name);
            continue;
        }
        if (!suggestion || field.disabled || suggestion.value === undefined)
            continue;
        const accepted = mapValue
            ? mapValue({ name, value: suggestion.value, values: { ...values } })
            : suggestion;
        if (!accepted)
            continue;
        const value = toDraftValue(field, accepted.value, draft[name]);
        if (value === undefined)
            continue;
        const previousValue = draft[name] !== undefined
            ? draft[name]
            : createDraft([field])[name];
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
    if (field.kind === "rows") {
        const { length } = getRows(value);
        return `${length} ${length === 1 ? "row" : "rows"}`;
    }
    if (typeof value === "boolean")
        return value ? "On" : "Off";
    const text = value === null || value === undefined ? "" : String(value);
    if (field.kind === "money") {
        const cents = parseCents(text);
        return cents === undefined || Number.isNaN(cents)
            ? text
            : `${cents < 0 ? "-" : ""}${field.prefix ?? "$"}${formatCents(Math.abs(cents), { grouped: true })}`;
    }
    if (field.type === "combobox")
        return ([...(field.options ?? []), ...(field.selectedOptions ?? [])].find((item) => item.value === text)?.label ?? text);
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

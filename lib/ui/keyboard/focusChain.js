"use client";
/** The fields the keyboard can move through, in order. */
export const getFocusOrder = (fields) => fields.filter(({ disabled, isText = true }) => isText && !disabled);
/** The field one step away, or null at the ends and for unknown names. */
export const getFocusTarget = (fields, from, step) => {
    const order = getFocusOrder(fields);
    const index = order.findIndex(({ name }) => name === from);
    return index < 0 ? null : (order[index + step]?.name ?? null);
};
/** What the return key does: move on, finish, or add a line. */
export const getReturnKey = (fields, name) => {
    if (fields.find((field) => field.name === name)?.multiline)
        return "default";
    return getFocusTarget(fields, name, 1) === null ? "done" : "next";
};

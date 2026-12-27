"use client";
const byPriority = (a, b) => (b.priority ?? 0) - (a.priority ?? 0);
/** Highest priority first, then the destructive ones. Ties keep their order. */
export const orderActions = (actions) => {
    const sorted = [...actions].sort(byPriority);
    return [
        ...sorted.filter(({ destructive }) => !destructive),
        ...sorted.filter(({ destructive }) => destructive),
    ];
};
/**
 * Splits actions between buttons and the "More" menu. A destructive action only
 * competes for a button when it has a `priority` of its own.
 */
export const splitActions = (actions, maxSlots) => {
    const shown = new Set(actions
        .filter(({ destructive, priority }) => !destructive || priority !== undefined)
        .sort(byPriority)
        .slice(0, Math.max(0, Math.floor(maxSlots))));
    const ordered = orderActions(actions);
    return {
        inline: ordered.filter((action) => shown.has(action)),
        overflow: ordered.filter((action) => !shown.has(action)),
    };
};

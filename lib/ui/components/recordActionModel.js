"use client";
const lastWhen = (actions, tone) => [
    ...actions.filter((action) => action.tone !== tone),
    ...actions.filter((action) => action.tone === tone),
];
/**
 * Sorts actions into their slots. What does not fit in the footer or bar moves to the
 * menu. A primary action keeps its place before the others.
 */
export const placeRecordActions = (actions, { footer = 2, bar = 2 } = {}) => {
    const fit = (slot, limit) => {
        const wanted = actions.filter((action) => action.slot === slot);
        const kept = new Set([
            ...wanted.filter(({ tone }) => tone === "primary"),
            ...wanted.filter(({ tone }) => tone !== "primary"),
        ].slice(0, Math.max(0, limit)));
        return wanted.filter((action) => kept.has(action));
    };
    const placed = { footer: fit("footer", footer), bar: fit("bar", bar) };
    const shown = new Set([...placed.footer, ...placed.bar]);
    return {
        footer: lastWhen(placed.footer, "primary"),
        bar: placed.bar,
        menu: lastWhen(actions.filter((action) => !shown.has(action)), "danger"),
    };
};
/** The same action as an item of `ActionMenu` or a record's "More" menu. */
export const toRecordMenuItem = (action, run, isBusy) => ({
    id: action.id,
    label: action.label,
    "aria-label": action.accessibilityLabel,
    icon: action.icon,
    description: action.unavailable || action.description,
    destructive: action.tone === "danger",
    disabled: isBusy || Boolean(action.unavailable),
    testID: action.testID,
    onPress: () => run(action),
});

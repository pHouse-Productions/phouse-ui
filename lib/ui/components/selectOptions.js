"use client";
export const filterOptions = (options, query) => {
    const needle = query.trim().toLowerCase();
    if (!needle)
        return [...options];
    return options.filter(({ label, description, meta }) => [label, description, meta].some((text) => text?.toLowerCase().includes(needle)));
};
/** Next enabled index in a direction, wrapping at the ends. -1 when none. */
export const moveActive = (options, from, step) => {
    const count = options.length;
    // Nothing highlighted yet: down starts at the top and up at the bottom.
    let index = from < 0 && step < 0 ? 0 : from;
    for (let tries = 0; tries < count; tries += 1) {
        index = (index + step + count) % count;
        if (!options[index]?.disabled)
            return index;
    }
    return -1;
};

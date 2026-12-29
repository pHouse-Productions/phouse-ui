"use client";
/** Puts each group in one place, in the order the groups first appear. */
export const groupCommands = (commands) => {
    // Commands without a group go first, or they would look like part of another.
    const groups = new Map([[undefined, []]]);
    for (const command of commands) {
        const group = command.group || undefined;
        groups.set(group, [...(groups.get(group) ?? []), command]);
    }
    return [...groups.values()].flat();
};
/** Keeps commands that have every typed word somewhere, in any order. */
export const matchesCommand = ({ label, description, group, badge, keywords = [] }, query) => {
    const text = [label, description, group, badge, ...keywords]
        .join(" ")
        .toLowerCase();
    return query
        .toLowerCase()
        .split(/\s+/)
        .every((word) => text.includes(word));
};

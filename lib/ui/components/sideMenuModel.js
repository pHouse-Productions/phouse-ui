"use client";
import { matchesSearch } from "./filterModel.js";
export const resolveShellLayout = (mode, hasRoom) => {
    if (mode !== "responsive")
        return mode;
    return hasRoom ? "sidebar" : "drawer";
};
/** The section's name in `openSections`. One without a name never closes. */
export const getSectionKey = ({ id, title, }) => id ?? title;
export const findSideMenuItem = (sections, id) => sections.flatMap(({ items }) => items).find((item) => item.id === id);
/** Runs the item's own handler, then the menu's. A disabled item does nothing. */
export const selectSideMenuItem = (item, onSelectItem) => {
    if (item.disabled)
        return;
    item.onSelect?.();
    onSelectItem?.(item);
};
/** What a screen reader hears, with the badge the rail cannot show in full. */
export const getSideMenuItemLabel = ({ label, badge }) => badge === undefined ? label : `${label}, ${badge}`;
/** What the title of a group shows at its end. */
export const getSectionBadge = ({ badge, count, }) => badge !== undefined ? String(badge) : count?.toLocaleString("en-US");
/**
 * The sections with an item that has every word of the search. A group whose title has
 * them keeps all its items.
 */
export const searchSections = (sections, query) => {
    if (query.trim() === "")
        return sections;
    return sections
        .map((section) => matchesSearch(section.title ?? "", query)
        ? section
        : {
            ...section,
            items: section.items.filter(({ label }) => matchesSearch(`${section.title ?? ""} ${label}`, query)),
        })
        .filter(({ items }) => items.length > 0);
};
/** A modified or non-primary click asks the browser for a new tab, window or menu. */
export const opensElsewhere = (event) => {
    const source = event.nativeEvent ?? event;
    return Boolean(event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        source.metaKey ||
        source.ctrlKey ||
        source.shiftKey ||
        (typeof event.button === "number" && event.button !== 0) ||
        (typeof source.button === "number" && source.button !== 0));
};

"use client";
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
/** A modified click asks the browser for a new tab or window. */
export const opensElsewhere = (event) => Boolean(event.metaKey || event.ctrlKey || event.shiftKey);

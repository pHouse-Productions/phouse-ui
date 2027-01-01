import { matchesSearch } from "./filterModel";
import type { IconComponent } from "./icon";

export type SideMenuItem = {
  id: string;
  label: string;
  icon?: IconComponent;
  /** A short count or status word. */
  badge?: string | number;
  disabled?: boolean;
  /**
   * Makes the item a real link on the web, so it can open in a new tab. A plain
   * click still goes through `onSelect` and `onSelectItem`.
   */
  href?: string;
  onSelect?: () => void;
};

export type SideMenuSection = {
  /** Names the section in `openSections`. Defaults to `title`. */
  id?: string;
  title?: string;
  /** How many things wait in this group. It stays in view while the group is closed. */
  count?: number;
  /** A short status word instead, such as "New". It wins over `count`. */
  badge?: string | number;
  items: readonly SideMenuItem[];
  /**
   * Makes the title a button that opens and closes the items. The icon rail has
   * no titles, so it always shows them.
   */
  collapsible?: boolean;
  /** Defaults to true. A section also opens when its item becomes the active one. */
  defaultOpen?: boolean;
};

/**
 * `responsive` shows the sidebar from `sidebarBreakpoint` (960px) and the hamburger
 * menu below it.
 * `drawer` and `sidebar` keep one layout at every width.
 */
export type AppShellMode = "responsive" | "drawer" | "sidebar";

/** What the shell shows right now. */
export type AppShellLayout = "drawer" | "sidebar";

export const resolveShellLayout = (
  mode: AppShellMode,
  hasRoom: boolean,
): AppShellLayout => {
  if (mode !== "responsive") return mode;
  return hasRoom ? "sidebar" : "drawer";
};

/** The section's name in `openSections`. One without a name never closes. */
export const getSectionKey = ({
  id,
  title,
}: SideMenuSection): string | undefined => id ?? title;

export const findSideMenuItem = (
  sections: readonly SideMenuSection[],
  id: string | undefined,
): SideMenuItem | undefined =>
  sections.flatMap(({ items }) => items).find((item) => item.id === id);

/** Runs the item's own handler, then the menu's. A disabled item does nothing. */
export const selectSideMenuItem = (
  item: SideMenuItem,
  onSelectItem: ((item: SideMenuItem) => void) | undefined,
): void => {
  if (item.disabled) return;
  item.onSelect?.();
  onSelectItem?.(item);
};

/** What a screen reader hears, with the badge the rail cannot show in full. */
export const getSideMenuItemLabel = ({ label, badge }: SideMenuItem): string =>
  badge === undefined ? label : `${label}, ${badge}`;

/** What the title of a group shows at its end. */
export const getSectionBadge = ({
  badge,
  count,
}: Pick<SideMenuSection, "badge" | "count">): string | undefined =>
  badge !== undefined ? String(badge) : count?.toLocaleString("en-US");

/**
 * The sections with an item that has every word of the search. A group whose title has
 * them keeps all its items.
 */
export const searchSections = (
  sections: readonly SideMenuSection[],
  query: string,
): readonly SideMenuSection[] => {
  if (query.trim() === "") return sections;
  return sections
    .map((section) =>
      matchesSearch(section.title ?? "", query)
        ? section
        : {
            ...section,
            items: section.items.filter(({ label }) =>
              matchesSearch(`${section.title ?? ""} ${label}`, query),
            ),
          },
    )
    .filter(({ items }) => items.length > 0);
};

type ClickModifiers = {
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  button?: number;
  nativeEvent?: {
    metaKey?: boolean;
    ctrlKey?: boolean;
    shiftKey?: boolean;
    button?: number;
  };
};

/** A modified or non-primary click asks the browser for a new tab, window or menu. */
export const opensElsewhere = (event: ClickModifiers): boolean => {
  const source = event.nativeEvent ?? event;
  return Boolean(
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    source.metaKey ||
    source.ctrlKey ||
    source.shiftKey ||
    (typeof event.button === "number" && event.button !== 0) ||
    (typeof source.button === "number" && source.button !== 0),
  );
};

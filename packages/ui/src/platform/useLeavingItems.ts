import { useState } from "react";

type Item = { readonly id: string };
type Entry<T> = { item: T; isLeaving: boolean; isNew: boolean };

/**
 * Keeps an item that was taken out of a list until its exit ends. The items there
 * from the start are not new, so only later ones need to move in.
 */
export const useLeavingItems = <T extends Item>(current: readonly T[]) => {
  const [entries, setEntries] = useState<readonly Entry<T>[]>(() =>
    current.map((item) => ({ item, isLeaving: false, isNew: false })),
  );
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    setEntries((before) => mergeEntries(before, current));
  }
  return {
    items: entries,
    /** Call it when a leaving item is out of sight. */
    remove: (id: string) =>
      setEntries((before) =>
        before.filter(({ item, isLeaving }) => !isLeaving || item.id !== id),
      ),
  };
};

/** The new list in its own order, with leaving items after the one before them. */
export const mergeEntries = <T extends Item>(
  before: readonly Entry<T>[],
  current: readonly T[],
): Entry<T>[] => {
  const known = new Set(before.map(({ item }) => item.id));
  const merged: Entry<T>[] = current.map((item) => ({
    item,
    isLeaving: false,
    isNew: !known.has(item.id),
  }));
  const kept = new Set(current.map(({ id }) => id));
  before.forEach((entry, index) => {
    if (kept.has(entry.item.id)) return;
    const previous = before[index - 1]?.item.id;
    const place = merged.findIndex(({ item }) => item.id === previous);
    merged.splice(place + 1, 0, { ...entry, isLeaving: true });
  });
  return merged;
};

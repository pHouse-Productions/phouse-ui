import { Fragment, useSyncExternalStore, type ReactNode } from "react";

type PortalEntries = ReadonlyMap<string, ReactNode>;

/** Holds nodes that draw somewhere else in the tree. */
export const createPortalStore = () => {
  let entries: PortalEntries = new Map();
  const listeners = new Set<() => void>();
  const update = (next: PortalEntries) => {
    entries = next;
    listeners.forEach((listener) => listener());
  };
  return {
    getSnapshot: () => entries,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    set: (id: string, node: ReactNode) =>
      update(new Map(entries).set(id, node)),
    remove: (id: string) => {
      const next = new Map(entries);
      next.delete(id);
      update(next);
    },
  };
};
export type PortalStore = ReturnType<typeof createPortalStore>;

export const PortalHost = ({ store }: { store: PortalStore }) => {
  const entries = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return [...entries].map(([id, node]) => <Fragment key={id}>{node}</Fragment>);
};

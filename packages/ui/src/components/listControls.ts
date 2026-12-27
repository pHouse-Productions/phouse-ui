import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { TableDisplay, TableView } from "../hooks/useTableDisplay";
import type { RecordNoun } from "./recordNoun";
import type { SortState } from "./recordQuery";

/** What a table lets people change besides its search and filters. */
export type ListControls = {
  sort: {
    options: readonly { key: string; label: string }[];
    value: SortState | null;
    onChange: (sort: SortState | null) => void;
    /** People can go back to the list's own order. */
    canReset: boolean;
  } | null;
  display: (TableDisplay & { shownView: TableView }) | null;
  refresh: { onRefresh: () => void; refreshing: boolean } | null;
  /** What the table calls its rows. Null while there is no table. */
  noun: RecordNoun | null;
};

const none: ListControls = {
  sort: null,
  display: null,
  refresh: null,
  noun: null,
};

/**
 * Joins a `FilterBar` and the `RecordTable` below it. The table owns its sort,
 * columns and refresh, and the bar draws the buttons for them.
 */
export const createListControlsStore = () => {
  let controls = none;
  let openTray: (() => void) | null = null;
  const listeners = new Set<() => void>();
  const update = (next: ListControls) => {
    controls = next;
    listeners.forEach((listener) => listener());
  };
  return {
    getSnapshot: () => controls,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    publish: update,
    withdraw: () => update(none),
    /** The bar's phone sheet, while there is one. */
    setTray: (open: (() => void) | null) => {
      openTray = open;
    },
    /** False when no bar can show the sheet. */
    openTray: () => {
      openTray?.();
      return openTray !== null;
    },
  };
};
export type ListControlsStore = ReturnType<typeof createListControlsStore>;

export const useListControls = (store: ListControlsStore): ListControls =>
  useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

/** What the bar draws. Functions change with every render and do not count. */
const describe = ({ sort, display, refresh, noun }: ListControls) =>
  JSON.stringify([
    sort && [sort.options, sort.value, sort.canReset],
    display && [display.columnOptions, display.shownView, display.isCustomized],
    refresh && refresh.refreshing,
    noun,
  ]);

/** Hands a table's controls to the bar that shares its filters. */
export const usePublishControls = (
  store: ListControlsStore | undefined,
  controls: ListControls,
) => {
  const latest = useRef(controls);
  const summary = describe(controls);
  useLayoutEffect(() => {
    latest.current = controls;
  });
  useLayoutEffect(() => {
    if (!store) return;
    const { sort, display, refresh, noun } = latest.current;
    // The functions look up the newest ones, so the bar never calls an old one.
    store.publish({
      sort: sort && {
        ...sort,
        onChange: (next) => latest.current.sort?.onChange(next),
      },
      display: display && {
        ...display,
        toggleColumn: (key) => latest.current.display?.toggleColumn(key),
        setView: (view) => latest.current.display?.setView(view),
        reset: () => latest.current.display?.reset(),
      },
      refresh: refresh && {
        ...refresh,
        onRefresh: () => latest.current.refresh?.onRefresh(),
      },
      noun,
    });
  }, [store, summary]);
  useLayoutEffect(() => () => store?.withdraw(), [store]);
};

import { useEffect, useState } from "react";
import { getTitleColumn, type RecordColumn } from "../components/recordColumn";
import { getBrowserWindow } from "../platform/web";

/** `table` has rows and columns. `cards` shows each record as a card. */
export type TableView = "table" | "cards";

/**
 * Where choices are kept between visits. `AsyncStorage`, `localStorage` and most
 * other key-value stores fit as they are.
 */
export type TableDisplayStorage = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => unknown;
};

export type UseTableDisplayOptions<Row> = {
  columns: readonly RecordColumn<Row>[];
  /** Names the saved choices, such as `"jobs"`. Nothing is saved without it. */
  storageKey?: string;
  /**
   * Defaults to the browser's `localStorage`. On a phone the choices last until
   * the app closes, unless you pass a store such as `AsyncStorage`.
   */
  storage?: TableDisplayStorage;
  /** Defaults to a table on wide screens and cards on phones. */
  defaultView?: TableView;
};

type Choices = {
  hidden: readonly string[];
  /** Null follows the screen's width. */
  view: TableView | null;
};

/** Only for where there is no `localStorage`, or it refuses. */
const memory = new Map<string, string>();

/** Browsers can refuse storage, such as in a private window. */
export const defaultDisplayStorage: TableDisplayStorage = {
  getItem: (key) => {
    try {
      const local = getBrowserWindow()?.localStorage;
      // Its null counts too. Someone may have cleared it.
      if (local) return local.getItem(key);
    } catch {
      // Read what lasts until the page closes.
    }
    return memory.get(key) ?? null;
  },
  setItem: (key, value) => {
    try {
      const local = getBrowserWindow()?.localStorage;
      if (local) {
        local.setItem(key, value);
        return;
      }
    } catch {
      // It still lasts until the page closes.
    }
    memory.set(key, value);
  },
};

type Loaded = {
  storageKey: string | undefined;
  storage: TableDisplayStorage;
  /** Null means nobody chose anything, so the defaults can still change. */
  choices: Choices | null;
  /** The answer of a storage that takes longer. */
  pending: Promise<string | null> | null;
};

const storageName = (key: string) => `phouse-ui.table.${key}`;

/** Null for anything this hook did not write. */
export const parseDisplayChoices = (text: string | null): Choices | null => {
  if (text === null) return null;
  try {
    const saved: unknown = JSON.parse(text);
    if (typeof saved !== "object" || saved === null) return null;
    const hidden: unknown = "hidden" in saved ? saved.hidden : undefined;
    const view: unknown = "view" in saved ? saved.view : null;
    if (!Array.isArray(hidden)) return null;
    return {
      hidden: hidden.filter((key): key is string => typeof key === "string"),
      view: view === "table" || view === "cards" ? view : null,
    };
  } catch {
    return null;
  }
};

const isSame = (a: Choices, b: Choices) =>
  a.view === b.view &&
  a.hidden.length === b.hidden.length &&
  a.hidden.every((key) => b.hidden.includes(key));

/**
 * Which columns a table shows, and whether it is a table or cards. Pass the
 * result to a `RecordTable` as `display`.
 */
export const useTableDisplay = <Row>({
  columns,
  storageKey,
  storage = defaultDisplayStorage,
  defaultView,
}: UseTableDisplayOptions<Row>) => {
  const defaults: Choices = {
    hidden: columns
      .filter(({ defaultHidden }) => defaultHidden)
      .map(({ key }) => key),
    view: defaultView ?? null,
  };
  const readNow = (): Loaded => {
    const nothing = { storageKey, storage, choices: null, pending: null };
    if (storageKey === undefined) return nothing;
    try {
      const saved = storage.getItem(storageName(storageKey));
      if (saved === null || typeof saved === "string")
        return { ...nothing, choices: parseDisplayChoices(saved) };
      // A slower storage answers in the effect below, which also handles failure.
      saved.catch(() => undefined);
      return { ...nothing, pending: saved };
    } catch {
      return nothing; // Unreadable storage leaves the defaults.
    }
  };
  const [state, setState] = useState(readNow);
  if (state.storageKey !== storageKey) setState(readNow());

  useEffect(() => {
    if (storageKey === undefined) return;
    let isCurrent = true;
    const load = async () => {
      // The first render has asked this storage already.
      const answer =
        state.storage === storage
          ? state.pending
          : storage.getItem(storageName(storageKey));
      const saved = parseDisplayChoices(await answer);
      if (!isCurrent || saved === null) return;
      // Someone who was faster than the storage keeps what they chose.
      setState((current) =>
        current.storageKey === storageKey && current.choices === null
          ? { ...current, choices: saved }
          : current,
      );
    };
    load().catch(() => undefined); // Unreadable storage leaves the defaults.
    return () => {
      isCurrent = false;
    };
  }, [storageKey, storage]);

  const choices = state.choices ?? defaults;
  const save = (next: Choices) => {
    setState((current) => ({ ...current, storageKey, choices: next }));
    if (storageKey === undefined) return;
    const write = async () =>
      storage.setItem(storageName(storageKey), JSON.stringify(next));
    write().catch(() => undefined);
  };

  const title = getTitleColumn(columns);
  const isLocked = (column: RecordColumn<Row>) =>
    column === title || column.hideable === false;
  const isHidden = (column: RecordColumn<Row>) =>
    !isLocked(column) && choices.hidden.includes(column.key);

  return {
    /** Every column, for a list of boxes to tick. */
    columnOptions: columns.map((column) => ({
      key: column.key,
      label: column.header,
      visible: !isHidden(column),
      /** Always shown, such as the column that names the record. */
      locked: isLocked(column),
    })),
    /** Keys of the hidden columns. */
    hiddenColumns: columns.filter(isHidden).map(({ key }) => key),
    toggleColumn: (key: string) => {
      const column = columns.find((item) => item.key === key);
      if (!column || isLocked(column)) return;
      save({
        ...choices,
        hidden: choices.hidden.includes(key)
          ? choices.hidden.filter((item) => item !== key)
          : [...choices.hidden, key],
      });
    },
    /** What someone chose, or null to follow the screen's width. */
    view: choices.view,
    setView: (view: TableView) => save({ ...choices, view }),
    /** Someone changed a column or the view. */
    isCustomized: !isSame(choices, defaults),
    /** Shows the columns and the view the app starts with. */
    reset: () => save(defaults),
  };
};

export type TableDisplay = ReturnType<typeof useTableDisplay<unknown>>;

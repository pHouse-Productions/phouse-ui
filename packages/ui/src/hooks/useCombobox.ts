import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import type { GestureResponderEvent } from "react-native";
import {
  filterOptions,
  moveActive,
  type SelectOption,
} from "../components/selectOptions";
import { isKeyPress, isWeb, webProps } from "../platform/web";
import { useDisclosure, type UseDisclosureOptions } from "./useDisclosure";
import { describeError } from "./useLatestState";
import { useLatestSearch, type SearchFn } from "./useLatestSearch";
import { revealOption } from "./useSelect";

export type ComboboxOption = SelectOption;

/** One value, or a list of them with `multiple`. */
export type ComboboxSelection =
  | {
      multiple?: false;
      value: string | null;
      onValueChange: (value: string | null) => void;
    }
  | {
      multiple: true;
      value: readonly string[];
      onValueChange: (value: string[]) => void;
    };

export type ComboboxBehavior<Option extends ComboboxOption = ComboboxOption> =
  Pick<UseDisclosureOptions, "isOpen" | "defaultOpen" | "onOpenChange"> & {
    /** The choices to show now. With `searchFn` they come from the search. */
    options?: readonly Option[];
    /**
     * Details of picked values that `options` may not have, such as the names
     * saved with a record. Anything picked here is remembered by itself.
     */
    selectedOptions?: readonly Option[];
    /**
     * Your own search: fetch, then pass new `options`. The field keeps its own
     * text, so a slow answer never changes what someone types. Without this or
     * `searchFn`, the hook filters `options` itself.
     */
    onSearchChange?: (query: string) => void;
    /** Lets the hook search. It cancels old requests and drops late answers. */
    searchFn?: SearchFn<Option>;
    /** Wait after the last key. Defaults to 250 with `searchFn`, else to 0. */
    searchDebounceMs?: number;
    loading?: boolean;
    error?: string | null;
    onRetry?: () => void;
    /** Adds a "Create" row for text that matches nothing. */
    onCreate?: (query: string) => void | Promise<void>;
    /**
     * Every value that still fits, such as the sites of the chosen client. The
     * hook drops other picks and reports them to `onPruneInvalid`.
     */
    validValues?: readonly string[];
    onPruneInvalid?: (removed: string[]) => void;
  };

export type UseComboboxOptions<Option extends ComboboxOption = ComboboxOption> =
  ComboboxSelection &
    ComboboxBehavior<Option> & {
      /**
       * Lists the picks first, also those a search does not find, so they can be
       * unpicked. They move there when the list opens or the search changes, and
       * never under someone's finger. The first `pinnedCount` options are pinned.
       */
      pinSelected?: boolean;
    };

type KeyPress = { key: string; repeat?: boolean };

const sameText = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/** Splits picks into those that still fit and those that do not. */
export const pruneValues = (
  values: readonly string[],
  validValues: readonly string[],
): { kept: string[]; removed: string[] } => {
  const valid = new Set(validValues);
  return {
    kept: values.filter((value) => valid.has(value)),
    removed: values.filter((value) => !valid.has(value)),
  };
};

/**
 * Search, selection and keyboard behavior for picking one or more records from a
 * list too long to load. Picks keep their labels after the search moves on.
 */
export const useCombobox = <Option extends ComboboxOption = ComboboxOption>(
  props: UseComboboxOptions<Option>,
) => {
  const {
    options: givenOptions = [],
    selectedOptions = [],
    onSearchChange,
    searchFn,
    searchDebounceMs = searchFn ? 250 : 0,
    onCreate,
    validValues,
    onPruneInvalid,
    onRetry,
    pinSelected = false,
    ...disclosure
  } = props;
  const multiple = props.multiple === true;
  const values = props.multiple
    ? props.value
    : props.value === null
      ? []
      : [props.value];
  const setValues = (next: readonly string[]) => {
    if (props.multiple) props.onValueChange([...next]);
    else props.onValueChange(next.at(-1) ?? null);
  };

  const listId = useId();
  const { isOpen, open, close, toggle } = useDisclosure({
    isOpen: disclosure.isOpen,
    defaultOpen: disclosure.defaultOpen,
    onOpenChange: disclosure.onOpenChange,
    closeOnEscape: false, // The overlay around the list does this.
  });
  const [query, setQueryText] = useState("");
  const [isWaiting, setWaiting] = useState(false);
  const search = useLatestSearch(searchFn);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const isRemote = searchFn !== undefined || onSearchChange !== undefined;
  const source = searchFn ? search.options : givenOptions;
  const matches = isRemote ? [...source] : filterOptions(source, query);
  const isSearching = isWaiting || search.isLoading || props.loading === true;
  const error = props.error ?? search.error;

  // Picked options stay known after a new search drops them from `options`.
  const [known, setKnown] = useState<ReadonlyMap<string, Option>>(new Map());
  const pool = [...source, ...selectedOptions];
  const news = pool.filter(
    ({ value, label }, index) =>
      values.includes(value) &&
      known.get(value)?.label !== label &&
      pool.findIndex((option) => option.value === value) === index,
  );
  const remember = (found: readonly Option[]) =>
    setKnown(
      new Map([
        ...known,
        ...found.map((option) => [option.value, option] as const),
      ]),
    );
  if (news.length > 0) remember(news);
  const picked = values.map(
    (value): Option | ComboboxOption =>
      pool.find((option) => option.value === value) ??
      known.get(value) ?? { value, label: value },
  );

  const [pinned, setPinned] = useState<readonly string[]>(isOpen ? values : []);
  const [pinnedOpen, setPinnedOpen] = useState(isOpen);
  if (isOpen !== pinnedOpen) {
    setPinnedOpen(isOpen);
    if (isOpen) setPinned(values);
  }
  const isMatch = (value: string) =>
    matches.some((option) => option.value === value);
  const pinnedOptions = pinSelected
    ? [
        ...pinned,
        // A pick can also leave the list without a new search.
        ...values.filter((value) => !pinned.includes(value) && !isMatch(value)),
      ].map(
        (value) =>
          pool.find((item) => item.value === value) ??
          known.get(value) ??
          // Everything but the value and the label is optional.
          ({ value, label: value } as Option),
      )
    : [];
  const pinnedCount = pinnedOptions.length;
  const options = [
    ...pinnedOptions,
    ...matches.filter(
      ({ value }) => !pinnedOptions.some((option) => option.value === value),
    ),
  ];

  const sendQuery = (text: string) => {
    setWaiting(false);
    onSearchChange?.(text);
    void search.run(text);
  };
  const setQuery = (text: string) => {
    setQueryText(text);
    setPinned(values);
    setHighlighted(null);
    setNavigating(false);
    setCreateError(null);
    if (!isRemote) return;
    clearTimeout(timer.current);
    if (searchDebounceMs <= 0) return sendQuery(text);
    setWaiting(true);
    timer.current = setTimeout(
      () => latestSend.current(text),
      searchDebounceMs,
    );
  };
  // The timer must call the handlers of the newest render.
  const latestSend = useRef(sendQuery);
  useEffect(() => {
    latestSend.current = sendQuery;
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  const onOpened = useEffectEvent(() => {
    void search.run("");
    setHighlighted(multiple ? null : (values[0] ?? null));
    setNavigating(false);
  });
  const onClosed = useEffectEvent(() => {
    clearTimeout(timer.current);
    setWaiting(false);
    search.cancel();
    setCreateError(null);
    if (query === "") return;
    setQueryText("");
    onSearchChange?.("");
  });
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen) onOpened();
    else if (wasOpen.current) onClosed();
    wasOpen.current = isOpen;
  }, [isOpen]);

  const [isCreating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const creating = useRef(false);
  const newLabel = query.trim();
  const canCreate =
    onCreate !== undefined &&
    newLabel !== "" &&
    (isCreating ||
      // While a search runs, the record may still turn up.
      (!isSearching &&
        !error &&
        ![...source, ...picked].some(({ label }) =>
          sameText(label, newLabel),
        )));
  /** Creates a record from the text. Resolves to true when it worked. */
  const create = async (): Promise<boolean> => {
    if (!onCreate || !canCreate || creating.current) return false;
    creating.current = true;
    setCreating(true);
    setCreateError(null);
    try {
      await onCreate(newLabel);
      if (multiple) setQuery("");
      else close();
      return true;
    } catch (reason) {
      setCreateError(describeError(reason, "That was not created. Try again."));
      return false;
    } finally {
      creating.current = false;
      setCreating(false);
    }
  };

  // The list can change under the highlight, so it follows a value, not a place.
  const createValue = `${listId}-create`;
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const rows: { value: string; disabled?: boolean }[] = canCreate
    ? [...options, { value: createValue }]
    : options;
  const found = rows.findIndex(({ value }) => value === highlighted);
  // Enter picks the first match, so a pin that does not match is never it.
  const getFirstMatch = () => {
    const index = rows.findIndex(
      ({ disabled }, at) => !disabled && at >= pinnedCount,
    );
    return index >= 0
      ? index
      : rows.findIndex(({ value, disabled }) => !disabled && isMatch(value));
  };
  const highlightedIndex =
    found >= 0 || newLabel === "" || isSearching ? found : getFirstMatch();
  // After an arrow key, Space ticks an option. Before, it belongs to the search.
  const [isNavigating, setNavigating] = useState(false);
  const getOptionId = (index: number) => `${listId}-${index}`;
  const activeId =
    isOpen && highlightedIndex >= 0 ? getOptionId(highlightedIndex) : undefined;
  useEffect(() => revealOption(activeId), [activeId]);

  const removeValue = (value: string) =>
    setValues(values.filter((item) => item !== value));
  const toggleOption = (value: string) => {
    const option = options.find((item) => item.value === value);
    if (!option || option.disabled) return;
    remember([option]);
    if (!multiple) {
      setValues([value]);
      close();
    } else if (values.includes(value)) removeValue(value);
    else setValues([...values, value]);
  };
  const chooseHighlighted = () => {
    const row = rows[highlightedIndex];
    if (row?.value === createValue) void create();
    else if (row) toggleOption(row.value);
  };

  const invalid = validValues ? pruneValues(values, validValues) : null;
  const prune = useEffectEvent(() => {
    if (!invalid || invalid.removed.length === 0) return;
    setValues(invalid.kept);
    onPruneInvalid?.(invalid.removed);
  });
  const invalidKey = JSON.stringify(invalid?.removed ?? []);
  useEffect(() => prune(), [invalidKey]);

  /** Acts on a list key and returns true, or returns false for other keys. */
  const handleKey = ({ key, repeat = false }: KeyPress): boolean => {
    if (!isOpen) {
      if (!["Enter", " ", "ArrowDown", "ArrowUp"].includes(key)) return false;
      if (!repeat) open();
      return true;
    }
    const highlight = (index: number) => {
      setHighlighted(rows[index]?.value ?? null);
      setNavigating(true);
    };
    switch (key) {
      case "ArrowDown":
        highlight(moveActive(rows, highlightedIndex, 1));
        return true;
      case "ArrowUp":
        highlight(moveActive(rows, highlightedIndex, -1));
        return true;
      case "Home":
        highlight(moveActive(rows, -1, 1));
        return true;
      case "End":
        highlight(moveActive(rows, -1, -1));
        return true;
      case " ":
        if (!multiple || !isNavigating || highlightedIndex < 0) return false;
        if (!repeat) chooseHighlighted();
        return true;
      case "Enter":
        // A held key never chooses on its own.
        if (!repeat) chooseHighlighted();
        return true;
      case "Escape":
        close();
        return true;
      case "Backspace": {
        const last = values.at(-1);
        // Stop at the empty field, so holding the key keeps the picks.
        if (query !== "" || repeat || last === undefined) return false;
        removeValue(last);
        return true;
      }
      default:
        return false;
    }
  };

  return {
    multiple,
    values,
    /** The picks with their labels, in the order they were made. */
    selectedOptions: picked,
    options,
    /** How many of `options` are picks that `pinSelected` put first. */
    pinnedCount,
    query,
    setQuery,
    isSearching,
    error,
    retry: () => {
      if (onRetry) onRetry();
      else sendQuery(query);
    },
    isOpen,
    open,
    close,
    toggle,
    toggleOption,
    removeValue,
    clear: () => setValues([]),
    canCreate,
    create,
    isCreating,
    createError,
    highlightedIndex,
    /** True once an arrow key has moved the highlight. */
    isNavigating,
    handleKey,
    /** Id of the highlighted option while the list is open. */
    activeId,

    /** Spread on the `Pressable` that opens the list. */
    getTriggerProps: () => ({
      ...webProps({
        "aria-haspopup": "listbox",
        "aria-controls": isOpen ? listId : undefined,
        onKeyDown: (event) => {
          if (!isOpen && handleKey(event)) event.preventDefault();
        },
      }),
      role: "combobox" as const,
      "aria-expanded": isOpen,
      onPress: (event?: GestureResponderEvent) => {
        // On the web, key down has already done the work.
        if (!isKeyPress(event)) toggle();
      },
    }),
    /** Spread on the `TextInput` that searches. */
    getSearchProps: () => ({
      ...webProps({
        "aria-autocomplete": "list",
        "aria-controls": isOpen ? listId : undefined,
        "aria-activedescendant": activeId,
        "aria-expanded": isOpen,
      }),
      role: "combobox" as const,
      value: query,
      onChangeText: setQuery,
      onKeyPress: (event: {
        nativeEvent: KeyPress;
        preventDefault: () => void;
      }) => {
        const { nativeEvent } = event;
        // Phones only report typed keys.
        if (!isWeb && nativeEvent.key !== "Backspace") return;
        if (handleKey(nativeEvent)) event.preventDefault();
      },
      autoCorrect: false,
    }),
    /** Spread on the `View` around the options. */
    getListProps: () => ({
      role: "list" as const,
      ...webProps({
        role: "listbox",
        id: listId,
        "aria-multiselectable": multiple,
        "aria-busy": isSearching,
        "aria-activedescendant": activeId,
        onKeyDown: (event) => {
          if (handleKey(event)) event.preventDefault();
        },
      }),
    }),
    /** Spread on each option's `Pressable`. The index is into `options`. */
    getOptionProps: (index: number) => {
      const option = options[index];
      return {
        id: getOptionId(index),
        role: "option" as const,
        "aria-label": option?.label,
        "aria-selected": option !== undefined && values.includes(option.value),
        disabled: option?.disabled,
        tabIndex: -1 as const,
        onPress: () => {
          if (option) toggleOption(option.value);
        },
        onHoverIn: () => setHighlighted(option?.value ?? null),
      };
    },
    /** Spread on the "Create" row. Show it while `canCreate` is true. */
    getCreateProps: () => ({
      id: getOptionId(options.length),
      role: "option" as const,
      "aria-selected": false,
      "aria-busy": isCreating,
      disabled: isCreating,
      tabIndex: -1 as const,
      onPress: () => void create(),
      onHoverIn: () => setHighlighted(createValue),
    }),
  };
};

export type ComboboxState = ReturnType<typeof useCombobox>;

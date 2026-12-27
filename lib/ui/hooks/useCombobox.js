"use client";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { filterOptions, moveActive, } from "../components/selectOptions.js";
import { isKeyPress, isWeb, webProps } from "../platform/web.js";
import { useDisclosure } from "./useDisclosure.js";
import { describeError } from "./useLatestState.js";
import { useLatestSearch } from "./useLatestSearch.js";
import { revealOption } from "./useSelect.js";
const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** Splits picks into those that still fit and those that do not. */
export const pruneValues = (values, validValues) => {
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
export const useCombobox = (props) => {
    const { options: givenOptions = [], selectedOptions = [], onSearchChange, searchFn, searchDebounceMs = searchFn ? 250 : 0, onCreate, validValues, onPruneInvalid, onRetry, pinSelected = false, ...disclosure } = props;
    const multiple = props.multiple === true;
    const values = props.multiple
        ? props.value
        : props.value === null
            ? []
            : [props.value];
    const setValues = (next) => {
        if (props.multiple)
            props.onValueChange([...next]);
        else
            props.onValueChange(next.at(-1) ?? null);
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
    const timer = useRef(undefined);
    const isRemote = searchFn !== undefined || onSearchChange !== undefined;
    const source = searchFn ? search.options : givenOptions;
    const matches = isRemote ? [...source] : filterOptions(source, query);
    const isSearching = isWaiting || search.isLoading || props.loading === true;
    const error = props.error ?? search.error;
    // Picked options stay known after a new search drops them from `options`.
    const [known, setKnown] = useState(new Map());
    const pool = [...source, ...selectedOptions];
    const news = pool.filter(({ value, label }, index) => values.includes(value) &&
        known.get(value)?.label !== label &&
        pool.findIndex((option) => option.value === value) === index);
    const remember = (found) => setKnown(new Map([
        ...known,
        ...found.map((option) => [option.value, option]),
    ]));
    if (news.length > 0)
        remember(news);
    const picked = values.map((value) => pool.find((option) => option.value === value) ??
        known.get(value) ?? { value, label: value });
    const [pinned, setPinned] = useState(isOpen ? values : []);
    const [pinnedOpen, setPinnedOpen] = useState(isOpen);
    if (isOpen !== pinnedOpen) {
        setPinnedOpen(isOpen);
        if (isOpen)
            setPinned(values);
    }
    const isMatch = (value) => matches.some((option) => option.value === value);
    const pinnedOptions = pinSelected
        ? [
            ...pinned,
            // A pick can also leave the list without a new search.
            ...values.filter((value) => !pinned.includes(value) && !isMatch(value)),
        ].map((value) => pool.find((item) => item.value === value) ??
            known.get(value) ??
            // Everything but the value and the label is optional.
            { value, label: value })
        : [];
    const pinnedCount = pinnedOptions.length;
    const options = [
        ...pinnedOptions,
        ...matches.filter(({ value }) => !pinnedOptions.some((option) => option.value === value)),
    ];
    const sendQuery = (text) => {
        setWaiting(false);
        onSearchChange?.(text);
        void search.run(text);
    };
    const setQuery = (text) => {
        setQueryText(text);
        setPinned(values);
        setHighlighted(null);
        setNavigating(false);
        setCreateError(null);
        if (!isRemote)
            return;
        clearTimeout(timer.current);
        if (searchDebounceMs <= 0)
            return sendQuery(text);
        setWaiting(true);
        timer.current = setTimeout(() => latestSend.current(text), searchDebounceMs);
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
        if (query === "")
            return;
        setQueryText("");
        onSearchChange?.("");
    });
    const wasOpen = useRef(false);
    useEffect(() => {
        if (isOpen)
            onOpened();
        else if (wasOpen.current)
            onClosed();
        wasOpen.current = isOpen;
    }, [isOpen]);
    const [isCreating, setCreating] = useState(false);
    const [createError, setCreateError] = useState(null);
    const creating = useRef(false);
    const newLabel = query.trim();
    const canCreate = onCreate !== undefined &&
        newLabel !== "" &&
        (isCreating ||
            // While a search runs, the record may still turn up.
            (!isSearching &&
                !error &&
                ![...source, ...picked].some(({ label }) => sameText(label, newLabel))));
    /** Creates a record from the text. Resolves to true when it worked. */
    const create = async () => {
        if (!onCreate || !canCreate || creating.current)
            return false;
        creating.current = true;
        setCreating(true);
        setCreateError(null);
        try {
            await onCreate(newLabel);
            if (multiple)
                setQuery("");
            else
                close();
            return true;
        }
        catch (reason) {
            setCreateError(describeError(reason, "That was not created. Try again."));
            return false;
        }
        finally {
            creating.current = false;
            setCreating(false);
        }
    };
    // The list can change under the highlight, so it follows a value, not a place.
    const createValue = `${listId}-create`;
    const [highlighted, setHighlighted] = useState(null);
    const rows = canCreate
        ? [...options, { value: createValue }]
        : options;
    const found = rows.findIndex(({ value }) => value === highlighted);
    // Enter picks the first match, so a pin that does not match is never it.
    const getFirstMatch = () => {
        const index = rows.findIndex(({ disabled }, at) => !disabled && at >= pinnedCount);
        return index >= 0
            ? index
            : rows.findIndex(({ value, disabled }) => !disabled && isMatch(value));
    };
    const highlightedIndex = found >= 0 || newLabel === "" || isSearching ? found : getFirstMatch();
    // After an arrow key, Space ticks an option. Before, it belongs to the search.
    const [isNavigating, setNavigating] = useState(false);
    const getOptionId = (index) => `${listId}-${index}`;
    const activeId = isOpen && highlightedIndex >= 0 ? getOptionId(highlightedIndex) : undefined;
    useEffect(() => revealOption(activeId), [activeId]);
    const removeValue = (value) => setValues(values.filter((item) => item !== value));
    const toggleOption = (value) => {
        const option = options.find((item) => item.value === value);
        if (!option || option.disabled)
            return;
        remember([option]);
        if (!multiple) {
            setValues([value]);
            close();
        }
        else if (values.includes(value))
            removeValue(value);
        else
            setValues([...values, value]);
    };
    const chooseHighlighted = () => {
        const row = rows[highlightedIndex];
        if (row?.value === createValue)
            void create();
        else if (row)
            toggleOption(row.value);
    };
    const invalid = validValues ? pruneValues(values, validValues) : null;
    const prune = useEffectEvent(() => {
        if (!invalid || invalid.removed.length === 0)
            return;
        setValues(invalid.kept);
        onPruneInvalid?.(invalid.removed);
    });
    const invalidKey = JSON.stringify(invalid?.removed ?? []);
    useEffect(() => prune(), [invalidKey]);
    /** Acts on a list key and returns true, or returns false for other keys. */
    const handleKey = ({ key, repeat = false }) => {
        if (!isOpen) {
            if (!["Enter", " ", "ArrowDown", "ArrowUp"].includes(key))
                return false;
            if (!repeat)
                open();
            return true;
        }
        const highlight = (index) => {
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
                if (!multiple || !isNavigating || highlightedIndex < 0)
                    return false;
                if (!repeat)
                    chooseHighlighted();
                return true;
            case "Enter":
                // A held key never chooses on its own.
                if (!repeat)
                    chooseHighlighted();
                return true;
            case "Escape":
                close();
                return true;
            case "Backspace": {
                const last = values.at(-1);
                // Stop at the empty field, so holding the key keeps the picks.
                if (query !== "" || repeat || last === undefined)
                    return false;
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
            if (onRetry)
                onRetry();
            else
                sendQuery(query);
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
                    if (!isOpen && handleKey(event))
                        event.preventDefault();
                },
            }),
            role: "combobox",
            "aria-expanded": isOpen,
            onPress: (event) => {
                // On the web, key down has already done the work.
                if (!isKeyPress(event))
                    toggle();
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
            role: "combobox",
            value: query,
            onChangeText: setQuery,
            onKeyPress: (event) => {
                const { nativeEvent } = event;
                // Phones only report typed keys.
                if (!isWeb && nativeEvent.key !== "Backspace")
                    return;
                if (handleKey(nativeEvent))
                    event.preventDefault();
            },
            autoCorrect: false,
        }),
        /** Spread on the `View` around the options. */
        getListProps: () => ({
            role: "list",
            ...webProps({
                role: "listbox",
                id: listId,
                "aria-multiselectable": multiple,
                "aria-busy": isSearching,
                "aria-activedescendant": activeId,
                onKeyDown: (event) => {
                    if (handleKey(event))
                        event.preventDefault();
                },
            }),
        }),
        /** Spread on each option's `Pressable`. The index is into `options`. */
        getOptionProps: (index) => {
            const option = options[index];
            return {
                id: getOptionId(index),
                role: "option",
                "aria-label": option?.label,
                "aria-selected": option !== undefined && values.includes(option.value),
                disabled: option?.disabled,
                tabIndex: -1,
                onPress: () => {
                    if (option)
                        toggleOption(option.value);
                },
                onHoverIn: () => setHighlighted(option?.value ?? null),
            };
        },
        /** Spread on the "Create" row. Show it while `canCreate` is true. */
        getCreateProps: () => ({
            id: getOptionId(options.length),
            role: "option",
            "aria-selected": false,
            "aria-busy": isCreating,
            disabled: isCreating,
            tabIndex: -1,
            onPress: () => void create(),
            onHoverIn: () => setHighlighted(createValue),
        }),
    };
};

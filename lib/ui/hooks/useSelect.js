"use client";
import { useEffect, useId, useState } from "react";
import { filterOptions, moveActive, } from "../components/selectOptions.js";
import { useControllableState } from "../platform/useControllableState.js";
import { isKeyPress, isWeb, webProps } from "../platform/web.js";
import { useDisclosure } from "./useDisclosure.js";
/** Keys that belong to the text while someone types a search. */
const isTextKey = (key) => key === " " || key === "Home" || key === "End";
/** Scrolls an option into view on the web. */
export const revealOption = (id) => {
    if (isWeb && id)
        document.getElementById(id)?.scrollIntoView({ block: "nearest" });
};
/**
 * State, search and keyboard behavior for choosing one of many. Focus stays on
 * the trigger or the search field, and `highlightedIndex` moves instead.
 */
export const useSelect = ({ options: allOptions, value: controlled, defaultValue = null, onValueChange, filter = filterOptions, startValue, closeOnSelect = true, ...disclosure }) => {
    const listId = useId();
    const [value, setValue] = useControllableState(controlled, defaultValue, onValueChange);
    const indexOfValue = () => allOptions.findIndex((option) => option.value === (value ?? startValue ?? null));
    const { isOpen, open, close, toggle } = useDisclosure(disclosure);
    const [query, setQueryText] = useState("");
    const [highlighted, setHighlightedIndex] = useState(indexOfValue);
    const [wasOpen, setWasOpen] = useState(isOpen);
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        // Every opening starts from the full list and the current choice.
        if (isOpen) {
            setQueryText("");
            setHighlightedIndex(indexOfValue());
        }
    }
    const options = filter(allOptions, query);
    // The options can shrink while the list is open.
    const highlightedIndex = highlighted < options.length ? highlighted : -1;
    const getOptionId = (index) => `${listId}-${index}`;
    const activeId = isOpen && highlightedIndex >= 0 ? getOptionId(highlightedIndex) : undefined;
    useEffect(() => revealOption(activeId), [activeId]);
    const setQuery = (text) => {
        setQueryText(text);
        setHighlightedIndex(moveActive(filter(allOptions, text), -1, 1));
    };
    const selectOption = (next) => {
        const option = allOptions.find((item) => item.value === next);
        if (!option || option.disabled)
            return;
        setValue(next);
        if (closeOnSelect)
            close();
    };
    const selectHighlighted = () => {
        const option = options[highlightedIndex];
        if (option)
            selectOption(option.value);
    };
    /** Acts on a list key and returns true, or returns false for other keys. */
    const handleKey = ({ key, repeat = false }) => {
        const isChoice = key === "Enter" || key === " ";
        // A held key opens the list once and never chooses on its own.
        if (isChoice && repeat)
            return true;
        if (!isOpen) {
            if (!isChoice && key !== "ArrowDown" && key !== "ArrowUp")
                return false;
            open();
            return true;
        }
        if (isChoice)
            selectHighlighted();
        else if (key === "ArrowDown" || key === "ArrowUp") {
            const step = key === "ArrowDown" ? 1 : -1;
            setHighlightedIndex((from) => moveActive(options, from < options.length ? from : -1, step));
        }
        else if (key === "Home" || key === "End")
            setHighlightedIndex(moveActive(options, -1, key === "Home" ? 1 : -1));
        else if (key === "Escape")
            close();
        else
            return false;
        return true;
    };
    const keyDownProps = webProps({
        onKeyDown: (event) => {
            if (handleKey(event))
                event.preventDefault();
        },
    });
    return {
        value,
        selectedOption: allOptions.find((option) => option.value === value) ?? null,
        /** The options that match `query`, in order. */
        options,
        query,
        setQuery,
        isOpen,
        open,
        close,
        toggle,
        highlightedIndex,
        setHighlightedIndex,
        selectOption,
        clear: () => setValue(null),
        handleKey,
        /** Id of the highlighted option while the list is open. */
        activeId,
        /** Spread on a `Pressable` that keeps focus while the list is open. */
        getTriggerProps: () => ({
            ...keyDownProps,
            ...webProps({
                "aria-haspopup": "listbox",
                "aria-controls": isOpen ? listId : undefined,
                "aria-activedescendant": activeId,
            }),
            role: "combobox",
            "aria-expanded": isOpen,
            onPress: (event) => {
                // On the web, key down has already done the work.
                if (!isKeyPress(event))
                    toggle();
            },
        }),
        /** Spread on a `TextInput` that filters the list. */
        getSearchProps: () => ({
            ...webProps({
                "aria-controls": isOpen ? listId : undefined,
                "aria-activedescendant": activeId,
            }),
            role: "searchbox",
            value: query,
            onChangeText: setQuery,
            onKeyPress: (event) => {
                const { nativeEvent } = event;
                if (!isWeb || isTextKey(nativeEvent.key))
                    return;
                if (handleKey(nativeEvent))
                    event.preventDefault();
            },
            autoCorrect: false,
        }),
        /** Spread on the `View` around the options. */
        getListProps: () => ({
            role: "list",
            ...keyDownProps,
            ...webProps({
                role: "listbox",
                id: listId,
                "aria-activedescendant": activeId,
            }),
        }),
        /** Spread on each option's `Pressable`. The index is into `options`. */
        getOptionProps: (index) => {
            const option = options[index];
            return {
                id: getOptionId(index),
                role: "option",
                "aria-label": option?.label,
                "aria-selected": option !== undefined && option.value === value,
                disabled: option?.disabled,
                tabIndex: -1,
                onPress: () => {
                    if (option)
                        selectOption(option.value);
                },
                onHoverIn: () => setHighlightedIndex(index),
            };
        },
    };
};

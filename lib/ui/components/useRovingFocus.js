"use client";
import { useRef } from "react";
import { webProps } from "../platform/web.js";
/**
 * Arrow keys, Home and End move between items in one Tab stop, and select as
 * they move. Used by SegmentedControl and Tabs.
 */
export const useRovingFocus = (values, selected, onSelect) => {
    const items = useRef(new Map());
    const last = values.length - 1;
    return (value) => ({
        ref: (node) => {
            if (node)
                items.current.set(value, node);
            else
                items.current.delete(value);
        },
        tabIndex: value === selected ? 0 : -1,
        ...webProps({
            onKeyDown: (event) => {
                const index = values.indexOf(value);
                const target = {
                    ArrowRight: index === last ? 0 : index + 1,
                    ArrowLeft: index === 0 ? last : index - 1,
                    Home: 0,
                    End: last,
                }[event.key];
                const next = target === undefined ? undefined : values[target];
                if (next === undefined)
                    return;
                event.preventDefault();
                onSelect(next);
                items.current.get(next)?.focus();
            },
        }),
    });
};

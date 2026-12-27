"use client";
import { useMutation, useQueryClient, } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useOptionSearch, } from "./useOptionSearch.js";
/**
 * Searches your server for a `Combobox`. An old answer never replaces a newer
 * one, and picks keep their labels when the search moves on.
 */
export const useAsyncCombobox = (props) => {
    const { queryKey, selectedOptions: given = [], onCreate, invalidateKeys = [], onOpenChange, } = props;
    const queryClient = useQueryClient();
    const { query, search, options, setOpen, listProps } = useOptionSearch(props);
    const values = props.multiple
        ? props.value
        : props.value === null
            ? []
            : [props.value];
    const [known, setKnown] = useState(new Map());
    const remember = (found) => setKnown((current) => new Map([
        ...current,
        ...found.map((option) => [option.value, option]),
    ]));
    const rememberPicks = (picked) => remember(options.filter(({ value }) => picked.includes(value)));
    const selectedOptions = values.map((value) => options.find((option) => option.value === value) ??
        known.get(value) ??
        given.find((option) => option.value === value) ?? { value, label: value });
    const selection = props.multiple
        ? {
            multiple: true,
            value: props.value,
            onValueChange: (next) => {
                rememberPicks(next);
                props.onValueChange(next);
            },
        }
        : {
            value: props.value,
            onValueChange: (next) => {
                rememberPicks(next === null ? [] : [next]);
                props.onValueChange(next);
            },
        };
    // Someone can change the picks while a new record is being saved.
    const latest = useRef(props);
    useEffect(() => {
        latest.current = props;
    });
    const creation = useMutation({
        mutationFn: async (label) => {
            if (!onCreate)
                throw new Error("This list has no onCreate.");
            return onCreate(label);
        },
        onSuccess: (option) => {
            remember([option]);
            const now = latest.current;
            if (!now.multiple)
                now.onValueChange(option.value);
            else if (!now.value.includes(option.value))
                now.onValueChange([...now.value, option.value]);
            for (const key of [queryKey, ...invalidateKeys])
                void queryClient.invalidateQueries({ queryKey: key });
        },
    });
    const comboboxProps = {
        ...selection,
        options,
        selectedOptions,
        ...listProps,
        onCreate: onCreate &&
            (async (label) => {
                await creation.mutateAsync(label);
            }),
        onOpenChange: (next) => {
            setOpen(next);
            onOpenChange?.(next);
        },
    };
    return {
        /** Spread on a `Combobox`, or pass to `useCombobox` for your own look. */
        comboboxProps,
        /** The TanStack query for the current search. */
        query,
        /** The text the server was last asked for. */
        search,
        /** The picks with their labels, whatever the search shows now. */
        selectedOptions,
        isCreating: creation.isPending,
    };
};

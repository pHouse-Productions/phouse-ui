import type {
  ComboboxBehavior,
  ComboboxSelection,
  SelectOption,
} from "@phouse/ui";
import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  useOptionSearch,
  type AsyncOptionRequest,
  type OptionSearchOptions,
} from "./useOptionSearch";

export type AsyncComboboxRequest = AsyncOptionRequest;

export type UseAsyncComboboxOptions = ComboboxSelection &
  OptionSearchOptions & {
    /** Labels for values that were picked before, such as a saved record's. */
    selectedOptions?: readonly SelectOption[];
    /** Saves a new record. The hook picks the option you return. */
    onCreate?: (label: string) => Promise<SelectOption>;
    /** Other lists to load again after a create. `queryKey` always does. */
    invalidateKeys?: readonly QueryKey[];
    onOpenChange?: (isOpen: boolean) => void;
  };

/** What `comboboxProps` sets on a `Combobox` or `useCombobox`. */
export type AsyncComboboxProps = ComboboxSelection &
  Pick<
    ComboboxBehavior,
    | "options"
    | "selectedOptions"
    | "onSearchChange"
    | "searchDebounceMs"
    | "loading"
    | "error"
    | "onRetry"
    | "onCreate"
    | "onOpenChange"
  >;

/**
 * Searches your server for a `Combobox`. An old answer never replaces a newer
 * one, and picks keep their labels when the search moves on.
 */
export const useAsyncCombobox = (props: UseAsyncComboboxOptions) => {
  const {
    queryKey,
    selectedOptions: given = [],
    onCreate,
    invalidateKeys = [],
    onOpenChange,
  } = props;
  const queryClient = useQueryClient();
  const { query, search, options, setOpen, listProps } = useOptionSearch(props);

  const values = props.multiple
    ? props.value
    : props.value === null
      ? []
      : [props.value];
  const [known, setKnown] = useState<ReadonlyMap<string, SelectOption>>(
    new Map(),
  );
  const remember = (found: readonly SelectOption[]) =>
    setKnown(
      (current) =>
        new Map([
          ...current,
          ...found.map((option) => [option.value, option] as const),
        ]),
    );
  const rememberPicks = (picked: readonly string[]) =>
    remember(options.filter(({ value }) => picked.includes(value)));
  const selectedOptions = values.map(
    (value) =>
      options.find((option) => option.value === value) ??
      known.get(value) ??
      given.find((option) => option.value === value) ?? { value, label: value },
  );

  const selection: ComboboxSelection = props.multiple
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
    mutationFn: async (label: string) => {
      if (!onCreate) throw new Error("This list has no onCreate.");
      return onCreate(label);
    },
    onSuccess: (option) => {
      remember([option]);
      const now = latest.current;
      if (!now.multiple) now.onValueChange(option.value);
      else if (!now.value.includes(option.value))
        now.onValueChange([...now.value, option.value]);
      for (const key of [queryKey, ...invalidateKeys])
        void queryClient.invalidateQueries({ queryKey: key });
    },
  });

  const comboboxProps: AsyncComboboxProps = {
    ...selection,
    options,
    selectedOptions,
    ...listProps,
    onCreate:
      onCreate &&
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

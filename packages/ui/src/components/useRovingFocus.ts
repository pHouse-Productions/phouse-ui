import { useRef } from "react";
import type { ViewInstance } from "react-native";
import { webProps } from "../platform/web";

/**
 * Arrow keys, Home and End move between items in one Tab stop, and select as
 * they move. Used by SegmentedControl and Tabs.
 */
export const useRovingFocus = <Value extends string>(
  values: readonly Value[],
  selected: Value,
  onSelect: (value: Value) => void,
) => {
  const items = useRef(new Map<Value, ViewInstance>());
  const last = values.length - 1;
  return (value: Value) => ({
    ref: (node: ViewInstance | null) => {
      if (node) items.current.set(value, node);
      else items.current.delete(value);
    },
    tabIndex: value === selected ? (0 as const) : (-1 as const),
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
        if (next === undefined) return;
        event.preventDefault();
        onSelect(next);
        items.current.get(next)?.focus();
      },
    }),
  });
};

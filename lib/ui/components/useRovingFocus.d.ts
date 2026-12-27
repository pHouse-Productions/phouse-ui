import type { ViewInstance } from "react-native";
/**
 * Arrow keys, Home and End move between items in one Tab stop, and select as
 * they move. Used by SegmentedControl and Tabs.
 */
export declare const useRovingFocus: <Value extends string>(values: readonly Value[], selected: Value, onSelect: (value: Value) => void) => (value: Value) => {
    ref: (node: ViewInstance | null) => void;
    tabIndex: 0 | -1;
};

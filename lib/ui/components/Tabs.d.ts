import { type SlotProps } from "../theme/slots.js";
export type TabItem<Value extends string> = {
    value: Value;
    label: string;
    count?: number;
};
export type TabsProps<Value extends string> = SlotProps<"Tabs"> & {
    items: readonly TabItem<Value>[];
    value: Value;
    onValueChange: (value: Value) => void;
    "aria-label": string;
};
/** Underlined tabs for sibling sections of one record or page. */
export declare const Tabs: <Value extends string>({ items, value, onValueChange, "aria-label": ariaLabel, styles: slotStyles, style, }: TabsProps<Value>) => import("react").JSX.Element;

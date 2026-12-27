import { type SlotProps } from "../theme/slots.js";
export type FilterPillsProps<Value extends string> = SlotProps<"FilterPills"> & {
    "aria-label": string;
    options: readonly {
        value: Value;
        label: string;
        count?: number;
    }[];
    allLabel?: string;
} & ({
    multiple?: false;
    /** `null` selects the leading "All" pill. */
    value: Value | null;
    onValueChange: (value: Value | null) => void;
} | {
    /** Several pills at once. An empty list selects "All". */
    multiple: true;
    value: readonly Value[];
    onValueChange: (value: Value[]) => void;
});
/** One-tap filter row. Scrolls sideways when it runs out of room. */
export declare const FilterPills: <Value extends string>(props: FilterPillsProps<Value>) => import("react").JSX.Element;

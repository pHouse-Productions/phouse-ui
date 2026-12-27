import type { ControlSize } from "./scales.js";
export declare const densityNames: readonly ["dense", "compact", "regular", "spacious"];
export type Density = (typeof densityNames)[number];
type Heights = Readonly<Record<ControlSize, number>>;
export type DensityScale = Readonly<{
    /** Control heights for a mouse. */
    pointer: Heights;
    /** Control heights for a finger, never below 44px. */
    touch: Heights;
    /** Menu items, switches and list options. */
    row: Readonly<{
        pointer: number;
        touch: number;
    }>;
    /** How tall a chip is drawn for a finger. Its press area stays 44px. */
    chip: number;
    tableHeader: number;
    /** A row with one line of text. A second line makes it taller. */
    tableRow: number;
    /** App bars and menu headers. */
    bar: number;
    /** Scales padding and gaps inside components. */
    space: (value: number) => number;
}>;
export declare const getDensityScale: (density: Density) => DensityScale;
export {};

import type { ControlSize } from "./scales";

export const densityNames = [
  "dense",
  "compact",
  "regular",
  "spacious",
] as const;
export type Density = (typeof densityNames)[number];

type Heights = Readonly<Record<ControlSize, number>>;

export type DensityScale = Readonly<{
  /** Control heights for a mouse. */
  pointer: Heights;
  /** Control heights for a finger, never below 44px. */
  touch: Heights;
  /** Menu items, switches and list options. */
  row: Readonly<{ pointer: number; touch: number }>;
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

const scaleBy = (factor: number) => (value: number) =>
  Math.round(value * factor);

const densityScales: Readonly<Record<Density, DensityScale>> = {
  dense: {
    pointer: { sm: 26, md: 30, lg: 38, toolbar: 28 },
    touch: { sm: 44, md: 44, lg: 46, toolbar: 44 },
    row: { pointer: 26, touch: 44 },
    chip: 28,
    tableHeader: 28,
    tableRow: 32,
    bar: 44,
    space: scaleBy(0.6),
  },
  compact: {
    pointer: { sm: 28, md: 34, lg: 44, toolbar: 32 },
    touch: { sm: 44, md: 44, lg: 48, toolbar: 44 },
    row: { pointer: 30, touch: 44 },
    chip: 30,
    tableHeader: 34,
    tableRow: 38,
    bar: 52,
    space: scaleBy(0.75),
  },
  regular: {
    pointer: { sm: 32, md: 40, lg: 48, toolbar: 36 },
    touch: { sm: 44, md: 44, lg: 52, toolbar: 44 },
    row: { pointer: 36, touch: 44 },
    chip: 32,
    tableHeader: 40,
    tableRow: 44,
    bar: 56,
    space: scaleBy(1),
  },
  spacious: {
    pointer: { sm: 36, md: 46, lg: 54, toolbar: 40 },
    touch: { sm: 48, md: 52, lg: 58, toolbar: 48 },
    row: { pointer: 44, touch: 52 },
    chip: 36,
    tableHeader: 48,
    tableRow: 56,
    bar: 64,
    space: scaleBy(1.25),
  },
};

export const getDensityScale = (density: Density): DensityScale =>
  densityScales[density];

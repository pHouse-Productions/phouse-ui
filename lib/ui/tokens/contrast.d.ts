export declare const isHexColor: (value: string) => boolean;
export declare const parseHex: (hex: string) => readonly [number, number, number];
/** WCAG 2 contrast ratio between two #RRGGBB colors. */
export declare const contrastRatio: (first: string, second: string) => number;
/** Blends `target` into `color`. An amount of 0 keeps `color`; 1 gives `target`. */
export declare const mixColors: (color: string, target: string, amount: number) => string;

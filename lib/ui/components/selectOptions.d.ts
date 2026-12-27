export type SelectOption<Value extends string = string> = {
    value: Value;
    label: string;
    description?: string;
    /** Short trailing detail, shown as a badge. */
    meta?: string;
    /** Heading above this option and the ones after it with the same group. */
    group?: string;
    disabled?: boolean;
};
export declare const filterOptions: <Option extends SelectOption>(options: readonly Option[], query: string) => Option[];
/** Next enabled index in a direction, wrapping at the ends. -1 when none. */
export declare const moveActive: (options: readonly {
    disabled?: boolean;
}[], from: number, step: 1 | -1) => number;

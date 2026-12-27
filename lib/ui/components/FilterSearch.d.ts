/**
 * Text for a search whose value lives somewhere slower, such as the URL. What
 * someone types always wins: the values it sent itself are ignored when they come
 * back late, and any other value came from outside and is shown.
 */
export declare const useSearchText: ({ value, onChange, debounceMs, clearCount, }: {
    value: string;
    onChange: (value: string) => void;
    debounceMs: number;
    /** A change drops text that was not sent yet. */
    clearCount: number;
}) => readonly [string, (typed: string) => void];
/** The search field of a `FilterBar`. */
export declare const FilterSearch: ({ placeholder, ...search }: Parameters<typeof useSearchText>[0] & {
    placeholder: string;
}) => import("react").JSX.Element;

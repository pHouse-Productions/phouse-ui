type OrderedField = {
    name: string;
    after?: string | readonly string[];
};
/**
 * The fields a form clears when this one changes. A locked field keeps its value,
 * because nobody could fill it in again, and so does what depends on it alone.
 */
export declare const getClearedNames: (fields: readonly (OrderedField & {
    disabled?: boolean;
})[], name: string) => string[];
/**
 * Puts each field behind the ones it depends on, and keeps the order otherwise.
 * Unknown names and circles are ignored.
 */
export declare const orderFieldsByDependency: <Field extends OrderedField>(fields: readonly Field[]) => Field[];
/** Every field that depends on this one, directly or not, in dependency order. */
export declare const getDependentNames: (fields: readonly OrderedField[], name: string) => string[];
export {};

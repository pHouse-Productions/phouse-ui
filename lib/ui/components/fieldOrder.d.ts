type OrderedField = {
    name: string;
    after?: string | readonly string[];
};
/**
 * Puts each field behind the ones it depends on, and keeps the order otherwise.
 * Unknown names and circles are ignored.
 */
export declare const orderFieldsByDependency: <Field extends OrderedField>(fields: readonly Field[]) => Field[];
/** Every field that depends on this one, directly or not, in dependency order. */
export declare const getDependentNames: (fields: readonly OrderedField[], name: string) => string[];
export {};

/**
 * True when the server refused someone, so trying again cannot help. Reads the
 * shapes of `fetch` wrappers, Axios and tRPC.
 */
export declare const isForbiddenError: (error: unknown) => boolean;
/** A thrown error's own words, or the fallback when it has none. */
export declare const describeError: (error: unknown, fallback: string) => string;
export type ServerFormErrors = {
    /** Messages by field name. */
    fields: Readonly<Record<string, string>>;
    /** A message for the whole form. */
    form?: string;
};
/**
 * Finds messages about single fields in a server's error. It looks for
 * `fieldErrors`, `errors` and `issues`, on the error or in its `data`, `body` or
 * `response.data`. Null when there are none.
 */
export declare const getServerFormErrors: (error: unknown) => ServerFormErrors | null;

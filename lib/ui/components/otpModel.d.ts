export declare const digitsOf: (text: string) => string;
/**
 * The code after an edit. A whole code that lands in a half-filled field, pasted
 * or filled in by the phone, starts over from the first box.
 */
export declare const readCode: (text: string, previous: string, length: number) => string;
/** Nothing changes before the first digit. */
export declare const removeDigit: (code: string, index: number) => string;

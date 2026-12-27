/**
 * Copies text in a browser. Resolves to false, and never throws, where there is
 * no clipboard: on a phone, on an insecure page, or without permission.
 */
export declare const copyText: (text: string) => Promise<boolean>;

/**
 * Whether trying to copy makes sense. A phone has no clipboard without a native module.
 * A browser may still say no, which only shows once someone tries.
 */
export declare const hasClipboard: () => boolean;
/**
 * Copies text in a browser. Resolves to false, and never throws, where there is
 * no clipboard: on a phone, on an insecure page, or without permission.
 */
export declare const copyText: (text: string) => Promise<boolean>;

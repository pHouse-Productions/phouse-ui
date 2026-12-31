/**
 * A host name the way a browser writes it. Letters from other alphabets become codes, so
 * a Cyrillic look-alike of `apple.com` shows as `xn--pple-43d.com`. For phones, whose
 * `URL` may not do this. Wide forms, such as a full-width dot, become plain ones.
 */
export declare const toAsciiHost: (host: string) => string;

export declare const isMailLink: (href: string) => boolean;
/**
 * Shows characters that are invisible or turn text around as codes such as `%E2%80%AE`.
 * With them, an address could look like another one.
 */
export declare const revealHidden: (text: string) => string;
/**
 * The website an address really goes to, or who an email goes to. In
 * `https://bank.com@evil.example` that is `evil.example`. Never empty.
 */
export declare const getLinkHost: (href: string) => string;

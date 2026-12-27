/**
 * Holds back the browser's Back and Forward buttons while `isActive`. By the time
 * a page hears about one, the address has already changed. So this puts the
 * address back before the router notices, asks, and then goes for real.
 */
export declare const useBrowserBack: (isActive: boolean, onAttempt: (proceed: () => void) => void) => void;

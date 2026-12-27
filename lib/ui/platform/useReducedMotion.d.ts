/** What the device asks for. It listens only while `enabled`. */
export declare const useDeviceReducedMotion: (enabled: boolean) => boolean;
/**
 * True when movement should be skipped: the provider's `reducedMotion`, or what
 * the device asks for. Go straight to the end state then.
 */
export declare const useReducedMotion: () => boolean;

/** Whole seconds until a deadline. It stays right after the app slept. */
export declare const useCountdown: () => {
    secondsLeft: number;
    start: (seconds: number) => void;
    stop: () => void;
};

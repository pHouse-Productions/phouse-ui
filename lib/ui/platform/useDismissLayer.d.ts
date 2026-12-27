/** True while a dialog, menu or picker is open and wants the next back press. */
export declare const hasOpenLayer: () => boolean;
/**
 * The one place that handles Escape and the Android back button. Only the
 * newest open layer closes, so a picker inside a dialog closes first.
 */
export declare const useDismissLayer: (options: {
    active: boolean;
    onDismiss: () => void;
    onTab?: (event: KeyboardEvent) => void;
}) => void;

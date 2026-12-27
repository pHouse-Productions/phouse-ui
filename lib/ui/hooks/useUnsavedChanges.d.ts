import { type AskToLeave } from "./useLeaveQuestion.js";
export type UseUnsavedChangesOptions = {
    /**
     * Shows your own question and resolves to true to leave. Without it, draw a
     * dialog while `isConfirming` and call `leave` or `stay`.
     */
    confirm?: AskToLeave;
    /**
     * Goes back after the Android back button and a "yes". Defaults to closing the
     * app, which is what Android does when nothing else handles the button.
     */
    onLeave?: () => void;
    /** Return false to leave the back button alone, such as behind another screen. */
    isActive?: () => boolean;
};
export type UnsavedChanges = {
    isDirty: boolean;
    /** True while leaving would ask. False again once someone said "leave". */
    isBlocking: boolean;
    /** The question is open and waits for `leave` or `stay`. */
    isConfirming: boolean;
    /**
     * Call it before your own navigation. Resolves to true right away when nothing
     * is unsaved, and otherwise after the person decides.
     */
    confirmLeave: () => Promise<boolean>;
    leave: () => void;
    stay: () => void;
    /** Stops asking, for example right after a save. A new edit asks again. */
    allowLeave: () => void;
};
/**
 * Asks before unsaved work is lost: when a browser tab closes or reloads, and on
 * the Android back button. It knows no router. `useUnsavedChangesGuard` in
 * app-kit adds the browser's back button and screen navigation.
 */
export declare const useUnsavedChanges: (isDirty: boolean, { confirm, onLeave, isActive }?: UseUnsavedChangesOptions) => UnsavedChanges;

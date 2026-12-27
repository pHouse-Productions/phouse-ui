import { type UnsavedChanges } from "../ui/index.js";
import { type ReactNode } from "react";
/** What React Navigation blocked, ready to send again. */
export type BlockedNavigation = {
    preventDefault: () => void;
    data: {
        action: {
            type: string;
        };
    };
};
/** The parts of any `useNavigation()` the guard uses, Expo Router's included. */
export type RouterNavigation = {
    dispatch(action: BlockedNavigation["data"]["action"]): void;
    isFocused?(): boolean;
    canGoBack?(): boolean;
    goBack?(): void;
};
/** A `navigation` with the `beforeRemove` event: React Navigation 6 and 7. */
export type GuardedNavigation = RouterNavigation & {
    addListener(type: "beforeRemove", listener: (event: BlockedNavigation) => void): () => void;
    setOptions?(options: {
        gestureEnabled: boolean;
    }): void;
};
/**
 * `usePreventRemove` from your router. Expo Router for SDK 58 and React Navigation
 * 8 have no `beforeRemove` event any more, so they need this.
 */
export type PreventRemoveHook = (isPrevented: boolean, onPrevented: (event: {
    data: Pick<BlockedNavigation["data"], "action">;
    repeat?: () => void;
}) => void) => (() => void) | void;
type RouterOptions = {
    /** The screen's own `useNavigation()`. Leave it out in a plain web app. */
    navigation?: GuardedNavigation;
    usePreventRemove?: undefined;
} | {
    navigation?: RouterNavigation;
    /** Pass the hook itself, and always the same one. */
    usePreventRemove: PreventRemoveHook;
};
export type UnsavedChangesGuardOptions = RouterOptions & {
    title?: string;
    description?: string;
    confirmLabel?: string;
    cancelLabel?: string;
};
export type UnsavedChangesGuard = UnsavedChanges & {
    /** The question. Render it once, anywhere on the screen. */
    dialog: ReactNode;
};
/**
 * Asks before unsaved work is lost, whichever way someone leaves: the browser's
 * Back button, a closed tab, the Android back button, a swipe or your router.
 */
export declare const useUnsavedChangesGuard: (isDirty: boolean, options?: UnsavedChangesGuardOptions) => UnsavedChangesGuard;
export {};

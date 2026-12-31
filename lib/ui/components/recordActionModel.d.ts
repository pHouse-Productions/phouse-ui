import type { MenuAction } from "./actionModel.js";
import type { IconComponent } from "./icon.js";
/** Where an action goes: the footer, a bar near the title, or the "More" menu. */
export type RecordActionSlot = "footer" | "bar" | "menu";
export type RecordActionTone = "default" | "primary" | "danger";
/** One thing a person can do with a record. The app builds the list. */
export type RecordAction = {
    id: string;
    slot: RecordActionSlot;
    label: string;
    icon: IconComponent;
    /** Defaults to `default`. */
    tone?: RecordActionTone;
    /** A line under the label in the menu, or a hint above the footer's buttons. */
    description?: string;
    /** Why it cannot run now. It shows disabled, with this reason. */
    unavailable?: string;
    /** Return the promise of async work, so the action shows as busy until it ends. */
    run: () => void | Promise<unknown>;
    /** Runs without asking about unsaved edits. */
    keepsEdits?: boolean;
    /** Overrides the label for screen readers when it lacks context. */
    accessibilityLabel?: string;
    testID?: string;
};
export type RecordActionLimits = {
    footer?: number;
    bar?: number;
};
export type PlacedRecordActions = {
    /** Primary last, as in a dialog's footer. */
    footer: RecordAction[];
    bar: RecordAction[];
    /** In the declared order, danger last. */
    menu: RecordAction[];
};
/**
 * Sorts actions into their slots. What does not fit in the footer or bar moves to the
 * menu. A primary action keeps its place before the others.
 */
export declare const placeRecordActions: (actions: readonly RecordAction[], { footer, bar }?: RecordActionLimits) => PlacedRecordActions;
/** The same action as an item of `ActionMenu` or a record's "More" menu. */
export declare const toRecordMenuItem: (action: RecordAction, run: (action: RecordAction) => void, isBusy: boolean) => MenuAction;

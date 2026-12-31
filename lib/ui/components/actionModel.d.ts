import type { ButtonVariant } from "./buttonColors.js";
import type { IconComponent } from "./icon.js";
/** One thing a person can do, as a button or a menu item. */
export type MenuAction = {
    id: string;
    label: string;
    /** Overrides the label for screen readers when it lacks context. */
    "aria-label"?: string;
    onPress: () => void;
    icon?: IconComponent;
    /** Higher comes first. Defaults to 0. */
    priority?: number;
    /** Deletes or cannot be undone. Goes last, in the danger color. */
    destructive?: boolean;
    disabled?: boolean;
    /** One line under the label, in a menu. */
    description?: string;
    /** A key hint, such as "⌘K". You handle the key yourself. */
    shortcut?: string;
    testID?: string;
};
export type HeaderAction = MenuAction & {
    /** While shown as a button. The first action is `primary`, others `outline`. */
    variant?: ButtonVariant;
    loading?: boolean;
};
/** Highest priority first, then the destructive ones. Ties keep their order. */
export declare const orderActions: <Action extends MenuAction>(actions: readonly Action[]) => Action[];
/**
 * Splits actions between buttons and the "More" menu. A destructive action only
 * competes for a button when it has a `priority` of its own.
 */
export declare const splitActions: <Action extends MenuAction>(actions: readonly Action[], maxSlots: number) => {
    inline: Action[];
    overflow: Action[];
};

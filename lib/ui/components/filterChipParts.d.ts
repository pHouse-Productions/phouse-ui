import { type ReactNode } from "react";
import { type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { type SlotResolver } from "../theme/slots.js";
import type { IconComponent } from "./icon.js";
type ChipSlotResolver = SlotResolver<"SearchableFilter">;
/** What is chosen, in as few words as fit: "Open", or "Open" and 2 more. */
export type ChoiceSummary = {
    text: string;
    more: number;
};
export declare const summarizeChoices: (options: readonly {
    label: string;
}[]) => ChoiceSummary | null;
/** The same for a screen reader, which has room for a few more names. */
export declare const describeChoices: (options: readonly {
    label: string;
}[]) => string;
type FilterChipProps = {
    label: string;
    icon?: IconComponent;
    /** Null while nothing is chosen. */
    summary: ChoiceSummary | null;
    /** What is chosen, for screen readers. */
    description: string;
    isOpen: boolean;
    triggerProps: PressableProps;
    /** Shows the choice without the look of an active filter. */
    atDefault?: boolean;
    /** Shows the clear button. It never opens the list. */
    onClear?: () => void;
    disabled?: boolean;
    slot: ChipSlotResolver;
    style?: StyleProp<ViewStyle>;
    testID?: string;
    /** The list or calendar. A popover on wide screens, a sheet on phones. */
    children: ReactNode;
    onClose: () => void;
    /** Adds the owner's slot styles to the popover. */
    popoverSlot: (base: ViewStyle) => StyleProp<ViewStyle>;
    panelSize?: {
        minWidth?: number;
        maxHeight?: number;
    };
    /** Set false when the content brings its own scrolling list. */
    scrollable?: boolean;
    /** Adds "Done" to the sheet. One choice closes it by itself. */
    hasDone?: boolean;
    /** Only the icon and how many are chosen, for a narrow toolbar. */
    compact?: boolean;
};
/**
 * A toolbar chip that says what it filters by and opens a panel to change it.
 * The clear button sits beside the pressable words, because a button cannot hold
 * another one.
 */
export declare const FilterChip: ({ label, icon, summary, description, isOpen, triggerProps, atDefault, onClear, disabled, slot, style, testID, children, onClose, popoverSlot, panelSize, scrollable, hasDone, compact, }: FilterChipProps) => import("react").JSX.Element;
/** A toolbar chip that is on or off. It opens nothing. */
export declare const ToggleChip: ({ label, icon, isOn, onToggle, compact, slot, testID, }: {
    label: string;
    icon?: IconComponent;
    isOn: boolean;
    onToggle: () => void;
    /** Only the icon, for a narrow toolbar. */
    compact?: boolean;
    slot: ChipSlotResolver;
    testID?: string;
}) => import("react").JSX.Element;
/** An × as tall as the control it sits in. */
export declare const ClearButton: ({ label, width, size, styleOf, style, onPress, testID, }: {
    label: string;
    width: number;
    size?: number;
    /** Adds the owner's slot styles. */
    styleOf?: (base: StyleProp<ViewStyle>) => StyleProp<ViewStyle>;
    /** Places the button. */
    style?: ViewStyle;
    onPress: () => void;
    testID?: string;
}) => import("react").JSX.Element;
export {};

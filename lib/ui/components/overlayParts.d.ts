import type { ReactNode } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";
import type { ComponentSlots } from "../tokens/componentSlots.js";
type PanelSharedSlot = "header" | "title" | "description" | "footer";
/**
 * The header and footer slots every panel shares. A panel's own `slot`
 * function fits here, whether it belongs to a dialog, a sheet or a drawer.
 */
export type PanelSlotResolver = <Slot extends PanelSharedSlot>(slot: Slot | readonly (Slot | false)[], base?: StyleProp<ComponentSlots["Dialog"][Slot]>, style?: StyleProp<ComponentSlots["Dialog"][Slot]>) => StyleProp<ComponentSlots["Dialog"][Slot]>;
/** A panel on its way out takes no more presses. */
export declare const leaving: ViewStyle;
export declare const Backdrop: ({ progress, visible, onPress, style, webAttributes, }: {
    progress: Animated.Value;
    /** False while it fades out, so a late press goes through it. */
    visible: boolean;
    onPress: () => void;
    /** Slot overrides from the panel that owns it. */
    style?: StyleProp<ViewStyle>;
    /** From `webProps`. */
    webAttributes?: object;
}) => import("react").JSX.Element;
export declare const OverlayHeader: ({ title, description, accessory, expandButton, onClose, closeDisabled, slot, }: {
    title: string;
    description?: string;
    accessory?: ReactNode;
    /** Sits right before the close button. */
    expandButton?: ReactNode;
    onClose: () => void;
    closeDisabled?: boolean;
    slot: PanelSlotResolver;
}) => import("react").JSX.Element;
/** Trailing actions on wide screens; stacked, primary first, on phones. */
export declare const ActionRow: ({ children, style, }: {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
}) => import("react").JSX.Element;
export declare const OverlayFooter: ({ children, slot, }: {
    children: ReactNode;
    slot: PanelSlotResolver;
}) => import("react").JSX.Element;
export {};

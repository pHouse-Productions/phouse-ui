import type { ViewProps } from "react-native";
export type UseDisclosureOptions = {
    /** Controls the state. Leave it out to let the hook own it. */
    isOpen?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (isOpen: boolean) => void;
    /**
     * Closes on Escape and the Android back button. Only the newest open layer
     * reacts. Defaults to true. `Dialog`, `BottomSheet` and `Drawer` do this on
     * their own, so turn it off when the state drives one of them.
     */
    closeOnEscape?: boolean;
    /**
     * Closes the phone keyboard when the content opens. Defaults to true. Turn it
     * off for suggestions under a field someone is typing in.
     */
    dismissKeyboardOnOpen?: boolean;
    /** Id of the content. Generated when missing. */
    id?: string;
};
export type DisclosureTriggerProps = {
    onPress: () => void;
    "aria-expanded": boolean;
};
export type DisclosureOverlayOptions = {
    role?: "dialog" | "alertdialog" | "region" | "menu";
    /** Marks everything else as unavailable while the content is open. */
    modal?: boolean;
    "aria-label"?: string;
};
export type Disclosure = {
    isOpen: boolean;
    open: () => void;
    close: () => void;
    toggle: () => void;
    id: string;
    /** Spread on the button that opens and closes the content. */
    getTriggerProps: () => DisclosureTriggerProps;
    /** Spread on the content's root. */
    getOverlayProps: (options?: DisclosureOverlayOptions) => ViewProps;
};
/** Open state for anything that shows and hides. */
export declare const useDisclosure: ({ isOpen: controlled, defaultOpen, onOpenChange, closeOnEscape, dismissKeyboardOnOpen, id: givenId, }?: UseDisclosureOptions) => Disclosure;

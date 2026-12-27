import type { ViewStyle } from "react-native";
/**
 * Hover, press and keyboard-focus state for a Pressable. The focus ring follows
 * `:focus-visible`, so pointer clicks never leave a ring behind.
 */
export declare const useInteraction: () => {
    hovered: boolean;
    pressed: boolean;
    focusVisible: boolean;
    interactionProps: {
        onHoverIn: () => void;
        onHoverOut: () => void;
        onPressIn: () => void;
        onPressOut: () => void;
        onFocus: (event: {
            target: unknown;
        }) => void;
        onBlur: () => void;
    };
};
/** Focus outline. Inset it (`offset: -2`) inside clipped or flush containers. */
export declare const useFocusRing: (visible: boolean, offset?: number) => ViewStyle;

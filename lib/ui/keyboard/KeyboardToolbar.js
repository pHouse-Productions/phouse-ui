"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronUp from "lucide-react-native/icons/chevron-up";
import { InputAccessoryView, View } from "react-native";
import { Button } from "../components/Button.js";
import { IconButton } from "../components/IconButton.js";
import { isIos } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { dismissKeyboard } from "./keyboard.js";
/**
 * A bar on top of the iOS keyboard. Number pads have no return key and a
 * `TextArea` uses it for new lines, so this is their way out. Draws nothing on
 * Android and the web, where the system already offers one.
 */
export const KeyboardToolbar = (props) => isIos ? (_jsx(InputAccessoryView, { nativeID: props.id, children: _jsx(KeyboardToolbarBar, { ...props }) })) : null;
/** The bar itself, apart from its iOS host so tests can reach it. */
export const KeyboardToolbarBar = ({ onPrevious, onNext, canGoPrevious = true, canGoNext = true, onDone = dismissKeyboard, doneLabel = "Done", styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("KeyboardToolbar", slotStyles);
    return (_jsxs(View, { role: "toolbar", "aria-label": "Keyboard", style: slot("root", styles.bar, style), children: [_jsxs(View, { style: styles.moves, children: [onPrevious && (_jsx(IconButton, { icon: ChevronUp, "aria-label": "Previous field", onPress: onPrevious, disabled: !canGoPrevious, style: slot("button") })), onNext && (_jsx(IconButton, { icon: ChevronDown, "aria-label": "Next field", onPress: onNext, disabled: !canGoNext, style: slot("button") }))] }), _jsx(Button, { variant: "ghost", onPress: onDone, style: slot("doneButton"), styles: { label: slot("doneLabel", styles.doneLabel) }, children: doneLabel })] }));
};
const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
    bar: {
        alignItems: "center",
        backgroundColor: colors.surfaceRaised,
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexDirection: "row",
        justifyContent: "space-between",
        minHeight: 44,
        paddingHorizontal: spacing.xs,
    },
    moves: { flexDirection: "row" },
    doneLabel: { color: colors.accentText },
}));

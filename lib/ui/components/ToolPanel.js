"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from "react";
import { ScrollView } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useBreakpoint } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { BottomSheet } from "./BottomSheet.js";
import { Button } from "./Button.js";
import { PopoverPanel } from "./PopoverPanel.js";
/** A button with a small panel: a popover on wide screens, a sheet on phones. */
export const ToolPanel = ({ title, trigger, children, testID, }) => {
    const styles = useStyles();
    const selectSlot = useSlots("Select", undefined);
    const { isCompact } = useBreakpoint();
    const anchor = useRef(null);
    const { isOpen, close, toggle } = useDisclosure({
        closeOnEscape: false, // The panel's own layer does this.
    });
    return (_jsxs(_Fragment, { children: [trigger({
                ref: anchor,
                onPress: toggle,
                "aria-expanded": isOpen,
                "aria-haspopup": "dialog",
            }), isCompact ? (_jsx(BottomSheet, { visible: isOpen, onClose: close, title: title, scrollable: false, footer: _jsx(Button, { onPress: close, children: "Done" }), children: _jsx(ScrollView, { style: styles.scroll, children: children }) })) : (_jsx(PopoverPanel, { visible: isOpen, onClose: close, name: title, anchor: anchor, align: "end", size: panelSize, slot: (base) => selectSlot("popover", base), testID: testID, children: _jsx(ScrollView, { style: styles.scroll, children: children }) }))] }));
};
const panelSize = { minWidth: 240, maxHeight: 420 };
const useStyles = createThemedStyles(() => ({
    scroll: { flexGrow: 0, flexShrink: 1 },
}));

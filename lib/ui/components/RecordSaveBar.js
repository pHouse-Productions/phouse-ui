"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { ActionRow } from "./overlayParts.js";
import { Text } from "./Text.js";
/** Save and Discard, only while a record has unsaved edits. */
export const RecordSaveBar = ({ dirty, onSave, onDiscard, busy = false, disabled = false, blocked, summary, saveLabel = "Save changes", discardLabel = "Discard", testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("RecordSaveBar", slotStyles);
    const { isWide } = useResponsive();
    const blockedId = useId();
    if (!dirty)
        return null;
    return (_jsxs(View, { role: "group", "aria-label": "Unsaved changes", style: slot("root", [styles.root, isWide && styles.rootWide], style), testID: testID, children: [Boolean(summary || blocked) && (_jsxs(View, { style: slot("summary", [isWide && styles.summaryWide]), children: [typeof summary === "string" ? _jsx(Text, { children: summary }) : summary, Boolean(blocked) && (_jsx(Text, { id: blockedId, variant: "caption", tone: "muted", style: slot("blocked"), children: blocked }))] })), _jsxs(ActionRow, { style: slot("actions"), children: [_jsx(Button, { variant: "outline", disabled: busy || disabled, onPress: () => onDiscard(), testID: "record-discard", children: discardLabel }), _jsx(Button, { loading: busy, disabled: Boolean(blocked) || disabled, "aria-describedby": blocked ? blockedId : undefined, onPress: () => onSave(), testID: "record-save", children: saveLabel })] })] }));
};
const useStyles = createThemedStyles(({ spacing }) => ({
    root: { gap: spacing.sm, width: "100%" },
    rootWide: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "flex-end",
    },
    summaryWide: { flexBasis: 200, flexGrow: 1, flexShrink: 1 },
}));

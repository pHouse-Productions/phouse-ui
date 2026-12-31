"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { ActionRow } from "./overlayParts.js";
import { hasContent, SummaryContent } from "./summaryContent.js";
import { Text } from "./Text.js";
/** Save and Discard, only while a record has unsaved edits. */
export const RecordSaveBar = ({ dirty, onSave, onDiscard, busy = false, disabled = false, blocked, secondarySave, summary, saveLabel = "Save changes", discardLabel = "Discard", testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("RecordSaveBar", slotStyles);
    const { isWide } = useResponsive();
    const blockedId = useId();
    const secondaryBlockedId = useId();
    if (!dirty)
        return null;
    const secondaryBusy = secondarySave?.busy === true;
    const secondaryBlocked = secondarySave?.blocked;
    // One reason for both needs saying once. Two have to say which button they are about.
    const isShared = Boolean(blocked) && blocked === secondaryBlocked;
    const reasons = [
        { id: blockedId, label: saveLabel, reason: blocked },
        {
            id: secondaryBlockedId,
            label: secondarySave?.label,
            reason: isShared ? undefined : secondaryBlocked,
        },
    ].filter(({ reason }) => Boolean(reason));
    return (_jsxs(View, { role: "group", "aria-label": "Unsaved changes", style: slot("root", [styles.root, isWide && styles.rootWide], style), testID: testID, children: [(hasContent(summary) || reasons.length > 0) && (_jsxs(View, { style: slot("summary", [isWide && styles.summaryWide]), children: [_jsx(SummaryContent, { children: summary }), reasons.map(({ id, label, reason }) => (_jsx(Text, { id: id, variant: "caption", tone: "muted", style: slot("blocked"), children: secondarySave && !isShared ? `${label}: ${reason}` : reason }, id)))] })), _jsxs(ActionRow, { style: slot("actions"), children: [_jsx(Button, { variant: "outline", disabled: busy || secondaryBusy || disabled, onPress: () => onDiscard(), testID: "record-discard", children: discardLabel }), secondarySave && (_jsx(Button, { variant: "secondary", leftIcon: secondarySave.icon, loading: secondaryBusy, disabled: Boolean(secondaryBlocked) ||
                            secondarySave.disabled === true ||
                            disabled ||
                            (busy && !secondaryBusy), "aria-describedby": secondaryBlocked
                            ? isShared
                                ? blockedId
                                : secondaryBlockedId
                            : undefined, onPress: () => secondarySave.onPress(), testID: secondarySave.testID ?? "record-save-secondary", children: secondarySave.label })), _jsx(Button
                    // The app may say it is busy for either save. Only one of them spins.
                    , { 
                        // The app may say it is busy for either save. Only one of them spins.
                        loading: busy && !secondaryBusy, disabled: Boolean(blocked) || disabled || secondaryBusy, "aria-describedby": blocked ? blockedId : undefined, onPress: () => onSave(), testID: "record-save", children: saveLabel })] })] }));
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

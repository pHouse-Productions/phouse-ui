"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import ClipboardPaste from "lucide-react-native/icons/clipboard-paste";
import Info from "lucide-react-native/icons/info";
import Paperclip from "lucide-react-native/icons/paperclip";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import X from "lucide-react-native/icons/x";
import { useId } from "react";
import { View } from "react-native";
import { KeyboardToolbar } from "../keyboard/KeyboardToolbar.js";
import { isIos } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { IconButton } from "./IconButton.js";
import { TextArea } from "./Input.js";
import { Text } from "./Text.js";
const noticeMeta = {
    warning: { label: "Warning" },
    unmatched: { label: "Unmatched" },
    ambiguity: { label: "Ambiguous" },
};
/** Turns pasted text into suggested field values. */
export const AiFillBar = ({ fill, label = "Fill from text", placeholder = "Paste an email, invoice text, or note to auto-fill…", followUpPlaceholder = "Add a follow-up to refine unfilled or AI-filled fields…", submitLabel = "Fill Fields", followUpSubmitLabel = "Update Fields", composerExtras, samples = [], onPickAttachment, disabled = false, styles: slotStyles, style, }) => {
    const { colors, spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("AiFillBar", slotStyles);
    const toolbarId = useId();
    const { pendingCount } = fill;
    const notices = fill.notices ?? [];
    const isFollowUp = Boolean(fill.isFollowUp);
    const showUndoBar = pendingCount === 0 && Boolean(fill.canUndoApply) && Boolean(fill.undoApply);
    const appliedCount = fill.lastAppliedCount ?? 0;
    const pick = async () => {
        const attachment = await onPickAttachment?.();
        if (attachment)
            fill.addAttachment(attachment);
    };
    return (_jsxs(View, { role: "group", "aria-label": label, style: slot("root", styles.bar, style), children: [_jsx(TextArea, { label: label, placeholder: isFollowUp ? followUpPlaceholder : placeholder, value: fill.prompt, onChangeText: fill.setPrompt, disabled: disabled || fill.isFilling, rows: 3, testID: "ai-fill-prompt", ...(isIos && { inputAccessoryViewID: toolbarId }) }), _jsx(KeyboardToolbar, { id: toolbarId }), _jsx(Collapsible, { open: fill.attachments.length > 0, gap: spacing.md, unmountOnCollapse: true, children: fill.attachments.length > 0 && (_jsx(View, { role: "list", "aria-label": "Attachments", style: styles.attachments, children: fill.attachments.map(({ id, name }) => (_jsxs(View, { role: "listitem", style: slot("attachment", styles.attachment), children: [_jsx(Paperclip, { size: 14, color: colors.textMuted, strokeWidth: 2 }), _jsx(Text, { variant: "label", numberOfLines: 1, style: slot("attachmentLabel", styles.attachmentLabel), children: name }), _jsx(IconButton, { icon: X, size: "sm", "aria-label": `Remove ${name}`, onPress: () => fill.removeAttachment(id), disabled: fill.isFilling })] }, id))) })) }), _jsxs(View, { style: slot("actions", styles.actions), children: [onPickAttachment && (_jsx(Button, { size: "sm", variant: "ghost", leftIcon: Paperclip, onPress: () => void pick(), disabled: disabled || fill.isFilling, children: "Attach file" })), samples.map((sample) => (_jsx(Button, { size: "sm", variant: "ghost", onPress: () => {
                            fill.setPrompt(sample.prompt);
                            sample.attachments?.forEach(fill.addAttachment);
                        }, disabled: disabled || fill.isFilling, testID: "ai-fill-sample", children: sample.label }, sample.label))), composerExtras && (_jsx(View, { style: slot("composerExtras", styles.composerExtras), testID: "ai-fill-composer-extras", children: composerExtras })), _jsx(View, { style: styles.spacer }), _jsx(Button, { size: "sm", variant: "secondary", leftIcon: ClipboardPaste, onPress: () => void fill.fill(), loading: fill.isFilling, disabled: disabled || (!fill.canFill && !fill.isFilling), testID: "ai-fill-submit", children: isFollowUp ? followUpSubmitLabel : submitLabel })] }), _jsx(Collapsible, { open: Boolean(fill.error), gap: spacing.md, unmountOnCollapse: true, children: fill.error && (_jsx(Banner, { tone: "danger", title: fill.error, action: _jsx(Button, { size: "sm", variant: "outline", onPress: () => void fill.retry(), disabled: disabled, children: "Try again" }) })) }), _jsx(Collapsible, { open: fill.foundNothing, gap: spacing.md, unmountOnCollapse: true, children: fill.foundNothing && (_jsx(Text, { variant: "label", tone: "muted", role: "status", children: "Nothing new to fill in. Try adding more detail." })) }), _jsx(Collapsible, { open: notices.length > 0, gap: spacing.md, unmountOnCollapse: true, children: notices.length > 0 && (_jsx(View, { role: "list", "aria-label": "Fill notices", style: slot("notices", styles.notices), testID: "ai-fill-notices", children: notices.map((notice) => {
                        const Icon = notice.kind === "warning"
                            ? TriangleAlert
                            : notice.kind === "ambiguity"
                                ? CircleAlert
                                : Info;
                        const iconColor = notice.kind === "warning"
                            ? colors.warningText
                            : notice.kind === "ambiguity"
                                ? colors.accentText
                                : colors.textMuted;
                        const noticeTone = notice.kind === "warning"
                            ? styles.noticeWarning
                            : notice.kind === "ambiguity"
                                ? styles.noticeAmbiguity
                                : styles.noticeUnmatched;
                        return (_jsxs(View, { role: "listitem", style: slot("notice", [styles.notice, noticeTone]), testID: `ai-fill-notice-${notice.kind}`, children: [_jsx(Icon, { size: 14, color: iconColor, strokeWidth: 2, style: styles.noticeIcon }), _jsxs(View, { style: styles.noticeBody, children: [_jsx(Text, { variant: "caption", tone: notice.kind === "warning"
                                                ? "warning"
                                                : notice.kind === "ambiguity"
                                                    ? "accent"
                                                    : "muted", style: styles.noticeTitle, children: notice.title ?? noticeMeta[notice.kind].label }), _jsx(Text, { variant: "caption", style: styles.noticeMessage, children: notice.message })] }), fill.dismissNotice && (_jsx(IconButton, { icon: X, size: "sm", "aria-label": `Dismiss ${notice.title ?? noticeMeta[notice.kind].label}`, onPress: () => fill.dismissNotice?.(notice.id), testID: `dismiss-notice-${notice.id}` }))] }, notice.id));
                    }) })) }), _jsx(Collapsible, { open: pendingCount > 0, gap: spacing.md, unmountOnCollapse: true, children: pendingCount > 0 && (_jsxs(View, { style: slot("summary", styles.summary), children: [_jsx(Text, { variant: "label", role: "status", testID: "ai-fill-summary", style: slot("summaryText", styles.summaryText), children: `${pendingCount} suggested ${pendingCount === 1 ? "change" : "changes"}` }), _jsxs(View, { style: styles.summaryActions, children: [_jsx(Button, { size: "sm", variant: "ghost", onPress: fill.discardAll, testID: "ai-discard-all", children: "Discard All" }), _jsx(Button, { size: "sm", variant: "outline", onPress: fill.acceptAll, testID: "ai-accept-all", children: "Accept All" })] })] })) }), _jsx(Collapsible, { open: showUndoBar, gap: spacing.md, unmountOnCollapse: true, children: showUndoBar && (_jsxs(View, { style: slot("undoBar", styles.summary), testID: "ai-fill-undo-bar", children: [_jsx(Text, { variant: "label", role: "status", style: slot("summaryText", styles.summaryText), children: `Applied ${appliedCount} ${appliedCount === 1 ? "change" : "changes"}` }), _jsxs(View, { style: styles.summaryActions, children: [fill.clearUndo && (_jsx(Button, { size: "sm", variant: "ghost", onPress: fill.clearUndo, testID: "ai-clear-undo", children: "Dismiss" })), _jsx(Button, { size: "sm", variant: "outline", onPress: () => fill.undoApply?.(), testID: "ai-undo-apply", children: "Undo" })] })] })) })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
        bar: {
            alignSelf: "stretch",
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
            borderRadius: radii.lg,
            borderWidth: borders.width,
            gap: spacing.md,
            padding: space(spacing.lg),
        },
        attachments: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
        attachment: {
            alignItems: "center",
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radii.md,
            borderWidth: borders.width,
            flexDirection: "row",
            gap: spacing.xs,
            maxWidth: "100%",
            paddingLeft: spacing.sm,
        },
        attachmentLabel: { flexShrink: 1 },
        actions: {
            alignItems: "center",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing.sm,
            justifyContent: "flex-end",
        },
        composerExtras: {
            alignItems: "center",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing.sm,
        },
        spacer: { flexGrow: 1 },
        notices: { gap: spacing.xs },
        notice: {
            alignItems: "flex-start",
            borderColor: colors.border,
            borderRadius: radii.md,
            borderWidth: borders.width,
            flexDirection: "row",
            gap: spacing.sm,
            paddingLeft: spacing.sm,
            paddingRight: spacing.xs,
            paddingVertical: spacing.xs,
        },
        noticeWarning: { backgroundColor: colors.warningSoft },
        noticeAmbiguity: { backgroundColor: colors.accentSoft },
        noticeUnmatched: { backgroundColor: colors.surface },
        noticeIcon: { marginTop: 2 },
        noticeBody: { flex: 1, gap: spacing.xxs, minWidth: 0 },
        noticeTitle: { fontWeight: "600" },
        noticeMessage: { flexShrink: 1 },
        summary: {
            alignItems: "center",
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing.sm,
            paddingTop: spacing.md,
        },
        summaryText: { flexGrow: 1 },
        // Keeps the pair together when the row wraps.
        summaryActions: {
            flexDirection: "row",
            flexGrow: 1,
            gap: spacing.sm,
            justifyContent: "flex-end",
        },
    };
});

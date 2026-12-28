"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import X from "lucide-react-native/icons/x";
import { Animated, Pressable, StyleSheet, View, } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { webStyle } from "../platform/web.js";
import { getDensityScale } from "../tokens/density.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { FillButtonsContext } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { IconButton } from "./IconButton.js";
import { Heading, Text } from "./Text.js";
/** A panel on its way out takes no more presses. */
export const leaving = { pointerEvents: "none" };
export const Backdrop = ({ progress, visible, onPress, style, webAttributes, }) => {
    const styles = useStyles();
    return (_jsx(Animated.View, { ...webAttributes, style: [
            styles.backdrop,
            style,
            { opacity: progress },
            !visible && leaving,
        ], children: _jsx(Pressable, { "aria-hidden": true, tabIndex: -1, onPress: onPress, style: styles.backdropPress, testID: "overlay-backdrop" }) }));
};
export const OverlayHeader = ({ title, description, accessory, expandButton, onClose, closeDisabled, slot, }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    return (_jsxs(View, { style: slot("header", styles.header), children: [_jsxs(View, { style: styles.headerText, children: [_jsx(Heading, { level: 2, variant: "section", style: slot("title"), children: title }), description && (_jsx(Text, { tone: "muted", style: slot("description"), children: description })), accessory] }), _jsxs(View, { style: [styles.corner, touch ? styles.closeTouch : styles.close], children: [expandButton, _jsx(IconButton, { icon: X, size: "sm", "aria-label": "Close", onPress: onClose, disabled: closeDisabled })] })] }));
};
/** Trailing actions on wide screens; stacked, primary first, on phones. */
export const ActionRow = ({ children, style, }) => {
    const { isWide } = useResponsive();
    const styles = useStyles();
    return (_jsx(FillButtonsContext.Provider, { value: !isWide, children: _jsx(View, { style: [isWide ? styles.actionsWide : styles.actionsNarrow, style], children: children }) }));
};
export const OverlayFooter = ({ children, slot, }) => {
    const styles = useStyles();
    return (_jsx(View, { style: slot("footer", styles.footer), children: _jsx(ActionRow, { children: children }) }));
};
/** The end of a panel: the notice tray, then the dock or else the footer. */
export const OverlayDock = ({ footer, noticeTray, footerDock, slot, name, }) => {
    const styles = useStyles();
    return (_jsxs(_Fragment, { children: [_jsx(Collapsible, { open: Boolean(noticeTray), unmountOnCollapse: true, children: noticeTray && (_jsx(View, { style: slot("noticeTray", styles.noticeTray), testID: `${name}-notice-tray`, children: noticeTray })) }), footerDock ? (_jsx(View, { style: slot(["footer", "footerDock"], styles.footerDock), testID: `${name}-footer-dock`, children: footerDock })) : (footer && _jsx(OverlayFooter, { slot: slot, children: footer }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, spacing }) => ({
    backdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: colors.overlay,
        // Keeps its own layer. When a fade ends, Chromium otherwise joins it with the
        // panel's and paints this color twice behind the panel's round corners.
        ...webStyle({ willChange: "opacity" }),
    },
    backdropPress: { flex: 1, cursor: "auto" },
    header: {
        alignItems: "flex-start",
        flexDirection: "row",
        gap: spacing.md,
        paddingBottom: getDensityScale(density).space(spacing.lg),
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
        paddingTop: getDensityScale(density).space(spacing.xl),
    },
    headerText: { flex: 1, gap: spacing.xs },
    actionsWide: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.sm,
        justifyContent: "flex-end",
    },
    actionsNarrow: { flexDirection: "column-reverse", gap: spacing.sm },
    corner: { flexDirection: "row" },
    // Center the icon on the title line and align it with the content edge.
    close: { marginRight: -spacing.sm, marginTop: -spacing.xs },
    closeTouch: { marginRight: -14, marginTop: -10 },
    noticeTray: {
        backgroundColor: colors.surfaceSubtle,
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexShrink: 0,
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
        paddingVertical: getDensityScale(density).space(spacing.md),
    },
    footerDock: {
        alignSelf: "stretch",
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexShrink: 0,
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
        paddingVertical: getDensityScale(density).space(spacing.lg),
    },
    footer: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
        paddingVertical: getDensityScale(density).space(spacing.lg),
    },
}));

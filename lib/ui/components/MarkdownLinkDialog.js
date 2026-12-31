"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Linking, Platform, View } from "react-native";
import { getBrowserWindow, webStyle } from "../platform/web.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { getLinkHost, isMailLink, revealHidden } from "./markdownLink.js";
import { Text } from "./Text.js";
const openLink = (href) => {
    const browser = getBrowserWindow();
    if (browser) {
        // An email address opens a mail app, which would leave an empty tab.
        if (isMailLink(href))
            browser.open(href, "_self");
        else
            browser.open(href, "_blank", "noopener,noreferrer");
    }
    // A phone without a mail app says no. There is nothing else to try.
    else if (Platform.OS !== "web")
        void Linking.openURL(href).catch(() => { });
};
/** Shows where a link really goes, and opens it only after a yes. */
export const MarkdownLinkDialog = ({ href, visible, onClose, }) => {
    const styles = useStyles();
    return (_jsx(ConfirmDialog, { visible: visible, onClose: onClose, 
        // Runs inside the click itself, or a browser blocks the new tab.
        onConfirm: () => openLink(href), title: "Open external link?", description: "You're leaving this app. Only open links you trust.", confirmLabel: "Open link", children: _jsxs(View, { style: styles.destination, children: [_jsx(Text, { variant: "section", tone: "accent", selectable: true, style: styles.breakAnywhere, testID: "markdown-link-host", children: getLinkHost(href) }), _jsx(Text, { variant: "mono", selectable: true, style: styles.breakAnywhere, testID: "markdown-link-url", children: revealHidden(href) })] }) }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
    destination: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        gap: spacing.xs,
        padding: spacing.md,
    },
    // An address reads from left to right in any language.
    breakAnywhere: {
        writingDirection: "ltr",
        ...webStyle({ overflowWrap: "anywhere" }),
    },
}));

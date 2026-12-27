"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from "react";
import { View } from "react-native";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { Text } from "./Text.js";
const formatCount = (count) => count.toLocaleString("en-US");
/** The end of a list that loads page by page. Put it under your rows. */
export const LoadMore = ({ loadedCount, totalCount, hasMore, onLoadMore, loading = false, error, onRetry = onLoadMore, hideRetry = false, disabled = false, styles: slotStyles, style, }) => {
    const { spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("LoadMore", slotStyles);
    const running = useRef(false);
    // Two presses can land before `loading` turns the button off.
    const once = (request) => async () => {
        if (loading || disabled || running.current)
            return;
        running.current = true;
        try {
            await request();
        }
        catch {
            // The owner shows it through `error`.
        }
        finally {
            running.current = false;
        }
    };
    const message = error instanceof Error ? error.message : error;
    const hasError = Boolean(error) && !loading;
    return (_jsxs(View, { style: slot("root", styles.root, style), testID: "load-more", children: [_jsx(Collapsible, { open: hasError, gap: spacing.md, unmountOnCollapse: true, children: hasError && (_jsx(Banner, { tone: "danger", title: "The next rows did not load", style: slot("error"), action: hideRetry ? undefined : (_jsx(Button, { size: "sm", variant: "outline", onPress: () => void once(onRetry)(), disabled: disabled, testID: "load-more-retry", children: "Try again" })), children: message || undefined })) }), _jsx(Text, { variant: "label", tone: "muted", tabular: true, role: "status", style: slot("count", styles.count), children: totalCount === undefined
                    ? `${formatCount(loadedCount)} loaded`
                    : `Showing ${formatCount(loadedCount)} of ${formatCount(totalCount)}` }), hasMore && !hasError && (_jsx(Button, { variant: "outline", onPress: () => void once(onLoadMore)(), loading: loading, disabled: disabled && !loading, style: slot("button"), testID: "load-more-button", children: "Load more" }))] }));
};
const useStyles = createThemedStyles(({ spacing }) => ({
    root: {
        alignItems: "center",
        alignSelf: "stretch",
        gap: spacing.md,
        paddingVertical: spacing.md,
    },
    count: { fontWeight: "400" },
}));

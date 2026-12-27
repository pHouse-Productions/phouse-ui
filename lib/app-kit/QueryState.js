"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Banner, Button, Collapsible, createThemedStyles, EmptyState, Presence, Skeleton, useTheme, } from "../ui/index.js";
import { useState } from "react";
import { View } from "react-native";
import { describeError, isForbiddenError } from "./queryErrors.js";
const forbiddenText = "You do not have access to this. Ask an administrator to give it to you.";
/**
 * Loading, failed, empty or loaded. What someone already sees stays on screen
 * when a refresh fails, with the error above it.
 */
export const QueryState = ({ query, children, skeleton = _jsx(Skeleton, { variant: "text", lines: 4, "aria-label": "Loading" }), isEmpty, empty = _jsx(EmptyState, { title: "Nothing here yet" }), errorTitle = "This did not load", isForbidden, }) => {
    const styles = useStyles();
    const { spacing } = useTheme();
    const { data, error, isFetching, isPaused = false } = query;
    // Data that was there already does not fade in.
    const [wasLoading] = useState(data === undefined);
    const refreshFailed = Boolean(error) && !query.isFetchNextPageError;
    const forbidden = Boolean(error) && (isForbidden ?? isForbiddenError(error));
    const message = forbidden
        ? forbiddenText
        : describeError(error, "Check your connection and try again.");
    // Joins a request that is already on its way.
    const retry = () => void query.refetch({ cancelRefetch: false });
    if (data === undefined) {
        if (error)
            return (_jsx(View, { role: "alert", testID: "query-error", children: _jsx(EmptyState, { title: errorTitle, description: message, action: forbidden ? undefined : (_jsx(Button, { variant: "outline", onPress: () => retry(), loading: isFetching, testID: "query-retry", children: "Try again" })) }) }));
        if (isPaused)
            return (_jsx(EmptyState, { title: "You are offline", description: "This loads when you are back online." }));
        return _jsx(View, { testID: "query-loading", children: skeleton });
    }
    return (_jsxs(Presence, { visible: true, animateOnMount: wasLoading, style: styles.loaded, children: [_jsx(Collapsible, { open: refreshFailed, gap: spacing.md, unmountOnCollapse: true, children: refreshFailed && (_jsx(View, { testID: "query-refresh-error", children: _jsx(Banner, { tone: forbidden ? "warning" : "danger", title: "This could not be refreshed. You see the last version.", action: forbidden ? undefined : (_jsx(Button, { size: "sm", variant: "outline", onPress: () => retry(), loading: isFetching, testID: "query-retry", children: "Try again" })), children: message }) })) }), isEmpty?.(data) ? empty : children(data)] }));
};
const useStyles = createThemedStyles(({ spacing }) => ({
    loaded: { alignSelf: "stretch", gap: spacing.md },
}));

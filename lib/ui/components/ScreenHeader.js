"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import Sparkles from "lucide-react-native/icons/sparkles";
import X from "lucide-react-native/icons/x";
import { useEffect, useEffectEvent, useRef } from "react";
import { View } from "react-native";
import { useBreakpoint } from "../platform/useResponsive.js";
import { toElement } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { ThemeRegion } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { ActionMenu } from "./ActionMenu.js";
import { splitActions } from "./actionModel.js";
import { Badge } from "./Badge.js";
import { Breadcrumbs } from "./Breadcrumbs.js";
import { Button } from "./Button.js";
import { IconButton } from "./IconButton.js";
import { useOwnWidth } from "./ResponsiveGrid.js";
import { Heading, Text } from "./Text.js";
const defaultMaxSlots = { phone: 1, tablet: 3, desktop: 4 };
/** Below this, buttons show only their icons. */
const compactWidth = 560;
/** A window from 960px, without its page margins. */
const roomyWidth = 880;
/** What the screen is, how to leave it, and what a person can do here. */
export const ScreenHeader = (props) => props.region ? (_jsx(ThemeRegion, { name: props.region, children: _jsx(Header, { ...props }) })) : (_jsx(Header, { ...props }));
const Header = ({ title, titleNumberOfLines = 1, count, subtitle, phoneSubtitle = "line", announceSubtitle = false, leading, breadcrumbs = [], back, backIcon = "back", badges, badgesPosition = "inline", actions = [], aiAction, maxSlots, level = 1, region, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("ScreenHeader", slotStyles);
    // Beside an open panel, a header is much narrower than the window.
    const { width, onLayout } = useOwnWidth();
    const isCompact = useBreakpoint().isCompact || width < compactWidth;
    const size = isCompact ? "phone" : width < roomyWidth ? "tablet" : "desktop";
    const slots = typeof maxSlots === "number"
        ? maxSlots
        : (maxSlots?.[size] ?? defaultMaxSlots[size]);
    const { inline, overflow } = splitActions(actions, slots);
    const backAction = typeof back === "function" ? { onPress: back } : back;
    const hasActions = actions.length > 0 || aiAction !== undefined;
    const isBelow = badgesPosition === "below" || (badgesPosition === "auto" && isCompact);
    const status = (badges || count !== undefined) && (_jsxs(View, { style: slot("badges", [styles.badges, isBelow && styles.badgesBelow]), testID: "header-badges", children: [count !== undefined && (_jsx(Badge, { dot: false, children: count.toLocaleString("en") })), badges] }));
    const words = subtitle && !(isCompact && phoneSubtitle === "hidden") && (_jsx(Text, { tone: "muted", numberOfLines: isCompact && phoneSubtitle === "line" ? 1 : undefined, style: slot("subtitle", [
            styles.subtitle,
            isCompact && styles.subtitleCompact,
        ]), children: subtitle }));
    return (_jsxs(View, { style: slot("root", [styles.root, region && styles.inRegion], style), onLayout: onLayout, testID: "screen-header", children: [breadcrumbs.length > 0 && (_jsx(Breadcrumbs, { items: breadcrumbs, slot: slot })), _jsxs(View, { style: slot("bar", styles.bar), children: [_jsxs(View, { style: [styles.titleGroup, isCompact && styles.titleGroupCompact], children: [leading, backAction && (_jsx(IconButton, { icon: backIcon === "close" ? X : ArrowLeft, "aria-label": backAction.label ?? (backIcon === "close" ? "Close" : "Back"), onPress: () => backAction.onPress(), style: slot("backButton", styles.backButton), testID: "header-back" })), _jsx(Title, { level: level, lines: titleNumberOfLines, style: slot("title", isCompact && styles.titleCompact), children: title }), !isBelow && status] }), hasActions && (_jsxs(View, { role: "group", "aria-label": "Actions", style: slot("actions", styles.actions), children: [aiAction && (_jsx(AiButton, { action: aiAction, compact: isCompact, style: slot("aiAction") })), inline.map((action, index) => (_jsx(InlineAction, { action: action, variant: action.variant ??
                                    (action.destructive
                                        ? "danger"
                                        : index === 0
                                            ? "primary"
                                            : "outline"), compact: isCompact }, action.id))), _jsx(ActionMenu, { actions: overflow, variant: "outline", testID: "header-more" })] }))] }), isBelow && status, announceSubtitle ? (_jsx(View, { "aria-live": "polite", testID: "header-live", children: words })) : (words)] }));
};
/** One line by default. A browser shows the full title on hover when it is cut off. */
const Title = ({ level, lines, style, children, }) => {
    const styles = useStyles();
    const ref = useRef(null);
    const updateTooltip = useEffectEvent(() => {
        const element = toElement(ref.current);
        if (!element)
            return;
        const isCut = element.scrollWidth > element.clientWidth ||
            // Large type can stick out of its own line a little.
            (lines > 1 && element.scrollHeight > element.clientHeight + 4);
        if (isCut)
            element.title = children;
        else
            element.removeAttribute("title");
    });
    useEffect(() => updateTooltip(), [children, lines]);
    return (_jsx(Heading, { ref: ref, level: level, variant: "title", numberOfLines: lines, "aria-label": children, onLayout: () => updateTooltip(), style: [styles.title, style], testID: "header-title", children: children }));
};
/** Phones have no room for words, so an action with an icon shows only that. */
const InlineAction = ({ action, variant, compact, }) => {
    const { label, icon, onPress, loading, disabled } = action;
    const shared = {
        variant,
        onPress: () => onPress(),
        loading,
        disabled,
        testID: action.testID ?? `header-action-${action.id}`,
    };
    return compact && icon ? (_jsx(IconButton, { ...shared, icon: icon, "aria-label": label })) : (_jsx(Button, { ...shared, leftIcon: icon, children: label }));
};
const AiButton = ({ action: { label, icon = Sparkles, variant = "secondary", ...action }, compact, style, }) => {
    const shared = {
        variant,
        onPress: () => action.onPress(),
        loading: action.loading,
        disabled: action.disabled,
        testID: action.testID ?? "header-ai",
        style,
    };
    return compact ? (_jsx(IconButton, { ...shared, icon: icon, "aria-label": label })) : (_jsx(Button, { ...shared, leftIcon: icon, children: label }));
};
const useStyles = createThemedStyles(({ borders, colors, density, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
        root: { alignSelf: "stretch", gap: spacing.xs },
        inRegion: {
            backgroundColor: colors.surface,
            borderBottomColor: colors.border,
            borderBottomWidth: borders.width,
            paddingHorizontal: space(spacing.lg),
            paddingVertical: space(spacing.md),
        },
        bar: {
            alignItems: "center",
            columnGap: spacing.lg,
            flexDirection: "row",
            flexWrap: "wrap",
            rowGap: spacing.sm,
        },
        backButton: { marginHorizontal: -spacing.sm },
        titleGroup: {
            alignItems: "center",
            // With less room than this, the actions move to a line of their own.
            flexBasis: 300,
            flexDirection: "row",
            flexGrow: 1,
            flexShrink: 1,
            gap: spacing.md,
            minWidth: 0,
        },
        titleGroupCompact: { flexBasis: 150, gap: spacing.sm },
        title: { flexShrink: 1 },
        // The largest theme titles leave room for a few letters otherwise.
        titleCompact: {
            fontSize: Math.min(typography.title.fontSize, 24),
            lineHeight: Math.min(typography.title.lineHeight, 32),
        },
        badges: {
            alignItems: "center",
            flexDirection: "row",
            flexShrink: 0,
            flexWrap: "wrap",
            gap: spacing.sm,
        },
        badgesBelow: { paddingVertical: spacing.xxs },
        actions: {
            alignItems: "center",
            flexDirection: "row",
            flexShrink: 0,
            flexWrap: "wrap",
            gap: spacing.sm,
            marginLeft: "auto",
            maxWidth: "100%",
        },
        subtitle: textSize(typography.control),
        subtitleCompact: textSize(typography.label),
    };
});

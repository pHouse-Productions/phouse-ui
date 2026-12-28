"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import Sparkles from "lucide-react-native/icons/sparkles";
import { useEffect, useEffectEvent, useRef } from "react";
import { Pressable, } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { toElement } from "../platform/web.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { IconButton } from "./IconButton.js";
import { getLinkProps } from "./linkProps.js";
import { Heading, Text } from "./Text.js";
/** Opens the assistant. Compact headers show only the icon. */
export const AiActionButton = ({ action: { label, icon = Sparkles, variant = "secondary", ...action }, compact, size = "md", defaultTestID = "header-ai", style, }) => {
    const shared = {
        variant,
        size,
        onPress: () => action.onPress(),
        loading: action.loading,
        disabled: action.disabled,
        testID: action.testID ?? defaultTestID,
        style,
    };
    return compact ? (_jsx(IconButton, { ...shared, icon: icon, "aria-label": label, title: label })) : (_jsx(Button, { ...shared, leftIcon: icon, children: label }));
};
/** Truncates when `lines` is set and shows the full title on hover when clipped. */
export const HeaderTitle = ({ level, lines, style, testID, children, }) => {
    const ref = useRef(null);
    const updateTooltip = useEffectEvent(() => {
        const element = toElement(ref.current);
        if (!element)
            return;
        if (lines === undefined) {
            element.removeAttribute("title");
            return;
        }
        const isCut = element.scrollWidth > element.clientWidth ||
            // Large type can stick out of its own line a little.
            (lines > 1 && element.scrollHeight > element.clientHeight + 4);
        if (isCut)
            element.title = children;
        else
            element.removeAttribute("title");
    });
    useEffect(() => updateTooltip(), [children, lines]);
    return (_jsx(Heading, { ref: ref, level: level, variant: "title", numberOfLines: lines, ellipsizeMode: lines !== undefined ? "tail" : undefined, accessibilityLabel: children || undefined, "aria-label": children || undefined, onLayout: () => updateTooltip(), style: [titleBase, lines !== undefined && titleClamped, style], testID: testID, children: children }));
};
const titleBase = { flexShrink: 1 };
const titleClamped = { minWidth: 0 };
/** Plain words, or a link to what they name, such as the record's client. */
export const HeaderSubtitle = ({ children, lines, slot, base, testID, ...target }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const link = getLinkProps(target);
    const words = (_jsx(Text, { tone: link ? "accent" : "muted", numberOfLines: lines, style: slot(["subtitle", link !== undefined && "subtitleLink"], [base, link && (hovered || pressed) && styles.underlined]), children: children }));
    if (!link)
        return words;
    return (_jsx(Pressable, { ...interactionProps, ...link, "aria-label": children, style: [styles.link, touch && styles.linkTouch, focusRing], testID: testID, children: words }));
};
const useStyles = createThemedStyles(({ radii }) => ({
    link: { alignSelf: "flex-start", borderRadius: radii.sm, maxWidth: "100%" },
    // The press area reaches into the space around the words, so they stay in place.
    linkTouch: { marginVertical: -12, paddingVertical: 12 },
    underlined: { textDecorationLine: "underline" },
}));

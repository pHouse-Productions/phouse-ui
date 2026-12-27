"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import X from "lucide-react-native/icons/x";
import { createContext, useContext, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState, } from "react";
import { Animated, View } from "react-native";
import { useInsets } from "../platform/useInsets.js";
import { usePresence } from "../platform/usePresence.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps, webStyle } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { textSize } from "../tokens/scales.js";
import { getDensityScale } from "../tokens/density.js";
import { getToneColors } from "../tokens/theme.js";
import { feedbackTones } from "./Banner.js";
import { IconButton } from "./IconButton.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
import { createToast, getVisibleToasts, toastReducer, } from "./toastReducer.js";
const ToastContext = createContext(null);
export const useToast = () => {
    const api = useContext(ToastContext);
    if (!api)
        throw new Error("useToast must run inside <UIProvider>.");
    return api;
};
export const ToastProvider = ({ children }) => {
    const styles = useStyles();
    const insets = useInsets();
    const { isWide } = useResponsive();
    const [toasts, dispatch] = useReducer(toastReducer, []);
    const nextId = useRef(0);
    const api = useMemo(() => ({
        show: (input) => {
            nextId.current += 1;
            const id = `toast-${nextId.current}`;
            dispatch({ type: "enqueue", toast: createToast(id, input) });
            return id;
        },
        dismiss: (id) => dispatch({ type: "dismiss", id }),
        clear: () => dispatch({ type: "clear" }),
    }), []);
    const { spacing } = useTheme();
    return (_jsxs(ToastContext.Provider, { value: api, children: [_jsx(View, { style: styles.root, children: children }), _jsx(View, { role: "region", "aria-label": "Notifications", "aria-live": "polite", style: [
                    styles.viewport,
                    isWide
                        ? [styles.viewportWide, { bottom: insets.bottom + spacing.xl }]
                        : [styles.viewportNarrow, { top: insets.top + spacing.sm }],
                ], children: getVisibleToasts(toasts).map((toast) => (_jsx(ToastCard, { toast: toast, onDismissed: () => api.dismiss(toast.id) }, toast.id))) })] }));
};
const ToastCard = ({ toast, onDismissed, }) => {
    const { colors, motion, spacing } = useTheme();
    const { isWide, touch } = useResponsive();
    const styles = useStyles();
    const slot = useSlots("Toast", toast.styles);
    const [open, setOpen] = useState(true);
    const [paused, setPaused] = useState(false);
    const { mounted, progress } = usePresence(open);
    const { icon, status } = feedbackTones[toast.tone];
    const removeFromQueue = useEffectEvent(onDismissed);
    useEffect(() => {
        if (toast.duration === null || paused)
            return;
        const timer = setTimeout(() => setOpen(false), toast.duration);
        return () => clearTimeout(timer);
    }, [toast.duration, paused]);
    useEffect(() => {
        if (!mounted)
            removeFromQueue();
    }, [mounted]);
    return (_jsxs(Animated.View, { ...webProps({
            onMouseEnter: () => setPaused(true),
            onMouseLeave: () => setPaused(false),
        }), testID: `toast-${toast.tone}`, style: [
            slot("root", styles.toast, toast.style),
            {
                opacity: progress,
                transform: [
                    {
                        translateY: progress.interpolate({
                            inputRange: [0, 1],
                            // From the edge of the screen the list sits at.
                            outputRange: [
                                isWide ? motion.distance.toast : -motion.distance.toast,
                                0,
                            ],
                        }),
                    },
                ],
            },
        ], children: [_jsx(SlotIcon, { icon: icon, size: 18, color: getToneColors(colors, status).text, style: slot("icon", styles.icon) }), _jsxs(View, { style: styles.text, children: [_jsx(Text, { style: slot("title", styles.title), children: toast.title }), toast.description && (_jsx(Text, { variant: "label", tone: "muted", style: slot("description", styles.description), children: toast.description }))] }), _jsx(View, { style: { margin: touch ? -spacing.md : -6 }, children: _jsx(IconButton, { icon: X, size: "sm", "aria-label": `Dismiss ${toast.title}`, onPress: () => setOpen(false) }) })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, shadows, spacing, typography }) => ({
    root: { flex: 1 },
    viewport: {
        position: "absolute",
        ...webStyle({ position: "fixed" }),
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        pointerEvents: "box-none",
        zIndex: 2000,
    },
    // Bottom left keeps clear of drawer and dialog actions on the right.
    viewportWide: { left: 0, paddingHorizontal: spacing.xl, width: 420 },
    // Phones show toasts at the top, clear of sheet and form actions.
    viewportNarrow: { left: 0, right: 0 },
    toast: {
        alignItems: "flex-start",
        backgroundColor: colors.surfaceRaised,
        borderColor: colors.borderStrong,
        borderRadius: radii.lg,
        borderWidth: borders.width,
        ...getShadowStyle(shadows.lg),
        flexDirection: "row",
        gap: spacing.md,
        padding: getDensityScale(density).space(spacing.md),
    },
    icon: { paddingTop: 1 },
    text: { flex: 1, gap: spacing.xxs },
    title: { fontWeight: "600", ...textSize(typography.control) },
    description: { fontWeight: "400" },
}));

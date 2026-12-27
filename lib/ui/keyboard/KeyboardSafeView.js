"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useContext, useMemo, useRef, useState } from "react";
import { RefreshControl, ScrollView, View, } from "react-native";
import { PullToRefreshContext } from "../platform/PullToRefresh.js";
import { ScreenEdgeProvider } from "../platform/ScreenEdge.js";
import { padForInsets, useInsets } from "../platform/useInsets.js";
import { isWeb } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { useTheme } from "../theme/ThemeProvider.js";
import { keyboardScrollProps, useKeyboardLift } from "./keyboard.js";
import { KeyboardFrameContext, movingKeyboardFrame } from "./KeyboardFrame.js";
import { KeyboardStickyFooter } from "./KeyboardStickyFooter.js";
/**
 * A screen body that shrinks to stay above the phone keyboard. The bottom safe
 * area goes to zero while the keyboard is up. Inside a `Dialog`, `Drawer` or
 * `BottomSheet` it only lays out its content, because those already move.
 */
export const KeyboardSafeView = ({ children, footer, scrollable = true, scrollProps, onRefresh, safeArea = true, isScreen = false, styles: slotStyles, style, }) => {
    const slot = useSlots("KeyboardSafeView", slotStyles);
    const insets = useInsets();
    const ref = useRef(null);
    const { isVisible, lift } = useKeyboardLift(ref);
    const around = useContext(KeyboardFrameContext);
    const outer = isScreen ? null : around;
    const [footerCount, setFooterCount] = useState(0);
    const own = useMemo(() => ({
        addFooter: () => {
            setFooterCount((count) => count + 1);
            return () => setFooterCount((count) => count - 1);
        },
    }), []);
    const { colors } = useTheme();
    const [isPulled, setPulled] = useState(false);
    const pull = async () => {
        setPulled(true);
        try {
            await onRefresh?.();
        }
        catch {
            // The list shows its own error. Here only the spinner has to stop.
        }
        finally {
            setPulled(false);
        }
    };
    const canPull = onRefresh !== undefined && scrollable && !isWeb;
    const inset = safeArea && footerCount === 0 ? insets.bottom : 0;
    const bottom = outer ? 0 : isVisible ? lift : inset;
    return (_jsx(KeyboardFrameContext.Provider, { value: outer ?? own, children: _jsxs(View, { ref: ref, style: padForInsets(slot("root", fill, style), { bottom }), children: [_jsx(ScreenEdgeProvider, { children: (edge) => (_jsxs(View, { style: fill, children: [scrollable ? (_jsx(ScrollView, { ...keyboardScrollProps, ...scrollProps, ...(canPull && {
                                    refreshControl: (_jsx(RefreshControl, { refreshing: isPulled, onRefresh: () => void pull(), tintColor: colors.textSubtle, colors: [colors.accent] })),
                                }), style: fill, contentContainerStyle: slot("content"), children: _jsx(KeyboardFrameContext.Provider, { value: movingKeyboardFrame, children: _jsx(PullToRefreshContext.Provider, { value: canPull, children: children }) }) })) : (_jsx(View, { style: slot("content", fill), children: children })), edge] })) }), footer && (_jsx(KeyboardStickyFooter, { safeArea: safeArea, children: footer }))] }) }));
};
const fill = { flex: 1, minHeight: 0 };

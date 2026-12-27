"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext, useState } from "react";
import { createPortal } from "react-dom";
import { StyleSheet, View } from "react-native";
import { DrawerFrameContext } from "./DrawerFrame.js";
import { InsidePressableContext } from "./InsidePressable.js";
import { toElement, webStyle } from "./web.js";
const PortalContext = createContext(undefined);
/**
 * Web overlays use a React DOM portal into a fixed host, so page scroll and
 * stacking never affect them and React context still reaches their content.
 */
export const PortalProvider = ({ children, contained = false, }) => {
    const [host, setHost] = useState(null);
    return (_jsxs(PortalContext.Provider, { value: host, children: [_jsx(View, { style: styles.root, children: children }), _jsx(View, { ref: (node) => setHost(toElement(node)), style: [styles.host, !contained && styles.fixed] })] }));
};
export const Portal = ({ children }) => {
    const host = useContext(PortalContext);
    if (host === undefined)
        throw new Error("Overlays must render inside <UIProvider>.");
    if (!host)
        return null;
    // On screen, an overlay is not inside the row or the drawer that opens it.
    return createPortal(_jsx(InsidePressableContext.Provider, { value: false, children: _jsx(DrawerFrameContext.Provider, { value: null, children: _jsx(View, { style: styles.layer, children: children }) }) }), host);
};
const styles = StyleSheet.create({
    root: { flex: 1 },
    host: {
        ...StyleSheet.absoluteFill,
        pointerEvents: "box-none",
        zIndex: 1000,
    },
    fixed: webStyle({ position: "fixed" }),
    layer: { ...StyleSheet.absoluteFill, pointerEvents: "box-none" },
});

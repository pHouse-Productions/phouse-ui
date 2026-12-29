"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useContext } from "react";
import { SafeAreaInsetsContext, SafeAreaProvider, } from "react-native-safe-area-context";
import { ToastProvider } from "../components/ToastProvider.js";
import { ClipboardContext } from "../platform/clipboard.js";
import { PortalProvider } from "../platform/PortalProvider";
import { ThemeProvider } from "./ThemeProvider.js";
const EnsureSafeArea = ({ children }) => useContext(SafeAreaInsetsContext) ? (children) : (_jsx(SafeAreaProvider, { children: children }));
/** The one wrapper an app needs: theme, safe areas, overlays and toasts. */
export const UIProvider = ({ children, clipboard, ...theme }) => (_jsx(ThemeProvider, { ...theme, children: _jsx(ClipboardContext, { value: clipboard, children: _jsx(EnsureSafeArea, { children: _jsx(ToastProvider, { children: _jsx(PortalProvider, { children: children }) }) }) }) }));

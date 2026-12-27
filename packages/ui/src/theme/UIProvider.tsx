import { useContext, type ReactNode } from "react";
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from "react-native-safe-area-context";
import { ToastProvider } from "../components/ToastProvider";
import { PortalProvider } from "../platform/PortalProvider";
import { ThemeProvider, type ThemeProviderProps } from "./ThemeProvider";

const EnsureSafeArea = ({ children }: { children: ReactNode }) =>
  useContext(SafeAreaInsetsContext) ? (
    children
  ) : (
    <SafeAreaProvider>{children}</SafeAreaProvider>
  );

/** The one wrapper an app needs: theme, safe areas, overlays and toasts. */
export const UIProvider = ({ children, ...theme }: ThemeProviderProps) => (
  <ThemeProvider {...theme}>
    <EnsureSafeArea>
      <ToastProvider>
        <PortalProvider>{children}</PortalProvider>
      </ToastProvider>
    </EnsureSafeArea>
  </ThemeProvider>
);

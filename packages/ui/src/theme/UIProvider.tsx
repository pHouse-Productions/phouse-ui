import { useContext, type ReactNode } from "react";
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from "react-native-safe-area-context";
import { ToastProvider } from "../components/ToastProvider";
import { ClipboardContext, type ClipboardAdapter } from "../platform/clipboard";
import { PortalProvider } from "../platform/PortalProvider";
import { ThemeProvider, type ThemeProviderProps } from "./ThemeProvider";

const EnsureSafeArea = ({ children }: { children: ReactNode }) =>
  useContext(SafeAreaInsetsContext) ? (
    children
  ) : (
    <SafeAreaProvider>{children}</SafeAreaProvider>
  );

export type UIProviderProps = ThemeProviderProps & {
  /**
   * How to copy text. A phone needs one, such as `expo-clipboard`. Without it, a
   * browser uses its own clipboard.
   */
  clipboard?: ClipboardAdapter;
};

/** The one wrapper an app needs: theme, safe areas, overlays and toasts. */
export const UIProvider = ({
  children,
  clipboard,
  ...theme
}: UIProviderProps) => (
  <ThemeProvider {...theme}>
    <ClipboardContext value={clipboard}>
      <EnsureSafeArea>
        <ToastProvider>
          <PortalProvider>{children}</PortalProvider>
        </ToastProvider>
      </EnsureSafeArea>
    </ClipboardContext>
  </ThemeProvider>
);

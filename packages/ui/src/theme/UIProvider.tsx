import { useContext, type ReactNode } from "react";
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from "react-native-safe-area-context";
import {
  MarkdownConfigContext,
  type MarkdownConfig,
} from "../components/markdownConfig";
import { ToastProvider } from "../components/ToastProvider";
import { ShortcutProvider } from "../keyboard/shortcuts";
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
  /**
   * How every `MarkdownView` opens links and prepares its text, also in record details
   * and overlays. Its own props win.
   */
  markdown?: MarkdownConfig;
};

/** The one wrapper an app needs: theme, safe areas, overlays, toasts and shortcuts. */
export const UIProvider = ({
  children,
  clipboard,
  markdown,
  ...theme
}: UIProviderProps) => (
  <ThemeProvider {...theme}>
    <ClipboardContext value={clipboard}>
      <MarkdownConfigContext value={markdown}>
        <EnsureSafeArea>
          <ToastProvider>
            <ShortcutProvider>
              <PortalProvider>{children}</PortalProvider>
            </ShortcutProvider>
          </ToastProvider>
        </EnsureSafeArea>
      </MarkdownConfigContext>
    </ClipboardContext>
  </ThemeProvider>
);

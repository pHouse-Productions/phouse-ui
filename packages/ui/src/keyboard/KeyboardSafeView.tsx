import { useContext, useMemo, useRef, useState, type ReactNode } from "react";
import {
  RefreshControl,
  ScrollView,
  View,
  type ScrollViewProps,
  type ViewInstance,
} from "react-native";
import { PullToRefreshContext } from "../platform/PullToRefresh";
import { ScreenEdgeProvider } from "../platform/ScreenEdge";
import { padForInsets, useInsets } from "../platform/useInsets";
import { isWeb } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { useTheme } from "../theme/ThemeProvider";
import { keyboardScrollProps, useKeyboardLift } from "./keyboard";
import { KeyboardFrameContext, movingKeyboardFrame } from "./KeyboardFrame";
import { KeyboardStickyFooter } from "./KeyboardStickyFooter";

export type KeyboardSafeViewProps = SlotProps<"KeyboardSafeView"> & {
  children: ReactNode;
  /** Actions that stay above the keyboard, in a `KeyboardStickyFooter`. */
  footer?: ReactNode;
  /** Set false when the content brings its own scrolling list. */
  scrollable?: boolean;
  /** Extra props for the scroll view. */
  scrollProps?: Omit<
    ScrollViewProps,
    "children" | "style" | "contentContainerStyle"
  >;
  /**
   * Adds pull to refresh on phones. The spinner stays until the promise settles.
   * Browsers have no such gesture, so give them a button as well.
   */
  onRefresh?: () => void | Promise<void>;
  /** Set false when a tab bar below already covers the Home Indicator. */
  safeArea?: boolean;
  /**
   * Set true in a React Native `Modal`. It is a screen of its own, so a
   * `KeyboardSafeView` around the modal does not help it.
   */
  isScreen?: boolean;
};

/**
 * A screen body that shrinks to stay above the phone keyboard. The bottom safe
 * area goes to zero while the keyboard is up. Inside a `Dialog`, `Drawer` or
 * `BottomSheet` it only lays out its content, because those already move.
 */
export const KeyboardSafeView = ({
  children,
  footer,
  scrollable = true,
  scrollProps,
  onRefresh,
  safeArea = true,
  isScreen = false,
  styles: slotStyles,
  style,
}: KeyboardSafeViewProps) => {
  const slot = useSlots("KeyboardSafeView", slotStyles);
  const insets = useInsets();
  const ref = useRef<ViewInstance>(null);
  const { isVisible, lift } = useKeyboardLift(ref);
  const around = useContext(KeyboardFrameContext);
  const outer = isScreen ? null : around;
  const [footerCount, setFooterCount] = useState(0);
  const own = useMemo(
    () => ({
      addFooter: () => {
        setFooterCount((count) => count + 1);
        return () => setFooterCount((count) => count - 1);
      },
    }),
    [],
  );
  const { colors } = useTheme();
  const [isPulled, setPulled] = useState(false);
  const pull = async () => {
    setPulled(true);
    try {
      await onRefresh?.();
    } catch {
      // The list shows its own error. Here only the spinner has to stop.
    } finally {
      setPulled(false);
    }
  };
  const canPull = onRefresh !== undefined && scrollable && !isWeb;
  const inset = safeArea && footerCount === 0 ? insets.bottom : 0;
  const bottom = outer ? 0 : isVisible ? lift : inset;

  return (
    <KeyboardFrameContext.Provider value={outer ?? own}>
      <View
        ref={ref}
        style={padForInsets(slot("root", fill, style), { bottom })}
      >
        <ScreenEdgeProvider>
          {(edge) => (
            <View style={fill}>
              {scrollable ? (
                <ScrollView
                  {...keyboardScrollProps}
                  {...scrollProps}
                  {...(canPull && {
                    refreshControl: (
                      <RefreshControl
                        refreshing={isPulled}
                        onRefresh={() => void pull()}
                        tintColor={colors.textSubtle}
                        colors={[colors.accent]}
                      />
                    ),
                  })}
                  style={fill}
                  contentContainerStyle={slot("content")}
                >
                  {/* Scrolled content never owns the bottom edge of the screen. */}
                  <KeyboardFrameContext.Provider value={movingKeyboardFrame}>
                    <PullToRefreshContext.Provider value={canPull}>
                      {children}
                    </PullToRefreshContext.Provider>
                  </KeyboardFrameContext.Provider>
                </ScrollView>
              ) : (
                <View style={slot("content", fill)}>{children}</View>
              )}
              {edge}
            </View>
          )}
        </ScreenEdgeProvider>
        {footer && (
          <KeyboardStickyFooter safeArea={safeArea}>
            {footer}
          </KeyboardStickyFooter>
        )}
      </View>
    </KeyboardFrameContext.Provider>
  );
};

const fill = { flex: 1, minHeight: 0 } as const;

import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { View } from "react-native";
import { ThemeContext, useThemeContext } from "../theme/ThemeContext";
import { Portal } from "./PortalProvider";
import { createPortalStore, PortalHost, type PortalStore } from "./portalStore";
import { useInsets } from "./useInsets";

const ScreenEdgeContext = createContext<PortalStore | null>(null);

/**
 * Lets something deep in a scrolling page stay at the edge of the screen it
 * belongs to. It leaves together with that screen, which an overlay does not.
 */
export const ScreenEdgeProvider = ({
  children,
}: {
  children: (host: ReactNode) => ReactNode;
}) => {
  const [store] = useState(createPortalStore);
  return (
    <ScreenEdgeContext.Provider value={store}>
      {children(<PortalHost store={store} />)}
    </ScreenEdgeContext.Provider>
  );
};

const Pinned = ({
  store,
  children,
}: {
  store: PortalStore;
  children: ReactNode;
}) => {
  const id = useId();
  const theme = useThemeContext();
  useLayoutEffect(() => {
    store.set(
      id,
      <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>,
    );
  });
  useLayoutEffect(() => () => store.remove(id), [store, id]);
  return null;
};

/**
 * Floats something over the bottom edge of the nearest `KeyboardSafeView`, or of
 * the app without one. Both keep it above the Home Indicator.
 */
export const PinToBottom = ({ children }: { children: ReactNode }) => {
  const store = useContext(ScreenEdgeContext);
  const insets = useInsets();
  const place = (bottom: number) => (
    <View style={[styles.edge, { bottom: bottom + edgeGap }]}>{children}</View>
  );
  // The safe view already ends above the Home Indicator and the keyboard.
  return store ? (
    <Pinned store={store}>{place(0)}</Pinned>
  ) : (
    <Portal>{place(insets.bottom)}</Portal>
  );
};

/** Between a floating bar and the edge under it. */
export const edgeGap = 12;

const styles = {
  edge: {
    left: edgeGap,
    pointerEvents: "box-none",
    position: "absolute",
    right: edgeGap,
  },
} as const;

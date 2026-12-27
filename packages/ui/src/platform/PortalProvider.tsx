import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet, View } from "react-native";
import { ThemeContext, useThemeContext } from "../theme/ThemeContext";
import type { PortalProviderProps } from "./portal";
import { createPortalStore, PortalHost, type PortalStore } from "./portalStore";

const PortalContext = createContext<PortalStore | null>(null);

/** Native overlays render as the last children of the app root. */
export const PortalProvider = ({ children }: PortalProviderProps) => {
  const [store] = useState(createPortalStore);
  return (
    <PortalContext.Provider value={store}>
      <View style={styles.root}>
        {children}
        <PortalHost store={store} />
      </View>
    </PortalContext.Provider>
  );
};

export const Portal = ({ children }: { children: ReactNode }) => {
  const store = useContext(PortalContext);
  if (!store) throw new Error("Overlays must render inside <UIProvider>.");
  const id = useId();
  const theme = useThemeContext();

  useLayoutEffect(() => {
    store.set(
      id,
      <ThemeContext.Provider value={theme}>
        <View style={styles.layer}>{children}</View>
      </ThemeContext.Provider>,
    );
  });
  useLayoutEffect(() => () => store.remove(id), [store, id]);
  return null;
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  layer: { ...StyleSheet.absoluteFill, pointerEvents: "box-none" },
});

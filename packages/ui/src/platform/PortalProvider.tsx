import {
  createContext,
  use,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet, View } from "react-native";
import { ThemeContext, useThemeContext } from "../theme/ThemeContext";
import type { PortalBridge, PortalProviderProps } from "./portal";
import { createPortalStore, PortalHost, type PortalStore } from "./portalStore";

const PortalContext = createContext<{
  store: PortalStore;
  bridge: PortalBridge;
} | null>(null);
const noBridge: PortalBridge = [];

/** Native overlays render as the last children of the app root. */
export const PortalProvider = ({
  children,
  bridge = noBridge,
}: PortalProviderProps) => {
  const [store] = useState(createPortalStore);
  const portal = useMemo(() => ({ store, bridge }), [store, bridge]);
  return (
    <PortalContext.Provider value={portal}>
      <View style={styles.root}>
        {children}
        <PortalHost store={store} />
      </View>
    </PortalContext.Provider>
  );
};

export const Portal = ({ children }: { children: ReactNode }) => {
  const portal = useContext(PortalContext);
  if (!portal) throw new Error("Overlays must render inside <UIProvider>.");
  const { store, bridge } = portal;
  const id = useId();
  const theme = useThemeContext();
  // `use` may run in a loop, so the list can have any length. Like `useContext`, it
  // renders this again when a value changes, and the effect below passes that on.
  const bridged: { context: PortalBridge[number]; value: unknown }[] = [];
  for (const context of bridge) bridged.push({ context, value: use(context) });

  useLayoutEffect(() => {
    store.set(
      id,
      bridged.reduceRight<ReactNode>(
        (content, { context: Bridged, value }) => (
          <Bridged.Provider value={value}>{content}</Bridged.Provider>
        ),
        <ThemeContext.Provider value={theme}>
          <View style={styles.layer}>{children}</View>
        </ThemeContext.Provider>,
      ),
    );
  });
  useLayoutEffect(() => () => store.remove(id), [store, id]);
  return null;
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  layer: { ...StyleSheet.absoluteFill, pointerEvents: "box-none" },
});

import { createContext, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { StyleSheet, View } from "react-native";
import { InsidePressableContext } from "./InsidePressable";
import type { PortalProviderProps } from "./portal";
import { toElement, webStyle } from "./web";

const PortalContext = createContext<HTMLElement | null | undefined>(undefined);

/**
 * Web overlays use a React DOM portal into a fixed host, so page scroll and
 * stacking never affect them and React context still reaches their content.
 */
export const PortalProvider = ({
  children,
  contained = false,
}: PortalProviderProps) => {
  const [host, setHost] = useState<HTMLElement | null>(null);
  return (
    <PortalContext.Provider value={host}>
      <View style={styles.root}>{children}</View>
      <View
        ref={(node) => setHost(toElement(node))}
        style={[styles.host, !contained && styles.fixed]}
      />
    </PortalContext.Provider>
  );
};

export const Portal = ({ children }: { children: ReactNode }) => {
  const host = useContext(PortalContext);
  if (host === undefined)
    throw new Error("Overlays must render inside <UIProvider>.");
  if (!host) return null;
  // An overlay a row opens is not inside that row on screen.
  return createPortal(
    <InsidePressableContext.Provider value={false}>
      <View style={styles.layer}>{children}</View>
    </InsidePressableContext.Provider>,
    host,
  );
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

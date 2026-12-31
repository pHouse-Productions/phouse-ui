import type { Context, ReactNode } from "react";
/** Contexts of any type. Their values pass through untouched. */
export type PortalBridge = readonly Context<any>[];
export type PortalProviderProps = {
    children: ReactNode;
    /**
     * Keeps web overlays inside this provider's box instead of the window, for an
     * embedded preview. Give the parent a height and `overflow: "hidden"`. Native
     * overlays always stay inside their provider.
     */
    contained?: boolean;
    /**
     * Your own contexts that overlays need on phones, such as navigation. There, overlays
     * draw at the root, outside your providers. Each `Portal` reads these where it is used
     * and provides them again around its content, also when they change.
     *
     * Keep the list outside your component. A different list remounts open overlays.
     * Browsers do not need it, because their portals keep every context.
     */
    bridge?: PortalBridge;
};

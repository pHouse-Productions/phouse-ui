import type { ReactNode } from "react";
export type PortalProviderProps = {
    children: ReactNode;
    /**
     * Keeps web overlays inside this provider's box instead of the window, for an
     * embedded preview. Give the parent a height and `overflow: "hidden"`. Native
     * overlays always stay inside their provider.
     */
    contained?: boolean;
};

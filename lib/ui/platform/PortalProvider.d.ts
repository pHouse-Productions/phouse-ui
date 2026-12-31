import { type ReactNode } from "react";
import type { PortalProviderProps } from "./portal.js";
/** Native overlays render as the last children of the app root. */
export declare const PortalProvider: ({ children, bridge, }: PortalProviderProps) => import("react").JSX.Element;
export declare const Portal: ({ children }: {
    children: ReactNode;
}) => null;

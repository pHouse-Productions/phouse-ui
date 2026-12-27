import { type ReactNode } from "react";
type PortalEntries = ReadonlyMap<string, ReactNode>;
/** Holds nodes that draw somewhere else in the tree. */
export declare const createPortalStore: () => {
    getSnapshot: () => PortalEntries;
    subscribe: (listener: () => void) => () => undefined;
    set: (id: string, node: ReactNode) => void;
    remove: (id: string) => void;
};
export type PortalStore = ReturnType<typeof createPortalStore>;
export declare const PortalHost: ({ store }: {
    store: PortalStore;
}) => import("react").JSX.Element[];
export {};

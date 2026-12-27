import type { SlotResolver } from "../theme/slots.js";
export type Breadcrumb = {
    label: string;
    onPress?: () => void;
    /**
     * Makes it a real link on the web. A plain click still runs `onPress` when there is
     * one. Phones need `onPress`.
     */
    href?: string;
};
type Slot = SlotResolver<"ScreenHeader">;
/** Where a screen sits, from the top. */
export declare const Breadcrumbs: ({ items, slot, }: {
    items: readonly Breadcrumb[];
    slot: Slot;
}) => import("react").JSX.Element;
export {};

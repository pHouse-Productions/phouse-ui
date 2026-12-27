import { type SlotResolver } from "../theme/slots.js";
import type { ListControls } from "./listControls.js";
/**
 * Says how cards are sorted, in a few quiet words beside the count. A press opens
 * the filter sheet, which has the choices, or a list of its own without one.
 */
export declare const SortButton: ({ sort, slot, openTray, }: {
    sort: NonNullable<ListControls["sort"]>;
    slot: SlotResolver<"RecordTable">;
    /** Opens the filter sheet. False when there is none. */
    openTray: () => boolean;
}) => import("react").JSX.Element;

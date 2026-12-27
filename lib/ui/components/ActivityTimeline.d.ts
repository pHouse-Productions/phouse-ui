import { type SlotProps } from "../theme/slots.js";
import { type StatusTone } from "../tokens/theme.js";
export type ActivityItem = {
    id: string;
    title: string;
    description?: string;
    /** Already formatted, such as "Mar 12, 9:40 AM". */
    time: string;
    /** Colors the dot. The title must still say what happened. */
    tone?: StatusTone;
};
export type ActivityTimelineProps = SlotProps<"ActivityTimeline"> & {
    items: readonly ActivityItem[];
    "aria-label"?: string;
};
/** What happened to a record, newest first. */
export declare const ActivityTimeline: ({ items, "aria-label": ariaLabel, styles: slotStyles, style, }: ActivityTimelineProps) => import("react").JSX.Element;

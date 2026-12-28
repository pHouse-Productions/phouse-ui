import type { ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import type { ThemeRegionName } from "../tokens/theme.js";
import { type HeaderAction } from "./actionModel.js";
import { type Breadcrumb } from "./Breadcrumbs.js";
import { type AiHeaderAction } from "./headerParts.js";
type MaxSlots = {
    phone?: number;
    tablet?: number;
    desktop?: number;
};
export type ScreenHeaderProps = SlotProps<"ScreenHeader"> & {
    title: string;
    /** Lines before the title is cut off. Defaults to 1. Phones often need 2. */
    titleNumberOfLines?: number;
    /** How many records there are, in a small badge beside the title. */
    count?: number;
    subtitle?: string;
    /**
     * Makes the subtitle a link, such as to the record's client. A real link on the web,
     * where a plain click still runs `onSubtitlePress`. iOS and Android need
     * `onSubtitlePress`.
     */
    subtitleHref?: string;
    onSubtitlePress?: () => void;
    /**
     * What phones do with the subtitle. `line` (default) keeps it to one line, `full`
     * shows it all and `hidden` leaves it out.
     */
    phoneSubtitle?: "line" | "full" | "hidden";
    /** Screen readers say the subtitle when it changes, such as a live total. */
    announceSubtitle?: boolean;
    /**
     * Before the title and the back button, such as an `AppShellMenuButton`. It may draw
     * nothing.
     */
    leading?: ReactNode;
    /** The way to this screen, above the title. Leave the screen itself out. */
    breadcrumbs?: readonly Breadcrumb[];
    /** Shows a back button. Pass a label to say where it goes. */
    back?: (() => void) | {
        label?: string;
        onPress: () => void;
    };
    /** `close` draws an × named "Close", for a pane or sheet. Defaults to `back`. */
    backIcon?: "back" | "close";
    /** Status beside the title. */
    badges?: ReactNode;
    /**
     * Where `badges` and `count` go. `inline` (default) is beside the title. `below` is a
     * line under it, and `auto` goes there when the header is narrow.
     */
    badgesPosition?: "inline" | "below" | "auto";
    /** The ones with the highest `priority` are buttons. "More" has the rest. */
    actions?: readonly HeaderAction[];
    /** Opens your assistant. It never moves into "More". */
    aiAction?: AiHeaderAction;
    /**
     * How many actions are buttons, besides "More" and the assistant. Defaults to 1
     * on phones, 3 on tablets and 4 on wide screens. The header's own width decides,
     * so it shows fewer beside an open panel.
     */
    maxSlots?: number | MaxSlots;
    /** Document outline level. Defaults to 1. */
    level?: 1 | 2;
    /** Draws the header in one of the theme's regions, such as a dark top bar. */
    region?: ThemeRegionName;
};
/** What the screen is, how to leave it, and what a person can do here. */
export declare const ScreenHeader: (props: ScreenHeaderProps) => import("react").JSX.Element;
export {};

import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type StatusTone } from "../tokens/theme.js";
import type { IconComponent } from "./icon.js";
declare const sizes: {
    readonly xs: {
        readonly box: 24;
        readonly text: 10;
        readonly icon: 14;
        readonly dot: 8;
    };
    readonly sm: {
        readonly box: 32;
        readonly text: 12;
        readonly icon: 16;
        readonly dot: 10;
    };
    readonly md: {
        readonly box: 40;
        readonly text: 14;
        readonly icon: 20;
        readonly dot: 12;
    };
    readonly lg: {
        readonly box: 56;
        readonly text: 20;
        readonly icon: 26;
        readonly dot: 14;
    };
};
export type AvatarSize = keyof typeof sizes;
export type AvatarProps = SlotProps<"Avatar"> & {
    /** Who or what this is. Gives the initials and the accessible name. */
    name: string;
    /** A picture. The icon or initials show when it does not load. */
    uri?: string | null;
    /** Shown instead of initials, such as for a server or a team. */
    icon?: IconComponent;
    /** Your own content instead of the icon or initials. */
    children?: ReactNode;
    size?: AvatarSize;
    shape?: "circle" | "rounded";
    /** The soft fill behind an icon or initials. */
    tone?: StatusTone;
    /** Adds a dot in this tone. */
    status?: StatusTone;
    /** What the dot means, such as "Online". Color alone does not say it. */
    statusLabel?: string;
    /** Replaces the accessible name. Pass "" where the name is already beside it. */
    "aria-label"?: string;
    testID?: string;
};
/** The first letter of the first and last words, such as "MC" for "Maria del Cruz". */
export declare const getInitials: (name: string) => string;
/** A picture, an icon or initials for a person or a thing. */
export declare const Avatar: ({ name, uri, icon, children, size, shape, tone, status, statusLabel, "aria-label": ariaLabel, testID, styles: slotStyles, style, }: AvatarProps) => import("react").JSX.Element;
export {};

import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import type { IconComponent } from "./icon.js";
export type AccordionProps = SlotProps<"Accordion"> & {
    /** `AccordionItem`s. */
    children: ReactNode;
    /** Lets several items stay open. Otherwise opening one closes the other. */
    multiple?: boolean;
    /** Controls the open items. Leave it out to let the accordion own them. */
    value?: readonly string[];
    defaultValue?: readonly string[];
    onValueChange?: (value: readonly string[]) => void;
    /** The level of each header in the page's outline. Defaults to 3. */
    headingLevel?: 2 | 3 | 4 | 5 | 6;
    testID?: string;
};
/** Sections that open and close under their headers, in one frame. */
export declare const Accordion: ({ children, multiple, value, defaultValue, onValueChange, headingLevel, testID, styles: slotStyles, style, }: AccordionProps) => import("react").JSX.Element;
export type AccordionItemProps = {
    /** Names the item in the accordion's `value`. */
    value: string;
    title: string;
    subtitle?: string;
    icon?: IconComponent;
    /** Short content before the arrow, such as a `Badge`. No buttons. */
    accessory?: ReactNode;
    children: ReactNode;
    disabled?: boolean;
    /** Removes the content once it is closed. Its own state is lost then. */
    unmountOnCollapse?: boolean;
    testID?: string;
};
export declare const AccordionItem: ({ value, title, subtitle, icon, accessory, children, disabled, unmountOnCollapse, testID, }: AccordionItemProps) => import("react").JSX.Element;

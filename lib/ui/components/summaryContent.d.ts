import { type ReactNode } from "react";
/** False when there is nothing to see, such as `""` or `false`. */
export declare const hasContent: (node: ReactNode) => boolean;
/** Bare words crash outside a `Text` on phones, so they get one. */
export declare const SummaryContent: ({ children }: {
    children: ReactNode;
}) => string | number | bigint | boolean | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | import("react").JSX.Element | null | undefined;

import { Children, type ReactNode } from "react";
import { Text } from "./Text";

const isWords = (node: ReactNode) =>
  typeof node === "string" || typeof node === "number";

/** False when there is nothing to see, such as `""` or `false`. */
export const hasContent = (node: ReactNode): boolean =>
  Children.toArray(node).some((child) => child !== "");

/** Bare words crash outside a `Text` on phones, so they get one. */
export const SummaryContent = ({ children }: { children: ReactNode }) =>
  Children.toArray(children).every(isWords)
    ? hasContent(children) && <Text>{children}</Text>
    : children;

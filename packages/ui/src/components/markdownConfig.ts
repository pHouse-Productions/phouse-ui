import { createContext } from "react";

/** How Markdown behaves in your app. Set it once on `UIProvider`. */
export type MarkdownConfig = {
  /**
   * Opens a link your own way, such as inside the app. Without it, a browser opens a
   * new tab and a phone asks the system. Only `http:`, `https:` and `mailto:` addresses
   * become links.
   */
  onLinkPress?: (href: string) => void;
  /**
   * Changes the Markdown before it is read, such as to turn `/jobs/12` into a full
   * address. Keep the function outside your component, or text is read again each time.
   */
  prepare?: (source: string) => string;
};

export const MarkdownConfigContext = createContext<MarkdownConfig | undefined>(
  undefined,
);

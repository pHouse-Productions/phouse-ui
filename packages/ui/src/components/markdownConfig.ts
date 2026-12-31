import { createContext } from "react";

/**
 * What a web or email address in Markdown does. `all` opens it. `confirm` first shows
 * where it goes and asks. `none` leaves only its words, also for paths in your app.
 */
export type MarkdownLinks = "all" | "confirm" | "none";

/** How Markdown behaves in your app. Set it once on `UIProvider`. */
export type MarkdownConfig = {
  /**
   * Opens a link your own way, such as inside the app. Without it, a browser opens a
   * new tab and a phone asks the system. Only `http:`, `https:` and `mailto:` addresses
   * become links, and with this also paths in your app, such as `/clients/12`. With
   * `links="confirm"` it gets only those paths.
   */
  onLinkPress?: (href: string) => void;
  /** Defaults to `all`. */
  links?: MarkdownLinks;
  /**
   * Changes the Markdown before it is read, such as to turn `JOB-12` into a link. Keep the function outside your component, or text is read again each time.
   */
  prepare?: (source: string) => string;
};

export const MarkdownConfigContext = createContext<MarkdownConfig | undefined>(
  undefined,
);

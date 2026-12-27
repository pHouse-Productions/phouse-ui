import { useEffect, type RefObject } from "react";
import type { ViewInstance } from "react-native";
import { useDismissLayer } from "./useDismissLayer";
import { isWeb, toElement } from "./web";

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const getFocusable = (container: HTMLElement): HTMLElement[] =>
  [...container.querySelectorAll<HTMLElement>(focusableSelector)].filter(
    (element) =>
      element.tabIndex >= 0 &&
      element.getAttribute("aria-disabled") !== "true" &&
      element.getClientRects().length > 0,
  );

const keepFocusInside = (event: KeyboardEvent, container: HTMLElement) => {
  const focusable = getFocusable(container);
  const first = focusable[0];
  const last = focusable.at(-1);
  const current = document.activeElement;
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  const outside = !container.contains(current) || current === container;
  if (event.shiftKey && (outside || current === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (outside || current === last)) {
    event.preventDefault();
    first.focus();
  }
};

/**
 * Shared modal behavior. Render it as a sibling before the panel, inside the
 * portal, so it mounts with the panel and before any overlay the panel holds.
 * Focus moves in on open, stays inside, and returns on close.
 */
export const OverlayLayer = ({
  visible,
  onDismiss,
  containerRef,
}: {
  visible: boolean;
  onDismiss: () => void;
  containerRef: RefObject<ViewInstance | null>;
}) => {
  useDismissLayer({
    active: visible,
    onDismiss,
    onTab: (event) => {
      const container = toElement(containerRef.current);
      if (container) keepFocusInside(event, container);
    },
  });

  useEffect(() => {
    if (!visible || !isWeb) return;
    const previous = toElement(document.activeElement);
    const container = toElement(containerRef.current);
    if (container && !container.contains(document.activeElement))
      container.focus({ preventScroll: true });
    return () => {
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [visible, containerRef]);

  return null;
};

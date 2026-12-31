import { useEffect, useRef, type RefCallback } from "react";
import type { ViewInstance } from "react-native";
import { isWeb, toElement, webProps, type WebKeyEvent } from "../platform/web";

/** What one row needs to be found, focused and scrolled to. */
export type RowNavigation = {
  /** Goes on the row's outer box. */
  frameRef?: RefCallback<ViewInstance>;
  /** The arrow keys work. A row that nothing opens then takes the focus itself. */
  hasKeys: boolean;
  /** Tab stops here, in a list whose rows take the focus themselves. */
  isTabStop: boolean;
};

/** Marks the part of a row that takes the focus, away from the buttons beside it. */
export const rowFocusMark = webProps({ dataSet: { recordFocus: "true" } });
const focusSelector = "[data-record-focus]";

/** Keeps the open row in view, and moves between rows with the arrow keys. */
export const useRowNavigation = ({
  ids,
  activeId,
  view,
  keepVisible,
  onChange,
}: {
  /** The rows on screen, in order. */
  ids: readonly string[];
  activeId: string | null;
  view: "table" | "cards";
  keepVisible: boolean;
  onChange: ((id: string) => void) | undefined;
}) => {
  const frames = useRef(new Map<string, ViewInstance>());
  const hasKeys = isWeb && onChange !== undefined;
  const isShown = activeId !== null && ids.includes(activeId);

  useEffect(() => {
    if (!keepVisible || !isShown) return;
    const frame: object | undefined = frames.current.get(activeId);
    // Views on a phone cannot scroll to themselves.
    if (
      frame &&
      "scrollIntoView" in frame &&
      typeof frame.scrollIntoView === "function"
    )
      frame.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [keepVisible, isShown, activeId, view]);

  const getTarget = (id: string | undefined) => {
    const frame = toElement(id === undefined ? null : frames.current.get(id));
    return frame?.matches(focusSelector)
      ? frame
      : frame?.querySelector<HTMLElement>(focusSelector);
  };
  const onKeyDown = (event: WebKeyEvent) => {
    const step =
      event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step === 0 || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    // Only from the row itself. A field, button or menu in it needs its own keys.
    const from = ids.findIndex((id) => getTarget(id) === event.target);
    const next = from < 0 ? undefined : ids[from + step];
    if (next === undefined) return;
    event.preventDefault();
    getTarget(next)?.focus();
    onChange?.(next);
  };

  return {
    listProps: hasKeys ? webProps({ onKeyDown }) : {},
    getRowNavigation: (id: string): RowNavigation => ({
      frameRef:
        hasKeys || keepVisible
          ? (node) => {
              if (node) frames.current.set(id, node);
              else frames.current.delete(id);
            }
          : undefined,
      hasKeys,
      isTabStop: id === (isShown ? activeId : ids[0]),
    }),
  };
};

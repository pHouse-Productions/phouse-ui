import Maximize2 from "lucide-react-native/icons/maximize-2";
import Minimize2 from "lucide-react-native/icons/minimize-2";
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { useControllableState } from "../platform/useControllableState";
import { useResponsive } from "../platform/useResponsive";
import { isWeb } from "../platform/web";
import {
  DrawerFrameContext,
  type DrawerExpandProps,
  type DrawerWidth,
} from "../platform/DrawerFrame";
import { IconButton } from "./IconButton";

/** Widens a drawer or opens a page, and goes back from a wide drawer. */
export const ExpandButton = ({
  expanded,
  setExpanded,
  onExpand,
  expandHref,
  expandLabel = "Expand to full screen",
  collapseLabel = "Restore drawer size",
}: DrawerWidth &
  Pick<
    DrawerExpandProps,
    "onExpand" | "expandHref" | "expandLabel" | "collapseLabel"
  >) => (
  <IconButton
    icon={expanded ? Minimize2 : Maximize2}
    size="sm"
    aria-label={expanded ? collapseLabel : expandLabel}
    // A drawer that is wide already can only go back.
    href={expanded ? undefined : expandHref}
    onPress={
      expanded
        ? () => setExpanded(false)
        : (onExpand ??
          (isWeb && expandHref ? undefined : () => setExpanded(true)))
    }
    testID="drawer-expand"
  />
);

/**
 * The button for content that draws its own header inside a drawer. Its own props win
 * over the drawer's. Outside a drawer there is only a button for a page to open.
 */
export const useContentExpand = ({
  expandable = true,
  expanded,
  defaultExpanded,
  onExpandedChange,
  ...own
}: DrawerExpandProps): ReactNode => {
  const { isWide } = useResponsive();
  const frame = useContext(DrawerFrameContext);
  const [ownExpanded, setOwnExpanded] = useControllableState(
    expanded,
    defaultExpanded ?? false,
    onExpandedChange,
  );
  const decides = expanded !== undefined || defaultExpanded !== undefined;
  const latest = useRef(setOwnExpanded);
  useEffect(() => {
    latest.current = setOwnExpanded;
  });
  const claim = frame?.claim;
  // Before the first paint, so the drawer does not open at one width and jump.
  useLayoutEffect(() => {
    if (!claim || !decides) return;
    claim({
      expanded: ownExpanded,
      setExpanded: (next) => latest.current(next),
    });
    return () => claim(null);
  }, [claim, decides, ownExpanded]);

  const onExpand = own.onExpand ?? frame?.onExpand;
  const expandHref = own.expandHref ?? frame?.expandHref;
  const opensPage = onExpand !== undefined || (isWeb && Boolean(expandHref));
  if (!expandable || !isWide || frame?.hasButton || (!frame && !opensPage))
    return null;
  return (
    <ExpandButton
      expanded={frame !== null && (decides ? ownExpanded : frame.expanded)}
      setExpanded={(next) => {
        if (decides) return setOwnExpanded(next);
        frame?.setExpanded(next);
        onExpandedChange?.(next);
      }}
      onExpand={onExpand}
      expandHref={expandHref}
      expandLabel={own.expandLabel ?? frame?.expandLabel}
      collapseLabel={own.collapseLabel ?? frame?.collapseLabel}
    />
  );
};

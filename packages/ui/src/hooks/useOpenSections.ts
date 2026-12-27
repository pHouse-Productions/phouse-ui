import { useEffect, useEffectEvent, useState } from "react";
import {
  getSectionKey,
  type SideMenuSection,
} from "../components/sideMenuModel";

type OpenSections = Readonly<Record<string, boolean>>;

/**
 * Which sections of the side menu are open. A section opens when its item becomes
 * the active one, because the place someone just went to must not stay hidden. With
 * `openSections` from outside, that is a request like any other.
 */
export const useOpenSections = ({
  sections,
  activeId,
  openSections,
  onOpenSectionsChange,
}: {
  sections: readonly SideMenuSection[];
  activeId: string | undefined;
  openSections: OpenSections | undefined;
  onOpenSectionsChange: ((next: Record<string, boolean>) => void) | undefined;
}) => {
  const active = sections.find(({ items }) =>
    items.some(({ id }) => id === activeId),
  );
  const activeKey = active && getSectionKey(active);
  const read = (own: OpenSections, section: SideMenuSection) => {
    const key = getSectionKey(section);
    if (key === undefined) return true;
    return (
      openSections?.[key] ??
      own[key] ??
      ((section.defaultOpen ?? true) || section === active)
    );
  };
  const readAll = (own: OpenSections): Record<string, boolean> => ({
    ...openSections,
    ...Object.fromEntries(
      sections.flatMap((section) => {
        const key = getSectionKey(section);
        return section.collapsible && key !== undefined
          ? [[key, read(own, section)]]
          : [];
      }),
    ),
  });

  const [state, setState] = useState<{
    own: OpenSections;
    activeKey: string | undefined;
    /** The closed section the last move went into. */
    needsOpening: string | null;
  }>(() => ({ own: readAll({}), activeKey, needsOpening: null }));
  if (state.activeKey !== activeKey) {
    const isHidden =
      active?.collapsible === true &&
      activeKey !== undefined &&
      !read(state.own, active);
    setState({
      own:
        activeKey === undefined
          ? state.own
          : { ...state.own, [activeKey]: true },
      activeKey,
      needsOpening: isHidden ? activeKey : null,
    });
  }

  const report = useEffectEvent((key: string) =>
    onOpenSectionsChange?.({ ...readAll(state.own), [key]: true }),
  );
  const { needsOpening } = state;
  useEffect(() => {
    if (needsOpening !== null) report(needsOpening);
  }, [needsOpening]);

  return {
    isOpen: (section: SideMenuSection) => read(state.own, section),
    toggle: (section: SideMenuSection) => {
      const key = getSectionKey(section);
      if (key === undefined) return;
      const next = {
        ...readAll(state.own),
        [key]: !read(state.own, section),
      };
      if (openSections === undefined) setState({ ...state, own: next });
      onOpenSectionsChange?.(next);
    },
  };
};

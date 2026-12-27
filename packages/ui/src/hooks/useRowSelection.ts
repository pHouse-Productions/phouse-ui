import { useControllableState } from "../platform/useControllableState";

export type UseRowSelectionOptions = {
  /** The rows on screen. "Select all" covers exactly these. */
  visibleIds: readonly string[];
  /** Every row there is. Ticks on other ids no longer count. */
  knownIds?: readonly string[];
  /** Controls the selection. Leave it out to let the hook own it. */
  selectedIds?: readonly string[];
  onSelectedIdsChange?: (ids: string[]) => void;
};

/** Ticked rows, and what a "select all" box over them should show. */
export const useRowSelection = ({
  visibleIds,
  knownIds,
  selectedIds: controlled,
  onSelectedIdsChange,
}: UseRowSelectionOptions) => {
  const [allSelectedIds, setSelectedIds] = useControllableState<
    readonly string[]
  >(controlled, [], (ids) => onSelectedIdsChange?.([...ids]));
  const known = knownIds && new Set(knownIds);
  const selectedIds = known
    ? allSelectedIds.filter((id) => known.has(id))
    : allSelectedIds;
  const selected = new Set(selectedIds);
  const visible = new Set(visibleIds);
  const visibleCount = visibleIds.filter((id) => selected.has(id)).length;
  const areAllSelected =
    visibleIds.length > 0 && visibleCount === visibleIds.length;
  const withoutVisible = selectedIds.filter((id) => !visible.has(id));
  return {
    selectedIds,
    isSelected: (id: string) => selected.has(id),
    toggle: (id: string) =>
      setSelectedIds(
        selected.has(id)
          ? selectedIds.filter((item) => item !== id)
          : [...selectedIds, id],
      ),
    /** For the "select all" box: `mixed` when only some rows are ticked. */
    allState: areAllSelected
      ? true
      : visibleCount > 0
        ? ("mixed" as const)
        : false,
    /** Ticks every visible row, or unticks them when all are. */
    toggleAll: () =>
      setSelectedIds(
        areAllSelected ? withoutVisible : [...withoutVisible, ...visibleIds],
      ),
    /** Ticked rows that a search, a filter or paging hides. */
    hiddenCount: withoutVisible.length,
    clear: () => setSelectedIds([]),
  };
};

export type RowSelection = ReturnType<typeof useRowSelection>;

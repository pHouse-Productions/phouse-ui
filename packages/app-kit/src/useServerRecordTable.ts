import {
  useControllableState,
  useControllableUpdates,
  type FacetSelection,
  type RecordTableProps,
  type SortState,
} from "@phouse/ui";
import {
  hashKey,
  useInfiniteQuery,
  type InfiniteData,
  type QueryKey,
} from "@tanstack/react-query";
import { useState } from "react";
import { useDebouncedValue } from "./useDebouncedValue";

/** What one request to your server asks for. */
export type ServerTableRequest = {
  /** Trimmed. Empty when nobody is searching. */
  search: string;
  sort: SortState | null;
  /** Chosen values per facet. Read a date range with `getFacetRange`. */
  filters: FacetSelection;
  /** The previous page's `nextCursor`, or null for the first page. */
  cursor: string | null;
  /** Counts from 1, for a server that pages by number. */
  page: number;
  pageSize: number;
  /** Pass it to `fetch`, so an outdated request stops. */
  signal: AbortSignal;
};

/** One page from your server. */
export type ServerTablePage<Row> = {
  rows: readonly Row[];
  /** Where the next page starts, or null at the end. */
  nextCursor?: string | null;
  /** For a server without cursors. Wins over `nextCursor`. */
  hasMore?: boolean;
  /** Every matching record, loaded or not. */
  totalCount?: number;
};

export type UseServerRecordTableOptions<Row> = {
  /**
   * Names the list, such as `["jobs", tenantId]`. The hook adds the search, sort,
   * filters and page size.
   */
  queryKey: QueryKey;
  queryFn: (request: ServerTableRequest) => Promise<ServerTablePage<Row>>;
  getRowId: (row: Row) => string;
  /** Defaults to 25. */
  pageSize?: number;
  /** Wait after the last key before a request. Defaults to 250. */
  searchDebounceMs?: number;
  /** Set false until the request has what it needs, such as a tenant. */
  enabled?: boolean;
  /** How long an answer stays fresh. Defaults to your `QueryClient`'s setting. */
  staleTime?: number;
  /** Controls the search text, for example from the URL. */
  search?: string;
  initialSearch?: string;
  onSearchChange?: (search: string) => void;
  sort?: SortState | null;
  initialSort?: SortState | null;
  onSortChange?: (sort: SortState | null) => void;
  filters?: FacetSelection;
  initialFilters?: FacetSelection;
  onFiltersChange?: (filters: FacetSelection) => void;
};

/** What `tableProps` sets on a `RecordTable`. */
export type ServerTableProps<Row> = Required<
  Pick<
    RecordTableProps<Row>,
    | "mode"
    | "rows"
    | "getRowId"
    | "search"
    | "onSearchChange"
    | "sort"
    | "onSortChange"
    | "isFiltered"
    | "onResetFilters"
    | "hasMore"
    | "onLoadMore"
    | "loading"
    | "loadingMore"
    | "refreshing"
    | "onRefresh"
    | "onRetry"
    | "onRetryLoadMore"
  >
> &
  Pick<RecordTableProps<Row>, "totalCount" | "error" | "loadMoreError">;

type PageParam = { cursor: string | null; page: number };
type Pages<Row> = InfiniteData<ServerTablePage<Row>, PageParam>;

const getNextPage = <Row>(
  last: ServerTablePage<Row>,
  pages: readonly ServerTablePage<Row>[],
  { page }: PageParam,
): PageParam | null => {
  const next = { cursor: last.nextCursor ?? null, page: page + 1 };
  if (last.hasMore !== undefined) return last.hasMore ? next : null;
  if (last.nextCursor !== undefined) return last.nextCursor ? next : null;
  // Only a count to go by. An empty page also means the end.
  const loaded = pages.reduce((sum, { rows }) => sum + rows.length, 0);
  return last.rows.length > 0 && loaded < (last.totalCount ?? 0) ? next : null;
};

/** A row that moved between two requests can arrive twice. Keeps the first. */
const collectRows = <Row>(
  data: Pages<Row> | undefined,
  getRowId: (row: Row) => string,
): Row[] => {
  const byId = new Map<string, Row>();
  for (const row of data?.pages.flatMap(({ rows }) => rows) ?? []) {
    const id = getRowId(row);
    if (!byId.has(id)) byId.set(id, row);
  }
  return [...byId.values()];
};

/**
 * Loads a list page by page and gives a `RecordTable` everything it needs.
 * Typing never waits for the server. Loaded rows stay while newer ones are on
 * their way, and when a request fails.
 */
export const useServerRecordTable = <Row>({
  queryKey,
  queryFn,
  getRowId,
  pageSize = 25,
  searchDebounceMs = 250,
  enabled = true,
  staleTime,
  search: controlledSearch,
  initialSearch = "",
  onSearchChange,
  sort: controlledSort,
  initialSort = null,
  onSortChange,
  filters: controlledFilters,
  initialFilters = {},
  onFiltersChange,
}: UseServerRecordTableOptions<Row>) => {
  const [search, setSearch] = useControllableState(
    controlledSearch,
    initialSearch,
    onSearchChange,
  );
  const [sort, setSort] = useControllableUpdates<SortState | null>(
    controlledSort,
    initialSort,
    onSortChange,
  );
  const [filters, setFilters] = useControllableUpdates<FacetSelection>(
    controlledFilters,
    initialFilters,
    onFiltersChange,
  );
  const wanted = search.trim();
  const sent = useDebouncedValue(wanted, searchDebounceMs);

  const query = useInfiniteQuery({
    queryKey: [...queryKey, { search: sent, sort, filters, pageSize }],
    queryFn: ({ pageParam, signal }) =>
      queryFn({ search: sent, sort, filters, pageSize, signal, ...pageParam }),
    initialPageParam: { cursor: null, page: 1 } as PageParam,
    getNextPageParam: getNextPage,
    enabled,
    staleTime,
  });

  // A new search has no rows of its own until it succeeds. Until then the last
  // ones stay, but never those of another list, such as another tenant's.
  const list = hashKey(queryKey);
  const [kept, setKept] = useState<{ list: string; data: Pages<Row> }>();
  if (query.data && (kept?.data !== query.data || kept.list !== list))
    setKept({ list, data: query.data });
  const data = query.data ?? (kept?.list === list ? kept.data : undefined);
  const lastPage = data?.pages.at(-1);
  const lastParam = data?.pageParams.at(-1);

  const isWaiting = enabled && wanted !== sent;
  const loadingMore = query.isFetchingNextPage;
  const isUpdating = isWaiting || (query.isFetching && !loadingMore);
  const hasMore = query.data
    ? query.hasNextPage
    : // The rows of the last search. Their button stays in place meanwhile.
      isUpdating &&
      data !== undefined &&
      lastPage !== undefined &&
      lastParam !== undefined &&
      getNextPage(lastPage, data.pages, lastParam) !== null;

  const refetch = async () => {
    await query.refetch();
  };
  const loadMore = () => {
    if (isUpdating || !query.hasNextPage) return;
    // While a page is on its way, this joins that request.
    void query.fetchNextPage({ cancelRefetch: false });
  };
  const resetFilters = () => {
    setSearch("");
    setFilters({});
  };
  const isFiltered =
    wanted !== "" || Object.values(filters).some(({ length }) => length > 0);
  const rows = collectRows(data, getRowId);

  const tableProps: ServerTableProps<Row> = {
    mode: "server",
    rows,
    getRowId,
    search,
    onSearchChange: setSearch,
    sort,
    onSortChange: setSort,
    isFiltered,
    onResetFilters: resetFilters,
    totalCount: lastPage?.totalCount,
    hasMore,
    onLoadMore: loadMore,
    loading: data === undefined && isUpdating,
    loadingMore,
    refreshing: data !== undefined && isUpdating,
    error: query.isPaused
      ? "You are offline. The list loads when you are back online."
      : query.isFetchNextPageError
        ? null
        : query.error,
    // A failed page belongs to the end of the list. The rows above it are fine.
    loadMoreError:
      query.isFetchNextPageError && !query.isPaused ? query.error : null,
    onRefresh: () => void refetch(),
    onRetry: () => {
      if (query.isFetchNextPageError) loadMore();
      else void refetch();
    },
    onRetryLoadMore: loadMore,
  };

  return {
    /** Spread on a `RecordTable`, or pass the whole result to `DataScreen`. */
    tableProps,
    /** The TanStack query, for anything not covered here. */
    query,
    rows,
    totalCount: lastPage?.totalCount,
    search,
    setSearch,
    sort,
    setSort,
    filters,
    setFilters,
    isFiltered,
    /** Clears the search and every filter. The sort stays. */
    resetFilters,
    /** Loads every loaded page again. */
    refetch,
  };
};

export type ServerRecordTable<Row> = ReturnType<
  typeof useServerRecordTable<Row>
>;

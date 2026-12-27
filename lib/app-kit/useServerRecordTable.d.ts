import { type FacetSelection, type RecordTableProps, type SortState } from "../ui/index.js";
import { type InfiniteData, type QueryKey } from "@tanstack/react-query";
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
export type ServerTableProps<Row> = Required<Pick<RecordTableProps<Row>, "mode" | "rows" | "getRowId" | "search" | "onSearchChange" | "sort" | "onSortChange" | "isFiltered" | "onResetFilters" | "hasMore" | "onLoadMore" | "loading" | "loadingMore" | "refreshing" | "onRefresh" | "onRetry" | "onRetryLoadMore">> & Pick<RecordTableProps<Row>, "totalCount" | "error" | "loadMoreError">;
type PageParam = {
    cursor: string | null;
    page: number;
};
/**
 * Loads a list page by page and gives a `RecordTable` everything it needs.
 * Typing never waits for the server. Loaded rows stay while newer ones are on
 * their way, and when a request fails.
 */
export declare const useServerRecordTable: <Row>({ queryKey, queryFn, getRowId, pageSize, searchDebounceMs, enabled, staleTime, search: controlledSearch, initialSearch, onSearchChange, sort: controlledSort, initialSort, onSortChange, filters: controlledFilters, initialFilters, onFiltersChange, }: UseServerRecordTableOptions<Row>) => {
    /** Spread on a `RecordTable`, or pass the whole result to `DataScreen`. */
    tableProps: ServerTableProps<Row>;
    /** The TanStack query, for anything not covered here. */
    query: import("@tanstack/react-query").UseInfiniteQueryResult<InfiniteData<ServerTablePage<Row>, PageParam>, Error>;
    rows: Row[];
    totalCount: number | undefined;
    search: string;
    setSearch: (value: string) => void;
    sort: SortState | null;
    setSort: (change: import("react").SetStateAction<SortState | null>) => void;
    filters: Readonly<Record<string, readonly string[]>>;
    setFilters: (change: import("react").SetStateAction<Readonly<Record<string, readonly string[]>>>) => void;
    isFiltered: boolean;
    /** Clears the search and every filter. The sort stays. */
    resetFilters: () => void;
    /** Loads every loaded page again. */
    refetch: () => Promise<void>;
};
export type ServerRecordTable<Row> = ReturnType<typeof useServerRecordTable<Row>>;
export {};

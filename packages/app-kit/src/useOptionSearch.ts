import type { SelectOption } from "@phouse/ui";
import {
  hashKey,
  useQuery,
  type Query,
  type QueryKey,
} from "@tanstack/react-query";
import { useState } from "react";

export type AsyncOptionRequest = {
  /** Trimmed. Empty when the list has just opened. */
  search: string;
  /** Pass it to `fetch`, so an outdated request stops. */
  signal: AbortSignal;
};

export type OptionSearchOptions = {
  /** Names the records, such as `["sites", tenantId]`. The hook adds the search. */
  queryKey: QueryKey;
  queryFn: (request: AsyncOptionRequest) => Promise<readonly SelectOption[]>;
  /** Wait after the last key before a request. Defaults to 250. */
  searchDebounceMs?: number;
  /** Set false until the request has what it needs. */
  enabled?: boolean;
  /** How long an answer stays fresh. Defaults to your `QueryClient`'s setting. */
  staleTime?: number;
};

/** A stable empty list, so a render without an answer changes nothing. */
const noOptions: readonly SelectOption[] = [];

/**
 * The last answer stays until the next arrives, unless the list itself changed.
 * The last part of a query's key is what it asked for.
 */
export const keepWithinList =
  (list: string) =>
  <Data>(
    previous: Data | undefined,
    previousQuery: Pick<Query, "queryKey"> | undefined,
  ): Data | undefined =>
    previousQuery && hashKey(previousQuery.queryKey.slice(0, -1)) === list
      ? previous
      : undefined;

/** The query behind a list of options that opens and searches. */
export const useOptionSearch = ({
  queryKey,
  queryFn,
  searchDebounceMs = 250,
  enabled = true,
  staleTime,
}: OptionSearchOptions) => {
  const [search, setSearch] = useState("");
  const [isOpen, setOpen] = useState(false);
  const list = hashKey(queryKey);
  const query = useQuery({
    queryKey: [...queryKey, { search }],
    queryFn: ({ signal }) => queryFn({ search, signal }),
    // A form full of closed fields sends nothing.
    enabled: enabled && isOpen,
    staleTime,
    placeholderData: keepWithinList(list),
  });
  return {
    query,
    search,
    /** Changes when the list itself does, such as for another tenant. */
    list,
    options: query.data ?? noOptions,
    setOpen,
    /** What a list with a search field needs to show the query. */
    listProps: {
      onSearchChange: (text: string) => setSearch(text.trim()),
      searchDebounceMs,
      loading: query.isFetching && (query.isPending || query.isPlaceholderData),
      error: query.isPaused
        ? "You are offline."
        : query.error && (query.error.message || "The search did not work."),
      onRetry: () => void query.refetch(),
    },
  };
};

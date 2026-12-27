export type RecordValue = string | number | Date | null | undefined;
export type RecordValueType = "string" | "number" | "date";
export type SortDirection = "asc" | "desc";
export type SortState = { key: string; direction: SortDirection };

/** The part of a column that search and sort need. */
export type QueryColumn<Row> = {
  key: string;
  value: (row: Row) => RecordValue;
  /** How to compare values. Dates accept Date objects or ISO strings. */
  type?: RecordValueType;
  format?: (row: Row) => string;
  searchable?: boolean;
  /** Extra text to search, for details that `render` shows in the cell. */
  searchText?: (row: Row) => string;
};

export type RecordFilter<Row> = {
  key: string;
  label: string;
  options: readonly { value: string; label: string }[];
  value: (row: Row) => string;
};

/** Selected option per filter key. A missing or null entry means "all". */
export type FilterSelection = Readonly<Record<string, string | null>>;

const collator = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

const normalize = (text: string) => text.toLowerCase().trim();

/** Every search word must appear somewhere in the row's searchable columns. */
export const searchRows = <Row>(
  rows: readonly Row[],
  columns: readonly QueryColumn<Row>[],
  query: string,
): Row[] => {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...rows];
  const searchable = columns.filter((column) => column.searchable !== false);
  return rows.filter((row) => {
    const text = normalize(
      searchable
        .flatMap((column) => {
          const value = column.value(row);
          const raw = value instanceof Date ? value.toISOString() : value;
          return [
            raw ?? "",
            column.format?.(row) ?? "",
            column.searchText?.(row) ?? "",
          ];
        })
        .join(" \n "),
    );
    return words.every((word) => text.includes(word));
  });
};

export const filterRows = <Row>(
  rows: readonly Row[],
  filters: readonly RecordFilter<Row>[],
  selection: FilterSelection,
): Row[] =>
  rows.filter((row) =>
    filters.every((filter) => {
      const wanted = selection[filter.key];
      return wanted == null || filter.value(row) === wanted;
    }),
  );

const toComparable = (
  value: RecordValue,
  type: RecordValueType,
): string | number | null => {
  if (value === null || value === undefined || value === "") return null;
  if (type === "string")
    return value instanceof Date ? value.toISOString() : String(value);
  const number =
    type === "date"
      ? (value instanceof Date ? value : new Date(value)).getTime()
      : Number(value);
  return Number.isNaN(number) ? null : number;
};

/** Stable sort. Empty and unreadable values stay last in both directions. */
export const sortRows = <Row>(
  rows: readonly Row[],
  column: QueryColumn<Row>,
  direction: SortDirection,
): Row[] => {
  const sign = direction === "asc" ? 1 : -1;
  return rows
    .map((row) => ({
      row,
      key: toComparable(column.value(row), column.type ?? "string"),
    }))
    .sort((a, b) => {
      if (a.key === null || b.key === null)
        return Number(a.key === null) - Number(b.key === null);
      return typeof a.key === "number" && typeof b.key === "number"
        ? sign * (a.key - b.key)
        : sign * collator.compare(String(a.key), String(b.key));
    })
    .map(({ row }) => row);
};

export const queryRows = <Row>(
  rows: readonly Row[],
  options: {
    columns: readonly QueryColumn<Row>[];
    filters?: readonly RecordFilter<Row>[];
    search?: string;
    selection?: FilterSelection;
    sort?: SortState | null;
  },
): Row[] => {
  const { columns, filters = [], search = "", selection = {}, sort } = options;
  const matches = searchRows(
    filterRows(rows, filters, selection),
    columns,
    search,
  );
  const column = columns.find(({ key }) => key === sort?.key);
  return sort && column ? sortRows(matches, column, sort.direction) : matches;
};

/** A new column starts ascending; the same column flips direction. */
export const toggleSort = (
  current: SortState | null,
  key: string,
): SortState =>
  current?.key === key && current.direction === "asc"
    ? { key, direction: "desc" }
    : { key, direction: "asc" };

/** Ascending, then descending, then no sort at all. */
export const cycleSort = (
  current: SortState | null,
  key: string,
): SortState | null =>
  current?.key === key && current.direction === "desc"
    ? null
    : toggleSort(current, key);

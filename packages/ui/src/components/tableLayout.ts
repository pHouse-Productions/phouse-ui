import {
  cellText,
  getColumnKind,
  getTitleColumn,
  type RecordColumn,
} from "./recordColumn";

/** The narrowest each kind of column gets. Text beyond it is cut off. */
export const columnFloors = {
  title: 200,
  text: 120,
  number: 120,
  money: 136,
  date: 116,
  status: 120,
} as const;

const maxFloors = { text: 160, date: 192, status: 204 } as const;
/** Average width of one character in a cell and in a header. */
const letter = 7.2;
/** A badge's padding, and room for a dot. */
const badgeChrome = 44;
const sortIcon = 20;
const maxHeaderFloor = 168;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.ceil(value)));

const longest = <Row>(column: RecordColumn<Row>, rows: readonly Row[]) =>
  rows.reduce((most, row) => Math.max(most, cellText(column, row).length), 0);

/**
 * The narrowest a column can get before the table scrolls sideways instead. An
 * exact `width` wins, then `minWidth`. A column without either can always show its
 * header and what its kind usually holds.
 */
export const getColumnFloor = <Row>(
  column: RecordColumn<Row>,
  { rows = [], isTitle = false }: { rows?: readonly Row[]; isTitle?: boolean },
): number => {
  if (column.width !== undefined) return column.width;
  if (column.minWidth !== undefined) return column.minWidth;
  const header = Math.min(
    maxHeaderFloor,
    Math.ceil(column.header.length * letter) +
      (column.sortable === false ? 0 : sortIcon),
  );
  const kind = getColumnKind(column);
  const content = (() => {
    switch (kind) {
      case "number":
      case "money":
        return columnFloors[kind];
      case "date":
        return clamp(
          longest(column, rows) * letter,
          columnFloors.date,
          maxFloors.date,
        );
      case "status":
        return clamp(
          badgeChrome + longest(column, rows) * letter,
          columnFloors.status,
          maxFloors.status,
        );
      case "text":
        return isTitle
          ? columnFloors.title
          : clamp(
              48 + (column.flex ?? 1) * 52,
              columnFloors.text,
              maxFloors.text,
            );
    }
  })();
  return Math.max(header, content);
};

export type TableLayout = {
  /** Style values for each column key. Header and rows share them. */
  columns: ReadonlyMap<string, { floor: number; flex: number | null }>;
  /** The table scrolls sideways in anything narrower. */
  minWidth: number;
};

/**
 * Every row gets the same shares and floors, so columns line up without being
 * measured, and no column can be squeezed until its text covers the next one.
 */
export const getTableLayout = <Row>({
  columns,
  rows,
  gap,
  padding,
  cellPadding = 0,
  extras = [],
  indent = 0,
}: {
  columns: readonly RecordColumn<Row>[];
  rows: readonly Row[];
  gap: number;
  /** Left and right padding of a row together. */
  padding: number;
  /** What a theme adds around the text of each cell. */
  cellPadding?: number;
  /** Widths of what is not a column: the select box and the row's actions. */
  extras?: readonly number[];
  /** The deepest indent in front of a title. */
  indent?: number;
}): TableLayout => {
  const title = getTitleColumn(columns);
  const cells = new Map(
    columns.map((column) => [
      column.key,
      {
        floor:
          getColumnFloor(column, { rows, isTitle: column === title }) +
          (column.width === undefined ? cellPadding : 0) +
          (column.width === undefined && column === title ? indent : 0),
        flex: column.width === undefined ? (column.flex ?? 1) : null,
      },
    ]),
  );
  const widths = [...[...cells.values()].map(({ floor }) => floor), ...extras];
  return {
    columns: cells,
    minWidth:
      widths.reduce((sum, width) => sum + width, 0) +
      Math.max(0, widths.length - 1) * gap +
      padding,
  };
};

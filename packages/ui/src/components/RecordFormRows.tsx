import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import Plus from "lucide-react-native/icons/plus";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useRef, type ReactNode } from "react";
import { View } from "react-native";
import type { useFocusChain } from "../keyboard/useFocusChain";
import type { SlotResolver } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { FormControl } from "./RecordFormControl";
import {
  createRow,
  getRows,
  type RecordFormErrors,
  type RecordFormFieldRenderProps,
  type RecordFormMode,
  type RecordFormRowsField,
} from "./recordFormModel";
import { ResponsiveGrid } from "./ResponsiveGrid";
import { Text } from "./Text";

type Row = Readonly<Record<string, unknown>>;

/** Rows of the same fields, which someone adds, removes and puts in order. */
export const RecordFormRows = ({
  field,
  value,
  errors,
  disabled,
  mode,
  renderField,
  onChange,
  onBlur,
  getInputProps,
  slot,
}: {
  field: RecordFormRowsField;
  value: unknown;
  errors: RecordFormErrors;
  disabled: boolean;
  mode: RecordFormMode;
  renderField?: (props: RecordFormFieldRenderProps) => ReactNode;
  onChange: (rows: readonly Row[]) => void;
  onBlur: (path: string) => void;
  getInputProps: ReturnType<typeof useFocusChain<string>>["getInputProps"];
  slot: SlotResolver<"RecordForm">;
}) => {
  const styles = useStyles();
  const {
    name,
    label,
    rowLabel = "Row",
    addLabel = `Add ${rowLabel.toLowerCase()}`,
    minRows = 0,
    maxRows = Infinity,
  } = field;
  const rows = getRows(value);
  // Each row keeps its key as it moves, so its controls keep their own state.
  const nextKey = useRef(0);
  const keys = useRef<number[]>([]);
  while (keys.current.length < rows.length)
    keys.current.push(nextKey.current++);
  keys.current.length = rows.length;

  const move = (from: number, to: number) => {
    const moveIn = <Item,>(items: readonly Item[]) => {
      const next = [...items];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    };
    keys.current = moveIn(keys.current);
    onChange(moveIn(rows));
  };
  const remove = (index: number) => {
    keys.current.splice(index, 1);
    onChange(rows.filter((_row, at) => at !== index));
  };
  const error = errors[name];
  return (
    <View role="group" aria-label={label} style={styles.root}>
      <Text variant="label">
        {label}
        {field.required && <Text tone="danger">{" *"}</Text>}
      </Text>
      {field.helperText && (
        <Text variant="caption" tone="muted">
          {field.helperText}
        </Text>
      )}
      {rows.map((row, index) => {
        const path = `${name}.${index}`;
        const rowName = `${rowLabel} ${index + 1}`;
        return (
          <View
            key={keys.current[index]}
            role="group"
            aria-label={rowName}
            style={slot("row", styles.row)}
            testID={`row-${path}`}
          >
            <View style={styles.rowHeader}>
              <Text variant="caption" tone="muted" style={styles.rowName}>
                {rowName}
              </Text>
              {field.reorderable && (
                <>
                  <IconButton
                    icon={ArrowUp}
                    size="sm"
                    aria-label={`Move ${rowName} up`}
                    onPress={() => move(index, index - 1)}
                    disabled={disabled || index === 0}
                  />
                  <IconButton
                    icon={ArrowDown}
                    size="sm"
                    aria-label={`Move ${rowName} down`}
                    onPress={() => move(index, index + 1)}
                    disabled={disabled || index === rows.length - 1}
                  />
                </>
              )}
              <IconButton
                icon={Trash2}
                size="sm"
                aria-label={`Remove ${rowName}`}
                onPress={() => remove(index)}
                disabled={disabled || rows.length <= minRows}
              />
            </View>
            <ResponsiveGrid
              columns={{ sm: 1, md: Math.min(field.fields.length, 3) }}
              gap="md"
              measure="container"
            >
              {field.fields.map((inner) => {
                const innerPath = `${path}.${inner.name}`;
                const note =
                  typeof inner.note === "function"
                    ? inner.note(row, mode)
                    : inner.note;
                return (
                  <View key={inner.name}>
                    <FormControl
                      field={inner}
                      path={innerPath}
                      draft={row}
                      error={errors[innerPath]}
                      disabled={disabled || inner.disabled === true}
                      renderField={renderField}
                      onChange={(next) =>
                        onChange(
                          rows.map((item, at) =>
                            at === index
                              ? { ...item, [inner.name]: next }
                              : item,
                          ),
                        )
                      }
                      onBlur={() => onBlur(innerPath)}
                      inputProps={getInputProps(innerPath)}
                    />
                    {note && (
                      <Text
                        variant="caption"
                        tone="muted"
                        style={slot("note", styles.note)}
                      >
                        {note}
                      </Text>
                    )}
                  </View>
                );
              })}
            </ResponsiveGrid>
            {errors[path] && (
              <Text variant="caption" tone="danger" role="alert">
                {errors[path]}
              </Text>
            )}
          </View>
        );
      })}
      {error && (
        <Text variant="caption" tone="danger" role="alert">
          {error}
        </Text>
      )}
      <Button
        size="sm"
        variant="outline"
        leftIcon={Plus}
        onPress={() => onChange([...rows, createRow(field, field.newRow)])}
        disabled={disabled || rows.length >= maxRows}
        style={styles.add}
        testID={`add-${name}`}
      >
        {addLabel}
      </Button>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, spacing }) => ({
    root: { alignSelf: "stretch", gap: spacing.sm },
    row: {
      borderTopColor: colors.border,
      borderTopWidth: borders.width,
      gap: spacing.xs,
      paddingBottom: getDensityScale(density).space(spacing.md),
      paddingTop: spacing.xs,
    },
    rowHeader: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
    rowName: { flex: 1 },
    note: { marginTop: spacing.xs },
    add: { alignSelf: "flex-start" },
  }),
);

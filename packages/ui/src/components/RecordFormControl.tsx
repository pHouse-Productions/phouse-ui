import type { ReactNode } from "react";
import { View } from "react-native";
import type { useFocusChain } from "../keyboard/useFocusChain";
import { createThemedStyles } from "../theme/ThemeProvider";
import { Button } from "./Button";
import { Combobox } from "./Combobox";
import { DateField } from "./DateField";
import { Input, TextArea } from "./Input";
import type {
  RecordFormDraft,
  RecordFormField,
  RecordFormFieldRenderProps,
} from "./recordFormModel";
import { Select } from "./Select";
import { Switch } from "./Switch";
import { Text } from "./Text";
import { TimeField } from "./TimeField";

/** The control for one field, whatever its kind. Rows have their own component. */
export const FormControl = <
  Name extends string,
  TValues extends Readonly<Record<string, unknown>>,
>({
  field,
  draft,
  error,
  disabled,
  renderField,
  onChange,
  onBlur,
  inputProps,
  path = field.name,
}: {
  field: Exclude<RecordFormField<Name>, { kind: "rows" }>;
  draft: RecordFormDraft<TValues>;
  error: string | undefined;
  disabled: boolean;
  renderField?: (props: RecordFormFieldRenderProps<Name, TValues>) => ReactNode;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  /** Focus order and return key, for the text controls. */
  inputProps: ReturnType<ReturnType<typeof useFocusChain>["getInputProps"]>;
  /** Tells the same field in several rows apart. */
  path?: string;
}) => {
  const styles = useStyles();
  const value = draft[field.name];
  if (field.kind === "custom") {
    const renderer = field.renderField ?? renderField;
    return renderer
      ? renderer({ field, value, onChange, onBlur, error, disabled, draft })
      : null;
  }
  const text = typeof value === "string" ? value : "";
  const shared = {
    label: field.label,
    helperText: field.helperText,
    required: field.required,
    error,
    disabled,
  };
  const testID = `field-${path}`;
  if (field.kind === "money")
    return (
      <Input
        {...shared}
        {...inputProps}
        value={text}
        onChangeText={onChange}
        onBlur={onBlur}
        placeholder={field.placeholder ?? "0.00"}
        tabular
        inputMode="decimal"
        autoComplete="off"
        leftSlot={
          <Text tone="subtle" style={styles.prefix}>
            {field.prefix ?? "$"}
          </Text>
        }
        testID={testID}
      />
    );
  switch (field.type) {
    case "switch":
      return (
        <Switch
          label={field.label}
          description={field.helperText}
          value={value === true}
          onValueChange={onChange}
          disabled={disabled}
          testID={testID}
        />
      );
    case "select": {
      const { optionsError, onRetryOptions } = field;
      // Choices from before stay usable while newer ones load.
      const isWaiting = field.loading === true && field.options.length === 0;
      return (
        <View style={styles.select}>
          <Select
            {...shared}
            // Without choices, why there are none matters more than "Choose site".
            error={
              (field.options.length === 0 && optionsError) ||
              error ||
              optionsError ||
              undefined
            }
            disabled={disabled || isWaiting}
            options={field.options}
            value={text === "" ? null : text}
            onValueChange={onChange}
            onClose={onBlur}
            placeholder={isWaiting ? "Loading…" : field.placeholder}
            searchable={field.searchable}
            testID={testID}
          />
          {optionsError && onRetryOptions && (
            <Button
              size="sm"
              variant="outline"
              aria-label={`Load ${field.label.toLowerCase()} again`}
              onPress={() => onRetryOptions()}
              loading={field.loading}
              style={styles.retry}
              testID={`retry-${path}`}
            >
              Try again
            </Button>
          )}
        </View>
      );
    }
    case "combobox":
      return (
        <Combobox
          label={field.label}
          helperText={field.helperText}
          required={field.required}
          disabled={disabled}
          fieldError={error}
          value={text === "" ? null : text}
          onValueChange={(next) => onChange(next ?? "")}
          onOpenChange={(open) => {
            if (!open) onBlur();
          }}
          options={field.options}
          searchFn={field.searchFn}
          selectedOptions={field.selectedOptions}
          loading={field.loading}
          error={field.optionsError}
          onRetry={field.onRetryOptions}
          placeholder={field.placeholder}
          emptyText={field.emptyText}
          clearable={!field.required}
          testID={testID}
        />
      );
    case "date":
      return (
        <DateField
          {...shared}
          value={text === "" ? null : text}
          onValueChange={(next) => onChange(next ?? "")}
          onClose={onBlur}
          placeholder={field.placeholder}
          min={field.min}
          max={field.max}
          today={field.today}
          stepper={field.stepper}
          clearable={!field.required}
          testID={testID}
        />
      );
    case "time":
      return (
        <TimeField
          {...shared}
          value={text === "" ? null : text}
          onValueChange={(next) => onChange(next ?? "")}
          onClose={onBlur}
          placeholder={field.placeholder}
          min={field.min}
          max={field.max}
          stepMinutes={field.stepMinutes}
          clearable={!field.required}
          testID={testID}
        />
      );
    case "textarea":
    case "markdown":
      return (
        <TextArea
          {...shared}
          {...(field.type === "markdown" && {
            autoGrow: true,
            // Pass "" to show nothing.
            helperText:
              (field.helperText ?? "Markdown works here.") || undefined,
          })}
          {...inputProps}
          value={text}
          onChangeText={onChange}
          onBlur={onBlur}
          placeholder={field.placeholder}
          rows={field.rows}
          testID={testID}
        />
      );
    // `RecordForm` has given every field a type by now.
    case undefined:
    case "text":
    case "email":
    case "number":
      return (
        <Input
          {...shared}
          {...inputProps}
          value={text}
          onChangeText={onChange}
          onBlur={onBlur}
          placeholder={field.placeholder}
          tabular={field.type === "number"}
          inputMode={
            field.type === "number"
              ? "decimal"
              : field.type === "email"
                ? "email"
                : "text"
          }
          autoCapitalize={field.type === "email" ? "none" : "sentences"}
          autoComplete={field.type === "email" ? "email" : "off"}
          leftSlot={
            field.type === "number" && field.prefix ? (
              <Text tone="subtle" style={styles.prefix}>
                {field.prefix}
              </Text>
            ) : undefined
          }
          testID={testID}
        />
      );
  }
};

const useStyles = createThemedStyles(({ spacing }) => ({
  prefix: { fontSize: 14 },
  select: { gap: spacing.xs },
  retry: { alignSelf: "flex-start" },
}));

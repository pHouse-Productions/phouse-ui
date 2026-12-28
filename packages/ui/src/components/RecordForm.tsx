import { useEffect, useRef, type ReactNode, type Ref } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import {
  useAiFormFill,
  type UseAiFormFillOptions,
} from "../hooks/useAiFormFill";
import {
  useRecordForm,
  type RecordFormState,
  type UseRecordFormOptions,
} from "../hooks/useRecordForm";
import { keyboardScrollProps } from "../keyboard/keyboard";
import { KeyboardToolbar } from "../keyboard/KeyboardToolbar";
import { useFocusChain } from "../keyboard/useFocusChain";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { AiFillBar, type AiFillBarOptions } from "./AiFillBar";
import { describeDraftValue, type AiProposal } from "./aiFillModel";
import { Badge } from "./Badge";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { DateField } from "./DateField";
import { Input, TextArea } from "./Input";
import { ActionRow } from "./overlayParts";
import type {
  RecordFormDraft,
  RecordFormField,
  RecordFormFieldRenderProps,
  RecordFormInput,
  RecordFormSchema,
} from "./recordFormModel";
import { ResponsiveGrid, type GridColumns } from "./ResponsiveGrid";
import { Select } from "./Select";
import { Switch } from "./Switch";
import { Text } from "./Text";
import { TimeField } from "./TimeField";

export type RecordFormProps<
  Schema extends RecordFormSchema,
  TValues extends Readonly<Record<string, unknown>> = Record<string, unknown>,
> = Omit<UseRecordFormOptions<Schema>, "onInvalid" | "onSubmit"> &
  (
    | {
        onSubmit: UseRecordFormOptions<Schema>["onSubmit"];
        form?: undefined;
      }
    | {
        /**
         * Drives the form from outside, such as with `useOperationForm` in
         * app-kit. It brings its own `onSubmit`.
         */
        form: RecordFormState<Schema, TValues>;
        onSubmit?: undefined;
      }
  ) &
  SlotProps<"RecordForm"> & {
    onCancel?: () => void;
    submitLabel?: string;
    cancelLabel?: string;
    /**
     * Turns pasted text into suggested values, and shows an `AiFillBar`. Saving
     * waits until a person accepts or undoes every suggestion in `review` mode.
     */
    onAiFill?: UseAiFormFillOptions<string>["onAiFill"];
    /** Wording, samples, mode, notices extras and file picker of the `AiFillBar`. */
    aiFill?: Omit<AiFillBarOptions, "disabled"> &
      Pick<UseAiFormFillOptions<string>, "mode" | "mapValue">;
    /** Fallback renderer for fields with `kind: "custom"`. */
    renderField?: (
      props: RecordFormFieldRenderProps<
        keyof RecordFormInput<Schema> & string,
        TValues
      >,
    ) => ReactNode;
    /** Optional responsive column layout. Fields with `fullWidth` span all columns. */
    columns?: GridColumns;
    /** Ref forwarded to the ScrollView when scrollable mode is enabled. */
    scrollRef?: Ref<ScrollViewInstance>;
    /** Enables a scrollable form wrapper and lets embedded pads disable scrolling. */
    scrollEnabled?: boolean;
    /** Extra content rendered in the footer alongside the submit/cancel actions. */
    footerSlot?: ReactNode;
    /** Set false to leave out the iOS bar with Previous, Next and Done. */
    keyboardToolbar?: boolean;
    /** Turns off saving and says why, such as "Files are still uploading." */
    waitingFor?: string;
    /** More controls above the buttons, such as a `FileField`. */
    children?: ReactNode;
  };

/** A form driven from outside submits by itself. */
const noSubmit = () => undefined;

/** Fields someone types in. Pickers, switches and custom fields skip the text chain. */
const isTextField = <Name extends string>(field: RecordFormField<Name>) =>
  field.kind !== "custom" &&
  !["select", "switch", "date", "time"].includes(field.type);

const hasPreviousValue = (value: unknown): boolean =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  !(Array.isArray(value) && value.length === 0);

export const RecordForm = <
  Schema extends RecordFormSchema,
  TValues extends Readonly<Record<string, unknown>> = Record<string, unknown>,
>({
  onCancel,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  onAiFill,
  aiFill,
  renderField,
  columns,
  scrollRef,
  scrollEnabled,
  footerSlot,
  keyboardToolbar = true,
  waitingFor,
  children,
  form: givenForm,
  onSubmit = noSubmit,
  styles: slotStyles,
  style,
  ...options
}: RecordFormProps<Schema, TValues>) => {
  type Name = keyof RecordFormInput<Schema> & string;
  const styles = useStyles();
  const slot = useSlots("RecordForm", slotStyles);
  const { isWide, touch } = useResponsive();
  const { density, spacing } = useTheme();
  const gap = getDensityScale(density).space(spacing.lg);
  const ownForm = useRecordForm<Schema, TValues>({ ...options, onSubmit });
  const form = givenForm ?? ownForm;
  const { mode: aiFillMode, mapValue, ...aiFillBarProps } = aiFill ?? {};
  const ai = useAiFormFill<Name, RecordFormDraft<TValues>>({
    fields: options.fields,
    values: form.draft,
    onChange: form.setValue,
    onAiFill,
    mapValue,
    mode: aiFillMode,
  });
  const prevResetCount = useRef(form.resetCount);
  useEffect(() => {
    if (form.resetCount === prevResetCount.current) return;
    prevResetCount.current = form.resetCount;
    ai.reset();
  }, [form.resetCount]);
  // A suggestion nobody has checked must never be saved.
  const needsReview = ai.pendingCount > 0;
  const submit = () => {
    if (needsReview || ai.isFilling || waitingFor) return;
    void form.handleSubmit({ onInvalid: (name) => chain.focus(name) });
  };
  const chain = useFocusChain({
    fields: options.fields.map((field) => ({
      name: field.name,
      disabled: field.disabled,
      multiline: field.kind !== "custom" && field.type === "textarea",
      isText: isTextField(field),
    })),
    onDone: submit,
    // With a real keyboard, Enter submits a form and Tab moves on.
    moveOnReturn: touch,
  });

  const renderFormField = (field: RecordFormField<Name>) => {
    const proposal = ai.proposals[field.name];
    return (
      <View
        key={field.name}
        testID={`field-wrapper-${field.name}`}
        style={slot(
          [
            "field",
            field.fullWidth === true && "fieldFullWidth",
            proposal !== undefined && "fieldSuggested",
          ],
          [
            styles.field,
            field.fullWidth && styles.fieldFullWidth,
            proposal && styles.fieldSuggested,
          ],
        )}
      >
        <FormControl
          field={field}
          draft={form.draft}
          error={form.errors[field.name]}
          disabled={form.isSubmitting || field.disabled === true}
          renderField={renderField}
          onChange={(value) => {
            // Typing over a suggestion makes it the person's own value.
            ai.markUserEdited(field.name);
            ai.acceptField(field.name);
            form.setValue(field.name, value);
          }}
          onBlur={() => form.blurField(field.name)}
          inputProps={chain.getInputProps(field.name)}
        />
        <Collapsible
          open={proposal !== undefined}
          gap={proposal ? spacing.sm : 0}
          unmountOnCollapse
        >
          {proposal && (
            <SuggestionRow
              field={field}
              proposal={proposal}
              slot={slot}
              onAccept={() => ai.acceptField(field.name)}
              onUndo={() => ai.undoField(field.name)}
            />
          )}
        </Collapsible>
      </View>
    );
  };

  const renderFields = () => {
    if (!columns) return options.fields.map(renderFormField);
    const runs: (
      | { full: true; field: RecordFormField<Name> }
      | { full: false; fields: RecordFormField<Name>[] }
    )[] = [];
    for (const field of options.fields) {
      const prev = runs.at(-1);
      if (field.fullWidth) runs.push({ full: true, field });
      else if (prev && !prev.full) prev.fields.push(field);
      else runs.push({ full: false, fields: [field] });
    }
    return runs.map((run, index) =>
      run.full ? (
        renderFormField(run.field)
      ) : (
        <ResponsiveGrid
          key={`grid-${index}`}
          columns={columns}
          measure="container"
        >
          {run.fields.map(renderFormField)}
        </ResponsiveGrid>
      ),
    );
  };

  const actions = (
    <ActionRow
      style={slot(
        "actions",
        footerSlot && isWide ? styles.actionsTrailing : undefined,
      )}
    >
      {onCancel && (
        <Button
          variant="outline"
          onPress={() => onCancel()}
          disabled={form.isSubmitting}
        >
          {cancelLabel}
        </Button>
      )}
      <Button
        onPress={submit}
        loading={form.isSubmitting}
        disabled={needsReview || ai.isFilling || Boolean(waitingFor)}
        testID="form-submit"
      >
        {submitLabel}
      </Button>
    </ActionRow>
  );

  const body = (
    <>
      {onAiFill && (
        <AiFillBar {...aiFillBarProps} fill={ai} disabled={form.isSubmitting} />
      )}
      {renderFields()}
      {children}
      {keyboardToolbar && <KeyboardToolbar {...chain.getToolbarProps()} />}
      <Collapsible open={Boolean(form.submitError)} gap={gap} unmountOnCollapse>
        {form.submitError && <Banner tone="danger" title={form.submitError} />}
      </Collapsible>
      <Collapsible open={needsReview} gap={gap} unmountOnCollapse>
        {needsReview && (
          <Text variant="label" tone="muted" role="status">
            Accept or undo each suggestion to save.
          </Text>
        )}
      </Collapsible>
      <Collapsible open={Boolean(waitingFor)} gap={gap} unmountOnCollapse>
        {waitingFor && (
          <Text variant="label" tone="muted" role="status">
            {waitingFor}
          </Text>
        )}
      </Collapsible>
      {footerSlot ? (
        <View
          style={slot(
            "footer",
            isWide ? styles.footerWide : styles.footerNarrow,
          )}
          testID="form-footer-slot"
        >
          <View style={styles.footerSlot}>{footerSlot}</View>
          {actions}
        </View>
      ) : (
        actions
      )}
    </>
  );

  if (scrollRef !== undefined || scrollEnabled !== undefined) {
    return (
      <View role="form" style={slot("root", styles.scrollRoot, style)}>
        <ScrollView
          {...keyboardScrollProps}
          ref={scrollRef}
          scrollEnabled={scrollEnabled ?? true}
          style={styles.scrollBody}
          contentContainerStyle={styles.form}
        >
          {body}
        </ScrollView>
      </View>
    );
  }

  return (
    <View role="form" style={slot("root", styles.form, style)}>
      {body}
    </View>
  );
};

const SuggestionRow = <Name extends string>({
  field,
  proposal: { previousValue, confidence, reason },
  slot,
  onAccept,
  onUndo,
}: {
  field: RecordFormField<Name>;
  proposal: AiProposal<unknown>;
  slot: SlotResolver<"RecordForm">;
  onAccept: () => void;
  onUndo: () => void;
}) => {
  const styles = useStyles();
  const prevText = hasPreviousValue(previousValue)
    ? describeDraftValue(field, previousValue)
    : "";
  const details = [
    prevText !== "" && `Was ${prevText}`,
    reason,
    confidence !== undefined && `${Math.round(confidence * 100)}% sure`,
  ].filter(Boolean);
  return (
    <View
      style={slot("suggestion", styles.suggestion)}
      testID={`suggestion-${field.name}`}
    >
      <View style={styles.suggestionText}>
        <Badge
          size="sm"
          tone="accent"
          styles={{ root: styles.suggestionBadge }}
        >
          AI suggested
        </Badge>
        {details.length > 0 && (
          <Text variant="caption" tone="muted" style={styles.suggestionDetail}>
            {details.join(" · ")}
          </Text>
        )}
      </View>
      <View style={styles.suggestionActions}>
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Undo ${field.label}`}
          onPress={onUndo}
          testID={`undo-${field.name}`}
        >
          Undo
        </Button>
        <Button
          size="sm"
          variant="outline"
          aria-label={`Accept ${field.label}`}
          onPress={onAccept}
          testID={`accept-${field.name}`}
        >
          Accept
        </Button>
      </View>
    </View>
  );
};

const FormControl = <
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
}: {
  field: RecordFormField<Name>;
  draft: RecordFormDraft<TValues>;
  error: string | undefined;
  disabled: boolean;
  renderField?: (props: RecordFormFieldRenderProps<Name, TValues>) => ReactNode;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  /** Focus order and return key, for the text controls. */
  inputProps: ReturnType<ReturnType<typeof useFocusChain>["getInputProps"]>;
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
  const testID = `field-${field.name}`;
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
    case "select":
      return (
        <Select
          {...shared}
          options={field.options}
          value={text === "" ? null : text}
          onValueChange={onChange}
          onClose={onBlur}
          placeholder={field.placeholder}
          searchable={field.searchable}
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
      return (
        <TextArea
          {...shared}
          {...inputProps}
          value={text}
          onChangeText={onChange}
          onBlur={onBlur}
          placeholder={field.placeholder}
          rows={field.rows}
          testID={testID}
        />
      );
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

const useStyles = createThemedStyles(({ colors, density, radii, spacing }) => ({
  scrollRoot: { alignSelf: "stretch", flex: 1, minHeight: 0 },
  scrollBody: { flex: 1, minHeight: 0 },
  form: {
    alignSelf: "stretch",
    gap: getDensityScale(density).space(spacing.lg),
  },
  field: { alignSelf: "stretch" },
  fieldFullWidth: { alignSelf: "stretch", width: "100%" },
  fieldSuggested: {
    backgroundColor: colors.accentSoft,
    borderLeftColor: colors.accent,
    borderLeftWidth: 3,
    borderRadius: radii.sm,
    gap: spacing.sm,
    padding: spacing.md,
  },
  suggestion: {
    alignItems: "center",
    columnGap: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.xs,
  },
  suggestionText: {
    alignItems: "center",
    columnGap: spacing.sm,
    flexDirection: "row",
    flexGrow: 1,
    flexShrink: 1,
    flexWrap: "wrap",
    rowGap: spacing.xs,
  },
  // The field around it already has the badge's own tint.
  suggestionBadge: { backgroundColor: colors.surface },
  suggestionDetail: { flexShrink: 1 },
  suggestionActions: { flexDirection: "row", gap: spacing.xs },
  footerWide: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between",
  },
  footerNarrow: { alignSelf: "stretch", gap: spacing.md },
  footerSlot: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
  actionsTrailing: { marginLeft: "auto" },
  prefix: { fontSize: 14 },
}));

import type { ReactNode } from "react";
import { View } from "react-native";
import {
  useAiFormFill,
  type UseAiFormFillOptions,
} from "../hooks/useAiFormFill";
import {
  useRecordForm,
  type RecordFormState,
  type UseRecordFormOptions,
} from "../hooks/useRecordForm";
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
  RecordFormSchema,
} from "./recordFormModel";
import { Select } from "./Select";
import { Switch } from "./Switch";
import { Text } from "./Text";
import { TimeField } from "./TimeField";

export type RecordFormProps<Schema extends RecordFormSchema> = Omit<
  UseRecordFormOptions<Schema>,
  "onInvalid" | "onSubmit"
> &
  (
    | { onSubmit: UseRecordFormOptions<Schema>["onSubmit"]; form?: undefined }
    | {
        /**
         * Drives the form from outside, such as with `useOperationForm` in
         * app-kit. It brings its own `onSubmit`.
         */
        form: RecordFormState<Schema>;
        onSubmit?: undefined;
      }
  ) &
  SlotProps<"RecordForm"> & {
    onCancel?: () => void;
    submitLabel?: string;
    cancelLabel?: string;
    /**
     * Turns pasted text into suggested values, and shows an `AiFillBar`. Saving
     * waits until a person accepts or undoes every suggestion.
     */
    onAiFill?: UseAiFormFillOptions<string>["onAiFill"];
    /** Wording, samples and the file picker of the `AiFillBar`. */
    aiFill?: Omit<AiFillBarOptions, "disabled">;
    /** Set false to leave out the iOS bar with Previous, Next and Done. */
    keyboardToolbar?: boolean;
    /** Turns off saving and says why, such as "Files are still uploading." */
    waitingFor?: string;
    /** More controls above the buttons, such as a `FileField`. */
    children?: ReactNode;
  };

/** A form driven from outside submits by itself. */
const noSubmit = () => undefined;

/** Fields someone types in. The others open a picker or flip a switch. */
const isTextType = (type: RecordFormField["type"]) =>
  !["select", "switch", "date", "time"].includes(type);

export const RecordForm = <Schema extends RecordFormSchema>({
  onCancel,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  onAiFill,
  aiFill,
  keyboardToolbar = true,
  waitingFor,
  children,
  form: givenForm,
  onSubmit = noSubmit,
  styles: slotStyles,
  style,
  ...options
}: RecordFormProps<Schema>) => {
  const styles = useStyles();
  const slot = useSlots("RecordForm", slotStyles);
  const { touch } = useResponsive();
  const { density, spacing } = useTheme();
  const gap = getDensityScale(density).space(spacing.lg);
  const ownForm = useRecordForm({ ...options, onSubmit });
  const form = givenForm ?? ownForm;
  const ai = useAiFormFill({
    fields: options.fields,
    values: form.draft,
    onChange: form.setValue,
    onAiFill,
  });
  // A suggestion nobody has checked must never be saved.
  const needsReview = ai.pendingCount > 0;
  const submit = () => {
    if (needsReview || ai.isFilling || waitingFor) return;
    void form.handleSubmit({ onInvalid: (name) => chain.focus(name) });
  };
  const chain = useFocusChain({
    fields: options.fields.map(({ name, type, disabled }) => ({
      name,
      disabled,
      multiline: type === "textarea",
      isText: isTextType(type),
    })),
    onDone: submit,
    // With a real keyboard, Enter submits a form and Tab moves on.
    moveOnReturn: touch,
  });

  return (
    <View role="form" style={slot("root", styles.form, style)}>
      {onAiFill && (
        <AiFillBar {...aiFill} fill={ai} disabled={form.isSubmitting} />
      )}
      {options.fields.map((field) => {
        const proposal = ai.proposals[field.name];
        return (
          <View
            key={field.name}
            style={slot(
              ["field", proposal !== undefined && "fieldSuggested"],
              [styles.field, proposal && styles.fieldSuggested],
            )}
          >
            <FormControl
              field={field}
              draft={form.draft}
              error={form.errors[field.name]}
              disabled={form.isSubmitting || field.disabled === true}
              onChange={(value) => {
                // Typing over a suggestion makes it the person's own value.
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
      })}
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
      <ActionRow style={slot("actions")}>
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
    </View>
  );
};

const SuggestionRow = ({
  field,
  proposal: { previousValue, confidence, reason },
  slot,
  onAccept,
  onUndo,
}: {
  field: RecordFormField;
  proposal: AiProposal;
  slot: SlotResolver<"RecordForm">;
  onAccept: () => void;
  onUndo: () => void;
}) => {
  const styles = useStyles();
  const details = [
    previousValue !== "" && `Was ${describeDraftValue(field, previousValue)}`,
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

const FormControl = ({
  field,
  draft,
  error,
  disabled,
  onChange,
  onBlur,
  inputProps,
}: {
  field: RecordFormField;
  draft: RecordFormDraft;
  error: string | undefined;
  disabled: boolean;
  onChange: (value: string | boolean) => void;
  onBlur: () => void;
  /** Focus order and return key, for the text controls. */
  inputProps: ReturnType<ReturnType<typeof useFocusChain>["getInputProps"]>;
}) => {
  const styles = useStyles();
  const value = draft[field.name];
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
  form: {
    alignSelf: "stretch",
    gap: getDensityScale(density).space(spacing.lg),
  },
  field: { alignSelf: "stretch" },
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
  prefix: { fontSize: 14 },
}));

import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {
  Pressable,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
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
import { KeyboardStickyFooter } from "../keyboard/KeyboardStickyFooter";
import { useFocusChain } from "../keyboard/useFocusChain";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { AiFillBar, type AiFillBarOptions } from "./AiFillBar";
import { describeDraftValue, type AiProposal } from "./aiFillModel";
import { Badge } from "./Badge";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Chevron } from "./Chevron";
import { Collapsible } from "./Collapsible";
import { getClearedNames } from "./fieldOrder";
import { ActionRow } from "./overlayParts";
import { FormControl } from "./RecordFormControl";
import { RecordFormRows } from "./RecordFormRows";
import {
  applyFormMode,
  areValuesEqual,
  getRows,
  isFieldVisible,
  resolveFields,
  validateDraft,
  type RecordFormDraft,
  type RecordFormField,
  type RecordFormFieldRenderProps,
  type RecordFormInput,
  type RecordFormSchema,
} from "./recordFormModel";
import { ResponsiveGrid, type GridColumns } from "./ResponsiveGrid";
import { Text } from "./Text";

/** The parts of a form, to place yourself. */
export type RecordFormLayout = {
  /** The fields. Put them where they scroll. */
  body: ReactNode;
  /** Messages about saving, `footerSlot` and the buttons. */
  footer: ReactNode;
  isDirty: boolean;
  isSubmitting: boolean;
  /** The record was saved, but a step after it failed. Saving again retries that step. */
  afterSavePending?: boolean;
};

/** One visual group of fields inside `RecordForm`. */
export type RecordFormSection<
  Name extends string = string,
  TValues = Readonly<Record<string, unknown>>,
> = {
  /** Optional heading shown above the section's fields. */
  title?: string;
  /** Field names (referencing `fields`) or inline `RecordFormField` definitions. */
  fields: readonly (Name | RecordFormField<Name, TValues>)[];
  /**
   * Makes this section collapsible behind a toggle header.
   * `true` starts closed; `false` starts open; omit for a static section.
   */
  collapsed?: boolean;
};

type RecordFormFieldsProp<Name extends string, TValues> =
  | {
      fields: readonly RecordFormField<Name>[];
      /** Optional titled and/or collapsible groups. Refer to `fields` by name or inline them. */
      sections?: readonly RecordFormSection<Name, TValues>[];
    }
  | {
      fields?: readonly RecordFormField<Name>[];
      /** Titled and/or collapsible field groups. */
      sections: readonly RecordFormSection<Name, TValues>[];
    };

export type RecordFormProps<
  Schema extends RecordFormSchema,
  TValues extends Readonly<Record<string, unknown>> = Record<string, unknown>,
> = Omit<UseRecordFormOptions<Schema>, "onInvalid" | "onSubmit" | "fields"> &
  RecordFormFieldsProp<keyof RecordFormInput<Schema> & string, TValues> &
  (
    | {
        onSubmit: UseRecordFormOptions<Schema>["onSubmit"];
        form?: undefined;
      }
    | {
        /**
         * Drives the form from outside, such as with `useOperationForm` in
         * app-kit. It brings its own `onSubmit` and `formatError`.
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
    /**
     * Keeps the buttons in view below the fields, which scroll. The form then fills
     * its parent, which needs a height.
     */
    pinnedFooter?: boolean;
    /**
     * Places the fields and the footer yourself, such as in a `Drawer` or `Dialog`
     * with `footerDock={footer}`.
     */
    renderLayout?: (layout: RecordFormLayout) => ReactNode;
    /** Passed on to `renderLayout`, for a form that saves in two steps. */
    afterSavePending?: boolean;
    /**
     * Runs with true once there are unsaved changes, and with false when they are
     * saved, undone or gone with the form.
     */
    onDirtyChange?: (dirty: boolean) => void;
    /** Set false to leave out the iOS bar with Previous, Next and Done. */
    keyboardToolbar?: boolean;
    /** Turns off saving and says why, such as "Files are still uploading." */
    waitingFor?: string;
    /** More controls above the buttons, such as a `FileField`. */
    children?: ReactNode;
  };

/** A form driven from outside submits by itself. */
const noSubmit = () => undefined;

/** Return starts a new line in these. */
const isMultiline = (field: RecordFormField) =>
  field.kind === undefined &&
  (field.type === "textarea" || field.type === "markdown");

/** Fields someone types in. Pickers, switches and custom fields skip the text chain. */
const isTextField = (field: RecordFormField) =>
  field.kind === "money" ||
  isMultiline(field) ||
  (field.kind === undefined &&
    (field.type === "text" ||
      field.type === "email" ||
      field.type === "number"));

/** One stop for the keyboard. A row's field is known by its path. */
const toChainField = (field: RecordFormField, name: string) => ({
  name,
  disabled: field.disabled,
  multiline: isMultiline(field),
  isText: isTextField(field),
});

const hasPreviousValue = (value: unknown): boolean =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  !(Array.isArray(value) && value.length === 0);

const collectFields = <Name extends string>(
  givenFields: readonly RecordFormField<Name>[] | undefined,
  sections: readonly RecordFormSection<Name, any>[] | undefined,
): readonly RecordFormField<Name>[] => {
  if (!sections) return givenFields ?? [];
  const byName = new Map<string, RecordFormField<Name>>();
  for (const field of givenFields ?? []) byName.set(field.name, field);
  const ordered: RecordFormField<Name>[] = [];
  const seen = new Set<string>();
  const push = (field: RecordFormField<Name>) => {
    if (seen.has(field.name)) return;
    seen.add(field.name);
    ordered.push(field);
  };
  for (const section of sections) {
    for (const item of section.fields) {
      if (typeof item === "string") {
        const found = byName.get(item);
        if (found) push(found);
      } else {
        byName.set(item.name, item);
        push(item);
      }
    }
  }
  for (const field of givenFields ?? []) push(field);
  return ordered;
};

const initialSectionOpenMap = (
  sections: readonly RecordFormSection<any, any>[] | undefined,
): Readonly<Record<number, boolean>> => {
  if (!sections) return {};
  const map: Record<number, boolean> = {};
  sections.forEach((section, index) => {
    if (section.collapsed !== undefined) map[index] = !section.collapsed;
  });
  return map;
};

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
  pinnedFooter = false,
  renderLayout,
  afterSavePending = false,
  onDirtyChange,
  keyboardToolbar = true,
  waitingFor,
  children,
  form: givenForm,
  onSubmit = noSubmit,
  styles: slotStyles,
  style,
  fields: givenFields,
  sections,
  ...options
}: RecordFormProps<Schema, TValues>) => {
  type Name = keyof RecordFormInput<Schema> & string;
  const styles = useStyles();
  const slot = useSlots("RecordForm", slotStyles);
  const { isWide, touch } = useResponsive();
  const { density, spacing } = useTheme();
  const gap = getDensityScale(density).space(spacing.lg);
  const flatFields = collectFields<Name>(givenFields, sections);
  const ownForm = useRecordForm<Schema, TValues>({
    ...options,
    fields: flatFields,
    onSubmit,
  });
  const form = givenForm ?? ownForm;
  // A form driven from outside does not know about `extraDirty` given here.
  const isDirty = form.isDirty || Boolean(options.extraDirty);
  const reportDirty = useEffectEvent((dirty: boolean) =>
    onDirtyChange?.(dirty),
  );
  useEffect(() => {
    if (!isDirty) return;
    reportDirty(true);
    return () => reportDirty(false);
  }, [isDirty]);
  const { mode: aiFillMode, mapValue, ...aiFillBarProps } = aiFill ?? {};
  const mode = options.mode ?? form.mode ?? "create";
  const fields = applyFormMode(resolveFields(options.schema, flatFields), mode);
  const fieldByName = new Map(fields.map((field) => [field.name, field]));
  const visibleFields = fields.filter((field) =>
    isFieldVisible(field, form.draft),
  );
  const [openSections, setOpenSections] = useState<
    Readonly<Record<number, boolean>>
  >(() => initialSectionOpenMap(sections));
  const ai = useAiFormFill<Name, RecordFormDraft<TValues>>({
    fields,
    values: form.draft,
    onChange: form.setValue,
    onAiFill,
    mapValue,
    mode: aiFillMode,
    defaultValues: form.seededValues,
  });
  // Nobody can accept a suggestion on a field that another answer took away.
  const lostSuggestion = fields.find(
    ({ name }) =>
      ai.proposals[name] !== undefined &&
      !visibleFields.some((field) => field.name === name),
  )?.name;
  useEffect(() => {
    if (lostSuggestion !== undefined) ai.undoField(lostSuggestion);
  }, [lostSuggestion]);
  const prevResetCount = useRef(form.resetCount);
  useEffect(() => {
    if (form.resetCount === prevResetCount.current) return;
    prevResetCount.current = form.resetCount;
    ai.reset();
    setOpenSections(initialSectionOpenMap(sections));
  }, [form.resetCount]);
  // A suggestion nobody has checked must never be saved.
  const needsReview = ai.pendingCount > 0;
  const openSectionsWithErrors = (firstInvalidName: string) => {
    if (!sections) return;
    const check = validateDraft(options.schema, fields, form.draft);
    const invalidRoots = new Set<string>([firstInvalidName]);
    if (!check.success) {
      for (const path of Object.keys(check.errors)) {
        const rootName = path.split(".")[0];
        if (rootName) invalidRoots.add(rootName);
      }
    }
    setOpenSections((current) => {
      let changed = false;
      const next: Record<number, boolean> = { ...current };
      sections.forEach((section, index) => {
        if (section.collapsed === undefined) return;
        const hasInvalid = section.fields.some((item) =>
          invalidRoots.has(typeof item === "string" ? item : item.name),
        );
        if (hasInvalid && !next[index]) {
          next[index] = true;
          changed = true;
        }
      });
      return changed ? next : current;
    });
  };
  const submit = () => {
    if (needsReview || ai.isFilling || waitingFor) return;
    void form.handleSubmit({
      onInvalid: (name, path) => {
        openSectionsWithErrors(name);
        chain.focus(path ?? name);
      },
    });
  };
  const chain = useFocusChain<string>({
    fields: visibleFields.flatMap((field) =>
      field.kind === "rows"
        ? getRows(form.draft[field.name]).flatMap((_row, index) =>
            field.fields.map((inner) => ({
              ...toChainField(inner, `${field.name}.${index}.${inner.name}`),
              disabled: field.disabled || inner.disabled,
            })),
          )
        : [toChainField(field, field.name)],
    ),
    onDone: submit,
    // With a real keyboard, Enter submits a form and Tab moves on.
    moveOnReturn: touch,
  });
  const change = (name: Name, value: unknown) => {
    if (!areValuesEqual(form.draft[name], value))
      // The form clears these, so what was in them no longer counts.
      for (const dependent of getClearedNames(fields, name) as Name[]) {
        ai.acceptField(dependent);
        ai.unmarkUserEdited(dependent);
      }
    // Typing over a suggestion makes it the person's own value.
    ai.markUserEdited(name);
    ai.acceptField(name);
    form.setValue(name, value);
  };

  const renderFormField = (field: RecordFormField<Name>) => {
    const proposal = ai.proposals[field.name];
    const isLocked = form.isSubmitting || field.disabled === true;
    const note =
      typeof field.note === "function"
        ? field.note(form.draft, mode)
        : field.note;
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
        {field.kind === "rows" ? (
          <RecordFormRows
            field={field}
            value={form.draft[field.name]}
            errors={form.errors}
            disabled={isLocked}
            mode={mode}
            renderField={renderField as RenderAnyField}
            onChange={(rows) => change(field.name, rows)}
            // The form keeps messages by path, such as "lines.0.amount".
            onBlur={(path) => form.blurField(path as Name)}
            getInputProps={chain.getInputProps}
            slot={slot}
          />
        ) : (
          <FormControl
            field={field}
            draft={form.draft}
            error={form.errors[field.name]}
            disabled={isLocked}
            renderField={renderField}
            onChange={(value) => change(field.name, value)}
            onBlur={() => form.blurField(field.name)}
            inputProps={chain.getInputProps(field.name)}
          />
        )}
        {note && (
          <Text
            variant="caption"
            tone="muted"
            style={slot("note", styles.note)}
            testID={`note-${field.name}`}
          >
            {note}
          </Text>
        )}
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

  const renderFieldList = (
    list: readonly RecordFormField<Name>[],
    keyPrefix = "grid",
  ) => {
    if (!columns) return list.map(renderFormField);
    const runs: (
      | { full: true; field: RecordFormField<Name> }
      | { full: false; fields: RecordFormField<Name>[] }
    )[] = [];
    for (const field of list) {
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
          key={`${keyPrefix}-${index}`}
          columns={columns}
          measure="container"
        >
          {run.fields.map(renderFormField)}
        </ResponsiveGrid>
      ),
    );
  };

  const renderFields = () => {
    if (!sections) return renderFieldList(visibleFields);
    return sections.map((section, index) => {
      const sectionFields = section.fields
        .map((item) =>
          fieldByName.get(typeof item === "string" ? item : item.name),
        )
        .filter(
          (field): field is RecordFormField<Name> =>
            field !== undefined && isFieldVisible(field, form.draft),
        );
      if (sectionFields.length === 0) return null;
      const body = renderFieldList(sectionFields, `s${index}-grid`);
      if (!section.title && section.collapsed === undefined) {
        return (
          <View
            key={`section-${index}`}
            testID={`form-section-${index}`}
            style={slot("section", styles.section)}
          >
            {body}
          </View>
        );
      }
      const isCollapsible = section.collapsed !== undefined;
      const isOpen = isCollapsible
        ? (openSections[index] ?? !section.collapsed)
        : true;
      return (
        <FormSection
          key={`section-${index}`}
          index={index}
          title={section.title ?? "More options"}
          collapsible={isCollapsible}
          open={isOpen}
          gap={gap}
          slot={slot}
          onToggle={() =>
            setOpenSections((current) => ({
              ...current,
              [index]: !(current[index] ?? !section.collapsed),
            }))
          }
        >
          {body}
        </FormSection>
      );
    });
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

  const content = (
    <>
      {onAiFill && (
        <AiFillBar {...aiFillBarProps} fill={ai} disabled={form.isSubmitting} />
      )}
      {renderFields()}
      {children}
      {keyboardToolbar && <KeyboardToolbar {...chain.getToolbarProps()} />}
    </>
  );
  const footer = (
    <>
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
  const plainForm = (inner: ReactNode) => (
    <View role="form" style={slot("root", styles.form, style)}>
      {inner}
    </View>
  );

  if (renderLayout)
    return renderLayout({
      body: plainForm(content),
      footer: <View style={styles.footerStack}>{footer}</View>,
      isDirty,
      isSubmitting: form.isSubmitting,
      afterSavePending,
    });

  if (pinnedFooter || scrollRef !== undefined || scrollEnabled !== undefined)
    return (
      <View role="form" style={slot("root", styles.scrollRoot, style)}>
        <ScrollView
          {...keyboardScrollProps}
          ref={scrollRef}
          scrollEnabled={scrollEnabled ?? true}
          style={styles.scrollBody}
          contentContainerStyle={[
            styles.form,
            pinnedFooter && styles.scrollPinned,
          ]}
        >
          {content}
          {!pinnedFooter && footer}
        </ScrollView>
        {pinnedFooter && (
          <KeyboardStickyFooter
            style={slot("pinnedFooter", [styles.pinned, styles.footerStack])}
          >
            {footer}
          </KeyboardStickyFooter>
        )}
      </View>
    );

  return plainForm(
    <>
      {content}
      {footer}
    </>,
  );
};

type RenderAnyField = (props: RecordFormFieldRenderProps) => ReactNode;

const FormSection = ({
  index,
  title,
  collapsible,
  open,
  gap,
  slot,
  onToggle,
  children,
}: {
  index: number;
  title: string;
  collapsible: boolean;
  open: boolean;
  gap: number;
  slot: SlotResolver<"RecordForm">;
  onToggle: () => void;
  children: ReactNode;
}) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const contentId = useId();
  const heading = (
    <Text variant="label" style={slot("sectionTitle", styles.sectionTitle)}>
      {title}
    </Text>
  );

  if (!collapsible) {
    return (
      <View
        testID={`form-section-${index}`}
        style={slot("section", [styles.section, styles.sectionDivider])}
      >
        <View
          role="heading"
          {...webProps({ "aria-level": 3 })}
          style={slot("sectionHeader", styles.sectionHeader)}
        >
          {heading}
        </View>
        <View style={slot("sectionContent", styles.sectionContent)}>
          {children}
        </View>
      </View>
    );
  }

  return (
    <View
      testID={`form-section-${index}`}
      style={slot("section", [styles.section, styles.sectionDivider])}
    >
      <View role="heading" {...webProps({ "aria-level": 3 })}>
        <Pressable
          {...interactionProps}
          {...webProps({ "aria-controls": contentId })}
          role="button"
          aria-label={title}
          aria-expanded={open}
          onPress={onToggle}
          testID={`form-section-toggle-${index}`}
          style={slot("sectionHeader", [
            styles.sectionToggle,
            hovered && styles.sectionToggleHovered,
            pressed && styles.sectionTogglePressed,
            focusRing,
          ])}
        >
          {heading}
          <Chevron
            open={open}
            size={16}
            color={colors.textMuted}
            style={undefined}
          />
        </Pressable>
      </View>
      <Collapsible
        open={open}
        gap={gap}
        slide
        id={contentId}
        testID={`form-section-content-${index}`}
      >
        <View
          role="region"
          aria-label={title}
          style={slot("sectionContent", styles.sectionContent)}
        >
          {children}
        </View>
      </Collapsible>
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

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
      scrollRoot: { alignSelf: "stretch", flex: 1, minHeight: 0 },
      scrollBody: { flex: 1, minHeight: 0 },
      form: {
        alignSelf: "stretch",
        gap: space(spacing.lg),
      },
      section: {
        alignSelf: "stretch",
        gap: space(spacing.lg),
      },
      sectionDivider: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        paddingTop: space(spacing.lg),
      },
      sectionHeader: {
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "space-between",
      },
      sectionToggle: {
        alignItems: "center",
        borderRadius: radii.sm,
        flexDirection: "row",
        gap: spacing.sm,
        justifyContent: "space-between",
        marginHorizontal: -spacing.xs,
        marginVertical: -spacing.xs,
        paddingHorizontal: spacing.xs,
        paddingVertical: spacing.xs,
      },
      sectionToggleHovered: { backgroundColor: colors.surfaceHover },
      sectionTogglePressed: { backgroundColor: colors.surfacePressed },
      sectionTitle: { color: colors.text, fontWeight: "600" },
      sectionContent: {
        alignSelf: "stretch",
        gap: space(spacing.lg),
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
      scrollPinned: { paddingBottom: spacing.lg },
      note: { marginTop: spacing.xs },
      pinned: { paddingHorizontal: 0 },
      footerStack: { gap: space(spacing.md) },
    };
  },
);

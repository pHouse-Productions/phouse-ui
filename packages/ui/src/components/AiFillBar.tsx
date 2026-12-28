import CircleAlert from "lucide-react-native/icons/circle-alert";
import ClipboardPaste from "lucide-react-native/icons/clipboard-paste";
import Info from "lucide-react-native/icons/info";
import Paperclip from "lucide-react-native/icons/paperclip";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import X from "lucide-react-native/icons/x";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { View, type TextInputInstance, type ViewInstance } from "react-native";
import type { AiFormFill } from "../hooks/useAiFormFill";
import { KeyboardToolbar } from "../keyboard/KeyboardToolbar";
import { useDismissLayer } from "../platform/useDismissLayer";
import { useResponsive } from "../platform/useResponsive";
import { isIos, isSendKey } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import type { AiAttachment, AiFillNoticeKind } from "./aiFillModel";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { IconButton } from "./IconButton";
import { TextArea } from "./Input";
import { Text } from "./Text";

/** What the bar needs, whatever field names the form has. */
type FillState = Pick<
  AiFormFill,
  | "prompt"
  | "setPrompt"
  | "attachments"
  | "addAttachment"
  | "removeAttachment"
  | "canFill"
  | "isFilling"
  | "error"
  | "foundNothing"
  | "fill"
  | "retry"
  | "pendingCount"
  | "acceptAll"
  | "discardAll"
> &
  Partial<
    Pick<
      AiFormFill,
      | "notices"
      | "dismissNotice"
      | "canUndoApply"
      | "lastAppliedCount"
      | "undoApply"
      | "clearUndo"
      | "turnCount"
      | "isFollowUp"
      | "cancel"
      | "ambiguous"
      | "pickCandidate"
      | "dismissAmbiguous"
    >
  >;

export type AiFillBarOptions = {
  label?: string;
  placeholder?: string;
  /** Placeholder shown after the first completed turn. */
  followUpPlaceholder?: string;
  /** Submit button label on the first turn. */
  submitLabel?: string;
  /** Submit button label on follow-up turns. */
  followUpSubmitLabel?: string;
  /** Extra controls in the action row, such as a mic or voice dictation slot. */
  composerExtras?: ReactNode;
  /** Buttons that put example text in the box. */
  samples?: readonly {
    label: string;
    prompt: string;
    attachments?: readonly AiAttachment[];
  }[];
  /** Opens your file picker. Resolve to null when someone cancels. */
  onPickAttachment?: () => Promise<AiAttachment | null>;
  /** A control on each attachment, such as a "Save to Documents" checkbox. */
  renderAttachmentAction?: (attachment: AiAttachment) => ReactNode;
  /**
   * Shows only a button until someone opens it. Notices, choices and suggestions
   * stay visible while it is closed.
   */
  collapsible?: boolean;
  /** Controls whether it is open. Pair it with `onExpandedChange`. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /**
   * With a real keyboard, Enter sends and Shift+Enter adds a line. On by default
   * when `collapsible` is set.
   */
  submitOnEnter?: boolean;
  /** Stops new requests, for example while the form saves. */
  disabled?: boolean;
};

export type AiFillBarProps = SlotProps<"AiFillBar"> &
  AiFillBarOptions & {
    /** State from `useAiFormFill`. */
    fill: FillState;
  };

const noticeMeta: Record<AiFillNoticeKind, { label: string }> = {
  warning: { label: "Warning" },
  unmatched: { label: "Unmatched" },
  ambiguity: { label: "Ambiguous" },
};

/** Turns pasted text into suggested field values. */
export const AiFillBar = ({
  fill,
  label = "Fill from text",
  placeholder = "Paste an email, invoice text, or note to auto-fill…",
  followUpPlaceholder = "Add a follow-up to refine unfilled or AI-filled fields…",
  submitLabel = "Fill Fields",
  followUpSubmitLabel = "Update Fields",
  composerExtras,
  samples = [],
  onPickAttachment,
  renderAttachmentAction,
  collapsible = false,
  expanded: givenExpanded,
  defaultExpanded = false,
  onExpandedChange,
  submitOnEnter = collapsible,
  disabled = false,
  styles: slotStyles,
  style,
}: AiFillBarProps) => {
  const { colors, spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("AiFillBar", slotStyles);
  const { touch } = useResponsive();
  const toolbarId = useId();
  const inputRef = useRef<TextInputInstance>(null);
  const triggerRef = useRef<ViewInstance>(null);
  const shouldFocusInput = useRef(false);
  const [ownExpanded, setOwnExpanded] = useState(defaultExpanded);
  const [hasFocus, setHasFocus] = useState(false);
  const expanded = !collapsible || (givenExpanded ?? ownExpanded);
  const setExpanded = (next: boolean) => {
    shouldFocusInput.current = next;
    setHasFocus(false);
    setOwnExpanded(next);
    onExpandedChange?.(next);
  };
  useEffect(() => {
    if (expanded && shouldFocusInput.current) inputRef.current?.focus();
    shouldFocusInput.current = false;
  }, [expanded]);
  // Only while someone works in it, so Escape can still close a dialog around it.
  useDismissLayer({
    active: collapsible && expanded && hasFocus,
    onDismiss: () => {
      setExpanded(false);
      triggerRef.current?.focus();
    },
  });
  const { pendingCount } = fill;
  const notices = fill.notices ?? [];
  const ambiguous = fill.ambiguous ?? [];
  const isFollowUp = Boolean(fill.isFollowUp);
  const showUndoBar =
    pendingCount === 0 && Boolean(fill.canUndoApply) && Boolean(fill.undoApply);
  const appliedCount = fill.lastAppliedCount ?? 0;
  const pick = async () => {
    const attachment = await onPickAttachment?.();
    if (attachment) fill.addAttachment(attachment);
  };
  const cancelButton = fill.isFilling && fill.cancel && (
    <Button
      size="sm"
      variant="ghost"
      onPress={fill.cancel}
      testID="ai-fill-cancel"
    >
      Cancel
    </Button>
  );
  const composer = (
    <>
      <TextArea
        ref={inputRef}
        {...(collapsible ? { "aria-label": label } : { label })}
        placeholder={isFollowUp ? followUpPlaceholder : placeholder}
        value={fill.prompt}
        onChangeText={fill.setPrompt}
        disabled={disabled || fill.isFilling}
        rows={3}
        testID="ai-fill-prompt"
        onKeyPress={(event) => {
          // Phones send with the button, so Return can add a line.
          if (disabled || !submitOnEnter || touch || !isSendKey(event)) return;
          event.preventDefault();
          if (fill.canFill) void fill.fill();
        }}
        {...(isIos && { inputAccessoryViewID: toolbarId })}
      />
      <KeyboardToolbar id={toolbarId} />
      <Collapsible
        open={fill.attachments.length > 0}
        gap={spacing.md}
        unmountOnCollapse
      >
        {fill.attachments.length > 0 && (
          <View role="list" aria-label="Attachments" style={styles.attachments}>
            {fill.attachments.map((attachment) => (
              <View
                key={attachment.id}
                role="listitem"
                style={slot("attachment", styles.attachment)}
              >
                <Paperclip size={14} color={colors.textMuted} strokeWidth={2} />
                <Text
                  variant="label"
                  numberOfLines={1}
                  style={slot("attachmentLabel", styles.attachmentLabel)}
                >
                  {attachment.name}
                </Text>
                {renderAttachmentAction && (
                  <View style={styles.attachmentAction}>
                    {renderAttachmentAction(attachment)}
                  </View>
                )}
                <IconButton
                  icon={X}
                  size="sm"
                  aria-label={`Remove ${attachment.name}`}
                  onPress={() => fill.removeAttachment(attachment.id)}
                  disabled={disabled || fill.isFilling}
                />
              </View>
            ))}
          </View>
        )}
      </Collapsible>
      <View style={slot("actions", styles.actions)}>
        {onPickAttachment && (
          <Button
            size="sm"
            variant="ghost"
            leftIcon={Paperclip}
            onPress={() => void pick()}
            disabled={disabled || fill.isFilling}
          >
            Attach file
          </Button>
        )}
        {samples.map((sample) => (
          <Button
            key={sample.label}
            size="sm"
            variant="ghost"
            onPress={() => {
              fill.setPrompt(sample.prompt);
              sample.attachments?.forEach(fill.addAttachment);
            }}
            disabled={disabled || fill.isFilling}
            testID="ai-fill-sample"
          >
            {sample.label}
          </Button>
        ))}
        {composerExtras && (
          <View
            style={slot("composerExtras", styles.composerExtras)}
            testID="ai-fill-composer-extras"
          >
            {composerExtras}
          </View>
        )}
        <View style={styles.spacer} />
        {cancelButton}
        <Button
          size="sm"
          variant="secondary"
          leftIcon={ClipboardPaste}
          onPress={() => void fill.fill()}
          loading={fill.isFilling}
          disabled={disabled || (!fill.canFill && !fill.isFilling)}
          testID="ai-fill-submit"
        >
          {isFollowUp ? followUpSubmitLabel : submitLabel}
        </Button>
      </View>
    </>
  );
  return (
    <View
      role="group"
      aria-label={label}
      style={slot("root", [styles.bar, !expanded && styles.barClosed], style)}
    >
      {collapsible ? (
        <>
          <View style={styles.triggerRow}>
            <Button
              ref={triggerRef}
              size="sm"
              variant={expanded ? "ghost" : "outline"}
              leftIcon={ClipboardPaste}
              aria-expanded={expanded}
              onPress={() => setExpanded(!expanded)}
              style={slot("trigger")}
              testID="ai-fill-trigger"
            >
              {label}
            </Button>
            {!expanded && cancelButton}
          </View>
          <Collapsible open={expanded} gap={spacing.md} unmountOnCollapse>
            {expanded && (
              <View
                style={styles.composer}
                onFocus={() => setHasFocus(true)}
                onBlur={() => setHasFocus(false)}
              >
                {composer}
              </View>
            )}
          </Collapsible>
        </>
      ) : (
        composer
      )}
      <Collapsible
        open={Boolean(fill.error)}
        gap={spacing.md}
        unmountOnCollapse
      >
        {fill.error && (
          <Banner
            tone="danger"
            title={fill.error}
            action={
              <Button
                size="sm"
                variant="outline"
                onPress={() => void fill.retry()}
                disabled={disabled}
              >
                Try again
              </Button>
            }
          />
        )}
      </Collapsible>
      <Collapsible open={fill.foundNothing} gap={spacing.md} unmountOnCollapse>
        {fill.foundNothing && (
          <Text variant="label" tone="muted" role="status">
            Nothing new to fill in. Try adding more detail.
          </Text>
        )}
      </Collapsible>
      <Collapsible open={notices.length > 0} gap={spacing.md} unmountOnCollapse>
        {notices.length > 0 && (
          <View
            role="list"
            aria-label="Fill notices"
            style={slot("notices", styles.notices)}
            testID="ai-fill-notices"
          >
            {notices.map((notice) => {
              const Icon =
                notice.kind === "warning"
                  ? TriangleAlert
                  : notice.kind === "ambiguity"
                    ? CircleAlert
                    : Info;
              const iconColor =
                notice.kind === "warning"
                  ? colors.warningText
                  : notice.kind === "ambiguity"
                    ? colors.accentText
                    : colors.textMuted;
              const noticeTone =
                notice.kind === "warning"
                  ? styles.noticeWarning
                  : notice.kind === "ambiguity"
                    ? styles.noticeAmbiguity
                    : styles.noticeUnmatched;
              return (
                <View
                  key={notice.id}
                  role="listitem"
                  style={slot("notice", [styles.notice, noticeTone])}
                  testID={`ai-fill-notice-${notice.kind}`}
                >
                  <Icon
                    size={14}
                    color={iconColor}
                    strokeWidth={2}
                    style={styles.noticeIcon}
                  />
                  <View style={styles.noticeBody}>
                    <Text
                      variant="caption"
                      tone={
                        notice.kind === "warning"
                          ? "warning"
                          : notice.kind === "ambiguity"
                            ? "accent"
                            : "muted"
                      }
                      style={styles.noticeTitle}
                    >
                      {notice.title ?? noticeMeta[notice.kind].label}
                    </Text>
                    <Text variant="caption" style={styles.noticeMessage}>
                      {notice.message}
                    </Text>
                  </View>
                  {fill.dismissNotice && (
                    <IconButton
                      icon={X}
                      size="sm"
                      aria-label={`Dismiss ${notice.title ?? noticeMeta[notice.kind].label}`}
                      onPress={() => fill.dismissNotice?.(notice.id)}
                      testID={`dismiss-notice-${notice.id}`}
                    />
                  )}
                </View>
              );
            })}
          </View>
        )}
      </Collapsible>
      <Collapsible
        open={ambiguous.length > 0}
        gap={spacing.md}
        unmountOnCollapse
      >
        {ambiguous.length > 0 && (
          <View style={styles.ambiguousList} testID="ai-fill-ambiguous">
            {ambiguous.map((item) => (
              <View
                key={item.id}
                role="group"
                aria-label={item.question}
                style={slot("ambiguous", styles.ambiguous)}
              >
                <View style={styles.ambiguousHeader}>
                  <Text variant="label" style={styles.ambiguousQuestion}>
                    {item.question}
                  </Text>
                  {fill.dismissAmbiguous && (
                    <IconButton
                      icon={X}
                      size="sm"
                      aria-label={`Dismiss ${item.question}`}
                      onPress={() => fill.dismissAmbiguous?.(item.id)}
                    />
                  )}
                </View>
                <View style={styles.candidates}>
                  {item.candidates.map((candidate, index) => (
                    <Button
                      key={`${index}-${candidate.label}`}
                      size="sm"
                      variant="outline"
                      onPress={() => fill.pickCandidate?.(item.id, candidate)}
                      disabled={disabled || fill.isFilling}
                      testID={`ai-fill-candidate-${item.field}`}
                    >
                      {candidate.detail
                        ? `${candidate.label} · ${candidate.detail}`
                        : candidate.label}
                    </Button>
                  ))}
                </View>
                {item.error && (
                  <Text variant="caption" tone="danger" role="alert">
                    {item.error}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}
      </Collapsible>
      <Collapsible open={pendingCount > 0} gap={spacing.md} unmountOnCollapse>
        {pendingCount > 0 && (
          <View style={slot("summary", styles.summary)}>
            <Text
              variant="label"
              role="status"
              testID="ai-fill-summary"
              style={slot("summaryText", styles.summaryText)}
            >
              {`${pendingCount} suggested ${pendingCount === 1 ? "change" : "changes"}`}
            </Text>
            <View style={styles.summaryActions}>
              <Button
                size="sm"
                variant="ghost"
                onPress={fill.discardAll}
                testID="ai-discard-all"
              >
                Discard All
              </Button>
              <Button
                size="sm"
                variant="outline"
                onPress={fill.acceptAll}
                testID="ai-accept-all"
              >
                Accept All
              </Button>
            </View>
          </View>
        )}
      </Collapsible>
      <Collapsible open={showUndoBar} gap={spacing.md} unmountOnCollapse>
        {showUndoBar && (
          <View
            style={slot("undoBar", styles.summary)}
            testID="ai-fill-undo-bar"
          >
            <Text
              variant="label"
              role="status"
              style={slot("summaryText", styles.summaryText)}
            >
              {`Applied ${appliedCount} ${appliedCount === 1 ? "change" : "changes"}`}
            </Text>
            <View style={styles.summaryActions}>
              {fill.clearUndo && (
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={fill.clearUndo}
                  testID="ai-clear-undo"
                >
                  Dismiss
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onPress={() => fill.undoApply?.()}
                testID="ai-undo-apply"
              >
                Undo
              </Button>
            </View>
          </View>
        )}
      </Collapsible>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
      bar: {
        alignSelf: "stretch",
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
        borderRadius: radii.lg,
        borderWidth: borders.width,
        gap: spacing.md,
        padding: space(spacing.lg),
      },
      // Only the button and what still needs attention.
      barClosed: {
        backgroundColor: "transparent",
        borderWidth: 0,
        padding: 0,
      },
      triggerRow: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
      },
      composer: { gap: spacing.md },
      ambiguousList: { gap: spacing.sm },
      ambiguous: {
        backgroundColor: colors.accentSoft,
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        gap: spacing.xs,
        padding: spacing.sm,
      },
      ambiguousHeader: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.sm,
        justifyContent: "space-between",
      },
      ambiguousQuestion: { flexShrink: 1 },
      candidates: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
      attachments: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
      attachment: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.xs,
        maxWidth: "100%",
        paddingLeft: spacing.sm,
      },
      attachmentLabel: { flexShrink: 1 },
      attachmentAction: { flexShrink: 1, marginLeft: spacing.sm },
      actions: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
        justifyContent: "flex-end",
      },
      composerExtras: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
      },
      spacer: { flexGrow: 1 },
      notices: { gap: spacing.xs },
      notice: {
        alignItems: "flex-start",
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        gap: spacing.sm,
        paddingLeft: spacing.sm,
        paddingRight: spacing.xs,
        paddingVertical: spacing.xs,
      },
      noticeWarning: { backgroundColor: colors.warningSoft },
      noticeAmbiguity: { backgroundColor: colors.accentSoft },
      noticeUnmatched: { backgroundColor: colors.surface },
      noticeIcon: { marginTop: 2 },
      noticeBody: { flex: 1, gap: spacing.xxs, minWidth: 0 },
      noticeTitle: { fontWeight: "600" },
      noticeMessage: { flexShrink: 1 },
      summary: {
        alignItems: "center",
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
        paddingTop: spacing.md,
      },
      summaryText: { flexGrow: 1 },
      // Keeps the pair together when the row wraps.
      summaryActions: {
        flexDirection: "row",
        flexGrow: 1,
        gap: spacing.sm,
        justifyContent: "flex-end",
      },
    };
  },
);

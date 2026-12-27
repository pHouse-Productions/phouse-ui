import ClipboardPaste from "lucide-react-native/icons/clipboard-paste";
import Paperclip from "lucide-react-native/icons/paperclip";
import X from "lucide-react-native/icons/x";
import { useId } from "react";
import { View } from "react-native";
import type { AiFormFill } from "../hooks/useAiFormFill";
import { KeyboardToolbar } from "../keyboard/KeyboardToolbar";
import { isIos } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import type { AiAttachment } from "./aiFillModel";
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
>;

export type AiFillBarOptions = {
  label?: string;
  placeholder?: string;
  /** Buttons that put example text in the box. */
  samples?: readonly {
    label: string;
    prompt: string;
    attachments?: readonly AiAttachment[];
  }[];
  /** Opens your file picker. Resolve to null when someone cancels. */
  onPickAttachment?: () => Promise<AiAttachment | null>;
  /** Stops new requests, for example while the form saves. */
  disabled?: boolean;
};

export type AiFillBarProps = SlotProps<"AiFillBar"> &
  AiFillBarOptions & {
    /** State from `useAiFormFill`. */
    fill: FillState;
  };

/** Turns pasted text into suggested field values. */
export const AiFillBar = ({
  fill,
  label = "Fill from text",
  placeholder = "Paste an email, invoice text, or note to auto-fill…",
  samples = [],
  onPickAttachment,
  disabled = false,
  styles: slotStyles,
  style,
}: AiFillBarProps) => {
  const { colors, spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("AiFillBar", slotStyles);
  const toolbarId = useId();
  const { pendingCount } = fill;
  const pick = async () => {
    const attachment = await onPickAttachment?.();
    if (attachment) fill.addAttachment(attachment);
  };
  return (
    <View
      role="group"
      aria-label={label}
      style={slot("root", styles.bar, style)}
    >
      <TextArea
        label={label}
        placeholder={placeholder}
        value={fill.prompt}
        onChangeText={fill.setPrompt}
        disabled={disabled || fill.isFilling}
        rows={3}
        testID="ai-fill-prompt"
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
            {fill.attachments.map(({ id, name }) => (
              <View
                key={id}
                role="listitem"
                style={slot("attachment", styles.attachment)}
              >
                <Paperclip size={14} color={colors.textMuted} strokeWidth={2} />
                <Text
                  variant="label"
                  numberOfLines={1}
                  style={slot("attachmentLabel", styles.attachmentLabel)}
                >
                  {name}
                </Text>
                <IconButton
                  icon={X}
                  size="sm"
                  aria-label={`Remove ${name}`}
                  onPress={() => fill.removeAttachment(id)}
                  disabled={fill.isFilling}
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
        <View style={styles.spacer} />
        <Button
          size="sm"
          variant="secondary"
          leftIcon={ClipboardPaste}
          onPress={() => void fill.fill()}
          loading={fill.isFilling}
          disabled={disabled || (!fill.canFill && !fill.isFilling)}
          testID="ai-fill-submit"
        >
          Fill Fields
        </Button>
      </View>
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
      attachments: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
      attachment: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        gap: spacing.xs,
        maxWidth: "100%",
        paddingLeft: spacing.sm,
      },
      attachmentLabel: { flexShrink: 1 },
      actions: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
        justifyContent: "flex-end",
      },
      spacer: { flexGrow: 1 },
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

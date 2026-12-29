import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useAsyncAction } from "../hooks/useAsyncAction";
import { useClipboard } from "../platform/clipboard";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { Field, type FieldProps } from "./Field";
import { IconButton } from "./IconButton";
import { Text } from "./Text";

export type CopyFieldProps = SlotProps<"CopyField"> &
  FieldProps & {
    value: string;
    monospace?: boolean;
    masked?: boolean;
    revealable?: boolean;
    defaultRevealed?: boolean;
    /**
     * Runs after the field's own try. Copy the value here where `copied` is false, such
     * as with a phone's clipboard module, and return false when that fails too. On iOS and
     * Android the Copy button only shows with this, or with `clipboard` on `UIProvider`.
     */
    onCopy?: (
      value: string,
      context: { copied: boolean },
    ) => void | boolean | Promise<void | boolean>;
    copyLabel?: string;
    copiedLabel?: string;
    copiedDurationMs?: number;
    "aria-label"?: string;
    testID?: string;
  };

/** Read-only value box with one-click copy and optional masking. */
export const CopyField = ({
  value,
  monospace = false,
  masked,
  revealable,
  defaultRevealed = false,
  onCopy,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  copiedDurationMs = 2000,
  label,
  helperText,
  error,
  required,
  "aria-label": ariaLabel,
  testID,
  styles: slotStyles,
  style,
}: CopyFieldProps) => {
  const { spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("CopyField", slotStyles);
  const isMasked = masked ?? revealable === true;
  const canReveal = isMasked && (revealable ?? true);
  const [revealed, setRevealed] = useState(defaultRevealed);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copying = useAsyncAction();
  const clipboard = useClipboard();
  const canCopy = clipboard.canCopy || onCopy !== undefined;
  const hidden = isMasked && !revealed;
  const id = (part: string) =>
    testID ? `${testID}-${part}` : `copy-field-${part}`;

  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), copiedDurationMs);
    return () => clearTimeout(timer);
  }, [state, copiedDurationMs]);

  const handleCopy = async () => {
    const result = await copying.run(async () => {
      const copied = await clipboard.copyText(value);
      if (!onCopy) return copied;
      const answer = await onCopy(value, { copied });
      return copied || answer !== false;
    }, "");
    setState(result.ok && result.value ? "copied" : "failed");
  };

  return (
    <Field
      label={label}
      helperText={helperText}
      error={error}
      required={required}
      slots={{
        root: slot("root", undefined, style),
        label: slot("label"),
        message: slot("message"),
      }}
    >
      <View style={styles.stack} testID={testID}>
        <View style={slot("control", styles.control)}>
          <Text
            variant={monospace ? "mono" : "control"}
            selectable={!hidden}
            aria-label={
              ariaLabel ?? (hidden ? `${label ?? "Value"}, hidden` : value)
            }
            style={slot("value", styles.value)}
            testID={id("value")}
          >
            {hidden ? "••••••••••••" : value}
          </Text>
          {(canReveal || canCopy) && (
            <View style={slot("actions", styles.actions)}>
              {canReveal && (
                <IconButton
                  icon={revealed ? EyeOff : Eye}
                  size="sm"
                  variant="ghost"
                  aria-label={revealed ? "Hide value" : "Reveal value"}
                  pressed={revealed}
                  onPress={() => setRevealed((r) => !r)}
                  testID={id("reveal")}
                />
              )}
              {canCopy && (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={state === "copied" ? Check : Copy}
                  onPress={() => void handleCopy()}
                  style={slot("copyButton")}
                  testID={id("copy")}
                >
                  {state === "copied" ? copiedLabel : copyLabel}
                </Button>
              )}
            </View>
          )}
        </View>
        <Collapsible
          open={state === "failed"}
          gap={spacing.xs}
          unmountOnCollapse
        >
          {state === "failed" && (
            <Text variant="caption" tone="muted" role="status">
              Copying does not work here. Select the value and copy it yourself.
            </Text>
          )}
        </Collapsible>
      </View>
    </Field>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  stack: { gap: spacing.xs },
  control: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: borders.width,
    flexDirection: "row",
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: spacing.xs,
  },
  value: { flex: 1, minWidth: 0 },
  actions: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
}));

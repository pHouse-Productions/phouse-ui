import { useId, type ReactNode } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { Button, type ButtonProps } from "./Button";
import { ActionRow } from "./overlayParts";
import type { RecordAction, RecordActionTone } from "./recordActionModel";
import { hasContent, SummaryContent } from "./summaryContent";
import { Text } from "./Text";

export type RecordActionBarProps = SlotProps<"RecordActionBar"> & {
  /** `footer` stacks full-width buttons on phones. `bar` wraps small ones. */
  placement: "bar" | "footer";
  /** `footer` or `bar` from `useRecordActions`. */
  actions: readonly RecordAction[];
  run: (action: RecordAction) => void;
  /** Shows a spinner on this action and turns the others off. */
  pendingId?: string;
  busy?: boolean;
  /** Before the footer's buttons, such as a total. The `bar` does not show it. */
  summary?: ReactNode;
  testID?: string;
};

const toneProps: Record<
  RecordActionTone,
  Pick<ButtonProps, "variant" | "tone">
> = {
  default: { variant: "outline" },
  primary: { variant: "primary" },
  danger: { variant: "outline", tone: "danger" },
};

/** A record's visible actions, with the reason beside each one that cannot run. */
export const RecordActionBar = ({
  placement,
  actions,
  run,
  pendingId,
  busy = false,
  summary,
  testID,
  styles: slotStyles,
  style,
}: RecordActionBarProps) => {
  const styles = useStyles();
  const slot = useSlots("RecordActionBar", slotStyles);
  const baseId = useId();
  const { isWide } = useResponsive();
  const isFooter = placement === "footer";
  const hasSummary = isFooter && hasContent(summary);
  if (actions.length === 0 && !hasSummary) return null;

  const hintId = (action: RecordAction) => `${baseId}-${action.id}`;
  const getHint = ({ label, description, unavailable }: RecordAction) => {
    if (!unavailable) return isFooter ? description : undefined;
    // Beside other buttons, a reason has to say which one it is about.
    return actions.length > 1 ? `${label}: ${unavailable}` : unavailable;
  };
  const hints = actions.map((action) => {
    const hint = getHint(action);
    return (
      Boolean(hint) && (
        <Text
          key={action.id}
          id={hintId(action)}
          variant="caption"
          tone="muted"
          style={slot("hint")}
        >
          {hint}
        </Text>
      )
    );
  });
  const buttons = actions.map((action) => (
    <Button
      key={action.id}
      {...toneProps[action.tone ?? "default"]}
      size={isFooter ? "md" : "sm"}
      leftIcon={action.icon}
      aria-label={action.accessibilityLabel}
      aria-describedby={getHint(action) ? hintId(action) : undefined}
      loading={action.id === pendingId}
      disabled={
        Boolean(action.unavailable) ||
        (action.id !== pendingId && (busy || pendingId !== undefined))
      }
      onPress={() => run(action)}
      testID={action.testID}
    >
      {action.label}
    </Button>
  ));
  const footerRow = actions.length > 0 && (
    <ActionRow style={slot("actions")}>{buttons}</ActionRow>
  );
  return (
    <View
      role="group"
      aria-label={actions.length > 0 ? "Actions" : "Summary"}
      style={slot("root", styles.root, style)}
      testID={testID}
    >
      {isFooter && hints}
      {isFooter ? (
        hasSummary ? (
          <View style={[styles.footer, isWide && styles.footerWide]}>
            <View style={slot("summary", [isWide && styles.summaryWide])}>
              <SummaryContent>{summary}</SummaryContent>
            </View>
            {footerRow}
          </View>
        ) : (
          footerRow
        )
      ) : (
        <View style={slot("actions", styles.bar)}>{buttons}</View>
      )}
      {!isFooter && hints}
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  root: { gap: spacing.sm, width: "100%" },
  footer: { gap: spacing.sm },
  footerWide: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  summaryWide: { flexBasis: 200, flexGrow: 1, flexShrink: 1 },
  bar: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
}));

import { useId, type ReactNode } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { Button } from "./Button";
import type { IconComponent } from "./icon";
import { ActionRow } from "./overlayParts";
import { hasContent, SummaryContent } from "./summaryContent";
import { Text } from "./Text";

/** A second way to save, such as "Save and send". */
export type RecordSecondarySave = {
  label: string;
  onPress: () => void;
  /** This save is running. It shows the spinner, and the other buttons turn off. */
  busy?: boolean;
  /** Why this one cannot run yet. Turns it off and shows this reason. */
  blocked?: string;
  disabled?: boolean;
  icon?: IconComponent;
  /** Defaults to "record-save-secondary". */
  testID?: string;
};

export type RecordSaveBarProps = SlotProps<"RecordSaveBar"> & {
  /** Draws nothing while false. */
  dirty: boolean;
  onSave: () => void;
  onDiscard: () => void;
  /** The save is running. */
  busy?: boolean;
  /** Turns every button off while something else is running. */
  disabled?: boolean;
  /** Why it cannot be saved yet. Turns Save off and shows this reason. */
  blocked?: string;
  /** A second save button, beside the main one. It has its own `blocked` reason. */
  secondarySave?: RecordSecondarySave;
  /** Beside the buttons, such as a total. */
  summary?: ReactNode;
  /** Defaults to "Save changes". */
  saveLabel?: string;
  /** Defaults to "Discard". */
  discardLabel?: string;
  testID?: string;
};

/** Save and Discard, only while a record has unsaved edits. */
export const RecordSaveBar = ({
  dirty,
  onSave,
  onDiscard,
  busy = false,
  disabled = false,
  blocked,
  secondarySave,
  summary,
  saveLabel = "Save changes",
  discardLabel = "Discard",
  testID,
  styles: slotStyles,
  style,
}: RecordSaveBarProps) => {
  const styles = useStyles();
  const slot = useSlots("RecordSaveBar", slotStyles);
  const { isWide } = useResponsive();
  const blockedId = useId();
  const secondaryBlockedId = useId();
  if (!dirty) return null;
  const secondaryBusy = secondarySave?.busy === true;
  const secondaryBlocked = secondarySave?.blocked;
  // One reason for both needs saying once. Two have to say which button they are about.
  const isShared = Boolean(blocked) && blocked === secondaryBlocked;
  const reasons = [
    { id: blockedId, label: saveLabel, reason: blocked },
    {
      id: secondaryBlockedId,
      label: secondarySave?.label,
      reason: isShared ? undefined : secondaryBlocked,
    },
  ].filter(({ reason }) => Boolean(reason));
  return (
    <View
      role="group"
      aria-label="Unsaved changes"
      style={slot("root", [styles.root, isWide && styles.rootWide], style)}
      testID={testID}
    >
      {(hasContent(summary) || reasons.length > 0) && (
        <View style={slot("summary", [isWide && styles.summaryWide])}>
          <SummaryContent>{summary}</SummaryContent>
          {reasons.map(({ id, label, reason }) => (
            <Text
              key={id}
              id={id}
              variant="caption"
              tone="muted"
              style={slot("blocked")}
            >
              {secondarySave && !isShared ? `${label}: ${reason}` : reason}
            </Text>
          ))}
        </View>
      )}
      <ActionRow style={slot("actions")}>
        <Button
          variant="outline"
          disabled={busy || secondaryBusy || disabled}
          onPress={() => onDiscard()}
          testID="record-discard"
        >
          {discardLabel}
        </Button>
        {secondarySave && (
          <Button
            variant="secondary"
            leftIcon={secondarySave.icon}
            loading={secondaryBusy}
            disabled={
              Boolean(secondaryBlocked) ||
              secondarySave.disabled === true ||
              disabled ||
              (busy && !secondaryBusy)
            }
            aria-describedby={
              secondaryBlocked
                ? isShared
                  ? blockedId
                  : secondaryBlockedId
                : undefined
            }
            onPress={() => secondarySave.onPress()}
            testID={secondarySave.testID ?? "record-save-secondary"}
          >
            {secondarySave.label}
          </Button>
        )}
        <Button
          // The app may say it is busy for either save. Only one of them spins.
          loading={busy && !secondaryBusy}
          disabled={Boolean(blocked) || disabled || secondaryBusy}
          aria-describedby={blocked ? blockedId : undefined}
          onPress={() => onSave()}
          testID="record-save"
        >
          {saveLabel}
        </Button>
      </ActionRow>
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  root: { gap: spacing.sm, width: "100%" },
  rootWide: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  summaryWide: { flexBasis: 200, flexGrow: 1, flexShrink: 1 },
}));

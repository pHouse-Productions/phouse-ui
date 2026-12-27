import type { ReactNode } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Collapsible } from "./Collapsible";
import { Text } from "./Text";

export type FieldProps = {
  label?: string;
  helperText?: string;
  /** Replaces the helper text and is announced when it appears. */
  error?: string;
  required?: boolean;
};

/** Label above, message below. Shared by every labelled control. */
export const Field = ({
  label,
  helperText,
  error,
  required,
  messageId,
  onLabelPress,
  slots,
  children,
}: FieldProps & {
  messageId?: string;
  onLabelPress?: () => void;
  /** Slot overrides from the control that owns this field. */
  slots: {
    root: StyleProp<ViewStyle>;
    label: StyleProp<TextStyle>;
    message: StyleProp<TextStyle>;
  };
  children: ReactNode;
}) => {
  const rootStyle: ViewStyle =
    StyleSheet.flatten([styles.field, slots.root]) ?? {};
  const { gap } = rootStyle;
  const message = error || helperText;
  return (
    <View style={rootStyle}>
      {label && (
        <Text
          variant="label"
          onPress={onLabelPress}
          suppressHighlighting
          style={slots.label}
        >
          {label}
          {required && (
            <Text variant="label" tone="danger">
              {" *"}
            </Text>
          )}
        </Text>
      )}
      {children}
      <Collapsible
        open={Boolean(message)}
        gap={typeof gap === "number" ? gap : 0}
        slide
        unmountOnCollapse
      >
        {message && (
          <Text
            id={messageId}
            variant="caption"
            tone={error ? "danger" : "subtle"}
            role={error ? "alert" : undefined}
            style={slots.message}
          >
            {message}
          </Text>
        )}
      </Collapsible>
    </View>
  );
};

const styles = StyleSheet.create({
  field: { alignSelf: "stretch", gap: 6 },
});

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  createThemedStyles,
  RadioGroup,
  RecordForm,
  Text,
  useResponsive,
  type RecordFormField,
} from "@phouse/ui";
import { useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { z } from "zod";
import { Page, Section } from "../components/Page";
import { crewFields, CrewSchema } from "../features/crews/crew";

const SignOffSchema = z.object({
  inspector: z.string().min(2, "Enter inspector name"),
  priority: z.enum(["standard", "urgent"]),
  signatureNote: z.string().min(1, "Tap to sign off"),
});
type SignOffInput = z.input<typeof SignOffSchema>;

const Forms = () => {
  const styles = useStyles();
  const { width } = useResponsive();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [payload, setPayload] = useState<z.output<typeof CrewSchema> | null>(
    null,
  );
  const [signOffPayload, setSignOffPayload] = useState<z.output<
    typeof SignOffSchema
  > | null>(null);
  const [padLocked, setPadLocked] = useState(false);
  const sideBySide = width >= 1100;

  const signOffFields: RecordFormField<keyof SignOffInput>[] = [
    { name: "inspector", label: "Inspector", type: "text", required: true },
    {
      name: "priority",
      label: "Priority",
      kind: "custom",
      defaultValue: "standard",
      renderField: ({ value, onChange, disabled }) => (
        <RadioGroup
          label="Priority"
          orientation="horizontal"
          options={[
            { value: "standard", label: "Standard" },
            { value: "urgent", label: "Urgent" },
          ]}
          value={typeof value === "string" ? value : "standard"}
          onValueChange={onChange}
          disabled={disabled}
        />
      ),
    },
    {
      name: "signatureNote",
      label: "Sign-off pad",
      kind: "custom",
      fullWidth: true,
      defaultValue: "",
      renderField: ({ value, onChange, error }) => {
        const signed = typeof value === "string" && value.length > 0;
        return (
          <View style={styles.padBox}>
            <View style={styles.padHeader}>
              <Text variant="label">
                {signed
                  ? `Signed: ${value}`
                  : "Sign-off pad (scroll lock demo)"}
              </Text>
              <View style={styles.padActions}>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() => setPadLocked((locked) => !locked)}
                >
                  {padLocked ? "Unlock scroll" : "Lock scroll"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => onChange(signed ? "" : "M. Rivera")}
                >
                  {signed ? "Clear" : "Capture"}
                </Button>
              </View>
            </View>
            {error && (
              <Text variant="caption" tone="danger" role="alert">
                {error}
              </Text>
            )}
          </View>
        );
      },
    },
  ];
  return (
    <Page
      title="Forms"
      description="One schema draws the fields, checks them and types the result."
    >
      <Section
        title="RecordForm"
        description="One Zod schema sets the types, the rules and the messages."
        stacked
      >
        <View style={sideBySide ? styles.columns : styles.stack}>
          <View style={sideBySide ? styles.column : undefined}>
            <Card padding="lg">
              <CardHeader title="Add a crew" />
              <CardContent>
                <RecordForm
                  schema={CrewSchema}
                  fields={crewFields}
                  initialValues={{ onCall: true }}
                  onSubmit={async (values) => {
                    await new Promise((resolve) => setTimeout(resolve, 500));
                    setPayload(values);
                  }}
                  submitLabel="Validate and submit"
                />
              </CardContent>
            </Card>
          </View>
          <View style={sideBySide ? styles.column : undefined}>
            <Card variant="subtle" padding="lg">
              <CardHeader
                title="Validated payload"
                action={
                  payload ? <Badge tone="success">Valid</Badge> : undefined
                }
              />
              <CardContent>
                <Text
                  variant="mono"
                  tone={payload ? "default" : "subtle"}
                  selectable
                  testID="form-payload"
                >
                  {payload
                    ? JSON.stringify(payload, null, 2)
                    : "Submit the form to see the parsed output."}
                </Text>
              </CardContent>
            </Card>
          </View>
        </View>
      </Section>

      <Section
        title="Rich RecordForm"
        description="Responsive columns, custom renderField controls, fullWidth rows, scrollRef/scrollEnabled lock for pads, and footerSlot."
        stacked
      >
        <Card padding="lg">
          <CardHeader title="Field sign-off" />
          <CardContent>
            <View style={styles.richFrame}>
              <RecordForm<typeof SignOffSchema, SignOffInput>
                schema={SignOffSchema}
                fields={signOffFields}
                initialValues={{ inspector: "M. Rivera", priority: "standard" }}
                columns={{ sm: 1, md: 2 }}
                scrollRef={scrollRef}
                scrollEnabled={!padLocked}
                footerSlot={
                  <Text variant="caption" tone="muted">
                    {signOffPayload
                      ? `Last submitted: ${signOffPayload.inspector}`
                      : padLocked
                        ? "Scroll locked while drawing"
                        : "Ready to sign"}
                  </Text>
                }
                onSubmit={(values) => setSignOffPayload(values)}
                submitLabel="Submit sign-off"
              />
            </View>
          </CardContent>
        </Card>
      </Section>
    </Page>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  stack: { gap: spacing.lg },
  columns: { alignItems: "flex-start", flexDirection: "row", gap: spacing.xl },
  column: { flex: 1, minWidth: 0 },
  richFrame: { maxHeight: 340 },
  padBox: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: borders.width,
    gap: spacing.xs,
    padding: spacing.md,
  },
  padHeader: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  padActions: { flexDirection: "row", gap: spacing.xs },
}));

export default Forms;

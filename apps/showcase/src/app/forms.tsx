import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  createThemedStyles,
  RecordForm,
  Text,
  useResponsive,
} from "@phouse/ui";
import { useState } from "react";
import { View } from "react-native";
import type { z } from "zod";
import { Page, Section } from "../components/Page";
import { crewFields, CrewSchema } from "../features/crews/crew";

const Forms = () => {
  const styles = useStyles();
  const { width } = useResponsive();
  const [payload, setPayload] = useState<z.output<typeof CrewSchema> | null>(
    null,
  );
  const sideBySide = width >= 1100;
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
    </Page>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  stack: { gap: spacing.lg },
  columns: { alignItems: "flex-start", flexDirection: "row", gap: spacing.xl },
  column: { flex: 1, minWidth: 0 },
}));

export default Forms;

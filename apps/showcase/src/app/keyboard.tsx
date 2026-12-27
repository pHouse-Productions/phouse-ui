import {
  Badge,
  breakpoints,
  Button,
  Card,
  CardContent,
  createThemedStyles,
  Input,
  KeyboardSafeView,
  RecordForm,
  ResponsiveGrid,
  Switch,
  Text,
  useBreakpoint,
  type RecordFormField,
} from "@phouse/ui";
import { useState } from "react";
import { Platform, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { z } from "zod";
import { MetricStrip } from "../components/MetricStrip";
import { Page, Section } from "../components/Page";

const VisitSchema = z.object({
  visitor: z.string().min(2, "Use at least 2 characters"),
  email: z.email(),
  guests: z.number().int("Use a whole number").min(0),
  notes: z.string().optional(),
});
const visitFields: RecordFormField<keyof z.input<typeof VisitSchema>>[] = [
  { name: "visitor", label: "Visitor", type: "text", required: true },
  {
    name: "email",
    label: "Email",
    type: "email",
    placeholder: "visitor@example.com",
    required: true,
  },
  { name: "guests", label: "Extra guests", type: "number", required: true },
  {
    name: "notes",
    label: "Notes",
    type: "textarea",
    placeholder: "Parking, access or equipment",
    rows: 3,
  },
];

const sizes = [
  { name: "sm", range: `Under ${breakpoints.wide}px`, use: "One column" },
  { name: "md", range: `From ${breakpoints.wide}px`, use: "Two columns" },
  { name: "lg", range: `From ${breakpoints.desktop}px`, use: "Two columns" },
  { name: "xl", range: `From ${breakpoints.large}px`, use: "Four columns" },
] as const;

const KeyboardAndResponsive = () => {
  const styles = useStyles();
  const { width, breakpoint, isCompact, isDesktop } = useBreakpoint();
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <Page
      title="Keyboard & responsive"
      description="Layouts that follow the window, and forms that stay clear of a phone keyboard. Open this page in Expo Go to feel the keyboard parts."
    >
      <MetricStrip
        metrics={[
          { label: "Window width", value: `${Math.round(width)}px` },
          { label: "Breakpoint", value: breakpoint },
          { label: "isCompact", value: isCompact ? "Yes" : "No" },
          { label: "isDesktop", value: isDesktop ? "Yes" : "No" },
        ]}
      />

      <Section
        stacked
        title="ResponsiveGrid"
        description="Resize the window. The cards go from one column to two, then four."
      >
        <ResponsiveGrid columns={{ sm: 1, md: 2, xl: 4 }} gap="md">
          {sizes.map(({ name, range, use }) => (
            <Card key={name} style={styles.fill}>
              <CardContent style={styles.size}>
                <View style={styles.sizeName}>
                  <Text variant="section">{name}</Text>
                  {name === breakpoint && (
                    <Badge size="sm" tone="success">
                      Now
                    </Badge>
                  )}
                </View>
                <Text variant="label" tone="muted" tabular>
                  {range}
                </Text>
                <Text variant="label">{use}</Text>
              </CardContent>
            </Card>
          ))}
        </ResponsiveGrid>
      </Section>

      <Section
        title="Focus chain"
        description="On a phone, Return moves Next, Next, then the iOS bar above the keyboard has Previous, Next and Done. With a computer keyboard, Enter submits."
      >
        <View style={styles.form}>
          <RecordForm
            schema={VisitSchema}
            fields={visitFields}
            initialValues={{ guests: 0 }}
            submitLabel="Register visit"
            onSubmit={({ visitor }) => setSaved(visitor)}
          />
          {saved && (
            <Text variant="label" tone="success" role="status">
              {`Registered ${saved}.`}
            </Text>
          )}
        </View>
      </Section>

      <Section
        title="KeyboardSafeView"
        description="The footer keeps clear of the Home Indicator. When the keyboard opens, that gap goes away and the footer sits on the keys."
      >
        <KeyboardPreview />
      </Section>
    </Page>
  );
};

const homeIndicator = 34;

/** A phone-sized frame. Browsers have no such keyboard, so it draws one. */
const KeyboardPreview = () => {
  const styles = useStyles();
  const [isOpen, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const isWeb = Platform.OS === "web";
  return (
    <View style={styles.preview}>
      {isWeb && (
        <Switch
          label="Show a pretend keyboard"
          value={isOpen}
          onValueChange={setOpen}
          testID="pretend-keyboard"
        />
      )}
      <View style={styles.phone} testID="keyboard-preview">
        <SafeAreaInsetsContext.Provider
          value={{
            top: 0,
            right: 0,
            bottom: isOpen ? 0 : homeIndicator,
            left: 0,
          }}
        >
          <KeyboardSafeView
            // On a phone this page already moves for the real keyboard.
            isScreen={isWeb}
            footer={
              <View style={styles.composer}>
                <View style={styles.fill}>
                  <Input
                    aria-label="Reply"
                    placeholder="Reply to the crew"
                    value={message}
                    onChangeText={setMessage}
                  />
                </View>
                <Button
                  onPress={() => setMessage("")}
                  disabled={message.trim() === ""}
                >
                  Send
                </Button>
              </View>
            }
            styles={{ content: styles.thread }}
          >
            {[
              "Crew is on site.",
              "Bay door motor is out.",
              "Waiting for the new spring.",
              "Parts arrive at noon.",
            ].map((line) => (
              <Text key={line} style={styles.line}>
                {line}
              </Text>
            ))}
          </KeyboardSafeView>
        </SafeAreaInsetsContext.Provider>
        {isWeb && isOpen && (
          <View style={styles.keys} aria-hidden>
            <Text variant="caption" tone="muted">
              Keyboard
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  fill: { flexGrow: 1, flexShrink: 1 },
  size: { gap: spacing.xs },
  sizeName: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 24,
  },
  form: { gap: spacing.md, maxWidth: 480 },
  preview: { gap: spacing.md, maxWidth: 390 },
  phone: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    height: 420,
    overflow: "hidden",
  },
  thread: { gap: spacing.sm, padding: spacing.lg },
  line: {
    alignSelf: "flex-start",
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    fontSize: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  composer: { flexDirection: "row", gap: spacing.sm },
  keys: {
    alignItems: "center",
    backgroundColor: colors.surfacePressed,
    height: 170,
    justifyContent: "center",
  },
}));

export default KeyboardAndResponsive;

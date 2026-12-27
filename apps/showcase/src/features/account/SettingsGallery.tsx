import {
  Button,
  Card,
  CardContent,
  CardHeader,
  createThemedStyles,
  McpConnectionsPanel,
  OAuthConsentCard,
  SettingsGroup,
  SettingsRow,
  Switch,
  Text,
  ThemeProvider,
  ThemeSelector,
  useTheme,
  useToast,
  type ThemeAppearance,
} from "@phouse/ui";
import Bell from "lucide-react-native/icons/bell";
import Languages from "lucide-react-native/icons/languages";
import LogOut from "lucide-react-native/icons/log-out";
import SunMoon from "lucide-react-native/icons/sun-moon";
import { useState } from "react";
import { View } from "react-native";
import { Page, Section } from "../../components/Page";
import {
  consentScopes,
  endpointUrl,
  pause,
  sampleClients,
} from "./mockAccount";

export const SettingsGallery = () => (
  <Page
    title="Settings & AI access"
    description="One person's settings, the AI apps they connected, and the page where they agree to a new one."
  >
    <Section
      title="SettingsGroup, SettingsRow and ThemeSelector"
      description="Turn on Email alerts: the first save fails, and the row says so. System follows this device."
    >
      <Settings />
    </Section>
    <Section
      title="McpConnectionsPanel"
      description="Copy the address, or revoke an app. Revoking asks first."
    >
      <Connections />
    </Section>
    <Section
      title="OAuthConsentCard"
      description="What can change or delete things stands out and comes first. Deleting needs a second yes."
    >
      <Consent />
    </Section>
  </Page>
);

const Settings = () => {
  const styles = useStyles();
  const toast = useToast();
  const [appearance, setAppearance] = useState<ThemeAppearance>("system");
  const [alerts, setAlerts] = useState(false);
  const [saves, setSaves] = useState(0);
  const [error, setError] = useState<string>();
  const [isSaving, setSaving] = useState(false);
  const changeAlerts = async (next: boolean) => {
    setSaving(true);
    setError(undefined);
    setAlerts(next);
    await pause(500);
    setSaving(false);
    setSaves((count) => count + 1);
    if (saves > 0) return;
    setAlerts(!next);
    setError("That was not saved. Try again.");
  };
  return (
    <View style={styles.stack}>
      <SettingsGroup
        title="General"
        footer="These settings follow you to every device."
      >
        <SettingsRow
          icon={Languages}
          label="Language"
          value="English"
          onPress={() =>
            toast.show({ title: "Nothing to change in this demo" })
          }
        />
        <SettingsRow
          icon={Bell}
          label="Email alerts"
          description="A note when a job is late"
          error={error}
          accessory={
            <Switch
              hideLabel
              label="Email alerts"
              value={alerts}
              onValueChange={(next) => void changeAlerts(next)}
              disabled={isSaving}
              testID="alerts-switch"
            />
          }
        />
        <SettingsRow
          icon={SunMoon}
          label="Appearance"
          description="Changes the preview below"
        >
          <ThemeSelector
            value={appearance}
            onValueChange={setAppearance}
            fullWidth
          />
        </SettingsRow>
      </SettingsGroup>
      <ThemeProvider preset="executiveLight" appearance={appearance}>
        <AppearancePreview />
      </ThemeProvider>
      <SettingsGroup>
        <SettingsRow
          icon={LogOut}
          label="Sign out"
          destructive
          onPress={() => toast.show({ title: "You stay in this demo" })}
        />
      </SettingsGroup>
    </View>
  );
};

/** An app of its own, so the page around it keeps the visitor's theme. */
const AppearancePreview = () => {
  const { theme } = useTheme();
  return (
    <View testID={`preview-${theme.scheme}`}>
      <Card>
        <CardHeader title={theme.label} subtitle="3 jobs today" />
        <CardContent>
          <Text tone="muted">
            Presets know their light and dark side. Give a custom theme its
            other side with alternatePreset.
          </Text>
        </CardContent>
      </Card>
    </View>
  );
};

const Connections = () => {
  const styles = useStyles();
  const [clients, setClients] = useState(sampleClients);
  return (
    <View style={styles.stack}>
      <McpConnectionsPanel
        endpointUrl={endpointUrl}
        status={clients.length > 0 ? "connected" : "disconnected"}
        clients={clients}
        onRevoke={async ({ id }) => {
          await pause(500);
          setClients((current) => current.filter((item) => item.id !== id));
        }}
      />
      {clients.length < sampleClients.length && (
        <View style={styles.start}>
          <Button
            size="sm"
            variant="ghost"
            onPress={() => setClients(sampleClients)}
          >
            Bring the apps back
          </Button>
        </View>
      )}
    </View>
  );
};

const Consent = () => {
  const styles = useStyles();
  const [round, setRound] = useState(0);
  return (
    <View style={styles.stack}>
      <OAuthConsentCard
        key={round}
        client={{
          name: "Claude",
          subtitle: "It wants to work with your Harbor Repair account.",
          redirectHost: "claude.ai",
        }}
        scopes={consentScopes}
        account={{ name: "Dana Reyes", email: "dana@example.com" }}
        onApprove={() => pause()}
        onDeny={() => pause()}
        style={styles.consent}
      />
      <View style={styles.start}>
        <Button
          size="sm"
          variant="ghost"
          onPress={() => setRound((current) => current + 1)}
        >
          Start over
        </Button>
      </View>
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  stack: { gap: spacing.xl, maxWidth: 640 },
  start: { alignItems: "flex-start" },
  consent: { alignSelf: "flex-start" },
}));

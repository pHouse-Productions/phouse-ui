import {
  AuthScreen,
  Button,
  createThemedStyles,
  PasskeyList,
  SegmentedControl,
  Text,
  useToast,
  type PasskeyResult,
} from "@phouse/ui";
import { useState } from "react";
import { View } from "react-native";
import { BrandMark } from "../../components/BrandMark";
import { Page, Section } from "../../components/Page";
import { app } from "../../config/app";
import {
  checkCode,
  demoCode,
  pause,
  samplePasskeys,
  shortDemoCode,
} from "./mockAccount";

const outcomes = [
  { value: "cancelled", label: "Canceled" },
  { value: "unsupported", label: "Not supported" },
  { value: "ok", label: "Works" },
] as const;
type Outcome = PasskeyResult["status"];

/** Plays a passkey prompt that ends the way the visitor picked. */
const usePasskeyDemo = () => {
  const [outcome, setOutcome] = useState<Outcome>("cancelled");
  return {
    outcome,
    prompt: async (): Promise<PasskeyResult> => {
      await pause(500);
      return { status: outcome };
    },
    control: (
      <View style={{ gap: 6 }}>
        <Text variant="label">The passkey prompt</Text>
        <SegmentedControl
          aria-label="How the passkey prompt ends"
          options={outcomes}
          value={outcome}
          onValueChange={setOutcome}
          size="sm"
        />
      </View>
    ),
  };
};

export const SignInGallery = () => (
  <Page
    title="Sign-in & passkeys"
    description="An emailed code, a passkey, and the list of passkeys in someone's account. Bring your own auth service. Nothing is sent from here."
  >
    <Section
      title="AuthScreen and OtpInput"
      description={`Type any address, then the code ${demoCode}, or ${shortDemoCode} and Enter. Paste works from any box. A canceled passkey is a note, not an error.`}
    >
      <SignIn />
    </Section>
    <Section
      title="PasskeyList"
      description="Rename one with the pencil. Removing one asks first. Adding one uses the same prompt."
    >
      <Passkeys />
    </Section>
  </Page>
);

const SignIn = () => {
  const styles = useStyles();
  const passkey = usePasskeyDemo();
  const [round, setRound] = useState(0);
  return (
    <View style={styles.stack}>
      <View style={styles.controls}>
        {passkey.control}
        <Button
          size="sm"
          variant="ghost"
          onPress={() => setRound((current) => current + 1)}
          testID="auth-restart"
        >
          Start over
        </Button>
      </View>
      <AuthScreen
        key={round}
        brand={{
          title: "Sign in to Harbor Repair",
          subtitle: "Your crew's jobs, quotes and visits.",
          logo: <BrandMark />,
        }}
        onSendCode={() => pause()}
        onVerify={(_email, code) => checkCode(code)}
        onPasskey={passkey.prompt}
        minCodeLength={shortDemoCode.length}
        passkeyAutofill
        footer={
          <Text variant="caption" tone="subtle" align="center">
            {`A demo by ${app.name}. No account is needed.`}
          </Text>
        }
      />
    </View>
  );
};

const Passkeys = () => {
  const styles = useStyles();
  const toast = useToast();
  const passkey = usePasskeyDemo();
  const [passkeys, setPasskeys] = useState(samplePasskeys);
  return (
    <View style={styles.stack}>
      {passkey.control}
      <PasskeyList
        passkeys={passkeys}
        onAdd={async () => {
          const result = await passkey.prompt();
          if (result.status === "ok")
            setPasskeys((current) => [
              ...current,
              {
                id: `new-${Date.now()}`,
                name: "This device",
                createdLabel: "just now",
              },
            ]);
          return result;
        }}
        onRename={async (id, name) => {
          await pause(500);
          setPasskeys((current) =>
            current.map((item) => (item.id === id ? { ...item, name } : item)),
          );
        }}
        onRemove={async ({ id, name }) => {
          await pause(500);
          setPasskeys((current) => current.filter((item) => item.id !== id));
          toast.show({ tone: "success", title: `${name} removed` });
        }}
      />
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  stack: { gap: spacing.lg, maxWidth: 640 },
  controls: {
    alignItems: "flex-end",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between",
  },
}));

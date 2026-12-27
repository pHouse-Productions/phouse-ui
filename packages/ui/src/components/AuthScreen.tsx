import KeyRound from "lucide-react-native/icons/key-round";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { View, type TextInputInstance } from "react-native";
import { z } from "zod";
import { useAsyncAction } from "../hooks/useAsyncAction";
import { useCountdown } from "../hooks/useCountdown";
import { usePasskeyAction } from "../hooks/usePasskeyAction";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { webProps } from "../platform/web";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { Collapsible } from "./Collapsible";
import { HeightTransition } from "./HeightTransition";
import { Input } from "./Input";
import { OtpInput } from "./OtpInput";
import type { PasskeyAction } from "./passkeyModel";
import { Presence } from "./Presence";
import { Heading, Text } from "./Text";

export type AuthScreenProps = SlotProps<"AuthScreen"> & {
  brand: { title: string; subtitle?: string; logo?: ReactNode };
  /** Emails a code. A rejected promise shows its message. */
  onSendCode: (email: string) => void | Promise<void>;
  /** Checks the code and signs the person in. */
  onVerify: (email: string, code: string) => void | Promise<void>;
  /**
   * Opens the passkey prompt. Resolve to `{ status: "cancelled" }` or
   * `{ status: "unsupported" }` for a calm note instead of an error.
   */
  onPasskey?: PasskeyAction;
  footer?: ReactNode;
  initialEmail?: string;
  /** Digits in the code. Defaults to 6. */
  codeLength?: number;
  /**
   * The shortest code people can send, when some have fewer digits than `codeLength`.
   * Only a full code is sent by itself. Defaults to `codeLength`.
   */
  minCodeLength?: number;
  /**
   * Lets a browser offer saved passkeys in the email field. Your app starts the request
   * itself, with `mediation: "conditional"`.
   */
  passkeyAutofill?: boolean;
  /** Wait before another code can be sent. Defaults to 30. */
  resendSeconds?: number;
};

// `z.email()` is new in Zod 4. This form works in Zod 3 too.
const EmailSchema = z.string().email();

type Task = "send" | "verify" | "passkey";

const formatWait = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * Sign-in with an emailed code, and a passkey if you offer one. It calls your
 * functions and knows no auth service. Put it in a `KeyboardSafeView` to fill a
 * screen.
 */
export const AuthScreen = ({
  brand,
  onSendCode,
  onVerify,
  onPasskey,
  footer,
  initialEmail = "",
  codeLength = 6,
  minCodeLength = codeLength,
  passkeyAutofill = false,
  resendSeconds = 30,
  styles: slotStyles,
  style,
}: AuthScreenProps) => {
  const { density, motion, spacing } = useTheme();
  const gap = getDensityScale(density).space(spacing.lg);
  const styles = useStyles();
  const slot = useSlots("AuthScreen", slotStyles);
  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState<string>();
  /** The address the code went to. Null on the first step. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [task, setTask] = useState<Task | null>(null);
  const [isSignedIn, setSignedIn] = useState(false);
  const signedIn = useRef(false);
  // One lock for all three ways in, so two of them never run together.
  const action = useAsyncAction();
  const passkey = usePasskeyAction(
    action,
    "The passkey did not work. Try again, or use an email code.",
  );
  const countdown = useCountdown();

  const emailRef = useRef<TextInputInstance>(null);
  const [returned, setReturned] = useState(false);
  useEffect(() => {
    // Waits until the field can be edited again.
    if (returned) emailRef.current?.focus();
  }, [returned]);

  const finish = () => {
    signedIn.current = true;
    setSignedIn(true);
  };
  const clearMessages = () => {
    action.clearError();
    passkey.clearNotice();
  };
  const send = async (address: string) => {
    if (signedIn.current) return;
    passkey.clearNotice();
    setTask("send");
    const sent = await action.run(
      () => onSendCode(address),
      "The code was not sent. Try again.",
    );
    if (!sent.ok) return;
    setSentTo(address);
    setReturned(false);
    setCode("");
    countdown.start(resendSeconds);
  };
  const submitEmail = () => {
    const parsed = EmailSchema.safeParse(email.trim());
    if (!parsed.success) {
      setEmailError("Enter an email address like name@example.com");
      return;
    }
    void send(parsed.data);
  };
  const shortestCode = Math.max(1, Math.min(minCodeLength, codeLength));
  const verify = async (digits: string) => {
    if (sentTo === null || digits.length < shortestCode || signedIn.current)
      return;
    passkey.clearNotice();
    setTask("verify");
    const verified = await action.run(
      () => onVerify(sentTo, digits),
      "That code did not work. Check it and try again.",
    );
    if (verified.ok) finish();
  };
  const signInWithPasskey = async (prompt: PasskeyAction) => {
    if (signedIn.current) return;
    setTask("passkey");
    if (await passkey.prompt(prompt)) finish();
  };
  const changeEmail = () => {
    setSentTo(null);
    setCode("");
    setReturned(true);
    countdown.stop();
    clearMessages();
  };

  const isBusy = action.isPending || isSignedIn;
  const isRunning = (name: Task) => action.isPending && task === name;
  const codeError = task === "verify" ? action.error : null;
  const formError = task === "verify" ? null : action.error;
  const onCodeStep = sentTo !== null;
  // The first step is in place. Later ones slide in from the side they are on.
  const [hasMoved, setMoved] = useState(false);
  if (onCodeStep && !hasMoved) setMoved(true);

  return (
    <View style={slot("root", styles.root, style)} testID="auth-screen">
      <Card padding="lg" style={slot("card", styles.card)}>
        <CardContent style={slot("form", styles.form)}>
          <View style={slot("brand", styles.brand)}>
            {brand.logo}
            <Heading level={1} variant="title" style={slot("title")}>
              {brand.title}
            </Heading>
            {brand.subtitle && (
              <Text tone="muted" style={slot("subtitle")}>
                {brand.subtitle}
              </Text>
            )}
          </View>

          <View style={styles.email}>
            <Input
              ref={emailRef}
              label="Email"
              value={email}
              onChangeText={(next) => {
                setEmail(next);
                setEmailError(undefined);
                clearMessages();
              }}
              error={emailError}
              disabled={onCodeStep || isBusy}
              placeholder="name@example.com"
              inputMode="email"
              autoCapitalize="none"
              autoComplete="email"
              {...(passkeyAutofill &&
                webProps({ autoComplete: "username webauthn" }))}
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="send"
              submitBehavior="submit"
              onSubmitEditing={submitEmail}
              testID="auth-email"
            />
            <Collapsible open={onCodeStep} gap={spacing.xs} unmountOnCollapse>
              {onCodeStep && (
                <View style={styles.link}>
                  <Button
                    size="sm"
                    variant="ghost"
                    onPress={changeEmail}
                    disabled={isBusy}
                    testID="auth-change-email"
                  >
                    Change email
                  </Button>
                </View>
              )}
            </Collapsible>
          </View>

          <HeightTransition step={onCodeStep}>
            <Presence
              key={onCodeStep ? "code" : "email"}
              visible
              animateOnMount={hasMoved}
              from={{
                opacity: 0,
                translateX: onCodeStep
                  ? motion.distance.slide
                  : -motion.distance.slide,
              }}
              style={styles.step}
            >
              {onCodeStep ? (
                <>
                  <OtpInput
                    label={
                      shortestCode < codeLength
                        ? `Code, ${shortestCode} to ${codeLength} digits`
                        : `${codeLength}-digit code`
                    }
                    helperText="We emailed it to you. It can take a minute."
                    length={codeLength}
                    minLength={shortestCode}
                    value={code}
                    onValueChange={(next) => {
                      setCode(next);
                      clearMessages();
                    }}
                    onComplete={(digits) => void verify(digits)}
                    error={codeError ?? undefined}
                    disabled={isBusy}
                    autoFocus
                    testID="auth-code"
                  />
                  <Button
                    fullWidth
                    onPress={() => void verify(code)}
                    loading={isRunning("verify")}
                    disabled={
                      code.length < shortestCode ||
                      (isBusy && !isRunning("verify"))
                    }
                    testID="auth-verify"
                  >
                    Sign in
                  </Button>
                  <Button
                    fullWidth
                    variant="outline"
                    onPress={() => void send(sentTo)}
                    loading={isRunning("send")}
                    disabled={
                      countdown.secondsLeft > 0 ||
                      (isBusy && !isRunning("send"))
                    }
                    testID="auth-resend"
                  >
                    {countdown.secondsLeft > 0
                      ? `Send again in ${formatWait(countdown.secondsLeft)}`
                      : "Send a new code"}
                  </Button>
                </>
              ) : (
                <Button
                  fullWidth
                  onPress={submitEmail}
                  loading={isRunning("send")}
                  disabled={isBusy && !isRunning("send")}
                  testID="auth-send"
                >
                  Email me a code
                </Button>
              )}
            </Presence>
          </HeightTransition>

          {onPasskey && (
            <>
              <View style={slot("divider", styles.divider)}>
                <View style={styles.line} />
                <Text variant="caption" tone="subtle">
                  or
                </Text>
                <View style={styles.line} />
              </View>
              <Button
                fullWidth
                variant="outline"
                leftIcon={KeyRound}
                onPress={() => void signInWithPasskey(onPasskey)}
                loading={isRunning("passkey")}
                disabled={isBusy && !isRunning("passkey")}
                testID="auth-passkey"
              >
                Use a passkey
              </Button>
            </>
          )}

          <Collapsible
            open={passkey.notice !== null}
            gap={gap}
            unmountOnCollapse
          >
            {passkey.notice && (
              <Banner tone="info" title={passkey.notice.title}>
                {passkey.notice.message}
              </Banner>
            )}
          </Collapsible>
          <Collapsible open={Boolean(formError)} gap={gap} unmountOnCollapse>
            {formError && <Banner tone="danger" title={formError} />}
          </Collapsible>
          <Collapsible open={isSignedIn} gap={gap} unmountOnCollapse>
            {isSignedIn && <Banner tone="success" title="You are signed in" />}
          </Collapsible>
        </CardContent>
      </Card>
      {footer && <View style={slot("footer", styles.footer)}>{footer}</View>}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, spacing }) => {
    const { space } = getDensityScale(density);
    return {
      root: {
        alignItems: "center",
        flexGrow: 1,
        gap: spacing.lg,
        justifyContent: "center",
        paddingVertical: space(spacing.xl),
      },
      card: { maxWidth: 420, width: "100%" },
      form: { gap: space(spacing.lg) },
      step: { gap: space(spacing.lg) },
      brand: { gap: spacing.xs },
      email: { gap: spacing.xs },
      link: { alignItems: "flex-start" },
      divider: { alignItems: "center", flexDirection: "row", gap: spacing.md },
      line: { backgroundColor: colors.border, flex: 1, height: borders.width },
      footer: { alignItems: "center", maxWidth: 420, width: "100%" },
    };
  },
);

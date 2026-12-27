"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import KeyRound from "lucide-react-native/icons/key-round";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { z } from "zod";
import { useAsyncAction } from "../hooks/useAsyncAction.js";
import { useCountdown } from "../hooks/useCountdown.js";
import { usePasskeyAction } from "../hooks/usePasskeyAction.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { webProps } from "../platform/web.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Card, CardContent } from "./Card.js";
import { Collapsible } from "./Collapsible.js";
import { HeightTransition } from "./HeightTransition.js";
import { Input } from "./Input.js";
import { OtpInput } from "./OtpInput.js";
import { Presence } from "./Presence.js";
import { Heading, Text } from "./Text.js";
// `z.email()` is new in Zod 4. This form works in Zod 3 too.
const EmailSchema = z.string().email();
const formatWait = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
/**
 * Sign-in with an emailed code, and a passkey if you offer one. It calls your
 * functions and knows no auth service. Put it in a `KeyboardSafeView` to fill a
 * screen.
 */
export const AuthScreen = ({ brand, onSendCode, onVerify, onPasskey, footer, initialEmail = "", codeLength = 6, minCodeLength = codeLength, passkeyAutofill = false, resendSeconds = 30, styles: slotStyles, style, }) => {
    const { density, motion, spacing } = useTheme();
    const gap = getDensityScale(density).space(spacing.lg);
    const styles = useStyles();
    const slot = useSlots("AuthScreen", slotStyles);
    const [email, setEmail] = useState(initialEmail);
    const [emailError, setEmailError] = useState();
    /** The address the code went to. Null on the first step. */
    const [sentTo, setSentTo] = useState(null);
    const [code, setCode] = useState("");
    const [task, setTask] = useState(null);
    const [isSignedIn, setSignedIn] = useState(false);
    const signedIn = useRef(false);
    // One lock for all three ways in, so two of them never run together.
    const action = useAsyncAction();
    const passkey = usePasskeyAction(action, "The passkey did not work. Try again, or use an email code.");
    const countdown = useCountdown();
    const emailRef = useRef(null);
    const [returned, setReturned] = useState(false);
    useEffect(() => {
        // Waits until the field can be edited again.
        if (returned)
            emailRef.current?.focus();
    }, [returned]);
    const finish = () => {
        signedIn.current = true;
        setSignedIn(true);
    };
    const clearMessages = () => {
        action.clearError();
        passkey.clearNotice();
    };
    const send = async (address) => {
        if (signedIn.current)
            return;
        passkey.clearNotice();
        setTask("send");
        const sent = await action.run(() => onSendCode(address), "The code was not sent. Try again.");
        if (!sent.ok)
            return;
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
    const verify = async (digits) => {
        if (sentTo === null || digits.length < shortestCode || signedIn.current)
            return;
        passkey.clearNotice();
        setTask("verify");
        const verified = await action.run(() => onVerify(sentTo, digits), "That code did not work. Check it and try again.");
        if (verified.ok)
            finish();
    };
    const signInWithPasskey = async (prompt) => {
        if (signedIn.current)
            return;
        setTask("passkey");
        if (await passkey.prompt(prompt))
            finish();
    };
    const changeEmail = () => {
        setSentTo(null);
        setCode("");
        setReturned(true);
        countdown.stop();
        clearMessages();
    };
    const isBusy = action.isPending || isSignedIn;
    const isRunning = (name) => action.isPending && task === name;
    const codeError = task === "verify" ? action.error : null;
    const formError = task === "verify" ? null : action.error;
    const onCodeStep = sentTo !== null;
    // The first step is in place. Later ones slide in from the side they are on.
    const [hasMoved, setMoved] = useState(false);
    if (onCodeStep && !hasMoved)
        setMoved(true);
    return (_jsxs(View, { style: slot("root", styles.root, style), testID: "auth-screen", children: [_jsx(Card, { padding: "lg", style: slot("card", styles.card), children: _jsxs(CardContent, { style: slot("form", styles.form), children: [_jsxs(View, { style: slot("brand", styles.brand), children: [brand.logo, _jsx(Heading, { level: 1, variant: "title", style: slot("title"), children: brand.title }), brand.subtitle && (_jsx(Text, { tone: "muted", style: slot("subtitle"), children: brand.subtitle }))] }), _jsxs(View, { style: styles.email, children: [_jsx(Input, { ref: emailRef, label: "Email", value: email, onChangeText: (next) => {
                                        setEmail(next);
                                        setEmailError(undefined);
                                        clearMessages();
                                    }, error: emailError, disabled: onCodeStep || isBusy, placeholder: "name@example.com", inputMode: "email", autoCapitalize: "none", autoComplete: "email", ...(passkeyAutofill &&
                                        webProps({ autoComplete: "username webauthn" })), autoCorrect: false, textContentType: "emailAddress", returnKeyType: "send", submitBehavior: "submit", onSubmitEditing: submitEmail, testID: "auth-email" }), _jsx(Collapsible, { open: onCodeStep, gap: spacing.xs, unmountOnCollapse: true, children: onCodeStep && (_jsx(View, { style: styles.link, children: _jsx(Button, { size: "sm", variant: "ghost", onPress: changeEmail, disabled: isBusy, testID: "auth-change-email", children: "Change email" }) })) })] }), _jsx(HeightTransition, { step: onCodeStep, children: _jsx(Presence, { visible: true, animateOnMount: hasMoved, from: {
                                    opacity: 0,
                                    translateX: onCodeStep
                                        ? motion.distance.slide
                                        : -motion.distance.slide,
                                }, style: styles.step, children: onCodeStep ? (_jsxs(_Fragment, { children: [_jsx(OtpInput, { label: shortestCode < codeLength
                                                ? `Code, ${shortestCode} to ${codeLength} digits`
                                                : `${codeLength}-digit code`, helperText: "We emailed it to you. It can take a minute.", length: codeLength, minLength: shortestCode, value: code, onValueChange: (next) => {
                                                setCode(next);
                                                clearMessages();
                                            }, onComplete: (digits) => void verify(digits), error: codeError ?? undefined, disabled: isBusy, autoFocus: true, testID: "auth-code" }), _jsx(Button, { fullWidth: true, onPress: () => void verify(code), loading: isRunning("verify"), disabled: code.length < shortestCode ||
                                                (isBusy && !isRunning("verify")), testID: "auth-verify", children: "Sign in" }), _jsx(Button, { fullWidth: true, variant: "outline", onPress: () => void send(sentTo), loading: isRunning("send"), disabled: countdown.secondsLeft > 0 ||
                                                (isBusy && !isRunning("send")), testID: "auth-resend", children: countdown.secondsLeft > 0
                                                ? `Send again in ${formatWait(countdown.secondsLeft)}`
                                                : "Send a new code" })] })) : (_jsx(Button, { fullWidth: true, onPress: submitEmail, loading: isRunning("send"), disabled: isBusy && !isRunning("send"), testID: "auth-send", children: "Email me a code" })) }, onCodeStep ? "code" : "email") }), onPasskey && (_jsxs(_Fragment, { children: [_jsxs(View, { style: slot("divider", styles.divider), children: [_jsx(View, { style: styles.line }), _jsx(Text, { variant: "caption", tone: "subtle", children: "or" }), _jsx(View, { style: styles.line })] }), _jsx(Button, { fullWidth: true, variant: "outline", leftIcon: KeyRound, onPress: () => void signInWithPasskey(onPasskey), loading: isRunning("passkey"), disabled: isBusy && !isRunning("passkey"), testID: "auth-passkey", children: "Use a passkey" })] })), _jsx(Collapsible, { open: passkey.notice !== null, gap: gap, unmountOnCollapse: true, children: passkey.notice && (_jsx(Banner, { tone: "info", title: passkey.notice.title, children: passkey.notice.message })) }), _jsx(Collapsible, { open: Boolean(formError), gap: gap, unmountOnCollapse: true, children: formError && _jsx(Banner, { tone: "danger", title: formError }) }), _jsx(Collapsible, { open: isSignedIn, gap: gap, unmountOnCollapse: true, children: isSignedIn && _jsx(Banner, { tone: "success", title: "You are signed in" }) })] }) }), footer && _jsx(View, { style: slot("footer", styles.footer), children: footer })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, spacing }) => {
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
});

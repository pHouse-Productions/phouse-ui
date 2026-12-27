// @vitest-environment happy-dom
import { act, StrictMode, useState } from "react";
import { Platform } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AuthScreen,
  OtpInput,
  PasskeyList,
  toPasskeyResult,
  UIProvider,
  type AuthScreenProps,
  type OtpInputProps,
  type PasskeyListProps,
} from "../index";
import { createDeferred } from "../testing/deferred";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import { focus, press, pressKey, render, type } from "../testing/render";
import { readCode } from "./otpModel";

const button = (id: string) => getTestId(id);
const isOff = (id: string) =>
  button(id).getAttribute("aria-disabled") === "true" ||
  button(id).hasAttribute("disabled");
const alerts = () =>
  [...document.querySelectorAll('[role="alert"]')].map(
    (element) => element.textContent,
  );
const input = (id: string): HTMLInputElement => {
  const element = getTestId(id);
  if (!(element instanceof HTMLInputElement)) throw new Error("Not an input");
  return element;
};
const paste = (id: string, text: string) =>
  act(() => {
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.assign(event, { clipboardData: { getData: () => text } });
    input(id).dispatchEvent(event);
  });

describe("readCode", () => {
  it("keeps digits and starts over for a whole code", () => {
    expect(readCode("12a", "1", 6)).toBe("12");
    expect(readCode("12 345-678", "12", 6)).toBe("345678");
    expect(readCode("1234567", "123456", 6)).toBe("123456");
  });
});

describe("OtpInput", () => {
  const { OS } = Platform;
  afterEach(() => {
    Platform.OS = OS;
  });
  const setup = (props: Partial<OtpInputProps> = {}, initial = "") => {
    const onComplete = vi.fn();
    const Form = () => {
      const [value, setValue] = useState(initial);
      return (
        <UIProvider>
          <OtpInput
            value={value}
            onValueChange={setValue}
            onComplete={onComplete}
            testID="code"
            {...props}
          />
        </UIProvider>
      );
    };
    render(<Form />);
    return onComplete;
  };
  const activeSlot = () =>
    [...document.querySelectorAll('[data-testid^="otp-slot"]')].findIndex(
      (element) => element.getAttribute("data-testid") === "otp-slot-active",
    );

  it.each([
    ["web", "one-time-code"],
    ["ios", "one-time-code"],
    ["android", "sms-otp"],
  ] as const)("asks %s to fill in the code", (os, hint) => {
    Platform.OS = os;
    setup();
    expect(input("code").getAttribute("autocomplete")).toBe(hint);
  });

  it("pastes a whole code over a half-typed one, without the noise", () => {
    const onComplete = setup({}, "91");
    focus(input("code"));
    paste("code", "Code: 123-456");
    expect(input("code").value).toBe("123456");
    expect(onComplete).toHaveBeenCalledExactlyOnceWith("123456");
  });

  it("submits the same code once, until the field was empty", () => {
    const onComplete = setup();
    type(input("code"), "123456");
    type(input("code"), "12345");
    type(input("code"), "123456");
    expect(onComplete).toHaveBeenCalledOnce();
    type(input("code"), "");
    type(input("code"), "123456");
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it("moves with the arrows, replaces a digit and deletes backward", () => {
    setup({}, "1234");
    focus(input("code"));
    expect(activeSlot()).toBe(4);
    pressKey("ArrowLeft", input("code"));
    pressKey("ArrowLeft", input("code"));
    expect(activeSlot()).toBe(2);
    pressKey("9", input("code"));
    expect(input("code").value).toBe("1294");
    expect(activeSlot()).toBe(3);
    pressKey("Backspace", input("code"));
    expect(input("code").value).toBe("129");
    expect(activeSlot()).toBe(2);
    pressKey("Backspace", input("code"));
    pressKey("Backspace", input("code"));
    expect(input("code").value).toBe("1");
    expect(activeSlot()).toBe(0);
    pressKey("Backspace", input("code"));
    pressKey("Backspace", input("code"));
    expect(input("code").value).toBe("");
  });

  it("clears a full code from the first box and takes a new one", () => {
    setup({}, "1234");
    focus(input("code"));
    for (let index = 0; index < 4; index++)
      pressKey("ArrowLeft", input("code"));
    expect(activeSlot()).toBe(0);
    for (let index = 0; index < 5; index++)
      pressKey("Backspace", input("code"));
    expect(input("code").value).toBe("");
    expect(activeSlot()).toBe(0);
  });

  it("completes a retyped code once, at its last digit", () => {
    const onComplete = vi.fn();
    setup({ onComplete }, "999999");
    focus(input("code"));
    pressKey("Home", input("code"));
    for (const digit of "12345") pressKey(digit, input("code"));
    expect(onComplete).not.toHaveBeenCalled();
    pressKey("6", input("code"));
    expect(onComplete.mock.calls).toEqual([["123456"]]);
  });

  it("says what is wrong", () => {
    setup({ error: "Wrong code" });
    expect(alerts()).toEqual(["Wrong code"]);
    expect(input("code").getAttribute("aria-invalid")).toBe("true");
  });
});

describe("toPasskeyResult", () => {
  it("tells a closed prompt from a failure", () => {
    const named = (name: string) => Object.assign(new Error("x"), { name });
    expect(toPasskeyResult(named("NotAllowedError"))).toEqual({
      status: "cancelled",
    });
    expect(toPasskeyResult(named("NotSupportedError"))).toEqual({
      status: "unsupported",
    });
    expect(toPasskeyResult({ code: "ERR_CANCELED" })).not.toBeNull();
    expect(toPasskeyResult(new Error("x"))).toBeNull();
    expect(toPasskeyResult(null)).toBeNull();
  });
});

describe("AuthScreen", () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  const setup = (props: Partial<AuthScreenProps> = {}) => {
    const onSendCode = vi.fn(async () => undefined);
    const onVerify = vi.fn(async () => undefined);
    const all = {
      brand: { title: "Welcome" },
      onSendCode,
      onVerify,
      ...props,
    };
    render(
      <UIProvider>
        <AuthScreen {...all} />
      </UIProvider>,
    );
    return { onSendCode, onVerify };
  };
  const flush = () => act(async () => vi.advanceTimersByTimeAsync(0));
  const sendCode = async () => {
    type(input("auth-email"), "sam@example.com");
    press(button("auth-send"));
    await flush();
  };

  it("checks the address before it sends anything", () => {
    const { onSendCode } = setup();
    type(input("auth-email"), "sam@");
    press(button("auth-send"));
    expect(onSendCode).not.toHaveBeenCalled();
    expect(alerts()).toHaveLength(1);
  });

  it("locks the email, counts down 30 seconds, then sends again", async () => {
    vi.useFakeTimers();
    const { onSendCode } = setup();
    await sendCode();
    expect(onSendCode).toHaveBeenCalledExactlyOnceWith("sam@example.com");
    expect(input("auth-email").readOnly).toBe(true);
    expect(button("auth-resend").textContent).toBe("Send again in 0:30");
    expect(isOff("auth-resend")).toBe(true);
    await act(async () => vi.advanceTimersByTimeAsync(1000));
    expect(button("auth-resend").textContent).toBe("Send again in 0:29");
    await act(async () => vi.advanceTimersByTimeAsync(29_000));
    expect(isOff("auth-resend")).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    press(button("auth-resend"));
    await flush();
    expect(onSendCode).toHaveBeenCalledTimes(2);
    expect(isOff("auth-resend")).toBe(true);
  });

  it("goes back to the email with the code and the error gone", async () => {
    vi.useFakeTimers();
    setup({
      onVerify: async () => {
        throw new Error("Wrong code");
      },
    });
    await sendCode();
    type(input("auth-code"), "123456");
    await flush();
    expect(alerts()).toEqual(["Wrong code"]);
    press(button("auth-change-email"));
    expect(queryTestId("auth-code")).toBeNull();
    expect(alerts()).toEqual([]);
    expect(input("auth-email").readOnly).toBe(false);
    expect(document.activeElement).toBe(input("auth-email"));
    await sendCode();
    expect(input("auth-code").value).toBe("");
  });

  it("stops the countdown when it leaves the screen", async () => {
    vi.useFakeTimers();
    const view = render(
      <UIProvider>
        <AuthScreen
          brand={{ title: "Hi" }}
          onSendCode={() => undefined}
          onVerify={() => undefined}
        />
      </UIProvider>,
    );
    await sendCode();
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    view.rerender(null);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("sends, verifies and prompts once, however often it is pressed", async () => {
    const sending = createDeferred();
    const onSendCode = vi.fn(() => sending.promise);
    const verifying = createDeferred();
    const onVerify = vi.fn(() => verifying.promise);
    const onPasskey = vi.fn(async () => undefined);
    setup({ onSendCode, onVerify, onPasskey });
    type(input("auth-email"), "sam@example.com");
    act(() => {
      button("auth-send").click();
      button("auth-send").click();
      button("auth-passkey").click();
    });
    expect(onSendCode).toHaveBeenCalledOnce();
    expect(onPasskey).not.toHaveBeenCalled();
    await sending.resolve();
    type(input("auth-code"), "123456");
    press(button("auth-verify"));
    expect(onVerify).toHaveBeenCalledExactlyOnceWith(
      "sam@example.com",
      "123456",
    );
    await verifying.resolve();
    press(button("auth-verify"));
    expect(onVerify).toHaveBeenCalledOnce();
  });

  it.each([
    ["cancelled", "Passkey canceled"],
    ["unsupported", "Passkeys do not work here"],
  ] as const)(
    "shows %s as a note, never as an error",
    async (status, title) => {
      setup({ onPasskey: async () => ({ status }) });
      press(button("auth-passkey"));
      await wait();
      expect(alerts()).toEqual([]);
      expect(
        [...document.querySelectorAll('[role="status"]')].some((element) =>
          element.textContent?.includes(title),
        ),
      ).toBe(true);
    },
  );

  it("reads a closed browser prompt as canceled, and shows a real failure", async () => {
    const closed = Object.assign(new Error("denied"), {
      name: "NotAllowedError",
    });
    const onPasskey = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(closed)
      .mockRejectedValueOnce(new Error("Server down"));
    setup({ onPasskey });
    press(button("auth-passkey"));
    await wait();
    expect(alerts()).toEqual([]);
    press(button("auth-passkey"));
    await wait();
    expect(alerts()).toEqual(["Server down"]);
  });
});

describe("PasskeyList", () => {
  const laptop = { id: "a", name: "Laptop", createdLabel: "Mar 3, 2026" };
  const setup = (props: Partial<PasskeyListProps> = {}) =>
    render(
      <UIProvider>
        <PasskeyList passkeys={[laptop]} {...props} />
      </UIProvider>,
    );

  it("removes only after a person confirms", async () => {
    const onRemove = vi.fn(async () => undefined);
    setup({ onRemove });
    press(button("passkey-remove-a"));
    expect(onRemove).not.toHaveBeenCalled();
    press(button("confirm-action"));
    await wait(200);
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(laptop);
    expect(queryTestId("confirm-action")).toBeNull();
  });

  it("adds once, and shows a closed prompt as a note", async () => {
    const adding = createDeferred<{ status: "cancelled" }>();
    const onAdd = vi.fn(() => adding.promise);
    setup({ onAdd, passkeys: [] });
    expect(getTestId("passkey-list").textContent).toContain("No passkeys yet");
    act(() => {
      button("passkey-add").click();
      button("passkey-add").click();
    });
    expect(onAdd).toHaveBeenCalledOnce();
    await adding.resolve({ status: "cancelled" });
    expect(alerts()).toEqual([]);
    expect(getRole("button", "Dismiss Passkey canceled")).toBeDefined();
  });

  it("shows why adding failed", async () => {
    setup({
      onAdd: async () => {
        throw new Error("Limit reached");
      },
    });
    press(button("passkey-add"));
    await wait();
    expect(alerts()).toEqual(["Limit reached"]);
  });
});

describe("shorter codes and passkey autofill", () => {
  const mount = async (props: Partial<AuthScreenProps>) => {
    const onVerify = vi.fn();
    render(
      <StrictMode>
        <UIProvider>
          <AuthScreen
            brand={{ title: "Hi" }}
            onSendCode={() => undefined}
            onVerify={onVerify}
            initialEmail="sam@example.com"
            {...props}
          />
        </UIProvider>
      </StrictMode>,
    );
    press(button("auth-send"));
    await wait();
    return onVerify;
  };
  const slots = () =>
    document.querySelectorAll('[data-testid^="otp-slot"]').length;

  it("sends a 4-digit code by itself when all codes have 4", async () => {
    const onVerify = await mount({ codeLength: 4 });
    expect(slots()).toBe(4);
    type(input("auth-code"), "5678");
    await wait();
    expect(onVerify).toHaveBeenCalledExactlyOnceWith("sam@example.com", "5678");
  });

  it("takes 4 to 6 digits, with the button or Enter", async () => {
    const onVerify = await mount({ minCodeLength: 4 });
    expect(slots()).toBe(6);
    type(input("auth-code"), "567");
    expect(isOff("auth-verify")).toBe(true);
    pressKey("Enter", input("auth-code"));
    type(input("auth-code"), "5678");
    await wait();
    // It may still become a longer code.
    expect(onVerify).not.toHaveBeenCalled();
    expect(isOff("auth-verify")).toBe(false);
    pressKey("Enter", input("auth-code"));
    await wait();
    expect(onVerify).toHaveBeenCalledExactlyOnceWith("sam@example.com", "5678");
  });

  it("sends a short code with the button", async () => {
    const onVerify = await mount({ minCodeLength: 4 });
    type(input("auth-code"), "5678");
    press(button("auth-verify"));
    await wait();
    expect(onVerify).toHaveBeenCalledExactlyOnceWith("sam@example.com", "5678");
  });

  it("still sends a full code by itself", async () => {
    const onVerify = await mount({ minCodeLength: 4 });
    type(input("auth-code"), "123456");
    await wait();
    expect(onVerify).toHaveBeenCalledExactlyOnceWith(
      "sam@example.com",
      "123456",
    );
  });

  it("offers passkeys in the email field only when asked", async () => {
    await mount({ passkeyAutofill: true });
    expect(input("auth-email").getAttribute("autocomplete")).toBe(
      "username webauthn",
    );
  });

  it("keeps the plain email hint by default", async () => {
    await mount({});
    expect(input("auth-email").getAttribute("autocomplete")).toBe("email");
  });
});

describe("renaming a passkey", () => {
  const passkeys = [{ id: "a", name: "Laptop" }];
  const mount = (onRename?: PasskeyListProps["onRename"]) =>
    render(
      <StrictMode>
        <UIProvider reducedMotion>
          <PasskeyList passkeys={passkeys} onRename={onRename} />
        </UIProvider>
      </StrictMode>,
    );

  it("is not there without onRename", () => {
    mount();
    expect(queryTestId("passkey-rename-a")).toBeNull();
  });

  it("saves a trimmed name, then closes", async () => {
    const onRename = vi.fn(async () => undefined);
    mount(onRename);
    press(button("passkey-rename-a"));
    expect(input("passkey-rename-name").value).toBe("Laptop");
    type(input("passkey-rename-name"), "  ");
    expect(isOff("passkey-rename-save")).toBe(true);
    type(input("passkey-rename-name"), " Work laptop ");
    press(button("passkey-rename-save"));
    await wait();
    expect(onRename).toHaveBeenCalledExactlyOnceWith("a", "Work laptop");
    expect(queryTestId("passkey-rename-name")).toBeNull();
  });

  it("stays open with the message when saving fails", async () => {
    mount(async () => {
      throw new Error("That name is taken");
    });
    press(button("passkey-rename-a"));
    type(input("passkey-rename-name"), "Phone");
    pressKey("Enter", input("passkey-rename-name"));
    await wait();
    expect(getRole("dialog", "Rename passkey").textContent).toContain(
      "That name is taken",
    );
    expect(input("passkey-rename-name").value).toBe("Phone");
  });

  it("asks for nothing when the name is the same", async () => {
    const onRename = vi.fn();
    mount(onRename);
    press(button("passkey-rename-a"));
    press(button("passkey-rename-save"));
    await wait();
    expect(onRename).not.toHaveBeenCalled();
    expect(queryTestId("passkey-rename-name")).toBeNull();
  });
});

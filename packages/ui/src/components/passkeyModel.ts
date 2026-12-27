/**
 * How a passkey prompt ended. Closing it, or a device without passkeys, is not a
 * failure, so neither is ever shown as an error.
 */
export type PasskeyResult =
  { status: "ok" } | { status: "cancelled" | "unsupported"; message?: string };

/** Runs your passkey prompt. Resolving with nothing means it worked. */
export type PasskeyAction = () =>
  PasskeyResult | void | Promise<PasskeyResult | void>;

const cancelledCodes = [
  "NotAllowedError",
  "AbortError",
  "UserCancelled",
  "ERR_CANCELED",
];
const unsupportedCodes = [
  "NotSupportedError",
  "NotSupported",
  "ERR_NOT_SUPPORTED",
];

/**
 * Reads what a browser or phone throws when someone closes the prompt or the
 * device has no passkeys. Null for a real failure.
 */
export const toPasskeyResult = (error: unknown): PasskeyResult | null => {
  if (typeof error !== "object" || error === null) return null;
  const codes = [
    "name" in error && error.name,
    "code" in error && error.code,
    "error" in error && error.error,
  ];
  const isOneOf = (known: readonly string[]) =>
    codes.some((code) => typeof code === "string" && known.includes(code));
  if (isOneOf(cancelledCodes)) return { status: "cancelled" };
  return isOneOf(unsupportedCodes) ? { status: "unsupported" } : null;
};

export type PasskeyNotice = { title: string; message: string };

/** Calm words for a prompt that ended early. */
export const describePasskeyResult = (
  result: PasskeyResult,
): PasskeyNotice | null => {
  switch (result.status) {
    case "ok":
      return null;
    case "cancelled":
      return {
        title: "Passkey canceled",
        message: result.message ?? "Nothing changed. You can try again.",
      };
    case "unsupported":
      return {
        title: "Passkeys do not work here",
        message:
          result.message ?? "This device or browser does not support them.",
      };
  }
};

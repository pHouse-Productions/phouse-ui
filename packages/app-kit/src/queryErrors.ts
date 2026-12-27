/** Any property, also one an error class defines itself, such as `message`. */
const read = (value: unknown, key: string): unknown =>
  typeof value === "object" && value !== null
    ? (Reflect.get(value, key) as unknown)
    : undefined;

const isForbiddenStatus = (status: unknown) =>
  status === 403 || status === "403";

/**
 * True when the server refused someone, so trying again cannot help. Reads the
 * shapes of `fetch` wrappers, Axios and tRPC.
 */
export const isForbiddenError = (error: unknown): boolean => {
  const response = read(error, "response");
  const data = read(error, "data");
  return (
    [
      read(error, "status"),
      read(error, "statusCode"),
      read(response, "status"),
      read(data, "httpStatus"),
    ].some(isForbiddenStatus) ||
    [read(error, "code"), read(data, "code")].includes("FORBIDDEN")
  );
};

/** A thrown error's own words, or the fallback when it has none. */
export const describeError = (error: unknown, fallback: string): string => {
  const message = typeof error === "string" ? error : read(error, "message");
  return typeof message === "string" && message.trim() !== ""
    ? message
    : fallback;
};

export type ServerFormErrors = {
  /** Messages by field name. */
  fields: Readonly<Record<string, string>>;
  /** A message for the whole form. */
  form?: string;
};

const firstText = (value: unknown): string | undefined => {
  const first: unknown = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" && first !== "" ? first : undefined;
};

/** `{ email: ["Taken"] }`, or `[{ path: ["email"], message: "Taken" }]`. */
const readFields = (source: unknown): [string, string][] => {
  if (Array.isArray(source))
    return source.flatMap((issue: unknown): [string, string][] => {
      const path = read(issue, "path") ?? read(issue, "field");
      const name: unknown = Array.isArray(path) ? path[0] : path;
      const message = firstText(read(issue, "message"));
      return typeof name === "string" && message ? [[name, message]] : [];
    });
  return typeof source === "object" && source !== null
    ? Object.entries(source).flatMap(([name, value]): [string, string][] => {
        const message = firstText(value);
        return message ? [[name, message]] : [];
      })
    : [];
};

/**
 * Finds messages about single fields in a server's error. It looks for
 * `fieldErrors`, `errors` and `issues`, on the error or in its `data`, `body` or
 * `response.data`. Null when there are none.
 */
export const getServerFormErrors = (
  error: unknown,
): ServerFormErrors | null => {
  const holders = [
    error,
    read(error, "data"),
    read(error, "body"),
    read(read(error, "response"), "data"),
  ];
  for (const holder of holders)
    for (const key of ["fieldErrors", "errors", "issues"]) {
      const found = readFields(read(holder, key));
      if (found.length === 0) continue;
      const fields: Record<string, string> = {};
      // The first problem per field is the one to fix first.
      for (const [name, message] of found) fields[name] ??= message;
      return { fields, form: firstText(read(holder, "formError")) };
    }
  return null;
};

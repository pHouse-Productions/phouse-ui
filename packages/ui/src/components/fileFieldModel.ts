/** A file someone picked, in a browser or on a phone. */
export type PickedFile = {
  name: string;
  /** In bytes. */
  size?: number;
  /** Such as "application/pdf". */
  mimeType?: string;
  /** Where a phone keeps it. */
  uri?: string;
  /** The browser's own file. */
  file?: File;
};

/** What the field can take right now, for a picker of your own. */
export type PickFilesRequest = {
  /** The field's `accept`, such as ".pdf,image/*". */
  accept: string | undefined;
  multiple: boolean;
  /** How many more files fit. Infinity without a limit. */
  room: number;
};

export type FileFieldStatus =
  | "uploading"
  | "uploadFailed"
  /** Stored, with nothing left to do. */
  | "uploaded"
  | "reading"
  /** Stored, but the AI could not read it. The file itself is fine. */
  | "readFailed"
  /** Stored and read. */
  | "ready";

export type FileFieldItem<Uploaded = unknown, Read = never> = {
  id: string;
  name: string;
  size?: number;
  mimeType?: string;
  status: FileFieldStatus;
  /** What was picked. Missing for a file saved earlier. */
  source?: PickedFile;
  /** What `upload` returned. */
  uploaded?: Uploaded;
  /** What `read` returned. */
  read?: Read;
  error?: string;
};

export const isInFlight = ({
  status,
}: Pick<FileFieldItem, "status">): boolean =>
  status === "uploading" || status === "reading";

/**
 * Checks a file against an `accept` list, such as ".pdf,image/*". A file with
 * neither a type nor an ending passes, because a phone may not know either.
 */
export const isAccepted = (
  { name, mimeType }: Pick<PickedFile, "name" | "mimeType">,
  accept: string | undefined,
): boolean => {
  const rules = (accept ?? "")
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  const type = mimeType?.toLowerCase() ?? "";
  const file = name.toLowerCase();
  if (rules.length === 0 || (type === "" && !file.includes("."))) return true;
  return rules.some((rule) => {
    if (rule === "*/*") return true;
    if (rule.startsWith(".")) return file.endsWith(rule);
    return rule.endsWith("/*")
      ? type.startsWith(rule.slice(0, -1))
      : type === rule;
  });
};

export const isImage = ({ mimeType = "" }: Pick<PickedFile, "mimeType">) =>
  mimeType.startsWith("image/");

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1000) return `${bytes} B`;
  const units = ["KB", "MB", "GB"] as const;
  const step = Math.min(
    units.length,
    Math.floor(Math.log10(Math.max(bytes, 1)) / 3),
  );
  const amount = bytes / 1000 ** step;
  return `${amount < 10 ? Math.round(amount * 10) / 10 : Math.round(amount)} ${units[step - 1]}`;
};

let count = 0;
export const createFileId = (): string => {
  count += 1;
  return `file-${Date.now().toString(36)}-${count}`;
};

const countFiles = (count: number) =>
  count === 1 ? "1 file" : `${count} files`;

/** Why some of the picked files were left out, or null when all fit. */
export const describeLeftOut = (
  wrongType: number,
  tooMany: number,
  maxFiles: number,
): string | null => {
  const reasons = [
    wrongType > 0 &&
      `${countFiles(wrongType)} left out, because the type is not accepted.`,
    tooMany > 0 &&
      `${countFiles(tooMany)} left out. You can add up to ${maxFiles}.`,
  ].filter(Boolean);
  return reasons.length > 0 ? reasons.join(" ") : null;
};

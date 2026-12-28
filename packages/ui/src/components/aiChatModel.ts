export type AiToolCall = {
  id: string;
  /** What the assistant is doing, such as "Checking 3 open invoices…". */
  label: string;
  status: "running" | "done" | "error";
};

/**
 * `expired`, `conflict` (the record changed since) and `unknown` (nobody can say
 * whether it ran) are final. A person asks again instead of repeating the action.
 */
export type AiActionStatus =
  | "pending"
  | "submitting"
  | "approved"
  | "rejected"
  | "failed"
  | "expired"
  | "conflict"
  | "unknown";

/** How an approved action ended, when it did not simply go through. */
export type AiActionOutcome = {
  status: Exclude<AiActionStatus, "pending" | "submitting">;
  error?: string;
  retryable?: boolean;
  outcomeDetail?: string;
};

export type HitlActionDiff = {
  label: string;
  before?: string;
  after?: string;
};

export type HitlResultLink = {
  label: string;
  href?: string;
  onPress?: () => void;
};

/** Something the assistant wants to do. A person decides. */
export type AiAction = {
  id: string;
  /**
   * `write` changes your own records. Use `destructive` for deletes, payments
   * and anything sent outside the organization.
   */
  risk: "write" | "destructive";
  /** Names the record and the change. */
  title: string;
  description?: string;
  /** What will be written or sent. Show all that matters to the decision. */
  payload?: readonly { label: string; value: string }[];
  /** Structured before/after preview rows shown with the details. */
  diffs?: readonly HitlActionDiff[];
  /** Notice lines calling out caveats before approval. */
  warnings?: readonly string[];
  /** Link shown after confirmed execution. */
  resultLink?: HitlResultLink;
  /** What a person confirms before a destructive action unlocks. */
  acknowledgement?: string;
  confirmLabel?: string;
  /** Set it for an action that was settled before, such as in saved history. */
  status?: AiActionStatus;
  /** Why it failed. */
  error?: string;
  /** Set false for a failure that a second try cannot fix. */
  retryable?: boolean;
  /** What happened, shown once the action is settled. */
  outcomeDetail?: string;
  /** Wording of the button that turns the action down. Defaults to "Cancel". */
  dismissLabel?: string;
};

export type AiChatMessageStatus =
  "streaming" | "complete" | "failed" | "stopped" | "partial";

export type AiChatMessage = {
  id: string;
  role: "user" | "assistant";
  text?: string;
  toolCalls?: readonly AiToolCall[];
  actions?: readonly AiAction[];
  /** How far the message got. Shown below it unless it is `complete`. */
  status?: AiChatMessageStatus;
  /** A few words with the status, such as "The connection dropped". */
  statusNote?: string;
};

/** Replaces the message with the same id, or adds it at the end. */
export const upsertMessage = (
  messages: readonly AiChatMessage[],
  message: AiChatMessage,
): AiChatMessage[] =>
  messages.some(({ id }) => id === message.id)
    ? messages.map((item) => (item.id === message.id ? message : item))
    : [...messages, message];

export const findAction = (
  messages: readonly AiChatMessage[],
  id: string,
): AiAction | undefined =>
  messages
    .flatMap(({ actions = [] }) => actions)
    .find((item) => item.id === id);

/** Only an open action, or a failed one that can be tried again, may run. */
export const canDecide = (
  status: AiActionStatus,
  retryable: boolean = true,
): boolean => status === "pending" || (status === "failed" && retryable);

/** Ended without a clear yes or no, so a person can only ask for a new proposal. */
export const needsNewProposal = (
  status: AiActionStatus,
  retryable: boolean = true,
): boolean =>
  ["expired", "conflict", "unknown"].includes(status) ||
  (status === "failed" && !retryable);

const outcomeStatuses: readonly unknown[] = [
  "approved",
  "rejected",
  "failed",
  "expired",
  "conflict",
  "unknown",
] satisfies AiActionOutcome["status"][];

/**
 * What an approval handler returned. Anything but an outcome, such as a web
 * `Response` with its own `status`, means the action went through.
 */
export const toOutcome = (returned: unknown): AiActionOutcome =>
  typeof returned === "object" &&
  returned !== null &&
  "status" in returned &&
  outcomeStatuses.includes(returned.status)
    ? (returned as AiActionOutcome)
    : { status: "approved" };

/** Closer to the end than this still counts as reading the newest message. */
const nearEnd = 48;

/**
 * Whether new messages should keep scrolling into view. New content also moves
 * the end away, so only a move up means someone is reading earlier messages.
 */
export const shouldFollowEnd = ({
  follows,
  lastOffset,
  offset,
  viewHeight,
  contentHeight,
}: {
  follows: boolean;
  lastOffset: number;
  offset: number;
  viewHeight: number;
  contentHeight: number;
}): boolean =>
  offset + viewHeight >= contentHeight - nearEnd ||
  (follows && offset >= lastOffset);

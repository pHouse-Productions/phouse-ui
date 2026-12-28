"use client";
/** Replaces the message with the same id, or adds it at the end. */
export const upsertMessage = (messages, message) => messages.some(({ id }) => id === message.id)
    ? messages.map((item) => (item.id === message.id ? message : item))
    : [...messages, message];
export const findAction = (messages, id) => messages
    .flatMap(({ actions = [] }) => actions)
    .find((item) => item.id === id);
/** Only an open action, or a failed one that can be tried again, may run. */
export const canDecide = (status, retryable = true) => status === "pending" || (status === "failed" && retryable);
/** Ended without a clear yes or no, so a person can only ask for a new proposal. */
export const needsNewProposal = (status, retryable = true) => ["expired", "conflict", "unknown"].includes(status) ||
    (status === "failed" && !retryable);
const outcomeStatuses = [
    "approved",
    "rejected",
    "failed",
    "expired",
    "conflict",
    "unknown",
];
/**
 * What an approval handler returned. Anything but an outcome, such as a web
 * `Response` with its own `status`, means the action went through.
 */
export const toOutcome = (returned) => typeof returned === "object" &&
    returned !== null &&
    "status" in returned &&
    outcomeStatuses.includes(returned.status)
    ? returned
    : { status: "approved" };
/** Closer to the end than this still counts as reading the newest message. */
const nearEnd = 48;
/**
 * Whether new messages should keep scrolling into view. New content also moves
 * the end away, so only a move up means someone is reading earlier messages.
 */
export const shouldFollowEnd = ({ follows, lastOffset, offset, viewHeight, contentHeight, }) => offset + viewHeight >= contentHeight - nearEnd ||
    (follows && offset >= lastOffset);

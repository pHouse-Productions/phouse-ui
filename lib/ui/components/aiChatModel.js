"use client";
/** Replaces the message with the same id, or adds it at the end. */
export const upsertMessage = (messages, message) => messages.some(({ id }) => id === message.id)
    ? messages.map((item) => (item.id === message.id ? message : item))
    : [...messages, message];
export const findAction = (messages, id) => messages
    .flatMap(({ actions = [] }) => actions)
    .find((item) => item.id === id);
/** Only an open or failed action may run. */
export const canDecide = (status) => status === "pending" || status === "failed";
/** Closer to the end than this still counts as reading the newest message. */
const nearEnd = 48;
/**
 * Whether new messages should keep scrolling into view. New content also moves
 * the end away, so only a move up means someone is reading earlier messages.
 */
export const shouldFollowEnd = ({ follows, lastOffset, offset, viewHeight, contentHeight, }) => offset + viewHeight >= contentHeight - nearEnd ||
    (follows && offset >= lastOffset);

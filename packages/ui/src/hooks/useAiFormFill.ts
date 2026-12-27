import { useEffect, useRef, useState } from "react";
import {
  getProposals,
  type AiAttachment,
  type AiFillInput,
  type AiFillResult,
  type AiProposals,
} from "../components/aiFillModel";
import type {
  RecordFormDraft,
  RecordFormField,
} from "../components/recordFormModel";
import { describeError, useLatestState } from "./useLatestState";

export type UseAiFormFillOptions<Name extends string> = {
  fields: readonly RecordFormField<Name>[];
  /** What the form holds now, such as `useRecordForm().draft`. */
  values: RecordFormDraft;
  /** Writes a field, such as `useRecordForm().setValue`. */
  onChange: (name: Name, value: string | boolean) => void;
  /** Your backend. A rejected promise sets `error`. */
  onAiFill?: (input: AiFillInput) => Promise<AiFillResult>;
};

/**
 * Suggested values for a form. They show in the fields right away, marked as
 * suggestions, until a person accepts or undoes each one.
 */
export const useAiFormFill = <Name extends string>({
  fields,
  values,
  onChange,
  onAiFill,
}: UseAiFormFillOptions<Name>) => {
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<readonly AiAttachment[]>([]);
  const [isFilling, setFilling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [foundNothing, setFoundNothing] = useState(false);
  const proposals = useLatestState<AiProposals>({});
  const running = useRef(false);
  const lastInput = useRef<AiFillInput | null>(null);
  // Someone can keep typing while the request runs.
  const latest = useRef({ fields, values });
  useEffect(() => {
    latest.current = { fields, values };
  });

  const names = () =>
    fields
      .map(({ name }) => name)
      .filter((name) => proposals.getLatest()[name] !== undefined);
  const settle = (name: Name) =>
    proposals.update(({ [name]: _settled, ...rest }) => rest);
  const undoField = (name: Name) => {
    const proposal = proposals.getLatest()[name];
    if (!proposal) return;
    settle(name);
    onChange(name, proposal.previousValue);
  };

  const run = async (input: AiFillInput): Promise<boolean> => {
    if (!onAiFill || running.current) return false;
    running.current = true;
    lastInput.current = input;
    setFilling(true);
    setError(null);
    setFoundNothing(false);
    try {
      const result = await onAiFill(input);
      const { fields: nowFields, values: nowValues } = latest.current;
      const next = getProposals(nowFields, nowValues, result);
      const earlier = proposals.getLatest();
      for (const { name } of nowFields) {
        const proposal = next[name];
        if (!proposal) continue;
        // Undo goes back to the person's value, not to an older suggestion.
        const previousValue =
          earlier[name]?.previousValue ?? proposal.previousValue;
        onChange(name, proposal.value);
        // Back at the person's own value, so there is nothing left to review.
        if (proposal.value === previousValue) {
          settle(name);
          continue;
        }
        proposals.update((current) => ({
          ...current,
          [name]: { ...proposal, previousValue },
        }));
      }
      setFoundNothing(Object.keys(next).length === 0);
      return true;
    } catch (reason) {
      setError(describeError(reason, "The fields were not filled. Try again."));
      return false;
    } finally {
      running.current = false;
      setFilling(false);
    }
  };

  const canFill =
    !isFilling && (prompt.trim() !== "" || attachments.length > 0);
  return {
    prompt,
    setPrompt,
    attachments,
    addAttachment: (attachment: AiAttachment) =>
      setAttachments((current) => [
        ...current.filter(({ id }) => id !== attachment.id),
        attachment,
      ]),
    removeAttachment: (id: string) =>
      setAttachments((current) => current.filter((item) => item.id !== id)),
    canFill,
    isFilling,
    error,
    /** The last request worked but had nothing new to suggest. */
    foundNothing,
    /** Asks for suggestions. Resolves to true when the request worked. */
    fill: async (): Promise<boolean> =>
      canFill &&
      run({
        prompt: prompt.trim(),
        ...(attachments.length > 0 && { attachments: [...attachments] }),
      }),
    /** Sends the last request again. */
    retry: async (): Promise<boolean> =>
      lastInput.current !== null && run(lastInput.current),
    /** Suggestions nobody has settled yet, by field. */
    proposals: proposals.value,
    pendingCount: Object.keys(proposals.value).length,
    /** Keeps the value. Call it too when a person edits the field. */
    acceptField: settle,
    /** Brings back the value from before the suggestion. */
    undoField,
    acceptAll: () => names().forEach(settle),
    discardAll: () => names().forEach(undoField),
  };
};

export type AiFormFill<Name extends string = string> = ReturnType<
  typeof useAiFormFill<Name>
>;

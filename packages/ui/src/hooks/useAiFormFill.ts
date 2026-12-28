import { useEffect, useId, useRef, useState } from "react";
import {
  getProposals,
  isBlankValue,
  type AiAttachment,
  type AiFillAmbiguityItem,
  type AiFillCandidate,
  type AiFillContext,
  type AiFillInput,
  type AiFillNoticeItem,
  type AiFillResult,
  type AiFillSnapshot,
  type AiFillTurn,
  type AiFillValueMapper,
  type AiProposals,
} from "../components/aiFillModel";
import {
  getDependentNames,
  orderFieldsByDependency,
} from "../components/fieldOrder";
import {
  areValuesEqual,
  type RecordFormDraftValue,
  type RecordFormField,
} from "../components/recordFormModel";
import { describeError, useLatestState } from "./useLatestState";
import type { SetValueOptions } from "./useRecordForm";

export type AiFormFillMode = "review" | "apply";

export type UseAiFormFillOptions<
  Name extends string,
  TValues extends Readonly<Record<string, unknown>> = Record<
    string,
    string | boolean
  >,
> = {
  fields: readonly RecordFormField<Name>[];
  /** What the form holds now, such as `useRecordForm().draft`. */
  values: TValues;
  /**
   * Writes a field, such as `useRecordForm().setValue`. An undo passes `release`
   * when the value it brings back was not a person's own.
   */
  onChange: (
    name: Name,
    value: RecordFormDraftValue<TValues>,
    options?: SetValueOptions,
  ) => void;
  /** Your backend. A rejected promise sets `error`. */
  onAiFill?: (
    input: AiFillInput,
    context: AiFillContext,
  ) => Promise<AiFillResult>;
  /**
   * Turns each suggested or picked value into what the form holds. Return null to
   * reject it, or `{ value: null }` to accept an empty value.
   */
  mapValue?: AiFillValueMapper<Name>;
  /** `review` keeps per-field Accept/Undo badges. `apply` applies immediately with Undo. */
  mode?: AiFormFillMode;
  /** Keys a person edited that follow-up turns and undo must preserve. */
  userEditedKeys?: ReadonlySet<string> | readonly string[];
  /** Baseline values considered "default" during follow-up turns. */
  defaultValues?: Readonly<Record<string, unknown>>;
};

export type AiFormFill<
  Name extends string = string,
  TValues extends Readonly<Record<string, unknown>> = Record<
    string,
    string | boolean
  >,
> = {
  prompt: string;
  setPrompt: (value: string) => void;
  attachments: readonly AiAttachment[];
  addAttachment: (attachment: AiAttachment) => void;
  removeAttachment: (id: string) => void;
  canFill: boolean;
  isFilling: boolean;
  error: string | null;
  /** The last request worked but had nothing new to suggest or report. */
  foundNothing: boolean;
  /** Asks for suggestions or follow-up updates. Resolves to true when it worked. */
  fill: (givenPrompt?: string) => Promise<boolean>;
  /** Sends the last request again. */
  retry: () => Promise<boolean>;
  /** Stops the request that is running. The prompt stays, to change or resend. */
  cancel: () => void;
  /** Suggestions nobody has settled yet, by field. */
  proposals: AiProposals<RecordFormDraftValue<TValues>>;
  pendingCount: number;
  /** Keeps the value. Call it too when a person accepts a suggestion. */
  acceptField: (name: Name) => void;
  /**
   * Brings back the value from before the suggestion. It also undoes open
   * suggestions on the fields that depend on this one.
   */
  undoField: (name: Name) => void;
  acceptAll: () => void;
  discardAll: () => void;
  /** Completed turns in this session. */
  turns: readonly AiFillTurn[];
  turnCount: number;
  isFollowUp: boolean;
  /** Keys currently protected from follow-up overwrites and undo. */
  userEditedKeys: ReadonlySet<string>;
  markUserEdited: (name: Name) => void;
  unmarkUserEdited: (name: Name) => void;
  /** Keys filled by AI that may be refined on follow-up turns. */
  aiFilledKeys: ReadonlySet<string>;
  /** Structured warnings, unmatched items and ambiguities from the last fill. */
  notices: readonly AiFillNoticeItem[];
  dismissNotice: (id: string) => void;
  clearNotices: () => void;
  /** Fields with several possible values that nobody has picked from yet. */
  ambiguous: readonly AiFillAmbiguityItem[];
  /**
   * Fills the field with a person's pick. Returns false, and keeps the choice
   * open, when the form cannot take that value.
   */
  pickCandidate: (id: string, candidate: AiFillCandidate) => boolean;
  dismissAmbiguous: (id: string) => void;
  /** True when the most recent applied turn can be reverted. */
  canUndoApply: boolean;
  lastAppliedCount: number;
  undoApply: () => boolean;
  clearUndo: () => void;
  /** Clears history, notices, snapshots, proposals and tracked edits. */
  reset: () => void;
};

/**
 * Suggested values for a form. Supports iterative follow-up turns that update
 * blank, default or AI-filled keys while preserving user-edited keys, built-in
 * apply-then-undo snapshots, and structured notices.
 */
export function useAiFormFill<
  Name extends string,
  TValues extends Readonly<Record<string, unknown>> = Record<
    string,
    string | boolean
  >,
>(options: UseAiFormFillOptions<Name, TValues>): AiFormFill<Name, TValues>;
export function useAiFormFill({
  fields,
  values,
  onChange,
  onAiFill,
  mapValue,
  mode = "review",
  userEditedKeys: controlledUserEdited,
  defaultValues,
}: UseAiFormFillOptions<string, Record<string, unknown>>): AiFormFill<
  string,
  Record<string, unknown>
> {
  const idPrefix = useId();
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<readonly AiAttachment[]>([]);
  const [isFilling, setFilling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [foundNothing, setFoundNothing] = useState(false);
  const proposals = useLatestState<AiProposals<unknown>>({});
  const internalUserEdited = useLatestState<ReadonlySet<string>>(new Set());
  const aiFilledKeys = useLatestState<ReadonlySet<string>>(new Set());
  const turns = useLatestState<readonly AiFillTurn[]>([]);
  const snapshots = useLatestState<readonly AiFillSnapshot<string>[]>([]);
  const notices = useLatestState<readonly AiFillNoticeItem[]>([]);
  const ambiguous = useLatestState<readonly AiFillAmbiguityItem[]>([]);
  const running = useRef(false);
  const sessionRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const proposalUserEditedRef = useRef<Set<string>>(new Set());
  // What the dependents of an open suggestion held before it, by suggested field.
  const dependentValuesRef = useRef<
    Map<string, Readonly<Record<string, unknown>>>
  >(new Map());
  const lastInput = useRef<AiFillInput | null>(null);
  const baselineRef = useRef<Readonly<Record<string, unknown>>>(
    defaultValues ?? { ...values },
  );
  const lastObservedRef = useRef<Readonly<Record<string, unknown>>>({
    ...values,
  });
  const pendingWritesRef = useRef<Map<string, unknown>>(new Map());
  // Dependents the form may clear by itself, which is not a person's edit.
  const clearedByFormRef = useRef<Set<string>>(new Set());
  // Someone can keep typing while the request runs.
  const latest = useRef({
    fields,
    values,
    onChange,
    onAiFill,
    mapValue,
    mode,
    controlledUserEdited,
    defaultValues,
  });
  useEffect(() => {
    latest.current = {
      fields,
      values,
      onChange,
      onAiFill,
      mapValue,
      mode,
      controlledUserEdited,
      defaultValues,
    };
  });
  useEffect(() => () => cancel(), []);

  useEffect(() => {
    const baseline = defaultValues ?? baselineRef.current;
    const prev = lastObservedRef.current;
    const hasCompletedTurn = turns.getLatest().length > 0;
    const added: string[] = [];
    for (const field of fields) {
      const name = field.name;
      const nextValue = values[name];
      if (pendingWritesRef.current.has(name)) {
        if (areValuesEqual(nextValue, pendingWritesRef.current.get(name))) {
          pendingWritesRef.current.delete(name);
          continue;
        }
        pendingWritesRef.current.delete(name);
      }
      if (clearedByFormRef.current.has(name)) continue;
      if (
        hasCompletedTurn &&
        !areValuesEqual(nextValue, prev[name]) &&
        !isBlankValue(nextValue) &&
        !areValuesEqual(nextValue, baseline[name])
      ) {
        added.push(name);
      }
    }
    if (added.length > 0) {
      internalUserEdited.update((current) => new Set([...current, ...added]));
      aiFilledKeys.update((current) => {
        const next = new Set(current);
        for (const name of added) next.delete(name);
        return next;
      });
    }
    clearedByFormRef.current.clear();
    lastObservedRef.current = { ...values };
  }, [values, fields, defaultValues]);

  const getControlledKeys = (): Set<string> =>
    new Set(latest.current.controlledUserEdited ?? []);

  const getProtectedKeys = (): Set<string> => {
    const keys = new Set<string>(internalUserEdited.getLatest());
    for (const key of getControlledKeys()) keys.add(key);
    return keys;
  };

  const writeField = (name: string, value: unknown) => {
    pendingWritesRef.current.set(name, value);
    latest.current.onChange(name, value);
  };
  /** Brings back a value that no person typed, so a default may replace it. */
  const releaseField = (name: string, value: unknown) => {
    pendingWritesRef.current.set(name, value);
    latest.current.onChange(name, value, { release: true });
  };
  /** Also knows values written since the last render. */
  const readField = (name: string): unknown =>
    pendingWritesRef.current.has(name)
      ? pendingWritesRef.current.get(name)
      : latest.current.values[name];

  const names = () =>
    orderFieldsByDependency(fields)
      .map(({ name }) => name)
      .filter((name) => proposals.getLatest()[name] !== undefined);
  const settle = (name: string) => {
    proposalUserEditedRef.current.delete(name);
    dependentValuesRef.current.delete(name);
    proposals.update(({ [name]: _settled, ...rest }) => rest);
  };

  const pruneSnapshotField = (name: string) => {
    snapshots.update((stack) => {
      const top = stack.at(-1);
      if (!top || !top.appliedFields.includes(name)) return stack;
      const remaining = top.appliedFields.filter((key) => key !== name);
      if (remaining.length === 0) return stack.slice(0, -1);
      return [...stack.slice(0, -1), { ...top, appliedFields: remaining }];
    });
  };

  const markUserEdited = (name: string) => {
    internalUserEdited.update((current) => new Set([...current, name]));
    aiFilledKeys.update((current) => {
      if (!current.has(name)) return current;
      const next = new Set(current);
      next.delete(name);
      return next;
    });
    pruneSnapshotField(name);
    ambiguous.update((current) =>
      current.filter(({ field }) => field !== name),
    );
  };

  const unmarkUserEdited = (name: string) => {
    internalUserEdited.update((current) => {
      if (!current.has(name)) return current;
      const next = new Set(current);
      next.delete(name);
      return next;
    });
  };

  const undoOne = (name: string) => {
    const proposal = proposals.getLatest()[name];
    if (!proposal) return;
    const wasUserEdited = proposalUserEditedRef.current.has(name);
    settle(name);
    aiFilledKeys.update((current) => {
      if (!current.has(name)) return current;
      const next = new Set(current);
      next.delete(name);
      return next;
    });
    if (wasUserEdited) {
      internalUserEdited.update((current) => new Set([...current, name]));
    }
    pruneSnapshotField(name);
    if (wasUserEdited) writeField(name, proposal.previousValue);
    else releaseField(name, proposal.previousValue);
  };
  const undoField = (name: string) => {
    if (!proposals.getLatest()[name]) return;
    const before = dependentValuesRef.current.get(name) ?? {};
    undoOne(name);
    // A form may clear dependents when it takes the older value back.
    const protectedKeys = getProtectedKeys();
    for (const dependent of getDependentNames(latest.current.fields, name)) {
      if (proposals.getLatest()[dependent]) undoOne(dependent);
      else if (protectedKeys.has(dependent))
        writeField(dependent, readField(dependent));
      else if (Object.hasOwn(before, dependent))
        releaseField(dependent, before[dependent]);
    }
  };

  const undoApply = (): boolean => {
    const stack = snapshots.getLatest();
    const top = stack.at(-1);
    if (!top) return false;
    const protectedKeys = getProtectedKeys();
    const priorEdited = new Set(top.previousUserEditedKeys ?? []);
    const restoredEdited: string[] = [];
    snapshots.update((current) => current.slice(0, -1));
    const { fields: nowFields } = latest.current;
    const applied = new Set(top.appliedFields);
    const dependents = new Set<string>();
    for (const { name } of orderFieldsByDependency(nowFields)) {
      const isRestored = applied.has(name) && !protectedKeys.has(name);
      if (isRestored) {
        settle(name);
        if (priorEdited.has(name)) restoredEdited.push(name);
        for (const dependent of getDependentNames(nowFields, name))
          dependents.add(dependent);
      } else if (!dependents.has(name)) continue;
      if (protectedKeys.has(name)) writeField(name, readField(name));
      else if (Object.hasOwn(top.previousValues, name)) {
        const restore = priorEdited.has(name) ? writeField : releaseField;
        restore(name, top.previousValues[name]);
      }
    }
    if (restoredEdited.length > 0) {
      internalUserEdited.update(
        (current) => new Set([...current, ...restoredEdited]),
      );
    }
    const restoredSet = new Set(restoredEdited);
    aiFilledKeys.update(
      () =>
        new Set(
          top.previousAiFilledKeys.filter(
            (name) => !protectedKeys.has(name) && !restoredSet.has(name),
          ),
        ),
    );
    return true;
  };

  /**
   * Writes accepted values, parents before dependents. A form may clear dependents
   * when a parent changes, so `keepKeys` and open suggestions are written again.
   */
  const commit = (
    next: AiProposals<unknown>,
    unchanged: ReadonlySet<string>,
    {
      isReview,
      keepKeys,
    }: { isReview: boolean; keepKeys: ReadonlySet<string> },
  ): string[] => {
    const { fields: nowFields, values: nowValues } = latest.current;
    const earlier = proposals.getLatest();
    const priorAiFilled = aiFilledKeys.getLatest();
    const priorUserEdited = internalUserEdited.getLatest();
    const appliedFields: string[] = [];
    const restoredToEdited: string[] = [];
    const previousValues: Record<string, unknown> = {};
    const dependents = new Set<string>();
    for (const { name } of orderFieldsByDependency(nowFields)) {
      const proposal = next[name];
      if (!proposal) {
        if (!dependents.has(name)) continue;
        previousValues[name] = nowValues[name];
        if (keepKeys.has(name) || unchanged.has(name) || earlier[name])
          writeField(name, nowValues[name]);
        else clearedByFormRef.current.add(name);
        continue;
      }
      // Undo goes back to the person's value (even undefined), not an older suggestion.
      const previousValue = earlier[name]
        ? earlier[name].previousValue
        : proposal.previousValue;
      previousValues[name] = nowValues[name];
      appliedFields.push(name);
      writeField(name, proposal.value);
      const ownDependents = getDependentNames(nowFields, name);
      for (const dependent of ownDependents) dependents.add(dependent);
      if (!isReview) continue;
      // Back at the person's own value, so there is nothing left to review.
      if (areValuesEqual(proposal.value, previousValue)) {
        if (proposalUserEditedRef.current.has(name))
          restoredToEdited.push(name);
        settle(name);
        continue;
      }
      if (priorUserEdited.has(name)) proposalUserEditedRef.current.add(name);
      if (!earlier[name])
        dependentValuesRef.current.set(
          name,
          Object.fromEntries(
            ownDependents.map((dependent) => [dependent, nowValues[dependent]]),
          ),
        );
      proposals.update((current) => ({
        ...current,
        [name]: { ...proposal, previousValue },
      }));
    }

    // With a mapper, the app said yes to these, so a follow-up may refine them.
    const confirmed = latest.current.mapValue
      ? [...unchanged].filter((name) => !keepKeys.has(name))
      : [];
    if (appliedFields.length > 0) {
      const replacedUserEdited = appliedFields.filter((name) =>
        priorUserEdited.has(name),
      );
      snapshots.update((current) => [
        ...current,
        {
          previousValues,
          appliedFields,
          previousAiFilledKeys: [...priorAiFilled],
          ...(replacedUserEdited.length > 0 && {
            previousUserEditedKeys: replacedUserEdited,
          }),
        },
      ]);
      internalUserEdited.update((current) => {
        const nextEdited = new Set(current);
        for (const name of appliedFields) nextEdited.delete(name);
        for (const name of restoredToEdited) nextEdited.add(name);
        return nextEdited;
      });
    }
    if (appliedFields.length > 0 || confirmed.length > 0) {
      const restoredSet = new Set(restoredToEdited);
      aiFilledKeys.update(
        (current) =>
          new Set(
            [...current, ...appliedFields, ...confirmed].filter(
              (name) => !restoredSet.has(name),
            ),
          ),
      );
    }
    return appliedFields;
  };

  const pickCandidate = (id: string, candidate: AiFillCandidate): boolean => {
    const item = ambiguous.getLatest().find((entry) => entry.id === id);
    if (!item || running.current) return false;
    const { fields: nowFields, values: nowValues, mapValue } = latest.current;
    const { proposals: next, unchanged } = getProposals(
      nowFields,
      nowValues,
      { fields: { [item.field]: { value: candidate.value } } },
      { mapValue },
    );
    if (!next[item.field] && !unchanged.has(item.field)) {
      const error = `${candidate.label} cannot be used here. Pick another one.`;
      ambiguous.update((current) =>
        current.map((entry) => (entry.id === id ? { ...entry, error } : entry)),
      );
      return false;
    }
    const keepKeys = getProtectedKeys();
    keepKeys.delete(item.field);
    // A person picked it, so there is nothing left to review.
    commit(next, unchanged, { isReview: false, keepKeys });
    settle(item.field);
    ambiguous.update((current) => current.filter((entry) => entry.id !== id));
    return true;
  };

  const run = async (
    input: AiFillInput,
    options: { clearPrompt: boolean } = { clearPrompt: false },
  ): Promise<boolean> => {
    const callback = latest.current.onAiFill;
    if (!callback || running.current) return false;
    const session = sessionRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    running.current = true;
    lastInput.current = input;
    setFilling(true);
    setError(null);
    setFoundNothing(false);
    try {
      const result = await callback(input, { signal: controller.signal });
      if (sessionRef.current !== session) return false;
      const {
        fields: nowFields,
        values: nowValues,
        mode: nowMode,
        defaultValues: nowDefaults,
      } = latest.current;
      const priorTurns = turns.getLatest();
      const priorAiFilled = aiFilledKeys.getLatest();
      let skipKeys: Set<string>;
      if (priorTurns.length === 0) {
        if (!nowDefaults) baselineRef.current = { ...nowValues };
        skipKeys = getControlledKeys();
      } else {
        const baseline = nowDefaults ?? baselineRef.current;
        skipKeys = getProtectedKeys();
        for (const field of nowFields) {
          const val = nowValues[field.name];
          if (
            !isBlankValue(val) &&
            !priorAiFilled.has(field.name) &&
            !areValuesEqual(val, baseline[field.name])
          ) {
            skipKeys.add(field.name);
          }
        }
      }

      const { proposals: next, unchanged } = getProposals(
        nowFields,
        nowValues,
        result,
        { skipKeys, mapValue: latest.current.mapValue },
      );
      const appliedFields = commit(next, unchanged, {
        isReview: nowMode === "review",
        keepKeys: new Set([...skipKeys, ...getProtectedKeys()]),
      });

      const turnNumber = priorTurns.length + 1;
      const nextNotices: AiFillNoticeItem[] = (result.notices ?? []).map(
        (notice, index) => ({
          ...notice,
          id: notice.id ?? `${idPrefix}-notice-${turnNumber}-${index}`,
        }),
      );
      notices.update(() => nextNotices);

      const nextAmbiguous = (result.ambiguous ?? []).flatMap(
        (item, index): AiFillAmbiguityItem[] => {
          const field = nowFields.find(({ name }) => name === item.field);
          if (!field || field.disabled || item.candidates.length === 0)
            return [];
          return [
            {
              ...item,
              id: item.id ?? `${idPrefix}-ambiguous-${turnNumber}-${index}`,
              question: item.question ?? `Which ${field.label.toLowerCase()}?`,
            },
          ];
        },
      );
      ambiguous.update(() => nextAmbiguous);

      const hasOutcome =
        appliedFields.length > 0 ||
        nextNotices.length > 0 ||
        nextAmbiguous.length > 0;
      if (hasOutcome) {
        turns.update((current) => [
          ...current,
          {
            prompt: input.prompt,
            ...(input.attachments && { attachments: input.attachments }),
            appliedFields,
            ...(nextNotices.length > 0 && { notices: nextNotices }),
          },
        ]);
        if (options.clearPrompt) setPrompt("");
        setAttachments([]);
      }
      setFoundNothing(!hasOutcome);
      return true;
    } catch (reason) {
      if (sessionRef.current !== session) return false;
      setError(describeError(reason, "The fields were not filled. Try again."));
      return false;
    } finally {
      if (sessionRef.current === session) {
        running.current = false;
        setFilling(false);
      }
    }
  };

  /** Lets go of the running request. Whatever it still answers is ignored. */
  const cancel = () => {
    if (!running.current) return;
    sessionRef.current += 1;
    running.current = false;
    setFilling(false);
    abortRef.current?.abort();
  };
  /** What the form holds now, which every request takes along. */
  const getFormState = () => ({
    currentValues: { ...latest.current.values },
    userEditedKeys: [...getProtectedKeys()],
  });

  const canFill =
    !isFilling && (prompt.trim() !== "" || attachments.length > 0);
  const protectedView = new Set<string>(internalUserEdited.value);
  if (controlledUserEdited)
    for (const key of controlledUserEdited) protectedView.add(key);
  const topSnapshot = snapshots.value.at(-1);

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
    foundNothing,
    fill: async (givenPrompt?: string): Promise<boolean> => {
      if (isFilling) return false;
      const text = (givenPrompt ?? prompt).trim();
      if (text === "" && attachments.length === 0) return false;
      const priorTurns = turns.getLatest();
      const input: AiFillInput = {
        prompt: text,
        ...(attachments.length > 0 && { attachments: [...attachments] }),
        ...(priorTurns.length > 0 && {
          turn: priorTurns.length + 1,
          history: [...priorTurns],
        }),
        ...getFormState(),
      };
      return run(input, { clearPrompt: givenPrompt === undefined });
    },
    retry: async (): Promise<boolean> =>
      lastInput.current !== null &&
      run({ ...lastInput.current, ...getFormState() }),
    cancel,
    proposals: proposals.value,
    pendingCount: Object.keys(proposals.value).length,
    acceptField: settle,
    undoField,
    acceptAll: () => names().forEach(settle),
    discardAll: () => names().forEach(undoField),
    turns: turns.value,
    turnCount: turns.value.length,
    isFollowUp: turns.value.length > 0,
    userEditedKeys: protectedView,
    markUserEdited,
    unmarkUserEdited,
    aiFilledKeys: aiFilledKeys.value,
    notices: notices.value,
    dismissNotice: (id: string) =>
      notices.update((current) => current.filter((item) => item.id !== id)),
    clearNotices: () => notices.update(() => []),
    ambiguous: ambiguous.value,
    pickCandidate,
    dismissAmbiguous: (id: string) =>
      ambiguous.update((current) => current.filter((item) => item.id !== id)),
    canUndoApply: topSnapshot !== undefined,
    lastAppliedCount: topSnapshot?.appliedFields.length ?? 0,
    undoApply,
    clearUndo: () => snapshots.update(() => []),
    reset: () => {
      cancel();
      lastInput.current = null;
      setPrompt("");
      setAttachments([]);
      setError(null);
      setFoundNothing(false);
      proposals.update(() => ({}));
      turns.update(() => []);
      snapshots.update(() => []);
      notices.update(() => []);
      ambiguous.update(() => []);
      internalUserEdited.update(() => new Set());
      aiFilledKeys.update(() => new Set());
      proposalUserEditedRef.current.clear();
      dependentValuesRef.current.clear();
      pendingWritesRef.current.clear();
      clearedByFormRef.current.clear();
      baselineRef.current = latest.current.defaultValues ?? {
        ...latest.current.values,
      };
      lastObservedRef.current = { ...latest.current.values };
    },
  };
}

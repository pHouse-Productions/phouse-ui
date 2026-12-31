import type { MenuAction } from "./actionModel";
import type { IconComponent } from "./icon";

/** Where an action goes: the footer, a bar near the title, or the "More" menu. */
export type RecordActionSlot = "footer" | "bar" | "menu";
export type RecordActionTone = "default" | "primary" | "danger";

/** One thing a person can do with a record. The app builds the list. */
export type RecordAction = {
  id: string;
  slot: RecordActionSlot;
  label: string;
  icon: IconComponent;
  /** Defaults to `default`. */
  tone?: RecordActionTone;
  /** A line under the label in the menu, or a hint above the footer's buttons. */
  description?: string;
  /** Why it cannot run now. It shows disabled, with this reason. */
  unavailable?: string;
  /** Return the promise of async work, so the action shows as busy until it ends. */
  run: () => void | Promise<unknown>;
  /** Runs without asking about unsaved edits. */
  keepsEdits?: boolean;
  /** Overrides the label for screen readers when it lacks context. */
  accessibilityLabel?: string;
  testID?: string;
};

export type RecordActionLimits = { footer?: number; bar?: number };

export type PlacedRecordActions = {
  /** Primary last, as in a dialog's footer. */
  footer: RecordAction[];
  bar: RecordAction[];
  /** In the declared order, danger last. */
  menu: RecordAction[];
};

const lastWhen = (
  actions: readonly RecordAction[],
  tone: RecordActionTone,
): RecordAction[] => [
  ...actions.filter((action) => action.tone !== tone),
  ...actions.filter((action) => action.tone === tone),
];

/**
 * Sorts actions into their slots. What does not fit in the footer or bar moves to the
 * menu. A primary action keeps its place before the others.
 */
export const placeRecordActions = (
  actions: readonly RecordAction[],
  { footer = 2, bar = 2 }: RecordActionLimits = {},
): PlacedRecordActions => {
  const fit = (slot: RecordActionSlot, limit: number) => {
    const wanted = actions.filter((action) => action.slot === slot);
    const kept = new Set(
      [
        ...wanted.filter(({ tone }) => tone === "primary"),
        ...wanted.filter(({ tone }) => tone !== "primary"),
      ].slice(0, Math.max(0, limit)),
    );
    return wanted.filter((action) => kept.has(action));
  };
  const placed = { footer: fit("footer", footer), bar: fit("bar", bar) };
  const shown = new Set([...placed.footer, ...placed.bar]);
  return {
    footer: lastWhen(placed.footer, "primary"),
    bar: placed.bar,
    menu: lastWhen(
      actions.filter((action) => !shown.has(action)),
      "danger",
    ),
  };
};

/** The same action as an item of `ActionMenu` or a record's "More" menu. */
export const toRecordMenuItem = (
  action: RecordAction,
  run: (action: RecordAction) => void,
  isBusy: boolean,
): MenuAction => ({
  id: action.id,
  label: action.label,
  "aria-label": action.accessibilityLabel,
  icon: action.icon,
  description: action.unavailable || action.description,
  destructive: action.tone === "danger",
  disabled: isBusy || Boolean(action.unavailable),
  testID: action.testID,
  onPress: () => run(action),
});

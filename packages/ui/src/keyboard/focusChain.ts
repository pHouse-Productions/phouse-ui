export type FocusChainField<Name extends string = string> = {
  name: Name;
  /** Return adds a line here, so only the keyboard toolbar moves on. */
  multiline?: boolean;
  disabled?: boolean;
  /** Set false for controls without a keyboard, such as a switch or picker. */
  isText?: boolean;
};

/** The fields the keyboard can move through, in order. */
export const getFocusOrder = <Name extends string>(
  fields: readonly FocusChainField<Name>[],
): FocusChainField<Name>[] =>
  fields.filter(({ disabled, isText = true }) => isText && !disabled);

/** The field one step away, or null at the ends and for unknown names. */
export const getFocusTarget = <Name extends string>(
  fields: readonly FocusChainField<Name>[],
  from: string | null,
  step: 1 | -1,
): Name | null => {
  const order = getFocusOrder(fields);
  const index = order.findIndex(({ name }) => name === from);
  return index < 0 ? null : (order[index + step]?.name ?? null);
};

/** What the return key does: move on, finish, or add a line. */
export const getReturnKey = <Name extends string>(
  fields: readonly FocusChainField<Name>[],
  name: Name,
): "next" | "done" | "default" => {
  if (fields.find((field) => field.name === name)?.multiline) return "default";
  return getFocusTarget(fields, name, 1) === null ? "done" : "next";
};

export type SelectOption<Value extends string = string> = {
  value: Value;
  label: string;
  description?: string;
  /** Short trailing detail, shown as a badge. */
  meta?: string;
  /** Heading above this option and the ones after it with the same group. */
  group?: string;
  disabled?: boolean;
};

export const filterOptions = <Option extends SelectOption>(
  options: readonly Option[],
  query: string,
): Option[] => {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...options];
  return options.filter(({ label, description, meta }) =>
    [label, description, meta].some((text) =>
      text?.toLowerCase().includes(needle),
    ),
  );
};

/** Next enabled index in a direction, wrapping at the ends. -1 when none. */
export const moveActive = (
  options: readonly { disabled?: boolean }[],
  from: number,
  step: 1 | -1,
): number => {
  const count = options.length;
  // Nothing highlighted yet: down starts at the top and up at the bottom.
  let index = from < 0 && step < 0 ? 0 : from;
  for (let tries = 0; tries < count; tries += 1) {
    index = (index + step + count) % count;
    if (!options[index]?.disabled) return index;
  }
  return -1;
};

type OrderedField = { name: string; after?: string | readonly string[] };

/**
 * The fields a form clears when this one changes. A locked field keeps its value,
 * because nobody could fill it in again, and so does what depends on it alone.
 */
export const getClearedNames = (
  fields: readonly (OrderedField & { disabled?: boolean })[],
  name: string,
): string[] =>
  getDependentNames(
    fields.filter(({ disabled }) => !disabled),
    name,
  );

const getParents = ({ after }: OrderedField): readonly string[] =>
  after === undefined ? [] : typeof after === "string" ? [after] : after;

/**
 * Puts each field behind the ones it depends on, and keeps the order otherwise.
 * Unknown names and circles are ignored.
 */
export const orderFieldsByDependency = <Field extends OrderedField>(
  fields: readonly Field[],
): Field[] => {
  const byName = new Map(fields.map((field) => [field.name, field]));
  const visited = new Set<string>();
  const ordered: Field[] = [];
  const visit = (field: Field) => {
    if (visited.has(field.name)) return;
    visited.add(field.name);
    for (const parent of getParents(field)) {
      const parentField = byName.get(parent);
      if (parentField) visit(parentField);
    }
    ordered.push(field);
  };
  fields.forEach(visit);
  return ordered;
};

/** Every field that depends on this one, directly or not, in dependency order. */
export const getDependentNames = (
  fields: readonly OrderedField[],
  name: string,
): string[] => {
  const found = new Set([name]);
  // A name joins once, so this also ends when fields depend on each other.
  for (const current of found)
    for (const field of fields)
      if (getParents(field).includes(current)) found.add(field.name);
  found.delete(name);
  return orderFieldsByDependency(fields)
    .map((field) => field.name)
    .filter((fieldName) => found.has(fieldName));
};

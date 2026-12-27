/**
 * What a list holds, in words. One word such as "job" gets an "s" for several. Give both
 * when that is wrong, such as "entry" and "entries".
 */
export type RecordNoun =
  string | { readonly singular: string; readonly plural: string };

export const defaultNoun = { singular: "record", plural: "records" } as const;

export const resolveNoun = (
  noun: RecordNoun = defaultNoun,
): { singular: string; plural: string } =>
  typeof noun === "string"
    ? { singular: noun, plural: `${noun}s` }
    : { singular: noun.singular, plural: noun.plural };

export const nameRecords = (count: number, noun: RecordNoun | null): string => {
  const { singular, plural } = resolveNoun(noun ?? undefined);
  return count === 1 ? singular : plural;
};

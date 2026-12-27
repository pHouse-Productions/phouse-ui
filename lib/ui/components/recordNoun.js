"use client";
export const defaultNoun = { singular: "record", plural: "records" };
export const resolveNoun = (noun = defaultNoun) => typeof noun === "string"
    ? { singular: noun, plural: `${noun}s` }
    : { singular: noun.singular, plural: noun.plural };
export const nameRecords = (count, noun) => {
    const { singular, plural } = resolveNoun(noun ?? undefined);
    return count === 1 ? singular : plural;
};

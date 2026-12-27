/**
 * What a list holds, in words. One word such as "job" gets an "s" for several. Give both
 * when that is wrong, such as "entry" and "entries".
 */
export type RecordNoun = string | {
    readonly singular: string;
    readonly plural: string;
};
export declare const defaultNoun: {
    readonly singular: "record";
    readonly plural: "records";
};
export declare const resolveNoun: (noun?: RecordNoun) => {
    singular: string;
    plural: string;
};
export declare const nameRecords: (count: number, noun: RecordNoun | null) => string;

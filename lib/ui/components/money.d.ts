/**
 * Reads typed money as whole cents, without rounding. Returns undefined when blank,
 * and NaN for anything unclear, such as "12,5" or a third decimal.
 */
export declare const parseCents: (text: string) => number | undefined;
/** Writes whole cents as "1250.50", or as "1,250.50" with `grouped`. */
export declare const formatCents: (cents: number, { grouped }?: {
    grouped?: boolean;
}) => string;

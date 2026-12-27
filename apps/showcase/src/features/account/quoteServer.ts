import type { FileFieldItem, PickedFile } from "@phouse/ui";
import { z } from "zod";
import { pause } from "./mockAccount";

export const QuoteSchema = z.object({
  number: z.string().min(3, "Use at least 3 characters"),
  vendor: z.string().min(2, "Name the vendor"),
  amount: z.number().positive("Enter an amount above $0"),
});
export type Quote = z.infer<typeof QuoteSchema>;

/** What the pretend AI finds in a file. */
export type QuoteReading = Pick<Quote, "vendor" | "amount">;
export type QuoteFile = FileFieldItem<string, QuoteReading>;

const failedOnce = new Set<string>();

export const quoteServer = {
  upload: async (
    { name }: PickedFile,
    { signal }: { signal: AbortSignal },
  ): Promise<string> => {
    await pause(900, signal);
    return `stored/${name}/${Date.now()}`;
  },
  /** Fails on the first try for each file, to show the retry. */
  read: async (
    stored: string,
    { signal }: { signal: AbortSignal },
  ): Promise<QuoteReading> => {
    await pause(900, signal);
    if (!failedOnce.has(stored)) {
      failedOnce.add(stored);
      throw new Error("The first try always fails in this demo.");
    }
    return { vendor: "Tidewater Electric", amount: 4850 };
  },
  /** Q-100 is taken, to show a message from the server on its field. */
  save: async (quote: Quote): Promise<Quote> => {
    await pause(700);
    if (quote.number.toUpperCase() === "Q-100")
      throw Object.assign(new Error("Invalid quote"), {
        fieldErrors: { number: ["Q-100 is taken. Pick another number."] },
      });
    return quote;
  },
};

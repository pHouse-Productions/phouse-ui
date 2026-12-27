import { z } from "zod";

const BuildSchema = z.object({ commit: z.string(), builtAt: z.iso.datetime() });

/** "18ce96e · Dec 26, 19:04 UTC", from what `app.config.js` recorded. */
export const describeBuild = (build: unknown): string => {
  const { success, data } = BuildSchema.safeParse(build);
  if (!success) return "Development build";
  const time = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "UTC",
  }).format(new Date(data.builtAt));
  return `${data.commit} · ${time} UTC`;
};

export const buildStamp = describeBuild({
  commit: process.env.EXPO_PUBLIC_BUILD_COMMIT,
  builtAt: process.env.EXPO_PUBLIC_BUILT_AT,
});

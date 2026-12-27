import { execFileSync } from "node:child_process";

const git = (...args) => {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return ""; // A copy without its git history still builds.
  }
};

// Expo puts EXPO_PUBLIC_ values into the bundle and rebuilds the files that read them
// when they change. It lives in memory, so a build never changes a tracked file.
process.env.EXPO_PUBLIC_BUILD_COMMIT ??=
  git("rev-parse", "--short=7", "HEAD") || "unknown";
process.env.EXPO_PUBLIC_BUILT_AT ??= new Date().toISOString();

/** Records the commit and time of this build for the side menu, and keeps `app.json`. */
export default ({ config }) => config;

import type { McpClient, OAuthScope, Passkey } from "@phouse/ui";

/** Waits like a network would. Nothing here leaves the page. */
export const pause = (ms = 700, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new Error("Stopped"));
    });
  });

export const demoCode = "123456";
/** Some servers use shorter codes while people develop. */
export const shortDemoCode = "5678";

export const checkCode = async (code: string) => {
  await pause();
  if (code !== demoCode && code !== shortDemoCode)
    throw new Error(`That code is wrong. In this demo it is ${demoCode}.`);
};

export const samplePasskeys: readonly Passkey[] = [
  {
    id: "laptop",
    name: "Work laptop",
    createdLabel: "Jan 14, 2026",
    lastUsedLabel: "today",
  },
  {
    id: "phone",
    name: "Dana's phone",
    createdLabel: "Mar 2, 2026",
    lastUsedLabel: "Mar 9, 2026",
  },
];

export const endpointUrl = "https://api.example.com/mcp";

export const sampleClients: readonly McpClient[] = [
  {
    id: "claude",
    name: "Claude",
    scopes: ["jobs:read", "jobs:write", "quotes:read"],
    connectedLabel: "Feb 20, 2026",
    lastUsedLabel: "today",
  },
  {
    id: "cursor",
    name: "Cursor",
    scopes: ["jobs:read"],
    connectedLabel: "Mar 1, 2026",
    lastUsedLabel: "Mar 4, 2026",
  },
];

export const consentScopes: readonly OAuthScope[] = [
  {
    id: "jobs:read",
    label: "See your jobs and quotes",
    access: "read",
  },
  {
    id: "jobs:write",
    label: "Add and change jobs",
    description: "Dates, crews and notes",
    access: "write",
  },
  {
    id: "jobs:delete",
    label: "Delete jobs",
    description: "Deleted jobs cannot be brought back",
    access: "destructive",
  },
];

import { UIProvider } from "@phouse/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type ReactNode } from "react";
import { afterEach, vi } from "vitest";
import { settle } from "../../ui/src/testing/deferred";
import { render } from "../../ui/src/testing/render";

export * from "../../ui/src/testing/deferred";
export * from "../../ui/src/testing/globals";
export * from "../../ui/src/testing/queries";
export * from "../../ui/src/testing/render";

const clients: QueryClient[] = [];
afterEach(() => {
  for (const client of clients.splice(0)) client.clear();
});

/** Mounts a screen with its own cache and no automatic retries. */
export const renderApp = (node: ReactNode) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  clients.push(client);
  const wrap = (content: ReactNode) => (
    <QueryClientProvider client={client}>
      <UIProvider>{content}</UIProvider>
    </QueryClientProvider>
  );
  const view = render(wrap(node));
  return { client, rerender: (next: ReactNode) => view.rerender(wrap(next)) };
};

/** A request the test answers itself, in any order. */
export const createServer = <
  Request extends { signal: AbortSignal },
  Answer,
>() => {
  const calls: {
    request: Request;
    resolve: (answer: Answer) => void;
    reject: (error: Error) => void;
  }[] = [];
  const queryFn = vi.fn(
    (request: Request) =>
      new Promise<Answer>((resolve, reject) => {
        calls.push({ request, resolve, reject });
        // As `fetch` does. Reading the signal lets TanStack Query cancel.
        request.signal.addEventListener("abort", () =>
          reject(new Error("Aborted")),
        );
      }),
  );
  const at = (index: number) => {
    const call = calls.at(index);
    if (!call) throw new Error("There was no such request.");
    return call;
  };
  return {
    queryFn,
    count: () => calls.length,
    request: (index = -1) => at(index).request,
    answer: (answer: Answer, index = -1) =>
      act(async () => {
        at(index).resolve(answer);
        await settle();
      }),
    /** For an error with more than a message. Wrap it in `act`. */
    reject: (error: Error, index = -1) => at(index).reject(error),
    fail: (message: string, index = -1) =>
      act(async () => {
        at(index).reject(new Error(message));
        await settle();
      }),
  };
};

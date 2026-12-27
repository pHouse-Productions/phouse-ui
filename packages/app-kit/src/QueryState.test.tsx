// @vitest-environment happy-dom
import { Text } from "@phouse/ui";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { act } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { LoadMoreQuery } from "./LoadMoreQuery";
import { getServerFormErrors, isForbiddenError } from "./queryErrors";
import { QueryState, type QueryStateProps } from "./QueryState";
import {
  createServer,
  getTestId,
  press,
  queryTestId,
  renderApp,
  settle,
  wait,
} from "./testing";

type Request = { signal: AbortSignal; page: number };
let server: ReturnType<typeof createServer<Request, string[]>>;
beforeEach(() => {
  server = createServer();
});
const fail = async (error: Error, index = -1) => {
  await act(async () => {
    server.reject(error, index);
    await settle();
  });
};
const forbidden = () => Object.assign(new Error("Nope"), { status: 403 });
const page = () => document.body.textContent ?? "";

describe("isForbiddenError", () => {
  it.each([
    [{ status: 403 }, true],
    [{ statusCode: 403 }, true],
    [{ response: { status: 403 } }, true],
    [{ code: "FORBIDDEN" }, true],
    [{ data: { code: "FORBIDDEN", httpStatus: 403 } }, true],
    [forbidden(), true],
    [{ status: 500 }, false],
    [new Error("403"), false],
    [null, false],
    ["FORBIDDEN", false],
  ])("reads %j as %s", (error, expected) => {
    expect(isForbiddenError(error)).toBe(expected);
  });
});

describe("getServerFormErrors", () => {
  it.each([
    [{ fieldErrors: { email: ["Taken", "Short"] } }],
    [{ errors: { email: "Taken" } }],
    [{ errors: [{ field: "email", message: "Taken" }] }],
    [{ issues: [{ path: ["email"], message: "Taken" }] }],
    [{ response: { data: { errors: { email: ["Taken"] } } } }],
    [{ data: { fieldErrors: { email: "Taken" } } }],
  ])("finds the field in %j", (error) => {
    expect(getServerFormErrors(error)?.fields).toEqual({ email: "Taken" });
  });
  it("finds nothing in a plain error", () => {
    expect(getServerFormErrors(new Error("Down"))).toBeNull();
    expect(getServerFormErrors(undefined)).toBeNull();
  });
});

describe("QueryState", () => {
  const Screen = (props: Partial<QueryStateProps<string[]>>) => {
    const query = useQuery({
      queryKey: ["jobs"],
      queryFn: ({ signal }) => server.queryFn({ signal, page: 1 }),
    });
    return (
      <QueryState
        query={query}
        isEmpty={(rows) => rows.length === 0}
        empty={<Text>No jobs</Text>}
        {...props}
      >
        {(rows) => <Text testID="rows">{rows.join()}</Text>}
      </QueryState>
    );
  };
  const refresh = (client: ReturnType<typeof renderApp>["client"]) =>
    act(async () => {
      void client.refetchQueries();
      await settle();
    });

  it("goes from loading to loaded, or to empty", async () => {
    const { client } = renderApp(<Screen />);
    expect(queryTestId("query-loading")).not.toBeNull();
    await server.answer(["a", "b"]);
    expect(getTestId("rows").textContent).toBe("a,b");
    await refresh(client);
    await server.answer([]);
    expect(page()).toContain("No jobs");
  });

  it("offers a retry when the first load fails", async () => {
    renderApp(<Screen errorTitle="The jobs did not load" />);
    await fail(new Error("Server down"));
    expect(page()).toContain("The jobs did not load");
    expect(page()).toContain("Server down");
    press(getTestId("query-retry"));
    await wait();
    await server.answer(["a"]);
    expect(getTestId("rows").textContent).toBe("a");
  });

  it("offers no retry without access", async () => {
    renderApp(<Screen />);
    await fail(forbidden());
    expect(queryTestId("query-error")).not.toBeNull();
    expect(queryTestId("query-retry")).toBeNull();
  });

  it("keeps the rows when a refresh fails, and clears the error after a retry", async () => {
    const { client } = renderApp(<Screen />);
    await server.answer(["a"]);
    await refresh(client);
    await fail(new Error("Server down"));
    expect(getTestId("rows").textContent).toBe("a");
    expect(queryTestId("query-refresh-error")).not.toBeNull();
    press(getTestId("query-retry"));
    press(getTestId("query-retry"));
    await wait();
    expect(server.count()).toBe(3);
    await server.answer(["a", "b"]);
    expect(getTestId("rows").textContent).toBe("a,b");
    expect(queryTestId("query-refresh-error")).toBeNull();
  });

  it("keeps the rows but hides the retry when access was taken away", async () => {
    const { client } = renderApp(<Screen />);
    await server.answer(["a"]);
    await refresh(client);
    await fail(forbidden());
    expect(getTestId("rows").textContent).toBe("a");
    expect(queryTestId("query-refresh-error")).not.toBeNull();
    expect(queryTestId("query-retry")).toBeNull();
  });

  it("takes your word on what is forbidden", async () => {
    renderApp(<Screen isForbidden />);
    await fail(new Error("Odd server"));
    expect(queryTestId("query-retry")).toBeNull();
  });
});

describe("LoadMoreQuery", () => {
  const Screen = () => {
    const query = useInfiniteQuery({
      queryKey: ["jobs"],
      queryFn: ({ signal, pageParam }) =>
        server.queryFn({ signal, page: pageParam }),
      initialPageParam: 1,
      getNextPageParam: (_last, pages) => pages.length + 1,
    });
    return (
      <QueryState query={query}>
        {({ pages }) => (
          <>
            <Text testID="rows">{pages.flat().join()}</Text>
            <LoadMoreQuery query={query} loadedCount={pages.flat().length} />
          </>
        )}
      </QueryState>
    );
  };

  it("adds one page per press", async () => {
    renderApp(<Screen />);
    await server.answer(["a"]);
    act(() => {
      getTestId("load-more-button").click();
      getTestId("load-more-button").click();
    });
    press(getTestId("load-more-button"));
    await wait();
    expect(server.count()).toBe(2);
    expect(server.request().page).toBe(2);
    await server.answer(["b"]);
    expect(getTestId("rows").textContent).toBe("a,b");
  });

  it("keeps the rows after a failed page, and retries only that page", async () => {
    renderApp(<Screen />);
    await server.answer(["a"]);
    press(getTestId("load-more-button"));
    await wait();
    await fail(new Error("Server down"));
    expect(getTestId("rows").textContent).toBe("a");
    expect(queryTestId("query-refresh-error")).toBeNull();
    press(getTestId("load-more-retry"));
    await wait();
    expect(server.request().page).toBe(2);
    await server.answer(["b"]);
    expect(getTestId("rows").textContent).toBe("a,b");
  });

  it("offers no retry without access", async () => {
    renderApp(<Screen />);
    await server.answer(["a"]);
    press(getTestId("load-more-button"));
    await wait();
    await fail(forbidden());
    expect(getTestId("rows").textContent).toBe("a");
    expect(page()).toContain("The next rows did not load");
    expect(queryTestId("load-more-retry")).toBeNull();
  });
});

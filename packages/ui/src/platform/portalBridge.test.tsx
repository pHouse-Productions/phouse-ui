// @vitest-environment happy-dom
import {
  createContext,
  memo,
  StrictMode,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Portal, PortalProvider, ThemeProvider } from "../index";
import { getTestId, queryTestId } from "../testing/queries";
import { press, render } from "../testing/render";

// Tests pick web files first. The host for native overlays is another file.
vi.mock("./PortalProvider", () => vi.importActual("./PortalProvider.tsx"));

const Route = createContext("no route");
const Draft = createContext<{ title: string } | null>(null);
const Unset = createContext<string | undefined>("default");
const mounts = vi.fn();
beforeEach(() => mounts.mockReset());

const Probe = ({ id = "probe" }: { id?: string }) => {
  useEffect(() => mounts(), []);
  const route = useContext(Route);
  const draft = useContext(Draft);
  const unset = useContext(Unset);
  return (
    <span data-testid={id}>
      {[route, draft?.title ?? "no draft", String(unset)].join(" / ")}
    </span>
  );
};
const read = (id = "probe") => getTestId(id).textContent;

const app = (
  bridge: Parameters<typeof PortalProvider>[0]["bridge"],
  children: ReactNode,
) => (
  <ThemeProvider>
    <PortalProvider bridge={bridge}>{children}</PortalProvider>
  </ThemeProvider>
);
const both = [Route, Draft];
const Screen = ({
  route,
  title,
  children = (
    <Portal>
      <Probe />
    </Portal>
  ),
}: {
  route: string;
  title: string;
  children?: ReactNode;
}) => (
  <Route.Provider value={route}>
    <Draft.Provider value={{ title }}>
      <div data-testid="caller">{children}</div>
    </Draft.Provider>
  </Route.Provider>
);

describe("the bridge of a native PortalProvider", () => {
  it("draws outside the caller, so contexts are lost without it", () => {
    render(app(undefined, <Screen route="/jobs" title="Roof" />));
    expect(getTestId("caller").contains(getTestId("probe"))).toBe(false);
    expect(read()).toBe("no route / no draft / default");
  });

  it("carries the listed contexts and no others", () => {
    const { rerender } = render(
      app([Route], <Screen route="/jobs" title="Roof" />),
    );
    expect(read()).toBe("/jobs / no draft / default");
    rerender(app(both, <Screen route="/jobs" title="Roof" />));
    expect(read()).toBe("/jobs / Roof / default");
  });

  it("follows new values without a remount", () => {
    const { rerender } = render(
      app(both, <Screen route="/jobs" title="Roof" />),
    );
    rerender(app(both, <Screen route="/quotes" title="Wall" />));
    expect(read()).toBe("/quotes / Wall / default");
    expect(mounts).toHaveBeenCalledOnce();
  });

  it("follows a value when nothing else renders the caller again", () => {
    const Overlay = memo(() => (
      <Portal>
        <Probe />
      </Portal>
    ));
    const Counter = ({ children }: { children: ReactNode }) => {
      const [count, setCount] = useState(0);
      return (
        <Route.Provider value={`/${count}`}>
          <button data-testid="next" onClick={() => setCount(count + 1)} />
          {children}
        </Route.Provider>
      );
    };
    render(
      <StrictMode>
        {app(
          both,
          <Counter>
            <Overlay />
          </Counter>,
        )}
      </StrictMode>,
    );
    expect(read()).toBe("/0 / no draft / default");
    press(getTestId("next"));
    press(getTestId("next"));
    expect(read()).toBe("/2 / no draft / default");
  });

  it("keeps defaults, undefined and the nearest provider's value", () => {
    render(
      app(
        [Unset, Route],
        <Unset.Provider value={undefined}>
          <Portal>
            <Probe />
          </Portal>
          <Route.Provider value="/outer">
            <Route.Provider value="/inner">
              <Portal>
                <Probe id="inner" />
              </Portal>
            </Route.Provider>
          </Route.Provider>
        </Unset.Provider>,
      ),
    );
    expect(read()).toBe("no route / no draft / undefined");
    expect(read("inner")).toBe("/inner / no draft / undefined");
  });

  it("reaches an overlay inside an overlay", () => {
    const nested = (
      <Portal>
        <Draft.Provider value={{ title: "Changed" }}>
          <Portal>
            <Probe />
          </Portal>
        </Draft.Provider>
      </Portal>
    );
    const { rerender } = render(
      app(
        both,
        <Screen route="/jobs" title="Roof">
          {nested}
        </Screen>,
      ),
    );
    expect(read()).toBe("/jobs / Changed / default");
    rerender(
      app(
        both,
        <Screen route="/quotes" title="Roof">
          {nested}
        </Screen>,
      ),
    );
    expect(read()).toBe("/quotes / Changed / default");
  });

  it("takes a list that grows, shrinks or is written inline", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const screen = <Screen route="/jobs" title="Roof" />;
    const { rerender } = render(app([Route], screen));
    rerender(app([Route], screen));
    expect(mounts).toHaveBeenCalledOnce();
    rerender(app([Route, Draft, Unset], screen));
    expect(read()).toBe("/jobs / Roof / default");
    rerender(app([Draft], screen));
    expect(read()).toBe("no route / Roof / default");
    rerender(app(undefined, screen));
    expect(read()).toBe("no route / no draft / default");
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it("removes the content with its caller", () => {
    const { rerender } = render(
      app(both, <Screen route="/jobs" title="Roof" />),
    );
    rerender(app(both, null));
    expect(queryTestId("probe")).toBeNull();
  });
});

// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";
import {
  Drawer,
  MarkdownView,
  RecordShell,
  UIProvider,
  type MarkdownConfig,
} from "../index";
import { getTestId, wait } from "../testing/queries";
import { press, render } from "../testing/render";

// Tests pick web files first. On a phone, overlays draw at the root.
vi.mock("../platform/PortalProvider", () =>
  vi.importActual("../platform/PortalProvider.tsx"),
);

const prepare = (text: string) => text.replaceAll("(/", "(https://a.co/");
const app = (markdown: MarkdownConfig) => (
  <UIProvider reducedMotion markdown={markdown}>
    <div data-testid="caller">
      <Drawer visible onClose={() => undefined} title="Job">
        <div data-testid="content">
          <MarkdownView value="[One](/1)" />
          <RecordShell
            actions={[]}
            metadata={[
              { label: "Notes", value: "[Two](/2)", format: "markdown" },
            ]}
          />
        </div>
      </Drawer>
    </div>
  </UIProvider>
);

it("reaches Markdown in a drawer that draws at the root of a phone", async () => {
  const first = vi.fn();
  const { rerender } = render(app({ onLinkPress: first, prepare }));
  await wait();
  const content = getTestId("content");
  expect(getTestId("caller").contains(content)).toBe(false);
  const pressLinks = () => content.querySelectorAll("a").forEach(press);
  pressLinks();
  expect(first.mock.calls).toEqual([["https://a.co/1"], ["https://a.co/2"]]);

  // A new handler counts while the drawer is open.
  const second = vi.fn();
  rerender(app({ onLinkPress: second, prepare }));
  pressLinks();
  expect(first).toHaveBeenCalledTimes(2);
  expect(second).toHaveBeenCalledTimes(2);
});

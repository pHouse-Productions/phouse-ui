// @vitest-environment happy-dom
import { UIProvider } from "@phouse/ui";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import OverlaysAndFeedback from "../../app/overlays";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe("Overlays showcase", () => {
  it("mounts only one Scope review dialog when opening dock & notices", () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    try {
      act(() => {
        root.render(
          <UIProvider reducedMotion>
            <OverlaysAndFeedback />
          </UIProvider>,
        );
      });
      const trigger = document.querySelector<HTMLElement>(
        '[data-testid="open-dialog-dock"]',
      );
      expect(trigger).toBeTruthy();
      act(() => {
        trigger?.click();
      });
      const dialogs = [...document.querySelectorAll('[role="dialog"]')].filter(
        (el) => el.getAttribute("aria-label") === "Scope review",
      );
      expect(dialogs).toHaveLength(1);
    } finally {
      act(() => root.unmount());
      container.remove();
    }
  });
});

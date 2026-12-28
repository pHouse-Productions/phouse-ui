// @vitest-environment happy-dom
import { createRef, type ReactNode } from "react";
import { Text as RNText, type ScrollViewInstance } from "react-native";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  Drawer,
  HitlActionCard,
  RecordDetailView,
  Text,
  UIProvider,
  type AiAction,
} from "../index";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, render, setWindowWidth } from "../testing/render";

const noop = () => undefined;
const app = (node: ReactNode) => <UIProvider reducedMotion>{node}</UIProvider>;
beforeEach(() => setWindowWidth(1280));

describe("RecordDetailView upgrades", () => {
  it("renders status, badge, and multiple badges together", () => {
    render(
      app(
        <RecordDetailView
          title="Pump swap"
          status={{ label: "Open", tone: "accent" }}
          badge={{ label: "Urgent", tone: "danger" }}
          badges={[
            { label: "Approved", tone: "success", dot: true },
            { label: "Net 30" },
          ]}
        />,
      ),
    );
    const header = getTestId("detail-title").parentElement?.textContent ?? "";
    for (const label of ["Open", "Urgent", "Approved", "Net 30"])
      expect(header).toContain(label);
  });

  it("renders fullWidth metadata cells outside the compact grid", () => {
    render(
      app(
        <RecordDetailView
          title="Inspection"
          metadata={[
            { label: "Site", value: "Harbor" },
            { label: "Summary", value: "Checked seals.", fullWidth: true },
            { label: "Hours", value: 4.5 },
          ]}
        />,
      ),
    );
    const card = [...document.querySelectorAll("div")].find(
      (n) => n.textContent === "Summary",
    )?.parentElement;
    expect(card?.textContent).toContain("Checked seals.");
    expect(card && getComputedStyle(card).alignSelf).toBe("stretch");
  });

  it("renders loading, missing, and error states cleanly", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      app(<RecordDetailView loading onClose={onClose} />),
    );
    expect(getTestId("detail-loading")).toBeTruthy();
    press(getRole("button", "Close"));
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(
      app(
        <RecordDetailView
          title="Missing"
          missing
          missingMessage="Archived."
          onClose={onClose}
        />,
      ),
    );
    expect(getTestId("detail-missing").textContent).toContain("Archived.");
    expect(queryTestId("detail-loading")).toBeNull();
    rerender(
      app(
        <RecordDetailView
          title="Job J-1"
          error="Refresh failed."
          metadata={[{ label: "Site", value: "East" }]}
        />,
      ),
    );
    expect(getTestId("detail-error").textContent).toContain("Refresh failed.");
  });

  it("supports href header actions and headerExtra without breaking expand order", () => {
    render(
      app(
        <Drawer
          visible
          onClose={noop}
          title="Job"
          hideHeader
          scrollable={false}
        >
          <RecordDetailView
            title="Job"
            onClose={noop}
            headerExtra={
              <Button size="sm" variant="ghost">
                Print
              </Button>
            }
            primaryAction={{ label: "Open page", href: "/jobs/1" }}
            secondaryActions={[{ label: "Edit", onPress: noop }]}
          />
        </Drawer>,
      ),
    );
    const link = getRole("link", "Open page");
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/jobs/1");
    expect(getRole("button", "Print")).toBeTruthy();
    expect(getTestId("drawer-expand").nextElementSibling).toBe(
      getRole("button", "Close"),
    );
  });

  it("forwards scrollRef and scrollEnabled", () => {
    const scrollRef = createRef<ScrollViewInstance>();
    render(
      app(
        <RecordDetailView
          title="Sign-off"
          scrollRef={scrollRef}
          scrollEnabled={false}
        >
          <RNText>Pad</RNText>
        </RecordDetailView>,
      ),
    );
    expect(scrollRef.current).toBeTruthy();
  });
});

describe("Drawer width and docked mode", () => {
  const frameOf = (id: string) => getTestId(id).parentElement?.parentElement;
  it("defaults overlay width to 460px and respects custom width", () => {
    const { rerender } = render(
      app(
        <Drawer visible onClose={noop} title="Details">
          <Text>Body</Text>
        </Drawer>,
      ),
    );
    expect(getComputedStyle(frameOf("side-drawer")!).width).toBe("460px");
    rerender(
      app(
        <Drawer visible onClose={noop} title="Details" width={560} expandable>
          <Text>Body</Text>
        </Drawer>,
      ),
    );
    expect(getComputedStyle(frameOf("side-drawer")!).width).toBe("560px");
    press(getTestId("drawer-expand"));
    expect(getComputedStyle(frameOf("side-drawer")!).width).toBe("100%");
  });

  it("renders docked mode inline without modal chrome and supports expand", async () => {
    const onExpand = vi.fn();
    const { rerender } = render(
      app(
        <Drawer
          visible
          docked
          width={380}
          expandable
          onExpand={onExpand}
          onClose={noop}
          title="Inspector"
        >
          <Text>Inline</Text>
        </Drawer>,
      ),
    );
    const docked = getTestId("docked-drawer");
    expect(docked.getAttribute("role")).toBe("complementary");
    expect(queryTestId("overlay-backdrop")).toBeNull();
    expect(getComputedStyle(docked.parentElement!).width).toBe("380px");
    press(getTestId("drawer-expand"));
    expect(onExpand).toHaveBeenCalledTimes(1);
    rerender(
      app(
        <Drawer
          visible={false}
          docked
          width={380}
          onClose={noop}
          title="Inspector"
        >
          <Text>Inline</Text>
        </Drawer>,
      ),
    );
    await wait(10);
    expect(queryTestId("docked-drawer")).toBeNull();
  });

  it("supports RecordDetailView expandHref inside a docked drawer and phone fallback", () => {
    const { rerender } = render(
      app(
        <Drawer
          visible
          docked
          hideHeader
          scrollable={false}
          onClose={noop}
          title="Job"
        >
          <RecordDetailView title="Job" expandHref="/jobs/42" onClose={noop} />
        </Drawer>,
      ),
    );
    expect(getRole("link", "Expand to full screen").getAttribute("href")).toBe(
      "/jobs/42",
    );
    setWindowWidth(390);
    rerender(
      app(
        <Drawer visible docked onClose={noop} title="Inspector">
          <Text>Body</Text>
        </Drawer>,
      ),
    );
    expect(getTestId("bottom-sheet")).toBeTruthy();
    expect(queryTestId("docked-drawer")).toBeNull();
  });
});

describe("HitlActionCard upgrades", () => {
  const base: AiAction = {
    id: "inv-1",
    risk: "write",
    title: "Update invoice #42",
    diffs: [
      { label: "Due", before: "Mar 10", after: "Mar 24" },
      { label: "Old PO", before: "PO-001" },
      { label: "Memo", after: "Rush" },
    ],
    warnings: ["Customer receives revised PDF."],
    resultLink: { label: "View invoice", href: "/invoices/42" },
  };

  it("renders diffs, warnings, editLabel, collapseDetails, and resultLink after approval", async () => {
    const onEdit = vi.fn();
    render(
      app(
        <HitlActionCard
          action={base}
          collapseDetails
          onEdit={onEdit}
          editLabel="Edit invoice"
          onApprove={async () => undefined}
        />,
      ),
    );
    for (const s of ["Mar 10", "Mar 24", "PO-001", "Rush"])
      expect(getTestId("diffs-inv-1").textContent).toContain(s);
    expect(getTestId("warnings-inv-1").textContent).toContain(
      "Customer receives revised PDF.",
    );
    expect(queryTestId("result-link-inv-1")).toBeNull();
    press(getRole("button", "Edit invoice"));
    expect(onEdit).toHaveBeenCalledTimes(1);
    press(getTestId("approve-inv-1"));
    await wait(10);
    expect(queryTestId("edit-inv-1")).toBeNull();
    expect(getTestId("details-inv-1").getAttribute("aria-expanded")).toBe(
      "false",
    );
    expect(getRole("link", "View invoice").getAttribute("href")).toBe(
      "/invoices/42",
    );
  });

  it("uses default Edit in form label and invokes resultLink.onPress", async () => {
    const onOpen = vi.fn();
    render(
      app(
        <HitlActionCard
          action={{
            id: "j-1",
            risk: "write",
            title: "Move job",
            resultLink: { label: "Open job", onPress: onOpen },
          }}
          onEdit={noop}
          onApprove={async () => undefined}
        />,
      ),
    );
    expect(queryRole("button", "Edit in form")).toBeTruthy();
    press(getTestId("approve-j-1"));
    await wait(10);
    press(getTestId("result-link-j-1"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it.each(["expired", "conflict", "unknown"] as const)(
    "offers only Ask again when the status is %s",
    (status) => {
      const onAskAgain = vi.fn();
      const action: AiAction = {
        ...base,
        status,
        error: "The server said why.",
        outcomeDetail: "Nothing was confirmed.",
      };
      render(
        app(
          <HitlActionCard
            action={action}
            onApprove={noop}
            onAskAgain={onAskAgain}
            askAgainLabel="Ask for a new one"
          />,
        ),
      );
      expect(queryTestId("approve-inv-1")).toBeNull();
      expect(queryTestId("reject-inv-1")).toBeNull();
      expect(getTestId("action-inv-1").textContent).toContain(
        "The server said why.",
      );
      expect(getTestId("outcome-inv-1").textContent).toBe(
        "Nothing was confirmed.",
      );
      press(getRole("button", "Ask for a new one"));
      expect(onAskAgain).toHaveBeenCalledWith(action);
    },
  );

  it("retries a failure unless retryable is false", () => {
    const card = (retryable?: boolean) =>
      app(
        <HitlActionCard
          action={{ ...base, status: "failed", error: "Over the limit." }}
          retryable={retryable}
          onApprove={noop}
          onAskAgain={noop}
        />,
      );
    const view = render(card());
    expect(getTestId("approve-inv-1").textContent).toBe("Retry: Approve");
    expect(queryTestId("ask-again-inv-1")).toBeNull();
    view.rerender(card(false));
    expect(queryTestId("approve-inv-1")).toBeNull();
    expect(getTestId("ask-again-inv-1").textContent).toBe("Ask again");
    expect(getTestId("action-inv-1").textContent).toContain("Over the limit.");
  });

  it("keeps an outcome from onApprove, and names the dismiss button", async () => {
    render(
      app(
        <HitlActionCard
          action={base}
          dismissLabel="Not now"
          onApprove={async () => ({
            status: "conflict",
            outcomeDetail: "Lee changed it at 9:40.",
          })}
        />,
      ),
    );
    expect(getTestId("reject-inv-1").textContent).toBe("Not now");
    press(getTestId("approve-inv-1"));
    await wait(10);
    expect(getTestId("action-inv-1").textContent).toContain("Conflict");
    expect(getTestId("outcome-inv-1").textContent).toBe(
      "Lee changed it at 9:40.",
    );
  });

  it("resets destructive acknowledgement when diffs or warnings change", async () => {
    const onApprove = vi.fn();
    const action: AiAction = {
      id: "d-1",
      risk: "destructive",
      title: "Delete vendor",
      diffs: [{ label: "Vendor", before: "Acme" }],
      warnings: ["Unlinks 2 jobs."],
    };
    const view = render(
      app(<HitlActionCard action={action} onApprove={onApprove} />),
    );
    press(getTestId("acknowledge-d-1"));
    view.rerender(
      app(
        <HitlActionCard
          action={{ ...action, diffs: [{ label: "Vendor", before: "Beta" }] }}
          onApprove={onApprove}
        />,
      ),
    );
    press(getTestId("approve-d-1"));
    await wait(10);
    expect(onApprove).not.toHaveBeenCalled();
    press(getTestId("acknowledge-d-1"));
    view.rerender(
      app(
        <HitlActionCard
          action={{ ...action, warnings: ["Unlinks 5 jobs."] }}
          onApprove={onApprove}
        />,
      ),
    );
    press(getTestId("approve-d-1"));
    await wait(10);
    expect(onApprove).not.toHaveBeenCalled();
  });
});

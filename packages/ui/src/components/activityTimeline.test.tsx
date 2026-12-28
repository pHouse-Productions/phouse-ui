// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import {
  ActivityTimeline,
  Text,
  UIProvider,
  type ActivityItem,
  type ActivityTimelineProps,
} from "../index";
import { getRole, getTestId, queryRole, queryTestId } from "../testing/queries";
import { press, render } from "../testing/render";

const plain: ActivityItem[] = [
  { id: "3", title: "Sent", time: "9:40 AM" },
  { id: "2", title: "Priced", time: "8:10 AM" },
  { id: "1", title: "Created", time: "4:00 PM" },
];
const byDay = plain.map((item, index) => ({
  ...item,
  dateGroup: index < 2 ? "Today" : "Yesterday",
}));
const timeline = (props: Partial<ActivityTimelineProps> = {}) => (
  <UIProvider reducedMotion>
    <ActivityTimeline items={plain} {...props} />
  </UIProvider>
);
const count = (role: string) =>
  document.querySelectorAll(`[role="${role}"]`).length;

describe("ActivityTimeline", () => {
  it("stays one plain list without the new props", () => {
    render(timeline());
    const list = getRole("list", "Activity");
    expect(list.children).toHaveLength(3);
    expect(list.children[0]?.textContent).toBe("Sent9:40 AM");
    expect(count("heading") + count("group") + count("button")).toBe(0);
  });

  it("puts each day under one heading", () => {
    render(timeline({ items: byDay }));
    expect(count("heading")).toBe(2);
    expect(getRole("list", "Today").children).toHaveLength(2);
    expect(getRole("list", "Yesterday").children).toHaveLength(1);
  });

  it("draws badges, links and details", () => {
    const onPress = vi.fn();
    render(
      timeline({
        items: [
          { ...plain[0]!, badge: { label: "Email", tone: "accent" }, onPress },
          { ...plain[1]!, badge: "Draft", href: "/quotes/2" },
          { ...plain[2]!, detail: <Text>From a template</Text> },
        ],
      }),
    );
    press(getRole("button", "Sent, Email, 9:40 AM"));
    expect(onPress).toHaveBeenCalledOnce();
    expect(getRole("link", "Priced, Draft, 8:10 AM").getAttribute("href")).toBe(
      "/quotes/2",
    );
    const toggle = getTestId("activity-1-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    press(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(queryRole("button", "Hide details: Created")).toBeTruthy();
  });

  it("loads more, and keeps details open after the last page", () => {
    const onLoadMore = vi.fn();
    const items = [{ ...plain[0]!, detail: <Text>More</Text> }];
    const { rerender } = render(timeline({ items, hasMore: true, onLoadMore }));
    press(getTestId("activity-3-toggle"));
    press(getTestId("load-more-button"));
    expect(onLoadMore).toHaveBeenCalledOnce();
    rerender(
      timeline({
        items: [...items, ...plain.slice(1)],
        hasMore: false,
        onLoadMore,
      }),
    );
    expect(queryTestId("load-more")).toBeNull();
    expect(getTestId("activity-3-toggle").getAttribute("aria-expanded")).toBe(
      "true",
    );
  });
});

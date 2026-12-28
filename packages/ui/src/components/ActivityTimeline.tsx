import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronUp from "lucide-react-native/icons/chevron-up";
import { useId, useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { textSize } from "../tokens/scales";
import { getToneColors, type StatusTone } from "../tokens/theme";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { getLinkProps, type LinkTarget } from "./linkProps";
import { LoadMore } from "./LoadMore";
import { Heading, Text } from "./Text";

/** With `onPress` or `href` its words are a button or a link. */
export type ActivityItem = LinkTarget & {
  id: string;
  title: string;
  description?: string;
  /** Already formatted, such as "Mar 12, 9:40 AM". */
  time: string;
  /** Colors the dot. The title must still say what happened. */
  tone?: StatusTone;
  /** A short status beside the title. */
  badge?: string | { label: string; tone?: StatusTone };
  /** More about it, behind a "Show details" button. */
  detail?: ReactNode;
  /**
   * The day it belongs to, already formatted, such as "Today" or "Mar 12". Items in a
   * row with the same day share one heading.
   */
  dateGroup?: string;
};

export type ActivityTimelineProps = SlotProps<"ActivityTimeline"> & {
  items: readonly ActivityItem[];
  "aria-label"?: string;
  /** There are older events. Shows a "Load more" button that runs `onLoadMore`. */
  hasMore?: boolean;
  onLoadMore?: () => unknown;
  loadingMore?: boolean;
  /** Why the older events did not load. The ones on screen stay. */
  loadMoreError?: Error | string | null;
  /** Every event there is, when the server says. */
  totalCount?: number;
};

type Group = { key: string; day: string | undefined; items: ActivityItem[] };

const groupByDay = (items: readonly ActivityItem[]): Group[] => {
  const groups: Group[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last && last.day === item.dateGroup) last.items.push(item);
    else {
      // Counts repeats, so a group keeps its key when events join either end.
      const repeats = groups.filter(({ day }) => day === item.dateGroup).length;
      groups.push({
        key: `${item.dateGroup ?? ""}-${repeats}`,
        day: item.dateGroup,
        items: [item],
      });
    }
  }
  return groups;
};

/** What happened to a record, newest first. */
export const ActivityTimeline = ({
  items,
  "aria-label": ariaLabel = "Activity",
  hasMore = false,
  onLoadMore,
  loadingMore = false,
  loadMoreError,
  totalCount,
  styles: slotStyles,
  style,
}: ActivityTimelineProps) => {
  const styles = useStyles();
  const slot = useSlots("ActivityTimeline", slotStyles);
  const draw = (events: readonly ActivityItem[]) =>
    events.map((item, index) => (
      <Event
        key={item.id}
        item={item}
        isLast={index === events.length - 1}
        slot={slot}
      />
    ));
  const hasDays = items.some(({ dateGroup }) => dateGroup !== undefined);
  // Not `hasMore`, so the last page does not build the list again and close details.
  if (!hasDays && onLoadMore === undefined)
    return (
      <View
        role="list"
        aria-label={ariaLabel}
        style={slot("root", styles.list, style)}
      >
        {draw(items)}
      </View>
    );
  return (
    <View
      role="group"
      aria-label={ariaLabel}
      style={slot("root", styles.list, style)}
    >
      {groupByDay(items).map(({ key, day, items: events }) => (
        <View key={key} style={slot("group", styles.list)}>
          {day !== undefined && (
            <Heading
              level={3}
              variant="label"
              tone="muted"
              style={slot("groupTitle", styles.groupTitle)}
            >
              {day}
            </Heading>
          )}
          <View role="list" aria-label={day ?? ariaLabel} style={styles.list}>
            {draw(events)}
          </View>
        </View>
      ))}
      {onLoadMore && hasMore && (
        <LoadMore
          loadedCount={items.length}
          totalCount={totalCount}
          hasMore
          onLoadMore={onLoadMore}
          loading={loadingMore}
          error={loadMoreError}
        />
      )}
    </View>
  );
};

const Event = ({
  item,
  isLast,
  slot,
}: {
  item: ActivityItem;
  isLast: boolean;
  slot: SlotResolver<"ActivityTimeline">;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, 0);
  const [isOpen, setOpen] = useState(false);
  const detailId = useId();
  const { title, description, time, tone = "neutral", detail } = item;
  const badge =
    typeof item.badge === "string" ? { label: item.badge } : item.badge;
  const link = getLinkProps(item);
  const heading = <Text style={slot("title", styles.title)}>{title}</Text>;
  const words = (
    <>
      {badge ? (
        <View style={styles.titleRow}>
          {heading}
          <Badge size="sm" tone={badge.tone}>
            {badge.label}
          </Badge>
        </View>
      ) : (
        heading
      )}
      {description && (
        <Text
          variant="label"
          tone="muted"
          style={slot("description", styles.description)}
        >
          {description}
        </Text>
      )}
      <Text variant="caption" tone="subtle" tabular style={slot("time")}>
        {time}
      </Text>
    </>
  );
  return (
    <View role="listitem" style={slot("item", styles.item)}>
      <View style={styles.rail}>
        <View
          style={slot("marker", [
            styles.marker,
            { backgroundColor: getToneColors(colors, tone).solid },
          ])}
        />
        {!isLast && <View style={slot("line", styles.line)} />}
      </View>
      <View style={styles.text}>
        {link ? (
          <Pressable
            {...interactionProps}
            {...link}
            aria-label={[title, badge?.label, description, time]
              .filter(Boolean)
              .join(", ")}
            style={slot(
              ["link", hovered && "linkHovered", pressed && "linkPressed"],
              [styles.link, (hovered || pressed) && styles.linkOn, focusRing],
            )}
            testID={`activity-${item.id}`}
          >
            {words}
          </Pressable>
        ) : (
          words
        )}
        {detail != null && detail !== false && (
          <>
            <Button
              size="sm"
              variant="ghost"
              rightIcon={isOpen ? ChevronUp : ChevronDown}
              aria-label={`${isOpen ? "Hide" : "Show"} details: ${title}`}
              aria-expanded={isOpen}
              aria-controls={detailId}
              onPress={() => setOpen((open) => !open)}
              style={styles.toggle}
              testID={`activity-${item.id}-toggle`}
            >
              {isOpen ? "Hide details" : "Show details"}
            </Button>
            <Collapsible open={isOpen} id={detailId}>
              <View style={slot("detail", styles.detail)}>{detail}</View>
            </Collapsible>
          </>
        )}
      </View>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, radii, spacing, typography }) => ({
    list: { alignSelf: "stretch" },
    item: { flexDirection: "row", gap: spacing.md },
    rail: { alignItems: "center", width: 10 },
    marker: { borderRadius: radii.full, height: 10, marginTop: 5, width: 10 },
    line: {
      backgroundColor: colors.border,
      flex: 1,
      marginTop: spacing.xs,
      width: borders.width,
    },
    text: { flex: 1, gap: spacing.xxs, paddingBottom: spacing.lg },
    title: { fontWeight: "500", ...textSize(typography.control) },
    description: { fontWeight: "400" },
    titleRow: {
      alignItems: "center",
      columnGap: spacing.sm,
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: spacing.xxs,
    },
    // Its color reaches past the words, which stay in line with the others.
    link: {
      borderRadius: radii.sm,
      gap: spacing.xxs,
      marginHorizontal: -spacing.sm,
      marginVertical: -spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    linkOn: { backgroundColor: colors.surfaceHover },
    toggle: { alignSelf: "flex-start", marginLeft: -spacing.md },
    detail: { paddingTop: spacing.xs },
    groupTitle: { paddingBottom: spacing.sm },
  }),
);

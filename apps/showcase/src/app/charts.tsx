import {
  Avatar,
  Card,
  CardContent,
  createThemedStyles,
  SegmentedControl,
  Sparkline,
  Text,
  TimeSeriesChart,
  type AvatarSize,
  type StatusTone,
} from "@phouse/ui";
import Server from "lucide-react-native/icons/server";
import { useState } from "react";
import { View } from "react-native";
import { Cluster, Page, Section } from "../components/Page";
import {
  dailyRequests,
  latency,
  servers,
  uptime,
} from "../features/fleet/fleetData";

const sizes: readonly AvatarSize[] = ["xs", "sm", "md", "lg"];
const people: { name: string; status: StatusTone; statusLabel: string }[] = [
  { name: "Priya Shah", status: "success", statusLabel: "On site" },
  { name: "Tom Okafor", status: "warning", statusLabel: "On a break" },
  { name: "Lena Fischer", status: "neutral", statusLabel: "Off today" },
];
const picture =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><rect width='40' height='40' fill='#b8c7d9'/><circle cx='20' cy='16' r='7' fill='#475a72'/><path d='M6 40a14 14 0 0 1 28 0z' fill='#475a72'/></svg>";

type LoadState = "ready" | "refreshing" | "loading" | "empty";

const ChartsAndAvatars = () => {
  const styles = useStyles();
  const [state, setState] = useState<LoadState>("ready");
  return (
    <Page
      title="Charts & avatars"
      description="Trends small enough for a table cell, charts for servers and totals, and faces for people and things."
    >
      <Section
        title="Lines over time"
        description="Point at the plot, drag over it, or focus it and use the arrow keys. The gap is a server that did not answer."
      >
        <Card>
          <CardContent>
            <TimeSeriesChart
              aria-label="Response time per server"
              series={latency}
              formatValue={(value) => `${Math.round(value)} ms`}
              min={0}
              testID="latency"
            />
          </CardContent>
        </Card>
      </Section>
      <Section
        title="One line with a fill"
        description="The axis follows the data, so a small dip in uptime still shows."
      >
        <Card>
          <CardContent>
            <TimeSeriesChart
              aria-label="Uptime"
              series={uptime}
              area
              height={160}
              max={100}
              formatValue={(value) => `${Number(value.toFixed(2))}%`}
              testID="uptime"
            />
          </CardContent>
        </Card>
      </Section>
      <Section
        title="Bars per day"
        description="For totals. Bars always start at zero."
      >
        <Card>
          <CardContent>
            <TimeSeriesChart
              aria-label="Requests per day"
              series={dailyRequests}
              variant="bar"
              testID="requests"
            />
          </CardContent>
        </Card>
      </Section>
      <Section
        title="Loading and empty"
        description="A refresh keeps the old points in place. Only a first load shows a placeholder."
      >
        <View style={styles.stack}>
          <View style={styles.start}>
            <SegmentedControl
              aria-label="Chart state"
              size="sm"
              options={[
                { value: "ready", label: "Ready" },
                { value: "refreshing", label: "Refresh" },
                { value: "loading", label: "Loading" },
                { value: "empty", label: "Empty" },
              ]}
              value={state}
              onValueChange={setState}
            />
          </View>
          <TimeSeriesChart
            aria-label="Uptime in every state"
            series={state === "ready" || state === "refreshing" ? uptime : []}
            loading={state === "refreshing" || state === "loading"}
            height={140}
            testID="states"
          />
        </View>
      </Section>
      <Section
        title="Sparklines"
        description="Beside a figure or in a row. Flat and missing values have their own look."
      >
        <View>
          {servers.map(({ name, status, statusLabel, trend, latest, tone }) => (
            <View key={name} style={styles.row}>
              <Avatar
                name={name}
                aria-label=""
                icon={Server}
                size="sm"
                shape="rounded"
                status={status}
              />
              <View style={styles.rowText}>
                <Text variant="control" numberOfLines={1}>
                  {name}
                </Text>
                <Text variant="caption" tone="muted">
                  {statusLabel}
                </Text>
              </View>
              <Sparkline values={trend} tone={tone} area />
              <Text variant="label" tabular align="right" style={styles.figure}>
                {latest}
              </Text>
            </View>
          ))}
        </View>
      </Section>
      <Section
        title="Avatars"
        description="A picture, an icon or initials. A picture that does not load turns into initials."
      >
        <View style={styles.stack}>
          <Cluster>
            {sizes.map((size) => (
              <Avatar key={size} name="Priya Shah" size={size} />
            ))}
            {sizes.map((size) => (
              <Avatar
                key={size}
                name="Mill Street"
                size={size}
                shape="rounded"
                tone="accent"
              />
            ))}
          </Cluster>
          <Cluster>
            <Avatar name="Sam Lee" uri={picture} size="lg" />
            <Avatar
              name="Sam Lee"
              uri="data:image/png;base64,broken"
              size="lg"
            />
            <Avatar name="Build server" icon={Server} size="lg" />
            {people.map((person) => (
              <Avatar key={person.name} {...person} size="lg" />
            ))}
          </Cluster>
        </View>
      </Section>
    </Page>
  );
};

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  stack: { gap: spacing.lg },
  start: { alignItems: "flex-start" },
  row: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: borders.width,
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  rowText: { flex: 1, minWidth: 0 },
  figure: { width: 64 },
}));

export default ChartsAndAvatars;

import { LoadMoreQuery, QueryState } from "@phouse/app-kit";
import {
  Button,
  createThemedStyles,
  ResponsiveGrid,
  Skeleton,
  Text,
} from "@phouse/ui";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Cluster, Page, Section } from "../../components/Page";
import { queueServer, type QueueMode, type QueuePage } from "./queueServer";

const modes = [
  { value: "loading", label: "Loading" },
  { value: "loaded", label: "Loaded" },
  { value: "error", label: "Background error (keeps rows)" },
  { value: "forbidden", label: "403 Forbidden (no retry)" },
] as const;
const explanations: Record<QueueMode, string> = {
  loading: "No answer yet, so the skeleton holds the place.",
  loaded: "Load more adds a page under the rows.",
  error: "The refresh failed. The rows stay, and Try again repeats it.",
  forbidden: "Access was taken away. The rows stay, without a useless retry.",
};

const queueKey = ["account", "queue"];

export const LoadingGallery = () => (
  <Page
    title="Loading & errors"
    description="What people see before the first answer, and what stays on screen when a later one fails."
  >
    <Section
      title="QueryState and LoadMoreQuery"
      description="Change how the pretend server answers."
    >
      <Queue />
    </Section>
    <Section
      title="Skeleton"
      description="Rect, text, circle and card. They hold still for people who turned motion off."
    >
      <Skeletons />
    </Section>
  </Page>
);

const Queue = () => {
  const styles = useStyles();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<QueueMode>("loaded");
  const queue = useInfiniteQuery({
    queryKey: queueKey,
    queryFn: ({ pageParam, signal }) => queueServer.list(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: ({ nextPage }: QueuePage) => nextPage,
  });
  useEffect(() => () => queueServer.setMode("loaded"), []);

  const change = async (next: QueueMode) => {
    setMode(next);
    queueServer.setMode(next);
    await queryClient.cancelQueries({ queryKey: queueKey });
    if (next === "error" || next === "forbidden") {
      // Starts from loaded rows, as a refresh would.
      queryClient.setQueryData(queueKey, {
        pages: [queueServer.firstPage],
        pageParams: [1],
      });
      await queryClient.refetchQueries({ queryKey: queueKey });
    } else await queryClient.resetQueries({ queryKey: queueKey });
  };
  return (
    <View style={styles.stack}>
      <Cluster>
        {modes.map(({ value, label }) => (
          <Button
            key={value}
            size="sm"
            variant={value === mode ? "primary" : "outline"}
            aria-pressed={value === mode}
            onPress={() => void change(value)}
          >
            {label}
          </Button>
        ))}
      </Cluster>
      <Text variant="label" tone="muted">
        {explanations[mode]}
      </Text>
      <View testID="queue">
        <QueryState
          query={queue}
          errorTitle="The queue did not load"
          skeleton={<Skeleton variant="card" lines={4} aria-label="Loading" />}
        >
          {({ pages }) => {
            const items = pages.flatMap((page) => page.items);
            return (
              <View>
                {items.map(({ id, site, waiting }) => (
                  <View key={id} style={styles.row} testID="queue-row">
                    <Text variant="label" tone="muted" tabular>
                      {id}
                    </Text>
                    <Text style={styles.site} numberOfLines={1}>
                      {site}
                    </Text>
                    <Text tone="muted" tabular>
                      {waiting}
                    </Text>
                  </View>
                ))}
                <LoadMoreQuery
                  query={queue}
                  loadedCount={items.length}
                  totalCount={pages[0]?.totalCount}
                />
              </View>
            );
          }}
        </QueryState>
      </View>
    </View>
  );
};

const Skeletons = () => {
  const styles = useStyles();
  return (
    <ResponsiveGrid columns={{ sm: 1, md: 2 }} gap="lg">
      <View style={styles.person}>
        <Skeleton variant="circle" width={48} />
        <View style={styles.site}>
          <Skeleton variant="text" lines={2} />
        </View>
      </View>
      <Skeleton variant="rect" height={48} />
      <Skeleton variant="text" lines={4} />
      <Skeleton variant="card" lines={2} />
    </ResponsiveGrid>
  );
};

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  stack: { gap: spacing.md, maxWidth: 640 },
  row: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: borders.width,
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  site: { flex: 1, minWidth: 0 },
  person: { alignItems: "center", flexDirection: "row", gap: spacing.md },
}));

import {
  Banner,
  Button,
  Collapsible,
  createThemedStyles,
  EmptyState,
  Presence,
  Skeleton,
  useTheme,
} from "@phouse/ui";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { describeError, isForbiddenError } from "./queryErrors";

/** The parts of a TanStack query that decide what to show. */
export type QueryStateSource<Data> = {
  data: Data | undefined;
  error: unknown;
  isFetching: boolean;
  isPaused?: boolean;
  /** Set by an infinite query. `LoadMoreQuery` shows that error instead. */
  isFetchNextPageError?: boolean;
  refetch: (options?: { cancelRefetch?: boolean }) => Promise<unknown>;
};

export type QueryStateProps<Data> = {
  /** The result of `useQuery`, `useInfiniteQuery` or similar. */
  query: QueryStateSource<Data>;
  children: (data: Data) => ReactNode;
  /** Shown until the first answer. Match it to the content's shape. */
  skeleton?: ReactNode;
  isEmpty?: (data: Data) => boolean;
  /** Shown instead of the content while `isEmpty` is true. */
  empty?: ReactNode;
  /** Names what failed, such as "The jobs did not load". */
  errorTitle?: string;
  /**
   * Set it when your server says "no access" in its own way. By default a 403 and
   * a `FORBIDDEN` code count.
   */
  isForbidden?: boolean;
};

const forbiddenText =
  "You do not have access to this. Ask an administrator to give it to you.";

/**
 * Loading, failed, empty or loaded. What someone already sees stays on screen
 * when a refresh fails, with the error above it.
 */
export const QueryState = <Data,>({
  query,
  children,
  skeleton = <Skeleton variant="text" lines={4} aria-label="Loading" />,
  isEmpty,
  empty = <EmptyState title="Nothing here yet" />,
  errorTitle = "This did not load",
  isForbidden,
}: QueryStateProps<Data>) => {
  const styles = useStyles();
  const { spacing } = useTheme();
  const { data, error, isFetching, isPaused = false } = query;
  // Data that was there already does not fade in.
  const [wasLoading] = useState(data === undefined);
  const refreshFailed = Boolean(error) && !query.isFetchNextPageError;
  const forbidden = Boolean(error) && (isForbidden ?? isForbiddenError(error));
  const message = forbidden
    ? forbiddenText
    : describeError(error, "Check your connection and try again.");
  // Joins a request that is already on its way.
  const retry = () => void query.refetch({ cancelRefetch: false });

  if (data === undefined) {
    if (error)
      return (
        <View role="alert" testID="query-error">
          <EmptyState
            title={errorTitle}
            description={message}
            action={
              forbidden ? undefined : (
                <Button
                  variant="outline"
                  onPress={() => retry()}
                  loading={isFetching}
                  testID="query-retry"
                >
                  Try again
                </Button>
              )
            }
          />
        </View>
      );
    if (isPaused)
      return (
        <EmptyState
          title="You are offline"
          description="This loads when you are back online."
        />
      );
    return <View testID="query-loading">{skeleton}</View>;
  }

  return (
    <Presence visible animateOnMount={wasLoading} style={styles.loaded}>
      <Collapsible open={refreshFailed} gap={spacing.md} unmountOnCollapse>
        {refreshFailed && (
          <View testID="query-refresh-error">
            <Banner
              tone={forbidden ? "warning" : "danger"}
              title="This could not be refreshed. You see the last version."
              action={
                forbidden ? undefined : (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => retry()}
                    loading={isFetching}
                    testID="query-retry"
                  >
                    Try again
                  </Button>
                )
              }
            >
              {message}
            </Banner>
          </View>
        )}
      </Collapsible>
      {isEmpty?.(data) ? empty : children(data)}
    </Presence>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  loaded: { alignSelf: "stretch", gap: spacing.md },
}));

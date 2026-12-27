import { useRef } from "react";
import { View } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { Text } from "./Text";

export type LoadMoreProps = SlotProps<"LoadMore"> & {
  /** Rows on screen now. */
  loadedCount: number;
  /** Every row there is, when the server says. */
  totalCount?: number;
  hasMore: boolean;
  onLoadMore: () => unknown;
  loading?: boolean;
  /** Why the next page did not load. Keep showing the rows you have. */
  error?: Error | string | null;
  /** Defaults to `onLoadMore`. */
  onRetry?: () => unknown;
  /** Set true when trying again cannot help, such as without permission. */
  hideRetry?: boolean;
  /** Turns the button off while something else loads, such as a refresh. */
  disabled?: boolean;
};

const formatCount = (count: number) => count.toLocaleString("en-US");

/** The end of a list that loads page by page. Put it under your rows. */
export const LoadMore = ({
  loadedCount,
  totalCount,
  hasMore,
  onLoadMore,
  loading = false,
  error,
  onRetry = onLoadMore,
  hideRetry = false,
  disabled = false,
  styles: slotStyles,
  style,
}: LoadMoreProps) => {
  const { spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("LoadMore", slotStyles);
  const running = useRef(false);
  // Two presses can land before `loading` turns the button off.
  const once = (request: () => unknown) => async () => {
    if (loading || disabled || running.current) return;
    running.current = true;
    try {
      await request();
    } catch {
      // The owner shows it through `error`.
    } finally {
      running.current = false;
    }
  };
  const message = error instanceof Error ? error.message : error;
  const hasError = Boolean(error) && !loading;
  return (
    <View style={slot("root", styles.root, style)} testID="load-more">
      <Collapsible open={hasError} gap={spacing.md} unmountOnCollapse>
        {hasError && (
          <Banner
            tone="danger"
            title="The next rows did not load"
            style={slot("error")}
            action={
              hideRetry ? undefined : (
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => void once(onRetry)()}
                  disabled={disabled}
                  testID="load-more-retry"
                >
                  Try again
                </Button>
              )
            }
          >
            {message || undefined}
          </Banner>
        )}
      </Collapsible>
      <Text
        variant="label"
        tone="muted"
        tabular
        role="status"
        style={slot("count", styles.count)}
      >
        {totalCount === undefined
          ? `${formatCount(loadedCount)} loaded`
          : `Showing ${formatCount(loadedCount)} of ${formatCount(totalCount)}`}
      </Text>
      {hasMore && !hasError && (
        <Button
          variant="outline"
          onPress={() => void once(onLoadMore)()}
          loading={loading}
          disabled={disabled && !loading}
          style={slot("button")}
          testID="load-more-button"
        >
          Load more
        </Button>
      )}
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  root: {
    alignItems: "center",
    alignSelf: "stretch",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  count: { fontWeight: "400" },
}));

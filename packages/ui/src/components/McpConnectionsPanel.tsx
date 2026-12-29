import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import Plug from "lucide-react-native/icons/plug";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useAsyncAction } from "../hooks/useAsyncAction";
import { useClipboard } from "../platform/clipboard";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import type { StatusTone } from "../tokens/theme";
import { Badge } from "./Badge";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { ConfirmDialog } from "./ConfirmDialog";
import { EmptyState } from "./EmptyState";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";
import { Skeleton } from "./Skeleton";
import { Heading, Text } from "./Text";

export type McpConnectionStatus =
  "connected" | "connecting" | "disconnected" | "error";

export type McpClient = {
  id: string;
  /** Such as "Claude" or "ChatGPT". */
  name: string;
  /** What it may do, such as "jobs:read". */
  scopes: readonly string[];
  /** Ready to read, such as "Mar 3, 2026". */
  connectedLabel?: string;
  lastUsedLabel?: string;
};

export type McpConnectionsPanelProps = SlotProps<"McpConnectionsPanel"> & {
  /** The address people paste into their AI app. */
  endpointUrl: string;
  status: McpConnectionStatus;
  clients: readonly McpClient[];
  /** Runs after a person confirms. A rejected promise keeps the dialog open. */
  onRevoke?: (client: McpClient) => void | Promise<void>;
  /**
   * Runs on every copy. On a phone, give `UIProvider` a `clipboard`, or copy here
   * yourself where `copied` is false. Return false when it did not work.
   */
  onCopy?: (
    url: string,
    context: { copied: boolean },
  ) => void | boolean | Promise<void | boolean>;
  title?: string;
  description?: string;
  loading?: boolean;
  /** Why the connected apps did not load. */
  error?: string;
  onRetry?: () => void;
};

const statusBadges: Record<
  McpConnectionStatus,
  { tone: StatusTone; label: string }
> = {
  connected: { tone: "success", label: "Connected" },
  connecting: { tone: "accent", label: "Connecting" },
  disconnected: { tone: "neutral", label: "Not connected" },
  error: { tone: "danger", label: "Not working" },
};

const describeClient = ({ connectedLabel, lastUsedLabel }: McpClient) =>
  [
    connectedLabel && `Connected ${connectedLabel}`,
    lastUsedLabel && `Last used ${lastUsedLabel}`,
  ]
    .filter(Boolean)
    .join(" · ");

/** Where AI apps connect to this account, which ones have, and how to stop them. */
export const McpConnectionsPanel = ({
  endpointUrl,
  status,
  clients,
  onRevoke,
  onCopy,
  title = "AI connections",
  description = "Paste this address into an AI app to let it work with your account.",
  loading = false,
  error,
  onRetry,
  styles: slotStyles,
  style,
}: McpConnectionsPanelProps) => {
  const { density, spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("McpConnectionsPanel", slotStyles);
  // Stays set while the dialog fades out.
  const [revoking, setRevoking] = useState<McpClient | null>(null);
  const [isConfirming, setConfirming] = useState(false);
  const badge = statusBadges[status];
  return (
    <View style={slot("root", styles.root, style)} testID="mcp-panel">
      <View style={slot("header", styles.header)}>
        <View style={styles.titleLine}>
          <Heading level={3} style={slot("title", styles.title)}>
            {title}
          </Heading>
          <Badge tone={badge.tone} dot>
            {badge.label}
          </Badge>
        </View>
        <Text
          variant="label"
          tone="muted"
          style={slot("description", styles.quiet)}
        >
          {description}
        </Text>
      </View>
      <Endpoint url={endpointUrl} onCopy={onCopy} slot={slot} />
      <Collapsible
        open={Boolean(error)}
        gap={getDensityScale(density).space(spacing.lg)}
        unmountOnCollapse
      >
        {error && (
          <Banner
            tone="danger"
            title="The connected apps did not load"
            action={
              onRetry && (
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => onRetry()}
                  testID="mcp-retry"
                >
                  Try again
                </Button>
              )
            }
          >
            {error}
          </Banner>
        )}
      </Collapsible>
      {loading && clients.length === 0 ? (
        <Skeleton
          variant="card"
          lines={2}
          aria-label="Loading connected apps"
        />
      ) : (
        (clients.length > 0 || !error) && (
          <SettingsGroup title="Connected apps">
            {clients.length === 0 && (
              <EmptyState
                icon={Plug}
                title="No apps connected"
                description="An app shows up here after you approve it."
              />
            )}
            {clients.map((client) => (
              <SettingsRow
                key={client.id}
                label={client.name}
                description={describeClient(client) || undefined}
                accessory={
                  onRevoke && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Revoke ${client.name}`}
                      onPress={() => {
                        setRevoking(client);
                        setConfirming(true);
                      }}
                      testID={`mcp-revoke-${client.id}`}
                    >
                      Revoke
                    </Button>
                  )
                }
              >
                {client.scopes.length > 0 && (
                  <View role="list" style={styles.scopes}>
                    {client.scopes.map((scope) => (
                      <View key={scope} role="listitem">
                        {/* Scope names are code, so a theme may not uppercase them. */}
                        <Badge
                          size="sm"
                          styles={{ label: { textTransform: "none" } }}
                          style={slot("scope")}
                        >
                          {scope}
                        </Badge>
                      </View>
                    ))}
                  </View>
                )}
              </SettingsRow>
            ))}
          </SettingsGroup>
        )
      )}
      <ConfirmDialog
        visible={isConfirming}
        onClose={() => setConfirming(false)}
        onConfirm={async () => {
          if (revoking) await onRevoke?.(revoking);
        }}
        variant="destructive"
        title={`Revoke ${revoking?.name ?? "this app"}?`}
        description="It loses access right away. To use it again, connect it again."
        confirmLabel="Revoke access"
      />
    </View>
  );
};

type CopyState = "idle" | "copied" | "failed";
const copiedMs = 2000;

const Endpoint = ({
  url,
  onCopy,
  slot,
}: Pick<McpConnectionsPanelProps, "onCopy"> & {
  url: string;
  slot: SlotResolver<"McpConnectionsPanel">;
}) => {
  const { spacing } = useTheme();
  const styles = useStyles();
  const [state, setState] = useState<CopyState>("idle");
  const clipboard = useClipboard();
  const copying = useAsyncAction();
  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), copiedMs);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    const result = await copying.run(async () => {
      const copied = await clipboard.copyText(url);
      if (!onCopy) return copied;
      const answer = await onCopy(url, { copied });
      return copied || answer !== false;
    }, "");
    setState(result.ok && result.value ? "copied" : "failed");
  };
  return (
    <View style={styles.endpointBlock}>
      <View style={slot("endpoint", styles.endpoint)}>
        <Text
          variant="mono"
          selectable
          aria-label={`Address: ${url}`}
          style={slot("endpointText", styles.endpointText)}
          testID="mcp-endpoint"
        >
          {url}
        </Text>
        <Button
          size="sm"
          variant="outline"
          leftIcon={state === "copied" ? Check : Copy}
          onPress={() => void copy()}
          testID="mcp-copy"
        >
          {state === "copied" ? "Copied" : "Copy"}
        </Button>
      </View>
      <Collapsible open={state === "failed"} gap={spacing.sm} unmountOnCollapse>
        {state === "failed" && (
          <Text variant="label" tone="muted" role="status" style={styles.quiet}>
            Copying does not work here. Select the address and copy it yourself.
          </Text>
        )}
      </Collapsible>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
      root: { alignSelf: "stretch", gap: space(spacing.lg) },
      header: { gap: spacing.xs },
      titleLine: {
        alignItems: "center",
        columnGap: spacing.md,
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: spacing.xs,
      },
      title: { flexShrink: 1 },
      quiet: { fontWeight: "400" },
      endpointBlock: { gap: spacing.sm },
      endpoint: {
        alignItems: "center",
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        gap: spacing.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
      },
      endpointText: { flex: 1, minWidth: 0 },
      scopes: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
    };
  },
);

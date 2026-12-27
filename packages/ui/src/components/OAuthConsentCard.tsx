import Eye from "lucide-react-native/icons/eye";
import PencilLine from "lucide-react-native/icons/pencil-line";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { useAsyncAction } from "../hooks/useAsyncAction";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import { getToneColors, type StatusTone } from "../tokens/theme";
import { Badge } from "./Badge";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { Collapsible } from "./Collapsible";
import { ConfirmDialog } from "./ConfirmDialog";
import type { IconComponent } from "./icon";
import { ActionRow } from "./overlayParts";
import { Heading, Text } from "./Text";

export type OAuthScope = {
  id: string;
  /** In plain words, such as "Change your jobs". */
  label: string;
  description?: string;
  /** What the app could do with it. Use `destructive` for deletes and payments. */
  access: "read" | "write" | "destructive";
};

export type OAuthConsentCardProps = SlotProps<"OAuthConsentCard"> & {
  client: {
    name: string;
    subtitle?: string;
    icon?: ReactNode;
    /** Where the browser goes afterwards, such as "claude.ai". */
    redirectHost: string;
  };
  scopes: readonly OAuthScope[];
  /** Who is signed in now. */
  account: { email: string; name?: string };
  /** A rejected promise shows its message. */
  onApprove: () => void | Promise<void>;
  onDeny: () => void | Promise<void>;
  /**
   * Asks once more before approving. `elevated` covers write and destructive
   * permissions. Defaults to `destructive`.
   */
  confirmFor?: "elevated" | "destructive" | "never";
};

const accessInfo: Record<
  OAuthScope["access"],
  { icon: IconComponent; label: string; tone: StatusTone }
> = {
  read: { icon: Eye, label: "Read", tone: "neutral" },
  write: { icon: PencilLine, label: "Can change", tone: "warning" },
  destructive: { icon: TriangleAlert, label: "Can delete", tone: "danger" },
};
const accessOrder = ["destructive", "write", "read"] as const;

/** The page where a person decides what another app may do with their account. */
export const OAuthConsentCard = ({
  client,
  scopes,
  account,
  onApprove,
  onDeny,
  confirmFor = "destructive",
  styles: slotStyles,
  style,
}: OAuthConsentCardProps) => {
  const { density, spacing } = useTheme();
  const gap = getDensityScale(density).space(spacing.lg);
  const styles = useStyles();
  const slot = useSlots("OAuthConsentCard", slotStyles);
  // One lock, so a slow "yes" and a quick "no" never both go out.
  const action = useAsyncAction();
  const [choice, setChoice] = useState<"approve" | "deny" | null>(null);
  const [isDone, setDone] = useState(false);
  const [isConfirming, setConfirming] = useState(false);

  // The riskiest first, where people look.
  const sorted = accessOrder.flatMap((access) =>
    scopes.filter((scope) => scope.access === access),
  );
  const risky = sorted.filter(
    ({ access }) =>
      access === "destructive" ||
      (confirmFor === "elevated" && access === "write"),
  );
  const needsConfirm = confirmFor !== "never" && risky.length > 0;
  const decide = async (next: "approve" | "deny") => {
    if (isDone) return;
    setChoice(next);
    const result = await action.run(
      next === "approve" ? onApprove : onDeny,
      "That did not go through. Try again.",
    );
    if (result.ok) setDone(true);
  };
  const isRunning = (name: "approve" | "deny") =>
    action.isPending && choice === name;
  const isLocked = action.isPending || isDone;

  return (
    <Card padding="lg" style={slot("root", styles.root, style)}>
      <CardContent style={styles.content}>
        <View style={slot("header", styles.header)}>
          {client.icon}
          <Heading level={1} variant="title" style={slot("title")}>
            {`Let ${client.name} use your account?`}
          </Heading>
          {client.subtitle && (
            <Text tone="muted" style={slot("subtitle")}>
              {client.subtitle}
            </Text>
          )}
        </View>

        <View style={slot("account", styles.fact)}>
          <Text variant="label" tone="muted" style={styles.quiet}>
            Signed in as
          </Text>
          <Text variant="label" selectable style={styles.factValue}>
            {account.name
              ? `${account.name} (${account.email})`
              : account.email}
          </Text>
        </View>

        <View style={styles.scopeBlock}>
          <Heading level={2} variant="label">
            {`${client.name} will be able to`}
          </Heading>
          <View role="list" style={slot("scopes", styles.scopes)}>
            {sorted.map((scope) => (
              <ScopeRow key={scope.id} scope={scope} slot={slot} />
            ))}
          </View>
        </View>

        <View style={slot("redirect", styles.redirect)}>
          <Text variant="label" tone="muted" style={styles.quiet}>
            After you choose, you go to
          </Text>
          <Text
            variant="mono"
            selectable
            style={slot("redirectHost", styles.redirectHost)}
            testID="oauth-redirect-host"
          >
            {client.redirectHost}
          </Text>
          <Text variant="caption" tone="muted">
            Only continue if you know this address.
          </Text>
        </View>

        <Collapsible open={Boolean(action.error)} gap={gap} unmountOnCollapse>
          {action.error && <Banner tone="danger" title={action.error} />}
        </Collapsible>
        <Collapsible open={isDone} gap={gap} unmountOnCollapse>
          {isDone && (
            <Banner
              tone={choice === "approve" ? "success" : "info"}
              title={choice === "approve" ? "Access approved" : "Access denied"}
            >
              {`Taking you back to ${client.redirectHost}.`}
            </Banner>
          )}
        </Collapsible>
        <ActionRow style={slot("actions")}>
          <Button
            variant="outline"
            onPress={() => void decide("deny")}
            loading={isRunning("deny")}
            disabled={isLocked && !isRunning("deny")}
            testID="oauth-deny"
          >
            Deny
          </Button>
          <Button
            onPress={() => {
              if (needsConfirm) setConfirming(true);
              else void decide("approve");
            }}
            loading={isRunning("approve")}
            disabled={isLocked && !isRunning("approve")}
            testID="oauth-approve"
          >
            Approve
          </Button>
        </ActionRow>
      </CardContent>
      <ConfirmDialog
        visible={isConfirming}
        onClose={() => setConfirming(false)}
        // A failure shows on the card, in its own words.
        onConfirm={() => decide("approve")}
        variant={
          risky.some(({ access }) => access === "destructive")
            ? "destructive"
            : "default"
        }
        title={`Give ${client.name} this much access?`}
        description="It could do this without asking you again:"
        confirmLabel="Approve access"
        cancelLabel="Go back"
      >
        <View role="list" style={slot("scopes", styles.scopes)}>
          {risky.map((scope) => (
            <ScopeRow key={scope.id} scope={scope} slot={slot} />
          ))}
        </View>
      </ConfirmDialog>
    </Card>
  );
};

const ScopeRow = ({
  scope: { label, description, access },
  slot,
}: {
  scope: OAuthScope;
  slot: SlotResolver<"OAuthConsentCard">;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { icon: Icon, label: accessLabel, tone } = accessInfo[access];
  const isElevated = access !== "read";
  const palette = getToneColors(colors, tone);
  return (
    <View
      role="listitem"
      testID={`oauth-scope-${access}`}
      style={slot(
        ["scope", isElevated && "scopeElevated"],
        [
          styles.scope,
          isElevated && [
            styles.scopeElevated,
            { borderLeftColor: palette.solid },
          ],
        ],
      )}
    >
      <Icon size={18} color={palette.text} strokeWidth={2} />
      <View style={styles.scopeText}>
        <Text style={slot("scopeLabel", styles.scopeLabel)}>{label}</Text>
        {description && (
          <Text
            variant="label"
            tone="muted"
            style={slot("scopeDescription", styles.quiet)}
          >
            {description}
          </Text>
        )}
      </View>
      <Badge size="sm" tone={tone}>
        {accessLabel}
      </Badge>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
      root: { alignSelf: "center", maxWidth: 520, width: "100%" },
      content: { gap: space(spacing.lg) },
      header: { gap: spacing.xs },
      quiet: { fontWeight: "400" },
      fact: {
        columnGap: spacing.sm,
        flexDirection: "row",
        flexWrap: "wrap",
      },
      factValue: { flexShrink: 1 },
      scopeBlock: { gap: spacing.sm },
      scopes: { borderTopColor: colors.border, borderTopWidth: borders.width },
      scope: {
        alignItems: "center",
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        flexDirection: "row",
        gap: spacing.md,
        paddingVertical: space(spacing.sm) + 2,
      },
      scopeElevated: {
        borderLeftWidth: borders.strongWidth + 1,
        paddingLeft: spacing.md,
      },
      scopeText: { flex: 1, gap: spacing.xxs, minWidth: 0 },
      scopeLabel: textSize(typography.control),
      redirect: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.borderStrong,
        borderRadius: radii.md,
        borderWidth: borders.width,
        gap: spacing.xxs,
        padding: spacing.md,
      },
      redirectHost: { fontWeight: "700", ...textSize(typography.section) },
    };
  },
);

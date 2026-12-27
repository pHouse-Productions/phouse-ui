import {
  Badge,
  Button,
  createThemedStyles,
  IconButton,
  SegmentedControl,
  Tabs,
  Text,
  useResponsive,
  type ButtonVariant,
  type StatusTone,
} from "@phouse/ui";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import Download from "lucide-react-native/icons/download";
import List from "lucide-react-native/icons/list";
import Map from "lucide-react-native/icons/map";
import Pencil from "lucide-react-native/icons/pencil";
import Plus from "lucide-react-native/icons/plus";
import Pin from "lucide-react-native/icons/pin";
import Settings from "lucide-react-native/icons/settings";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useState } from "react";
import { View } from "react-native";
import { Cluster, Page, Section } from "../components/Page";

const variants: { variant: ButtonVariant; use: string; label: string }[] = [
  { variant: "primary", use: "One per view", label: "Approve" },
  { variant: "secondary", use: "Supporting", label: "Assign" },
  { variant: "outline", use: "Neutral", label: "Export" },
  { variant: "ghost", use: "Quiet, repeated", label: "Skip" },
  { variant: "danger", use: "Destructive", label: "Archive" },
];

const tones: { tone: StatusTone; label: string }[] = [
  { tone: "neutral", label: "Draft" },
  { tone: "accent", label: "In review" },
  { tone: "success", label: "Approved" },
  { tone: "warning", label: "On hold" },
  { tone: "danger", label: "Overdue" },
];

const ButtonsAndBadges = () => {
  const styles = useStyles();
  const { isWide } = useResponsive();
  const [layout, setLayout] = useState<"list" | "map">("list");
  const [range, setRange] = useState<"week" | "month" | "quarter">("month");
  const [tab, setTab] = useState<"overview" | "costs" | "files">("overview");
  const [exporting, setExporting] = useState(false);
  const [pinned, setPinned] = useState(true);
  const runExport = () => {
    setExporting(true);
    setTimeout(() => setExporting(false), 1600);
  };
  return (
    <Page
      title="Buttons & badges"
      description="Five button roles, three sizes, and status labels that never rely on color alone."
    >
      <Section
        title="Button roles"
        description="Pick by importance. Each row shows small, medium, large, loading and disabled."
      >
        <View>
          {variants.map(({ variant, use, label }) => (
            <View key={variant} style={[styles.row, isWide && styles.rowWide]}>
              <View style={isWide ? styles.metaWide : styles.meta}>
                <Text variant="mono">{variant}</Text>
                <Text variant="caption" tone="subtle">
                  {use}
                </Text>
              </View>
              <Cluster>
                <Button variant={variant} size="sm">
                  {label}
                </Button>
                <Button variant={variant}>{label}</Button>
                <Button variant={variant} size="lg">
                  {label}
                </Button>
                <Button variant={variant} loading>
                  {label}
                </Button>
                <Button variant={variant} disabled>
                  {label}
                </Button>
              </Cluster>
            </View>
          ))}
        </View>
      </Section>

      <Section
        title="Icons and width"
        description="Icons support a label. A red outline suits a delete that is not the main action. Full width suits phone forms and narrow panels."
      >
        <View style={styles.stack}>
          <Cluster>
            <Button leftIcon={Plus}>New site</Button>
            <Button variant="outline" rightIcon={ArrowRight}>
              Continue
            </Button>
            <Button
              variant="secondary"
              leftIcon={Download}
              loading={exporting}
              onPress={runExport}
            >
              Export report
            </Button>
          </Cluster>
          <Cluster>
            <Button variant="outline" tone="danger" leftIcon={Trash2}>
              Delete draft
            </Button>
            <Button variant="ghost" tone="danger">
              Remove
            </Button>
            <Button
              variant="outline"
              leftIcon={Pin}
              pressed={pinned}
              title={pinned ? "Unpin this site" : "Pin this site"}
              onPress={() => setPinned(!pinned)}
              testID="pin-site"
            >
              Pinned
            </Button>
          </Cluster>
          <View style={styles.narrow}>
            <Button fullWidth>Confirm delivery</Button>
          </View>
        </View>
      </Section>

      <Section
        title="Icon buttons"
        description="Square targets with a required accessible name."
      >
        <Cluster>
          <IconButton icon={Pencil} aria-label="Edit request" />
          <IconButton
            icon={Settings}
            aria-label="Open settings"
            variant="outline"
          />
          <IconButton
            icon={Download}
            aria-label="Download file"
            variant="secondary"
          />
          <IconButton
            icon={Trash2}
            aria-label="Delete request"
            variant="danger"
          />
          <IconButton
            icon={Pencil}
            aria-label="Edit request, small"
            variant="outline"
            size="sm"
          />
          <IconButton
            icon={Plus}
            aria-label="Add request, large"
            variant="outline"
            size="lg"
          />
          <IconButton
            icon={Download}
            aria-label="Downloading"
            variant="outline"
            loading
          />
          <IconButton
            icon={Trash2}
            aria-label="Delete unavailable"
            variant="outline"
            disabled
          />
        </Cluster>
      </Section>

      <Section
        title="Badges"
        description="Add the dot in lists and tables, where a reader scans for status. The last row has no fill, for a status on every line."
      >
        <View style={styles.stack}>
          <Cluster>
            {tones.map(({ tone, label }) => (
              <Badge key={tone} tone={tone} dot>
                {label}
              </Badge>
            ))}
          </Cluster>
          <Cluster>
            {tones.map(({ tone, label }) => (
              <Badge key={tone} tone={tone} size="sm">
                {label}
              </Badge>
            ))}
          </Cluster>
          <View testID="dot-badges">
            <Cluster>
              {tones.map(({ tone, label }) => (
                <Badge key={tone} tone={tone} variant="dot">
                  {label}
                </Badge>
              ))}
              <Badge variant="dot" tone="accent" icon={Pin}>
                Pinned
              </Badge>
            </Cluster>
          </View>
        </View>
      </Section>

      <Section
        title="Segmented control"
        description="Switches how one view is shown. Arrow keys move the choice."
      >
        <View style={styles.stack}>
          <SegmentedControl
            aria-label="Layout"
            options={[
              { value: "list", label: "List", icon: List },
              { value: "map", label: "Map", icon: Map },
            ]}
            value={layout}
            onValueChange={setLayout}
          />
          <View style={styles.narrow}>
            <SegmentedControl
              aria-label="Date range"
              fullWidth
              size="sm"
              options={[
                { value: "week", label: "Week" },
                { value: "month", label: "Month" },
                { value: "quarter", label: "Quarter" },
              ]}
              value={range}
              onValueChange={setRange}
            />
          </View>
        </View>
      </Section>

      <Section
        title="Tabs"
        description="Move between sibling sections of one record."
      >
        <View style={styles.stack}>
          <Tabs
            aria-label="Site sections"
            items={[
              { value: "overview", label: "Overview" },
              { value: "costs", label: "Costs", count: 14 },
              { value: "files", label: "Files", count: 3 },
            ]}
            value={tab}
            onValueChange={setTab}
          />
          <Text tone="muted">
            {
              {
                overview: "Steel is complete through level 9.",
                costs: "14 cost lines, 2 waiting on a revised quote.",
                files: "3 files: site plan, lift schedule and safety log.",
              }[tab]
            }
          </Text>
        </View>
      </Section>
    </Page>
  );
};

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  row: {
    borderBottomColor: colors.border,
    borderBottomWidth: borders.width,
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  rowWide: { alignItems: "center", flexDirection: "row" },
  meta: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  metaWide: { width: 144 },
  stack: { gap: spacing.lg },
  narrow: { maxWidth: 360, width: "100%" },
}));

export default ButtonsAndBadges;

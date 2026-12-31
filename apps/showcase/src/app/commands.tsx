import {
  Badge,
  Button,
  Card,
  CardContent,
  CommandPalette,
  createThemedStyles,
  markdownToPlainText,
  MarkdownView,
  type MarkdownViewProps,
  ResponsiveGrid,
  Text,
  TextArea,
  useKeyboardShortcut,
  type Command,
} from "@phouse/ui";
import Archive from "lucide-react-native/icons/archive";
import CalendarPlus from "lucide-react-native/icons/calendar-plus";
import ChartLine from "lucide-react-native/icons/chart-line";
import Search from "lucide-react-native/icons/search";
import Table2 from "lucide-react-native/icons/table-2";
import UserPlus from "lucide-react-native/icons/user-plus";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Cluster, Page, Section } from "../components/Page";

const report = `## Bay door 4

The motor **stalls at half height**. It is *not* the ~~sensor~~ limit switch.
Details are in the [manual](https://example.com/manual).

1. Lock out the panel
2. Replace the spring
   - [x] Order part \`SP-220\`
   - [ ] Book two people

> Tenant asks for a visit before noon.

| Part | Stock | Price |
| :--- | :---: | ---: |
| Torsion spring | 2 | $184.00 |
| Limit switch | 0 | $42.50 |

\`\`\`sh
doorctl reset --bay 4 --torque 38
\`\`\`

---

#### Not a link
[This one](javascript:alert(1)) has an address that is not safe.`;

const costs = `**Open jobs**, with links to [Harbor Bridge](/data) in the app and to the [supplier](https://supplier.example.com/orders?ref=harbor-bridge).

| Project | Contract Value | Billed to Date | Actual Cost |
| --- | --- | --- | --- |
| Newark Museum Annex | $240,000.00 | $0.00 | $138,400.00 |
| Vesuvio Medical Wing | $480,000.00 | $144,000.00 | $132,845.00 |
| Waterfront Tower | $1,250,000.00 | $625,000.00 | $958,366.75 |
| **Total** | **$1,970,000.00** | **$769,000.00** | **$1,229,711.75** |

| Task | State | Owner | Due | Hours | Budget | Supplier | Estimate |
| --- | --- | --- | :---: | --- | --- | --- | --- |
| Repair the guardrail | Blocked | Ana Ruiz | Dec 24 | 12 h | 40% | Northside Steel | $1,840.00 |
| Replace the spring | In progress | Sam Lee | Jan 8 | 3.5 h | 100% | Doorworks | $184.00 |
| Order switches | Overdue | Kim Park | Dec 2 | 1 h | 7.5% | Brightline Electric | $42.50 |`;

const compactTables: MarkdownViewProps["styles"] = {
  tableCell: { paddingHorizontal: 6, paddingVertical: 7 },
  tableHeaderText: { fontSize: 12, lineHeight: 16 },
  tableCellText: { fontSize: 12, lineHeight: 16 },
};
const renderState: MarkdownViewProps["renderTableCell"] = ({ text }) =>
  text === "Blocked" || text === "Overdue" ? (
    <Badge size="sm" tone="danger">
      {text}
    </Badge>
  ) : undefined;

const visits = ["Bay door 4", "Roof unit 2", "Loading dock", "Boiler room"];

const CommandsAndMarkdown = () => {
  const styles = useStyles();
  const router = useRouter();
  const [isOpen, setOpen] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [text, setText] = useState(report);

  const planVisit = () => setLast("Planned a visit");
  const move = (step: number) =>
    setCurrent(Math.min(visits.length - 1, Math.max(0, current + step)));
  useKeyboardShortcut("mod+k", () => setOpen(!isOpen), {
    allowInInputs: true,
    allowInOverlays: true,
  });
  useKeyboardShortcut("/", () => setOpen(true));
  useKeyboardShortcut("c", planVisit);
  useKeyboardShortcut("j", () => move(1), { allowRepeat: true });
  useKeyboardShortcut("k", () => move(-1), { allowRepeat: true });

  const commands: Command[] = [
    {
      id: "plan",
      label: "Plan a visit",
      group: "Visits",
      icon: CalendarPlus,
      shortcut: "c",
      keywords: ["new", "create", "schedule"],
      onSelect: planVisit,
    },
    {
      id: "assign",
      label: "Assign a technician",
      description: visits[current],
      group: "Visits",
      icon: UserPlus,
      badge: "3 free",
      onSelect: () => setLast(`Assigned someone to ${visits[current]}`),
    },
    {
      id: "archive",
      label: "Archive visit",
      description: "Finish the report first",
      group: "Visits",
      icon: Archive,
      disabled: true,
      onSelect: () => setLast("Archived a visit"),
    },
    {
      id: "data",
      label: "Data & Tables",
      group: "Go to",
      icon: Table2,
      onSelect: () => router.navigate("/data"),
    },
    {
      id: "charts",
      label: "Charts & Avatars",
      group: "Go to",
      icon: ChartLine,
      onSelect: () => router.navigate("/charts"),
    },
  ];

  return (
    <Page
      title="Commands & Markdown"
      description="One place to find and run anything, keys for people who know them, and Markdown that is safe to show."
    >
      <Section
        title="Command palette"
        description="Press Cmd+K, Ctrl+K or / to open it. Type a word, move with the arrow keys and press Enter, or tap."
      >
        <Cluster>
          <Button
            variant="outline"
            leftIcon={Search}
            onPress={() => setOpen(true)}
            testID="open-commands"
          >
            Find a command
          </Button>
          {last && (
            <Text variant="label" tone="muted" role="status">
              {last}
            </Text>
          )}
        </Cluster>
        <CommandPalette
          visible={isOpen}
          onClose={() => setOpen(false)}
          commands={commands}
        />
      </Section>
      <Section
        title="Single keys"
        description="J and K move through the list, and C plans a visit. They rest while you type or while the palette is open."
      >
        <View role="list">
          {visits.map((visit, index) => (
            <View
              key={visit}
              role="listitem"
              style={[styles.visit, index === current && styles.current]}
            >
              <Text variant="control">{visit}</Text>
              {index === current && (
                <Text variant="caption" tone="muted">
                  Selected
                </Text>
              )}
            </View>
          ))}
        </View>
      </Section>
      <Section
        stacked
        title="Markdown"
        description="Change the text to see it drawn."
      >
        <ResponsiveGrid columns={{ sm: 1, lg: 2 }} gap="lg">
          <TextArea
            label="Report"
            value={text}
            onChangeText={setText}
            rows={12}
            autoGrow
          />
          <Card>
            <CardContent>
              <MarkdownView value={text} testID="markdown" />
            </CardContent>
          </Card>
        </ResponsiveGrid>
      </Section>
      <Section
        stacked
        title="Markdown in a narrow panel"
        description="Tables wrap first and scroll when they must. Figures line up on the right, and a link to another website asks before it opens."
      >
        <View style={styles.panel}>
          <MarkdownView
            value={costs}
            links="confirm"
            onLinkPress={(href) => router.navigate(href as "/data")}
            renderTableCell={renderState}
            styles={compactTables}
            testID="markdown-panel"
          />
        </View>
        <Text variant="label" tone="muted">
          The same text without marks, from markdownToPlainText
        </Text>
        <Text variant="caption" testID="markdown-plain">
          {markdownToPlainText(costs)}
        </Text>
      </Section>
    </Page>
  );
};

const useStyles = createThemedStyles(({ colors, radii, spacing }) => ({
  visit: {
    alignItems: "center",
    borderRadius: radii.md,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  panel: { maxWidth: 367, width: "100%" },
  current: { backgroundColor: colors.surfaceHover },
}));

export default CommandsAndMarkdown;

import {
  Button,
  CheckMark,
  createThemedStyles,
  Dialog,
  Popover,
  RecordTable,
  ScreenHeader,
  Switch,
  Text,
  TextArea,
  useToast,
} from "@phouse/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { View, type ViewInstance } from "react-native";
import { Cluster, Page, Section } from "../components/Page";
import {
  accountColumns,
  accounts,
  entryColumns,
  entryCount,
  getEntries,
  pageSize,
  totals,
} from "../features/ledger/ledger";
import { pause } from "../lib/pause";

const LedgerAndReports = () => (
  <Page
    title="Ledger & reports"
    description="Grouped rows with totals, rows that are real links, and lists that load page by page."
  >
    <Section
      stacked
      title="Groups, totals and links"
      description="Accounts sit under their group. Each row is a link, so Ctrl or Cmd with a click opens it in a new tab."
    >
      <ProfitAndLoss />
    </Section>
    <Section
      stacked
      title="One bar at the end of a list"
      description="The count, then the way to more. A page that fails says so in the same bar."
    >
      <Entries />
    </Section>
    <Section
      title="Full dialog and Popover"
      description="A full dialog covers a phone, and leaves a margin on a wide screen. Its note grows with the text."
    >
      <Panels />
    </Section>
  </Page>
);

const ProfitAndLoss = () => {
  const styles = useStyles();
  const router = useRouter();
  const { account } = useLocalSearchParams<{ account?: string }>();
  return (
    <View style={styles.stack} testID="profit-and-loss">
      <ScreenHeader
        level={2}
        title="Profit and loss"
        subtitle="March 2026, next to February"
        breadcrumbs={[
          {
            label: "Showcase",
            href: "/",
            onPress: () => router.navigate("/"),
          },
          { label: "Reports" },
        ]}
      />
      <RecordTable
        aria-label="Profit and loss"
        rows={accounts}
        columns={accountColumns}
        getRowId={({ id }) => id}
        getRowDepth={({ depth }) => depth}
        getRowLabel={({ name }) => `Open ${name}`}
        getRowHref={({ id }) => `/ledger?account=${id}`}
        onRowPress={({ id }) => router.setParams({ account: id })}
        activeRowId={account ?? null}
        searchable={false}
        summaryRow={totals}
        footer={
          <Text variant="caption" tone="muted">
            Costs are negative. Unpaid invoices are not in here.
          </Text>
        }
      />
    </View>
  );
};

const Entries = () => {
  const styles = useStyles();
  const [pages, setPages] = useState(1);
  const [isLoading, setLoading] = useState(false);
  const [fails, setFails] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rows = Array.from({ length: pages }, (_, page) =>
    getEntries(page),
  ).flat();
  const loadMore = async () => {
    setLoading(true);
    await pause(700);
    setLoading(false);
    setError(fails ? "The connection was lost" : null);
    if (!fails) setPages((current) => current + 1);
  };
  return (
    <View style={styles.stack} testID="ledger-entries">
      <View style={styles.toggle}>
        <Switch
          label="Let the next page fail"
          value={fails}
          onValueChange={setFails}
        />
      </View>
      <RecordTable
        aria-label="Ledger entries"
        mode="server"
        rows={rows}
        columns={entryColumns}
        getRowId={({ id }) => id}
        searchable={false}
        totalCount={entryCount}
        hasMore={pages * pageSize < entryCount}
        onLoadMore={() => void loadMore()}
        loadingMore={isLoading}
        loadMoreError={error}
      />
    </View>
  );
};

const bases = ["Cash", "Accrual"] as const;

const Panels = () => {
  const styles = useStyles();
  const toast = useToast();
  const anchor = useRef<ViewInstance>(null);
  const [open, setOpen] = useState<"report" | "basis" | null>(null);
  const [basis, setBasis] = useState<(typeof bases)[number]>("Accrual");
  const [saved, setSaved] = useState("");
  const [note, setNote] = useState("");
  const close = () => setOpen(null);
  return (
    <Cluster>
      <Button
        variant="outline"
        onPress={() => {
          setNote(saved);
          setOpen("report");
        }}
        testID="open-full-dialog"
      >
        Edit report
      </Button>
      <View ref={anchor}>
        <Button
          variant="outline"
          onPress={() => setOpen("basis")}
          testID="open-popover"
        >
          {`Basis: ${basis}`}
        </Button>
      </View>
      <Popover
        visible={open === "basis"}
        onClose={close}
        aria-label="Accounting basis"
        anchor={anchor}
        style={styles.popover}
      >
        {bases.map((name) => (
          <View key={name} style={styles.choice}>
            <View style={styles.mark}>
              <CheckMark checked={name === basis} />
            </View>
            <Button
              size="sm"
              variant="ghost"
              aria-pressed={name === basis}
              onPress={() => {
                setBasis(name);
                close();
              }}
            >
              {name}
            </Button>
          </View>
        ))}
      </Popover>
      <Dialog
        visible={open === "report"}
        onClose={close}
        title="Edit report"
        description="Closing it with a new note asks first."
        size="full"
        dirty={note !== saved}
        footer={
          <>
            <Button variant="outline" onPress={close}>
              Cancel
            </Button>
            <Button
              onPress={() => {
                setSaved(note);
                close();
                toast.show({ tone: "success", title: "Report saved" });
              }}
            >
              Save report
            </Button>
          </>
        }
      >
        <TextArea
          label="Note to the owner"
          placeholder="What changed this month"
          value={note}
          onChangeText={setNote}
          rows={3}
          autoGrow
          maxAutoGrowHeight={320}
          testID="report-note"
        />
      </Dialog>
    </Cluster>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  stack: { gap: spacing.lg },
  toggle: { maxWidth: 320 },
  popover: { gap: spacing.xs, padding: spacing.sm },
  choice: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
  mark: { alignItems: "center", width: 20 },
}));

export default LedgerAndReports;

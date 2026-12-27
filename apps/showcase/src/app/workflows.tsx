import {
  AiChatPanel,
  Button,
  createThemedStyles,
  FilterBar,
  HitlActionCard,
  IconButton,
  RecordDetailView,
  RecordTable,
  SegmentedControl,
  StatStrip,
  useFilterBar,
  useToast,
  type AiAction,
  type AiChatSendInput,
} from "@phouse/ui";
import MessageSquareText from "lucide-react-native/icons/message-square-text";
import Printer from "lucide-react-native/icons/printer";
import Sparkles from "lucide-react-native/icons/sparkles";
import { useState } from "react";
import { View } from "react-native";
import { Page, Section } from "../components/Page";
import { Job, jobFilters, type JobEdit } from "../features/jobs/job";
import { jobColumns } from "../features/jobs/jobColumns";
import { sampleJobs } from "../features/jobs/jobData";
import { JobInspector } from "../features/jobs/JobInspector";
import {
  answer,
  chatSuggestions,
  newDueDate,
  rescheduleActionId,
} from "../features/jobs/mockAssistant";

import { formatCurrency } from "../lib/format";

const WorkflowsAndAi = () => {
  const styles = useStyles();
  const toast = useToast();
  const [jobs, setJobs] = useState(sampleJobs);
  // The id stays set while the panel animates out.
  const [openId, setOpenId] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [chatting, setChatting] = useState(false);
  const [detailState, setDetailState] = useState<
    "ready" | "loading" | "missing" | "error"
  >("ready");
  const filters = useFilterBar({ facets: jobFilters });
  const openJob = jobs.find(({ id }) => id === openId);
  const previewJob = jobs[0];
  const matchCount = jobs.filter(filters.matches).length;
  const lateCount = jobs.filter(Job.isOverdue).length;

  const change = (id: string, edit: Partial<JobEdit>, by?: string) => {
    setJobs((current) =>
      current.map((job) => (job.id === id ? Job.change(job, edit, by) : job)),
    );
    toast.show({ tone: "success", title: `${id} updated` });
  };
  const assistant = {
    description: "Reads your jobs. Asks before it changes or sends anything.",
    suggestions: chatSuggestions,
    onSend: (input: AiChatSendInput) => answer(input, jobs),
    onApproveAction: async (action: AiAction) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const job = jobs.find(({ id }) => rescheduleActionId(id) === action.id);
      if (job) change(job.id, { due: newDueDate }, "The assistant");
      else toast.show({ tone: "success", title: "Emails sent (demo only)" });
    },
  };

  return (
    <Page
      title="Workflows & AI"
      description="A dispatcher's desk for a made-up repair company. Filter the jobs, open one, fill its form from an email, or ask the assistant."
      action={
        <Button
          leftIcon={MessageSquareText}
          onPress={() => setChatting(true)}
          testID="open-assistant"
        >
          Ask the assistant
        </Button>
      }
    >
      <StatStrip
        aria-label="Job metrics"
        items={[
          {
            label: "Open jobs",
            value: jobs.filter((j) => j.status !== "done").length,
          },
          {
            label: "Overdue",
            value: lateCount,
            tone: lateCount > 0 ? "warning" : "success",
          },
          {
            label: "Quoted",
            value: formatCurrency(jobs.reduce((s, j) => s + j.quote, 0)),
            tone: "accent",
          },
          { label: "Shown", value: `${matchCount} / ${jobs.length}` },
        ]}
      />

      <View style={styles.list}>
        <FilterBar
          filters={filters}
          searchPlaceholder="Search jobs"
          resultCount={matchCount}
        />
        <RecordTable
          aria-label="Jobs"
          rows={jobs}
          columns={jobColumns}
          getRowId={(job) => job.id}
          getRowLabel={(job) => `Open ${job.id}, ${job.title}`}
          onRowPress={(job) => {
            setOpenId(job.id);
            setInspecting(true);
          }}
          initialSort={{ key: "due", direction: "asc" }}
          filterState={filters}
        />
      </View>

      <Section
        title="AiChatPanel, embedded"
        description="The same assistant inside a page. It has its own conversation. The last suggestion fails once, to show the error and its retry."
      >
        <View style={styles.chat} testID="embedded-chat">
          <AiChatPanel {...assistant} title="Dispatch assistant" />
        </View>
      </Section>

      {previewJob && (
        <Section
          title="RecordDetailView & HitlActionCard upgrades"
          description="Multi-badges, full-width metadata, states, headerExtra, diffs, warnings, Edit in form, and resultLink."
        >
          <View style={styles.list}>
            <SegmentedControl
              aria-label="Detail state"
              options={[
                { value: "ready", label: "Ready" },
                { value: "loading", label: "Loading" },
                { value: "missing", label: "Missing" },
                { value: "error", label: "Error" },
              ]}
              value={detailState}
              onValueChange={setDetailState}
            />
            <View style={styles.detailFrame}>
              <RecordDetailView
                title={previewJob.title}
                subtitle={`${previewJob.id} at ${previewJob.site}`}
                badges={[
                  { label: "Waiting", tone: "warning", dot: true },
                  { label: "Priority", tone: "danger" },
                ]}
                loading={detailState === "loading"}
                missing={detailState === "missing"}
                missingMessage="This work order was archived."
                error={
                  detailState === "error"
                    ? "Could not refresh activity."
                    : undefined
                }
                headerExtra={
                  <>
                    <IconButton
                      icon={Printer}
                      size="sm"
                      variant="ghost"
                      aria-label="Print"
                      onPress={() => toast.show({ title: "Print preview" })}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={Sparkles}
                      onPress={() => setChatting(true)}
                    >
                      Ask AI
                    </Button>
                  </>
                }
                primaryAction={{ label: "Open page", href: "#record-preview" }}
                metadata={[
                  { label: "Quote", value: formatCurrency(previewJob.quote) },
                  { label: "Due", value: previewJob.due },
                  {
                    label: "Scope summary",
                    value:
                      previewJob.notes ??
                      "Replace bay door seal and test load sensors.",
                    fullWidth: true,
                  },
                ]}
              />
            </View>
            <View style={styles.hitlBox}>
              <HitlActionCard
                action={{
                  id: "demo-reschedule",
                  risk: "write",
                  title: "Reschedule WO-104",
                  diffs: [
                    { label: "Due date", before: "Mar 18", after: "Mar 25" },
                    { label: "Quote", before: "$4,200", after: "$4,850" },
                  ],
                  warnings: ["Quote increases by $650."],
                  resultLink: {
                    label: "Open WO-104",
                    onPress: () => toast.show({ title: "Opening WO-104" }),
                  },
                }}
                onEdit={() => toast.show({ title: "Opening full form" })}
                onApprove={async () => {
                  await new Promise((r) => setTimeout(r, 300));
                }}
              />
            </View>
          </View>
        </Section>
      )}

      {openJob && (
        <JobInspector
          key={openJob.id}
          job={openJob}
          visible={inspecting}
          onClose={() => setInspecting(false)}
          onChange={(edit) => change(openJob.id, edit)}
        />
      )}
      <AiChatPanel
        {...assistant}
        presentation="overlay"
        visible={chatting}
        onClose={() => setChatting(false)}
      />
    </Page>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  list: { gap: spacing.md },
  chat: { height: 560, maxWidth: 640 },
  detailFrame: {
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    minHeight: 240,
    overflow: "hidden",
  },
  hitlBox: { maxWidth: 560 },
}));

export default WorkflowsAndAi;

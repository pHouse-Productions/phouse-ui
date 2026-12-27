import {
  AiChatPanel,
  AiFillBar,
  Badge,
  Button,
  createThemedStyles,
  FilterBar,
  HitlActionCard,
  IconButton,
  Input,
  RecordDetailView,
  RecordTable,
  SegmentedControl,
  StatStrip,
  Text,
  useAiFormFill,
  useFilterBar,
  useToast,
  type AiAction,
  type AiChatSendInput,
  type RecordFormField,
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
  const [voiceActive, setVoiceActive] = useState(false);
  const [fillValues, setFillValues] = useState<Record<string, unknown>>({
    title: "",
    site: "Harbor Point",
    amount: "",
  });
  const fillDemoFields: RecordFormField[] = [
    { name: "title", label: "Title", type: "text" },
    { name: "site", label: "Site", type: "text" },
    { name: "amount", label: "Amount", type: "number", prefix: "$" },
  ];
  const aiFillDemo = useAiFormFill({
    fields: fillDemoFields,
    values: fillValues,
    mode: "apply",
    onChange: (name, value) =>
      setFillValues((current) => ({ ...current, [name]: value })),
    onAiFill: async ({ turn = 1 }) =>
      turn === 1
        ? {
            fields: {
              title: { value: "Dock seal replacement" },
              amount: { value: 4200 },
            },
            notices: [
              {
                kind: "warning",
                message: "Amount excludes weekend crane fee.",
              },
              {
                kind: "unmatched",
                message: "Reference PO-884 did not match an open job.",
              },
            ],
          }
        : {
            fields: {
              title: { value: "Dock seal + sensor calibration" },
              site: { value: "Harbor Point — West Gate" },
              amount: { value: 4850 },
            },
            notices: [
              {
                kind: "ambiguity",
                message: "Two crews match 'after-hours electrical'.",
              },
            ],
          },
  });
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
    onEditAction: (action: AiAction) => {
      toast.show({ title: `Editing ${action.title}` });
      const firstJob = jobs[0];
      if (firstJob) {
        setOpenId(firstJob.id);
        setInspecting(true);
      }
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
        description="Header and context slots, custom message rendering, composer extras, and onEditAction wired to HitlActionCard."
      >
        <View style={styles.chat} testID="embedded-chat">
          <AiChatPanel
            {...assistant}
            title="Dispatch assistant"
            headerSlot={<Badge tone="accent">Live</Badge>}
            contextSlot={
              <Text variant="caption" tone="muted">
                {`Scope: ${matchCount} visible jobs`}
              </Text>
            }
            renderMessageContent={(message) =>
              message.role === "assistant" && message.text ? (
                <Text selectable>{message.text}</Text>
              ) : undefined
            }
            composerExtras={
              <>
                <Button
                  size="sm"
                  variant={voiceActive ? "secondary" : "ghost"}
                  onPress={() => setVoiceActive((active) => !active)}
                >
                  {voiceActive ? "Stop dictation" : "Voice note"}
                </Button>
                <Text variant="caption" tone="subtle">
                  {voiceActive ? "Listening…" : "Ctrl/Cmd + Enter to send"}
                </Text>
              </>
            }
          />
        </View>
      </Section>

      <Section
        title="AiFillBar follow-up, undo & notices"
        description="Edit Site to lock it, run Fill, then send a follow-up turn to see edited fields preserved, notices, and apply-then-undo."
      >
        <View style={styles.hitlBox}>
          <View style={styles.list}>
            <AiFillBar
              fill={aiFillDemo}
              samples={[
                {
                  label: "Sample email",
                  prompt: "Replace dock seal at Harbor Point, budget $4,200.",
                },
                {
                  label: "Follow-up",
                  prompt: "Add sensor calibration, raise total to $4,850.",
                },
              ]}
              composerExtras={
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() =>
                    aiFillDemo.setPrompt("Follow-up from voice transcript.")
                  }
                >
                  Dictate
                </Button>
              }
            />
            <View style={styles.fillFields}>
              {fillDemoFields.map((field) => (
                <Input
                  key={field.name}
                  label={field.label}
                  value={String(fillValues[field.name] ?? "")}
                  onChangeText={(next) => {
                    aiFillDemo.markUserEdited(field.name);
                    setFillValues((current) => ({
                      ...current,
                      [field.name]: next,
                    }));
                  }}
                />
              ))}
            </View>
          </View>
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
  fillFields: { gap: spacing.sm },
}));

export default WorkflowsAndAi;

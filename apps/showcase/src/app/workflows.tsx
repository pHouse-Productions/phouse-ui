import {
  AiChatPanel,
  AiFillBar,
  Badge,
  Button,
  Checkbox,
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
import Copy from "lucide-react-native/icons/copy";
import MessageSquareText from "lucide-react-native/icons/message-square-text";
import Pencil from "lucide-react-native/icons/pencil";
import Plus from "lucide-react-native/icons/plus";
import Printer from "lucide-react-native/icons/printer";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useState } from "react";
import { View } from "react-native";
import { Page, Section } from "../components/Page";
import { Job, jobFilters, type JobEdit } from "../features/jobs/job";
import { jobColumns } from "../features/jobs/jobColumns";
import { sampleJobs } from "../features/jobs/jobData";
import { JobInspector } from "../features/jobs/JobInspector";
import { RecordActionsDemo } from "../features/jobs/RecordActionsDemo";
import {
  answer,
  chatSuggestions,
  newDueDate,
  rescheduleActionId,
} from "../features/jobs/mockAssistant";

import { formatCurrency } from "../lib/format";

/** Actions that can no longer run, so a person can only ask again. */
const settledActions: readonly AiAction[] = [
  {
    id: "demo-expired",
    risk: "write",
    title: "Assign Mechanical A",
    status: "expired",
    outcomeDetail: "This proposal is older than a day.",
  },
  {
    id: "demo-conflict",
    risk: "write",
    title: "Raise the quote to $4,850",
    status: "conflict",
    outcomeDetail: "Lee changed the quote after this was proposed.",
  },
  {
    id: "demo-unknown",
    risk: "destructive",
    title: "Email 3 site contacts",
    status: "unknown",
    outcomeDetail: "The mail server did not answer. Check Sent before you ask.",
  },
];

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
  const [savesFile, setSavesFile] = useState(true);
  const [voiceActive, setVoiceActive] = useState(false);
  const [fillValues, setFillValues] = useState<Record<string, unknown>>({
    title: "",
    site: "Harbor Point",
    amount: "",
    crew: "",
  });
  const fillDemoFields: RecordFormField[] = [
    { name: "title", label: "Title", type: "text" },
    { name: "site", label: "Site", type: "text" },
    { name: "amount", label: "Amount", type: "number", prefix: "$" },
    { name: "crew", label: "Crew", type: "text", after: "site" },
  ];
  const aiFillDemo = useAiFormFill({
    fields: fillDemoFields,
    values: fillValues,
    mode: "apply",
    onChange: (name, value) =>
      setFillValues((current) => ({ ...current, [name]: value })),
    onAiFill: async ({ turn = 1 }) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return turn === 1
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
            ambiguous: [
              {
                field: "crew",
                candidates: [
                  {
                    value: "Electrical B",
                    label: "Electrical B",
                    detail: "Nights",
                  },
                  {
                    value: "Electrical D",
                    label: "Electrical D",
                    detail: "On call",
                  },
                ],
              },
            ],
          };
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
    onStop: () => toast.show({ title: "Reply stopped" }),
    maxLength: 500,
    onAskAgainAction: (action: AiAction) =>
      toast.show({ title: `Asking again: ${action.title}` }),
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
          {
            label: "Shown",
            value: `${matchCount} / ${jobs.length}`,
            hint: "Show all jobs",
            onPress: filters.clearAll,
          },
        ]}
      />

      <View style={styles.list}>
        <FilterBar
          filters={filters}
          searchPlaceholder="Search jobs"
          resultCount={matchCount}
          actions={
            <IconButton
              icon={Plus}
              aria-label="New job"
              variant="primary"
              size="toolbar"
              onPress={() => toast.show({ title: "New job (demo only)" })}
            />
          }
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
        description="Open the bar, fill, and cancel or send a follow-up. It keeps edited fields, asks which crew you mean, and can be undone."
      >
        <View style={styles.hitlBox}>
          <View style={styles.list}>
            <AiFillBar
              fill={aiFillDemo}
              collapsible
              renderAttachmentAction={() => (
                <Checkbox
                  label="Save to Documents"
                  checked={savesFile}
                  onCheckedChange={setSavesFile}
                />
              )}
              samples={[
                {
                  label: "Sample email",
                  prompt: "Replace dock seal at Harbor Point, budget $4,200.",
                  attachments: [{ id: "quote", name: "quote.pdf" }],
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

      <Section
        title="RecordShell & RecordAction"
        description="One list of actions fills the footer, the bar and the menu. Edit the note to get Save and Discard, then try an action."
      >
        <RecordActionsDemo />
      </Section>

      {previewJob && (
        <Section
          title="RecordDetailView & HitlActionCard upgrades"
          description="Single-row compact header with aiAction, priority action promotion, overflow demotion, long titles, drawer mode, multi-badges, states, diffs, warnings, and resultLink."
        >
          <View style={styles.list}>
            <View style={styles.detailControls}>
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
              <Button
                size="sm"
                variant="outline"
                onPress={() => {
                  setOpenId(previewJob.id);
                  setInspecting(true);
                }}
                testID="open-detail-drawer"
              >
                Open detail drawer
              </Button>
            </View>
            <View style={styles.detailFrame} testID="detail-preview-responsive">
              <RecordDetailView
                title="Esplanade Construction — Phase 2 Structural Steel & Safety Review"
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
                onBack={() => toast.show({ title: "Back to jobs" })}
                aiAction={{
                  id: "ask-ai",
                  label: "Ask AI",
                  onPress: () => setChatting(true),
                }}
                secondaryActions={[
                  {
                    label: "Edit",
                    icon: Pencil,
                    priority: 10,
                    onPress: () => toast.show({ title: "Edit job" }),
                  },
                  {
                    label: "Print / PDF Safety Packet",
                    icon: Printer,
                    priority: 1,
                    href: "#record-print",
                  },
                ]}
                overflowActions={[
                  {
                    label: "Duplicate",
                    icon: Copy,
                    onPress: () => toast.show({ title: "Duplicated" }),
                  },
                  {
                    label: "Delete",
                    icon: Trash2,
                    variant: "danger",
                    onPress: () =>
                      toast.show({
                        tone: "danger",
                        title: "Delete requested",
                      }),
                  },
                ]}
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
            <View style={styles.narrowPreviews}>
              <View style={styles.narrowSlot}>
                <Text variant="caption" tone="muted">
                  Narrow 375px — Back, AI, Edit, More (Print moved to More)
                </Text>
                <View
                  style={[styles.detailFrame, styles.phoneFrame]}
                  testID="detail-preview-phone"
                >
                  <RecordDetailView
                    title="Esplanade Construction — Phase 2 Structural Steel & Safety Review"
                    subtitle={`${previewJob.id} at ${previewJob.site}`}
                    onBack={() => toast.show({ title: "Back to jobs" })}
                    aiAction={{
                      id: "phone-ask-ai",
                      label: "Ask AI",
                      onPress: () => setChatting(true),
                    }}
                    secondaryActions={[
                      {
                        label: "Edit",
                        icon: Pencil,
                        priority: 10,
                        onPress: () => toast.show({ title: "Edit job" }),
                      },
                      {
                        label: "Print / PDF Safety Packet",
                        icon: Printer,
                        priority: 1,
                        href: "#record-print",
                      },
                    ]}
                    overflowActions={[
                      {
                        label: "Duplicate",
                        icon: Copy,
                        onPress: () => toast.show({ title: "Duplicated" }),
                      },
                      {
                        label: "Delete",
                        icon: Trash2,
                        variant: "danger",
                        onPress: () =>
                          toast.show({
                            tone: "danger",
                            title: "Delete requested",
                          }),
                      },
                    ]}
                    metadata={[
                      {
                        label: "Quote",
                        value: formatCurrency(previewJob.quote),
                      },
                      { label: "Due", value: previewJob.due },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.narrowSlot}>
                <Text variant="caption" tone="muted">
                  Drawer 390px — AI, Edit, More, Close
                </Text>
                <View
                  style={[styles.detailFrame, styles.drawerFrame]}
                  testID="detail-preview-drawer"
                >
                  <RecordDetailView
                    title="Esplanade Construction — Subcontractor Packet"
                    subtitle={`${previewJob.id} at ${previewJob.site}`}
                    onClose={() => toast.show({ title: "Drawer closed" })}
                    aiAction={{
                      id: "drawer-ask-ai",
                      label: "Ask AI",
                      onPress: () => setChatting(true),
                    }}
                    secondaryActions={[
                      {
                        label: "Edit",
                        icon: Pencil,
                        priority: 10,
                        onPress: () => toast.show({ title: "Edit job" }),
                      },
                      {
                        label: "Print / PDF Safety Packet",
                        icon: Printer,
                        priority: 1,
                        href: "#record-print",
                      },
                    ]}
                    overflowActions={[
                      {
                        label: "Delete",
                        icon: Trash2,
                        variant: "danger",
                        onPress: () =>
                          toast.show({
                            tone: "danger",
                            title: "Delete requested",
                          }),
                      },
                    ]}
                    metadata={[
                      {
                        label: "Quote",
                        value: formatCurrency(previewJob.quote),
                      },
                      { label: "Due", value: previewJob.due },
                    ]}
                  />
                </View>
              </View>
            </View>
            <View style={styles.hitlBox}>
              <View style={styles.list}>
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
                {settledActions.map((action) => (
                  <HitlActionCard
                    key={action.id}
                    action={action}
                    onApprove={() => undefined}
                    onAskAgain={() => toast.show({ title: "Asking again" })}
                  />
                ))}
              </View>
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
          onAskAi={() => setChatting(true)}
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
  detailControls: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  detailFrame: {
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    minHeight: 240,
    overflow: "hidden",
  },
  narrowPreviews: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.lg,
  },
  narrowSlot: {
    flexBasis: 320,
    flexGrow: 1,
    gap: spacing.xs,
    maxWidth: 390,
    minWidth: 0,
  },
  phoneFrame: { maxWidth: 375, width: "100%" },
  drawerFrame: { maxWidth: 390, width: "100%" },
  hitlBox: { maxWidth: 560 },
  fillFields: { gap: spacing.sm },
}));

export default WorkflowsAndAi;

import {
  AiChatPanel,
  Button,
  createThemedStyles,
  FilterBar,
  RecordTable,
  useFilterBar,
  useToast,
  type AiAction,
  type AiChatSendInput,
} from "@phouse/ui";
import MessageSquareText from "lucide-react-native/icons/message-square-text";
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

const WorkflowsAndAi = () => {
  const styles = useStyles();
  const toast = useToast();
  const [jobs, setJobs] = useState(sampleJobs);
  // The id stays set while the panel animates out.
  const [openId, setOpenId] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [chatting, setChatting] = useState(false);
  const filters = useFilterBar({ facets: jobFilters });
  const openJob = jobs.find(({ id }) => id === openId);
  const matchCount = jobs.filter(filters.matches).length;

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

const useStyles = createThemedStyles(({ spacing }) => ({
  list: { gap: spacing.md },
  chat: { height: 560, maxWidth: 640 },
}));

export default WorkflowsAndAi;

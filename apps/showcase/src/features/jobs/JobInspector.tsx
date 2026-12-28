import {
  ActivityTimeline,
  Banner,
  Drawer,
  RecordDetailView,
  RecordForm,
  Text,
  useTheme,
  useToast,
} from "@phouse/ui";
import Check from "lucide-react-native/icons/check";
import Clock from "lucide-react-native/icons/clock";
import Pencil from "lucide-react-native/icons/pencil";
import Printer from "lucide-react-native/icons/printer";
import { useState } from "react";
import { View } from "react-native";
import { formatCurrency, formatDate } from "../../lib/format";
import {
  crewNames,
  Job,
  JobEditSchema,
  jobFields,
  statusDisplay,
  type JobEdit,
} from "./job";
import { fillJob, sampleEmail } from "./mockAssistant";

type JobTab = "details" | "activity" | "edit";

export const JobInspector = ({
  job,
  visible,
  onClose,
  onChange,
  onAskAi,
}: {
  job: Job;
  visible: boolean;
  onClose: () => void;
  onChange: (edit: Partial<JobEdit>) => void;
  onAskAi?: () => void;
}) => {
  const { spacing } = useTheme();
  const toast = useToast();
  const [tab, setTab] = useState<JobTab>("details");
  return (
    <Drawer
      visible={visible}
      onClose={onClose}
      title={job.title}
      hideHeader
      scrollable={false}
      size="full"
    >
      <RecordDetailView<JobTab>
        title={job.title}
        subtitle={`${job.id} at ${job.site}`}
        onSubtitlePress={() => toast.show({ title: `${job.site} opened` })}
        breadcrumbs={[{ label: "Jobs", onPress: onClose }]}
        status={statusDisplay[job.status]}
        onClose={onClose}
        aiAction={{
          id: "inspector-ai",
          label: "Ask AI",
          onPress: () =>
            onAskAi ? onAskAi() : toast.show({ title: "Assistant opened" }),
        }}
        primaryAction={
          job.status === "done"
            ? undefined
            : {
                label: "Mark done",
                icon: Check,
                onPress: () => onChange({ status: "done" }),
              }
        }
        secondaryActions={[
          {
            label: "Edit job",
            icon: Pencil,
            priority: 10,
            onPress: () => setTab("edit"),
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
            label: "Wait for parts",
            icon: Clock,
            onPress: () => onChange({ status: "waiting" }),
            disabled: job.status === "waiting",
          },
        ]}
        metadata={[
          { label: "Quote", value: formatCurrency(job.quote) },
          { label: "Due", value: formatDate(job.due) },
          { label: "Crew", value: crewNames[job.crew] },
          { label: "Priority", value: job.urgent ? "Urgent" : "Standard" },
        ]}
        tab={tab}
        onTabChange={setTab}
        tabs={[
          {
            value: "details",
            label: "Details",
            content: (
              <View style={{ gap: spacing.lg }}>
                {Job.isOverdue(job) && (
                  <Banner tone="warning" title="Past its due date">
                    Agree a new date with the site contact.
                  </Banner>
                )}
                <View style={{ gap: spacing.xs }}>
                  <Text variant="label" tone="muted">
                    Site contact
                  </Text>
                  <Text>{job.contact}</Text>
                </View>
                <View style={{ gap: spacing.xs }}>
                  <Text variant="label" tone="muted">
                    Notes
                  </Text>
                  <Text>{job.notes ?? "No notes yet."}</Text>
                </View>
              </View>
            ),
          },
          {
            value: "activity",
            label: "Activity",
            badge: `${job.activity.length} events`,
            content: (
              <ActivityTimeline
                items={job.activity.map((item, index) => ({
                  ...item,
                  dateGroup: index === 0 ? "Latest" : "Earlier",
                  badge: index === 0 ? "New" : undefined,
                  detail:
                    index === 0 ? (
                      <Text variant="label">{`Recorded on ${job.id}.`}</Text>
                    ) : undefined,
                  onPress: () => toast.show({ title: item.title }),
                }))}
                hasMore
                onLoadMore={() => toast.show({ title: "No older events" })}
              />
            ),
          },
          {
            value: "edit",
            label: "Edit",
            content: (
              <RecordForm
                // A change made elsewhere starts the form from the new values.
                key={job.activity.length}
                schema={JobEditSchema}
                fields={jobFields}
                initialValues={job}
                onAiFill={fillJob}
                aiFill={{
                  samples: [{ label: "Use sample email", prompt: sampleEmail }],
                }}
                submitLabel="Save job"
                onSubmit={async (values) => {
                  await new Promise((resolve) => setTimeout(resolve, 300));
                  onChange(values);
                  setTab("details");
                }}
              />
            ),
          },
        ]}
      />
    </Drawer>
  );
};

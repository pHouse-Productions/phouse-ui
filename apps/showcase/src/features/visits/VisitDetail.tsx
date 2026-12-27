import {
  formatDateOnly,
  formatTimeOnly,
  RecordDetailView,
  RecordForm,
  useToast,
} from "@phouse/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Ban from "lucide-react-native/icons/ban";
import Check from "lucide-react-native/icons/check";
import {
  VisitTimeSchema,
  visitStatus,
  visitTimeFields,
  type Visit,
  type VisitStatus,
} from "./visit";
import { visitServer } from "./visitServer";

export const visitsKey = ["visits"];

/** Sets a status on one or more visits, then loads the list again. */
export const useSetVisitStatus = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({
      ids,
      status,
    }: {
      ids: readonly string[];
      status: VisitStatus;
    }) => visitServer.setStatus(ids, status),
    onSuccess: async (_, { ids, status }) => {
      await queryClient.invalidateQueries({ queryKey: visitsKey });
      const count = ids.length === 1 ? "1 visit" : `${ids.length} visits`;
      toast.show({
        tone: "success",
        title: `${count} ${visitStatus[status].label.toLowerCase()}`,
      });
    },
  });
};

export const VisitDetail = ({
  visit,
  onClose,
}: {
  visit: Visit;
  onClose: () => void;
}) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const setStatus = useSetVisitStatus();
  const change = (status: VisitStatus) =>
    setStatus.mutate({ ids: [visit.id], status });
  return (
    <RecordDetailView
      title={visit.purpose}
      subtitle={`${visit.id} at ${visit.site}`}
      status={visitStatus[visit.status]}
      onClose={onClose}
      primaryAction={
        visit.status === "requested"
          ? {
              label: "Confirm visit",
              icon: Check,
              loading: setStatus.isPending,
              onPress: () => change("confirmed"),
            }
          : undefined
      }
      overflowActions={[
        {
          label: "Cancel visit",
          icon: Ban,
          disabled: visit.status === "cancelled",
          onPress: () => change("cancelled"),
        },
      ]}
      metadata={[
        { label: "Date", value: formatDateOnly(visit.date, "medium") },
        { label: "Arrival", value: formatTimeOnly(visit.time) },
      ]}
      tabs={[
        {
          value: "time",
          label: "Date and time",
          content: (
            <RecordForm
              // A change made elsewhere starts the form from the new values.
              key={`${visit.date} ${visit.time} ${visit.followUp}`}
              schema={VisitTimeSchema}
              fields={visitTimeFields}
              initialValues={visit}
              submitLabel="Save date and time"
              onSubmit={async (time) => {
                await visitServer.setTime(visit.id, time);
                await queryClient.invalidateQueries({ queryKey: visitsKey });
                toast.show({ tone: "success", title: `${visit.id} moved` });
              }}
            />
          ),
        },
      ]}
    />
  );
};

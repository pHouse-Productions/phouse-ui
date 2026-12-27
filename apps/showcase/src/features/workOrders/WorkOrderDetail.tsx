import { Banner, RecordDetailView, Text, useTheme } from "@phouse/ui";
import Check from "lucide-react-native/icons/check";
import Clock from "lucide-react-native/icons/clock";
import { View } from "react-native";
import { formatCurrency, formatDate } from "../../lib/format";
import { getPersonName } from "../people/people";
import { WorkOrder, workOrderStatus } from "./workOrder";
import type { useSetWorkOrderStatus } from "./useSetWorkOrderStatus";

export const WorkOrderDetail = ({
  order,
  setStatus,
  onClose,
}: {
  order: WorkOrder;
  setStatus: ReturnType<typeof useSetWorkOrderStatus>;
  onClose: () => void;
}) => {
  const { spacing } = useTheme();
  return (
    <RecordDetailView
      title={order.task}
      subtitle={`${order.id} at ${order.site}`}
      status={workOrderStatus[order.status]}
      onClose={onClose}
      primaryAction={
        order.status === "done"
          ? undefined
          : {
              label: "Mark done",
              icon: Check,
              loading: setStatus.isPending,
              onPress: () =>
                setStatus.mutate({ ids: [order.id], status: "done" }),
            }
      }
      overflowActions={[
        {
          label: "Put on hold",
          icon: Clock,
          disabled: order.status === "waiting",
          onPress: () =>
            setStatus.mutate({ ids: [order.id], status: "waiting" }),
        },
      ]}
      metadata={[
        { label: "Lead", value: getPersonName(order.leadId) },
        { label: "Due", value: formatDate(order.due) },
        { label: "Hours", value: `${order.hours.toFixed(2)} h` },
        { label: "Estimate", value: formatCurrency(order.estimate) },
      ]}
      tabs={[
        {
          value: "details",
          label: "Details",
          content: (
            <View style={{ gap: spacing.lg }}>
              {WorkOrder.isOverdue(order) && (
                <Banner tone="warning" title="Past its due date">
                  Agree a new date with the site.
                </Banner>
              )}
              <View style={{ gap: spacing.xs }}>
                <Text variant="label" tone="muted">
                  Crew
                </Text>
                <Text>{order.crew}</Text>
              </View>
              <View style={{ gap: spacing.xs }}>
                <Text variant="label" tone="muted">
                  Notes
                </Text>
                <Text>{order.notes}</Text>
              </View>
            </View>
          ),
        },
      ]}
    />
  );
};

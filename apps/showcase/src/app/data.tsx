import { DataScreen, useServerRecordTable } from "@phouse/app-kit";
import { useToast } from "@phouse/ui";
import Check from "lucide-react-native/icons/check";
import Clock from "lucide-react-native/icons/clock";
import Plus from "lucide-react-native/icons/plus";
import { useState } from "react";
import {
  useSetWorkOrderStatus,
  workOrdersKey,
} from "../features/workOrders/useSetWorkOrderStatus";
import { workOrderFacets } from "../features/workOrders/workOrder";
import {
  narrowWorkOrderColumns,
  workOrderColumns,
} from "../features/workOrders/workOrderColumns";
import { WorkOrderDetail } from "../features/workOrders/WorkOrderDetail";
import { workOrderServer } from "../features/workOrders/workOrderServer";
import { displayStorage } from "../lib/displayStorage";

/** The list screen to copy: filters, columns, views, selection and a record. */
const DataAndTables = () => {
  const toast = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const setStatus = useSetWorkOrderStatus();
  const orders = useServerRecordTable({
    queryKey: workOrdersKey,
    queryFn: workOrderServer.list,
    getRowId: (order) => order.id,
    initialSort: { key: "due", direction: "asc" },
  });
  const clearSelection = { onSuccess: () => setSelectedIds([]) };
  return (
    <DataScreen
      list={orders}
      header={{
        title: "Work orders",
        subtitle: "Every job on site, who leads it, and when it is due.",
        phoneSubtitle: "hidden",
        actions: [
          {
            id: "new",
            label: "New work order",
            icon: Plus,
            onPress: () =>
              toast.show({
                title: "New work order",
                description: "Nothing happens in this demo.",
              }),
          },
        ],
      }}
      columns={workOrderColumns}
      columnsBesideDetail={narrowWorkOrderColumns}
      facets={workOrderFacets}
      display={{ storageKey: "work-orders", storage: displayStorage }}
      searchPlaceholder="Search work orders"
      getRowLabel={(order) => `Open ${order.id}, ${order.task}`}
      getDetailTitle={(order) => order.task}
      renderDetail={(order, { close }) => (
        <WorkOrderDetail order={order} setStatus={setStatus} onClose={close} />
      )}
      tableProps={{
        selectable: true,
        selectedIds,
        onSelectedIdsChange: setSelectedIds,
        bulkActions: [
          {
            id: "done",
            label: "Mark done",
            icon: Check,
            loading: setStatus.isPending,
            onPress: (ids) =>
              setStatus.mutate({ ids, status: "done" }, clearSelection),
          },
          {
            id: "hold",
            label: "Put on hold",
            icon: Clock,
            onPress: (ids) =>
              setStatus.mutate({ ids, status: "waiting" }, clearSelection),
          },
        ],
      }}
    />
  );
};

export default DataAndTables;

import { useToast } from "@phouse/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { workOrderStatus, type WorkOrderStatus } from "./workOrder";
import { workOrderServer } from "./workOrderServer";

export const workOrdersKey = ["work-orders"];

/** Sets a status on one or more work orders, then loads the list again. */
export const useSetWorkOrderStatus = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({
      ids,
      status,
    }: {
      ids: readonly string[];
      status: WorkOrderStatus;
    }) => workOrderServer.setStatus(ids, status),
    onSuccess: async (_, { ids, status }) => {
      await queryClient.invalidateQueries({ queryKey: workOrdersKey });
      const count =
        ids.length === 1 ? "1 work order" : `${ids.length} work orders`;
      toast.show({
        tone: "success",
        title: `${count} set to ${workOrderStatus[status].label.toLowerCase()}`,
      });
    },
  });
};

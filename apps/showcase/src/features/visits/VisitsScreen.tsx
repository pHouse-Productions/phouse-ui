import {
  DataScreen,
  useAsyncFilterFacet,
  useServerRecordTable,
} from "@phouse/app-kit";
import { ConfirmDialog, useToast } from "@phouse/ui";
import Ban from "lucide-react-native/icons/ban";
import CalendarPlus from "lucide-react-native/icons/calendar-plus";
import Check from "lucide-react-native/icons/check";
import CloudOff from "lucide-react-native/icons/cloud-off";
import Download from "lucide-react-native/icons/download";
import Printer from "lucide-react-native/icons/printer";
import Sparkles from "lucide-react-native/icons/sparkles";
import Trash2 from "lucide-react-native/icons/trash-2";
import UserRound from "lucide-react-native/icons/user-round";
import { useState } from "react";
import { displayStorage } from "../../lib/displayStorage";
import { useSetVisitStatus, VisitDetail, visitsKey } from "./VisitDetail";
import { visitFacets, type Visit } from "./visit";
import { narrowVisitColumns, visitColumns } from "./visitColumns";
import { visitServer } from "./visitServer";

/** A full screen on app-kit: the server pages, sorts, searches and filters. */
export const VisitsScreen = ({ onBack }: { onBack: () => void }) => {
  const toast = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [cancelling, setCancelling] = useState(false);
  const setStatus = useSetVisitStatus();
  const visits = useServerRecordTable({
    queryKey: visitsKey,
    queryFn: visitServer.listVisits,
    getRowId: (visit) => visit.id,
    pageSize: 10,
    initialSort: { key: "date", direction: "asc" },
  });
  // Its names come from the server too, a few at a time.
  const { facet: lead } = useAsyncFilterFacet<Visit>({
    key: "lead",
    label: "Lead",
    icon: UserRound,
    queryKey: ["crew"],
    queryFn: visitServer.findCrew,
    multiple: true,
  });
  const demo = (title: string) => () =>
    toast.show({ title, description: "Nothing happens in this demo." });
  const count =
    selectedIds.length === 1 ? "1 visit" : `${selectedIds.length} visits`;

  return (
    <>
      <DataScreen
        list={visits}
        header={{
          title: "Site visits",
          subtitle: "Every page, search and sort comes from a pretend server.",
          back: { label: "Back to the preview", onPress: onBack },
          actions: [
            {
              id: "new",
              label: "New visit",
              icon: CalendarPlus,
              priority: 10,
              onPress: demo("New visit"),
            },
            {
              id: "fail",
              label: "Fail a refresh",
              description: "Shows what stays when the server is down",
              icon: CloudOff,
              priority: 4,
              onPress: () => {
                visitServer.failNextList();
                void visits.refetch();
              },
            },
            {
              id: "delete",
              label: "Delete schedule",
              icon: Trash2,
              destructive: true,
              onPress: demo("Delete schedule"),
            },
            {
              id: "export",
              label: "Export",
              icon: Download,
              shortcut: "⌘E",
              onPress: demo("Export"),
            },
            {
              id: "print",
              label: "Print",
              icon: Printer,
              onPress: demo("Print"),
            },
          ],
          maxSlots: { tablet: 2, desktop: 3 },
          aiAction: {
            id: "ask",
            label: "Ask AI",
            icon: Sparkles,
            onPress: demo("Assistant"),
          },
        }}
        columns={visitColumns}
        columnsBesideDetail={narrowVisitColumns}
        facets={[...visitFacets, lead]}
        searchPlaceholder="Search visits"
        display={{ storageKey: "visits", storage: displayStorage }}
        getRowLabel={(visit) => `Open ${visit.id}, ${visit.purpose}`}
        getDetailTitle={(visit) => visit.purpose}
        renderDetail={(visit, { close }) => (
          <VisitDetail visit={visit} onClose={close} />
        )}
        tableProps={{
          selectable: true,
          selectedIds,
          onSelectedIdsChange: setSelectedIds,
          bulkActions: [
            {
              id: "confirm",
              label: "Confirm",
              icon: Check,
              loading: setStatus.isPending,
              onPress: (ids) =>
                setStatus.mutate(
                  { ids, status: "confirmed" },
                  { onSuccess: () => setSelectedIds([]) },
                ),
            },
            {
              id: "cancel",
              label: "Cancel visits",
              icon: Ban,
              destructive: true,
              onPress: () => setCancelling(true),
            },
          ],
        }}
      />
      <ConfirmDialog
        visible={cancelling}
        onClose={() => setCancelling(false)}
        variant="destructive"
        title={`Cancel ${count}?`}
        description="The site contacts would get a message. This demo sends none."
        confirmLabel="Cancel visits"
        cancelLabel="Keep them"
        onConfirm={async () => {
          await setStatus.mutateAsync({
            ids: selectedIds,
            status: "cancelled",
          });
          setSelectedIds([]);
          setCancelling(false);
        }}
      />
    </>
  );
};

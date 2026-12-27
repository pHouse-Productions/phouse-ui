import {
  Button,
  Dialog,
  DoubleConfirmDialog,
  FilterBar,
  RecordForm,
  RecordTable,
  Text,
  useFilterBar,
  useTheme,
  useToast,
} from "@phouse/ui";
import Plus from "lucide-react-native/icons/plus";
import { useState } from "react";
import { View } from "react-native";
import { MetricStrip } from "../components/MetricStrip";
import { Page } from "../components/Page";
import {
  newRequestFields,
  NewRequestSchema,
  Request,
  requestFacets,
  type NewRequest,
} from "../features/requests/request";
import { requestColumns } from "../features/requests/requestColumns";
import { requests as sampleRequests } from "../features/requests/requestData";
import { RequestInspector } from "../features/requests/RequestInspector";
import { formatCurrency } from "../lib/format";

const firstNewNumber = 2062;

const ScreenPreview = () => {
  const toast = useToast();
  const [requests, setRequests] = useState(sampleRequests);
  const [createdCount, setCreatedCount] = useState(0);
  const [creating, setCreating] = useState(false);
  // The record stays set while its panel animates out.
  const [selected, setSelected] = useState<Request | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const { spacing } = useTheme();
  const filters = useFilterBar({ facets: requestFacets });
  const summary = Request.summarize(requests);

  const create = (values: NewRequest) => {
    const request = Request.create(values, firstNewNumber + createdCount);
    setRequests((current) => [request, ...current]);
    setCreatedCount(createdCount + 1);
    setCreating(false);
    toast.show({
      tone: "success",
      title: `${request.id} sent for review`,
      description: `${formatCurrency(request.amount)} for ${request.site}`,
    });
  };

  const approve = (request: Request) => {
    setRequests((current) =>
      current.map((item) =>
        item.id === request.id ? { ...item, status: "approved" } : item,
      ),
    );
    setInspecting(false);
    toast.show({ tone: "success", title: `${request.id} approved` });
  };

  const archive = (request: Request) => {
    setRequests((current) => current.filter(({ id }) => id !== request.id));
    setInspecting(false);
    toast.show({
      tone: "danger",
      title: `${request.id} archived`,
      description: "It no longer appears in the active queue.",
    });
  };

  return (
    <Page
      title="Purchase requests"
      description="Spending waiting on approval across four active sites."
      action={
        <Button
          leftIcon={Plus}
          onPress={() => setCreating(true)}
          testID="new-request"
        >
          New request
        </Button>
      }
    >
      <MetricStrip
        metrics={[
          {
            label: "Open value",
            value: formatCurrency(summary.openValue),
            detail: `${summary.openCount} open requests`,
          },
          {
            label: "In review",
            value: String(summary.reviewCount),
            detail: `${summary.urgentCount} open marked urgent`,
          },
          {
            label: "Approved",
            value: formatCurrency(summary.approvedValue),
            detail: `${summary.approvedCount} requests`,
          },
          {
            label: "Overdue",
            value: String(summary.overdueCount),
            detail: `Next due ${summary.nextDue}`,
            tone: summary.overdueCount > 0 ? "danger" : "default",
          },
        ]}
      />
      <View style={{ gap: spacing.md }}>
        <FilterBar
          filters={filters}
          searchPlaceholder="Search requests"
          resultCount={requests.filter(filters.matches).length}
        />
        <RecordTable
          aria-label="Purchase requests"
          rows={requests}
          columns={requestColumns}
          filterState={filters}
          initialSort={{ key: "neededBy", direction: "asc" }}
          getRowId={(request) => request.id}
          getRowLabel={(request) => `Open ${request.id}, ${request.title}`}
          onRowPress={(request) => {
            setSelected(request);
            setInspecting(true);
          }}
        />
      </View>

      <Dialog
        visible={creating}
        onClose={() => setCreating(false)}
        title="New request"
        description="The approver gets it as soon as you submit."
      >
        <RecordForm
          schema={NewRequestSchema}
          fields={newRequestFields}
          onSubmit={create}
          onCancel={() => setCreating(false)}
          submitLabel="Submit request"
        />
      </Dialog>

      {selected && (
        <>
          <RequestInspector
            request={selected}
            visible={inspecting}
            onClose={() => setInspecting(false)}
            onApprove={() => approve(selected)}
            onArchive={() => setArchiving(true)}
          />
          <DoubleConfirmDialog
            visible={archiving}
            onClose={() => setArchiving(false)}
            onConfirm={() => archive(selected)}
            title={`Archive ${selected.id}?`}
            description="The request leaves the queue and its approver is told it was withdrawn."
            acknowledgement="I understand this cannot be undone from this screen."
            confirmLabel="Archive request"
          >
            <Text style={{ fontWeight: "600" }}>
              {`${selected.title}, ${formatCurrency(selected.amount)}`}
            </Text>
          </DoubleConfirmDialog>
        </>
      )}
    </Page>
  );
};

export default ScreenPreview;

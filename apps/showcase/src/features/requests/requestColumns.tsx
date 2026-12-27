import { Badge, Text, type RecordColumn } from "@phouse/ui";
import { View } from "react-native";
import { DueDate } from "../../components/DueDate";
import { formatCurrency, formatDate } from "../../lib/format";
import { Request, statusDisplay, type RequestStatus } from "./request";

export const StatusBadge = ({ status }: { status: RequestStatus }) => (
  <Badge tone={statusDisplay[status].tone}>{statusDisplay[status].label}</Badge>
);

export const requestColumns: RecordColumn<Request>[] = [
  {
    key: "title",
    header: "Request",
    value: (request) => request.title,
    searchText: (request) => request.vendor,
    render: (request) => (
      <View>
        <Text variant="control" numberOfLines={1} style={{ fontWeight: "500" }}>
          {request.title}
        </Text>
        <Text variant="caption" tone="subtle" numberOfLines={1}>
          {request.vendor}
        </Text>
      </View>
    ),
    renderMobile: (request) => request.title,
    flex: 2.2,
    minWidth: 240,
    mobile: "title",
  },
  {
    key: "id",
    header: "Number",
    value: (request) => request.id,
    flex: 0.7,
    minWidth: 88,
    mobileLabel: "",
  },
  {
    key: "site",
    header: "Site",
    value: (request) => request.site,
    // The table shows the vendor under the title.
    renderMobile: (request) => `${request.site} · ${request.vendor}`,
    flex: 1.3,
    mobile: "subtitle",
  },
  {
    key: "status",
    header: "Status",
    value: (request) => statusDisplay[request.status].label,
    render: (request) => <StatusBadge status={request.status} />,
    mobile: "status",
  },
  {
    key: "neededBy",
    header: "Needed by",
    type: "date",
    value: (request) => request.neededBy,
    format: (request) => formatDate(request.neededBy),
    render: (request) => (
      <DueDate date={request.neededBy} overdue={Request.isOverdue(request)} />
    ),
    renderMobile: (request) => (
      <DueDate
        date={request.neededBy}
        overdue={Request.isOverdue(request)}
        prefix="Needed"
        small
      />
    ),
    mobileLabel: "",
  },
  {
    key: "amount",
    header: "Amount",
    type: "number",
    kind: "money",
    value: (request) => request.amount,
    format: (request) => formatCurrency(request.amount),
    flex: 0.8,
    mobile: "value",
  },
];

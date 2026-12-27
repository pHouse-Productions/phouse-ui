import { Badge, Text, type RecordColumn } from "@phouse/ui";
import { View } from "react-native";
import { DueDate } from "../../components/DueDate";
import { formatCurrency, formatDate } from "../../lib/format";
import { getPersonName } from "../people/people";
import { crewNames, Job, statusDisplay } from "./job";

export const jobColumns: RecordColumn<Job>[] = [
  {
    key: "title",
    header: "Job",
    value: (job) => job.title,
    searchText: (job) => `${job.site} ${getPersonName(job.leadId)}`,
    render: (job) => (
      <View>
        <Text variant="control" numberOfLines={1} style={{ fontWeight: "500" }}>
          {job.title}
        </Text>
        <Text variant="caption" tone="subtle" numberOfLines={1}>
          {job.site} · {getPersonName(job.leadId)}
        </Text>
      </View>
    ),
    renderMobile: (job) => job.title,
    flex: 2,
    minWidth: 240,
    mobile: "title",
  },
  {
    key: "id",
    header: "Number",
    value: (job) => job.id,
    flex: 0.7,
    minWidth: 88,
    mobileLabel: "",
  },
  {
    key: "crew",
    header: "Crew",
    value: (job) => crewNames[job.crew],
    // The table shows the site and lead under the title.
    renderMobile: (job) =>
      [job.site, getPersonName(job.leadId), crewNames[job.crew]].join(" · "),
    mobile: "subtitle",
  },
  {
    key: "status",
    header: "Status",
    value: (job) => statusDisplay[job.status].label,
    render: (job) => (
      <Badge tone={statusDisplay[job.status].tone}>
        {statusDisplay[job.status].label}
      </Badge>
    ),
    mobile: "status",
  },
  {
    key: "due",
    header: "Due",
    type: "date",
    value: (job) => job.due,
    format: (job) => formatDate(job.due),
    render: (job) => <DueDate date={job.due} overdue={Job.isOverdue(job)} />,
    renderMobile: (job) => (
      <DueDate date={job.due} overdue={Job.isOverdue(job)} prefix="Due" small />
    ),
    mobileLabel: "",
  },
  {
    key: "quote",
    header: "Quote",
    type: "number",
    kind: "money",
    value: (job) => job.quote,
    format: (job) => formatCurrency(job.quote),
    flex: 0.8,
    mobile: "value",
  },
];

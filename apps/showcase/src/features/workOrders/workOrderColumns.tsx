import { Badge, type RecordColumn } from "@phouse/ui";
import { DueDate } from "../../components/DueDate";
import { formatCurrency, formatDate } from "../../lib/format";
import { getPersonName } from "../people/people";
import { WorkOrder, workOrderStatus } from "./workOrder";

const task: RecordColumn<WorkOrder> = {
  key: "task",
  header: "Task",
  value: (order) => order.task,
  flex: 1.8,
  mobile: "title",
};
const status: RecordColumn<WorkOrder> = {
  key: "status",
  header: "Status",
  value: (order) => workOrderStatus[order.status].label,
  render: (order) => (
    <Badge tone={workOrderStatus[order.status].tone}>
      {workOrderStatus[order.status].label}
    </Badge>
  ),
  mobile: "status",
};
const due: RecordColumn<WorkOrder> = {
  key: "due",
  header: "Due",
  type: "date",
  value: (order) => order.due,
  format: (order) => formatDate(order.due),
  render: (order) => (
    <DueDate date={order.due} overdue={WorkOrder.isOverdue(order)} />
  ),
  renderMobile: (order) => (
    <DueDate
      date={order.due}
      overdue={WorkOrder.isOverdue(order)}
      prefix="Due"
      small
    />
  ),
  mobileLabel: "",
};

export const workOrderColumns: RecordColumn<WorkOrder>[] = [
  task,
  {
    key: "id",
    header: "Number",
    value: (order) => order.id,
    flex: 0.6,
    minWidth: 108,
    mobileLabel: "",
  },
  {
    key: "site",
    header: "Site",
    value: (order) => order.site,
    flex: 1.2,
    mobile: "subtitle",
  },
  {
    key: "lead",
    header: "Lead",
    value: (order) => getPersonName(order.leadId),
    mobile: "subtitle",
  },
  {
    key: "crew",
    header: "Crew",
    value: (order) => order.crew,
    mobile: "subtitle",
    defaultHidden: true,
  },
  status,
  due,
  {
    key: "hours",
    header: "Hours",
    type: "number",
    value: (order) => order.hours,
    format: (order) => `${order.hours.toFixed(2)} h`,
    flex: 0.6,
    minWidth: 108,
    mobile: "value",
  },
  {
    key: "estimate",
    header: "Estimate",
    type: "number",
    kind: "money",
    value: (order) => order.estimate,
    format: (order) => formatCurrency(order.estimate),
    mobile: "value",
    defaultHidden: true,
  },
];

/** What still fits next to an open work order. */
export const narrowWorkOrderColumns = [task, status, due];

import {
  Badge,
  formatDateOnly,
  formatTimeOnly,
  Text,
  type RecordColumn,
} from "@phouse/ui";
import { View } from "react-native";
import { getPersonName } from "../people/people";
import { visitStatus, type Visit } from "./visit";

const purpose: RecordColumn<Visit> = {
  key: "purpose",
  header: "Visit",
  value: (visit) => visit.purpose,
  render: (visit) => (
    <View>
      <Text variant="control" numberOfLines={1} style={{ fontWeight: "500" }}>
        {visit.purpose}
      </Text>
      <Text variant="caption" tone="subtle" numberOfLines={1}>
        {getPersonName(visit.leadId)}
      </Text>
    </View>
  ),
  renderMobile: (visit) => visit.purpose,
  flex: 2,
  minWidth: 240,
  mobile: "title",
};
const number: RecordColumn<Visit> = {
  key: "id",
  header: "Number",
  value: (visit) => visit.id,
  flex: 0.7,
  minWidth: 88,
  mobileLabel: "",
};
const status: RecordColumn<Visit> = {
  key: "status",
  header: "Status",
  value: (visit) => visitStatus[visit.status].label,
  render: (visit) => (
    <Badge tone={visitStatus[visit.status].tone}>
      {visitStatus[visit.status].label}
    </Badge>
  ),
  mobile: "status",
};
const when: RecordColumn<Visit> = {
  key: "date",
  header: "When",
  type: "date",
  value: (visit) => visit.date,
  format: (visit) =>
    `${formatDateOnly(visit.date, "short")}, ${formatTimeOnly(visit.time)}`,
  mobileLabel: "",
};

const site: RecordColumn<Visit> = {
  key: "site",
  header: "Site",
  value: (visit) => visit.site,
  // The table shows the lead under the title.
  renderMobile: (visit) => `${visit.site} · ${getPersonName(visit.leadId)}`,
  flex: 1.2,
  mobile: "subtitle",
};

export const visitColumns = [purpose, number, site, status, when];
/** What still fits next to an open visit. */
export const narrowVisitColumns = [purpose, site, status];

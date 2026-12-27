import { Text } from "@phouse/ui";
import { formatDate } from "../lib/format";

/** A day that turns red once it has passed. Cards use the small one. */
export const DueDate = ({
  date,
  overdue,
  prefix,
  small = false,
}: {
  date: string;
  overdue: boolean;
  /** Words before the date, such as "Due". */
  prefix?: string;
  small?: boolean;
}) => (
  <Text
    variant={small ? "label" : "control"}
    tabular
    numberOfLines={1}
    tone={overdue ? "danger" : "muted"}
    style={{ flexShrink: 1, fontWeight: overdue ? "600" : "400" }}
  >
    {[prefix, formatDate(date)].filter(Boolean).join(" ")}
  </Text>
);

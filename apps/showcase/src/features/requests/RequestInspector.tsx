import { Banner, Button, Drawer, Text, useTheme } from "@phouse/ui";
import Archive from "lucide-react-native/icons/archive";
import Check from "lucide-react-native/icons/check";
import { View } from "react-native";
import { DetailList } from "../../components/DetailList";
import { formatCurrency, formatDate } from "../../lib/format";
import { Request } from "./request";
import { StatusBadge } from "./requestColumns";

export const RequestInspector = ({
  request,
  visible,
  onClose,
  onApprove,
  onArchive,
}: {
  request: Request;
  visible: boolean;
  onClose: () => void;
  onApprove: () => void;
  onArchive: () => void;
}) => {
  const { spacing } = useTheme();
  return (
    <Drawer
      visible={visible}
      onClose={onClose}
      title={request.title}
      headerAccessory={
        <View style={{ marginTop: spacing.xs }}>
          <StatusBadge status={request.status} />
        </View>
      }
      footer={
        <>
          <Button
            variant="danger"
            leftIcon={Archive}
            onPress={onArchive}
            testID="archive-request"
          >
            Archive
          </Button>
          {request.status === "review" && (
            <Button leftIcon={Check} onPress={onApprove}>
              Approve
            </Button>
          )}
        </>
      }
    >
      <View style={{ gap: spacing.xl }}>
        <View>
          <Text variant="label" tone="muted">
            Amount requested
          </Text>
          <Text variant="display" tabular>
            {formatCurrency(request.amount)}
          </Text>
        </View>
        {Request.isOverdue(request) && (
          <Banner tone="warning" title="Past its needed-by date">
            Confirm the new date with the site before approving.
          </Banner>
        )}
        <Text>{request.reason}</Text>
        <DetailList
          details={[
            { label: "Number", value: request.id, tabular: true },
            { label: "Site", value: request.site },
            { label: "Vendor", value: request.vendor },
            {
              label: "Needed by",
              value: formatDate(request.neededBy),
              tabular: true,
            },
            { label: "Approver", value: request.approver },
            {
              label: "Priority",
              value: request.urgent ? "Urgent" : "Standard",
            },
          ]}
        />
      </View>
    </Drawer>
  );
};

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  createThemedStyles,
  Input,
  Text,
  useResponsive,
  type ButtonProps,
  type CardProps,
  type InputProps,
} from "@phouse/ui";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { useState } from "react";
import { View } from "react-native";

const receipt = {
  card: {
    root: {
      backgroundColor: "#1C1B2E",
      borderColor: "#1C1B2E",
      borderRadius: 4,
      borderTopColor: "#FF8A5B",
      borderTopWidth: 6,
    },
    title: { color: "#FFFFFF", fontSize: 22, lineHeight: 28 },
    subtitle: { color: "#B9B7D3" },
    footer: { borderTopColor: "#45436A", justifyContent: "flex-start" },
  },
  button: {
    root: {
      backgroundColor: "#FF8A5B",
      borderColor: "#FF8A5B",
      borderRadius: 2,
      paddingHorizontal: 24,
    },
    label: { color: "#1C1B2E", letterSpacing: 0.4 },
  },
  badge: {
    root: { backgroundColor: "#34325A", borderRadius: 2 },
    dot: { backgroundColor: "#FF8A5B" },
    label: { color: "#FFFFFF" },
  },
  input: {
    label: { color: "#B9B7D3" },
    control: {
      backgroundColor: "transparent",
      borderColor: "#8583AD",
      borderRadius: 0,
      borderWidth: 0,
      borderBottomWidth: 2,
      paddingHorizontal: 0,
    },
    input: { color: "#FFFFFF", fontSize: 18 },
    message: { color: "#B9B7D3" },
  },
} satisfies {
  card: CardProps["styles"];
  button: ButtonProps["styles"];
  badge: Parameters<typeof Badge>[0]["styles"];
  input: InputProps["styles"];
};

/** The same four components twice. Only the right one passes `styles`. */
export const SlotSamples = () => {
  const layout = useStyles();
  const { isWide } = useResponsive();
  return (
    <View style={isWide ? layout.wide : layout.narrow}>
      <View style={isWide && layout.half}>
        <InvoiceCard caption="Active theme" />
      </View>
      <View style={isWide && layout.half}>
        <InvoiceCard caption="With slot styles" slots={receipt} />
      </View>
    </View>
  );
};

const InvoiceCard = ({
  caption,
  slots,
}: {
  caption: string;
  slots?: typeof receipt;
}) => {
  const layout = useStyles();
  const [reference, setReference] = useState("HP-2040");
  const id = slots ? "slots" : "plain";
  return (
    <View style={layout.sample}>
      <Text variant="label" tone="muted">
        {caption}
      </Text>
      <Card styles={slots?.card} padding="lg">
        <CardHeader
          title="Crane rental"
          subtitle="Harbor Point Tower"
          action={
            <Badge tone="accent" dot styles={slots?.badge}>
              Due Friday
            </Badge>
          }
        />
        <CardContent>
          <Input
            label="Cost code"
            helperText="Printed on the invoice."
            value={reference}
            onChangeText={setReference}
            styles={slots?.input}
            testID={`${id}-input`}
          />
        </CardContent>
        <CardFooter>
          <Button
            rightIcon={ArrowRight}
            styles={slots?.button}
            testID={`${id}-button`}
          >
            Review invoice
          </Button>
        </CardFooter>
      </Card>
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  wide: { flexDirection: "row", gap: spacing.xl },
  narrow: { gap: spacing.xl },
  half: { flex: 1, minWidth: 0 },
  sample: { gap: spacing.sm },
}));

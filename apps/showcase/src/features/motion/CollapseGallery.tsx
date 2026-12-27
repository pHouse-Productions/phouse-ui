import {
  Accordion,
  AccordionItem,
  Badge,
  Button,
  Card,
  CardContent,
  Collapsible,
  Input,
  SegmentedControl,
  Text,
  useTheme,
} from "@phouse/ui";
import CloudRain from "lucide-react-native/icons/cloud-rain";
import HardHat from "lucide-react-native/icons/hard-hat";
import Truck from "lucide-react-native/icons/truck";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Cluster } from "../../components/Page";

const crew = [
  "Dana Whitfield, crane",
  "Luis Ortega, rigging",
  "Priya Nair, signals",
  "Tom Becker, safety",
  "Mei Tanaka, survey",
  "Owen Clarke, steel",
];

/** A list that grows and shrinks while the content around it is open. */
const GrowingList = ({ name }: { name: string }) => {
  const { spacing } = useTheme();
  const [count, setCount] = useState(2);
  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xs }} testID={`${name}-lines`}>
        {Array.from({ length: count }, (_, index) => (
          <Text key={index}>
            {index + 1}. {crew[index % crew.length]}
          </Text>
        ))}
      </View>
      <Cluster>
        <Button
          size="sm"
          variant="outline"
          onPress={() => setCount(count + 1)}
          testID={`${name}-add`}
        >
          Add a person
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onPress={() => setCount(Math.max(1, count - 1))}
          testID={`${name}-remove`}
        >
          Remove one
        </Button>
      </Cluster>
    </View>
  );
};

export const AccordionDemo = () => {
  const { spacing } = useTheme();
  const [mode, setMode] = useState<"single" | "multiple">("single");
  const [open, setOpen] = useState<readonly string[]>(["crew"]);
  const [note, setNote] = useState("");
  return (
    <View style={{ gap: spacing.lg }}>
      <SegmentedControl
        aria-label="Open items"
        options={[
          { value: "single", label: "One at a time" },
          { value: "multiple", label: "Any number" },
        ]}
        value={mode}
        onValueChange={(next) => {
          setMode(next);
          if (next === "single") setOpen(open.slice(0, 1));
        }}
      />
      <Accordion
        multiple={mode === "multiple"}
        value={open}
        onValueChange={setOpen}
        testID="motion-accordion"
      >
        <AccordionItem
          value="crew"
          title="Crew on site"
          subtitle="Add people while it is open"
          icon={HardHat}
          testID="accordion-crew"
        >
          <GrowingList name="crew" />
        </AccordionItem>
        <AccordionItem
          value="delivery"
          title="Steel delivery"
          subtitle="East gate, 7:00 AM"
          icon={Truck}
          accessory={
            <Badge size="sm" tone="success">
              On time
            </Badge>
          }
          testID="accordion-delivery"
        >
          <View style={{ gap: spacing.md }}>
            <Text>Two flatbeds with 18 beams for level 9.</Text>
            <Input
              label="Note for the driver"
              placeholder="Gate code 4471"
              value={note}
              onChangeText={setNote}
            />
          </View>
        </AccordionItem>
        <AccordionItem
          value="weather"
          title="Weather hold"
          icon={CloudRain}
          testID="accordion-weather"
        >
          <Text>
            Lifting stops above 25 mph. The forecast says 14 mph until noon and
            showers after 3:00 PM.
          </Text>
        </AccordionItem>
        <AccordionItem value="closed" title="Archived plans" disabled>
          <Text>Nothing here.</Text>
        </AccordionItem>
      </Accordion>
    </View>
  );
};

/** Milliseconds between presses. Every one lands before the last has settled. */
const pressEvery = 45;

export const CollapsibleDemo = () => {
  const { spacing } = useTheme();
  const [open, setOpen] = useState(true);
  const [pressesLeft, setPressesLeft] = useState(0);
  const [settled, setSettled] = useState("Open");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (pressesLeft === 0) return;
    timer.current = setTimeout(() => {
      setOpen((current) => !current);
      setPressesLeft(pressesLeft - 1);
    }, pressEvery);
    return () => clearTimeout(timer.current);
  }, [pressesLeft]);
  return (
    <Card>
      <CardContent>
        <View>
          <Cluster>
            <Button
              variant="outline"
              onPress={() => setOpen(!open)}
              testID="collapse-toggle"
            >
              {open ? "Collapse" : "Expand"}
            </Button>
            <Button
              variant="outline"
              onPress={() => setPressesLeft(10)}
              disabled={pressesLeft > 0}
              testID="collapse-stress"
            >
              Toggle 10 times fast
            </Button>
            <Text tone="muted" role="status" testID="collapse-status">
              Last settled: {settled}
            </Text>
          </Cluster>
          <Collapsible
            open={open}
            onSettled={(isOpen) => setSettled(isOpen ? "Open" : "Closed")}
            testID="motion-collapsible"
            styles={{ content: { gap: spacing.md, paddingTop: spacing.lg } }}
          >
            <Text>
              Ten quick presses end where they started. The panel turns around
              from wherever it is and never sticks halfway.
            </Text>
            <GrowingList name="nested" />
          </Collapsible>
        </View>
      </CardContent>
    </Card>
  );
};

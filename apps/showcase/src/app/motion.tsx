import {
  ActionMenu,
  BottomSheet,
  Button,
  Checkbox,
  Dialog,
  Drawer,
  IconButton,
  Presence,
  Switch,
  Tabs,
  Text,
  ThemeSelector,
  useReducedMotion,
  useTheme,
  useToast,
  type ThemeAppearance,
} from "@phouse/ui";
import Archive from "lucide-react-native/icons/archive";
import Copy from "lucide-react-native/icons/copy";
import Heart from "lucide-react-native/icons/heart";
import Pencil from "lucide-react-native/icons/pencil";
import { useState } from "react";
import { View } from "react-native";
import { Cluster, Page, Section } from "../components/Page";
import {
  AccordionDemo,
  CollapsibleDemo,
} from "../features/motion/CollapseGallery";
import { MotionComparison } from "../features/motion/MotionComparison";
import { useReducedMotionSetting } from "../features/motion/ReducedMotionContext";

type Overlay = "dialog" | "drawer" | "sheet";
type Tab = "plan" | "schedule" | "files";

const tabText: Record<Tab, string> = {
  plan: "Steel is complete through level 9.",
  schedule: "Four lifts today, and the last one is at 2:30 PM.",
  files: "3 files: site plan, lift schedule and safety log.",
};

const MotionAndCollapse = () => {
  const { motion, spacing } = useTheme();
  const reduced = useReducedMotion();
  const { setReducedMotion } = useReducedMotionSetting();
  const toast = useToast();
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [tab, setTab] = useState<Tab>("plan");
  const [appearance, setAppearance] = useState<ThemeAppearance>("system");
  const [isOn, setOn] = useState(true);
  const [picked, setPicked] = useState<readonly string[]>(["Harness"]);
  const [hasNote, setHasNote] = useState(true);
  const close = () => setOverlay(null);
  const gear = ["Harness", "Helmet", "Gloves"];
  const allPicked = picked.length === gear.length;
  return (
    <Page
      title="Motion & collapse"
      description="Every world moves in its own way. One switch turns all of it off."
    >
      <Section
        title="Reduced motion"
        description="Follows the device until you change it here. Everything then goes straight to its end state."
      >
        <Switch
          label="Reduce motion"
          description={
            reduced ? "Nothing moves now." : "Things move like the theme."
          }
          value={reduced}
          onValueChange={setReducedMotion}
          testID="reduced-motion"
        />
      </Section>

      <Section
        title="Accordion"
        description="Opens to any height. Content that grows later is never cut off."
      >
        <AccordionDemo />
      </Section>

      <Section
        title="Collapsible"
        description="The part under the accordion. Turn it around as often as you like."
      >
        <CollapsibleDemo />
      </Section>

      <Section
        title="Presence"
        description="Stays until its exit ends, then leaves the page."
      >
        <View style={{ gap: spacing.md, minHeight: 96 }}>
          <Button
            variant="outline"
            onPress={() => setHasNote(!hasNote)}
            style={{ alignSelf: "flex-start" }}
            testID="presence-toggle"
          >
            {hasNote ? "Remove the note" : "Bring it back"}
          </Button>
          <Presence
            visible={hasNote}
            from={{
              opacity: 0,
              scale: motion.scale.popover,
              translateY: motion.distance.slide,
            }}
            testID="presence-note"
          >
            <Text>The east gate closes at noon on Friday.</Text>
          </Presence>
        </View>
      </Section>

      <Section
        title="Sliding marks"
        description="The mark moves to the choice and takes its width."
      >
        <View style={{ gap: spacing.lg }}>
          <Tabs
            aria-label="Site record"
            items={[
              { value: "plan", label: "Plan" },
              { value: "schedule", label: "Lift schedule", count: 4 },
              { value: "files", label: "Files", count: 3 },
            ]}
            value={tab}
            onValueChange={setTab}
          />
          <Text tone="muted">{tabText[tab]}</Text>
          <ThemeSelector value={appearance} onValueChange={setAppearance} />
        </View>
      </Section>

      <Section
        title="Small controls"
        description="Knobs spring, marks pop and buttons give way."
      >
        <View style={{ gap: spacing.lg }}>
          <Switch
            label="Text the crew"
            value={isOn}
            onValueChange={setOn}
            testID="motion-switch"
          />
          <View style={{ gap: spacing.sm }}>
            <Checkbox
              label="All gear"
              checked={allPicked}
              indeterminate={picked.length > 0 && !allPicked}
              onCheckedChange={(checked) => setPicked(checked ? gear : [])}
              testID="motion-check-all"
            />
            {gear.map((name) => (
              <Checkbox
                key={name}
                label={name}
                checked={picked.includes(name)}
                onCheckedChange={(checked) =>
                  setPicked(
                    checked
                      ? [...picked, name]
                      : picked.filter((other) => other !== name),
                  )
                }
                testID={`motion-check-${name}`}
              />
            ))}
          </View>
          <Cluster>
            <Button testID="motion-press">Press and hold</Button>
            <Button variant="outline">Outline</Button>
            <IconButton icon={Heart} aria-label="Like" variant="outline" />
          </Cluster>
        </View>
      </Section>

      <Section
        title="Layers"
        description="Each one leaves the way it came. A second press on the way turns it around."
      >
        <Cluster>
          <Button
            variant="outline"
            onPress={() => setOverlay("dialog")}
            testID="motion-dialog"
          >
            Dialog
          </Button>
          <Button
            variant="outline"
            onPress={() => setOverlay("drawer")}
            testID="motion-drawer"
          >
            Drawer
          </Button>
          <Button
            variant="outline"
            onPress={() => setOverlay("sheet")}
            testID="motion-sheet"
          >
            Bottom sheet
          </Button>
          <ActionMenu
            label="Popover"
            actions={[
              { id: "edit", label: "Edit", icon: Pencil, onPress: () => {} },
              { id: "copy", label: "Copy", icon: Copy, onPress: () => {} },
              {
                id: "archive",
                label: "Archive",
                icon: Archive,
                onPress: () => {},
              },
            ]}
            testID="motion-popover"
          />
          <Button
            variant="outline"
            onPress={() =>
              toast.show({ tone: "success", title: "Delivery confirmed" })
            }
            testID="motion-toast"
          >
            Toast
          </Button>
        </Cluster>
      </Section>

      <Section
        stacked
        title="Ten ways to move"
        description="The top block uses the skin's spring and the lower one its enter curve. Choose a card to use that skin everywhere."
      >
        <MotionComparison />
      </Section>

      <Dialog
        visible={overlay === "dialog"}
        onClose={close}
        title="Move the lift?"
        description="The crew gets a text with the new time."
        size="sm"
        footer={<Button onPress={close}>Move it</Button>}
      >
        <Text>The new window is 1:00 PM to 3:30 PM.</Text>
      </Dialog>
      <Drawer
        visible={overlay === "drawer"}
        onClose={close}
        title="Lift plan, east pad"
        footer={<Button onPress={close}>Done</Button>}
      >
        <AccordionDemo />
      </Drawer>
      <BottomSheet
        visible={overlay === "sheet"}
        onClose={close}
        title="Lift plan, east pad"
        footer={<Button onPress={close}>Done</Button>}
      >
        <Text>
          Drag the handle a little and let go. The sheet springs back.
        </Text>
      </BottomSheet>
    </Page>
  );
};

export default MotionAndCollapse;

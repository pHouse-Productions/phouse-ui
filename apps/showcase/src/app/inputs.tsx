import {
  Checkbox,
  createThemedStyles,
  Input,
  Select,
  Switch,
  Text,
  TextArea,
  useResponsive,
} from "@phouse/ui";
import Mail from "lucide-react-native/icons/mail";
import Search from "lucide-react-native/icons/search";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Page, Section } from "../components/Page";
import { sites } from "../features/requests/request";

const priorities = [
  { value: "standard", label: "Standard", description: "Within five days" },
  { value: "urgent", label: "Urgent", description: "Within one day" },
  {
    value: "emergency",
    label: "Emergency",
    description: "Call the duty line instead",
    disabled: true,
  },
];

const InputsAndControls = () => {
  const styles = useStyles();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("yard@example.com");
  const [search, setSearch] = useState("conduit");
  const [code, setCode] = useState("HP-20");
  const [budget, setBudget] = useState("48,000");
  const [notes, setNotes] = useState("");
  const [site, setSite] = useState<string | null>("Mill Row Clinic");
  const [priority, setPriority] = useState<string | null>(null);
  const [alerts, setAlerts] = useState(true);
  const [digest, setDigest] = useState(false);
  const [photos, setPhotos] = useState(true);
  const [signoff, setSignoff] = useState(false);
  return (
    <Page
      title="Inputs & controls"
      description="Labelled fields with help, errors and clear focus. Text stays at 16px on phones so the page never zooms."
    >
      <Section
        title="Text fields"
        description="Labels stay visible. Errors replace help text and say how to fix the problem."
      >
        <Grid>
          <Input
            label="Site name"
            placeholder="Harbor Point Tower"
            helperText="Shown on every request."
            value={name}
            onChangeText={setName}
          />
          <Input
            label="Contact email"
            leftIcon={Mail}
            inputMode="email"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <Input
            label="Search materials"
            leftIcon={Search}
            clearable
            value={search}
            onChangeText={setSearch}
          />
          <Input
            label="Cost code"
            required
            value={code}
            onChangeText={setCode}
            error={
              /^[A-Z]{2}-\d{4}$/.test(code)
                ? undefined
                : "Use two letters and four digits, like HP-2040"
            }
          />
          <Input
            label="Budget"
            tabular
            inputMode="decimal"
            leftSlot={<Text tone="subtle">$</Text>}
            rightSlot={
              <Text variant="label" tone="subtle">
                USD
              </Text>
            }
            value={budget}
            onChangeText={setBudget}
          />
          <Input
            label="Contract number"
            disabled
            helperText="Set when the contract is signed."
            value="C-1180"
            onChangeText={() => undefined}
          />
        </Grid>
      </Section>

      <Section
        title="Text area"
        description="For notes longer than one line. This one grows with its text, up to 240px."
      >
        <TextArea
          label="Site notes"
          placeholder="Access, deliveries or safety details"
          helperText="Visible to everyone assigned to the site."
          value={notes}
          onChangeText={setNotes}
          rows={2}
          autoGrow
          maxAutoGrowHeight={240}
          testID="auto-grow-notes"
        />
      </Section>

      <Section
        title="Select"
        description="A popover beside the field on desktop. A bottom sheet on phones."
      >
        <Grid>
          <Select
            label="Site"
            options={sites}
            value={site}
            onValueChange={setSite}
            searchable
            searchPlaceholder="Search sites"
            testID="site-select"
          />
          <Select
            label="Response time"
            options={priorities}
            value={priority}
            onValueChange={setPriority}
            placeholder="Choose a response time"
          />
          <Select
            label="Crew"
            options={[]}
            value={null}
            onValueChange={() => undefined}
            error="Choose a site with an active crew"
          />
          <Select
            label="Region"
            options={[{ value: "east", label: "East" }]}
            value="east"
            onValueChange={() => undefined}
            helperText="Set by the site."
            disabled
          />
        </Grid>
      </Section>

      <Section
        title="Switches"
        description="Apply at once. The whole row is the target."
      >
        <View style={styles.rows}>
          <Switch
            label="Overdue alerts"
            description="Notify the approver one day after a missed date."
            value={alerts}
            onValueChange={setAlerts}
          />
          <Switch
            label="Weekly digest"
            description="A Monday summary of open requests."
            value={digest}
            onValueChange={setDigest}
          />
          <Switch
            label="Two-step approval"
            description="Required by your organization."
            value
            onValueChange={() => undefined}
            disabled
          />
        </View>
      </Section>

      <Section
        title="Checkboxes"
        description="Take effect when the form is submitted."
      >
        <View style={styles.rows}>
          <Checkbox
            label="Include site photos"
            description="Adds up to 12 images to the report."
            checked={photos}
            onCheckedChange={setPhotos}
          />
          <Checkbox
            label="Request supervisor sign-off"
            checked={signoff}
            onCheckedChange={setSignoff}
          />
          <Checkbox
            label="Attach insurance certificate"
            description="Already on file for this vendor."
            checked
            onCheckedChange={() => undefined}
            disabled
          />
        </View>
      </Section>
    </Page>
  );
};

const Grid = ({ children }: { children: ReactNode[] }) => {
  const styles = useStyles();
  const { isWide } = useResponsive();
  return (
    <View style={isWide ? styles.gridWide : styles.gridNarrow}>
      {children.map((child, index) => (
        <View key={index} style={isWide ? styles.cellWide : undefined}>
          {child}
        </View>
      ))}
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  gridWide: {
    columnGap: spacing.xl,
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 20,
  },
  gridNarrow: { gap: 20 },
  cellWide: { flexBasis: "40%", flexGrow: 1 },
  rows: { gap: spacing.md, maxWidth: 560 },
}));

export default InputsAndControls;

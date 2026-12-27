import { useAsyncCombobox } from "@phouse/app-kit";
import {
  Badge,
  Combobox,
  createThemedStyles,
  DateField,
  DateRangeFilter,
  RecordForm,
  ResponsiveGrid,
  ScreenHeader,
  SegmentedControl,
  Select,
  Text,
  TimeField,
  useToast,
  type DateRangeValue,
  type HeaderAction,
  type SelectOption,
} from "@phouse/ui";
import Archive from "lucide-react-native/icons/archive";
import Copy from "lucide-react-native/icons/copy";
import Pencil from "lucide-react-native/icons/pencil";
import Send from "lucide-react-native/icons/send";
import Share2 from "lucide-react-native/icons/share-2";
import Sparkles from "lucide-react-native/icons/sparkles";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useState } from "react";
import { View } from "react-native";
import { Page, Section } from "../../components/Page";
import { sites } from "../jobs/job";
import { today, VisitTimeSchema, visitTimeFields } from "./visit";
import { visitServer } from "./visitServer";

export const PickersGallery = () => (
  <Page
    title="Pickers & actions"
    description="Dates, times, people and page actions. Popovers on wide screens, bottom sheets on phones. None of them needs a native module."
  >
    <Section
      stacked
      title="ScreenHeader and ActionMenu"
      description="Change how many actions stay buttons. The rest move into More, with the risky one last. The assistant always stays out."
    >
      <HeaderExample />
    </Section>
    <Section
      title="Date and time fields"
      description="Dates stay plain calendar days, so no time zone can move them. Try the arrow keys, Page Up and Page Down in the calendar."
    >
      <DateExamples />
    </Section>
    <Section
      title="DateRangeFilter"
      description="Pick a quick range or two days. Either side can stay open. The arrows move by the length of the range."
    >
      <RangeExamples />
    </Section>
    <Section
      title="Dates in a RecordForm"
      description="The schema checks the values. Submit it empty to see the messages."
    >
      <FormExample />
    </Section>
    <Section
      title="Combobox and useAsyncCombobox"
      description="A one-letter search answers slowly. Type a second letter, and the late answer is dropped. A new name gets a Create row."
    >
      <CrewExamples />
    </Section>
  </Page>
);

const slotChoices = ["0", "1", "2", "4"] as const;

const HeaderExample = () => {
  const styles = useStyles();
  const toast = useToast();
  const [slots, setSlots] = useState<(typeof slotChoices)[number]>("2");
  const action = (
    id: string,
    label: string,
    icon: HeaderAction["icon"],
    more: Partial<HeaderAction> = {},
  ): HeaderAction => ({
    id,
    label,
    icon,
    onPress: () => toast.show({ title: label }),
    ...more,
  });
  return (
    <View style={styles.stack}>
      <SegmentedControl
        aria-label="Buttons before More"
        options={slotChoices.map((value) => ({ value, label: value }))}
        value={slots}
        onValueChange={setSlots}
        size="sm"
      />
      <View style={styles.frame} testID="header-example">
        <ScreenHeader
          level={2}
          title="Emergency lighting replacement, Harbor Point Tower north stair"
          subtitle="Quote Q-318, sent March 12"
          back={() => toast.show({ title: "Back" })}
          badges={<Badge tone="warning">Waiting</Badge>}
          maxSlots={Number(slots)}
          actions={[
            action("delete", "Delete quote", Trash2, { destructive: true }),
            action("archive", "Archive", Archive),
            action("send", "Send again", Send, { priority: 3 }),
            action("edit", "Edit", Pencil, { priority: 2 }),
            action("share", "Share", Share2, { priority: 1 }),
            action("copy", "Duplicate", Copy, { shortcut: "⌘D" }),
          ]}
          aiAction={{
            id: "ai",
            label: "Ask AI",
            icon: Sparkles,
            onPress: () => toast.show({ title: "Assistant" }),
          }}
        />
      </View>
    </View>
  );
};

const DateExamples = () => {
  const [due, setDue] = useState<string | null>("2026-03-20");
  const [start, setStart] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>("14:05");
  return (
    <ResponsiveGrid columns={{ sm: 1, md: 3 }} gap="lg" measure="container">
      <DateField
        label="Due date"
        value={due}
        onValueChange={setDue}
        today={today}
        clearable
        testID="due-date"
      />
      <DateField
        label="First visit"
        helperText="From today, up to 60 days out."
        value={start}
        onValueChange={setStart}
        today={today}
        min={today}
        max="2026-05-15"
        stepper
        testID="first-visit"
      />
      <TimeField
        label="Arrival time"
        value={time}
        onValueChange={setTime}
        clearable
        testID="arrival-time"
      />
    </ResponsiveGrid>
  );
};

const RangeExamples = () => {
  const [range, setRange] = useState<DateRangeValue>({
    start: "2026-03-10",
    end: today,
  });
  const [day, setDay] = useState<DateRangeValue>({ start: today, end: today });
  const [from, setFrom] = useState<DateRangeValue>({ start: today, end: null });
  const [week, setWeek] = useState<DateRangeValue>({ start: today, end: null });
  return (
    <ResponsiveGrid columns={{ sm: 1, md: 2 }} gap="lg" measure="container">
      <DateRangeFilter
        label="Range"
        value={range}
        onValueChange={setRange}
        today={today}
        clearable
        testID="range-filter"
      />
      <DateRangeFilter
        label="One day"
        mode="day"
        value={day}
        onValueChange={setDay}
        today={today}
        testID="day-filter"
      />
      <DateRangeFilter
        label="From a day on"
        mode="anchor"
        value={from}
        onValueChange={setFrom}
        today={today}
        testID="anchor-filter"
      />
      <DateRangeFilter
        label="By the week"
        helperText="The arrows move 7 days, whatever the range."
        value={week}
        onValueChange={setWeek}
        today={today}
        stepDays={7}
        testID="week-filter"
      />
    </ResponsiveGrid>
  );
};

const FormExample = () => {
  const styles = useStyles();
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <View style={styles.form} testID="visit-form">
      <RecordForm
        schema={VisitTimeSchema}
        fields={visitTimeFields}
        submitLabel="Book visit"
        onSubmit={(visit) => setSaved(JSON.stringify(visit))}
      />
      {saved && (
        <Text variant="label" tone="muted" role="status" testID="visit-saved">
          {`The form sent ${saved}`}
        </Text>
      )}
    </View>
  );
};

const siteOptions = sites.map((site) => ({ value: site, label: site }));
const savedCrew: readonly SelectOption[] = [
  { value: "crew-17", label: "Priya Raman" },
];

const CrewExamples = () => {
  const styles = useStyles();
  const [crew, setCrew] = useState<readonly string[]>(["crew-17"]);
  const [lead, setLead] = useState<string | null>(null);
  const [site, setSite] = useState<string | null>(null);
  const search = {
    queryKey: ["crew"],
    queryFn: visitServer.findCrew,
    searchDebounceMs: 150,
  };
  const crewSearch = useAsyncCombobox({
    ...search,
    multiple: true,
    value: crew,
    onValueChange: setCrew,
    selectedOptions: savedCrew,
    onCreate: visitServer.addCrew,
  });
  const leadSearch = useAsyncCombobox({
    ...search,
    value: lead,
    onValueChange: setLead,
  });
  return (
    <View style={styles.stack}>
      <Combobox
        {...crewSearch.comboboxProps}
        label="Crew"
        helperText="Several people, from the server. Picks stay while you search."
        searchPlaceholder="Search people"
        createLabel={(name) => `Create new “${name}”`}
        clearable
        testID="crew-combobox"
      />
      <ResponsiveGrid columns={{ sm: 1, md: 3 }} gap="lg" measure="container">
        <Combobox
          {...leadSearch.comboboxProps}
          label="Crew lead"
          placeholder="Choose a person"
          searchPlaceholder="Search people"
          clearable
          testID="lead-combobox"
        />
        <Combobox
          label="Site"
          options={siteOptions}
          value={site}
          onValueChange={setSite}
          placeholder="Choose a site"
          testID="site-combobox"
        />
        <Select
          label="Site, as a Select"
          options={siteOptions}
          value={site}
          onValueChange={setSite}
          placeholder="Choose a site"
        />
      </ResponsiveGrid>
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  stack: { gap: spacing.lg },
  form: { gap: spacing.md, maxWidth: 480 },
  frame: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    padding: spacing.lg,
  },
}));

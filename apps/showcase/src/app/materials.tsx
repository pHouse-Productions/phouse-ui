import {
  Badge,
  createThemedStyles,
  FilterBar,
  IconButton,
  RecordTable,
  ScreenHeader,
  SegmentedControl,
  useFilterBar,
  useTheme,
  useToast,
  type IconComponent,
} from "@phouse/ui";
import Download from "lucide-react-native/icons/download";
import Star from "lucide-react-native/icons/star";
import Trash2 from "lucide-react-native/icons/trash-2";
import Truck from "lucide-react-native/icons/truck";
import { forwardRef, useState } from "react";
import { View } from "react-native";
import { Page, Section } from "../components/Page";
import {
  materialColumns,
  materialFacets,
  materials,
  type Material,
} from "../features/materials/material";

/** The star of a starred material. */
const FilledStar: IconComponent = forwardRef((props, _ref) => (
  <Star {...props} fill={props.color} />
));
FilledStar.displayName = "FilledStar";

const FiltersAndCompactTables = () => (
  <Page
    title="Filters & compact tables"
    description="Ten filters that keep their words, narrow columns, and a table that follows its own width."
  >
    <Section
      stacked
      title="A long filter bar"
      description="Chips wrap on a wide screen. A phone keeps Status in view and puts the rest behind one labeled button. “Late only” is on or off."
    >
      <MaterialList />
    </Section>
    <Section
      stacked
      title="A table in a side pane"
      description="It changes to cards when the pane is narrow, whatever the window's width. It has no footer."
    >
      <PaneTable />
    </Section>
  </Page>
);

const MaterialList = () => {
  const styles = useStyles();
  const { colors } = useTheme();
  const toast = useToast();
  const filters = useFilterBar<Material>({ facets: materialFacets });
  const count = filters.filterRows(materials).length;
  const [starred, setStarred] = useState<readonly string[]>(["E-07"]);
  const report = (title: string) => (ids: string[]) =>
    toast.show({ tone: "success", title: `${title}: ${ids.join(", ")}` });
  return (
    <View style={styles.stack} testID="material-list">
      <ScreenHeader
        level={2}
        title="Materials for the east and west wings"
        titleNumberOfLines={2}
        subtitle={`${count} of ${materials.length} materials match`}
        announceSubtitle
        badges={
          <>
            <Badge tone="warning">2 late</Badge>
            <Badge tone="accent">Spring order</Badge>
          </>
        }
        badgesPosition="below"
        back={() => filters.clearAll()}
        backIcon="close"
        actions={[
          {
            id: "export",
            label: "Export",
            icon: Download,
            variant: "outline",
            onPress: () => toast.show({ title: "Exported" }),
          },
        ]}
      />
      <FilterBar
        filters={filters}
        searchPlaceholder="Search materials"
        trayLabel="Filters"
        resultCount={count}
      />
      <RecordTable
        aria-label="Materials"
        rows={materials}
        columns={materialColumns}
        getRowId={({ code }) => code}
        getRowLabel={({ name }) => `Open ${name}`}
        onRowPress={({ name }) => toast.show({ title: name })}
        filterState={filters}
        recordNoun="material"
        allowSortReset
        selectable
        rowActionsPlacement="inline"
        rowActions={({ code, name }) => {
          const isStarred = starred.includes(code);
          return (
            <IconButton
              icon={isStarred ? FilledStar : Star}
              size="sm"
              aria-label={`Star ${name}`}
              title={isStarred ? "Remove the star" : "Add a star"}
              pressed={isStarred}
              stopPropagation
              // The filled star is enough. A filled button would crowd a card's status.
              styles={
                isStarred
                  ? {
                      root: { backgroundColor: "transparent" },
                      icon: { color: colors.accentText },
                    }
                  : undefined
              }
              onPress={() =>
                setStarred(
                  isStarred
                    ? starred.filter((other) => other !== code)
                    : [...starred, code],
                )
              }
            />
          );
        }}
        bulkActions={[
          {
            id: "order",
            label: "Order now",
            icon: Truck,
            tone: "accent",
            onPress: report("Ordered"),
          },
          { id: "export", label: "Export", onPress: report("Exported") },
          {
            id: "remove",
            label: "Remove",
            icon: Trash2,
            tone: "danger",
            onPress: report("Removed"),
          },
        ]}
      />
    </View>
  );
};

const PaneTable = () => {
  const styles = useStyles();
  const [pane, setPane] = useState<"narrow" | "wide">("narrow");
  return (
    <View style={styles.stack} testID="pane-table">
      <View style={styles.start}>
        <SegmentedControl
          aria-label="Pane width"
          options={[
            { value: "narrow", label: "Narrow pane" },
            { value: "wide", label: "Full width" },
          ]}
          value={pane}
          onValueChange={setPane}
        />
      </View>
      <View style={pane === "narrow" && styles.narrowPane}>
        <RecordTable
          aria-label="Materials in a pane"
          rows={materials.slice(0, 4)}
          columns={materialColumns}
          getRowId={({ code }) => code}
          searchable={false}
          responsiveBy="container"
          recordNoun="material"
          hideFooter
        />
      </View>
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  stack: { gap: spacing.lg },
  start: { alignItems: "flex-start" },
  narrowPane: { maxWidth: 420 },
}));

export default FiltersAndCompactTables;

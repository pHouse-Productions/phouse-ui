import { createThemedStyles, Tabs } from "@phouse/ui";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { PickersGallery } from "../features/visits/PickersGallery";
import { VisitsScreen } from "../features/visits/VisitsScreen";

const views = [
  { value: "screen", label: "Server Sync" },
  { value: "pickers", label: "Pickers & actions" },
] as const;

const AppKitAndPickers = () => {
  const styles = useStyles();
  const router = useRouter();
  const [view, setView] = useState<(typeof views)[number]["value"]>("screen");
  return (
    <View style={styles.root}>
      <Tabs
        aria-label="App Kit examples"
        items={views}
        value={view}
        onValueChange={setView}
        style={styles.tabs}
      />
      {view === "screen" ? (
        <VisitsScreen onBack={() => router.navigate("/")} />
      ) : (
        <PickersGallery />
      )}
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  root: { flex: 1, minHeight: 0 },
  tabs: { paddingHorizontal: spacing.lg },
}));

export default AppKitAndPickers;

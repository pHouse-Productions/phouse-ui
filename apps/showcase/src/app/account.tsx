import { createThemedStyles, Tabs } from "@phouse/ui";
import { useState } from "react";
import { View } from "react-native";
import { FilesGallery } from "../features/account/FilesGallery";
import { LoadingGallery } from "../features/account/LoadingGallery";
import { SettingsGallery } from "../features/account/SettingsGallery";
import { SignInGallery } from "../features/account/SignInGallery";

const views = [
  { value: "signIn", label: "Sign-in" },
  { value: "files", label: "Files" },
  { value: "loading", label: "Loading" },
  { value: "settings", label: "Settings" },
] as const;
type ViewName = (typeof views)[number]["value"];

const galleries = {
  signIn: SignInGallery,
  files: FilesGallery,
  loading: LoadingGallery,
  settings: SettingsGallery,
} as const satisfies Record<ViewName, () => React.ReactNode>;

const AuthFilesAndMcp = () => {
  const styles = useStyles();
  const [view, setView] = useState<ViewName>("signIn");
  const Gallery = galleries[view];
  return (
    <View style={styles.root}>
      <Tabs
        aria-label="Auth, files and MCP examples"
        items={views}
        value={view}
        onValueChange={setView}
        style={styles.tabs}
      />
      <Gallery />
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  root: { flex: 1, minHeight: 0 },
  tabs: { paddingHorizontal: spacing.lg },
}));

export default AuthFilesAndMcp;

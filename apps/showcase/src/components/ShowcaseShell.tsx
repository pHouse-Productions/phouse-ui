import {
  AppShell,
  createThemedStyles,
  findSideMenuItem,
  SideMenuBrand,
  Text,
  useResponsive,
  useSideMenu,
  useTheme,
} from "@phouse/ui";
import { usePathname, useRouter } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import { app } from "../config/app";
import { buildStamp } from "../config/buildStamp";
import { navigation } from "../config/navigation";
import { BrandMark } from "./BrandMark";
import { ThemeSwatch } from "./ThemeSwatch";
import { ThemeSwitcher } from "./ThemeSwitcher";

export const ShowcaseShell = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { isDesktop } = useResponsive();
  const active = findSideMenuItem(navigation, pathname);
  return (
    <AppShell
      brand={
        <SideMenuBrand
          mark={<BrandMark />}
          name={app.name}
          subtitle="Component showcase"
        />
      }
      sections={navigation}
      activeId={active?.id}
      onSelectItem={({ id }) => router.navigate(id)}
      footer={<ActiveTheme />}
      collapsible
      // Phones have no room for a view name beside the theme switcher. The page
      // heading right below says it.
      title={isDesktop ? (active?.label ?? app.name) : app.name}
      actions={<ThemeSwitcher />}
    >
      {children}
    </AppShell>
  );
};

const ActiveTheme = () => {
  const styles = useStyles();
  const { theme } = useTheme();
  const { collapsed } = useSideMenu();
  return (
    <View style={styles.theme}>
      <ThemeSwatch theme={theme} />
      {!collapsed && (
        <View style={styles.themeText}>
          <Text variant="label" numberOfLines={1}>
            {theme.label}
          </Text>
          <Text variant="caption" tone="subtle" numberOfLines={1}>
            Active theme
          </Text>
          <Text
            variant="caption"
            tone="subtle"
            tabular
            numberOfLines={2}
            testID="build-stamp"
          >
            {buildStamp}
          </Text>
        </View>
      )}
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  theme: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  themeText: { flex: 1, minWidth: 0 },
}));

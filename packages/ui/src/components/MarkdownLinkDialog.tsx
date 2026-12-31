import { Linking, Platform, View } from "react-native";
import { getBrowserWindow, webStyle } from "../platform/web";
import { createThemedStyles } from "../theme/ThemeProvider";
import { ConfirmDialog } from "./ConfirmDialog";
import { getLinkHost, isMailLink, revealHidden } from "./markdownLink";
import { Text } from "./Text";

const openLink = (href: string) => {
  const browser = getBrowserWindow();
  if (browser) {
    // An email address opens a mail app, which would leave an empty tab.
    if (isMailLink(href)) browser.open(href, "_self");
    else browser.open(href, "_blank", "noopener,noreferrer");
  }
  // A phone without a mail app says no. There is nothing else to try.
  else if (Platform.OS !== "web") void Linking.openURL(href).catch(() => {});
};

/** Shows where a link really goes, and opens it only after a yes. */
export const MarkdownLinkDialog = ({
  href,
  visible,
  onClose,
}: {
  href: string;
  visible: boolean;
  onClose: () => void;
}) => {
  const styles = useStyles();
  return (
    <ConfirmDialog
      visible={visible}
      onClose={onClose}
      // Runs inside the click itself, or a browser blocks the new tab.
      onConfirm={() => openLink(href)}
      title="Open external link?"
      description="You're leaving this app. Only open links you trust."
      confirmLabel="Open link"
    >
      <View style={styles.destination}>
        <Text
          variant="section"
          tone="accent"
          selectable
          style={styles.breakAnywhere}
          testID="markdown-link-host"
        >
          {getLinkHost(href)}
        </Text>
        <Text
          variant="mono"
          selectable
          style={styles.breakAnywhere}
          testID="markdown-link-url"
        >
          {revealHidden(href)}
        </Text>
      </View>
    </ConfirmDialog>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  destination: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: borders.width,
    gap: spacing.xs,
    padding: spacing.md,
  },
  // An address reads from left to right in any language.
  breakAnywhere: {
    writingDirection: "ltr",
    ...webStyle({ overflowWrap: "anywhere" }),
  },
}));

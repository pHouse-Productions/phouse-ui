import KeyRound from "lucide-react-native/icons/key-round";
import Pencil from "lucide-react-native/icons/pencil";
import Plus from "lucide-react-native/icons/plus";
import { useState } from "react";
import { View } from "react-native";
import { useAsyncAction } from "../hooks/useAsyncAction";
import { usePasskeyAction } from "../hooks/usePasskeyAction";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { ConfirmDialog } from "./ConfirmDialog";
import { EmptyState } from "./EmptyState";
import { IconButton } from "./IconButton";
import type { PasskeyAction } from "./passkeyModel";
import { RenamePasskeyDialog } from "./RenamePasskeyDialog";
import { SettingsGroup } from "./SettingsGroup";
import { SettingsRow } from "./SettingsRow";

export type Passkey = {
  id: string;
  /** The device or name, such as "Work laptop". */
  name: string;
  /** Ready to read, such as "Mar 3, 2026". */
  createdLabel?: string;
  lastUsedLabel?: string;
};

export type PasskeyListProps = SlotProps<"PasskeyList"> & {
  passkeys: readonly Passkey[];
  /**
   * Opens the prompt for a new passkey. Resolve to `{ status: "cancelled" }` or
   * `{ status: "unsupported" }` for a calm note instead of an error.
   */
  onAdd?: PasskeyAction;
  /** Runs after a person confirms. A rejected promise keeps the dialog open. */
  onRemove?: (passkey: Passkey) => void | Promise<void>;
  /**
   * Saves a new name, already trimmed. Adds a rename button to each passkey. A rejected
   * promise keeps the dialog open with its message.
   */
  onRename?: (id: string, nextName: string) => void | Promise<void>;
  title?: string;
  description?: string;
  /** Why the list did not load. */
  error?: string;
  onRetry?: () => void;
};

const describeDates = ({ createdLabel, lastUsedLabel }: Passkey) =>
  [
    createdLabel && `Added ${createdLabel}`,
    lastUsedLabel && `Last used ${lastUsedLabel}`,
  ]
    .filter(Boolean)
    .join(" · ");

/** The passkeys of one account, with a way to add and remove them. */
export const PasskeyList = ({
  passkeys,
  onAdd,
  onRemove,
  onRename,
  title = "Passkeys",
  description = "Sign in with your fingerprint, face or screen lock.",
  error,
  onRetry,
  styles: slotStyles,
  style,
}: PasskeyListProps) => {
  const { spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("PasskeyList", slotStyles);
  const adding = useAsyncAction();
  const passkey = usePasskeyAction(
    adding,
    "The passkey was not added. Try again.",
  );
  // Stays set while the dialog fades out.
  const [removing, setRemoving] = useState<Passkey | null>(null);
  const [isConfirming, setConfirming] = useState(false);
  const [renaming, setRenaming] = useState<Passkey | null>(null);
  const [isRenaming, setRenamingOpen] = useState(false);

  const addButton = onAdd && (
    <Button
      variant="outline"
      size="sm"
      leftIcon={Plus}
      onPress={() => void passkey.prompt(onAdd)}
      loading={adding.isPending}
      testID="passkey-add"
    >
      Add a passkey
    </Button>
  );
  return (
    <View style={slot("root", styles.root, style)} testID="passkey-list">
      <SettingsGroup title={title} description={description}>
        {passkeys.length === 0 && !error && (
          <EmptyState
            icon={KeyRound}
            title="No passkeys yet"
            description="Add one to sign in without waiting for a code."
            action={addButton}
          />
        )}
        {passkeys.map((item) => (
          <SettingsRow
            key={item.id}
            icon={KeyRound}
            label={item.name}
            description={describeDates(item) || undefined}
            accessory={
              (onRename || onRemove) && (
                <View style={styles.rowActions}>
                  {onRename && (
                    <IconButton
                      icon={Pencil}
                      size="sm"
                      aria-label={`Rename ${item.name}`}
                      onPress={() => {
                        setRenaming(item);
                        setRenamingOpen(true);
                      }}
                      testID={`passkey-rename-${item.id}`}
                    />
                  )}
                  {onRemove && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Remove ${item.name}`}
                      onPress={() => {
                        setRemoving(item);
                        setConfirming(true);
                      }}
                      testID={`passkey-remove-${item.id}`}
                    >
                      Remove
                    </Button>
                  )}
                </View>
              )
            }
          />
        ))}
        {error && (
          <Banner
            tone="danger"
            title={error}
            action={
              onRetry && (
                <Button size="sm" variant="outline" onPress={() => onRetry()}>
                  Try again
                </Button>
              )
            }
          />
        )}
      </SettingsGroup>
      <Collapsible
        open={passkey.notice !== null}
        gap={spacing.md}
        unmountOnCollapse
      >
        {passkey.notice && (
          <Banner
            tone="info"
            title={passkey.notice.title}
            onDismiss={passkey.clearNotice}
          >
            {passkey.notice.message}
          </Banner>
        )}
      </Collapsible>
      <Collapsible
        open={Boolean(adding.error)}
        gap={spacing.md}
        unmountOnCollapse
      >
        {adding.error && <Banner tone="danger" title={adding.error} />}
      </Collapsible>
      {(passkeys.length > 0 || error) && addButton}
      <ConfirmDialog
        visible={isConfirming}
        onClose={() => setConfirming(false)}
        onConfirm={async () => {
          if (removing) await onRemove?.(removing);
        }}
        variant="destructive"
        title={`Remove ${removing?.name ?? "this passkey"}?`}
        description="That device can no longer sign in with it. You can add it again later."
        confirmLabel="Remove passkey"
      />
      {onRename && (
        <RenamePasskeyDialog
          visible={isRenaming}
          currentName={renaming?.name ?? ""}
          onClose={() => setRenamingOpen(false)}
          onSave={async (name) => {
            if (renaming) await onRename(renaming.id, name);
          }}
        />
      )}
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  root: { alignSelf: "stretch", gap: spacing.md },
  rowActions: { alignItems: "center", flexDirection: "row" },
}));

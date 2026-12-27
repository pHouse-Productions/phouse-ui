import { useState } from "react";
import { useAsyncAction } from "../hooks/useAsyncAction";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { Input } from "./Input";

/** Asks for another name, and stays open with a message when saving fails. */
export const RenamePasskeyDialog = ({
  visible,
  currentName,
  onClose,
  onSave,
}: {
  visible: boolean;
  currentName: string;
  onClose: () => void;
  onSave: (name: string) => void | Promise<void>;
}) => {
  const saving = useAsyncAction();
  const [name, setName] = useState(currentName);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    // Every opening starts from the saved name.
    if (visible) {
      setName(currentName);
      saving.clearError();
    }
  }
  const nextName = name.trim();
  const save = async () => {
    if (nextName === "") return;
    if (nextName === currentName) return onClose();
    const saved = await saving.run(
      () => onSave(nextName),
      "The name was not saved. Try again.",
    );
    if (saved.ok) onClose();
  };
  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      title="Rename passkey"
      size="sm"
      busy={saving.isPending}
      dismissKeyboardOnOpen={false}
      footer={
        <>
          <Button
            variant="outline"
            onPress={() => onClose()}
            disabled={saving.isPending}
          >
            Cancel
          </Button>
          <Button
            onPress={() => void save()}
            loading={saving.isPending}
            disabled={nextName === ""}
            testID="passkey-rename-save"
          >
            Save name
          </Button>
        </>
      }
    >
      <Input
        label="Name"
        value={name}
        onChangeText={(next) => {
          setName(next);
          saving.clearError();
        }}
        error={saving.error ?? undefined}
        disabled={saving.isPending}
        autoFocus
        autoCorrect={false}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={() => void save()}
        testID="passkey-rename-name"
      />
    </Dialog>
  );
};

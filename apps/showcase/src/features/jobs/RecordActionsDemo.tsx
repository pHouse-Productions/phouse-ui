import {
  createThemedStyles,
  Input,
  RecordShell,
  Switch,
  useToast,
  type RecordAction,
} from "@phouse/ui";
import Ban from "lucide-react-native/icons/ban";
import Check from "lucide-react-native/icons/check";
import Clock from "lucide-react-native/icons/clock";
import Copy from "lucide-react-native/icons/copy";
import FileText from "lucide-react-native/icons/file-text";
import Send from "lucide-react-native/icons/send";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useState } from "react";
import { View } from "react-native";
import { pause } from "../../lib/pause";

const savedNote = "Use the west gate after 6 pm.";

/** One record with an action in every slot. Edit the note to see the save bar. */
export const RecordActionsDemo = () => {
  const styles = useStyles();
  const toast = useToast();
  const [saved, setSaved] = useState(savedNote);
  const [note, setNote] = useState(saved);
  const [saving, setSaving] = useState<"save" | "send" | null>(null);
  const [isBilled, setBilled] = useState(true);
  const dirty = note !== saved;
  const save = async (kind: "save" | "send") => {
    setSaving(kind);
    await pause(700);
    setSaved(note);
    setSaving(null);
    if (kind === "send") toast.show({ title: "Note sent (demo only)" });
  };
  const say = (title: string) => () => {
    toast.show({ title });
  };

  const actions: RecordAction[] = [
    {
      id: "finish",
      slot: "footer",
      tone: "primary",
      label: "Mark done",
      icon: Check,
      description: "The visit ended at 4:30 pm.",
      run: async () => {
        await pause(900);
        toast.show({ tone: "success", title: "Job done" });
      },
    },
    {
      id: "hours",
      slot: "footer",
      label: "Log hours",
      icon: Clock,
      run: say("Hours opened"),
    },
    {
      id: "duplicate",
      slot: "bar",
      label: "Duplicate",
      icon: Copy,
      keepsEdits: true,
      run: say("Copy opened. Your edits are still here."),
    },
    {
      id: "invoice",
      slot: "bar",
      label: "View invoice",
      icon: FileText,
      unavailable: isBilled ? undefined : "This job is not billed yet.",
      run: () => {
        setNote(saved);
        toast.show({ title: "Invoice opened" });
      },
    },
    {
      id: "cancel",
      slot: "menu",
      label: "Cancel job",
      icon: Ban,
      description: "Tells the crew and frees the time.",
      run: () => {
        setNote(saved);
        toast.show({ title: "Job cancelled (demo only)" });
      },
    },
    {
      id: "delete",
      slot: "menu",
      tone: "danger",
      label: "Delete job",
      icon: Trash2,
      unavailable: isBilled ? "A billed job cannot be deleted." : undefined,
      run: say("Job deleted (demo only)"),
    },
  ];

  return (
    <View style={styles.frame} testID="record-actions-demo">
      <RecordShell
        title="Dock seal replacement"
        subtitle="J-2051 at Harbor Point"
        status={{ label: "Visit ended", tone: "warning" }}
        metadata={[
          { label: "Crew", value: "Mechanical A" },
          { label: "Quote", value: "$4,200" },
        ]}
        actions={actions}
        dirty={dirty}
        busy={saving !== null}
        summary="Total $4,200"
        dirtyMessage="Your note is not saved yet."
        save={{
          blocked: note.trim() ? undefined : "Write a note first.",
          summary: "Total $4,200, 1 change",
          onDiscard: () => setNote(saved),
          onSave: () => void save("save"),
          secondarySave: {
            label: "Save and send",
            icon: Send,
            busy: saving === "send",
            blocked: note.trim() ? undefined : "Write a note first.",
            onPress: () => void save("send"),
          },
        }}
      >
        <Input label="Note for the crew" value={note} onChangeText={setNote} />
        <Switch
          label="Already billed"
          value={isBilled}
          onValueChange={setBilled}
        />
      </RecordShell>
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii }) => ({
  frame: {
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    height: 520,
    maxWidth: 820,
    overflow: "hidden",
  },
}));

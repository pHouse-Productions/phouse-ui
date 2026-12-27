import { useOperationForm } from "@phouse/app-kit";
import {
  Button,
  createThemedStyles,
  Drawer,
  FileField,
  RecordForm,
  Text,
  useToast,
  type PickedFile,
  type RecordFormField,
} from "@phouse/ui";
import { useNavigation, usePreventRemove } from "expo-router";
import FilePlus from "lucide-react-native/icons/file-plus";
import { useState } from "react";
import { Platform, View } from "react-native";
import { Page, Section } from "../../components/Page";
import { formatCurrency } from "../../lib/format";
import {
  QuoteSchema,
  quoteServer,
  type Quote,
  type QuoteFile,
} from "./quoteServer";

const quoteFields: RecordFormField<keyof Quote>[] = [
  { name: "number", label: "Quote number", type: "text", placeholder: "Q-318" },
  { name: "vendor", label: "Vendor", type: "text" },
  { name: "amount", label: "Amount", type: "number", prefix: "$" },
];

/** A phone needs a picker module. This demo pretends someone picked a file. */
const pickOnPhone =
  Platform.OS === "web"
    ? undefined
    : async (): Promise<PickedFile[]> => [
        {
          name: "quote-318.pdf",
          size: 248_000,
          mimeType: "application/pdf",
          uri: "file:///demo/quote-318.pdf",
        },
      ];

const fileRules = {
  upload: quoteServer.upload,
  read: quoteServer.read,
  onPickFiles: pickOnPhone,
  accept: ".pdf,image/*",
};

export const FilesGallery = () => (
  <Page
    title="Files & safe forms"
    description="Files upload as soon as they land, and an AI can read them. Forms wait for them, and nobody loses work by closing a panel."
  >
    <Section
      title="FileField"
      description="Drop files or press the box. Reading fails once per file on purpose. The file stays, and only the reading runs again."
    >
      <Attachments />
    </Section>
    <Section
      title="useOperationForm in a dirty Drawer"
      description="Saving waits for the file. Close the drawer or press the browser's Back button with something typed, and it asks first. The number Q-100 is already taken."
    >
      <QuoteDrawer />
    </Section>
  </Page>
);

const Attachments = () => {
  const styles = useStyles();
  const [files, setFiles] = useState<readonly QuoteFile[]>([]);
  const [isBusy, setBusy] = useState(false);
  return (
    <View style={styles.narrow}>
      <FileField
        {...fileRules}
        label="Attachments"
        description="PDF or photo, up to 3 files"
        multiple
        maxFiles={3}
        value={files}
        onValueChange={setFiles}
        onBusy={setBusy}
        testID="attachments"
      />
      <View style={styles.start}>
        <Button disabled={isBusy} variant="outline" testID="attachments-send">
          {isBusy ? "Waiting for files" : "Send files"}
        </Button>
      </View>
    </View>
  );
};

const QuoteDrawer = () => {
  const styles = useStyles();
  const toast = useToast();
  const navigation = useNavigation();
  const [isOpen, setOpen] = useState(false);
  const [files, setFiles] = useState<readonly QuoteFile[]>([]);
  const quote = useOperationForm({
    schema: QuoteSchema,
    fields: quoteFields,
    mutationFn: quoteServer.save,
    isExtraDirty: files.length > 0,
    guard: { navigation, usePreventRemove },
    onSuccess: ({ number }) => {
      close();
      toast.show({ tone: "success", title: `Quote ${number} saved` });
    },
  });
  const close = () => {
    setOpen(false);
    setFiles([]);
    quote.reset();
  };
  const reading = files[0]?.read;
  return (
    <View style={styles.start}>
      <Button
        leftIcon={FilePlus}
        onPress={() => setOpen(true)}
        testID="open-quote"
      >
        New quote
      </Button>
      <Drawer
        visible={isOpen}
        onClose={close}
        title="New quote"
        description="Add the vendor's file, then check the numbers."
        dirty={quote.isDirty}
        dirtyMessage="The quote and its file are not saved yet."
      >
        <RecordForm {...quote.formProps} submitLabel="Save quote">
          <FileField
            {...fileRules}
            label="Vendor's quote"
            description="One PDF or photo"
            value={files}
            onValueChange={setFiles}
            onBusy={quote.onBusy}
            disabled={quote.form.isSubmitting}
            testID="quote-file"
          />
          {reading && (
            <View style={styles.reading}>
              <Text variant="label" style={styles.readingText}>
                {`Found ${formatCurrency(reading.amount)} from ${reading.vendor}`}
              </Text>
              <Button
                size="sm"
                variant="outline"
                onPress={() => {
                  quote.form.setValue("vendor", reading.vendor);
                  quote.form.setValue("amount", String(reading.amount));
                }}
                testID="use-reading"
              >
                Use these
              </Button>
            </View>
          )}
        </RecordForm>
      </Drawer>
      {quote.guard.dialog}
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  narrow: { gap: spacing.lg, maxWidth: 560 },
  start: { alignItems: "flex-start" },
  reading: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: borders.width,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingBottom: spacing.md,
  },
  readingText: { flexShrink: 1 },
}));

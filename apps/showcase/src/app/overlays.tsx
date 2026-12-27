import {
  Banner,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  createThemedStyles,
  Dialog,
  DoubleConfirmDialog,
  Drawer,
  EmptyState,
  Input,
  Text,
  useTheme,
  useToast,
  type FeedbackTone,
} from "@phouse/ui";
import FolderOpen from "lucide-react-native/icons/folder-open";
import { useRef, useState } from "react";
import { View, type ScrollViewInstance } from "react-native";
import { DetailList } from "../components/DetailList";
import { Cluster, Page, Section } from "../components/Page";

type Overlay =
  | "dialog"
  | "dialogDock"
  | "confirm"
  | "refused"
  | "hitl"
  | "drawer"
  | "wideDrawer"
  | "sheet";

const toasts: Record<
  FeedbackTone,
  { button: string; title: string; description?: string }
> = {
  info: {
    button: "Info",
    title: "Inspection moved to 2:00 PM",
    description: "Everyone on the site list can see the new time.",
  },
  success: { button: "Success", title: "Delivery confirmed" },
  warning: {
    button: "Warning",
    title: "Quote expires tomorrow",
    description: "Approve it or ask the vendor for more time.",
  },
  danger: {
    button: "Danger",
    title: "Upload did not finish",
    description: "Check your connection, then send the file again.",
  },
};

const liftDetails = [
  { label: "Window", value: "7:00 AM to 11:30 AM" },
  { label: "Radius", value: "42 ft", tabular: true },
  { label: "Load", value: "8,400 lb", tabular: true },
  { label: "Wind limit", value: "25 mph", tabular: true },
];

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const OverlaysAndFeedback = () => {
  const styles = useStyles();
  const toast = useToast();
  const { spacing } = useTheme();
  const [open, setOpen] = useState<Overlay | null>(null);
  const [dockedOpen, setDockedOpen] = useState(true);
  const [siteName, setSiteName] = useState("Mill Row Clinic");
  const [bannerVisible, setBannerVisible] = useState(true);
  const [dockNotice, setDockNotice] = useState(true);
  const [dockComposerOpen, setDockComposerOpen] = useState(false);
  const [dockNote, setDockNote] = useState("");
  const [dockScrollEnabled, setDockScrollEnabled] = useState(true);
  const dockScrollRef = useRef<ScrollViewInstance>(null);
  const close = () => setOpen(null);
  return (
    <Page
      title="Overlays & feedback"
      description="Escape and the backdrop close the top layer. Focus returns to the control that opened it."
    >
      <Section
        title="Dialogs"
        description="For one short task or a decision that blocks the next step."
      >
        <Cluster>
          <Button
            variant="outline"
            onPress={() => setOpen("dialog")}
            testID="open-dialog"
          >
            Rename site
          </Button>
          <Button
            variant="outline"
            onPress={() => {
              setDockNotice(true);
              setDockComposerOpen(false);
              setOpen("dialogDock");
            }}
            testID="open-dialog-dock"
          >
            Dialog with dock & notices
          </Button>
          <Button
            variant="outline"
            onPress={() => setOpen("confirm")}
            testID="open-confirm"
          >
            Send for approval
          </Button>
          <Button
            variant="outline"
            tone="danger"
            onPress={() => setOpen("refused")}
            testID="open-refused"
          >
            Delete site
          </Button>
        </Cluster>
      </Section>

      <Section
        title="Double confirm"
        description="For deletes, payments and external sends. The red button stays locked until a person confirms they understand."
      >
        <Button
          variant="danger"
          onPress={() => setOpen("hitl")}
          testID="open-hitl"
        >
          Send payment
        </Button>
      </Section>

      <Section
        title="Panels"
        description="The drawer becomes a bottom sheet below 768px. Drag the handle down to close a sheet."
      >
        <Cluster>
          <Button
            variant="outline"
            onPress={() => setOpen("drawer")}
            testID="open-drawer"
          >
            Open drawer
          </Button>
          <Button
            variant="outline"
            onPress={() => setOpen("wideDrawer")}
            testID="open-wide-drawer"
          >
            Open 560px drawer
          </Button>
          <Button variant="ghost" onPress={() => setDockedOpen((v) => !v)}>
            {dockedOpen ? "Hide docked" : "Show docked"}
          </Button>
          <Button
            variant="outline"
            onPress={() => setOpen("sheet")}
            testID="open-sheet"
          >
            Open bottom sheet
          </Button>
        </Cluster>
        <View style={styles.dockedFrame}>
          <View style={styles.dockedMain}>
            <Text variant="label" tone="muted">
              Side-by-side workspace
            </Text>
            <Text variant="caption" tone="subtle">
              Non-modal docked drawer on desktop; bottom sheet on phones.
            </Text>
          </View>
          <Drawer
            visible={dockedOpen}
            docked
            width={360}
            expandable
            onClose={() => setDockedOpen(false)}
            title="Docked inspector"
            description="360px side panel"
          >
            <DetailList details={liftDetails} />
          </Drawer>
        </View>
      </Section>

      <Section
        title="Toasts"
        description="Three show at once and the rest wait. Hover to keep one on screen."
      >
        <Cluster>
          {(Object.keys(toasts) as FeedbackTone[]).map((tone) => {
            const { button, title, description } = toasts[tone];
            return (
              <Button
                key={tone}
                variant="outline"
                onPress={() => toast.show({ tone, title, description })}
                testID={`show-toast-${tone}`}
              >
                {button}
              </Button>
            );
          })}
          <Button variant="ghost" onPress={toast.clear}>
            Clear all
          </Button>
        </Cluster>
      </Section>

      <Section
        title="Banners"
        description="Stay beside the content they explain until the situation changes."
      >
        <View style={{ gap: spacing.md }}>
          {bannerVisible && (
            <Banner
              title="The east gate closes at noon on Friday"
              onDismiss={() => setBannerVisible(false)}
            >
              Schedule deliveries before 11:30 AM.
            </Banner>
          )}
          <Banner tone="success" title="All inspections passed">
            Level 3 can be handed over.
          </Banner>
          <Banner
            tone="warning"
            title="Two quotes expire this week"
            action={
              <Button size="sm" variant="outline">
                Review quotes
              </Button>
            }
          >
            Prices may change after the expiry date.
          </Banner>
          <Banner tone="danger" title="The last sync failed">
            Changes made after 9:40 AM are only on this device.
          </Banner>
        </View>
      </Section>

      <Section
        title="Empty state"
        description="Says what belongs here and offers the first step."
      >
        <Card>
          <EmptyState
            icon={FolderOpen}
            title="No drawings yet"
            description="Upload the first set and the crew can open it on site."
            action={<Button variant="outline">Upload drawings</Button>}
          />
        </Card>
      </Section>

      <Dialog
        visible={open === "dialog"}
        onClose={close}
        title="Rename site"
        description="The new name appears on open and future requests."
        size="sm"
        footer={
          <>
            <Button variant="outline" onPress={close}>
              Cancel
            </Button>
            <Button
              onPress={() => {
                close();
                toast.show({ tone: "success", title: "Site renamed" });
              }}
            >
              Save name
            </Button>
          </>
        }
      >
        <Input label="Site name" value={siteName} onChangeText={setSiteName} />
      </Dialog>

      <Dialog
        visible={open === "dialogDock"}
        onClose={close}
        title="Scope review"
        description="Dismissible notice tray, swappable footerDock, scroll lock, and dirty guard."
        dirty={dockNote.trim().length > 0}
        scrollRef={dockScrollRef}
        scrollEnabled={dockScrollEnabled}
        noticeTray={
          dockNotice ? (
            <View style={styles.dockNoticeRow}>
              <Text variant="caption" style={styles.dockNoticeText}>
                2 checklist items still need field photos.
              </Text>
              <Button
                size="sm"
                variant="ghost"
                onPress={() => setDockNotice(false)}
              >
                Dismiss
              </Button>
            </View>
          ) : undefined
        }
        footerDock={
          dockComposerOpen ? (
            <View style={styles.dockComposer}>
              <Input
                aria-label="Review note"
                placeholder="Add a note for the crew…"
                value={dockNote}
                onChangeText={setDockNote}
                style={styles.dockInput}
              />
              <Button
                size="sm"
                variant="outline"
                onPress={() => setDockComposerOpen(false)}
              >
                Done
              </Button>
            </View>
          ) : undefined
        }
        footer={
          <>
            <Button
              variant="ghost"
              onPress={() => setDockScrollEnabled((enabled) => !enabled)}
            >
              {dockScrollEnabled ? "Lock scroll" : "Unlock scroll"}
            </Button>
            <Button variant="outline" onPress={() => setDockComposerOpen(true)}>
              Add note
            </Button>
            <Button onPress={close}>Close</Button>
          </>
        }
      >
        <View style={{ gap: spacing.md }}>
          <DetailList details={liftDetails} />
          {dockNote.trim().length > 0 && (
            <Text variant="caption" tone="muted">
              {`Draft note: ${dockNote}`}
            </Text>
          )}
        </View>
      </Dialog>

      <ConfirmDialog
        visible={open === "confirm"}
        onClose={close}
        onConfirm={async () => {
          await wait(700);
          toast.show({ tone: "success", title: "Sent for approval" });
        }}
        title="Send this quote for approval?"
        description="You can still edit it until the approver opens it."
        confirmLabel="Send"
      />

      <Dialog
        visible={open === "dialogDock"}
        onClose={close}
        title="Scope review"
        description="Dismissible notice tray, swappable footerDock, scroll lock, and dirty guard."
        dirty={dockNote.trim().length > 0}
        scrollRef={dockScrollRef}
        scrollEnabled={dockScrollEnabled}
        noticeTray={
          dockNotice ? (
            <View style={styles.dockNoticeRow}>
              <Text variant="caption" style={styles.dockNoticeText}>
                2 checklist items still need field photos.
              </Text>
              <Button
                size="sm"
                variant="ghost"
                onPress={() => setDockNotice(false)}
              >
                Dismiss
              </Button>
            </View>
          ) : undefined
        }
        footerDock={
          dockComposerOpen ? (
            <View style={styles.dockComposer}>
              <Input
                aria-label="Review note"
                placeholder="Add a note for the crew…"
                value={dockNote}
                onChangeText={setDockNote}
                style={styles.dockInput}
              />
              <Button
                size="sm"
                variant="outline"
                onPress={() => setDockComposerOpen(false)}
              >
                Done
              </Button>
            </View>
          ) : undefined
        }
        footer={
          <>
            <Button
              variant="ghost"
              onPress={() => setDockScrollEnabled((enabled) => !enabled)}
            >
              {dockScrollEnabled ? "Lock scroll" : "Unlock scroll"}
            </Button>
            <Button variant="outline" onPress={() => setDockComposerOpen(true)}>
              Add note
            </Button>
            <Button onPress={close}>Close</Button>
          </>
        }
      >
        <View style={{ gap: spacing.md }}>
          <DetailList details={liftDetails} />
          {dockNote.trim().length > 0 && (
            <Text variant="caption" tone="muted">
              {`Draft note: ${dockNote}`}
            </Text>
          )}
        </View>
      </Dialog>

      <ConfirmDialog
        visible={open === "refused"}
        onClose={close}
        onConfirm={async () => {
          await wait(700);
          throw new Error("Mill Row Clinic still has 3 open work orders.");
        }}
        formatError={(error) => (error instanceof Error ? error.message : "")}
        variant="destructive"
        title="Delete Mill Row Clinic?"
        description="The server refuses this one, and the dialog says why."
        confirmLabel="Delete site"
      />

      <DoubleConfirmDialog
        visible={open === "hitl"}
        onClose={close}
        onConfirm={async () => {
          await wait(700);
          toast.show({
            tone: "success",
            title: "Payment sent",
            description: "$84,250 to Tidewater Electric",
          });
        }}
        title="Send $84,250 to Tidewater Electric?"
        description="The bank transfer starts right away. It cannot be recalled."
        acknowledgement="I checked the vendor and the amount."
        confirmLabel="Send payment"
      >
        <DetailList
          details={[
            { label: "Invoice", value: "INV-7731", tabular: true },
            { label: "Account", value: "Ending 0142", tabular: true },
          ]}
        />
      </DoubleConfirmDialog>

      <Drawer
        visible={open === "drawer"}
        onClose={close}
        title="Lift plan, east pad"
        description="Harbor Point Tower"
        footer={<Button onPress={close}>Done</Button>}
        expandable
      >
        <DetailList details={liftDetails} />
      </Drawer>

      <Drawer
        visible={open === "wideDrawer"}
        onClose={close}
        width={560}
        title="Lift plan, east pad"
        description="Custom 560px width"
        footer={<Button onPress={close}>Done</Button>}
        expandable
      >
        <DetailList details={liftDetails} />
      </Drawer>

      <BottomSheet
        visible={open === "sheet"}
        onClose={close}
        title="Lift plan, east pad"
        description="Harbor Point Tower"
        footer={<Button onPress={close}>Done</Button>}
      >
        <View style={{ gap: spacing.lg }}>
          <Text>
            Keep the exclusion zone clear until the signal person calls all
            clear.
          </Text>
          <DetailList details={liftDetails} />
        </View>
      </BottomSheet>
    </Page>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  dockedFrame: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    flexDirection: "row",
    marginTop: spacing.md,
    minHeight: 220,
    overflow: "hidden",
    position: "relative",
  },
  dockedMain: { flex: 1, gap: spacing.xs, padding: spacing.lg },
  dockNoticeRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  dockNoticeText: { flex: 1 },
  dockComposer: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  dockInput: { flex: 1 },
}));

export default OverlaysAndFeedback;

import X from "lucide-react-native/icons/x";
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, View } from "react-native";
import { useInsets } from "../platform/useInsets";
import { usePresence } from "../platform/usePresence";
import { useResponsive } from "../platform/useResponsive";
import { webProps, webStyle } from "../platform/web";
import { useSlots } from "../theme/slots";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { textSize } from "../tokens/scales";
import { getDensityScale } from "../tokens/density";
import { getToneColors } from "../tokens/theme";
import { feedbackTones } from "./Banner";
import { IconButton } from "./IconButton";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";
import {
  createToast,
  getVisibleToasts,
  toastReducer,
  type Toast,
  type ToastInput,
} from "./toastReducer";

export type ToastApi = Readonly<{
  /** Queues a toast and returns its id. */
  show: (toast: ToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}>;

const ToastContext = createContext<ToastApi | null>(null);

export const useToast = (): ToastApi => {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must run inside <UIProvider>.");
  return api;
};

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const styles = useStyles();
  const insets = useInsets();
  const { isWide } = useResponsive();
  const [toasts, dispatch] = useReducer(toastReducer, []);
  const nextId = useRef(0);
  const api = useMemo<ToastApi>(
    () => ({
      show: (input) => {
        nextId.current += 1;
        const id = `toast-${nextId.current}`;
        dispatch({ type: "enqueue", toast: createToast(id, input) });
        return id;
      },
      dismiss: (id) => dispatch({ type: "dismiss", id }),
      clear: () => dispatch({ type: "clear" }),
    }),
    [],
  );
  const { spacing } = useTheme();
  return (
    <ToastContext.Provider value={api}>
      <View style={styles.root}>{children}</View>
      <View
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        style={[
          styles.viewport,
          isWide
            ? [styles.viewportWide, { bottom: insets.bottom + spacing.xl }]
            : [styles.viewportNarrow, { top: insets.top + spacing.sm }],
        ]}
      >
        {getVisibleToasts(toasts).map((toast) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            onDismissed={() => api.dismiss(toast.id)}
          />
        ))}
      </View>
    </ToastContext.Provider>
  );
};

const ToastCard = ({
  toast,
  onDismissed,
}: {
  toast: Toast;
  onDismissed: () => void;
}) => {
  const { colors, motion, spacing } = useTheme();
  const { isWide, touch } = useResponsive();
  const styles = useStyles();
  const slot = useSlots("Toast", toast.styles);
  const [open, setOpen] = useState(true);
  const [paused, setPaused] = useState(false);
  const { mounted, progress } = usePresence(open);
  const { icon, status } = feedbackTones[toast.tone];
  const removeFromQueue = useEffectEvent(onDismissed);

  useEffect(() => {
    if (toast.duration === null || paused) return;
    const timer = setTimeout(() => setOpen(false), toast.duration);
    return () => clearTimeout(timer);
  }, [toast.duration, paused]);
  useEffect(() => {
    if (!mounted) removeFromQueue();
  }, [mounted]);

  return (
    <Animated.View
      {...webProps({
        onMouseEnter: () => setPaused(true),
        onMouseLeave: () => setPaused(false),
      })}
      testID={`toast-${toast.tone}`}
      style={[
        slot("root", styles.toast, toast.style),
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                // From the edge of the screen the list sits at.
                outputRange: [
                  isWide ? motion.distance.toast : -motion.distance.toast,
                  0,
                ],
              }),
            },
          ],
        },
      ]}
    >
      <SlotIcon
        icon={icon}
        size={18}
        color={getToneColors(colors, status).text}
        style={slot("icon", styles.icon)}
      />
      <View style={styles.text}>
        <Text style={slot("title", styles.title)}>{toast.title}</Text>
        {toast.description && (
          <Text
            variant="label"
            tone="muted"
            style={slot("description", styles.description)}
          >
            {toast.description}
          </Text>
        )}
      </View>
      <View style={{ margin: touch ? -spacing.md : -6 }}>
        <IconButton
          icon={X}
          size="sm"
          aria-label={`Dismiss ${toast.title}`}
          onPress={() => setOpen(false)}
        />
      </View>
    </Animated.View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, shadows, spacing, typography }) => ({
    root: { flex: 1 },
    viewport: {
      position: "absolute",
      ...webStyle({ position: "fixed" }),
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      pointerEvents: "box-none",
      zIndex: 2000,
    },
    // Bottom left keeps clear of drawer and dialog actions on the right.
    viewportWide: { left: 0, paddingHorizontal: spacing.xl, width: 420 },
    // Phones show toasts at the top, clear of sheet and form actions.
    viewportNarrow: { left: 0, right: 0 },
    toast: {
      alignItems: "flex-start",
      backgroundColor: colors.surfaceRaised,
      borderColor: colors.borderStrong,
      borderRadius: radii.lg,
      borderWidth: borders.width,
      ...getShadowStyle(shadows.lg),
      flexDirection: "row",
      gap: spacing.md,
      padding: getDensityScale(density).space(spacing.md),
    },
    icon: { paddingTop: 1 },
    text: { flex: 1, gap: spacing.xxs },
    title: { fontWeight: "600", ...textSize(typography.control) },
    description: { fontWeight: "400" },
  }),
);

import Ellipsis from "lucide-react-native/icons/ellipsis";
import {
  Fragment,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type Ref,
} from "react";
import { Pressable, ScrollView, View, type ViewInstance } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useBreakpoint, useResponsive } from "../platform/useResponsive";
import { isKeyPress, webProps, type WebKeyEvent } from "../platform/web";
import {
  splitIconStyle,
  useSlots,
  type SlotProps,
  type SlotResolver,
} from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize, type ControlSize } from "../tokens/scales";
import { orderActions, type MenuAction } from "./actionModel";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import type { ButtonVariant } from "./buttonColors";
import type { IconComponent } from "./icon";
import { IconButton } from "./IconButton";
import { PopoverPanel } from "./PopoverPanel";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

export type ActionMenuProps = SlotProps<"ActionMenu"> & {
  actions: readonly MenuAction[];
  /** Names the menu and its button. Defaults to "More actions". */
  "aria-label"?: string;
  /** Text on the button. Without it the button is an icon. */
  label?: string;
  icon?: IconComponent;
  variant?: ButtonVariant;
  size?: ControlSize;
  disabled?: boolean;
  testID?: string;
};

type OpenedFrom = "first" | "last";

/**
 * A button with a list of actions. The list is a popover on wide screens and a
 * bottom sheet on phones. Destructive actions always come last.
 */
export const ActionMenu = ({
  actions,
  "aria-label": ariaLabel = "More actions",
  label,
  icon,
  variant = label === undefined ? "ghost" : "outline",
  size = "md",
  disabled = false,
  testID,
  styles: slotStyles,
  style,
}: ActionMenuProps) => {
  const styles = useStyles();
  const slot = useSlots("ActionMenu", slotStyles);
  // Every floating list in a theme shares one frame.
  const selectSlot = useSlots("Select", undefined);
  const { isCompact } = useBreakpoint();
  const anchor = useRef<ViewInstance>(null);
  const [openedFrom, setOpenedFrom] = useState<OpenedFrom>("first");
  const { isOpen, open, close, toggle, getTriggerProps } = useDisclosure({
    closeOnEscape: false, // The menu's own layer does this.
  });
  if (actions.length === 0) return null;

  const trigger = {
    ...getTriggerProps(),
    onPress: () => {
      setOpenedFrom("first");
      toggle();
    },
    "aria-haspopup": "menu",
    "aria-label": label === undefined ? ariaLabel : label,
    variant,
    size,
    disabled,
    testID,
    ref: anchor,
    style: slot("root", undefined, style),
  } as const;
  const menu = (
    <MenuList
      name={ariaLabel}
      actions={orderActions(actions)}
      openedFrom={openedFrom}
      slot={slot}
      onClose={close}
    />
  );
  return (
    <>
      <View
        {...webProps({
          onKeyDown: (event) => {
            const { key } = event;
            if (isOpen || disabled) return;
            if (key !== "ArrowDown" && key !== "ArrowUp") return;
            event.preventDefault();
            setOpenedFrom(key === "ArrowDown" ? "first" : "last");
            open();
          },
        })}
      >
        {label === undefined ? (
          <IconButton {...trigger} icon={icon ?? Ellipsis} />
        ) : (
          <Button {...trigger} leftIcon={icon}>
            {label}
          </Button>
        )}
      </View>
      {isCompact ? (
        <BottomSheet visible={isOpen} onClose={close} title={ariaLabel}>
          {menu}
        </BottomSheet>
      ) : (
        <PopoverPanel
          visible={isOpen}
          onClose={close}
          name={ariaLabel}
          anchor={anchor}
          align="end"
          slot={(base) => slot("popover", selectSlot("popover", base))}
          testID="action-menu"
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.popoverList}
          >
            {menu}
          </ScrollView>
        </PopoverPanel>
      )}
    </>
  );
};

const MenuList = ({
  name,
  actions,
  openedFrom,
  slot,
  onClose,
}: {
  name: string;
  actions: readonly MenuAction[];
  openedFrom: OpenedFrom;
  slot: SlotResolver<"ActionMenu">;
  onClose: () => void;
}) => {
  const styles = useStyles();
  const { isCompact } = useBreakpoint();
  const items = useRef(new Map<string, ViewInstance>());
  const enabled = actions.filter(({ disabled }) => !disabled);
  const focusAt = (index: number) => {
    const target = enabled.at(index);
    if (target) items.current.get(target.id)?.focus();
  };
  const focusFirst = useEffectEvent(() => {
    // A sheet on a phone opens without a highlighted item.
    if (!isCompact) focusAt(openedFrom === "first" ? 0 : -1);
  });
  useEffect(() => focusFirst(), []);

  const run = (action: MenuAction) => {
    if (action.disabled) return;
    // Close first, so a dialog the action opens keeps the focus.
    onClose();
    action.onPress();
  };
  const handleKey = (event: WebKeyEvent, action: MenuAction) => {
    const index = enabled.indexOf(action);
    const count = enabled.length;
    const target = {
      ArrowDown: (index + 1) % count,
      ArrowUp: (index - 1 + count) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    const isChoice = event.key === "Enter" || event.key === " ";
    if (target === undefined && !isChoice) return;
    event.preventDefault();
    if (target !== undefined) focusAt(target);
    // A key held down since the menu opened must not choose anything.
    else if (!event.repeat) run(action);
  };

  return (
    <View role="menu" aria-label={name}>
      {actions.map((action, index) => (
        <Fragment key={action.id}>
          {action.destructive &&
            index > 0 &&
            !actions[index - 1]?.destructive && (
              <View
                role="separator"
                style={slot("separator", styles.separator)}
              />
            )}
          <MenuItem
            ref={(node) => {
              if (node) items.current.set(action.id, node);
              else items.current.delete(action.id);
            }}
            action={action}
            slot={slot}
            onRun={() => run(action)}
            onKeyDown={(event) => handleKey(event, action)}
          />
        </Fragment>
      ))}
    </View>
  );
};

const MenuItem = ({
  action: {
    label,
    "aria-label": ariaLabel = label,
    icon,
    destructive = false,
    disabled,
    description,
    shortcut,
    testID,
  },
  slot,
  onRun,
  onKeyDown,
  ref,
}: {
  action: MenuAction;
  slot: SlotResolver<"ActionMenu">;
  onRun: () => void;
  onKeyDown: (event: WebKeyEvent) => void;
  ref: Ref<ViewInstance>;
}) => {
  const { colors, density } = useTheme();
  const descriptionId = useId();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { row } = getDensityScale(density);
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const active = hovered || focusVisible;
  const color = disabled
    ? colors.textSubtle
    : destructive
      ? colors.dangerText
      : colors.text;
  const labelStyle = slot(
    ["itemLabel", destructive && "itemLabelDestructive"],
    [styles.itemLabel, { color }],
  );
  return (
    <Pressable
      {...interactionProps}
      {...webProps({
        onKeyDown,
        "aria-describedby": description ? descriptionId : undefined,
      })}
      ref={ref}
      role="menuitem"
      aria-label={ariaLabel}
      accessibilityHint={description}
      disabled={disabled}
      testID={testID}
      tabIndex={-1}
      onPress={(event) => {
        // On the web, key down has already done the work.
        if (!isKeyPress(event)) onRun();
      }}
      style={slot(
        ["item", destructive && "itemDestructive", active && "itemActive"],
        [
          styles.item,
          { minHeight: touch ? row.touch : row.pointer },
          active && styles.itemActive,
          focusRing,
        ],
      )}
    >
      {icon && (
        <SlotIcon
          icon={icon}
          size={16}
          color={color}
          style={slot("itemIcon", {
            color: splitIconStyle(labelStyle, color).color,
          })}
        />
      )}
      <View style={styles.itemText}>
        <Text style={labelStyle}>{label}</Text>
        {Boolean(description) && (
          <Text
            id={descriptionId}
            variant="caption"
            tone="subtle"
            style={slot("itemDescription")}
          >
            {description}
          </Text>
        )}
      </View>
      {shortcut && (
        <Text variant="caption" tone="subtle" style={slot("itemShortcut")}>
          {shortcut}
        </Text>
      )}
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, radii, spacing, typography }) => ({
    scroll: { flexGrow: 0, flexShrink: 1 },
    popoverList: { padding: spacing.xs },
    item: {
      alignItems: "center",
      borderRadius: radii.md,
      flexDirection: "row",
      gap: spacing.md,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    itemActive: { backgroundColor: colors.surfaceHover },
    itemText: { flex: 1, minWidth: 0 },
    itemLabel: textSize(typography.control),
    separator: {
      backgroundColor: colors.border,
      height: borders.width,
      marginVertical: spacing.xs,
    },
  }),
);

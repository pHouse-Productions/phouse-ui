import Check from "lucide-react-native/icons/check";
import Search from "lucide-react-native/icons/search";
import {
  Fragment,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type ReactNode,
} from "react";
import {
  Pressable,
  ScrollView,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type ViewInstance,
} from "react-native";
import { revealOption, useSelect } from "../hooks/useSelect";
import { keyboardScrollProps } from "../keyboard/keyboard";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, webProps, noOutline } from "../platform/web";
import { applyFont } from "../theme/fonts";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import type { OptionListSlots } from "../tokens/componentSlots";
import { getDensityScale } from "../tokens/density";
import { getControlHeight, textSize } from "../tokens/scales";
import { Badge } from "./Badge";
import { BottomSheet } from "./BottomSheet";
import { Chevron } from "./Chevron";
import { Field, type FieldProps } from "./Field";
import type { SelectOption as BaseOption } from "./selectOptions";
import { PopoverPanel } from "./PopoverPanel";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

export type SelectOption<Value extends string = string> = BaseOption<Value> & {
  /** Small leading visual, such as a swatch or icon. */
  leading?: ReactNode;
  /** Small visual at the end, such as a key to press. */
  trailing?: ReactNode;
};

export type SelectProps<Value extends string> = FieldProps &
  SlotProps<"Select"> & {
    /** Names the control when no visible label is shown. */
    "aria-label"?: string;
    options: readonly SelectOption<Value>[];
    value: Value | null;
    onValueChange: (value: Value) => void;
    /** Runs when the list closes, with or without a new choice. */
    onClose?: () => void;
    placeholder?: string;
    searchable?: boolean;
    searchPlaceholder?: string;
    disabled?: boolean;
    size?: "sm" | "md";
    testID?: string;
  };

export const Select = <Value extends string>({
  label,
  helperText,
  error,
  required,
  "aria-label": ariaLabel,
  options,
  value,
  onValueChange,
  onClose,
  placeholder = "Select an option",
  searchable = false,
  searchPlaceholder = "Search",
  disabled = false,
  size = "md",
  testID,
  styles: slotStyles,
  style,
}: SelectProps<Value>) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const slot = useSlots("Select", slotStyles);
  const { isWide, touch } = useResponsive();
  const messageId = useId();
  const triggerRef = useRef<ViewInstance>(null);
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);

  const select = useSelect<SelectOption<Value>>({
    options,
    value,
    onValueChange: (next) => {
      if (next !== null) onValueChange(next);
    },
    onOpenChange: (open) => {
      if (!open) onClose?.();
    },
    closeOnEscape: false, // OverlayLayer does this with the focus trap.
  });
  const { isOpen, close, selectedOption: selected } = select;
  const name = ariaLabel ?? label ?? placeholder;
  const list = (
    <OptionList
      name={name}
      select={select}
      slot={slot}
      searchable={searchable}
      searchPlaceholder={searchPlaceholder}
    />
  );

  return (
    <Field
      label={label}
      helperText={helperText}
      error={error}
      required={required}
      messageId={messageId}
      slots={{
        root: slot("root", undefined, style),
        label: slot("label"),
        message: slot("message"),
      }}
    >
      <Pressable
        {...interactionProps}
        {...select.getTriggerProps()}
        {...webProps({
          "aria-activedescendant": undefined, // Focus moves into the list.
          "aria-describedby": error || helperText ? messageId : undefined,
        })}
        ref={triggerRef}
        role="button"
        aria-label={`${name}: ${selected?.label ?? "none selected"}`}
        disabled={disabled}
        testID={testID}
        style={slot(
          [
            "trigger",
            isOpen && "triggerOpen",
            Boolean(error) && "triggerInvalid",
            disabled && "triggerDisabled",
          ],
          [
            styles.trigger,
            { height: getControlHeight(size, touch, density) },
            hovered && styles.triggerHovered,
            isOpen && styles.triggerOpen,
            Boolean(error) && styles.triggerInvalid,
            disabled && styles.triggerDisabled,
            focusRing,
          ],
        )}
      >
        {selected?.leading}
        <Text
          variant="control"
          numberOfLines={1}
          tone={!selected || disabled ? "subtle" : "default"}
          style={slot(
            ["value", !selected && "placeholder", disabled && "valueDisabled"],
            [
              styles.triggerText,
              touch && size === "md" && styles.triggerTextTouch,
            ],
          )}
        >
          {selected?.label ?? placeholder}
        </Text>
        <Chevron
          open={isOpen}
          size={16}
          color={colors.textSubtle}
          style={slot("chevron")}
        />
      </Pressable>
      {isWide ? (
        <PopoverPanel
          visible={isOpen}
          onClose={close}
          name={name}
          anchor={triggerRef}
          slot={(base) => slot("popover", base)}
          testID="select-popover"
        >
          {list}
        </PopoverPanel>
      ) : (
        <BottomSheet
          visible={isOpen}
          onClose={close}
          title={label ?? name}
          scrollable={false}
        >
          {list}
        </BottomSheet>
      )}
    </Field>
  );
};

/** The slots of an option list. A time field's or combobox's `slot` fits too. */
export type ListSlotResolver = <Slot extends keyof OptionListSlots>(
  slot: Slot | readonly (Slot | false)[],
  base?: StyleProp<OptionListSlots[Slot]>,
  style?: StyleProp<OptionListSlots[Slot]>,
) => StyleProp<OptionListSlots[Slot]>;

/** The part of `useSelect` and `useCombobox` that the list draws. */
type OptionListState = Pick<
  ReturnType<typeof useSelect<SelectOption>>,
  | "options"
  | "query"
  | "highlightedIndex"
  | "activeId"
  | "getListProps"
  | "getOptionProps"
> & {
  isNavigating?: boolean;
  getSearchProps: () => Omit<
    ReturnType<ReturnType<typeof useSelect>["getSearchProps"]>,
    "role"
  > & { role: "searchbox" | "combobox" };
};

/** The search field and options inside a picker's popover or sheet. */
export const OptionList = ({
  name,
  select,
  slot,
  searchable = false,
  autoFocusSearch = false,
  searchPlaceholder = "Search",
  emptyText,
  before,
  after,
  end,
  searchAccessory,
  pinnedCount = 0,
  renderMark,
}: {
  name: string;
  select: OptionListState;
  slot: ListSlotResolver;
  searchable?: boolean;
  /** Also starts in the search field in a narrow browser window. */
  autoFocusSearch?: boolean;
  searchPlaceholder?: string;
  /** Replaces the usual "No matches". Null shows nothing. */
  emptyText?: string | null;
  /** Between the search field and the options. */
  before?: ReactNode;
  /** More options, after the last one. */
  after?: ReactNode;
  /** Scrolls with the options but is not one of them, such as "Load more". */
  end?: ReactNode;
  /** At the end of the search field, such as a clear button. */
  searchAccessory?: ReactNode;
  /** How many options at the start are picks, under a "Selected" heading. */
  pinnedCount?: number;
  /** A box before each option, instead of a check after a chosen one. */
  renderMark?: (selected: boolean) => ReactNode;
}) => {
  const { theme, colors, typeScale } = useTheme();
  const { face = "sans", fontSize } = typeScale.control;
  const styles = useStyles();
  const { isWide, touch } = useResponsive();
  const searchRef = useRef<TextInputInstance>(null);
  const listRef = useRef<ViewInstance>(null);
  const { options, query, highlightedIndex, activeId } = select;
  // Under a finger, a highlight nobody asked for looks like a choice.
  const showHighlight = !touch || query !== "" || select.isNavigating !== false;
  const getOptionProps = (index: number) => {
    const { onPress, ...props } = select.getOptionProps(index);
    return {
      ...props,
      onPress: () => {
        onPress();
        // A click takes the focus, but the next letter belongs to the search.
        if (isWeb && isWide) searchRef.current?.focus();
      },
    };
  };

  useEffect(() => {
    // Phones keep the keyboard closed until someone chooses to search.
    if (!isWeb || (!isWide && !autoFocusSearch)) return;
    (searchable ? searchRef.current : listRef.current)?.focus();
  }, [searchable, isWide, autoFocusSearch]);
  // The hook reveals later moves. The list mounts after the first one.
  const revealFirst = useEffectEvent(() => revealOption(activeId));
  useEffect(() => revealFirst(), []);

  return (
    <>
      {searchable && (
        <View
          style={slot("search", [styles.search, touch && styles.searchTouch])}
        >
          <Search size={16} color={colors.textSubtle} strokeWidth={2} />
          <TextInput
            {...select.getSearchProps()}
            ref={searchRef}
            aria-label={`Search ${name.toLowerCase()}`}
            placeholder={searchPlaceholder}
            placeholderTextColor={colors.textSubtle}
            style={applyFont(
              theme,
              slot("searchInput", [
                styles.searchInput,
                { fontSize: touch ? Math.max(16, fontSize) : fontSize },
              ]),
              face,
            )}
          />
          {searchAccessory}
        </View>
      )}
      {before}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={slot(
          "list",
          touch ? styles.listTouch : styles.list,
        )}
        {...keyboardScrollProps}
      >
        <View
          {...select.getListProps()}
          ref={listRef}
          aria-label={name}
          tabIndex={searchable ? -1 : 0}
          style={styles.listbox}
        >
          {pinnedCount > 0 && (
            <Text
              variant="caption"
              tone="subtle"
              style={slot("groupLabel", styles.groupLabel)}
            >
              Selected
            </Text>
          )}
          {options.map((option, index) => (
            <Fragment key={option.value}>
              {index === pinnedCount && index > 0 && (
                <View style={styles.pinnedEnd} />
              )}
              {startsGroup(options, index, pinnedCount) && (
                <Text
                  variant="caption"
                  tone="subtle"
                  style={slot("groupLabel", styles.groupLabel)}
                >
                  {option.group}
                </Text>
              )}
              <OptionRow
                {...getOptionProps(index)}
                option={option}
                active={showHighlight && index === highlightedIndex}
                slot={slot}
                renderMark={renderMark}
              />
            </Fragment>
          ))}
          {after}
        </View>
        {options.length === pinnedCount && emptyText !== null && (
          <Text variant="label" tone="subtle" style={styles.noMatches}>
            {emptyText ?? `No matches for “${query.trim()}”`}
          </Text>
        )}
        {end}
      </ScrollView>
    </>
  );
};

/** Pins come from any group, so their own heading covers them. */
const startsGroup = (
  options: readonly SelectOption[],
  index: number,
  pinnedCount: number,
): boolean => {
  const group = options[index]?.group;
  if (!group || index < pinnedCount) return false;
  return index === pinnedCount || group !== options[index - 1]?.group;
};

const OptionRow = ({
  option,
  active,
  slot,
  renderMark,
  ...optionProps
}: {
  option: SelectOption;
  active: boolean;
  slot: ListSlotResolver;
  renderMark?: (selected: boolean) => ReactNode;
} & ReturnType<ReturnType<typeof useSelect>["getOptionProps"]>) => {
  const { colors, density } = useTheme();
  const { row } = getDensityScale(density);
  const styles = useStyles();
  const { touch } = useResponsive();
  const selected = optionProps["aria-selected"];
  const highlighted = active && isWeb;
  return (
    <Pressable
      {...optionProps}
      style={slot(
        ["option", selected && "optionSelected", highlighted && "optionActive"],
        [
          styles.option,
          { minHeight: touch ? row.touch + 8 : row.pointer },
          highlighted && styles.optionActive,
        ],
      )}
    >
      {renderMark?.(selected)}
      {option.leading}
      <View style={styles.optionText}>
        <Text
          tone={option.disabled ? "subtle" : "default"}
          style={slot("optionLabel", [
            styles.optionLabel,
            selected && styles.optionSelected,
          ])}
        >
          {option.label}
        </Text>
        {option.description && (
          <Text
            variant="caption"
            tone="subtle"
            style={slot("optionDescription")}
          >
            {option.description}
          </Text>
        )}
      </View>
      {option.meta && <Badge size="sm">{option.meta}</Badge>}
      {option.trailing}
      {!renderMark && (
        <View style={styles.check}>
          {selected && (
            <SlotIcon
              icon={Check}
              size={16}
              color={colors.accentText}
              strokeWidth={2.25}
              style={slot("check")}
            />
          )}
        </View>
      )}
    </Pressable>
  );
};

const useStyles = createThemedStyles((theme) => {
  const { borders, colors, density, radii, spacing, typography } = theme;
  const { space, pointer } = getDensityScale(density);
  const side = space(spacing.xl);
  return {
    trigger: {
      alignItems: "center",
      alignSelf: "stretch",
      backgroundColor: colors.surface,
      borderColor: colors.borderStrong,
      borderRadius: radii.md,
      borderWidth: borders.width,
      flexDirection: "row",
      gap: spacing.sm,
      paddingHorizontal: space(spacing.md),
    },
    triggerHovered: { borderColor: colors.controlBorder },
    triggerOpen: { borderColor: colors.focusRing },
    triggerInvalid: { borderColor: colors.danger },
    triggerDisabled: {
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.border,
    },
    triggerText: { flex: 1 },
    triggerTextTouch: { fontSize: Math.max(16, typography.control.fontSize) },
    search: {
      alignItems: "center",
      borderBottomColor: colors.border,
      borderBottomWidth: borders.width,
      flexDirection: "row",
      gap: spacing.sm,
      height: pointer.md,
      paddingHorizontal: spacing.md,
    },
    searchTouch: { height: 48, paddingHorizontal: side },
    searchInput: {
      alignSelf: "stretch",
      color: colors.text,
      flex: 1,
      minWidth: 0,
      ...noOutline,
      padding: 0,
    },
    scroll: { flexGrow: 0, flexShrink: 1 },
    list: { padding: spacing.xs },
    // Boxes and labels start where the sheet's title and the search icon do.
    listTouch: {
      paddingBottom: spacing.lg,
      paddingHorizontal: Math.max(0, side - spacing.sm),
    },
    listbox: noOutline,
    option: {
      alignItems: "center",
      borderRadius: radii.md,
      flexDirection: "row",
      gap: spacing.sm,
      paddingHorizontal: spacing.sm,
      paddingVertical: 6,
    },
    groupLabel: {
      fontWeight: "600",
      paddingBottom: spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingTop: spacing.sm,
    },
    pinnedEnd: {
      backgroundColor: colors.border,
      height: borders.width,
      marginVertical: spacing.xs,
    },
    optionActive: { backgroundColor: colors.surfaceHover },
    optionText: { flex: 1 },
    optionLabel: textSize(typography.control),
    optionSelected: { fontWeight: "600" },
    check: { alignItems: "center", width: 16 },
    noMatches: {
      fontWeight: "400",
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.lg,
      textAlign: "center",
    },
  };
});

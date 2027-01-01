# @phouse/ui guide for coding agents

Build screens from these components and tokens. To change how they look, take the
first step that does the job:

1. A theme recipe, for the whole app.
2. The `styles` prop, for one instance.
3. A headless hook with your own markup, for a control that looks like none here.

This package draws things and never fetches. If your app uses TanStack Query,
[`@phouse/app-kit`](../app-kit/AGENT_GUIDE.md) adds server lists, server search fields
and whole list screens on top.

## Setup

```tsx
import { UIProvider } from "@phouse/ui";

<UIProvider defaultPreset="executiveLight">{app}</UIProvider>;
```

Wrap the root once. Do not add another portal, toast or safe-area provider. To
save the choice, control it with `preset` and `onPresetChange`.

On phones, overlays draw at the root, outside your own providers. If their content reads
your contexts, such as navigation, add one `PortalProvider` with a `bridge`. This is the
one exception to the rule above. Browsers keep every context without it.

```tsx
const bridge = [NavigationContext, DraftContext]; // Outside the component.

<UIProvider>
  <PortalProvider bridge={bridge}>{app}</PortalProvider>
</UIProvider>;
```

The values come from where each overlay is used, and follow later changes. A different
list remounts open overlays, so keep it the same.

To follow the device's light or dark setting, add `defaultAppearance="system"`. To save
that choice, control it with `appearance` and `onAppearanceChange`. Presets know their
other side. A custom theme needs it in `alternatePreset`. Without any of these, the theme
shows exactly as it is.

### From an app outside this repository

Install the built package and import from `phouse-ui`. This guide says `@phouse/ui`, which
is the same package inside this repository.

Pin a release. The newest is at the top of the
[tags page](https://github.com/pHouse-Productions/phouse-ui/tags); put it after the `#`.

```sh
npm install github:pHouse-Productions/phouse-ui#v0.1.13
npm install react-native-web react-native-safe-area-context react-native-svg lucide-react-native zod
```

It needs React 19.2 or later, and works with Zod 3.23 or later and Zod 4.

In Next.js, wrap the config and use the components in files that start with
`"use client"`:

```ts
// next.config.ts
import { withPhouseUi } from "phouse-ui/next";

export default withPhouseUi({});
```

Pass your own `NextConfig` instead of `{}` when you have one. If a typed `fetch` mock stops
compiling, see "`fetch` mocks and React Native's types" in the README.

`AppShell` fills its parent, so give `html` and `body` `height: "100%"`, and `body` also
`display: "flex"`.

The examples use Zod 4. In Zod 3, write `z.string().email()` for `z.email()`,
`z.string().date()` for `z.iso.date()` and `z.string().regex(/^\d{2}:\d{2}$/)` for
`z.iso.time({ precision: -1 })`. A `z.object(...)` with `.refine()` works in both.

## Custom themes

The five presets are starting points. Pass a preset name or a `Theme` to `preset`
or `defaultPreset`.

```tsx
import { createTheme, UIProvider } from "@phouse/ui";

const brandTheme = createTheme("executiveLight", {
  colors: { accent: "#0F766E" },
  radii: { md: 2, lg: 4 },
});

<UIProvider preset={brandTheme}>{app}</UIProvider>;
```

- The first argument is a preset name or another theme. It is never changed.
- Override any part of `colors`, `radii`, `spacing`, `typography`, `scheme` or the
  recipes below.
- Set only `accent` and these follow with readable contrast: `accentHover`,
  `accentPressed`, `onAccent` (labels on the fill), `accentSoft`, `accentText`
  (accent-colored text) and `focusRing`. A value you pass always wins.
- If you override a related token but not `accent`, the rest keep their base
  values unless they would become hard to read.
- Accent colors must be `#RRGGBB`. Anything else throws.
- Create themes at module level or in `useMemo`. A new object on every render
  rebuilds every style.
- `presetName` is `null` while a custom theme is active. `setPreset` takes preset
  names only, so keep a custom theme in your own state and pass it as `preset`.

### Theme recipes

```tsx
import {
  createShadow,
  createTheme,
  getShadowStyle,
  noShadow,
} from "@phouse/ui";

const raised = createShadow({
  color: "#17140F",
  opacity: 1,
  x: 4,
  y: 4,
  blur: 0,
});

const boldTheme = createTheme("warmLight", {
  colors: { accent: "#F5A300" },
  fonts: { sans: "Inter", heading: "Fraunces", mono: "JetBrains Mono" },
  density: "compact",
  borders: { width: 2, strongWidth: 3 },
  shadows: { sm: noShadow, md: raised, lg: raised },
  components: {
    Card: { default: getShadowStyle(raised) },
    Button: { root: { borderRadius: 999 }, label: { fontWeight: "700" } },
  },
});
```

| Recipe       | What it sets                                                                        |
| ------------ | ----------------------------------------------------------------------------------- |
| `fonts`      | `sans`, `heading`, `mono`, `numeric`. See "Fonts" below                             |
| `typography` | Size, weight, `letterSpacing`, `textTransform` and `face` for each text variant     |
| `density`    | `dense`, `compact`, `regular` (default) or `spacious`. Touch targets stay 44px      |
| `borders`    | `width` for hairlines, `strongWidth` for emphasis such as the selected tab          |
| `shadows`    | `none`, `sm`, `md`, `lg`. Build each with `createShadow` so it works on iOS and web |
| `motion`     | Durations, easing, spring, scale and distance. See "Motion"                         |
| `components` | Slot styles for every instance of a component. They add to the base theme's own     |
| `regions`    | Separate colors for the side `menu` and the `topBar`                                |

`headingFont` and `elevation` still work. `fonts.heading` and `shadows` win over
them.

`components` can also be a function. It gets the finished theme, so its styles
follow a changed accent:

```tsx
createTheme("executiveLight", {
  components: ({ colors }) => ({
    Input: {
      control: { borderWidth: 0, borderBottomWidth: 1, borderRadius: 0 },
      controlFocused: { borderColor: colors.accent },
    },
  }),
});
```

### Fonts

Load the files in your app, for example with `useFonts` from `expo-font`. Then
give each weight its loaded name:

```tsx
const theme = createTheme("executiveLight", {
  fonts: {
    sans: {
      "400": "PlusJakartaSans_400Regular",
      "600": "PlusJakartaSans_600SemiBold",
    },
    numeric: { "400": "JetBrainsMono_400Regular" },
  },
  typography: {
    display: { textTransform: "uppercase", letterSpacing: 1 },
    caption: { face: "mono" },
  },
});
```

- Use a name per weight for files you load. Text then gets the closest real
  weight and never a fake bold. Use one string only for a family that holds every
  weight, such as a system font.
- `numeric` sets `tabular` text. Without it, numbers use their usual face.
- In a text slot, `fontFamily` takes a face: `"sans"`, `"heading"`, `"mono"` or
  `"numeric"`. It follows the slot's `fontWeight`.
- On web, a system font shows until the file arrives. A phone shows nothing for a
  missing name, so leave `fonts` out there until `useFonts` is done.
- For text you draw without `Text`, spread `getFontStyle(theme, "sans", "600")`.

### Regions

```tsx
createTheme("warmLight", {
  regions: {
    menu: { base: "midnight", colors: { surface: "#16191C" } },
    topBar: { colors: { surface: "#FFD60A", canvas: "#FFD60A" } },
  },
});
```

- `base` starts from a preset and keeps your accent. Without it, a region starts
  from the theme's own colors. Set `scheme` if you turn it dark by hand.
- `AppShell` and `SideMenu` use regions already. Wrap your own bar in
  `<ThemeRegion name="topBar">`. `useTheme()` inside it returns that region's
  colors.
- Popovers, dialogs and sheets opened from a region use the page's colors.

### Hard shadows and 3D buttons

`blur: 0` with `opacity: 1` draws a solid offset block on web, iOS and Android.
For a button lip, use a thicker `borderBottomWidth` or a shadow with `x: 0`. Use the
`pressed` slot to push it down.

## Motion

Components already move. Change how with the `motion` recipe. Every value is optional
and these are the defaults:

```tsx
createTheme("executiveLight", {
  motion: {
    duration: { instant: 80, fast: 130, normal: 200, slow: 260 },
    easing: {
      standard: [0.2, 0, 0, 1],
      enter: [0.16, 1, 0.3, 1],
      exit: [0.4, 0, 1, 1],
    },
    spring: { stiffness: 420, damping: 38, mass: 1 },
    scale: { press: 0.97, popover: 0.96, dialog: 0.97 },
    distance: { slide: 8, toast: 16 },
  },
});
```

- Durations are milliseconds, distances are pixels, and easing is the four numbers of a
  CSS `cubic-bezier`. Less `damping` bounces more.
- `instant` is for presses, `fast` for things that leave, `normal` for things that arrive
  or open, and `slow` for drawers and sheets.
- Read them with `useTheme().motion`. For your own web CSS, `toCssEasing(motion.easing.enter)`
  gives the curve. `defaultMotion` holds the defaults.

### Reduced motion

`useReducedMotion()` is true when the device asks for less movement. All components
follow it and go straight to their end state. To decide in your app, pass
`reducedMotion` to `UIProvider` or `ThemeProvider`. In your own animation, use a duration
of 0 when it is true.

```tsx
<UIProvider reducedMotion={settings.reduceMotion}>{app}</UIProvider>
```

Pass `undefined` to follow the device.

### Collapsible, Accordion and Presence

```tsx
<Collapsible open={showNotes}>
  <Notes />
</Collapsible>

<Accordion defaultValue={["crew"]}>
  <AccordionItem value="crew" title="Crew on site" subtitle="6 people">
    <CrewList />
  </AccordionItem>
  <AccordionItem value="weather" title="Weather hold">
    <Text>Lifting stops above 25 mph.</Text>
  </AccordionItem>
</Accordion>

<Presence visible={saved} from={{ opacity: 0, translateY: 8 }}>
  <Badge tone="success">Saved</Badge>
</Presence>
```

- An open `Collapsible` has no fixed height, so its content can grow. A closed one cannot
  be focused, pressed or read out.
- Content that you remove in the same moment stays until it is closed. This works:
  `<Collapsible open={Boolean(error)}>{error && <Banner title={error} />}</Collapsible>`.
- In a parent with a `gap`, pass the same number as `gap`. The space then closes too.
- Closed content stays mounted and keeps its state. `unmountOnCollapse` removes it.
- `Presence` moves with opacity and transforms only, so it never changes the layout on the
  way. `from` takes `opacity`, `scale`, `translateX` and `translateY`. For a movement of
  your own, pass a function as `children`. It gets an `Animated.Value` from 0 to 1.
- Do not add an animation library. Movement here uses React Native's `Animated`.

## Slot styles

Every component takes `styles`, keyed by slot. Slot names are typed, so let
autocomplete list them, or read `ComponentSlots`.

```tsx
<Card styles={{ root: { borderRadius: 4 }, title: { fontSize: 22 } }}>
  <CardHeader title="Crane rental" />
</Card>
```

Later layers win:

1. the component's base style
2. `theme.components.<Component>.<slot>`
3. `styles.<slot>`
4. `style`, on the root only

- Slots named for a variant or state, such as `Button.primary` or
  `SideMenu.itemActive`, apply after the plain slot of the same layer. So
  `styles.root` beats a theme's `primary`.
- A later shorthand clears earlier narrow values: `padding` replaces
  `paddingHorizontal`.
- State slots: `Button` and `IconButton` have `hovered`, `pressed` and `disabled`, and
  `dangerTone` for `tone="danger"`.
  `Input` and `TextArea` have `controlFocused`, `controlInvalid`,
  `controlDisabled` and `inputDisabled`. `Select` has `triggerOpen`,
  `triggerInvalid`, `triggerDisabled`, `placeholder` and `valueDisabled`.
- `Badge` has a slot per tone. A theme can show a dot on every badge with
  `Badge: { dot: { display: "flex" } }`, and `dot={false}` still hides it. `variant="dot"` takes `plain`, `plainLabel`, `dot` and
  `icon` instead of `root`, the tones and `label`, so a theme's pill never leaks into it.
- `RecordTable` has `headerCell`, `rowAlternate` and
  `cardAlternate` for stripes. If you set a row background, set `rowHovered` and
  `cardPressed` too.
- Set the sidebar's width in `AppShell.sidebarExpanded`, so the icon rail stays
  slim.
- A `backgroundColor` also replaces the hover and pressed colors. To keep
  them, change the theme's `colors` instead.
- `color` on an icon slot colors the icon. Button icons follow `label`.
- A theme's `IconButton.icon` color is for plain buttons. Disabled, `danger` and `primary`
  ones keep their own color. `styles.icon` on one button always wins.
- `Card` passes `styles` to its header, content and footer. `AppShell` takes
  `menuStyles` for its `SideMenu`. `show()` from `useToast` takes `styles`.
- Below 768px a `Drawer` follows the theme's `BottomSheet` slots.
- For your own components, call `resolveSlotStyles` with a slot name and the
  layers `base`, `theme`, `styles` and `style`.

## Headless hooks

These hold the behavior of our own components and draw nothing. Import them from
`@phouse/ui`.

| Hook                  | Runs                                | Options                                                                                                                                                                                                                                                                                                                         | Returns                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useDisclosure`       | `Dialog`, `BottomSheet`, app drawer | `isOpen`, `defaultOpen`, `onOpenChange`, `closeOnEscape`, `dismissKeyboardOnOpen`, `id`                                                                                                                                                                                                                                         | `isOpen`, `open`, `close`, `toggle`, `id`, `getTriggerProps`, `getOverlayProps`                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `useSelect`           | `Select`                            | `options`, `value`, `defaultValue`, `onValueChange`, `filter`, `closeOnSelect`, `startValue` (highlighted on open while nothing is chosen), and all but `id` from above                                                                                                                                                         | `value`, `selectedOption`, `options` (matching), `query`, `setQuery`, `highlightedIndex`, `setHighlightedIndex`, `selectOption`, `clear`, `isOpen`, `open`, `close`, `toggle`, `handleKey`, `activeId`, `getTriggerProps`, `getSearchProps`, `getListProps`, `getOptionProps(index)`                                                                                                                                                                                                                                       |
| `useCombobox`         | `Combobox`                          | `value`, `onValueChange`, `multiple`, `options` or `searchFn`, `selectedOptions`, `onSearchChange`, `searchDebounceMs`, `loading`, `error`, `onRetry`, `onCreate`, `validValues`, `onPruneInvalid`, `pinSelected`, `isOpen`, `defaultOpen`, `onOpenChange`                                                                      | `values`, `selectedOptions`, `options`, `pinnedCount`, `query`, `setQuery`, `isSearching`, `error`, `retry`, `toggleOption`, `removeValue`, `clear`, `canCreate`, `create`, `isCreating`, `createError`, `highlightedIndex`, `isOpen`, `open`, `close`, `toggle`, `handleKey`, `activeId`, `getTriggerProps`, `getSearchProps`, `getListProps`, `getOptionProps(index)`, `getCreateProps`                                                                                                                                  |
| `useRowSelection`     | `RecordTable`                       | `visibleIds`, `knownIds`, `selectedIds`, `onSelectedIdsChange`                                                                                                                                                                                                                                                                  | `selectedIds`, `isSelected`, `toggle`, `allState` true, false or "mixed", `toggleAll`, `hiddenCount`, `clear`                                                                                                                                                                                                                                                                                                                                                                                                              |
| `useRecordTable`      | `RecordTable`                       | `rows`, `columns`, `filters`, `filterState`, `predicate`, `initialSearch`, `initialSort`, `initialSelection`, `pageSize`, `mode`, `search`, `onSearchChange`, `sort`, `onSortChange`, `allowSortReset`, `filterValues`, `onFiltersChange`, `isFiltered`, `onResetFilters`, `totalCount`, `hasMore`, `loadingMore`, `onLoadMore` | `visibleRows`, `rows`, `search`, `setSearch`, `sort`, `setSort`, `toggleSort`, `selection`, `setFilter`, `getFilterOptions`, `isFiltered`, `resetFilters`, `loadMore`, `nextPageSize`, `hasMore`, `remainingCount`, `filteredCount`, `totalCount`                                                                                                                                                                                                                                                                          |
| `useRecordForm`       | `RecordForm`                        | `schema`, `fields`, `initialValues`, `defaultDraft`, `mode`, `onSubmit`, `onInvalid`, `resetOnSubmit`, `formatError`, `extraDirty`                                                                                                                                                                                              | `draft`, `setValue`, `blurField`, `errors`, `submitError`, `isValid`, `isDirty`, `isSubmitting`, `handleSubmit`, `reset`                                                                                                                                                                                                                                                                                                                                                                                                   |
| `useHitlConfirm`      | `ConfirmDialog`                     | `onConfirm`, `requiresAcknowledgement`                                                                                                                                                                                                                                                                                          | `acknowledged`, `setAcknowledged`, `canConfirm`, `confirm`, `reset`, `isPending`, `hasFailed`, `error`                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `useTableDisplay`     | `RecordTable`                       | `columns`, `storageKey`, `storage`, `defaultView`                                                                                                                                                                                                                                                                               | `columnOptions`, `hiddenColumns`, `toggleColumn(key)`, `view`, `setView(view)`, `isCustomized`, `reset`                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `useFilterBar`        | `FilterBar`                         | `facets`, `searchText`, `search`, `defaultSearch`, `onSearchChange`, `selection`, `defaultSelection`, `onSelectionChange`                                                                                                                                                                                                       | `search`, `setSearch`, `selection`, `isSelected`, `setFacet(key, value, options?)`, `getSelectedOptions(key)`, `toggleFacetValue`, `isToggled(key)`, `setToggle(key, isOn)`, `getDateRange`, `setDateRange`, `chips`, `removeFilter`, `activeCount`, `isActive`, `clearAll`, `clearCount`, `matchesFilters`, `matches`, `filterRows`, `controls` (joins the table to the bar)                                                                                                                                              |
| `useAiFormFill`       | `AiFillBar`, `RecordForm`           | `fields`, `values`, `onChange`, `onAiFill`, `mapValue`, `mode` (`"review"` or `"apply"`), `userEditedKeys`, `defaultValues`                                                                                                                                                                                                     | `prompt`, `setPrompt`, `attachments`, `addAttachment`, `removeAttachment`, `canFill`, `isFilling`, `error`, `foundNothing`, `fill`, `retry`, `cancel`, `proposals`, `pendingCount`, `acceptField`, `undoField`, `acceptAll`, `discardAll`, `turns`, `turnCount`, `isFollowUp`, `userEditedKeys`, `markUserEdited`, `unmarkUserEdited`, `aiFilledKeys`, `notices`, `dismissNotice`, `clearNotices`, `ambiguous`, `pickCandidate`, `dismissAmbiguous`, `canUndoApply`, `lastAppliedCount`, `undoApply`, `clearUndo`, `reset` |
| `useAiChat`           | `AiChatPanel`                       | `onSend`, `onApproveAction`, `onRejectAction`, `onEditAction`, `messages`, `defaultMessages`, `onMessagesChange`, `isStreaming`, `draft`, `onDraftChange`, `onStop`, `maxLength`                                                                                                                                                | `messages`, `draft`, `setDraft`, `send`, `stop`, `canSend`, `isStreaming`, `error`, `retry`, `dismissError`, `approveAction(id, { acknowledged })`, `rejectAction(id)`, `editAction(id)`                                                                                                                                                                                                                                                                                                                                   |
| `useFocusChain`       | `RecordForm`                        | `fields` (`name`, `multiline`, `disabled`, `isText`), `onDone`, `moveOnReturn`                                                                                                                                                                                                                                                  | `focused`, `focus`, `getInputProps(name)`, `getToolbarProps`                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `useFileField`        | `FileField`                         | `value`, `onValueChange`, `upload`, `read`, `onPickFiles`, `onBusy`, `accept`, `multiple`, `maxFiles`, `disabled`                                                                                                                                                                                                               | `items`, `isBusy`, `notice`, `dismissNotice`, `canAdd`, `addFiles`, `isPicking`, `pickFiles`, `removeFile`, `retryUpload`, `retryRead`, `getPreviewUrl`                                                                                                                                                                                                                                                                                                                                                                    |
| `useUnsavedChanges`   | A screen with a draft               | `isDirty` as the first argument, then `confirm`, `onLeave`, `isActive`                                                                                                                                                                                                                                                          | `isDirty`, `isBlocking`, `isConfirming`, `confirmLeave`, `leave`, `stay`, `allowLeave`                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `useRecordActions`    | `RecordShell`                       | `actions`, `dirty`, `busy`, `dirtyMessage`, `confirmDiscard`, `onError`, `limits`                                                                                                                                                                                                                                               | `footer`, `bar`, `menu`, `run`, `pendingId`, `discardDialog`                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `useKeyboardShortcut` | Your own screen                     | keys and what to run, then `enabled`, `allowInInputs`, `allowInOverlays`, `allowRepeat`                                                                                                                                                                                                                                         |

```tsx
const crew = useSelect({ options: crews, defaultValue: "mechanical" });

<Pressable {...crew.getTriggerProps()} aria-label="Crew">
  <Text>{crew.selectedOption?.label ?? "Pick a crew"}</Text>
</Pressable>;
{
  crew.isOpen && (
    <View {...crew.getListProps()} aria-label="Crews">
      {crew.options.map((option, index) => (
        <Pressable key={option.value} {...crew.getOptionProps(index)}>
          <Text>{option.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
```

- Spread the `get…Props()` results. They carry roles, state and keyboard handling.
  Add your own `aria-label` and a visible style for `highlightedIndex`.
- To drive a `Dialog`, `Drawer` or `BottomSheet` with `useDisclosure`, set
  `closeOnEscape: false`. They already close on Escape.
- `useDisclosure` does not trap focus. Use `Dialog` for anything modal.
- `handleSubmit()`, `confirm()`, `fill()`, `send()` and `approveAction()` resolve to
  `true` when the action worked.
- With `useHitlConfirm`, only a person's tap may call `setAcknowledged(true)`. The
  same goes for `acknowledged: true` in `approveAction`.

## Ban the AI look

Never:

- use gradients, glows, glass effects or decorative blobs
- use emoji as icons. Import from `lucide-react-native/icons/<name>`
- write hex values or font names in a screen. Read tokens
- put every item in its own bordered card
- add shadows to single cards. Only overlays float, unless the theme's recipe
  raises every card
- show two primary buttons in one view
- use status colors for decoration

Always:

- lead with one clear title, then the numbers or the list people came for
- group with whitespace and hairlines first, and a `Card` second
- set amounts, dates and counts with `tabular`, right-aligned in columns
- write specific labels: "Archive request", not "Submit" or "OK"
- pair a status color with a word
- design the empty, loading and error states
- check the screen at 390px and 1440px, in a light and a dark preset

## Tokens

```tsx
import { createThemedStyles } from "@phouse/ui";

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  panel: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    padding: spacing.lg,
  },
}));
```

Call `createThemedStyles` at module level and the hook it returns inside the
component. Use `useTheme()` for `colors`, `radii`, `spacing`, `typeScale`, `fonts`,
`density`, `borders`, `shadows`, `motion`, `isDark`, `presetName`, `setPreset`,
`appearance` and `setAppearance`. Turn a shadow into a style with
`getShadowStyle(shadows.md)`, and a density into sizes with
`getDensityScale(density)`. The exported `radii`, `spacing` and
`typeScale` are the defaults. They ignore custom themes, so do not style with them.

| Group    | Tokens                                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------------------- |
| Surfaces | `canvas` (page), `surface` (cards), `surfaceRaised` (overlays), `surfaceSubtle` (insets)                         |
| States   | `surfaceHover`, `surfacePressed`                                                                                 |
| Lines    | `border`, `borderStrong` (fields), `controlBorder` (checkboxes)                                                  |
| Ink      | `text`, `textMuted`, `textSubtle`, `textInverse`                                                                 |
| Accent   | `accent`, `accentHover`, `accentPressed`, `onAccent`, `accentSoft`, `accentText`, `focusRing`                    |
| Success  | `success`, `successText`, `successSoft`                                                                          |
| Warning  | `warning`, `warningText`, `warningSoft`                                                                          |
| Danger   | `danger`, `dangerHover`, `dangerPressed`, `onDanger`, `dangerText`, `dangerSoft`                                 |
| Backdrop | `overlay`                                                                                                        |
| Spacing  | `xxs` 2, `xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 24, `xxl` 32, `xxxl` 48                                          |
| Radii    | `sm` 4, `md` 6 (controls), `lg` 10 (containers), `xl` 16 (sheets), `full`                                        |
| Borders  | `borders.width` 1, `borders.strongWidth` 2                                                                       |
| Shadows  | `shadows.none`, `sm`, `md`, `lg`                                                                                 |
| Motion   | `motion.duration`, `easing`, `spring`, `scale`, `distance`                                                       |
| Layout   | `breakpoints.wide` 768 (tables, overlays), `desktop` 960 (sidebar), `large` 1200. Read them with `useBreakpoint` |

For colored text use `accentText` or `dangerText`. `accent` and `danger` are fills.

Presets: `executiveLight` (default), `executiveDark`, `warmLight`, `warmDark`,
`midnight`.

## Components

| Component                                         | Use it for                                            | Key props                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell`                                        | The frame around an app                               | `mode`, `sections`, `activeId`, `onSelectItem`, `brand`, `footer`, `title`, `actions`, `topSlot`, `hideTopBar`, `sidebarBreakpoint`, `chromeDataSet`, and the search and `footerItems` of `SideMenu`                                                                                                                                                                                                                                                                                                                                   |
| `AppShellMenuButton`                              | The menu button in a screen's own header              | `aria-label`, `style`. It draws nothing beside a sidebar                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `SideMenu`                                        | The menu alone, in your own frame                     | `sections`, `activeId`, `onSelectItem`, `brand`, `footer`, `collapsed`, `topSlot`, `openSections`, `onOpenSectionsChange`, `searchable`, `searchValue`, `onSearchChange`, `footerItems`                                                                                                                                                                                                                                                                                                                                                |
| `ScreenHeader`                                    | A screen's title, way back and actions                | `title`, `count`, `subtitle`, `phoneSubtitle`, `leading`, `breadcrumbs`, `back`, `badges`, `actions`, `aiAction`, `maxSlots`, `region`, `titleNumberOfLines`, `badgesPosition`, `announceSubtitle`, `backIcon`                                                                                                                                                                                                                                                                                                                         |
| `ActionMenu`                                      | Actions behind one "More" button                      | `actions`, `label` or `aria-label`, `icon`, `variant`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `Text`                                            | All text                                              | `variant` display, title, section, body, control, label, caption, mono; `tone`; `tabular`                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `Heading`                                         | Page outline                                          | `level` 1 to 4                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `Button`                                          | Actions                                               | `variant` primary, secondary, outline, ghost, danger; `size`; `loading`; `leftIcon`, `href`, `aria-pressed`, `pressed`, `tone="danger"`, `title`, `stopPropagation`                                                                                                                                                                                                                                                                                                                                                                    |
| `IconButton`                                      | Compact actions                                       | `icon`, `aria-label` (required), `href`, `pressed`, `tone="danger"`, `title`, `stopPropagation`                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `Card`, `CardHeader`, `CardContent`, `CardFooter` | One bounded group                                     | `variant` default, subtle, flat; `padding`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `Badge`                                           | Status                                                | `tone`, `dot`, `size`, `variant="dot"`, `icon`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `Avatar`                                          | A person's or a thing's face                          | `name` (required), `uri`, `icon`, `children`, `size` xs, sm, md, lg; `shape` circle, rounded; `tone`, `status`, `statusLabel`, `aria-label`                                                                                                                                                                                                                                                                                                                                                                                            |
| `Sparkline`                                       | A trend in a cell or beside a figure                  | `values`, `tone`, `color`, `area`, `width` (96, or "fill"), `height`, `min`, `max`                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `TimeSeriesChart`                                 | Lines or bars over time                               | `aria-label` (required), `series`, `variant` line, bar; `area`, `height`, `min`, `max`, `formatValue`, `formatTime`, `loading`, `empty`                                                                                                                                                                                                                                                                                                                                                                                                |
| `MarkdownView`                                    | Markdown from a comment or description                | `value`, `onLinkPress`, `links`, `prepare`, `selectable`, `renderTableCell`                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `CommandPalette`                                  | Finding and running any command                       | `visible`, `onClose`, `commands` with `group`, `icon`, `badge`, `shortcut`, `keywords`, `disabled`; `title`, `searchPlaceholder`, `emptyText`                                                                                                                                                                                                                                                                                                                                                                                          |
| `Input`                                           | One line of text                                      | `label`, `helperText`, `error`, `size`, `clearable`, `leftIcon`, `leftSlot`, `rightSlot`                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `TextArea`                                        | Several lines of text                                 | `label`, `helperText`, `error`, `rows`, `autoGrow`, `maxAutoGrowHeight`. It has no icon, slot or clear button                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `Select`                                          | One of many. Popover or bottom sheet                  | `options` with `description`, `meta` and `group`; `searchable`                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `Combobox`                                        | One or more of many, from a server                    | `multiple`, `value`, `options` or `searchFn`, `selectedOptions`, `onCreate`, `validValues`, `fieldError`                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `DateField`                                       | One day, as `YYYY-MM-DD`                              | `value`, `onValueChange`, `min`, `max`, `today`, `clearable`, `stepper`                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `TimeField`                                       | One time, as 24-hour `HH:mm`                          | `value`, `onValueChange`, `stepMinutes`, `min`, `max`, `startAt`                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `DateRangeFilter`                                 | A range of days. Either side can stay open            | `value` `{ start, end }`, `mode` range, day, anchor; `presets`, `stepper`, `stepDays`, `today`                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `Calendar`                                        | A month in the page, without a field                  | `value` or `range`, `onValueChange`, `min`, `max`, `today`, `weekStartsOn`                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `Switch`                                          | A setting that applies at once                        | `label`, `description`, `hideLabel`, `value`, `onValueChange`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `Checkbox`                                        | A choice saved with a form                            | `label`, `hideLabel`, `description`, `hint`, `checked`, `indeterminate`, `onCheckedChange`                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `CopyField`                                       | Read-only copyable value                              | `label`, `value`, `monospace`, `masked`, `revealable`, `onCopy`, `copiedDurationMs`. No Copy button on phones without `onCopy` or a `clipboard` on `UIProvider`                                                                                                                                                                                                                                                                                                                                                                        |
| `RadioGroup`                                      | Single choice from visible options                    | `options` (`label`, `description`, `disabled`), `value`, `onValueChange` / `onChange`, `orientation` vertical, horizontal                                                                                                                                                                                                                                                                                                                                                                                                              |
| `StatStrip`                                       | Compact responsive KPI strip                          | `items` (`label`, `value`, `tone`, `hint`, `onPress`, `href`), `variant` surface, subtle, flat                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `CheckMark`                                       | The tick alone, in your own row or box                | `checked` true, false or "mixed"; `color`, `size`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `SegmentedControl`                                | 2 to 5 views of the same data                         | `options`, `value`, `aria-label`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `Tabs`                                            | Sibling sections                                      | `items` with `count`, `aria-label`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `Accordion`, `AccordionItem`                      | Sections that open under their headers                | Accordion: `multiple`, `value`, `defaultValue`, `onValueChange`, `headingLevel`. Item: `value`, `title`, `subtitle`, `icon`, `accessory`, `disabled`, `unmountOnCollapse`                                                                                                                                                                                                                                                                                                                                                              |
| `Collapsible`                                     | One part that opens and closes                        | `open`, `gap`, `slide`, `animateOnMount`, `unmountOnCollapse`, `onSettled`                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `Presence`                                        | Something that comes and goes                         | `visible`, `from`, `animateOnMount`, `spring`, `duration`, `onExited`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `FilterPills`                                     | One-tap filters                                       | `options`, `value` (`null` or `undefined` means all), `clearable` (clicking the active pill clears to `null`). With `multiple`, `value` is a list and `[]` means all                                                                                                                                                                                                                                                                                                                                                                   |
| `Dialog`                                          | One short task                                        | `visible`, `title`, `footer`, `noticeTray`, `footerDock`, `scrollRef`, `scrollEnabled`, `size` sm, md, lg, full; `busy`, `dirty`, `dirtyMessage`, `confirmDiscard`                                                                                                                                                                                                                                                                                                                                                                     |
| `Popover`                                         | Your own small panel beside a control                 | `aria-label` (required), `visible`, `onClose`, `anchor`, `size`, `align`, `measureKey`                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ConfirmDialog`                                   | A decision                                            | `variant` default, destructive, destructive-hitl; `confirmDisabled`, `loading`, `error`, `formatError`                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `DoubleConfirmDialog`                             | Deletes, payments, external sends                     | `acknowledgement` (required), and the rest of `ConfirmDialog`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `Drawer`                                          | Record detail. Bottom sheet below 768px               | `visible`, `title`, `width` (460), `docked` (non-modal side-by-side on desktop), `headerAccessory`, `footer`, `noticeTray`, `footerDock`, `scrollRef`, `scrollEnabled`, `hideHeader`, `size`, `scrollable`, `dirty`, `dirtyMessage`, `confirmDiscard`, `expandable` (off by default), `expanded`, `defaultExpanded`, `onExpandedChange`, `onExpand`, `expandHref`, `expandLabel`, `collapseLabel`                                                                                                                                      |
| `BottomSheet`                                     | A sheet at every width                                | Same as `Drawer`, without the expand props                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `useToast`                                        | Results that need no action                           | `show({ tone, title, description })`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `Banner`                                          | A message tied to nearby content                      | `tone`, `title`, `action`, `onDismiss`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `EmptyState`                                      | Nothing to show yet                                   | `icon`, `title`, `description`, `action`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `RecordTable`                                     | Lists of records. Cards below 768px                   | `rows`, `columns`, `filters`, `filterState`, `onRowPress`, `getRowHref`, `getRowLabel`, `getRowDepth`, `summaryRow`, `footerLabel`, `footer`, `loadMoreError`, `onRetryLoadMore`, `pageSize`, `mode`, `selectable`, `bulkActions`, `activeRowId`, `keepActiveRowVisible`, `onActiveRowChange`, `rowActions`, `rowActionsPlacement`, `display`, `onRefresh`, `refreshing`, `hideFooter`, `allowSortReset`, `responsiveBy`, `recordNoun`                                                                                                 |
| `RecordForm`                                      | Create and edit forms                                 | `schema`, `fields`, `sections`, `onSubmit` or `form`, `initialValues`, `defaultDraft`, `mode` create, edit; `pinnedFooter`, `renderLayout`, `formatError`, `extraDirty`, `onDirtyChange`, `afterSavePending`, `waitingFor`, `children`, `onAiFill`, `aiFill`, `keyboardToolbar`                                                                                                                                                                                                                                                        |
| `ResponsiveGrid`                                  | Cards in 1 to 4 columns                               | `columns` by `sm`, `md`, `lg`, `xl`; `gap`; `measure` window, container                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `FilterBar`                                       | Search, filter chips and "Clear all" above a list     | `facets` or `filters` (from `useFilterBar`), `presentation`, `activeFilters`, `searchDebounceMs`, `resultCount`, `searchable`, `searchPlaceholder`, `chipLayout`, `trayLabel`, `actions`                                                                                                                                                                                                                                                                                                                                               |
| `SearchableFilter`                                | One toolbar chip that opens a list to search and tick | `label`, `value`, `onValueChange`, `options` or `searchFn`, `selectAll`, `hasMore`, `onLoadMore`, `onCreate`, `multiple` (on by default)                                                                                                                                                                                                                                                                                                                                                                                               |
| `RecordDetailView`                                | One record, in a `Drawer` or a page                   | `title`, `subtitle`, `subtitleHref`, `onSubtitlePress`, `breadcrumbs`, `leading`, `status`, `badge`, `badges`, `aiAction`, `primaryAction`, `secondaryActions` (`priority`, `href`, `destructive`), `overflowActions`, `headerExtra` (non-action content only), `metadata` (`fullWidth`, `name`, `format`), `schema`, `tabs` (`badge`), `unmountInactiveTabs`, `loading`, `missing`, `missingMessage`, `error`, `onRetry`, `scrollRef`, `scrollEnabled`, `footer`, `expandable` (on by default) and the other expand props of `Drawer` |
| `RecordShell`                                     | A `RecordDetailView` with one list of actions         | `actions`, `dirty`, `busy`, `save` (`onSave`, `onDiscard`, `blocked`, `secondarySave`, `summary`), `summary`, `dirtyMessage`, `confirmDiscard`, `onActionError`, `limits`, and the other props of `RecordDetailView`                                                                                                                                                                                                                                                                                                                   |
| `RecordActionBar`                                 | A record's visible actions, in your own frame         | `placement` (`"bar"` or `"footer"`), `actions`, `run`, `pendingId`, `busy`, `summary` (footer only)                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `RecordActionMenu`                                | A record's other actions, in your own frame           | `actions`, `run`, `pendingId`, `busy`, and the other props of `ActionMenu`                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `RecordSaveBar`                                   | Save and Discard, only while there are edits          | `dirty`, `onSave`, `onDiscard`, `busy`, `disabled`, `blocked`, `secondarySave`, `summary`, `saveLabel`, `discardLabel`                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ActivityTimeline`                                | What happened to a record                             | `items` with `title`, `time`, `tone`, `dateGroup`, `badge`, `detail`, `onPress`, `href`; `hasMore`, `onLoadMore`, `loadingMore`, `loadMoreError`, `totalCount`                                                                                                                                                                                                                                                                                                                                                                         |
| `AiFillBar`                                       | Pasted text to field values, in your own form         | `fill` (from `useAiFormFill`), `samples`, `onPickAttachment`, `renderAttachmentAction`, `collapsible`, `expanded`, `defaultExpanded`, `onExpandedChange`, `submitOnEnter`                                                                                                                                                                                                                                                                                                                                                              |
| `AiChatPanel`                                     | An assistant that asks before it acts                 | `onSend`, `onApproveAction`, `suggestions`, `draft`, `onDraftChange`, `onStop`, `maxLength`, `onAskAgainAction`, `presentation` embedded, overlay                                                                                                                                                                                                                                                                                                                                                                                      |
| `HitlActionCard`                                  | One proposed action, outside a chat                   | `action`, `onApprove`, `onReject`, `collapseDetails`, `diffs`, `warnings`, `onEdit`, `editLabel`, `resultLink`, `retryable`, `outcomeDetail`, `dismissLabel`, `onAskAgain`, `askAgainLabel`                                                                                                                                                                                                                                                                                                                                            |
| `KeyboardSafeView`                                | A phone screen with fields                            | `footer`, `onRefresh`, `scrollable`, `scrollProps`, `safeArea`                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `KeyboardStickyFooter`                            | A Save bar or composer above the keyboard             | `safeArea`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `KeyboardToolbar`                                 | The iOS bar above the keyboard                        | `id`, `onPrevious`, `onNext`, `onDone`, `doneLabel`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `AuthScreen`                                      | Sign-in with an emailed code                          | `brand`, `onSendCode`, `onVerify`, `onPasskey`, `footer`, `initialEmail`, `codeLength`, `minCodeLength`, `passkeyAutofill`, `resendSeconds`                                                                                                                                                                                                                                                                                                                                                                                            |
| `OtpInput`                                        | A code from an email or text                          | `value`, `onValueChange`, `onComplete`, `length`, `minLength`, `label`, `error`, `autoFocus`                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `PasskeyList`                                     | Someone's passkeys                                    | `passkeys`, `onAdd`, `onRemove`, `onRename`, `error`, `onRetry`                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `FileField`                                       | Files that upload right away                          | `value`, `onValueChange`, `upload`, `read`, `onBusy`, `accept`, `multiple`, `maxFiles`, `onPickFiles`                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `Skeleton`                                        | The shape of what is loading                          | `variant` rect, text, circle, card; `width`, `height`, `radius`, `lines`, `aria-label`                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `LoadMore`                                        | More rows under your own list                         | `loadedCount`, `totalCount`, `hasMore`, `onLoadMore`, `loading`, `error`, `onRetry`, `hideRetry`                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `SettingsGroup`, `SettingsRow`                    | A settings page                                       | Group: `title`, `description`, `footer`. Row: `label`, `description`, `icon`, `value`, `accessory`, `onPress`, `href`, `destructive`, `error`                                                                                                                                                                                                                                                                                                                                                                                          |
| `ThemeSelector`                                   | System, light or dark                                 | `value`, `onValueChange`, `size`, `fullWidth`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `McpConnectionsPanel`                             | AI apps connected to an account                       | `endpointUrl`, `status`, `clients`, `onRevoke`, `onCopy`, `loading`, `error`, `onRetry`                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `OAuthConsentCard`                                | Agreeing to another app's access                      | `client`, `scopes`, `account`, `onApprove`, `onDeny`, `confirmFor` elevated, destructive, never                                                                                                                                                                                                                                                                                                                                                                                                                                        |

Pass icons as components: `leftIcon={Plus}`, not `leftIcon={<Plus />}`.

Table width helpers (`columnFloors`, `getColumnFloor`, `getTableLayout`, `TableLayout`)
are re-exported from `@phouse/ui` so downstream code and tests never import internal paths.

## Patterns

### Buttons and badges

```tsx
<IconButton
  icon={Star}
  aria-label="Star this job"
  title="Star this job"
  pressed={isStarred}
  stopPropagation
  onPress={toggleStar}
/>
<Button variant="outline" tone="danger" onPress={askToDelete}>
  Delete draft
</Button>
<Badge variant="dot" tone="warning">Waiting</Badge>
```

- `onPress` gets the press event. A function with another optional argument needs a wrapper:
  `onPress={() => reload()}`.
- `stopPropagation` keeps a press on the button, even while it is disabled or loading. Set
  it on every button inside a row or card that opens on press.
- `pressed` is for a button that stays on or off. It looks held down while on.
  `aria-pressed` on a `Button` only tells screen readers.
- `title` is the browser's tooltip. Phones have none, so never put needed words only there.
- `tone="danger"` turns `outline`, `ghost` and `secondary` red. Use the `danger` variant for
  the one button that deletes.
- `Badge variant="dot"` has a colored dot and plain words, for a status on every row. An
  `icon` takes the place of the dot. The default is `"pill"`.

### App shell and side menu

```tsx
const sections: SideMenuSection[] = [
  { items: [{ id: "/", label: "Today", icon: House, href: "/" }] },
  {
    title: "Work",
    items: [
      { id: "/jobs", label: "Jobs", icon: HardHat, href: "/jobs", badge: 12 },
    ],
  },
];

<AppShell
  brand={<SideMenuBrand mark={<Logo />} name="Acme" subtitle="Field ops" />}
  sections={sections}
  activeId={pathname}
  onSelectItem={({ id }) => router.navigate(id)}
  footer={<AccountSummary />}
  title="Jobs"
  collapsible
>
  <Slot />
</AppShell>;
```

- `mode="responsive"` (default) shows a 248px sidebar from 960px and a hamburger
  menu below it. `"drawer"` and `"sidebar"` keep one layout at every width.
- The drawer closes with its X, the backdrop, Escape, the Android back button or
  a chosen item. Set `closeOnSelect={false}` to keep it open.
- The shell owns the drawer unless you pass `open` and `onOpenChange`. The rail
  works the same way with `collapsed` and `onCollapsedChange`.
- `collapsible` adds the icon rail button, so give every item an `icon`. Custom
  `brand` and `footer` content must fit 64px. Read `useSideMenu().collapsed` to
  switch to a compact form. `SideMenuBrand` already does.
- Set `collapsible: true` on a section to make its title open and close its items. Add
  `defaultOpen: false` to start closed. It opens by itself when its item becomes the
  active one. The rail always shows every item.
- Set `href` on web routes so people can open them in a new tab.
- Below 960px, keep `actions` to one compact control.
- Use `Drawer` for record detail. It opens from the right.
- To embed a shell in a page, wrap it in `<PortalProvider contained>` inside a
  box with a height and `overflow: "hidden"`.
- `topSlot` sits between the brand and the items, for a search or a site switch. It does
  not scroll. The icon rail hides it, and what someone typed stays.
- `openSections` with `onOpenSectionsChange` controls which `collapsible` sections are
  open. The keys are section `id`s, or else titles: `{ work: true, office: false }`. A
  section you leave out follows `defaultOpen`. Use it to save the choice, or to open every
  section while someone searches. You also get a call when the active item moves into a
  closed section.
- `count` or `badge` on a section shows beside its title, also while the group is closed.
  `badge` wins. The icon rail has no titles, so it leaves them out.
- `searchable` adds a search under `topSlot`. It looks at item labels and group titles, and
  opens closed groups while someone types. Control it with `searchValue` and
  `onSearchChange`. The rail hides it and shows every item.
- `footerItems` are items that stay at the bottom, above `footer`, such as Settings. The
  search leaves them alone. `findSideMenuItem` does not look in them.
- `sidebarBreakpoint` changes the 960px of `"responsive"`.
- `chromeDataSet={{ print: "hide" }}` puts `data-print="hide"` on the sidebar, the drawer,
  its backdrop and the top bar, on the web. Hide them in your own CSS:
  `@media print { [data-print="hide"] { display: none } }`.

**One header instead of two.** By default a phone shows the shell's top bar above the
screen's own header. To keep only the screen's, hide the bar and put the menu button in
the header:

```tsx
<AppShell sections={sections} activeId={pathname} hideTopBar>
  <ScreenHeader title="Jobs" leading={<AppShellMenuButton />} />
</AppShell>
```

- `hideTopBar` leaves the bar out at every width, with its `title` and `actions`. Every
  screen then needs an `AppShellMenuButton`, or phones have no way to the menu. Your
  screens also keep clear of the status bar without it.
- `AppShellMenuButton` draws nothing beside a sidebar, so no check is needed.
- For your own button, `useAppShell()` returns `mode` (`"drawer"` or `"sidebar"`),
  `collapsed` (true for the icon rail), `drawerOpen`, `openDrawer`, `closeDrawer`,
  `toggleDrawer` and `toggleCollapsed`. It works inside the menu too. Outside a shell it
  reports a sidebar, and its functions do nothing.

### Table

```tsx
const columns: RecordColumn<Invoice>[] = [
  { key: "title", header: "Invoice", value: (r) => r.title, mobile: "title" },
  {
    key: "status",
    header: "Status",
    value: (r) => r.status,
    render: (r) => <Badge tone="success">{r.status}</Badge>,
    mobile: "status",
  },
  {
    key: "amount",
    header: "Amount",
    type: "number",
    kind: "money",
    value: (r) => r.amount,
    format: (r) => formatCurrency(r.amount),
    mobile: "value",
  },
];

<RecordTable
  aria-label="Invoices"
  rows={invoices}
  columns={columns}
  getRowId={(r) => r.id}
  onRowPress={openInvoice}
/>;
```

Set `type` so sorting compares numbers and dates correctly. Set `mobile` on each
column to place it on phone cards. If `render` shows extra text, return it from
`searchText` so search finds it.

```ts
type RecordColumnKind = "text" | "date" | "number" | "money" | "status";

type RecordColumn<Row> = QueryColumn<Row> & {
  header: string;
  render?: (row: Row) => ReactNode;
  renderMobile?: (row: Row) => ReactNode;
  sortable?: boolean;
  align?: "left" | "right";
  kind?: RecordColumnKind;
  width?: number;
  flex?: number;
  minWidth?: number;
  emphasis?: "strong" | "default" | "muted";
  mobile?: "title" | "value" | "subtitle" | "status" | "meta" | "hidden";
  mobileLabel?: string;
  hideable?: boolean;
  defaultHidden?: boolean;
};
```

**Widths.** Columns share the table's width by `flex`, but never get narrower than their
kind needs. When they do not all fit, the table scrolls sideways, and the browser fades
the edge that has more.

| Kind                           | Narrowest width             |
| ------------------------------ | --------------------------- |
| The title, or the first column | 200                         |
| `text`                         | 120, up to 160 by `flex`    |
| `number`                       | 120                         |
| `money`                        | 136                         |
| `date`                         | 116, up to 192 by its text  |
| `status`                       | 120, up to 204 by its label |

- `kind` follows `type`, and `mobile: "status"` makes a `status`. Set `"money"` yourself.
- `minWidth` replaces the number in the table above. `width` is exact, so use it only for
  something that never grows.
- A long header also makes its column wider.
- The first column is medium weight in full ink, and the others are muted. Change that
  with `emphasis`. What `render` returns keeps its own look.

**Cards.** A card has three lines:

1. `title` on the left and `status` on the right.
2. Every `subtitle`, such as the site and the lead.
3. Every `meta`, such as the number and the date, and `value` on the right.

- Cards draw `renderMobile`, or else `render`, or else the plain value. So a red overdue
  date stays red. Return text such as `"2.00 h"` or a node.
- `meta` values start with the column's header. Set `mobileLabel` for other words, or
  `mobileLabel: ""` for none. A label that only repeats the status is left out.
- Put each filter's value on the card, so people see why a record matched.
- The line above the cards shows the count and the sort. A list that loads page by page
  has its count at the bottom instead. A press on the sort opens the `FilterBar` sheet, or
  a list of its own without a bar.

### Table links, groups and totals

```tsx
<RecordTable
  aria-label="Profit and loss"
  rows={accounts}
  columns={columns.map((column) => ({ ...column, sortable: false }))}
  getRowId={(r) => r.id}
  getRowLabel={(r) => `Open ${r.name}`}
  getRowHref={(r) => `/accounts/${r.id}`}
  onRowPress={(r) => router.push(`/accounts/${r.id}`)}
  getRowDepth={(r) => r.depth}
  summaryRow={{ name: "Net profit", amount: formatCurrency(net) }}
/>
```

- `getRowHref` makes each row or card a real link on the web. Ctrl, Cmd or middle click
  opens a new tab. A plain click runs `onRowPress`, or follows the link without one.
  Phones need `onRowPress`. A row that returns `undefined` is not a link.
- `getRowLabel` names a row for screen readers, also when the row does not open.
- `getRowDepth` indents the title by 20px per level, or the card by 16px for up to 4
  levels. 0 is the top. The table does not sort groups for you: send the rows in order and
  turn sorting off.
- `summaryRow` holds totals by column key, as text or nodes. It sits under the rows, or on
  a last card. The table never adds anything up. With pages, say whether a total covers the
  loaded rows or all of them.

### The end of a table

A table that loads page by page ends in one bar. The count is on the left, and what to do
next on the right. On phones the bar is under the cards.

| State                              | Left                        | Right                |
| ---------------------------------- | --------------------------- | -------------------- |
| More to load, with `totalCount`    | "Showing 60 of 142 records" | "Load more"          |
| More to load, without `totalCount` | "60 records loaded"         | "Load more"          |
| `loadingMore`                      | The same count              | "Load more", busy    |
| `loadMoreError`                    | The same count              | The message, "Retry" |
| Everything is here                 | "60 records"                | Nothing              |

What shows in the bar, first match wins:

1. `footer`. Your own content replaces the whole bar: the count, "Load more", the error and
   "Retry". Add what you still need. `null`, `undefined` and `false` count as no footer.
2. `footerLabel`. It replaces only the words of the count, as in
   `"60 workouts · 30 of 95 days"`. The right side stays.
3. The default count, in the words of `recordNoun`.

`hideFooter` leaves out all of it, also your own `footer`, and the count above phone cards.
"Load more" goes with it, so use it for a short list that is all here.

On the right, `loadMoreError` wins over `loadingMore` and "Load more". Its "Retry" is busy
during `loadingMore`, and calls `onRetryLoadMore`, or else `onLoadMore`. `summaryRow` is not
part of the bar. It stays above it, and above a custom `footer`.

- `loadMoreError` is for the next page. `error` is for the list itself and shows above it.
- Do not put a `LoadMore` under a `RecordTable`. It is for lists you draw yourself.
- **Slots:** `summaryRow`, `summaryText`, `footer` (the bar), `summary` (the count),
  `loadMore` (the button), `loadMoreError` and `footerContent` (around your own `footer`).

### Sort, width and words of a table

```tsx
<RecordTable
  {...table}
  allowSortReset
  responsiveBy="container"
  recordNoun={{ singular: "entry", plural: "entries" }}
/>
```

- `allowSortReset` makes a third press on a column end its sort. `onSortChange` gets `null`,
  and the rows go back to the order of `rows`, or your server's own. Cards get a "Default
  order" choice.
- `responsiveBy="container"` changes to cards when the table itself is under 768px, such as
  in a side pane. The default, `"viewport"`, looks at the window.
- `recordNoun` replaces "record" in the count and messages, and on the button of the phone
  filter sheet. One word gets an "s". Pass both when that is wrong.
- A column's `minWidth` always wins over the width its `kind` asks for. Set `minWidth: 64`
  for a short code or unit, so the table does not scroll sideways. A long header is then cut
  off.

### Column choices and the cards view

```tsx
const display = useTableDisplay({ columns, storageKey: "invoices" });

<RecordTable {...table} columns={columns} display={display} />;
```

```ts
type TableView = "table" | "cards";

type TableDisplayStorage = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => unknown;
};

type UseTableDisplayOptions<Row> = {
  columns: readonly RecordColumn<Row>[];
  storageKey?: string;
  storage?: TableDisplayStorage;
  defaultView?: TableView;
};
```

- It adds a "Columns" button and a table or cards switch. With a `FilterBar` they sit in
  its toolbar, and in its sheet on phones.
- The title is always shown. `hideable: false` locks another column, and
  `defaultHidden: true` starts one hidden. "Reset to defaults" goes back to that.
- Until someone picks a view, wide screens show a table and phones show cards.
- `storageKey` saves the choices. Browsers use `localStorage`. On a phone they last until
  the app closes, unless you pass a store: `storage: AsyncStorage` fits as it is. Keep
  the store outside the component, so it stays the same object.

### Refreshing a list

```tsx
<KeyboardSafeView onRefresh={reload}>
  <RecordTable {...table} onRefresh={reload} refreshing={isRefreshing} />
</KeyboardSafeView>
```

- On iOS and Android, `KeyboardSafeView` adds pull to refresh with React Native's
  `RefreshControl`. Return a promise from `onRefresh`, and the spinner stays until it
  settles.
- Everywhere else, `RecordTable` shows a refresh button in the toolbar.
- `refreshing` keeps the current rows and says "Updating".

### Table from a server

```tsx
<RecordTable
  aria-label="Jobs"
  mode="server"
  rows={loadedRows}
  columns={columns}
  getRowId={(r) => r.id}
  search={search}
  onSearchChange={setSearch}
  sort={sort}
  onSortChange={setSort}
  totalCount={480}
  hasMore={hasMore}
  onLoadMore={loadNextPage}
  loading={isFirstLoad}
  refreshing={isRefreshing}
  loadingMore={isLoadingPage}
  loadMoreError={pageError}
  onRetryLoadMore={loadNextPage}
  error={error}
  onRetry={retry}
/>
```

- `mode="server"` shows `rows` as they come. The table only reports what people ask for.
- Keep passing the loaded rows while a refresh runs or after it fails. The table shows
  the error above them. Without rows, the error fills the table.
- With TanStack Query, `useServerRecordTable` in app-kit does all of this.

### Selection and the open row

```tsx
<RecordTable
  {...table}
  selectable
  selectedIds={ids}
  onSelectedIdsChange={setIds}
  bulkActions={[
    { id: "assign", label: "Assign", onPress: assign },
    {
      id: "delete",
      label: "Delete",
      destructive: true,
      onPress: confirmDelete,
    },
  ]}
  activeRowId={openId}
  rowActions={(r) => (
    <ActionMenu variant="ghost" size="sm" actions={actionsFor(r)} />
  )}
/>
```

- `tone: "accent"` on a bulk action fills it in the accent color. Use it once, for what
  people mostly came for. `tone: "danger"` looks and sorts like `destructive`.
- Each bulk action gets the ticked ids. "Select all" ticks the visible rows only.
- The bulk bar shows at the bottom of the screen after the first tick. On iOS and Android
  it floats above the Home Indicator, so put the table in a `KeyboardSafeView`.
- `activeRowId` marks the record that is open beside the list. `keepActiveRowVisible`
  scrolls to it when it changes.
- `onActiveRowChange` turns on the Up and Down keys while a row has the focus. It gets the
  id of the next row, so set `activeRowId` to it. Fields, buttons and menus in a row keep
  their own keys. Both props only work in a browser.
- On cards, `rowActions` sit in the top corner, past the padding. With
  `rowActionsPlacement="inline"` they are centered at the end, inside the padding.
- Put row buttons in `rowActions`, never in a column's `render`. A button inside a row
  that opens is a button inside a button. `useInsidePressable()` tells your own cell
  whether it sits in one.

### Screen header

```tsx
<ScreenHeader
  title="Jobs"
  back={{ label: "Back to sites", onPress: goBack }}
  count={48}
  badges={<Badge tone="warning">3 late</Badge>}
  actions={[
    { id: "new", label: "New job", icon: Plus, priority: 10, onPress: addJob },
    { id: "export", label: "Export", onPress: exportJobs },
    {
      id: "delete",
      label: "Delete list",
      destructive: true,
      onPress: confirmDelete,
    },
  ]}
  aiAction={{ id: "ask", label: "Ask AI", onPress: openAssistant }}
/>
```

- The highest `priority` actions are buttons. The rest go behind "More", destructive
  ones last. `maxSlots` sets how many: 1 on phones, 3 on tablets and 4 on wide screens
  by default. Pass a number, or `{ phone, tablet, desktop }`.
- `count` is a small badge beside the title, for the number of records.
- Phones keep `subtitle` to one line. Set `phoneSubtitle` to `"full"` to show it all, or to
  `"hidden"` to leave it out.
- The assistant never moves into "More". On phones, actions with an `icon` lose their
  words.
- `titleNumberOfLines={2}` gives a long title a second line instead of cutting it off.
- `badgesPosition="below"` moves `badges` and `count` to a line under the title. `"auto"`
  does so only when the header is narrow.
- `announceSubtitle` makes screen readers say the subtitle when it changes. Use it for live
  facts, such as "12 of 48 match", and not for one that changes every second.
- `backIcon="close"` shows an × named "Close", for a pane or a sheet.
- `leading` goes before the back button and the title, such as an `AppShellMenuButton`.
- `breadcrumbs={[{ label: "Sites", href: "/sites", onPress: openSites }]}` shows the way
  here above the title. Leave the screen itself out. With an `href` it is a real link on
  the web, and phones need `onPress`. An item with neither is plain text.

### Dates and times

```tsx
<DateField label="Due" value={due} onValueChange={setDue} today={serverToday} clearable />
<TimeField label="Arrival" value={time} onValueChange={setTime} min="07:00" max="18:00" />
<DateRangeFilter label="Due" value={range} onValueChange={setRange} today={serverToday} />
```

- A date is the text `YYYY-MM-DD`. Never pass it through `new Date()`, which can move
  it a day. Use the exported `addDays`, `getDaysBetween`, `formatDateOnly` and friends,
  also available without React from `@phouse/ui/utils/dateOnly`.
- A time is 24-hour `HH:mm`. People see "2:05 PM", without dots.
- `DateRangeFilter` has arrows beside it. They move by one day for `mode="day"` and
  `"anchor"`, and by the length of a range. `stepDays={7}` moves by a week in every mode.
  `stepper={false}` hides the arrows. For your own, use
  `shiftDateRange(range, 1, 7)`.
- `today` defaults to the device's date. Pass your server's date where it matters.
- In a `RecordForm`, use `type: "date"` with `z.iso.date()` and `type: "time"` with
  `z.iso.time({ precision: -1 })`. A blank one becomes `null` if the schema allows only
  that.
- In a `FilterBar`, use `{ key, label, type: "dateRange", value: (r) => r.due }`.

### Combobox

```tsx
<Combobox
  multiple
  label="Crew"
  value={crewIds}
  onValueChange={setCrewIds}
  searchFn={(query, { signal }) => api.findPeople(query, signal)}
  selectedOptions={savedCrew}
  onCreate={addAndPickPerson}
/>
```

- Use `Select` for a short fixed list, and `Combobox` for records you search.
- Picks stay as chips while the search changes. `selectedOptions` names the ones a saved
  record came with.
- `onCreate` saves the record. Add its id to `value` there too, and its name to
  `selectedOptions`. `useAsyncCombobox` in app-kit does both.
- `searchFn` drops late answers for you. Or fetch yourself: pass `options`, `loading`,
  `error` and `onSearchChange`.
- When another field narrows the choices, pass `validValues`. Picks that no longer fit
  are removed and reported to `onPruneInvalid`.
- `error` is for the search. A validation message goes in `fieldError`.
- With `useCombobox`, `pinSelected` lists the picks first. The first `pinnedCount` of
  `options` are those picks.

### Form

```tsx
const VendorSchema = z.object({
  name: z.string().min(2, "Use at least 2 characters"),
  email: z.email(),
  limit: z.number().positive("Enter an amount above $0"),
});

<RecordForm
  schema={VendorSchema}
  fields={[
    { name: "name", label: "Vendor name", type: "text", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "limit", label: "Limit", type: "number", prefix: "$" },
  ]}
  onSubmit={saveVendor}
  submitLabel="Add vendor"
/>;
```

Rules and messages belong in the schema. `onSubmit` gets parsed, typed values.
Reject its promise to show a save error.

- Pass `formatError={(error) => string | undefined}` to show your server's words when a save fails. Without an answer, the form says "Your changes were not saved. Try again." With `form`, give it to the hook that made the form.
- Pass `extraDirty` when something outside `fields` changed, such as a picked file. It counts towards `isDirty` and `onDirtyChange`. Set it to false yourself after a save.
- `renderLayout` also gets `afterSavePending`, for a form that saved but still has a failed step to retry.
- A `kind: "custom"` field with `blankAsNull` submits `""` as `null` when the schema allows null, and so does an untouched one that may not be missing.
- `reset()` during a save unlocks the form and ignores how that save ends. `handleSubmit` then resolves to false.

- `useRecordForm` and `RecordForm` accept generic `<Schema, TValues>` with `RecordFormDraft<TValues>` holding `unknown` values, compared structurally with `areValuesEqual`.
- Define custom controls with `kind: "custom"` (and optional `defaultValue`, `formatValue`, and `renderField`), or pass a form-level `renderField`.
- Set `fullWidth: true` on fields that should span all columns when `columns` is set.
- Pass `sections` (`{ title?, fields, collapsed? }[]`) to group fields under titled headers or collapsible toggles. Each section's `fields` accepts either field names referencing `fields` or inline `RecordFormField` entries; a collapsed section opens automatically when submission fails validation on one of its fields.
- Pass `scrollRef` and `scrollEnabled={false}` when embedding a drawing or signature pad.
- Pass `footerSlot` to place extra status or actions beside Save/Cancel.

Fields can depend on each other, on the mode and on your server:

```tsx
type Values = z.input<typeof QuoteSchema>;
const fields: RecordFormField<keyof Values & string, Values>[] = [
  {
    name: "clientId",
    label: "Client",
    type: "select",
    options: clients.data ?? [],
    loading: clients.isFetching,
    optionsError: clients.error && "Clients did not load.",
    onRetryOptions: clients.refetch,
    disabledOnEdit: true,
  },
  {
    name: "siteId",
    label: "Site",
    type: "select",
    options: sites,
    after: "clientId",
  },
  {
    name: "poNumber",
    label: "PO number",
    type: "text",
    when: ({ billing }) => billing === "po",
  },
  {
    name: "deposit",
    label: "Deposit",
    kind: "money",
    note: "Due when they sign.",
  },
  {
    name: "lines",
    label: "Line items",
    kind: "rows",
    rowLabel: "Line",
    minRows: 1,
    reorderable: true,
    fields: [
      { name: "text", label: "Description", type: "text" },
      { name: "amount", label: "Amount", kind: "money" },
    ],
  },
];

<RecordForm
  schema={QuoteSchema}
  fields={fields}
  mode={quote ? "edit" : "create"}
  initialValues={quote}
  defaultDraft={{ deposit: settings.data?.depositCents }}
  onSubmit={save}
  renderLayout={({ body, footer, isDirty }) => (
    <Drawer
      visible={open}
      onClose={close}
      title="Quote"
      dirty={isDirty}
      footerDock={footer}
    >
      {body}
    </Drawer>
  )}
/>;
```

- `when` hides a field while it is false. A hidden field is not checked and saves as
  `undefined`, or as `null` when the schema only allows that. Make it `.optional()`, so its
  type says so and a `.refine()` expects it. What someone typed comes back with the field.
- `after` clears a field when one it depends on changes. AI fill keeps what a person typed.
  A locked field, with `disabled` or `disabledOnEdit`, is never cleared.
- `kind: "money"` holds whole cents without rounding. Check it with `z.number().int()`.
  `initialValues`, `defaultDraft` and a number from AI are cents too. Use `parseCents` and
  `formatCents` in your own controls.
- `loading`, `optionsError` and `onRetryOptions` work on `type: "select"` and
  `type: "combobox"`. For a long list, use `combobox` with `searchFn`, and name the saved
  choice in `selectedOptions`.
- `note` stays under the field, also beside an error. As a function it gets the values and
  the mode. `helperText` makes way for an error.
- `defaultDraft` may arrive late. It fills in fields that neither a person nor AI has set,
  and does not count as unsaved. It is not used with `mode="edit"` or after a save. Undoing
  an AI suggestion lets the default in again. If you wrap `setValue`, pass its third
  argument on for this.
- `kind: "rows"` needs `z.array(z.object({ … }))`. Errors go to the right row. A row keeps
  values that it has no field for, such as an `id`. Its fields cannot use `when`, `after` or
  more rows. AI fill does not change locked fields in a row.
- `renderLayout` puts the footer in the `footerDock` of a `Drawer`, `Dialog` or
  `BottomSheet`. On a page, `pinnedFooter` keeps the buttons below fields that scroll, and
  the form then needs a parent with a height.
- `useOperationForm` in app-kit takes `mode` and `defaultDraft` too.

### Responsive layout

```tsx
const { breakpoint, isCompact } = useBreakpoint();

<ResponsiveGrid columns={{ sm: 1, md: 2, xl: 4 }} gap="md">
  {cards}
</ResponsiveGrid>;
```

`breakpoint` is `sm` below 768px, then `md`, `lg` from 960px and `xl` from 1200px.
A size you leave out uses the next smaller one. Set `measure="container"` for a grid
inside a drawer or a column.

### Filter bar with a table

```tsx
const filters = useFilterBar<Job>({
  facets: [
    { key: "status", label: "Status", options: statuses, multiple: true, value: (r) => r.status },
  ],
});

<FilterBar filters={filters} searchPlaceholder="Search jobs" />
<RecordTable aria-label="Jobs" rows={jobs} columns={columns} getRowId={(r) => r.id} filterState={filters} />
```

- Each filter is a chip that opens a list of checkboxes. A list with more than 7 options,
  or one from a server, also has a search field, a count and "Clear". Picks move to the top the next time the list opens or the search changes.
- Below 768px one button with a count opens a bottom sheet. It lists the filters, and each
  one opens inside the sheet with "Back". With a table below, "Sort by" comes first, and
  its columns and view come last. "Clear all" and "Done" stay at the bottom. With
  `resultCount`, "Done" becomes "Show 12 records".
- Chips that do not fit on one line wrap onto the next. In a bar narrower than 640px, as
  beside an open record, they show only an icon and a count, with the words in a tooltip. So
  give each facet an `icon`, or set `chipLayout`.
- `pinned: true` on a facet keeps it beside the phone's filter button, for the one that
  people change all the time. The sheet and its count leave it out.
- `defaultValue: "active"` on a single-choice facet is its normal choice. The filter starts
  there and clears back to it, and while there it is not counted, has no × and does not
  turn on "Clear all". For everything, add an option that every row holds, such as
  `value: (r) => [r.status, "all"]`.
- A `selection` you control, as with `useServerRecordTable`, is used as it is. Start it from
  `getDefaultSelection(facets)`, such as in `initialFilters`.
- `actions` puts your own buttons at the end of the toolbar, such as "New" and an
  `ActionMenu`. Phones have room for an `IconButton` or two.
- `filterState` replaces the table's own search box and its "Clear" button. The table still searches its
  columns, so leave `searchText` out.
- For your own list, set `searchText` and call `filters.filterRows(rows)`.

| Prop               | Values                                    | What it does                                                                                                                                                              |
| ------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `presentation`     | `"popover"` (default), `"pills"`          | `"pills"` lays every plain facet out in a row, on phones too. Dates and async facets stay chips                                                                           |
| `activeFilters`    | `"clear"` (default), `"chips"`            | `"clear"` shows an active filter once, on its own chip, with "Clear all" beside it. `"chips"` adds a line with one removable chip per value. Phones always have that line |
| `chipLayout`       | `"auto"` (default), `"wrap"`, `"compact"` | `"wrap"` always keeps the words of the chips. `"compact"` always shows icons                                                                                              |
| `trayLabel`        | Text                                      | Words on the phone's filter button, such as "Filters". Without it the button has only an icon                                                                             |
| `searchDebounceMs` | A number, 0 by default                    | Waits before `setSearch` runs, for a search in the URL. An outside change never replaces what someone is typing                                                           |

A facet has a `key`, a `label`, an optional `icon` and `pinned`, and one of four types:

```ts
type FilterFacet<Row> =
  | OptionFacet<Row>
  | AsyncOptionFacet<Row>
  | DateRangeFacet<Row>
  | ToggleFacet<Row>;
```

| Type               | `type`                        | Its own fields                                                                                                                                          |
| ------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OptionFacet`      | `"options"`, or left out      | `options`, `value(row)`, `multiple` (off by default), `searchable` (on above 7 options), `selectAll`                                                    |
| `AsyncOptionFacet` | `"async"`                     | `value(row)`, `multiple`, `options`, `selectedOptions`, `onSearchChange`, `searchFn`, `searchDebounceMs`, `loading`, `error`, `onRetry`, `onOpenChange` |
| `DateRangeFacet`   | `"dateRange"`                 | `value(row)`, a day or null; `presets`, `today`, `min`, `max`                                                                                           |
| `ToggleFacet`      | None. It has `kind: "toggle"` | `value(row)`, true for a row that shows while it is on                                                                                                  |

- A toggle is one chip that is on or off:
  `{ kind: "toggle", key: "late", label: "Late only", value: (r) => r.isLate }`. While on,
  its selection is `["true"]`, which is also what your server gets. "Clear all" turns it off.
- `FilterFacet` gained `ToggleFacet`. Code that reads `facet.options` must also rule out
  `facet.kind === "toggle"`.
- `FilterFacet` gained `AsyncOptionFacet`. Its `options` can be missing, so code that reads
  `facet.options` after `facet.type !== "dateRange"` must also rule out `"async"`. Or type
  a list of plain facets as `OptionFacet<Row>[]`.
- `FilterOption` is now the same type as `SelectOption`: `value`, `label`, and optional
  `description`, `meta`, `group` and `disabled`.
- An async facet needs `searchFn`, or `options` with `onSearchChange`. With TanStack Query,
  use `useAsyncFilterFacet` from app-kit.

```tsx
const lead: AsyncOptionFacet<Job> = {
  type: "async",
  key: "lead",
  label: "Lead",
  multiple: true,
  value: (job) => job.leadId,
  searchFn: (query, { signal }) => api.findPeople(query, signal),
  selectedOptions: leadsFromLink,
};
```

- `selectedOptions` names values that came from a link or a saved view. The names of
  everything picked here are remembered.
- With your own chips, call `getFilterChips(facets, selection, known)`. `known` is a
  `KnownOptions`: options by facet key, for names the list no longer shows.

### SearchableFilter

Use it for a filter outside a `FilterBar`. `FilterBar` draws the same chip.

```tsx
<SearchableFilter
  label="Site"
  options={sites}
  value={siteIds}
  onValueChange={(ids) => setSiteIds(ids)}
  selectAll
/>
```

- `value` is a list. With `multiple={false}` it is `string | null`, and a pick closes the
  list. `onValueChange` also gets the picked options, with their names.
- For a server, pass `searchFn`, or `options`, `loading`, `error`, `onRetry` and
  `onSearchChange`. `searchFn` cancels old requests and drops late answers.
- `searchable` is on for a server, and for a list with more than 7 options. Set it to
  `true` or `false` to decide yourself. A short list without a search also has no
  "None selected" line.
- `selectAll` works on a list in memory. During a search it adds only the matches.
- For options that come page by page, pass `hasMore`, `onLoadMore` and `loadingMore` with
  `options`, and add each page to `options`. `loadMoreLabel` changes the button's words.
  `searchFn` has no pages.
- `onCreate` adds a "Create" row for text with no exact match. `createLabel` changes its
  words.
- **More props:** `selectedOptions`, `searchable`, `searchPlaceholder`, `emptyText`,
  `searchDebounceMs`, `icon`, `clearable` (on by default), `disabled`, `isOpen`,
  `defaultOpen`, `onOpenChange`, `testID`, `styles` and `style`.
- **Keys:** the arrows, Home and End move, Enter picks, and Space picks after an arrow key.
  Escape closes the list and returns to the chip.
- **Slots:** `root`, `rootActive`, `rootOpen`, `rootDisabled`, `icon`, `label`, `value`,
  `chevron`, `clearButton`, `popover`, `actions`, `actionsText`, `checkbox`,
  `checkboxSelected`, `status`, `statusText`, `createOption`, `createLabel`, `loadMore`, and
  the list slots of `Select`. The list starts from the theme's `Select` slots.
- In a `FilterBar`, the theme's `SearchableFilter` slots style the lists, and
  `FilterBar.trigger`, `triggerActive` and `popover` style the chips.

### Record detail

```tsx
<Drawer
  visible={open}
  onClose={close}
  title={job.title}
  hideHeader
  size="full"
  scrollable={false}
>
  <RecordDetailView
    title={job.title}
    status={{ label: "Waiting on parts", tone: "warning" }}
    aiAction={{ id: "ask", label: "Ask AI", onPress: openAssistant }}
    primaryAction={{ label: "Mark done", icon: Check, onPress: finish }}
    secondaryActions={[
      { label: "Edit", icon: Pencil, priority: 10, onPress: editJob },
      {
        label: "Print PDF",
        icon: Printer,
        priority: 1,
        href: `/jobs/${job.id}/print`,
      },
    ]}
    overflowActions={[{ label: "Archive job", onPress: archive }]}
    onClose={close}
    metadata={[{ label: "Due", value: "Mar 12, 2026" }]}
    tabs={[{ value: "details", label: "Details", content: <Details /> }]}
  />
</Drawer>
```

The view scrolls by itself and keeps its tabs in sight. So turn off the drawer's own
header and scrolling, as above.

**Header actions.** Below 768px, `RecordDetailView` keeps the header to one vertically
centered row: back button (if present), single-line truncated title (full title preserved
for screen readers), `aiAction` icon, at most one promoted action with an `icon`
(`primaryAction`, else the highest-`priority` non-destructive item in `secondaryActions`,
rendered icon-only), the "More" button, and the drawer close button. Actions without an
`icon` (including an iconless `primaryAction`) and any remaining actions move to the front
of "More" (`primaryAction` before `secondaryActions` before `overflowActions`),
preserving `href`, `onPress`, `destructive`, `disabled` and `icon`. From 768px,
`aiAction`, `secondaryActions` and `primaryAction` show their full labels on the title
row and wrap cleanly below the title when space is tight.

`headerExtra` is solely for non-action custom content rendered below the top row (it adds
no spacing when omitted). Do not put action buttons in `headerExtra`; pass them through
`aiAction`, `primaryAction`, `secondaryActions` or `overflowActions`.

**Subtitle, tabs and errors.**

- `subtitleHref` or `onSubtitlePress` makes the subtitle a link, such as to the client.
  `ScreenHeader` has both too. iOS and Android need `onSubtitlePress`.
- `breadcrumbs` go above the title, as in `ScreenHeader`.
- A tab's `badge` takes a number or short words, such as "2 of 5". It wins over `count`.
- A visited tab stays mounted, so its edits survive. `unmountInactiveTabs` keeps only the
  open one, for heavy tabs without edits.
- `onRetry` adds "Try again" to the `error`.

**Activity.** Give each `ActivityTimeline` item a `dateGroup`, already formatted, such as
"Today". Items in a row with the same one share a heading. `detail` opens behind "Show
details". Pass `hasMore` and `onLoadMore` for older events.

**Expand button.** From 768px, a `RecordDetailView` in a `Drawer` has a button beside the X
that widens the drawer to the whole window, and back. You set nothing for it. Turn it off
with `expandable={false}` on the view. A `Drawer` with its own header has the button only
with `expandable`. Phones never show it, because their sheet is already full width.

| Prop                           | What it does                                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `expandable`                   | On by default for `RecordDetailView`, off for `Drawer`                                               |
| `expanded`, `onExpandedChange` | Control the width yourself. It then stays until you change it, also after the drawer closes          |
| `defaultExpanded`              | The width of each opening, false by default. A closed drawer forgets what someone picked             |
| `onExpand`                     | Runs instead of widening, such as to open the record's own page                                      |
| `expandHref`                   | The address of that page. The button is then a real link on the web. iOS and Android need `onExpand` |
| `expandLabel`, `collapseLabel` | "Expand to full screen" and "Restore drawer size" by default                                         |

- Set these on the view or on the `Drawer` around it. The view's own props win.
- With `hideHeader`, only a `RecordDetailView` draws the button. For another header of your
  own, control `expanded` on the `Drawer`.
- With `onExpand` or `expandHref`, a drawer never widens by itself. Neither asks about
  unsaved changes, so guard the route with `useUnsavedChangesGuard`.
- Outside a `Drawer`, as beside the list of a `DataScreen`, there is nothing to widen. The
  view then shows the button only with `onExpand` or `expandHref`.
- Escape, `dirty` and the pinned footer work the same at both widths.

### Record actions

```tsx
const actions: RecordAction[] = [
  {
    id: "finish",
    slot: "footer",
    tone: "primary",
    label: "Mark done",
    icon: Check,
    run: () => finish.mutateAsync(job.id),
  },
  {
    id: "copy",
    slot: "bar",
    label: "Duplicate",
    icon: Copy,
    keepsEdits: true,
    run: openCopy,
  },
  {
    id: "delete",
    slot: "menu",
    tone: "danger",
    label: "Delete job",
    icon: Trash2,
    unavailable: job.isBilled ? "A billed job cannot be deleted." : undefined,
    run: askToDelete,
  },
];

<RecordShell
  title={job.title}
  actions={actions}
  dirty={form.isDirty}
  busy={saving}
  save={{ onSave, onDiscard: form.reset, blocked: form.problem }}
  onActionError={showError}
>
  {fields}
</RecordShell>;
```

| Slot     | Use it for                                   | Room                |
| -------- | -------------------------------------------- | ------------------- |
| `footer` | The next step. The primary action goes last  | 2, else in the menu |
| `bar`    | Handy actions, above the content             | 2, else in the menu |
| `menu`   | Rare or risky actions, behind "More actions" | Any number          |

- **Tone:** `primary` is filled, `default` has an outline and `danger` is red. In the menu,
  `danger` goes last, below a line, and `primary` looks like the rest.
- Leave out an action this person may never use. When it cannot run right now, set
  `unavailable` to the reason. It shows disabled, with that reason.
- `description` shows under a menu item and above the footer's buttons.
- With `dirty`, an action asks first. `keepsEdits` skips the question. The question only
  asks, so reset your draft in `run` when the record stays open.
- Return the promise from `run`. The action then shows as busy and nothing else runs until
  it ends. A rejection goes to `onError`, or to `onActionError` on `RecordShell`.
- `save.secondarySave` adds a second way to save, such as "Save and send", with its own
  `label`, `onPress`, `busy`, `blocked`, `disabled` and `icon`. Its `blocked` reason is
  separate, so repeat the main one when both need it.
- `summary` stays in the footer with and without edits, such as a total. `save.summary`
  replaces it while there are edits.
- `RecordShell` does not guard `onBack` and `onClose`. See "Unsaved changes".
- In your own frame, call `useRecordActions`, pass its `footer`, `bar` and `menu` to
  `RecordActionBar` and `RecordActionMenu`, and render its `discardDialog`.

### AI form fill

```tsx
<RecordForm
  schema={JobSchema}
  fields={fields}
  onSubmit={saveJob}
  onAiFill={async ({ prompt, attachments }) => ({
    fields: {
      amount: { value: 4850, confidence: 0.98, reason: "Revised quote" },
    },
  })}
/>
```

- Suggestions show in the fields, marked "AI suggested", with Undo and Accept.
- Saving stays off until each one is settled. Typing over one settles it and marks it edited.
- Values that do not fit a field, such as an unknown option, are left out.
- Every turn receives `currentValues` and `userEditedKeys`. Follow-up turns add `turn` and `history`, updating blank, default and AI-filled keys while preserving edited keys.
- Use `mode="apply"` (or `undoApply()` / `clearUndo()` after `acceptAll()`) for apply-then-undo snapshots.
- Return `notices` (`warning`, `unmatched`, `ambiguity`) to show a dismissible notice tray, and pass `composerExtras` for voice/dictation controls.
- Pass the `signal` from the second argument, `onAiFill(input, { signal })`, to `fetch`. The
  Cancel button and leaving the form abort it.
- Give a field `after: "site"` when the form clears it as the site changes. AI fill then
  writes the site first, writes back a dependent that a person edited, and restores the
  others on undo.
- Set `aiFill={{ mapValue }}` to check or convert each value. Return `{ value }` to accept,
  also for `{ value: null }`, or `null` to reject it and leave the field as it is.
- Return `ambiguous: [{ field, candidates: [{ value, label, detail }] }]` when several records
  match. Each candidate is a button. A pick goes through `mapValue` too, and stays open
  when it is rejected.
- Set `aiFill={{ collapsible: true }}` to start with only a button. Enter then sends,
  Shift+Enter adds a line and Escape closes it. Set `submitOnEnter` to choose for yourself.
- Use `renderAttachmentAction` for a choice on each file, such as "Save to Documents".
- Call your own backend in `onAiFill`. Never put a model key in the app.

### Assistant chat

```tsx
<AiChatPanel
  presentation="overlay"
  visible={open}
  onClose={close}
  suggestions={["Which jobs are overdue?"]}
  onSend={async ({ messages, update }) => streamReply(messages, update)}
  onApproveAction={(action) => runAction(action.id)}
/>
```

- Call `update(message)` with the same `id` as the reply streams, or return the whole
  reply.
- Set `onStop` to swap Send for a Stop button while a reply comes in. Pass the `signal` from
  `onSend(input, { signal })` to `fetch`. What arrived stays, marked "Stopped", and later updates are ignored
  unless they set `status` to `stopped`, `partial` or `failed`.
- Set `status` and `statusNote` on a message to say how far it got: `streaming`, `complete`,
  `failed`, `stopped` or `partial`.
- Hold the text yourself with `draft` and `onDraftChange`. `maxLength` limits it, and shows
  a count near the end.
- Show work in progress with `toolCalls`: `running`, `done` or `error`.
- Put each change in `actions`. Use `risk: "write"` for your own records, and
  `"destructive"` for deletes, payments and anything sent outside. A destructive action
  runs only after a person ticks its `acknowledgement`.
- Run nothing before `onApproveAction`, and check the permission again on your server.
- When an approval neither works nor fails, resolve `onApproveAction` to
  `{ status, outcomeDetail }` with `expired`, `conflict` or `unknown`. Those cannot run
  again. The same goes for `{ status: "failed", retryable: false }`. Set
  `onAskAgainAction` (`onAskAgain` on the card) to offer "Ask again" there.
- Use `unknown` when a request timed out and may have run. When you learn more, set the
  action's `status` in `messages`, and the card follows it.
- Once someone has decided, the card folds its details behind a "Show details" button. In
  your own layout, set `collapseDetails` on `HitlActionCard` for the same.
- Customize layout with `headerSlot`, `contextSlot`, `renderMessageContent` (return `undefined` to keep default text), `composerExtras`, `renderComposer`, `renderActionCard`, and `onEditAction`.
- An embedded panel fills its parent, so give the parent a height.

### Phone keyboard

```tsx
<KeyboardSafeView footer={<Button onPress={save}>Save visit</Button>}>
  {fields}
</KeyboardSafeView>
```

- The footer clears the Home Indicator, then sits on the keyboard when it opens.
- Use `KeyboardStickyFooter` yourself only with `scrollable={false}` or in a plain flex column, never inside `footer`, which already adds one.
- In your own `ScrollView`, spread `keyboardScrollProps`. A tap on a button then works
  while the keyboard is open, and a drag closes the keyboard. Our components already
  do this.
- `RecordForm` moves Next, Next, Done on phones, and Done on the last field submits.
  With a computer keyboard, Enter submits. iOS also gets a bar with Previous, Next and
  Done.
- For your own fields, use `useFocusChain`: spread `getInputProps(name)` on each one and
  `getToolbarProps()` on one `KeyboardToolbar`.
- Overlays close the keyboard when they open. Set `dismissKeyboardOnOpen={false}` to
  keep someone typing.
- `Dialog`, `Drawer` and `BottomSheet` already avoid the keyboard. Do not add a
  `KeyboardAvoidingView`.
- `dismissKeyboard()` and `useKeyboardVisible()` cover the rest. All of it runs in Expo
  Go.

### Sign-in

```tsx
<KeyboardSafeView>
  <AuthScreen
    brand={{ title: "Sign in to Acme", logo: <Logo /> }}
    onSendCode={(email) => auth.sendCode(email)}
    onVerify={(email, code) => auth.verify(email, code)}
    onPasskey={() => auth.signInWithPasskey()}
  />
</KeyboardSafeView>
```

- Reject `onSendCode` or `onVerify` with a clear message to show it. The email is locked
  until someone presses Change email. "Send again" waits 30 seconds.
- A canceled or unsupported passkey prompt shows as a note, and a real failure as an
  error. `onPasskey`, and `onAdd` of `PasskeyList`, can throw what the browser threw, or
  return `{ status: "ok" | "cancelled" | "unsupported", message? }`. For your own
  screen, `toPasskeyResult(error)` tells them apart. It is null for a real failure.
- `codeLength={4}` asks for four digits. When codes differ in length, set `minCodeLength`
  too: with 4 and a `codeLength` of 6, Sign in and Enter work from the fourth digit. Only a
  full code is sent by itself. `OtpInput` has `minLength` for the same.
- `passkeyAutofill` lets the browser offer passkeys in the email field. It sets
  `autocomplete="username webauthn"` and nothing more. Your app starts
  `navigator.credentials.get({ mediation: "conditional", … })` when the screen opens, and
  aborts it when someone presses the passkey button.
- `PasskeyList` gets a rename button with `onRename={(id, nextName) => …}`. The name is
  already trimmed. Reject the promise to keep the dialog open with your message.
- Move on yourself after `onVerify`. This package has no router and no auth client.

### Files

```tsx
const [files, setFiles] = useState<readonly FileFieldItem<string, Reading>[]>(
  [],
);

<FileField
  label="Receipts"
  accept=".pdf,image/*"
  multiple
  maxFiles={5}
  value={files}
  onValueChange={setFiles}
  upload={(file, { signal }) => api.upload(file, { signal })}
  read={(fileId, { signal }) => api.readReceipt(fileId, { signal })}
  onBusy={setBusy}
/>;
```

- `upload` gets `{ name, size?, mimeType?, uri?, file? }`. On the web use `file`. On a
  phone use `uri`. What it returns is `uploaded` on the item.
- `read` is optional, for an AI or OCR. When it fails, the file stays and only the
  reading runs again. Its answer is `item.read`.
- Turn Save off while `onBusy` says true. `useOperationForm` in app-kit does this.
- A phone has no picker without a module of yours. Pass `onPickFiles` and return a list.
  Null or an empty list means canceled. It gets `{ accept, multiple, room }`. The web has
  its own picker and drop, so leave `onPickFiles` out there.

```tsx
import * as DocumentPicker from "expo-document-picker";

const pickOnPhone = async ({ multiple }: PickFilesRequest) =>
  (await DocumentPicker.getDocumentAsync({ multiple })).assets;

<FileField
  onPickFiles={Platform.OS === "web" ? undefined : pickOnPhone}
  {...fileProps}
/>;
```

### Copying on a phone

A phone has no clipboard without a native module. Give yours to `UIProvider` once, and
`CopyField`, `McpConnectionsPanel` and `useClipboard` all copy with it. Without one, a
browser uses its own, and phones show no Copy button.

```tsx
import * as Clipboard from "expo-clipboard";

const clipboard = { writeText: Clipboard.setStringAsync };

<UIProvider clipboard={clipboard}>{app}</UIProvider>;
```

In your own button, use `const { canCopy, copyText } = useClipboard()`. `copyText` never
throws. It resolves to false when it did not work.

### Markdown

```tsx
<MarkdownView
  value={issue.description}
  onLinkPress={(href) => openInApp(href)}
/>
```

- It shows headings, lists, tasks, quotes, tables, code and links. It never runs HTML, so
  text from other people is safe to show.
- Only `http:`, `https:` and `mailto:` addresses become links. With `onLinkPress`, so do
  paths in your app, such as `/issue/12`. `//host`, backslashes and `javascript:` never do.
- Leave `onLinkPress` out to open a new tab, or the phone's own browser.
- People can select the text on web and phones. `selectable={false}` turns that off, except
  for code.
- A picture becomes a link to it, so nothing loads by itself.
- Line breaks are kept, as in a GitHub comment. Indented code and `[text][1]` links are not
  read. Use a fence and full links.
- It only reads. To edit, put a `TextArea` beside it or behind a tab.

**Markdown fields.** Say it once, in the schema. Forms and record details then agree:

```tsx
const JobSchema = z.object({
  title: z.string(),
  notes: z.string().max(2000).meta({ markdown: true }).default(""),
});

<RecordForm
  schema={JobSchema}
  fields={[
    { name: "title", label: "Job" },
    { name: "notes", label: "Notes" },
  ]}
  onSubmit={save}
/>;

<RecordDetailView
  title={job.title}
  schema={JobSchema}
  metadata={[{ name: "notes", label: "Notes", value: job.notes }]}
/>;
```

- A form field without a `type` is a growing `TextArea` when its schema has the note, and
  one line of text otherwise. It spans all columns and says "Markdown works here." until
  you set `helperText`. An explicit `type` always wins.
- In `metadata`, `name` finds the field in `schema`. Text then shows in a `MarkdownView`
  across all columns, or as "—" when blank. Only a string counts, so pass `notes ?? ""` for
  one that can be null. `RecordShell` takes `schema` too.
- The note works before or after `.default()`, `.optional()`, `.nullable()`, `.transform()`
  and other wrappers. The outermost one wins, so `.meta({ markdown: false })` turns it off.
- Zod 3 has no `.meta()`. There, and without a schema, use `type: "markdown"` in a form and
  `format: "markdown"` in `metadata`.
- In your own components, use `isMarkdownField(schema, name)` and
  `resolveFields(schema, fields)`.

**Links.** Set them once. They also reach drawers on phones, and props on a `MarkdownView`
win:

```tsx
// Outside the component, so text is not read again on each render.
const prepare = (text: string) =>
  text.replace(/\bJOB-(\d+)\b/g, "[JOB-$1](/jobs/$1)");

<UIProvider
  markdown={{
    links: "confirm",
    onLinkPress: (href) => router.push(href),
    prepare,
  }}
>
  {app}
</UIProvider>;
```

| `links`         | Web and email addresses                                 | Paths such as `/jobs/12`    |
| --------------- | ------------------------------------------------------- | --------------------------- |
| `all` (default) | Go to `onLinkPress`, or open a new tab without it       | Go to `onLinkPress` at once |
| `confirm`       | A dialog shows the website and full address, then opens | Go to `onLinkPress` at once |
| `none`          | Only words                                              | Only words                  |

- Use `confirm` for text you did not write, such as an AI answer. There, `onLinkPress` gets
  only paths, so a full address of your own app also asks. Write those as paths.
- Paths are only words without `onLinkPress`.
- `prepare` changes the text before it is read. Its result is checked like any other text.

**Tables.** Columns wrap to fit first. A table too wide even then scrolls sideways. In a
browser its first column stays in view.

- Columns of money, percentages, hours or counts go to the right by themselves. `:---` and
  `:---:` always win.
- For a narrow panel, make the text and padding smaller. Column widths follow. Four columns
  of money then fit in 367px:

```tsx
<MarkdownView
  value={answer}
  styles={{
    tableCell: { paddingHorizontal: 6, paddingVertical: 7 },
    tableHeaderText: { fontSize: 12, lineHeight: 16 },
    tableCellText: { fontSize: 12, lineHeight: 16 },
  }}
  renderTableCell={({ text }) =>
    text === "Overdue" ? <Badge tone="danger">{text}</Badge> : undefined
  }
/>
```

- `renderTableCell` draws a cell your own way, and `undefined` keeps the usual text. It gets
  `text`, `row`, `column`, `header` and `align`. The column gets room for `text` on one line
  with a badge around it, so keep your label about as long.

**Plain text.** For exports, subtitles and previews, also on a server:

```ts
import { markdownToPlainText } from "@phouse/ui/markdown";

markdownToPlainText("## **Bay 4** [manual](https://a.co)"); // "Bay 4 manual"
```

- It loads no React. In a Server Component, import it from here and not from `@phouse/ui`.
- Numbered lists keep their numbers. A table gives a line per row, with tabs between cells.
- For one line, add `.replace(/\s+/g, " ")`.
- It does not make text safe for a spreadsheet. Your CSV writer still has to quote it and
  deal with cells that start with `=`.

### Commands and shortcuts

```tsx
const [isOpen, setOpen] = useState(false);
useKeyboardShortcut("mod+k", () => setOpen(!isOpen), {
  allowInInputs: true,
  allowInOverlays: true,
});
useKeyboardShortcut("c", createIssue);

<CommandPalette
  visible={isOpen}
  onClose={() => setOpen(false)}
  commands={[
    {
      id: "create",
      label: "Create issue",
      group: "Issues",
      icon: Plus,
      shortcut: "c",
      onSelect: createIssue,
    },
  ]}
/>;
```

- `mod` is Cmd on a Mac and Ctrl elsewhere. Write a sign as it is typed: "?", not
  "shift+/".
- A shortcut waits while someone types in a field, or while a dialog, menu or picker is
  open. `allowInInputs` and `allowInOverlays` change that. Use them for chords, never for a
  single letter.
- `shortcut` on a command only shows the keys. `useKeyboardShortcut` makes them work.
- Add `allowRepeat` for keys people hold, such as "j" and "k" in a list.
- When two use the same key, the one added last runs.
- Phones have no shortcuts, so give the palette a button there. `UIProvider` already has
  the `ShortcutProvider`.

### Charts and avatars

```tsx
<TimeSeriesChart
  aria-label="Response time per server"
  series={[
    {
      id: "api",
      label: "API",
      points: rows.map((row) => ({ time: row.hour, value: row.p95 })),
    },
  ]}
  formatValue={(value) => `${Math.round(value)} ms`}
  loading={query.isFetching}
/>

<Sparkline values={rows.map((row) => row.p95)} tone="warning" />

<Avatar name={user.name} uri={user.photoUrl} status="success" statusLabel="Online" />
```

- The figures above the plot are for the newest time, or the one someone points at. Give
  all series the same times, such as one per hour, so that each has a figure there.
- `value: null` leaves a gap. Do not send 0 for a server that did not answer.
- `variant="bar"` is for totals and starts at zero. A line follows its data. Set `min` and
  `max` to make the axis reach further, such as 0 and 100.
- Times are shown in the person's own time zone. Pass `formatTime` for another one.
- Keep it to five series. More lines are hard to tell apart.
- Use success, warning and danger only when a series means that, such as "Failed".
- A `status` dot needs a `statusLabel`, or words beside it. Pass `aria-label=""` to an
  avatar with the name right next to it.

### Full dialog, growing text and Popover

```tsx
<Dialog visible={open} onClose={close} title="Edit report" size="full">
  <TextArea label="Note" value={note} onChangeText={setNote} autoGrow maxAutoGrowHeight={320} />
</Dialog>

<View ref={anchor}>
  <Button onPress={() => setOpen(true)}>Basis</Button>
</View>
<Popover aria-label="Basis" visible={isOpen} onClose={() => setOpen(false)} anchor={anchor}>
  <Choices />
</Popover>
```

- `size="full"` covers a phone and keeps clear of the notch and the Home Indicator. From
  768px it leaves a margin and stops at 1440px. The footer stays at the bottom and the
  body scrolls.
- Pass `noticeTray` for a dismissible tray docked above the footer, `footerDock` to swap a non-modal bar into the footer slot, and `scrollRef` / `scrollEnabled` for embedded drawing or signature pads. `Drawer` takes the same four, also as a bottom sheet on phones. There `scrollRef` and `scrollEnabled` need `scrollable`, which is the default.
- `autoGrow` starts at `rows` and grows with the text. Past `maxAutoGrowHeight` it
  scrolls.
- `Popover` moves focus in and back, and closes on Escape or a press outside. It has no
  padding and does not scroll by itself. Change `measureKey` when the anchor changes size.
  Prefer `Select`, `ActionMenu` or `SearchableFilter` when one of them fits.

### Unsaved changes

```tsx
<Drawer
  visible={open}
  onClose={close}
  title="Edit job"
  dirty={form.isDirty}
  dirtyMessage="Your notes are not saved yet."
>
  {fields}
</Drawer>
```

- `Dialog`, `Drawer` and `BottomSheet` ask before X, the backdrop, Escape, a swipe or
  the Android back button closes them. For your own question, return a boolean from
  `confirmDiscard`.
- Your own buttons call `close` directly, so Save never asks.
- For a whole screen, `useUnsavedChanges(isDirty)` covers a closed tab and the Android
  back button. Render a `ConfirmDialog` with `visible={isConfirming}`,
  `onConfirm={leave}` and `onClose={stay}`. For the browser's Back button and your router,
  use `useUnsavedChangesGuard` from app-kit.

### Settings

```tsx
const { appearance, setAppearance } = useTheme();

<SettingsGroup title="General" footer="Saved to your account.">
  <SettingsRow
    icon={Bell}
    label="Email alerts"
    error={saveError}
    accessory={
      <Switch
        hideLabel
        label="Email alerts"
        value={alerts}
        onValueChange={saveAlerts}
      />
    }
  />
  <SettingsRow label="Appearance">
    <ThemeSelector
      value={appearance ?? "system"}
      onValueChange={setAppearance}
      fullWidth
    />
  </SettingsRow>
  <SettingsRow label="Sign out" destructive onPress={signOut} />
</SettingsGroup>;
```

A row with `onPress` or `href` and no `accessory` gets an arrow. On web, `href` renders a real link so middle-click, Ctrl/Cmd-click, Shift-click and right-click behave natively while a normal click runs `onPress`. Show a failed save in the row's `error`, and put the old value back. `appearance` is null until the provider gets `appearance` or `defaultAppearance`, or someone picks one.

### Record relationships (`phouse-ui/records`)

Import `createRecordEngine` from `phouse-ui/records` (or pure TypeScript helpers from `phouse-ui/records/core` with zero React/React Native imports). Requires `@tanstack/react-query` (already an optional peer).

```tsx
import { createRecordEngine, type RecordAdapter } from "phouse-ui/records";

const adapter: RecordAdapter<Viewer, Ref> = {
  useViewer,
  nodes: { clinic: clinicNode, booking: bookingNode },
  recordQuery: (ref, id) => ({
    queryKey: ["record", ref, id],
    queryFn: () => api.getRecord(ref, id),
  }),
  countQuery: (ref, criteria) => ({
    queryKey: ["count", ref, criteria],
    queryFn: () => api.countRecords(ref, criteria),
  }),
  useLookup: (rows) => useAppLookup(rows),
  router: {
    push: (href) => router.push(href),
    replace: (href) => router.replace(href),
    back: () => router.back(),
    canGoBack: () => router.canGoBack(),
    navigateUp: (href) => router.dismissTo(href), // optional; defaults to push
    useParams: () => useLocalSearchParams(),
  },
  isValidId: (ref, id) => isValidRecordId(ref, id),
  scopedParamKeys: ["section", "recordId"], // optional extra params stripped from carried queries
  trimTrail: (crumbs, viewer) => trimLeadingCrumbs(crumbs, viewer), // optional
  List: ({ ref_, ...scoped }) => <AppRecordTable ref_={ref_} {...scoped} />,
};

const records = createRecordEngine(adapter);
// { RelationshipList, RelationshipPage, RecordLink, useBreadcrumbs, useRelationshipCounts }
```

- Declare each entity's `path`, `heading`, optional `visible(row, viewer)`, `parent`, `defaultCriteria`, `inScope`, `related` and `panels` in `adapter.nodes`. `node.visible` runs before `adapter.useLookup`, so hidden parents never trigger lookup queries.
- For apps with custom lookup helpers, pass a typed lookup generic once on `RecordAdapter<Viewer, Ref, AppLookup>` and `RecordNode<Row, Viewer, Ref, AppLookup>` so `heading`, `visible`, `canCreate`, and `panel.Component` infer it without per-rule annotations.
- `relationship.visible`, `relationship.canCreate`, and `panel.visible` receive `(row, viewer, lookup)` (2-argument callbacks remain valid), and `panel.Component` receives `{ row, viewer, lookup }`.
- `RelationshipList` renders grouped `SettingsRow` links with non-blocking live counts (`count: false` skips counting; identical count queries are deduplicated; initial/failed counts hide the number without hiding the row, while cached counts stay visible if a background refresh fails).
- `RelationshipPage` validates `adapter.isValidId(ref, id)` (supporting composite IDs), checks visibility/scope, renders the exact same not-found state for missing and hidden targets, preserves stale loaded data during failed background refetches, and resets mounted list/view/panel state when switching parents or relationships.
- `useBreadcrumbs` walks up to 3 parents safely (cycle-guarded), validates `?via=` against `inScope` and parent visibility, and supports `adapter.trimTrail`.
- `buildCreatePayload({ defaults, mapped, fixed, allowedKeys })` always applies locked `fixed` values last so defaults and user edits cannot overwrite parent keys, ignoring `undefined` values while preserving `null`.

### Generated entity UI (`phouse-ui/entities`)

Import `bindEntityUi` and `createEntityUi` from `phouse-ui/entities` (or pure TypeScript structural types and formatters from `phouse-ui/entities/core` with zero React or React Native imports).

```tsx
import {
  bindEntityUi,
  createEntityUi,
  type EntitySource,
} from "phouse-ui/entities";

const expenseUi = bindEntityUi(ExpenseEntity, {
  // (a) Per-field cell, detail, or form editor override
  fields: {
    receipt: { cell: ({ row }) => <ReceiptBadge receipt={row.receipt} /> },
    category: { editor: (props) => <CategoryPicker {...props} /> },
  },
  // (b) Inline/page panels, list summary (filtered rows), actions, alternate views, form Extra/Footer
  panels: [{ key: "receipt", title: "Receipt", Component: ReceiptPanel }],
  summaries: { expenseTotals: ExpenseTotals },
  actions: ({ row }) => [/* RecordAction[] */],
  form: { Extra: ReceiptUploadExtra, Footer: DraftTotalFooter },
  // (c) Custom mutation or EntitySource override
  remove: deleteWithCleanup,
});

export const entities = createEntityUi<Viewer, EntityRef>({
  entities: { client: ClientEntity, expense: expenseUi },
  // (d) Plain navigation nodes without ui/schemas share menu, commands, RecordLink, breadcrumbs, and relationships
  nodes: { project: ProjectNode, ops: OpsNode },
  source: sourceOf,
  useViewer,
  matchesAudience: (viewer, audience) =>
    Boolean(viewer && audience.includes(viewer.role)),
  router,
  icons,
  storage,
});
// { List, Detail, Form, Hub, RelatedPage, RecordLink, menu, commands, engine }
```

- `EntityLike` and `NodeLike` are purely structural and accept Zod 3 or Zod 4 schemas (including `.refine()` and `.transform()`) without casts. Shared code never reads `viewer.role`; pass `matchesAudience` from the app.
- `EntitySource<Row, Create, Update>` (`{ useRow, useRows, useCount, mutate: { create, update, remove } }`) decouples screens from remote or local storage. Minimal sources without `getRow`/`getCount` work in `Hub` and `RelatedPage` as well, including while refreshing existing rows (`{ data, loading: true }`).
- All level (a)–(b) slots (`cell`, `mobileCell`, `detail`, `editor`, `panels`, `summary`/`summaries`, `views`, `form.Extra`, `form.Footer`) accept React 19 `React.FC` and `ComponentType` components and render as JSX elements.
- `List` checks audience before querying rows, applies locked `scoped.criteria` last, derives `RecordColumn[]` (honoring `format`, `sortBy`, `hidden` -> `defaultHidden`, `mobile` card slots, and `<rel>.count` gated by target audience and `relationship.visible` with per-relationship row filtering and a stable component tree across row changes via `useColumnCounts`), excludes hidden fields from search, gates reference labels by target audience, supports top-level `useRefLabels` (batch hook) or per-cell `useRefLabel`, facets, default sort, `summary`/`summaries` receiving filtered rows, alternate `views`, and viewer-gated Create/Delete dialogs.
- `Detail` checks audience before querying rows, distinguishes failed initial loads (error banner + Retry) from missing/hidden records, gates `subtitle`, `badge`, metadata, reference labels, and reference pickers by visibility and target audience, renders computed fields, `ref` `RecordLink`s (resolving custom `record.path` passively from `row`, `useLookup`, or cached `recordQuery` / built-in record cache when the target is in audience — never calling `source.getRow` during render — and falling back to `${node.path}/${id}` otherwise), Markdown fields, inline `panels`, custom `RecordAction[]`, viewer-gated Edit/Delete actions, breadcrumbs, and `Hub` (`RelationshipList`, omitted when all relationships are hidden).
- `Form` enforces `access.create`/`access.update`, keys drafts by entity/mode/row/fixed parent, locks visible `fixed` fields, injects omitted `fixed` parent keys only when declared on the form schema (so strict schemas never reject undeclared fixed keys while `buildCreatePayload` still merges them on submit), preserves `defaults()` for keys not on the form (when no custom `toInput` owns the payload) without resurrecting cleared or `when`-hidden fields, derives titled and collapsible `RecordForm` sections (auto-expanding all invalid collapsed sections on submit), `when`, `note`, `width`, `readOnly` (`true | "on-edit"`), `toDraft` / `toInput` / `defaults`, `Extra` (`registerAfterSave`, `reset`) with a saved-ID retry guard (retrying sends changed and explicitly cleared fields through `update` without duplicate creates, or locks fields when `update` is unavailable), and `Footer`.
- `formatError: (error) => string | undefined` on `createEntityUi` words every failed save, `afterSave` and delete in generated forms and delete dialogs. Without an answer they show their general message.
- `form.Extra` calls `setExtraDirty(true)` for a change outside the fields, such as a picked file. It goes back to false after a save, a reset or a record switch. Pass `onDirtyChange` to `Form`, or read `isDirty` in `renderLayout`, to ask before closing.
- When the record was saved but `afterSave` failed, `Extra` gets `afterSavePending` and `savedRow`, and `renderLayout` gets `afterSavePending`. Both last until a retry succeeds, also after edits or a removed file (call `registerAfterSave(null)`). A retry never creates again, and only sends an update when fields changed. `onSaved` does not run for a save that ends after a reset, a record switch or an unmount.
- A blank `{ as: "ref" }` field saves as `null` when its schema allows null. Otherwise it stays `""`, so a required check still fails.
- `Hub`, `RelatedPage`, and `RecordLink` wire directly through `phouse-ui/records` (`createRecordEngine`, `RelationshipList`, `RelationshipPage`, `useBreadcrumbs`, `useRelationshipCounts`).

### AI connections and consent

```tsx
<McpConnectionsPanel
  endpointUrl="https://api.acme.com/mcp"
  status="connected"
  clients={[{ id: "claude", name: "Claude", scopes: ["jobs:read"] }]}
  onRevoke={({ id }) => api.revokeClient(id)}
/>

<OAuthConsentCard
  client={{ name: "Claude", redirectHost: "claude.ai" }}
  account={{ email: user.email }}
  scopes={[
    { id: "jobs:read", label: "See your jobs", access: "read" },
    { id: "jobs:delete", label: "Delete jobs", access: "destructive" },
  ]}
  onApprove={approve}
  onDeny={deny}
/>
```

- Revoking always asks first. Reject the promise to show an error.
- `redirectHost` is where the person goes next. Read it from the redirect address your
  server checked, never from the app's name.
- Set `access` from what the scope can really do. Changes and deletes stand out, and
  `"destructive"` needs a second yes. A person approves. An agent never may.
- On a phone, the Copy button needs a `clipboard` on `UIProvider`. See "Copying on a
  phone". You can also copy inside `onCopy(url)`, and return false when it did not work.

### Destructive or external action

```tsx
<DoubleConfirmDialog
  visible={open}
  onClose={close}
  onConfirm={sendPayment}
  title="Send $84,250 to Tidewater Electric?"
  description="The transfer starts right away. It cannot be recalled."
  acknowledgement="I checked the vendor and the amount."
  confirmLabel="Send payment"
/>
```

- When `onConfirm` throws, the dialog stays open and asks to check the connection. To show
  what your server said, pass `formatError={(error) => toMessage(error)}`. Only pass on words
  that were written for people.
- With a mutation you run yourself, pass `loading={remove.isPending}` and
  `error={remove.error?.message ?? null}`. A handler that returns nothing then leaves the
  dialog open, so close it in `onSuccess`. One that returns a promise closes it, unless
  there is an `error` by then.

Name the record and the consequence. Never tick the acknowledgement in code. An
agent may open this dialog, but a person must confirm it.

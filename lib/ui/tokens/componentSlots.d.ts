import type { StyleProp, TextStyle, ViewStyle } from "react-native";
/** Box styles for an icon's frame. `color` sets the icon itself. */
export type IconStyle = ViewStyle & Pick<TextStyle, "color">;
type FieldSlots = {
    /** Label, control and message together. */
    root: ViewStyle;
    label: TextStyle;
    /** Helper or error text. */
    message: TextStyle;
};
type InputSlots = FieldSlots & {
    /** The box around the text. */
    control: ViewStyle;
    controlFocused: ViewStyle;
    controlInvalid: ViewStyle;
    controlDisabled: ViewStyle;
    icon: IconStyle;
    input: TextStyle;
    /** The typed text while the field is disabled. */
    inputDisabled: TextStyle;
    clearButton: IconStyle;
};
/** A field that opens a picker. Themes style it like `Select` by default. */
type PickerSlots = FieldSlots & {
    /** The box around the value and its buttons. */
    trigger: ViewStyle;
    triggerOpen: ViewStyle;
    triggerInvalid: ViewStyle;
    triggerDisabled: ViewStyle;
    value: TextStyle;
    placeholder: TextStyle;
    valueDisabled: TextStyle;
    /** The calendar or clock before the value. */
    icon: IconStyle;
    chevron: IconStyle;
    clearButton: IconStyle;
    popover: ViewStyle;
};
export type OptionListSlots = {
    search: ViewStyle;
    searchInput: TextStyle;
    list: ViewStyle;
    groupLabel: TextStyle;
    option: ViewStyle;
    optionActive: ViewStyle;
    optionSelected: ViewStyle;
    optionLabel: TextStyle;
    optionDescription: TextStyle;
    check: IconStyle;
};
/** One slot per button role, then one per state. */
type ButtonSlots = {
    /** The pressable box, in every variant. */
    root: ViewStyle;
    primary: ViewStyle;
    secondary: ViewStyle;
    outline: ViewStyle;
    ghost: ViewStyle;
    danger: ViewStyle;
    /** On top of the variant, with `tone="danger"`. */
    dangerTone: ViewStyle;
    hovered: ViewStyle;
    pressed: ViewStyle;
    disabled: ViewStyle;
};
type PanelSlots = {
    /** The floating panel. */
    root: ViewStyle;
    backdrop: ViewStyle;
    header: ViewStyle;
    title: TextStyle;
    description: TextStyle;
    body: ViewStyle;
    footer: ViewStyle;
};
type DockSlots = {
    /** Dismissible notice tray docked cleanly above the footer. */
    noticeTray: ViewStyle;
    /** Non-modal docked bar swapped into the footer slot. */
    footerDock: ViewStyle;
};
type SheetSlots = PanelSlots & DockSlots & {
    handle: ViewStyle;
};
/**
 * Every part you can style, by component. Slots named for a state or a
 * variant, such as `itemActive` or `primary`, apply on top of the plain slot.
 */
export type ComponentSlots = {
    /** The frame starts from the theme's `Card`. */
    Accordion: {
        root: ViewStyle;
        item: ViewStyle;
        itemOpen: ViewStyle;
        header: ViewStyle;
        headerHovered: ViewStyle;
        headerPressed: ViewStyle;
        icon: IconStyle;
        title: TextStyle;
        titleOpen: TextStyle;
        subtitle: TextStyle;
        chevron: IconStyle;
        content: ViewStyle;
    };
    ActionMenu: {
        /** The button that opens the menu. */
        root: ViewStyle;
        popover: ViewStyle;
        item: ViewStyle;
        itemActive: ViewStyle;
        itemDestructive: ViewStyle;
        itemLabel: TextStyle;
        itemLabelDestructive: TextStyle;
        itemDescription: TextStyle;
        itemShortcut: TextStyle;
        itemIcon: IconStyle;
        /** The line above the destructive actions. */
        separator: ViewStyle;
    };
    ActivityTimeline: {
        root: ViewStyle;
        item: ViewStyle;
        /** The dot beside each event. */
        marker: ViewStyle;
        /** The line between two dots. */
        line: ViewStyle;
        title: TextStyle;
        description: TextStyle;
        time: TextStyle;
        /** The words of an item with `onPress` or `href`. */
        link: ViewStyle;
        linkHovered: ViewStyle;
        linkPressed: ViewStyle;
        /** What "Show details" opens. */
        detail: ViewStyle;
        /** One day: its heading and its events. */
        group: ViewStyle;
        groupTitle: TextStyle;
    };
    AiChatPanel: {
        /** The embedded panel. An overlay takes `Drawer` or `BottomSheet` slots. */
        root: ViewStyle;
        header: ViewStyle;
        title: TextStyle;
        description: TextStyle;
        messages: ViewStyle;
        userMessage: ViewStyle;
        userText: TextStyle;
        assistantMessage: ViewStyle;
        assistantText: TextStyle;
        toolCall: ViewStyle;
        toolCallLabel: TextStyle;
        messageStatus: TextStyle;
        suggestions: ViewStyle;
        suggestion: ViewStyle;
        composer: ViewStyle;
        headerSlot: ViewStyle;
        context: ViewStyle;
        composerExtras: ViewStyle;
        characterCount: TextStyle;
    };
    AiFillBar: {
        root: ViewStyle;
        /** The button that opens and closes a collapsible bar. */
        trigger: ViewStyle;
        attachment: ViewStyle;
        attachmentLabel: TextStyle;
        actions: ViewStyle;
        composerExtras: ViewStyle;
        notices: ViewStyle;
        notice: ViewStyle;
        ambiguous: ViewStyle;
        undoBar: ViewStyle;
        /** The count with Accept all and Discard all. */
        summary: ViewStyle;
        summaryText: TextStyle;
    };
    AppShell: {
        root: ViewStyle;
        sidebar: ViewStyle;
        /** The sidebar at full width. Set its `width` here, so the rail stays slim. */
        sidebarExpanded: ViewStyle;
        topBar: ViewStyle;
        title: TextStyle;
        main: ViewStyle;
        drawer: ViewStyle;
        backdrop: ViewStyle;
    };
    AuthScreen: {
        root: ViewStyle;
        /** The frame around the form, on top of `Card`. */
        card: ViewStyle;
        /** Logo, title and subtitle. */
        brand: ViewStyle;
        title: TextStyle;
        subtitle: TextStyle;
        form: ViewStyle;
        /** The line between the code and the passkey. */
        divider: ViewStyle;
        footer: ViewStyle;
    };
    Avatar: {
        root: ViewStyle;
        /** The clipped shape around the picture, icon or initials. */
        face: ViewStyle;
        icon: IconStyle;
        initials: TextStyle;
        status: ViewStyle;
    };
    Badge: {
        root: ViewStyle;
        neutral: ViewStyle;
        accent: ViewStyle;
        success: ViewStyle;
        warning: ViewStyle;
        danger: ViewStyle;
        /** With `variant="dot"`, instead of `root` and the slots per tone. */
        plain: ViewStyle;
        /** The words of `variant="dot"`, instead of `label`. */
        plainLabel: TextStyle;
        dot: ViewStyle;
        icon: IconStyle;
        label: TextStyle;
    };
    Banner: {
        root: ViewStyle;
        icon: IconStyle;
        content: ViewStyle;
        title: TextStyle;
        body: TextStyle;
        action: ViewStyle;
    };
    BottomSheet: SheetSlots;
    Button: ButtonSlots & {
        content: ViewStyle;
        label: TextStyle;
        icon: IconStyle;
    };
    Calendar: {
        root: ViewStyle;
        header: ViewStyle;
        /** The month's name. */
        title: TextStyle;
        weekday: TextStyle;
        day: ViewStyle;
        dayToday: ViewStyle;
        /** Days between the two ends of a range. */
        dayInRange: ViewStyle;
        daySelected: ViewStyle;
        dayLabel: TextStyle;
        dayLabelSelected: TextStyle;
    };
    Card: {
        /** The frame, in every variant. */
        root: ViewStyle;
        default: ViewStyle;
        subtle: ViewStyle;
        flat: ViewStyle;
        header: ViewStyle;
        title: TextStyle;
        subtitle: TextStyle;
        content: ViewStyle;
        footer: ViewStyle;
    };
    Checkbox: {
        root: ViewStyle;
        box: ViewStyle;
        boxChecked: ViewStyle;
        icon: IconStyle;
        label: TextStyle;
        description: TextStyle;
        hint: TextStyle;
    };
    Collapsible: {
        /** The box that changes height. */
        root: ViewStyle;
        content: ViewStyle;
    };
    Combobox: PickerSlots & OptionListSlots & {
        /** One picked value, with its remove button. */
        chip: ViewStyle;
        chipLabel: TextStyle;
        /** The "Create" row at the end of the list. */
        createOption: ViewStyle;
        createLabel: TextStyle;
        /** The loading or error line above the options. */
        status: ViewStyle;
        statusText: TextStyle;
    };
    /** The list starts from the theme's `Select`, and the panel from its `Dialog`. */
    CommandPalette: Omit<PanelSlots, "description" | "footer"> & OptionListSlots & {
        /** One key of a shortcut. */
        keycap: ViewStyle;
        keycapLabel: TextStyle;
    };
    ConfirmDialog: PanelSlots & {
        acknowledgement: ViewStyle;
        cancelButton: ViewStyle;
        confirmButton: ViewStyle;
    };
    CopyField: FieldSlots & {
        control: ViewStyle;
        value: TextStyle;
        actions: ViewStyle;
        copyButton: ViewStyle;
    };
    DateField: PickerSlots;
    DateRangeFilter: PickerSlots & {
        presets: ViewStyle;
        preset: ViewStyle;
        presetActive: ViewStyle;
        presetLabel: TextStyle;
        presetLabelActive: TextStyle;
        /** The From and To boxes above the calendar. */
        bound: ViewStyle;
        boundActive: ViewStyle;
        boundLabel: TextStyle;
        boundValue: TextStyle;
    };
    Dialog: PanelSlots & DockSlots;
    /** The side panel. On phones a drawer is a `BottomSheet`. */
    Drawer: SheetSlots;
    EmptyState: {
        root: ViewStyle;
        icon: IconStyle;
        title: TextStyle;
        description: TextStyle;
    };
    FileField: FieldSlots & {
        /** The box to press or drop files on. */
        dropzone: ViewStyle;
        /** While files hang over it. */
        dropzoneActive: ViewStyle;
        dropzoneInvalid: ViewStyle;
        dropzoneDisabled: ViewStyle;
        icon: IconStyle;
        prompt: TextStyle;
        description: TextStyle;
        list: ViewStyle;
        item: ViewStyle;
        itemFailed: ViewStyle;
        preview: ViewStyle;
        itemName: TextStyle;
        itemStatus: TextStyle;
    };
    FilterPills: {
        root: ViewStyle;
        pill: ViewStyle;
        pillSelected: ViewStyle;
        label: TextStyle;
        labelSelected: TextStyle;
        count: TextStyle;
        countSelected: TextStyle;
    };
    FilterBar: {
        root: ViewStyle;
        toolbar: ViewStyle;
        search: ViewStyle;
        /** The chip that opens one filter, or the phone's button for all of them. */
        trigger: ViewStyle;
        triggerActive: ViewStyle;
        popover: ViewStyle;
        /** How many filters are on, on the phone's button. */
        badge: ViewStyle;
        badgeText: TextStyle;
        /** The words of `trayLabel`, on the phone's button. */
        triggerLabel: TextStyle;
        /** One filter's row in the phone tray, or its row of pills. */
        facet: ViewStyle;
        facetTitle: TextStyle;
        /** What is chosen, at the end of a row in the phone tray. */
        facetValue: TextStyle;
        option: ViewStyle;
        optionSelected: ViewStyle;
        optionLabel: TextStyle;
        chips: ViewStyle;
        chip: ViewStyle;
        chipLabel: TextStyle;
        /** Around your own `actions`, at the end of the toolbar. */
        actions: ViewStyle;
    };
    HitlActionCard: {
        root: ViewStyle;
        write: ViewStyle;
        destructive: ViewStyle;
        header: ViewStyle;
        title: TextStyle;
        description: TextStyle;
        payload: ViewStyle;
        payloadRow: ViewStyle;
        payloadLabel: TextStyle;
        payloadValue: TextStyle;
        diffs: ViewStyle;
        warnings: ViewStyle;
        outcomeDetail: TextStyle;
        acknowledgement: ViewStyle;
        actions: ViewStyle;
        editButton: ViewStyle;
        cancelButton: ViewStyle;
        confirmButton: ViewStyle;
        askAgainButton: ViewStyle;
        resultLink: ViewStyle;
    };
    IconButton: ButtonSlots & {
        /**
         * A theme's `color` is for plain buttons. Disabled, filled and red ones keep their
         * own.
         */
        icon: IconStyle;
    };
    Input: InputSlots;
    KeyboardSafeView: {
        root: ViewStyle;
        content: ViewStyle;
    };
    KeyboardStickyFooter: {
        root: ViewStyle;
    };
    KeyboardToolbar: {
        root: ViewStyle;
        button: ViewStyle;
        doneButton: ViewStyle;
        doneLabel: TextStyle;
    };
    LoadMore: {
        root: ViewStyle;
        count: TextStyle;
        error: ViewStyle;
        button: ViewStyle;
    };
    MarkdownView: {
        root: ViewStyle;
        heading: TextStyle;
        text: TextStyle;
        link: TextStyle;
        inlineCode: TextStyle;
        quote: ViewStyle;
        /** The number or dot before a list item. */
        marker: TextStyle;
        rule: ViewStyle;
        codeBlock: ViewStyle;
        codeHeader: ViewStyle;
        codeText: TextStyle;
        table: ViewStyle;
        tableHeader: ViewStyle;
        /** Its padding, and the font sizes below, also decide how wide columns are. */
        tableCell: ViewStyle;
        tableHeaderText: TextStyle;
        tableCellText: TextStyle;
    };
    McpConnectionsPanel: {
        root: ViewStyle;
        header: ViewStyle;
        title: TextStyle;
        description: TextStyle;
        endpoint: ViewStyle;
        endpointText: TextStyle;
        /** One permission of a connected app. */
        scope: ViewStyle;
    };
    OAuthConsentCard: {
        /** The frame, on top of `Card`. */
        root: ViewStyle;
        header: ViewStyle;
        title: TextStyle;
        subtitle: TextStyle;
        /** The address people are sent to afterwards. */
        redirect: ViewStyle;
        redirectHost: TextStyle;
        scopes: ViewStyle;
        scope: ViewStyle;
        /** A permission that can change or delete things. */
        scopeElevated: ViewStyle;
        scopeLabel: TextStyle;
        scopeDescription: TextStyle;
        account: ViewStyle;
        actions: ViewStyle;
    };
    /** Each digit's box starts from the theme's `Input.control`. */
    OtpInput: FieldSlots & {
        group: ViewStyle;
        slot: ViewStyle;
        slotActive: ViewStyle;
        slotInvalid: ViewStyle;
        slotDisabled: ViewStyle;
        digit: TextStyle;
    };
    PasskeyList: {
        root: ViewStyle;
    };
    /** The panel only. It has no padding of its own. */
    Popover: {
        root: ViewStyle;
    };
    RadioGroup: FieldSlots & {
        group: ViewStyle;
        option: ViewStyle;
        optionSelected: ViewStyle;
        optionDisabled: ViewStyle;
        indicator: ViewStyle;
        indicatorSelected: ViewStyle;
        dot: ViewStyle;
        optionLabel: TextStyle;
        optionDescription: TextStyle;
    };
    RecordActionBar: {
        root: ViewStyle;
        /** Before the footer's buttons. */
        summary: ViewStyle;
        actions: ViewStyle;
        /** Why an action cannot run, or what a footer action does. */
        hint: TextStyle;
    };
    RecordDetailView: {
        root: ViewStyle;
        header: ViewStyle;
        /** The way to this record, above the title. */
        breadcrumbs: ViewStyle;
        breadcrumb: TextStyle;
        breadcrumbCurrent: TextStyle;
        title: TextStyle;
        subtitle: TextStyle;
        /** On top of `subtitle`, when it is a link. */
        subtitleLink: TextStyle;
        actions: ViewStyle;
        aiAction: ViewStyle;
        metadata: ViewStyle;
        metadataLabel: TextStyle;
        metadataValue: TextStyle;
        tabs: ViewStyle;
        body: ViewStyle;
        footer: ViewStyle;
        /** The list behind the "More actions" button. */
        menu: ViewStyle;
        menuItem: ViewStyle;
        menuItemLabel: TextStyle;
    };
    RecordForm: {
        root: ViewStyle;
        section: ViewStyle;
        sectionHeader: ViewStyle;
        sectionTitle: TextStyle;
        sectionContent: ViewStyle;
        field: ViewStyle;
        fieldFullWidth: ViewStyle;
        /** A field that shows an AI suggestion. */
        fieldSuggested: ViewStyle;
        /** The badge, reason and buttons under a suggested field. */
        suggestion: ViewStyle;
        note: TextStyle;
        /** One row of a `rows` field. */
        row: ViewStyle;
        actions: ViewStyle;
        footer: ViewStyle;
        /** The bar around the footer with `pinnedFooter`. */
        pinnedFooter: ViewStyle;
    };
    RecordSaveBar: {
        root: ViewStyle;
        /** Holds the summary and the reason. */
        summary: ViewStyle;
        /** Why it cannot be saved yet. */
        blocked: TextStyle;
        actions: ViewStyle;
    };
    RecordTable: {
        root: ViewStyle;
        toolbar: ViewStyle;
        /** The frame around the rows. */
        surface: ViewStyle;
        headerRow: ViewStyle;
        headerCell: ViewStyle;
        headerText: TextStyle;
        row: ViewStyle;
        /** Every second row, for stripes. */
        rowAlternate: ViewStyle;
        /** Set it too when a row slot sets a background. */
        rowHovered: ViewStyle;
        cell: ViewStyle;
        cellText: TextStyle;
        /** One record on a phone. */
        card: ViewStyle;
        cardAlternate: ViewStyle;
        cardPressed: ViewStyle;
        cardTitle: TextStyle;
        /** The amount at the end of a card's last line. */
        cardValue: TextStyle;
        /** The quieter values on a card's second and third line. */
        cardText: TextStyle;
        /** "Sorted by Due" above the cards. */
        sortText: TextStyle;
        /** The row whose record is open. Stripes do not apply to it. */
        rowActive: ViewStyle;
        cardActive: ViewStyle;
        rowSelected: ViewStyle;
        cardSelected: ViewStyle;
        /** The box that selects a row, on top of `Checkbox.box`. */
        selectBox: ViewStyle;
        selectBoxChecked: ViewStyle;
        /** Holds `rowActions`, outside the part that opens the row. */
        rowActions: ViewStyle;
        bulkBar: ViewStyle;
        bulkCount: TextStyle;
        bulkActions: ViewStyle;
        /** The message above rows that could not be refreshed. */
        errorBanner: ViewStyle;
        /** Shown while there are no rows yet. */
        loading: ViewStyle;
        /** The totals, on top of `row` in a table and `card` on a phone. */
        summaryRow: ViewStyle;
        summaryText: TextStyle;
        /** Around your own `footer`. */
        footerContent: ViewStyle;
        /** The bar with the count and "Load more", under the rows or the cards. */
        footer: ViewStyle;
        /** The count itself. */
        summary: TextStyle;
        /** The "Load more" or "Retry" button. */
        loadMore: ViewStyle;
        loadMoreError: TextStyle;
    };
    ResponsiveGrid: {
        root: ViewStyle;
        cell: ViewStyle;
    };
    ScreenHeader: {
        root: ViewStyle;
        /** The way to this screen, above the title. */
        breadcrumbs: ViewStyle;
        breadcrumb: TextStyle;
        breadcrumbCurrent: TextStyle;
        /** Menu and back button, title and actions. */
        bar: ViewStyle;
        backButton: ViewStyle;
        title: TextStyle;
        subtitle: TextStyle;
        /** On top of `subtitle`, when it is a link. */
        subtitleLink: TextStyle;
        badges: ViewStyle;
        actions: ViewStyle;
        aiAction: ViewStyle;
    };
    SegmentedControl: {
        root: ViewStyle;
        /** The box that slides behind the selected segment. */
        indicator: ViewStyle;
        segment: ViewStyle;
        label: TextStyle;
        labelSelected: TextStyle;
    };
    /** A chip that opens a list. The list starts from the theme's `Select`. */
    SearchableFilter: OptionListSlots & {
        /** The chip. */
        root: ViewStyle;
        rootActive: ViewStyle;
        rootOpen: ViewStyle;
        rootDisabled: ViewStyle;
        icon: IconStyle;
        label: TextStyle;
        /** What is chosen, after the label. */
        value: TextStyle;
        chevron: IconStyle;
        clearButton: IconStyle;
        popover: ViewStyle;
        /** The line with the count, "Select all" and "Clear". */
        actions: ViewStyle;
        actionsText: TextStyle;
        /** Holds "Load more", under the options. */
        loadMore: ViewStyle;
        /** The box before each option. `check` is the tick in it. */
        checkbox: ViewStyle;
        checkboxSelected: ViewStyle;
        /** The loading or error line above the options. */
        status: ViewStyle;
        statusText: TextStyle;
        /** The "Create" row at the end of the list. */
        createOption: ViewStyle;
        createLabel: TextStyle;
    };
    Select: FieldSlots & OptionListSlots & {
        trigger: ViewStyle;
        triggerOpen: ViewStyle;
        triggerInvalid: ViewStyle;
        triggerDisabled: ViewStyle;
        value: TextStyle;
        /** The value text while nothing is chosen. */
        placeholder: TextStyle;
        valueDisabled: TextStyle;
        chevron: IconStyle;
        popover: ViewStyle;
    };
    /** The frame starts from the theme's `Card`. */
    SettingsGroup: {
        root: ViewStyle;
        title: TextStyle;
        description: TextStyle;
        surface: ViewStyle;
        divider: ViewStyle;
        footer: TextStyle;
    };
    SettingsRow: {
        root: ViewStyle;
        rowHovered: ViewStyle;
        rowPressed: ViewStyle;
        /** Icon, words and value. The accessory sits after it. */
        row: ViewStyle;
        icon: IconStyle;
        label: TextStyle;
        labelDestructive: TextStyle;
        description: TextStyle;
        value: TextStyle;
        error: TextStyle;
    };
    SideMenu: {
        root: ViewStyle;
        header: ViewStyle;
        /** Around `topSlot`, between the brand and the items. */
        top: ViewStyle;
        section: ViewStyle;
        sectionTitle: TextStyle;
        /** Around the built-in search. */
        search: ViewStyle;
        /** The arrow of a section that opens and closes. */
        sectionChevron: IconStyle;
        item: ViewStyle;
        itemHovered: ViewStyle;
        itemActive: ViewStyle;
        itemLabel: TextStyle;
        itemLabelActive: TextStyle;
        /** The icon follows the label's color unless this sets one. */
        itemIcon: IconStyle;
        itemIconActive: IconStyle;
        /** Around `footerItems`, above `footer`. */
        footerItems: ViewStyle;
        footer: ViewStyle;
    };
    Skeleton: {
        root: ViewStyle;
        /** One line of `text`, or the only shape of `rect` and `circle`. */
        shape: ViewStyle;
        /** The frame of `card`, on top of the theme's `Card`. */
        card: ViewStyle;
    };
    SideMenuBrand: {
        root: ViewStyle;
        name: TextStyle;
        subtitle: TextStyle;
    };
    Sparkline: {
        root: ViewStyle;
    };
    StatStrip: {
        root: ViewStyle;
        item: ViewStyle;
        /** A figure with `onPress` or `href`. */
        itemHovered: ViewStyle;
        itemPressed: ViewStyle;
        label: TextStyle;
        value: TextStyle;
        hint: TextStyle;
    };
    Switch: {
        root: ViewStyle;
        track: ViewStyle;
        trackOn: ViewStyle;
        knob: ViewStyle;
        knobOn: ViewStyle;
        label: TextStyle;
        description: TextStyle;
    };
    Tabs: {
        root: ViewStyle;
        /** The mark that slides. It starts from the look of `tabSelected`. */
        indicator: ViewStyle;
        tab: ViewStyle;
        tabSelected: ViewStyle;
        label: TextStyle;
        labelSelected: TextStyle;
        count: TextStyle;
    };
    TextArea: InputSlots;
    TimeField: PickerSlots & OptionListSlots;
    TimeSeriesChart: {
        root: ViewStyle;
        /** The names and figures above the plot. */
        header: ViewStyle;
        seriesLabel: TextStyle;
        seriesValue: TextStyle;
        /** When the figures above the plot are from. */
        time: TextStyle;
        /** The area people point at, without the axis words. */
        plot: ViewStyle;
        axisLabel: TextStyle;
        empty: ViewStyle;
    };
    Toast: {
        root: ViewStyle;
        icon: IconStyle;
        title: TextStyle;
        description: TextStyle;
    };
};
export type ComponentName = keyof ComponentSlots;
/** Optional styles for a set of slots. */
export type SlotStyles<Slots> = {
    readonly [Slot in keyof Slots]?: StyleProp<Slots[Slot]>;
};
/** What a component's `styles` prop takes. */
export type ComponentStyles<Name extends ComponentName> = SlotStyles<ComponentSlots[Name]>;
/** What `theme.components` takes. */
export type ThemeComponentStyles = {
    readonly [Name in ComponentName]?: ComponentStyles<Name>;
};
export {};

# @phouse/app-kit guide for coding agents

`@phouse/app-kit` connects a server to `@phouse/ui`. It adds TanStack Query, so the
visual package never has to.

| You are building                                                | Use                                   |
| --------------------------------------------------------------- | ------------------------------------- |
| A form, dialog, menu, or a list that fits in memory             | `@phouse/ui` alone                    |
| An app that already fetches with something else, such as Convex | `@phouse/ui` alone, `mode="server"`   |
| A list your server searches, sorts, filters or pages            | `useServerRecordTable`                |
| A field that searches people, sites or parts on your server     | `useAsyncCombobox`                    |
| A filter whose choices are on your server                       | `useAsyncFilterFacet`                 |
| A whole screen: header, filters, list and open record           | `DataScreen` + `useServerRecordTable` |
| One record or a small list, with loading and errors             | `QueryState`                          |
| A "Load more" button under your own list                        | `LoadMoreQuery`                       |
| A form that saves to your server, with or without files         | `useOperationForm`                    |
| A screen people should not leave by accident                    | `useUnsavedChangesGuard`              |

Neither package has a router, sign-in or HTTP client. Pass your own functions in.

## Setup

```sh
npm install github:pHouse-Productions/phouse-ui#v0.1.13
npm install react-native-web react-native-safe-area-context react-native-svg lucide-react-native zod
npm install @tanstack/react-query@5   # only for phouse-ui/app-kit
```

Import from `phouse-ui/app-kit` and `phouse-ui`. This guide says `@phouse/app-kit` and
`@phouse/ui`, which are the same packages inside this repository. For Next.js, also set up
`withPhouseUi()` from `phouse-ui/next`, as
[the UI guide](../ui/AGENT_GUIDE.md#from-an-app-outside-this-repository) shows.

```tsx
import { UIProvider } from "@phouse/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();

export const App = () => (
  <QueryClientProvider client={queryClient}>
    <UIProvider>
      <JobsScreen />
    </UIProvider>
  </QueryClientProvider>
);
```

Create the client once, outside the component. The examples below share this:

```tsx
type Job = { id: string; title: string; status: string; due: string };

const columns: RecordColumn<Job>[] = [
  { key: "title", header: "Job", value: (job) => job.title, mobile: "title" },
  {
    key: "status",
    header: "Status",
    value: (job) => job.status,
    mobile: "status",
  },
  { key: "due", header: "Due", type: "date", value: (job) => job.due },
];
```

## useServerRecordTable

```tsx
const JobList = ({ tenantId }: { tenantId: string }) => {
  const jobs = useServerRecordTable<Job>({
    queryKey: ["jobs", tenantId],
    queryFn: ({ search, sort, filters, cursor, pageSize, signal }) =>
      api.listJobs({
        tenantId,
        search,
        sort,
        filters,
        cursor,
        pageSize,
        signal,
      }),
    getRowId: (job) => job.id,
    initialSort: { key: "due", direction: "asc" },
  });
  return (
    <RecordTable aria-label="Jobs" columns={columns} {...jobs.tableProps} />
  );
};
```

`queryFn` returns one page:

```ts
{ rows: Job[], nextCursor: string | null, totalCount?: number }
```

A server that pages by number reads `page` (from 1) and returns `hasMore` instead of
`nextCursor`. With only a `totalCount`, the hook counts the loaded rows.

- **Options:** `queryKey`, `queryFn`, `getRowId`, `pageSize` (25), `searchDebounceMs`
  (250), `enabled`, `staleTime`. `search`, `sort` and `filters` can each be controlled
  (`search` + `onSearchChange`) or start from `initialSearch`, `initialSort` and
  `initialFilters`.
- **Returns:** `tableProps`, `query`, `rows`, `totalCount`, `search`, `setSearch`,
  `sort`, `setSort`, `filters`, `setFilters`, `isFiltered`, `resetFilters`, `refetch`.
- Put everything else that changes the answer, such as the tenant, in `queryKey`. The
  hook adds the search, sort, filters and page size. Rows of one key never show under
  another.
- Typing shows at once. The request waits for a pause, and an outdated one is
  cancelled through `signal`.
- Loaded rows stay during a refresh and after a failure. "Try again" repeats only the
  part that failed.
- When only the next page fails, `tableProps` has it as `loadMoreError`, with
  `onRetryLoadMore`. The table's last bar shows the message and "Retry". `tableProps.error`
  is for the list itself.
- After a change, call `queryClient.invalidateQueries({ queryKey: ["jobs", tenantId] })`.

## useAsyncCombobox

```tsx
const CrewField = ({ job, crewIds, setCrewIds }: CrewFieldProps) => {
  const crew = useAsyncCombobox({
    queryKey: ["people"],
    queryFn: ({ search, signal }) => api.findPeople({ search, signal }),
    multiple: true,
    value: crewIds,
    onValueChange: setCrewIds,
    selectedOptions: job.crew.map(({ id, name }) => ({
      value: id,
      label: name,
    })),
    onCreate: async (name) => {
      const person = await api.addPerson({ name });
      return { value: person.id, label: person.name };
    },
  });
  return <Combobox label="Crew" {...crew.comboboxProps} />;
};
```

- `queryFn` returns `{ value, label, description? }[]`. Limit it on the server.
- Leave `multiple` out for one value. `value` is then `string | null`.
- `selectedOptions` names the values a saved record came with. Later picks are
  remembered.
- Nothing is fetched until the list opens. An old answer never replaces a newer one.
- `onCreate` returns the new option. The hook picks it and loads `queryKey` again.
  Name other lists in `invalidateKeys`. A rejected promise shows its message.
- **Returns:** `comboboxProps`, `query`, `search`, `selectedOptions`, `isCreating`. For
  your own look, pass `comboboxProps` to `useCombobox`.

## useAsyncFilterFacet

```tsx
const JobsScreen = () => {
  const jobs = useServerRecordTable<Job>({
    queryKey: ["jobs"],
    queryFn: api.listJobs,
    getRowId: (job) => job.id,
  });
  const lead = useAsyncFilterFacet<Job>({
    key: "lead",
    label: "Lead",
    multiple: true,
    queryKey: ["people"],
    queryFn: ({ search, signal }) => api.findPeople({ search, signal }),
    selected: jobs.filters.lead,
    loadSelected: ({ values, signal }) =>
      api.getPeople({ ids: values, signal }),
  });
  return (
    <DataScreen
      list={jobs}
      header={{ title: "Jobs" }}
      columns={columns}
      facets={[lead.facet]}
    />
  );
};
```

- `queryFn` returns `{ value, label, description? }[]`. Limit it on the server.
- Nothing is fetched until the filter opens. Typing waits for a pause, an outdated request
  is cancelled through `signal`, and an old answer never replaces a newer one.
- A failed search shows its message and "Try again" in the list.
- Every name it has seen stays, so a chip keeps its name while the search changes. Another
  `queryKey`, such as another tenant's, starts over.
- For values from a link, pass `selectedOptions` if you have the names. Or pass `selected`
  and `loadSelected`, which fetches only the names that are missing.
- **Options:** `key`, `label`, `icon`, `multiple`, `queryKey`, `queryFn`,
  `searchDebounceMs` (250), `enabled`, `staleTime`, `selected`, `selectedOptions`,
  `loadSelected`, `onOpenChange`, and `value`, which only a list that filters in memory
  needs.
- **Returns:** `facet`, `query` and `search`. The facet also works in `useFilterBar` and
  `FilterBar`.

## DataScreen

```tsx
const JobsScreen = () => {
  const jobs = useServerRecordTable<Job>({
    queryKey: ["jobs"],
    queryFn: api.listJobs,
    getRowId: (job) => job.id,
  });
  return (
    <DataScreen
      list={jobs}
      header={{
        title: "Jobs",
        actions: [
          {
            id: "new",
            label: "New job",
            icon: Plus,
            priority: 1,
            onPress: addJob,
          },
          { id: "export", label: "Export", onPress: exportJobs },
        ],
      }}
      columns={columns}
      facets={[
        {
          key: "status",
          label: "Status",
          options: statuses,
          multiple: true,
          value: (job) => job.status,
        },
        {
          key: "due",
          label: "Due",
          type: "dateRange",
          value: (job) => job.due,
        },
      ]}
      renderDetail={(job, { close }) => (
        <RecordDetailView title={job.title} onClose={close} />
      )}
      getDetailTitle={(job) => job.title}
      display={{ storageKey: "jobs" }}
      tableProps={{ selectable: true, bulkActions }}
    />
  );
};
```

- It fills its parent and scrolls by itself. Give the parent a height and do not wrap
  it in a `ScrollView`.
- An open record sits beside the list when the screen has 880px or more. Below that
  it opens in a `Drawer`, which is a bottom sheet on phones.
- The open record slides in and out. Your `renderDetail` stays mounted until it is gone. A
  record that is open from the start, as from a link, is in place at once.
- Beside the list, a `RecordDetailView` has no expand button, because there is no drawer to
  widen. Pass it `expandHref` or `onExpand` to link to the record's own page.
- To keep the open record in the URL, control `activeRowId` with
  `onActiveRowIdChange`. Pass the record itself as `activeRow` when the list may not
  have loaded it.
- On your server, read a date range with
  `decodeDateRange(filters.due?.[0])` from `@phouse/ui/utils/dateOnly`. It gives
  `{ start, end }`, and either can be null.
- `display` adds column choices and a table or cards switch. It takes the options of
  `useTableDisplay` without `columns`: `storageKey`, `storage` and `defaultView`. On phones,
  pass `storage: AsyncStorage` to keep the choices after the app closes.
- `refreshable` (on by default) adds pull to refresh on iOS and Android, and a refresh
  button elsewhere. Both call `list.refetch`.
- The header shows `list.totalCount` beside the title. Set `count: undefined` in `header`
  to leave it out.
- Phones sort inside the filter sheet. The line above the cards names the current sort.
- Without `renderDetail`, open a page with `tableProps={{ onRowPress }}`.
- The count, "Load more" and a failed page share one bar at the end of the table. Do not add
  a `LoadMoreQuery`. Change the bar through `tableProps`: `footerLabel` for other words, or
  `footer` for all of it. `getRowHref`, `getRowDepth` and `summaryRow` go there too. See
  "The end of a table" in the UI guide.
- `header` takes all props of `ScreenHeader`, so `leading: <AppShellMenuButton />` and
  `breadcrumbs` work.
- **More props:** `columnsBesideDetail`, `searchPlaceholder`, `getRowLabel`,
  `initialActiveRowId`, `detailWidth` (420), `children` (between filters and table),
  `filterBarProps`, `styles` (`root`, `content`, `detail`) and `style`.
- `filterBarProps` takes `searchable`, `searchDebounceMs`, `presentation`, `activeFilters`,
  `chipLayout`, `trayLabel`, `styles` and `style` of the `FilterBar`. `activeFilters` is `"clear"` by default, so an
  active filter shows once, on its chip. Phones get one button for all filters.

## QueryState

```tsx
const JobPage = ({ id }: { id: string }) => {
  const job = useQuery({
    queryKey: ["jobs", id],
    queryFn: () => api.getJob(id),
  });
  return (
    <QueryState
      query={job}
      errorTitle="This job did not load"
      skeleton={
        <Skeleton variant="card" lines={4} aria-label="Loading the job" />
      }
    >
      {(data) => <JobDetails job={data} />}
    </QueryState>
  );
};
```

- It draws the skeleton until the first answer, then `children`. A failed refresh
  shows a message above what was there. The data stays.
- Loaded content fades in after the skeleton, and the refresh message opens and closes. Data
  that is there from the first render does not fade. Both follow `theme.motion` and
  reduced motion.
- "Try again" is left out when the server refused access. `isForbiddenError` finds a 403
  or a `FORBIDDEN` code on the error, its `response` or its `data`. For another shape,
  pass `isForbidden={job.error?.message === "no-access"}`.
- For an empty answer, pass `isEmpty={(data) => data.length === 0}` and
  `empty={<EmptyState … />}`.

## LoadMoreQuery

```tsx
const jobs = useInfiniteQuery({
  queryKey: ["jobs"],
  queryFn: ({ pageParam }) => api.listJobs({ page: pageParam }),
  initialPageParam: 1,
  getNextPageParam: (last) => last.nextPage,
});

<QueryState query={jobs} skeleton={<Skeleton variant="card" />}>
  {({ pages }) => {
    const rows = pages.flatMap((page) => page.rows);
    return (
      <>
        {rows.map((job) => (
          <JobRow key={job.id} job={job} />
        ))}
        <LoadMoreQuery
          query={jobs}
          loadedCount={rows.length}
          totalCount={pages[0]?.totalCount}
        />
      </>
    );
  }}
</QueryState>;
```

For your own button, spread `useInfiniteLoadMore(jobs, { loadedCount, totalCount })` on
a `LoadMore`. `RecordTable` with `useServerRecordTable` already has one.

## useOperationForm

```tsx
const NewQuote = ({ visible, onClose }: NewQuoteProps) => {
  const [files, setFiles] = useState<readonly FileFieldItem<string>[]>([]);
  const quote = useOperationForm({
    schema: QuoteSchema,
    fields: quoteFields,
    mutationFn: (values) =>
      api.addQuote({
        ...values,
        fileIds: files.flatMap(({ uploaded }) => uploaded ?? []),
      }),
    invalidateKeys: [["quotes"]],
    isExtraDirty: files.length > 0,
    onSuccess: () => {
      setFiles([]);
      onClose();
    },
  });
  return (
    <Drawer
      visible={visible}
      onClose={onClose}
      title="New quote"
      dirty={quote.isDirty}
    >
      <RecordForm {...quote.formProps} submitLabel="Save quote">
        <FileField
          label="Vendor's quote"
          value={files}
          onValueChange={setFiles}
          upload={(file, { signal }) => api.uploadFile(file, { signal })}
          onBusy={quote.onBusy}
        />
      </RecordForm>
    </Drawer>
  );
};
```

- Saving stays off while `onBusy` reports true. With several `FileField`s, spread
  `{...quote.getBusyProps("photos")}` on each instead, under its own name.
- Messages from the server land on their fields when the error has
  `fieldErrors: { email: ["Already used"] }`. `errors` and `issues` work too, also inside
  `data`, `body` or `response.data`. For another shape, return `{ fields, form? }` from `mapServerErrors`, or null.
  The first refused field gets focus.
- Someone closing the drawer without saving keeps the draft. Call `quote.reset()` in
  `onClose` to clear it.
- **Options:** `schema`, `fields`, `initialValues`, `mutationFn`,
  `onSuccess(result, values)`, `invalidateKeys`, `resetOnSuccess` (true),
  `isExtraDirty`, `mapServerErrors`, `guard`, `busyMessage`.
- **Returns:** `form`, `formProps`, `onBusy`, `getBusyProps`, `isBusy`, `isDirty`,
  `canSubmit`, `submit`, `reset`, `guard`, `mutation`.
- With `guard: true`, or the options of `useUnsavedChangesGuard`, render
  `{quote.guard.dialog}` too.

## useUnsavedChangesGuard

Expo Router for SDK 58, and React Navigation 8:

```tsx
import { useNavigation, usePreventRemove } from "expo-router";

const guard = useUnsavedChangesGuard(form.isDirty, {
  navigation: useNavigation(),
  usePreventRemove,
});

return (
  <>
    {fields}
    {guard.dialog}
  </>
);
```

React Navigation 6 and 7 need only `{ navigation: useNavigation() }`. A plain web app
needs no options.

- It covers the browser's Back button, a closed tab, the Android back button, swipes
  and your router. A closed tab shows the browser's own question.
- SDK 58 has no `beforeRemove` event any more. TypeScript complains when you leave
  `usePreventRemove` out there.
- For your own links, such as a menu that replaces the screen, ask first:
  `if (await guard.confirmLeave()) router.replace("/jobs")`.
- Call `guard.allowLeave()` right before you leave after a save. `useOperationForm`
  does this for you.
- Change the words with `title`, `description`, `confirmLabel` and `cancelLabel`.
- For a form in a `Drawer` or `Dialog`, `dirty` on the panel is enough. Add the guard to
  cover the browser's Back button too.

For the parts themselves, read `@phouse/ui/AGENT_GUIDE.md`.

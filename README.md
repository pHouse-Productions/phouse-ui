# pHouse UI

React Native and web components with five curated themes, custom themes and an app
shell, plus a live showcase.
Components use plain `StyleSheet` and theme tokens, so they need no Tailwind,
Babel or Metro setup.

| Path               | What it is                                                    |
| ------------------ | ------------------------------------------------------------- |
| `packages/ui`      | `@phouse/ui`, the component package                           |
| `packages/app-kit` | `@phouse/app-kit`, server lists and screens on TanStack Query |
| `packages/next`    | `@phouse/next`, the Next.js config helper                     |
| `lib`              | The built package that apps install. Never edit it by hand    |
| `apps/showcase`    | `@phouse/ui-showcase`, the Expo gallery (native/web)          |

## Install

The package installs straight from GitHub with npm or pnpm. It comes built, so your app
needs no build tools for it.

| Import                     | Workspace name              | What it has                                   |
| -------------------------- | --------------------------- | --------------------------------------------- |
| `phouse-ui`                | `@phouse/ui`                | Components, themes and hooks                  |
| `phouse-ui/app-kit`        | `@phouse/app-kit`           | Server lists, screens and forms               |
| `phouse-ui/utils/dateOnly` | `@phouse/ui/utils/dateOnly` | Date functions without React, for servers too |
| `phouse-ui/markdown`       | `@phouse/ui/markdown`       | Markdown to plain text without React          |
| `phouse-ui/records`        | `@phouse/ui/records`        | Record relationships, counts, and breadcrumbs |
| `phouse-ui/records/core`   | `@phouse/ui/records/core`   | Pure TypeScript record relationship helpers   |
| `phouse-ui/next`           | `@phouse/next`              | `withPhouseUi()` for your `next.config` file  |

The guides and the examples below use the workspace names. In your app, use the import
from the first column.

### Next.js

Tested with Next.js 16.4, React 19.3, React Native Web 0.22 and Zod 4.6, without Expo.
Both Turbopack and webpack work.

```sh
npm install github:pHouse-Productions/phouse-ui#v0.1.13
npm install react-native-web react-native-safe-area-context react-native-svg lucide-react-native zod
npm install @tanstack/react-query@5   # only for phouse-ui/app-kit
```

```ts
// next.config.ts
import type { NextConfig } from "next";
import { withPhouseUi } from "phouse-ui/next";

const nextConfig: NextConfig = {
  // your own Next.js settings
};

export default withPhouseUi(nextConfig);
```

`withPhouseUi` points `react-native` at `react-native-web`, picks the browser version of
each file, and has Next.js compile the packages that need it. It keeps your own settings,
including a `webpack` function, and your own aliases win.

The components are Client Components. Use them in files that start with `"use client"`:

```tsx
// src/app/page.tsx
"use client";

import { Button, UIProvider } from "phouse-ui";

export default function Page() {
  return (
    <UIProvider defaultPreset="executiveLight">
      <Button onPress={() => alert("Saved")}>Save changes</Button>
    </UIProvider>
  );
}
```

`AppShell` and `DataScreen` fill their parent, so give the page a height in
`src/app/layout.tsx`:

```tsx
<html lang="en" style={{ height: "100%" }}>
  <body style={{ margin: 0, height: "100%", display: "flex" }}>{children}</body>
</html>
```

npm also installs `react-native`, because `react-native-svg` and others ask for it.
TypeScript reads its types. Your browser bundle does not include it.

#### `fetch` mocks and React Native's types

React Native's types declare globals, and one is a second `fetch` that does not take a
`URL`. TypeScript loads them as soon as any file in the same `tsconfig.json` imports
`phouse-ui`, `lucide-react-native` or `react-native`. Installing the packages alone does
not. `phouse-ui` cannot prevent this, because its types and those of
`lucide-react-native` build on React Native's.

App code that calls `fetch` keeps working. A typed mock, such as `vi.fn<typeof fetch>()`,
can fail with "Type 'URL' is not assignable to type 'RequestInfo'". Give tests that do not
import components their own config:

```jsonc
// tests/tsconfig.json
{
  "extends": "../tsconfig.json",
  "include": ["./**/*.ts"],
  "exclude": [],
}
```

Then add `"tests"` to `exclude` in the main `tsconfig.json`, and check both with
`tsc --noEmit && tsc --noEmit -p tests`. If you use path aliases or global type files, keep
them reachable from both. `skipLibCheck` and `types` do not help here.

For a test that mocks `fetch` and also imports components, name the type yourself:

```ts
type Fetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

const request = vi.fn<Fetch>();
```

### Expo

```sh
npm install github:pHouse-Productions/phouse-ui#v0.1.13
npx expo install react-native-safe-area-context react-native-svg
npm install lucide-react-native zod
npm install @tanstack/react-query@5   # only for phouse-ui/app-kit
```

For Expo web, also run `npx expo install react-dom react-native-web`. No Metro or Babel
settings are needed.

### Versions

| Package                          | Version               | Needed for                               |
| -------------------------------- | --------------------- | ---------------------------------------- |
| `react`                          | `^19.2.0`             | Everything                               |
| `zod`                            | `^3.23.0 \|\| ^4.0.0` | Everything                               |
| `lucide-react-native`            | `^1.0.0`              | Everything                               |
| `react-native-svg`               | `>=15`                | Everything                               |
| `react-native-safe-area-context` | `>=5`                 | Everything                               |
| `react-native`                   | `>=0.88`              | iOS, Android and types                   |
| `react-dom`                      | `^19.2.0`             | Web                                      |
| `react-native-web`               | `>=0.21`              | Web                                      |
| `@tanstack/react-query`          | `^5.0.0`              | `phouse-ui/app-kit`, `phouse-ui/records` |

React 18 does not work. The components use `ref` as a prop and `useEffectEvent`, which
came with React 19 and 19.2.

## Two layers

```text
Your app            routes, sign-in, API calls
   │
   ├── @phouse/app-kit    useServerRecordTable, useAsyncCombobox, DataScreen,
   │        │             QueryState, useOperationForm, useUnsavedChangesGuard
   │        │             needs @tanstack/react-query
   ▼        ▼
@phouse/ui          components, themes and headless hooks
                    never fetches, no router, no query library
```

- Use `@phouse/ui` alone for forms, dialogs, menus and lists that fit in memory, or when
  your app already fetches in its own way.
- Add `@phouse/app-kit` when your server searches, sorts, filters, pages or saves forms.

## Quick start

Needs Node 22 or later and pnpm.

```sh
pnpm install
pnpm dev          # showcase in the browser, with reload
pnpm build:web    # static export to apps/showcase/dist
pnpm serve:web    # serve that export at http://127.0.0.1:4173
```

Set `HOST` or `PORT` to change where `serve:web` listens. For iOS or Android,
run `pnpm --filter @phouse/ui-showcase start`.

The bottom of the showcase menu names the commit and the time of the build.
`apps/showcase/app.config.js` records them in memory, so no tracked file changes. Set
`EXPO_PUBLIC_BUILD_COMMIT` or `EXPO_PUBLIC_BUILT_AT` to use your own.

## Use it in an app

```tsx
import { Button, UIProvider } from "@phouse/ui";

export const App = () => (
  <UIProvider defaultPreset="executiveLight">
    <Button onPress={save}>Save changes</Button>
  </UIProvider>
);
```

For your own brand, build a theme from a preset. Hover, tint, label and focus
colors follow the accent.

```tsx
import { createTheme, UIProvider } from "@phouse/ui";

const brandTheme = createTheme("executiveLight", {
  colors: { accent: "#0F766E" },
  radii: { md: 2, lg: 4 },
});

<UIProvider preset={brandTheme}>{app}</UIProvider>;
```

Themes also take `fonts`, `density`, `borders`, `shadows`, `motion` and per-component
styles. Each component has a `styles` prop for its parts, and hooks such as
`useSelect` give you the behavior alone.

The package also has parts for business apps:

- **Lists:** `RecordTable` works in memory or with `mode="server"`, with row selection
  and bulk actions. Columns never overlap, and phones get cards with the same colors and
  units. Rows can be links, sit in groups and end in totals. One bar at the end has the
  count and "Load more". A table in a side pane can follow its own width, and short columns
  keep the small width you give them. `useTableDisplay` lets people hide columns and switch between a table and cards.
  Pull to refresh works on phones, and a button does the same elsewhere.
- **Pickers:** `DateField`, `TimeField`, `DateRangeFilter` and `Combobox`. No native
  modules.
- **Motion:** `Collapsible`, `Accordion` with `AccordionItem`, and `Presence`. They follow
  `theme.motion`, and `useReducedMotion` for people who turned movement off. They use React
  Native's own `Animated`, so they run in Expo Go.
- **App frame:** `AppShell` and `SideMenu`. `AppShellMenuButton` and `useAppShell` let a
  screen's own header open the menu. The menu can search itself, count in closed groups and
  keep items at the bottom.
- **Actions:** `ScreenHeader`, with breadcrumbs, and `ActionMenu`.
- **Panels:** `Dialog`, also at full size, `Drawer`, `BottomSheet` and `Popover`.
- **Filters:** `FilterBar` and `SearchableFilter` give each filter a chip with a list to
  search and tick, from memory or your server. A filter can also be a plain on or off. Many
  chips wrap and keep their words. Phones get one button and a bottom sheet,
  which also holds the sort.
- **Record actions:** `RecordShell` draws a record from one list of `RecordAction`s. Each names
  its slot: footer, bar or menu. It asks about unsaved edits first, and shows Save and
  Discard while there are some, with room for a second save and a total. `useRecordActions`,
  `RecordActionBar`, `RecordActionMenu` and `RecordSaveBar` do the same in your own frame.
- **Workflows:** `RecordDetailView`, `ActivityTimeline` and `ResponsiveGrid`.
- **AI:** `RecordForm` fills itself from pasted text, and `AiChatPanel` asks a person
  before it changes or sends anything. You bring the backend.
- **Sign-in:** `AuthScreen`, `OtpInput` and `PasskeyList`. Browsers can offer passkeys in the
  email field. You bring the auth service.
- **Charts:** `TimeSeriesChart` for lines and bars over time, and `Sparkline` for a trend in
  a table cell. They use `react-native-svg` and no chart library.
- **Markdown:** `MarkdownView` shows comments and descriptions on web and phones. It never
  runs HTML. Links can ask before they leave your app, tables wrap to fit, and
  `markdownToPlainText` gives only the words, also on a server. Add `.meta({ markdown: true })`
  to a Zod 4 field, and `RecordForm` and `RecordDetailView` treat it as Markdown.
- **Commands:** `CommandPalette` finds and runs a command. `useKeyboardShortcut` adds keys
  such as Cmd+K or C in a browser, and stays out of the way while someone types.
- **People:** `Avatar`, with a picture, an icon or initials.
- **Files:** `FileField` uploads right away, retries, and can have an AI read each file.
- **Phone modules:** pass your own file picker to `FileField` and your own clipboard to
  `UIProvider`. The package never installs one for you.
- **Unsaved changes:** `dirty` on `Dialog`, `Drawer` and `BottomSheet`, and
  `useUnsavedChanges` for a screen.
- **Loading:** `Skeleton` and `LoadMore`.
- **Settings:** `SettingsGroup`, `SettingsRow` and `ThemeSelector`, which can follow the
  device's light or dark setting.
- **AI access:** `McpConnectionsPanel` and `OAuthConsentCard`.
- **Phone keyboard:** `KeyboardSafeView`, `KeyboardStickyFooter` and
  `KeyboardToolbar`. They run in Expo Go.

The showcase has 10 skins, such as Print Editorial and Terminal Ops, built only with
`createTheme`. Copy one from `apps/showcase/src/features/themeBuilder/skins`.

Wrap the app once. `UIProvider` supplies the theme, safe areas, overlays and
toasts.

With a server behind it, a whole screen is one hook and one component:

```tsx
import { DataScreen, useServerRecordTable } from "@phouse/app-kit";

const jobs = useServerRecordTable<Job>({
  queryKey: ["jobs"],
  queryFn: api.listJobs,
  getRowId: (job) => job.id,
});

<DataScreen list={jobs} header={{ title: "Jobs" }} columns={columns} />;
```

Wrap the app in a `QueryClientProvider` for this. The package also shows loading and
errors with `QueryState`, fills filters from your server with `useAsyncFilterFacet`, saves forms with `useOperationForm`, and asks before unsaved
work is lost with `useUnsavedChangesGuard`. See
[`packages/app-kit/AGENT_GUIDE.md`](packages/app-kit/AGENT_GUIDE.md).

Read [`packages/ui/AGENT_GUIDE.md`](packages/ui/AGENT_GUIDE.md) before building
screens. It lists every component, token and design rule, for people and for
coding agents.

## Checks

```sh
pnpm typecheck
pnpm test
pnpm format:check
pnpm build:lib:check   # fails when lib/ does not match packages/
```

After a change in `packages/`, run `pnpm build:lib` and commit `lib/` with it. The root
`package.json` must never get a `prepare`, `build` or `postinstall` script, because npm
would then run it in every app that installs from GitHub.

A pre-commit hook formats staged files. After changing
`apps/showcase/src/config/brandMark.json`, redraw the icons with
`pnpm --filter @phouse/ui-showcase generate:icons`.

## License

[MIT](LICENSE)

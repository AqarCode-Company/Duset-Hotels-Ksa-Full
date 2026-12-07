# Styling guide

The dashboard borrows the website's design language instead of inventing one.
Tokens, colours and radii come from `apps/web/src/assets/main.css`; change them
there first, then copy the values into `src/styles.css` here.

## Tokens

`src/styles.css` defines them on `:root` (light) and `.dark`:

| Variable | Light | Comes from the site |
| --- | --- | --- |
| `--canvas` | `hsl(40 30% 97%)` | `--background`, warm cream |
| `--surface` | `hsl(42 30% 99%)` | `--card` |
| `--surface-muted` | `hsl(160 12% 91%)` | `--muted` |
| `--ink` | `hsl(165 20% 13%)` | `--foreground` |
| `--ink-muted` | `hsl(165 8% 40%)` | `--muted-foreground` |
| `--line` | `hsl(160 12% 82%)` | `--border` |
| `--brand` | `hsl(158 63% 28%)` | `--accent`, the brand green |
| `--brand-dark` | `hsl(166 26% 15%)` | `--primary`, the deep green |
| `--ring` | `hsl(158 63% 28% / 0.22)` | `--ring` |
| `--radius-card` | `0.75rem` | `--radius` |

Use the variables, never raw hex. `bg-[var(--canvas)]`,
`text-[var(--ink-muted)]`, `border-[var(--line)]` are the everyday forms.

Dark mode is a `.dark` class on `<html>`, toggled from the header and stored in
`localStorage` under `theme`.

## Type

- **Sans (body, UI):** Manrope
- **Display (headings, numbers):** DM Sans

Both are set in `tailwind.config.js` and loaded in `index.html`. The website
uses the same two faces in the same roles; if you see them swapped, the config
is wrong.

Class helpers: `.page-heading` for the page title, `.eyebrow` for the small
uppercase label above it, `.font-display` for headings.

## Shape

- Cards, tables, dialogs and inputs: `rounded-xl`, which is the site's
  `0.75rem`.
- Pills (`rounded-full`) are for chips and tags only: filter chips, status
  badges, tag lists. Not for buttons, cards or inputs.

## Component classes

Defined in `src/styles.css` so markup stays short:

- `.surface-card` — page section on `--surface` with a `--line` border
- `.dashboard-card` — the same with card padding and hover lift
- `.btn-primary`, `.btn-secondary` — brand and outline buttons
- `.input-field` — text inputs and selects
- `.icon-button` — square icon-only button
- `.eyebrow`, `.page-heading` — type helpers
- `.data-table` — table styling
- `.animate-in` — the small entrance used by routed pages

PrimeNG is themed through overrides at the bottom of `styles.css`
(`.p-button`, `.p-select`, `.p-dialog`, `.p-datatable` and so on) so its
controls sit on the same tokens.

## Layout

The shell is a sticky header (`h-[5.25rem]`), a collapsible sidebar that is
`md:sticky` under the header, and a content column with
`p-4 sm:p-7 xl:p-10`. Pages are single-column below `sm`, two columns at `sm`,
three at `xl` where the content allows.

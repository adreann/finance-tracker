# Finance Tracker app: design system

Scope: the six app pages (dashboard, transactions, budgets, debts, monthly review, settings), styled by `finance/app.css`. The landing page (`index.html`) has its own world and is out of scope.

## Thesis
The month reads like a trading desk. Each page is dark and quiet, and it has one drenched mint panel that holds its key story. Reference: Dribbble "Investment Dashboard" (pinned 2026-12-08).

## Colour (dark is the default; light mirrors it)
| Token | Dark | Role |
|---|---|---|
| `--bg` | #070707 | Page ground |
| `--panel` | #141414 | Cards and panels |
| `--tile` | #1c1c1c | Tiles, inputs and tracks inside a panel |
| `--ink` / `--text` / `--muted` | #f6f4f3 / #c4bfb9 / #918b85 | Text levels |
| `--accent` | #f6f4f3 | White pill: active nav, primary button, selected segment |
| `--ember` | #6fdc9c | Only one mint field per page (dark green `--on-ember` #0a2615 text, 9.6:1; saved series on it `--saved-on-ember` #8a5a00) |
| `--saffron` | #ffc23d | Second chart series, budget fills |
| `--series-3/4` | #f6f4f3 / #5b5753 | Third and fourth series |
| `--gain`, `--warn`, `--danger` | mint / amber / coral | Status only, never decoration |

Rules:
- One ember panel per page:
  - Dashboard: the trend chart.
  - Transactions: the totals band.
  - Budgets: the hero.
  - Debts: the net band.
  - Monthly review: the verdict.
- Hatching (`--hatch`) marks empty tracks and areas only. It is not used as background texture.
- No gradient text and no side-stripe borders.

## Type
Poppins, the same face as the landing page. Sizes are set once as tokens: `--fs-display` 3u, `--fs-h1` 1.9u, `--fs-stat` 1.75u, `--fs-h2` 1.1u, `--fs-base` 0.95u, `--fs-xs` 0.82u. Labels use sentence case, never all caps.

## Scale
- `--u` is a vw unit, and each breakpoint sets it larger.
- Every dimension is `calc(var(--u) * n)`.
- Radii: panel 1.6u, tile 1.1u, input 0.7u, pill 4u.
- Control height is 2.6u.
- Layout uses flex with `gap`.

## Components
- **Top bar:** logo pill, nav pill and tools (theme toggle and avatar link to Settings).
  - ≤900: the nav becomes a fixed bottom bar.
  - ≤640: the bottom bar shows icons only, with screen-reader labels.
- **`.card`:** a panel with radius-lg. `.card-link` is a pill link in the card's head.
- **`.segmented`:** a pill group whose selected segment is the white pill.
- **Chips and tiles:** `.chip` comes in gain, warn and danger tones. `.tick` is the series colour key on stat tiles.
- **`.bar`:** a hatched track with a solid fill.
- **Drawer:** a floating panel inset from the edges.
- **Toast:** a white pill with an ember action button.
- **`.empty`:** a dashed outline that always links to the next action.

## Receipts and invoices
- **Scanner (`scan.html`):** one card per step (photo, check, reading, review, saved). Phones get a full camera view with corner guides and a round shutter; desktops get a dashed drop zone with a Choose image button. The review's mint panel shows the total and whether the amounts add up; unsure fields get an amber outline and a note.
- **Invoice document:** a white A4 page in both themes, sized by `--doc-u` (one hundredth of its width) so the preview, the invoice view, print and the PDF match. Three templates: Classic (filled table header), Modern (colour band across the top), Minimal (rules only). Six accent colours, sans or serif type.
- **Invoices list:** the page's mint panel is the summary band (outstanding, overdue, received this month, drafts). Status chips: draft and cancelled muted, paid mint, overdue coral.

## Motion
GSAP and ScrollTrigger (`finance/motion.js`):
- The top bar intro.
- Numbers count up (nodes that have child elements are skipped).
- Chart lines draw in and columns grow from the baseline.

All of it respects `prefers-reduced-motion`.

## Themes
- App pages carry `<html data-app>` and default to dark. The landing page defaults to light.
- A theme saved in Settings, or with the bar toggle, wins over the default.
- Old token names (`--white`, `--lime`, `--green-deep`…) are aliased onto the new ones so page CSS keeps working.

---
version: 1
slug: "dashboard-html"
primary_target: "dashboard.html"
related_targets: ["transactions.html","budgets.html","debts.html","monthly-review.html","settings.html"]
---

Scope: every app page (dashboard, transactions, budgets, debts, monthly-review, settings) and the shared shell in finance/app.css + finance/app.js. Mode: Operate.
Audience and job: one person checking how the month is going and logging money in seconds.
Constraints: keep every feature, real saved data only, vw sizing, Poppins (shared with landing), light theme still selectable.

## Direction contract
THESIS: The month as a trading desk: one drenched ember panel per page carries that page's headline figure and chart; everything else is quiet charcoal. Refuses the default left-sidebar admin template with identical white cards.
OWN-WORLD: Near-black ground #070707, charcoal panels #141414 with inset tiles #1c1c1c, warm off-white ink #f6f4f3, one ember field #d23d0e (white type on it), saffron #ffc23d and off-white as second and third chart series, hatched grey for empty tracks, mint chips for gains, small colour ticks before tile labels, pill top navigation with a white active pill, white pill primary buttons.
STORY: The owner sees this month's spend and saving instantly, reads where it went, checks budgets and debts, then logs or fixes an entry.
FIRST VIEWPORT: Dashboard: top bar (logo block, pill nav, theme + avatar). Overview panel: left = Spent figure + change chip + 2x2 tiles (Saved, Money in, Owed to me, I owe); right = ember chart panel "Spent and saved" with period tabs and tooltip. Under it a budgets strip. Primary action "Add transaction" in the page header.
FORM: Pinned direction, seed: none (pinned) — "use this Dribbble design as the primary visual reference … Modern dark dashboard aesthetic inspired by the reference."
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
